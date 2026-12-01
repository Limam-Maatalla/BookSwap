const AppError = require('../utils/appError');

const notFoundHandler = (req, _res, next) => {
  next(new AppError(`المسار المطلوب غير موجود: ${req.originalUrl}`, 404));
};

const globalErrorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'حدث خطأ غير متوقع في الخادم';
  let errors = err.errors || null;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'معرف العنصر غير صالح';
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'هذا البريد الإلكتروني مسجل مسبقاً';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    errors = Object.values(err.errors).map((e) => e.message);
    message = 'فشل التحقق من صحة البيانات';
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'رمز الدخول غير صالح';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'انتهت صلاحية جلسة الدخول، يرجى تسجيل الدخول مجدداً';
  }

  if (process.env.NODE_ENV === 'development') {
    console.error('[ERROR]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
    ...(process.env.NODE_ENV === 'development' ? { stack: err.stack } : {}),
  });
};

module.exports = { notFoundHandler, globalErrorHandler };
