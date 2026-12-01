const AppError = require('../utils/appError');

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^[+]?[0-9\s\-()]{8,20}$/;

const validateRegister = (req, _res, next) => {
  const { name, email, password } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    errors.push('الاسم يجب أن يكون حرفين على الأقل');
  }
  if (!email || !emailRegex.test(String(email).trim())) {
    errors.push('يرجى إدخال بريد إلكتروني صحيح');
  }
  if (!password || typeof password !== 'string' || password.length < 8) {
    errors.push('كلمة المرور يجب أن تتكون من 8 أحرف على الأقل');
  }

  if (errors.length > 0) {
    return next(new AppError('بيانات التسجيل غير صالحة', 400, errors));
  }
  next();
};

const validateLogin = (req, _res, next) => {
  const { email, password } = req.body;
  const errors = [];

  if (!email || !emailRegex.test(String(email).trim())) {
    errors.push('البريد الإلكتروني مطلوب وبصيغة صحيحة');
  }
  if (!password || typeof password !== 'string' || password.length < 1) {
    errors.push('كلمة المرور مطلوبة');
  }

  if (errors.length > 0) {
    return next(new AppError('بيانات تسجيل الدخول غير مكتملة', 400, errors));
  }
  next();
};

const validateForgotPassword = (req, _res, next) => {
  const { email } = req.body;
  if (!email || !emailRegex.test(String(email).trim())) {
    return next(new AppError('يرجى إدخال بريد إلكتروني صحيح لإرسال رمز التحقق', 400));
  }
  next();
};

const validateVerifyResetOtp = (req, _res, next) => {
  const { email, otp } = req.body;
  if (!email || !emailRegex.test(String(email).trim())) {
    return next(new AppError('البريد الإلكتروني غير صالح', 400));
  }
  if (!otp || String(otp).trim().length < 4) {
    return next(new AppError('يرجى إدخال رمز التحقق المرسل إلى بريدك الإلكتروني', 400));
  }
  next();
};

const validateResetPassword = (req, _res, next) => {
  const { email, otp, newPassword } = req.body;
  const errors = [];

  if (!email || !emailRegex.test(String(email).trim())) {
    errors.push('البريد الإلكتروني غير صالح');
  }
  if (!otp || String(otp).trim().length < 4) {
    errors.push('رمز التحقق مطلوب');
  }
  if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 8) {
    errors.push('كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل');
  }

  if (errors.length > 0) {
    return next(new AppError('بيانات إعادة تعيين كلمة المرور غير صالحة', 400, errors));
  }
  next();
};

const validateBookPayload = (req, _res, next) => {
  const { title, author, city, phone, description } = req.body;
  const errors = [];

  if (!title || String(title).trim().length < 2) {
    errors.push('عنوان الكتاب يجب أن يكون حرفين على الأقل');
  }
  if (!author || String(author).trim().length < 2) {
    errors.push('اسم المؤلف يجب أن يكون حرفين على الأقل');
  }
  if (!city || String(city).trim().length < 2) {
    errors.push('المدينة يجب أن تكون حرفين على الأقل');
  }
  if (!phone || !phoneRegex.test(String(phone).trim())) {
    errors.push('رقم الهاتف غير صالح');
  }
  if (!description || String(description).trim().length < 10) {
    errors.push('وصف الكتاب يجب أن يكون 10 أحرف على الأقل');
  }

  if (errors.length > 0) {
    return next(new AppError('بيانات الكتاب غير مكتملة أو غير صحيحة', 400, errors));
  }
  next();
};

module.exports = {
  validateRegister,
  validateLogin,
  validateForgotPassword,
  validateVerifyResetOtp,
  validateResetPassword,
  validateBookPayload,
};
