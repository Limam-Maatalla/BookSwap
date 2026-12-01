const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');
const { generateNumericOtp, hashToken } = require('../utils/generateCode');
const { signAccessToken } = require('../utils/jwtToken');
const { sendEmail } = require('../utils/emailService');
const { isRealEmailDomain } = require('../utils/emailValidator');
const { emitAdminActivityNotification } = require('../utils/socketEmitter');

const recordActivity = async (payload) => {
  try {
    const doc = await ActivityLog.create(payload);
    await emitAdminActivityNotification(doc);
  } catch (err) {
    console.error('Failed to record activity:', err.message);
  }
};

const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, city, phone } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const emailCheck = await isRealEmailDomain(normalizedEmail);
  if (!emailCheck.valid) {
    return next(new AppError(emailCheck.reason || 'البريد الإلكتروني غير حقيقي', 400));
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser && existingUser.isEmailVerified) {
    return next(new AppError('هذا البريد الإلكتروني مسجل بالفعل', 409));
  }

  const otp = generateNumericOtp(6);
  const otpHash = hashToken(otp);
  const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

  let user;
  if (existingUser && !existingUser.isEmailVerified) {
    existingUser.name = String(name).trim();
    existingUser.password = password;
    existingUser.city = city ? String(city).trim() : '';
    existingUser.phone = phone ? String(phone).trim() : '';
    existingUser.registerOtpHash = otpHash;
    existingUser.registerOtpExpires = otpExpires;
    user = await existingUser.save();
  } else {
    user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: 'user',
      city: city ? String(city).trim() : '',
      phone: phone ? String(phone).trim() : '',
      isEmailVerified: false,
      registerOtpHash: otpHash,
      registerOtpExpires: otpExpires,
      hasCompletedFirstLoginOtp: true,
    });
  }

  await sendEmail({
    to: user.email,
    subject: 'رمز التحقق (OTP) لتأكيد البريد الإلكتروني عند إنشاء الحساب',
    text: `مرحباً ${user.name}، رمز التحقق لتأكيد بريدك الإلكتروني هو: ${otp} (صالح لمدة 10 دقائق).`,
    html: `<p>مرحباً <strong>${user.name}</strong>،</p><p>رمز التحقق (OTP) لتأكيد بريدك الإلكتروني هو: <strong style="font-size:20px;">${otp}</strong></p><p>صالح لمدة 10 دقائق.</p>`,
  });

  await recordActivity({
    actor: user._id,
    actorName: user.name,
    actorEmail: user.email,
    actionType: 'REGISTER_OTP_SENT',
    targetType: 'USER',
    targetId: user._id.toString(),
    summary: `إرسال رمز OTP لتأكيد البريد عند إنشاء الحساب لـ ${user.email}`,
  });

  res.status(200).json({
    success: true,
    requiresEmailOtp: true,
    email: user.email,
    message: 'تم إرسال رمز التحقق (OTP) إلى بريدك الإلكتروني لتأكيد صحته وإتمام إنشاء الحساب',
  });
});

const verifyRegisterOtp = asyncHandler(async (req, res, next) => {
  const { email, otp } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select(
    '+registerOtpHash +registerOtpExpires'
  );

  if (!user || !user.registerOtpHash || !user.registerOtpExpires) {
    return next(new AppError('لا يوجد طلب تحقق OTP نشط لهذا البريد الإلكتروني', 400));
  }

  if (new Date() > user.registerOtpExpires) {
    return next(new AppError('انتهت صلاحية رمز OTP، يرجى إعادة إنشاء الحساب لإرسال رمز جديد', 400));
  }

  if (hashToken(String(otp).trim()) !== user.registerOtpHash) {
    return next(new AppError('رمز OTP غير صحيح', 400));
  }

  user.isEmailVerified = true;
  user.registerOtpHash = null;
  user.registerOtpExpires = null;
  await user.save();

  await recordActivity({
    actor: user._id,
    actorName: user.name,
    actorEmail: user.email,
    actionType: 'REGISTER',
    targetType: 'USER',
    targetId: user._id.toString(),
    summary: `تأكيد البريد وإنشاء حساب جديد للمستخدم ${user.name} (${user.email})`,
  });

  const token = signAccessToken(user._id, user.role);

  res.status(201).json({
    success: true,
    message: 'تم تأكيد البريد الإلكتروني وإنشاء الحساب بنجاح',
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      city: user.city,
      phone: user.phone,
      isEmailVerified: user.isEmailVerified,
      hasCompletedFirstLoginOtp: user.hasCompletedFirstLoginOtp,
    },
  });
});

const login = asyncHandler(async (req, res, next) => {
  const { email, password, requireAdmin } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (user && user.isSuspended) {
    return next(new AppError('هذا الحساب معلق حالياً من قِبل مدير المنصة', 403));
  }
  if (!user) {
    return next(new AppError('البريد الإلكتروني أو كلمة المرور غير صحيحة', 401));
  }

  const isPasswordMatch = await user.comparePassword(password);
  if (!isPasswordMatch) {
    return next(new AppError('البريد الإلكتروني أو كلمة المرور غير صحيحة', 401));
  }

  const isAdminAccount = user.role === 'admin';
  if (requireAdmin && !isAdminAccount) {
    return next(new AppError('هذا الحساب لا يملك صلاحيات المدير للدخول إلى نافذة المدير', 403));
  }

  if (!user.hasCompletedFirstLoginOtp) {
    const otp = generateNumericOtp(6);
    user.firstLoginOtpHash = hashToken(otp);
    user.firstLoginOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    await sendEmail({
      to: user.email,
      subject: 'رمز التحقق (OTP) لتسجيل الدخول لأول مرة - بادل كتابك',
      text: `مرحباً ${user.name}، رمز التحقق الخاص بتسجيل الدخول لأول مرة هو: ${otp} (صالح لمدة 10 دقائق).`,
      html: `<p>مرحباً <strong>${user.name}</strong>،</p><p>رمز التحقق (OTP) لتسجيل الدخول لأول مرة هو: <strong style="font-size:20px;">${otp}</strong></p><p>صالح لمدة 10 دقائق.</p>`,
    });

    await recordActivity({
      actor: user._id,
      actorName: user.name,
      actorEmail: user.email,
      actionType: 'FIRST_LOGIN_OTP_SENT',
      targetType: 'AUTH',
      targetId: user._id.toString(),
      summary: `إرسال رمز OTP لتسجيل الدخول لأول مرة إلى ${user.email}`,
    });

    return res.status(200).json({
      success: true,
      requiresFirstLoginOtp: true,
      email: user.email,
      message: 'تم إرسال رمز تحقق (OTP) إلى بريدك الإلكتروني لتأكيد تسجيل الدخول لأول مرة',
    });
  }

  await recordActivity({
    actor: user._id,
    actorName: user.name,
    actorEmail: user.email,
    actionType: 'LOGIN',
    targetType: 'AUTH',
    targetId: user._id.toString(),
    summary: `تسجيل دخول ناجح للمستخدم ${user.name} (${user.role})`,
  });

  const token = signAccessToken(user._id, user.role);

  res.status(200).json({
    success: true,
    requiresFirstLoginOtp: false,
    message: 'تم تسجيل الدخول بنجاح',
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      city: user.city,
      phone: user.phone,
      hasCompletedFirstLoginOtp: user.hasCompletedFirstLoginOtp,
    },
  });
});

const verifyFirstLoginOtp = asyncHandler(async (req, res, next) => {
  const { email, otp } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select(
    '+firstLoginOtpHash +firstLoginOtpExpires'
  );

  if (!user || !user.firstLoginOtpHash || !user.firstLoginOtpExpires) {
    return next(new AppError('لا يوجد طلب تحقق OTP نشط لهذا الحساب', 400));
  }

  if (new Date() > user.firstLoginOtpExpires) {
    return next(new AppError('انتهت صلاحية رمز OTP، يرجى إعادة تسجيل الدخول لإرسال رمز جديد', 400));
  }

  const incomingHash = hashToken(String(otp).trim());
  if (incomingHash !== user.firstLoginOtpHash) {
    return next(new AppError('رمز OTP غير صحيح', 400));
  }

  user.hasCompletedFirstLoginOtp = true;
  user.firstLoginOtpHash = null;
  user.firstLoginOtpExpires = null;
  await user.save();

  await recordActivity({
    actor: user._id,
    actorName: user.name,
    actorEmail: user.email,
    actionType: 'FIRST_LOGIN_OTP_VERIFIED',
    targetType: 'AUTH',
    targetId: user._id.toString(),
    summary: `تأكيد رمز OTP وتسجيل الدخول لأول مرة بنجاح لـ ${user.email}`,
  });

  const token = signAccessToken(user._id, user.role);

  res.status(200).json({
    success: true,
    message: 'تم التحقق من الرمز وتسجيل الدخول بنجاح',
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      city: user.city,
      phone: user.phone,
      hasCompletedFirstLoginOtp: user.hasCompletedFirstLoginOtp,
    },
  });
});

const forgotPassword = asyncHandler(async (req, res, next) => {
  const { email } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail });
  if (user && user.isSuspended) {
    return next(new AppError('هذا الحساب معلق حالياً من قِبل مدير المنصة', 403));
  }
  if (!user) {
    return next(new AppError('لا يوجد حساب مسجل بهذا البريد الإلكتروني', 404));
  }

  const otp = generateNumericOtp(6);
  user.resetPasswordOtpHash = hashToken(otp);
  user.resetPasswordOtpExpires = new Date(Date.now() + 15 * 60 * 1000);
  user.resetPasswordVerified = false;
  await user.save();

  await sendEmail({
    to: user.email,
    subject: 'رمز استعادة كلمة المرور - بادل كتابك',
    text: `مرحباً ${user.name}، رمز التحقق لتغيير كلمة المرور هو: ${otp} (صالح لمدة 15 دقيقة).`,
    html: `<p>مرحباً <strong>${user.name}</strong>،</p><p>رمز التحقق لتغيير كلمة المرور هو: <strong style="font-size:20px;">${otp}</strong></p><p>صالح لمدة 15 دقيقة.</p>`,
  });

  res.status(200).json({
    success: true,
    message: 'تم التحقق من البريد الإلكتروني وإرسال رمز تغيير كلمة المرور',
  });
});

const verifyResetOtp = asyncHandler(async (req, res, next) => {
  const { email, otp } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select(
    '+resetPasswordOtpHash +resetPasswordOtpExpires +resetPasswordVerified'
  );

  if (!user || !user.resetPasswordOtpHash || !user.resetPasswordOtpExpires) {
    return next(new AppError('يرجى طلب رمز استعادة كلمة المرور أولاً', 400));
  }

  if (new Date() > user.resetPasswordOtpExpires) {
    return next(new AppError('انتهت صلاحية رمز التحقق، يرجى طلب رمز جديد', 400));
  }

  if (hashToken(String(otp).trim()) !== user.resetPasswordOtpHash) {
    return next(new AppError('رمز التحقق غير صحيح', 400));
  }

  user.resetPasswordVerified = true;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'تم التحقق من الرمز بنجاح، يمكنك الآن إدخال كلمة المرور الجديدة',
  });
});

const resetPassword = asyncHandler(async (req, res, next) => {
  const { email, otp, newPassword } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select(
    '+password +resetPasswordOtpHash +resetPasswordOtpExpires +resetPasswordVerified'
  );

  if (!user || !user.resetPasswordOtpHash || !user.resetPasswordOtpExpires) {
    return next(new AppError('طلب تغيير كلمة المرور غير صالح أو منتهي', 400));
  }

  if (new Date() > user.resetPasswordOtpExpires) {
    return next(new AppError('انتهت صلاحية الرمز، يرجى إعادة المحاولة', 400));
  }

  if (hashToken(String(otp).trim()) !== user.resetPasswordOtpHash) {
    return next(new AppError('رمز التحقق غير صحيح', 400));
  }

  user.password = newPassword;
  user.isEmailVerified = true;
  user.hasCompletedFirstLoginOtp = true;
  user.resetPasswordOtpHash = null;
  user.resetPasswordOtpExpires = null;
  user.resetPasswordVerified = false;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'تم تغيير كلمة المرور وتشفيرها بنجاح، يمكنك الآن تسجيل الدخول',
  });
});

const registerAdmin = asyncHandler(async (req, res, next) => {
  const { name, email, password, city, phone, adminSecret } = req.body;
  const configuredSecret = (
    process.env.ADMIN_SETUP_KEY ||
    process.env.ADMIN_REGISTRATION_KEY ||
    ''
  ).trim();

  if (!configuredSecret) {
    return next(
      new AppError('لم يتم ضبط مفتاح تسجيل المدير (ADMIN_SETUP_KEY) في إعدادات الخادم', 503)
    );
  }

  if (!adminSecret || String(adminSecret).trim() !== configuredSecret) {
    return next(
      new AppError('مفتاح صلاحية المدير غير صحيح؛ يُسمح بالتسجيل للمدير فقط', 403)
    );
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const emailCheck = await isRealEmailDomain(normalizedEmail);
  if (!emailCheck.valid) {
    return next(new AppError(emailCheck.reason || 'البريد الإلكتروني غير حقيقي', 400));
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return next(new AppError('هذا البريد الإلكتروني مسجل بالفعل', 409));
  }

  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password,
    role: 'admin',
    city: city ? String(city).trim() : '',
    phone: phone ? String(phone).trim() : '',
    isEmailVerified: true,
    hasCompletedFirstLoginOtp: true,
  });

  await recordActivity({
    actor: user._id,
    actorName: user.name,
    actorEmail: user.email,
    actionType: 'ADMIN_REGISTER',
    targetType: 'USER',
    targetId: user._id.toString(),
    summary: `تسجيل حساب مدير جديد ${user.name} (${user.email})`,
  });

  const token = signAccessToken(user._id, user.role);

  res.status(201).json({
    success: true,
    message: 'تم تسجيل حساب المدير بنجاح',
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      city: user.city,
      phone: user.phone,
      isEmailVerified: user.isEmailVerified,
      hasCompletedFirstLoginOtp: user.hasCompletedFirstLoginOtp,
    },
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

module.exports = {
  register,
  registerAdmin,
  verifyRegisterOtp,
  login,
  verifyFirstLoginOtp,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
  getMe,
};
