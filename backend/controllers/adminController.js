const User = require('../models/User');
const Book = require('../models/Book');
const ActivityLog = require('../models/ActivityLog');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');
const { emitAdminActivityNotification } = require('../utils/socketEmitter');

const getOverview = asyncHandler(async (_req, res) => {
  const [usersCount, booksCount, pendingBooksCount, pendingActivitiesCount, unreadNotifications, activities, users, books] =
    await Promise.all([
      User.countDocuments({ role: { $ne: 'admin' } }),
      Book.countDocuments(),
      Book.countDocuments({ approvalStatus: 'pending' }),
      ActivityLog.countDocuments({ requiresApproval: true, approvalStatus: 'pending' }),
      ActivityLog.countDocuments({ isReadByAdmin: false }),
      ActivityLog.find().sort({ createdAt: -1 }).limit(100),
      User.find({ role: { $ne: 'admin' } })
        .select('name email city phone isSuspended suspendedReason suspendedAt createdAt')
        .sort({ createdAt: -1 }),
      Book.find()
        .populate('owner', 'name email city phone isSuspended')
        .sort({ createdAt: -1 }),
    ]);

  res.status(200).json({
    success: true,
    stats: {
      usersCount,
      booksCount,
      pendingBooksCount,
      pendingActivitiesCount,
      unreadNotifications,
    },
    activities,
    users,
    books,
  });
});

const markNotificationsRead = asyncHandler(async (_req, res) => {
  await ActivityLog.updateMany({ isReadByAdmin: false }, { $set: { isReadByAdmin: true } });
  res.status(200).json({
    success: true,
    message: 'تم تحديد جميع الإشعارات كمقروءة',
  });
});

const reviewActivity = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { decision } = req.body;

  if (!['approve', 'reject'].includes(decision)) {
    return next(new AppError('القرار يجب أن يكون approve أو reject', 400));
  }

  const activity = await ActivityLog.findById(id);
  if (!activity) {
    return next(new AppError('سجل النشاط غير موجود', 404));
  }

  const nextStatus = decision === 'approve' ? 'approved' : 'rejected';
  activity.approvalStatus = nextStatus;
  activity.reviewedBy = req.user._id;
  activity.reviewedAt = new Date();
  activity.isReadByAdmin = true;
  await activity.save();

  if (activity.targetType === 'BOOK' && activity.targetId) {
    const book = await Book.findById(activity.targetId);
    if (book) {
      if (decision === 'approve') {
        book.approvalStatus = 'approved';
        book.isPublished = true;
        book.approvedBy = req.user._id;
      } else {
        book.approvalStatus = 'rejected';
        book.isPublished = false;
      }
      await book.save();
    }
  }

  res.status(200).json({
    success: true,
    message: decision === 'approve' ? 'تمت الموافقة ونشر النشاط بنجاح' : 'تم رفض النشاط',
    activity,
  });
});

// Admin suspends or unsuspends a user account
const toggleSuspendUser = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;
  const { suspend, reason } = req.body;

  const targetUser = await User.findById(userId);
  if (!targetUser) {
    return next(new AppError('المستخدم غير موجود', 404));
  }
  if (targetUser.role === 'admin') {
    return next(new AppError('لا يمكن تعليق حساب مدير المنصة', 400));
  }

  const shouldSuspend = typeof suspend === 'boolean' ? suspend : !targetUser.isSuspended;
  targetUser.isSuspended = shouldSuspend;
  targetUser.suspendedReason = shouldSuspend ? String(reason || 'مخالفة شروط المنصة').trim() : '';
  targetUser.suspendedAt = shouldSuspend ? new Date() : null;
  await targetUser.save();

  const log = await ActivityLog.create({
    actor: req.user._id,
    actorName: req.user.name,
    actorEmail: req.user.email,
    actionType: shouldSuspend ? 'USER_SUSPENDED' : 'USER_UNSUSPENDED',
    targetType: 'USER',
    targetId: targetUser._id.toString(),
    summary: shouldSuspend
      ? `علق المدير حساب المستخدم "${targetUser.name}" (${targetUser.email})`
      : `أعاد المدير تفعيل حساب المستخدم "${targetUser.name}" (${targetUser.email})`,
    requiresApproval: false,
    approvalStatus: 'not_required',
  });
  await emitAdminActivityNotification(log);

  res.status(200).json({
    success: true,
    message: shouldSuspend
      ? `تم تعليق حساب المستخدم "${targetUser.name}" بنجاح`
      : `تم إلغاء تعليق حساب المستخدم "${targetUser.name}" بنجاح`,
    user: {
      _id: targetUser._id,
      name: targetUser.name,
      email: targetUser.email,
      isSuspended: targetUser.isSuspended,
      suspendedReason: targetUser.suspendedReason,
    },
  });
});

// Admin rejects a swap on a book (either a pending swap request or a completed swap)
const rejectSwapByAdmin = asyncHandler(async (req, res, next) => {
  const { bookId, requestId } = req.params;
  const book = await Book.findById(bookId);
  if (!book) {
    return next(new AppError('الكتاب غير موجود', 404));
  }

  let rejectedRequesterName = book.swapRequesterName || '';
  if (requestId) {
    const reqItem = book.swapRequests.id(requestId);
    if (reqItem) {
      reqItem.status = 'rejected';
      rejectedRequesterName = reqItem.requesterName;
    }
  } else {
    for (const r of book.swapRequests) {
      if (r.status === 'pending') r.status = 'rejected';
    }
  }

  if (book.isSwapped) {
    book.isSwapped = false;
    book.swapRequestedBy = null;
    book.swapRequesterName = '';
    book.offeredBookTitle = '';
    book.offeredBookImage = '';
    book.swappedAt = null;
  }

  await book.save();

  const log = await ActivityLog.create({
    actor: req.user._id,
    actorName: req.user.name,
    actorEmail: req.user.email,
    actionType: 'BOOK_SWAP_REJECTED_BY_ADMIN',
    targetType: 'BOOK',
    targetId: book._id.toString(),
    summary: `رفض المدير التبادل على كتاب "${book.title}"${rejectedRequesterName ? ` مع "${rejectedRequesterName}"` : ''}`,
    requiresApproval: false,
    approvalStatus: 'not_required',
  });
  await emitAdminActivityNotification(log);

  res.status(200).json({
    success: true,
    message: 'تم رفض التبادل بواسطة المدير بنجاح',
  });
});

module.exports = {
  getOverview,
  markNotificationsRead,
  reviewActivity,
  toggleSuspendUser,
  rejectSwapByAdmin,
};
