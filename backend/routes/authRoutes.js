const express = require('express');
const {
  register,
  registerAdmin,
  verifyRegisterOtp,
  login,
  verifyFirstLoginOtp,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
  getMe,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const {
  validateRegister,
  validateLogin,
  validateForgotPassword,
  validateVerifyResetOtp,
  validateResetPassword,
} = require('../middleware/validationMiddleware');

const router = express.Router();

router.post('/register', validateRegister, register);
router.post('/verify-register-otp', verifyRegisterOtp);
router.post('/admin/register', registerAdmin);
router.post('/login', validateLogin, login);
router.post('/verify-first-login-otp', verifyFirstLoginOtp);
router.post('/forgot-password', validateForgotPassword, forgotPassword);
router.post('/verify-reset-otp', validateVerifyResetOtp, verifyResetOtp);
router.post('/reset-password', validateResetPassword, resetPassword);
router.get('/me', protect, getMe);

module.exports = router;
