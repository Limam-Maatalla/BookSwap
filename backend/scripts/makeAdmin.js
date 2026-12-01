require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const run = async () => {
  try {
    const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
    if (!uri) {
      throw new Error('لم يتم العثور على متغير الاتصال بقاعدة البيانات (MONGODB_URI)');
    }

    const email = (process.env.ADMIN_EMAIL || process.argv[2] || '').trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || process.argv[3] || '';
    const name = (process.env.ADMIN_NAME || process.argv[4] || 'Platform Admin').trim();

    if (!email) {
      throw new Error(
        'يرجى تمرير البريد الإلكتروني للمدير: node scripts/makeAdmin.js admin@example.com "StrongPass123!" "Admin Name"'
      );
    }

    await mongoose.connect(uri);

    let user = await User.findOne({ email }).select('+password');
    if (user) {
      user.role = 'admin';
      user.hasCompletedFirstLoginOtp = true;
      if (password) {
        user.password = password;
      }
      await user.save();
      console.log(`تمت ترقية الحساب (${email}) إلى صلاحية المدير (admin) بنجاح.`);
    } else {
      if (!password || password.length < 8) {
        throw new Error('الحساب غير موجود؛ يرجى إدخال كلمة مرور لا تقل عن 8 أحرف لإنشاء حساب المدير.');
      }
      user = await User.create({
        name,
        email,
        password,
        role: 'admin',
        hasCompletedFirstLoginOtp: true,
      });
      console.log(`تم إنشاء حساب المدير الجديد (${email}) بنجاح.`);
    }
  } catch (err) {
    console.error('خطأ:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
