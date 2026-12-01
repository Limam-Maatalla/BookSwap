const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');

const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  let token = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    return next(new AppError('يجب تسجيل الدخول أولاً للوصول إلى هذا الإجراء', 401));
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return next(new AppError('إعدادات المصادقة غير مكتملة على الخادم', 500));
  }

  const decoded = jwt.verify(token, secret);
  const currentUser = await User.findById(decoded.id).select('-password');

  if (!currentUser) {
    return next(new AppError('المستخدم المرتبط بهذا الرمز لم يعد موجوداً', 401));
  }

  if (currentUser.isSuspended) {
    return next(new AppError('تم تعليق حسابك من قِبل إدارة المنصة', 403));
  }
  req.user = currentUser;
  next();
});

const optionalProtect = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ') && process.env.JWT_SECRET) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const currentUser = await User.findById(decoded.id).select('-password');
      if (currentUser && !currentUser.isSuspended) {
        if (currentUser.isSuspended) {
    return next(new AppError('تم تعليق حسابك من قِبل إدارة المنصة', 403));
  }
  req.user = currentUser;
      }
    }
  } catch {
    // Ignore invalid/expired token for public listing
  }
  next();
};

const authorizeRoles = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(new AppError('لا تملك الصلاحيات الكافية لتنفيذ هذا الإجراء', 403));
    }
    next();
  };
};

module.exports = { protect, optionalProtect, authorizeRoles };
