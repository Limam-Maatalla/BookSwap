const Book = require('../models/Book');
const ActivityLog = require('../models/ActivityLog');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');
const { uploadImageToCloudinary } = require('../config/cloudinary');
const { emitAdminActivityNotification } = require('../utils/socketEmitter');

const approvalRequired = () => process.env.ADMIN_APPROVAL_REQUIRED !== 'false';

const sanitizeBookForViewer = (bookDoc, viewerId) => {
  const obj = bookDoc.toObject ? bookDoc.toObject() : { ...bookDoc };
  const ownerId = obj.owner?._id ? obj.owner._id.toString() : String(obj.owner || '');
  const vId = viewerId ? String(viewerId) : '';

  if (vId && vId === ownerId) {
    // Book owner sees all private swap requests sent to their book
    obj.swapRequests = (obj.swapRequests || []).filter((r) => r.status === 'pending');
  } else if (vId) {
    // Requester sees only their own private request
    obj.swapRequests = (obj.swapRequests || []).filter(
      (r) => String(r.requester) === vId && r.status === 'pending'
    );
  } else {
    // Public visitors cannot see private swap messages/requests
    obj.swapRequests = [];
  }

  return obj;
};

const getBooks = asyncHandler(async (req, res) => {
  const visibilityFilter = req.user?._id
    ? {
        $or: [
          { isPublished: true, approvalStatus: 'approved' },
          { owner: req.user._id },
        ],
      }
    : { isPublished: true, approvalStatus: 'approved' };

  const conditions = [visibilityFilter];

  if (req.query.city) {
    conditions.push({ city: new RegExp(String(req.query.city).trim(), 'i') });
  }
  if (req.query.search) {
    const q = new RegExp(String(req.query.search).trim(), 'i');
    conditions.push({
      $or: [{ title: q }, { author: q }, { description: q }],
    });
  }

  const filter = conditions.length === 1 ? conditions[0] : { $and: conditions };

  const books = await Book.find(filter)
    .populate('owner', 'name email city phone')
    .sort({ createdAt: -1 });

  const viewerId = req.user?._id || null;
  const safeBooks = books.map((b) => sanitizeBookForViewer(b, viewerId));

  res.status(200).json({
    success: true,
    count: safeBooks.length,
    books: safeBooks,
  });
});

const getMyBooks = asyncHandler(async (req, res) => {
  const books = await Book.find({ owner: req.user._id })
    .populate('owner', 'name email city phone')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: books.length,
    books,
  });
});

// Private inbox for the logged-in client: incoming swap messages on their books & outgoing requests they sent
const getSwapInbox = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const myBooksWithRequests = await Book.find({
    owner: userId,
    'swapRequests.0': { $exists: true },
  })
    .populate('owner', 'name email city phone')
    .sort({ updatedAt: -1 });

  const incoming = [];
  for (const book of myBooksWithRequests) {
    for (const reqItem of book.swapRequests) {
      incoming.push({
        requestId: reqItem._id,
        bookId: book._id,
        bookTitle: book.title,
        bookAuthor: book.author,
        bookImage: book.image,
        isBookSwapped: book.isSwapped,
        requesterId: reqItem.requester,
        requesterName: reqItem.requesterName,
        requesterPhone: reqItem.requesterPhone,
        contactMethod: reqItem.contactMethod,
        contactHandle: reqItem.contactHandle,
        offeredBookTitle: reqItem.offeredBookTitle,
        offeredBookImage: reqItem.offeredBookImage,
        message: reqItem.message,
        status: reqItem.status,
        createdAt: reqItem.createdAt,
      });
    }
  }

  const booksIRequested = await Book.find({
    'swapRequests.requester': userId,
  })
    .populate('owner', 'name email city phone')
    .sort({ updatedAt: -1 });

  const outgoing = [];
  for (const book of booksIRequested) {
    for (const reqItem of book.swapRequests) {
      if (String(reqItem.requester) === String(userId)) {
        outgoing.push({
          requestId: reqItem._id,
          bookId: book._id,
          bookTitle: book.title,
          bookAuthor: book.author,
          bookImage: book.image,
          ownerName: book.owner?.name || '',
          ownerPhone: book.phone || book.owner?.phone || '',
          isBookSwapped: book.isSwapped,
          contactMethod: reqItem.contactMethod,
          contactHandle: reqItem.contactHandle,
          offeredBookTitle: reqItem.offeredBookTitle,
          offeredBookImage: reqItem.offeredBookImage,
          message: reqItem.message,
          status: reqItem.status,
          createdAt: reqItem.createdAt,
        });
      }
    }
  }

  incoming.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  outgoing.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.status(200).json({
    success: true,
    incoming,
    outgoing,
    pendingIncomingCount: incoming.filter((i) => i.status === 'pending').length,
  });
});

const createBook = asyncHandler(async (req, res, next) => {
  const { title, author, city, phone, description, image } = req.body;
  const needsApproval = approvalRequired() && req.user.role !== 'admin';

  let uploadedImageUrl = '';
  if (image) {
    try {
      uploadedImageUrl = await uploadImageToCloudinary(image);
    } catch (uploadErr) {
      return next(new AppError(`تعذر رفع صورة الكتاب: ${uploadErr.message}`, 400));
    }
  }

  const book = await Book.create({
    title: String(title).trim(),
    author: String(author).trim(),
    city: String(city).trim(),
    phone: String(phone).trim(),
    description: String(description).trim(),
    image: uploadedImageUrl,
    owner: req.user._id,
    approvalStatus: needsApproval ? 'pending' : 'approved',
    isPublished: !needsApproval,
    approvedBy: needsApproval ? null : req.user._id,
  });

  const log = await ActivityLog.create({
    actor: req.user._id,
    actorName: req.user.name,
    actorEmail: req.user.email,
    actionType: needsApproval ? 'BOOK_CREATED' : 'BOOK_PUBLISHED',
    targetType: 'BOOK',
    targetId: book._id.toString(),
    summary: needsApproval
      ? `طلب إضافة ونشر كتاب "${book.title}" بواسطة ${req.user.name} (بانتظار موافقة المدير)`
      : `نشر كتاب "${book.title}" بواسطة ${req.user.name}`,
    requiresApproval: needsApproval,
    approvalStatus: needsApproval ? 'pending' : 'approved',
    metadata: {
      bookId: book._id.toString(),
      title: book.title,
      author: book.author,
      city: book.city,
    },
  });

  await emitAdminActivityNotification(log);

  res.status(201).json({
    success: true,
    message: needsApproval
      ? 'تم إرسال الكتاب بنجاح وهو بانتظار موافقة المدير للنشر'
      : 'تم إضافة ونشر الكتاب بنجاح',
    book,
    activityId: log._id,
  });
});

const updateBook = asyncHandler(async (req, res, next) => {
  const book = await Book.findById(req.params.id);
  if (!book) {
    return next(new AppError('الكتاب غير موجود', 404));
  }

  const isOwner = book.owner.toString() === req.user._id.toString();
  if (!isOwner) {
    return next(new AppError('غير مسموح لك بتعديل كتاب لا تملكه؛ يمكنك تعديل كتبك المنشورة فقط', 403));
  }

  const { title, author, city, phone, description, image } = req.body;

  if (title !== undefined) book.title = String(title).trim();
  if (author !== undefined) book.author = String(author).trim();
  if (city !== undefined) book.city = String(city).trim();
  if (phone !== undefined) book.phone = String(phone).trim();
  if (description !== undefined) book.description = String(description).trim();

  if (image) {
    try {
      book.image = await uploadImageToCloudinary(image);
    } catch (uploadErr) {
      return next(new AppError(`تعذر رفع صورة الكتاب: ${uploadErr.message}`, 400));
    }
  }

  await book.save();
  await book.populate('owner', 'name email city phone');

  const log = await ActivityLog.create({
    actor: req.user._id,
    actorName: req.user.name,
    actorEmail: req.user.email,
    actionType: 'BOOK_UPDATED',
    targetType: 'BOOK',
    targetId: book._id.toString(),
    summary: `تعديل بيانات الكتاب "${book.title}" بواسطة مالكه ${req.user.name}`,
    requiresApproval: false,
    approvalStatus: 'not_required',
  });

  await emitAdminActivityNotification(log);

  res.status(200).json({
    success: true,
    message: 'تم تعديل بيانات الكتاب بنجاح',
    book: sanitizeBookForViewer(book, req.user._id),
  });
});

const deleteBook = asyncHandler(async (req, res, next) => {
  const book = await Book.findById(req.params.id);
  if (!book) {
    return next(new AppError('الكتاب غير موجود', 404));
  }

  const isOwner = book.owner.toString() === req.user._id.toString();
  if (!isOwner) {
    return next(new AppError('حذف الكتاب متاح للناشر الذي أضافه فقط وليس للمدير أو عميل آخر', 403));
  }

  const hadSwapped = Boolean(book.isSwapped);
  const swapPartnerName = book.swapRequesterName || '';
  const swapOfferedTitle = book.offeredBookTitle || '';
  const pendingRequestsCount = (book.swapRequests || []).filter(
    (r) => r.status === 'pending'
  ).length;

  await book.deleteOne();

  let actionType = 'BOOK_DELETED';
  let summary = `حذف الكتاب "${book.title}" بواسطة ${req.user.name}`;

  if (hadSwapped) {
    actionType = 'BOOK_SWAPPED_DELETED';
    summary = `حذف الكتاب المُبدَّل "${book.title}" بواسطة مالكه ${req.user.name} (كان مُبدَّلاً مع "${swapPartnerName || '—'}" بكتاب "${swapOfferedTitle || '—'}")`;
  } else if (pendingRequestsCount > 0) {
    actionType = 'BOOK_DELETED_WITH_PENDING_REQUESTS';
    summary = `حذف الكتاب "${book.title}" بواسطة مالكه ${req.user.name} مع إلغاء ${pendingRequestsCount} طلب تبديل معلق`;
  }

  const log = await ActivityLog.create({
    actor: req.user._id,
    actorName: req.user.name,
    actorEmail: req.user.email,
    actionType,
    targetType: 'BOOK',
    targetId: book._id.toString(),
    summary,
    metadata: {
      hadSwapped,
      swapPartnerName,
      swapOfferedTitle,
      pendingRequestsCount,
    },
  });

  await emitAdminActivityNotification(log);

  res.status(200).json({
    success: true,
    message: 'تم حذف الكتاب بنجاح',
  });
});

// Client sends a private swap message with their offered book name, image, and WhatsApp/Telegram contact
// Does NOT mark book as swapped until the book owner agrees and clicks "موافق"
const exchangeBook = asyncHandler(async (req, res, next) => {
  const book = await Book.findById(req.params.id).populate('owner', 'name email city phone');
  if (!book) {
    return next(new AppError('الكتاب غير موجود', 404));
  }

  if (!book.isPublished || book.approvalStatus !== 'approved') {
    return next(new AppError('هذا الكتاب غير متاح للتبادل حالياً', 400));
  }

  if (book.isSwapped) {
    return next(new AppError('تم تبديل هذا الكتاب مسبقاً', 400));
  }

  if (book.owner._id.toString() === req.user._id.toString()) {
    return next(new AppError('لا يمكنك طلب تبادل كتاب تملكه بالفعل', 400));
  }

  const offeredBookTitle = String(req.body?.offeredBookTitle || '').trim();
  const offeredBookImageRaw = String(req.body?.offeredBookImage || '').trim();
  const contactMethod = req.body?.contactMethod === 'telegram' ? 'telegram' : 'whatsapp';
  const contactHandle = String(req.body?.contactHandle || req.body?.phone || req.user.phone || '').trim();
  const message = String(req.body?.message || req.body?.note || '').trim();

  if (!offeredBookTitle || offeredBookTitle.length < 2) {
    return next(new AppError('يرجى إدخال اسم الكتاب الذي تريد التبديل به', 400));
  }

  if (!offeredBookImageRaw) {
    return next(new AppError('يرجى إرفاق صورة للكتاب الذي تريد التبديل به لإثبات توفره لديك', 400));
  }

  let uploadedOfferedImage = '';
  try {
    uploadedOfferedImage = await uploadImageToCloudinary(offeredBookImageRaw);
  } catch (uploadErr) {
    return next(new AppError(`تعذر رفع صورة الكتاب المقابل: ${uploadErr.message}`, 400));
  }

  // Update existing pending request from the same requester or push a new private request
  const existingIdx = book.swapRequests.findIndex(
    (r) => String(r.requester) === String(req.user._id) && r.status === 'pending'
  );

  const requestPayload = {
    requester: req.user._id,
    requesterName: req.user.name,
    requesterEmail: req.user.email,
    requesterPhone: contactHandle,
    contactMethod,
    contactHandle,
    offeredBookTitle,
    offeredBookImage: uploadedOfferedImage,
    message,
    status: 'pending',
    createdAt: new Date(),
  };

  if (existingIdx >= 0) {
    book.swapRequests[existingIdx] = {
      ...book.swapRequests[existingIdx].toObject(),
      ...requestPayload,
    };
  } else {
    book.swapRequests.push(requestPayload);
  }

  await book.save();

  const log = await ActivityLog.create({
    actor: req.user._id,
    actorName: req.user.name,
    actorEmail: req.user.email,
    actionType: 'BOOK_SWAP_REQUESTED',
    targetType: 'BOOK',
    targetId: book._id.toString(),
    summary: `رسالة طلب تبديل خاصة على كتاب "${book.title}" من العميل "${req.user.name}" بكتاب "${offeredBookTitle}" (بانتظار موافقة صاحب الكتاب)`,
    requiresApproval: false,
    approvalStatus: 'not_required',
  });

  await emitAdminActivityNotification(log);

  res.status(200).json({
    success: true,
    message: `تم إرسال رسالة التبديل وصورة كتابك "${offeredBookTitle}" بشكل خاص إلى حساب صاحب الكتاب "${book.owner.name}". سيظهر "تم التبديل" فور ضغطه على زر موافق.`,
    book: sanitizeBookForViewer(book, req.user._id),
  });
});

// Book owner responds ("accept" = موافق | "reject" = رفض) to a private swap request
const respondToSwapRequest = asyncHandler(async (req, res, next) => {
  const { id, requestId } = req.params;
  const { decision } = req.body;

  if (!['accept', 'reject'].includes(decision)) {
    return next(new AppError('القرار يجب أن يكون accept أو reject', 400));
  }

  const book = await Book.findById(id).populate('owner', 'name email city phone');
  if (!book) {
    return next(new AppError('الكتاب غير موجود', 404));
  }

  const isBookOwner = String(book.owner._id) === String(req.user._id);
  const isAdminUser = req.user.role === 'admin';

  if (decision === 'accept' && !isBookOwner) {
    return next(new AppError('صاحب الكتاب فقط يمكنه الموافقة على التبادل', 403));
  }
  if (!isBookOwner && !isAdminUser) {
    return next(new AppError('غير مسموح لك بالرد على طلب التبديل هذا', 403));
  }

  const swapReq = book.swapRequests.id(requestId);
  if (!swapReq) {
    return next(new AppError('رسالة طلب التبديل غير موجودة', 404));
  }

  if (decision === 'reject') {
    swapReq.status = 'rejected';
    if (book.isSwapped && String(book.swapRequestedBy) === String(swapReq.requester)) {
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
      actionType: 'BOOK_SWAP_REJECTED',
      targetType: 'BOOK',
      targetId: book._id.toString(),
      summary: isAdminUser && !isBookOwner
        ? `رفض المدير التبادل على كتاب "${book.title}" مع العميل "${swapReq.requesterName}"`
        : `رفض طلب التبديل على كتاب "${book.title}" من العميل "${swapReq.requesterName}"`,
      requiresApproval: false,
      approvalStatus: 'not_required',
    });
    await emitAdminActivityNotification(log);

    return res.status(200).json({
      success: true,
      message: 'تم رفض التبادل بنجاح',
      book: sanitizeBookForViewer(book, req.user._id),
    });
  }

  // decision === 'accept' -> Both clients agreed! Mark book as swapped publicly
  swapReq.status = 'accepted';
  for (const otherReq of book.swapRequests) {
    if (String(otherReq._id) !== String(swapReq._id) && otherReq.status === 'pending') {
      otherReq.status = 'rejected';
    }
  }

  book.isSwapped = true;
  book.swapRequestedBy = swapReq.requester;
  book.swapRequesterName = swapReq.requesterName;
  book.offeredBookTitle = swapReq.offeredBookTitle;
  book.offeredBookImage = swapReq.offeredBookImage;
  book.swappedAt = new Date();
  await book.save();

  const summary = `تم التبديل بتوافق العميلين: الكتاب "${book.title}" (للمالك ${book.owner.name}) تم تبديله مع العميل "${swapReq.requesterName}" بكتاب "${swapReq.offeredBookTitle}"`;

  const log = await ActivityLog.create({
    actor: req.user._id,
    actorName: req.user.name,
    actorEmail: req.user.email,
    actionType: 'BOOK_SWAPPED',
    targetType: 'BOOK',
    targetId: book._id.toString(),
    summary,
    requiresApproval: false,
    approvalStatus: 'not_required',
  });

  await emitAdminActivityNotification(log);

  res.status(200).json({
    success: true,
    message: 'تمت الموافقة! تم تحديث حالة الكتاب إلى "تم التبديل" وعرض بيانات التبادل.',
    book: sanitizeBookForViewer(book, req.user._id),
  });
});

module.exports = {
  getBooks,
  getMyBooks,
  getSwapInbox,
  createBook,
  updateBook,
  deleteBook,
  exchangeBook,
  respondToSwapRequest,
};
