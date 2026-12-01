#  بادل كتابك (BookSwap)

منصة ويب متكاملة (**Full-Stack**) لمبادلة الكتب بين القراء، تتيح للمستخدمين عرض كتبهم، البحث حسب العنوان أو المؤلف أو المدينة، إرسال طلبات تبديل خاصة مرفقة بصورة الكتاب المقابل ووسائل التواصل المباشر (WhatsApp / Telegram)، مع لوحة تحكم ومراقبة فورية للمدير عبر **WebSockets (Socket.IO)**، وتخزين الصور عبر **Cloudinary**، ودعم الوضع الليلي والنهاري واللغتين العربية والإنجليزية.

---

## المميزات الرئيسية

### للمستخدمين (القراء)
* **المصادقة والتحقق الأمني:**
  * إنشاء حساب جديد مع التحقق من صحة نطاق البريد الإلكتروني (DNS/MX) وإرسال رمز تحقق **OTP** عبر البريد الإلكتروني لتأكيد الحساب.
  * تسجيل الدخول مع دعم التحقق بخطوتين (**First-Login OTP**) واستعادة كلمة المرور عبر رمز تحقق مشفر (**SHA-256**).
* **إدارة الكتب الشخصية:**
  * إضافة كتاب جديد مع صورة الغلاف (تُرفع إلى **Cloudinary**)، المدينة، ورقم التواصل.
  * تعديل بيانات الكتاب أو حذفه من قِبل مالكه فقط، مع تنبيهات ذكية عند وجود طلبات تبديل معلقة أو كتب مُبدَّلة مسبقاً.
* **نظام التبادل الخاص والمباشر:**
  * إرسال طلب تبديل خاص لصاحب الكتاب يتضمن عنوان وصورة الكتاب المقابل ووسيلة التواصل (WhatsApp أو Telegram).
  * صندوق وارد وصادر لرسائل التبديل (**Swap Inbox**) يتيح لمالك الكتاب الموافقة (`موافق`) أو الرفض (`رفض`)، ولا تظهر حالة **«تم التبادل»** للعموم إلا بعد موافقة الطرفين.
* **واجهة مستخدم عصرية:**
  * دعم كامل للغتين **العربية (RTL)** و**الإنجليزية (LTR)**.
  * تبديل سلس بين **الوضع الليلي (Dark Mode)** و**الوضع النهاري (Light Mode)**.

###  لمدير المنصة (Admin)
* **لوحة تحكم ومراقبة فورية (Real-Time):**
  * إشعارات لحظية للمدير عبر **Socket.IO** في غرفة `admins` الموثقة بـ JWT عند أي نشاط جديد (تسجيل حساب، إضافة كتاب، طلب تبديل، تعديل أو حذف).
* **إدارة المحتوى والمستخدمين:**
  * مراجعة الكتب الجديدة والموافقة على نشرها أو رفضها.
  * تعليق أو إلغاء تعليق حسابات المستخدمين المخالفين.
  * التدخل لإلغاء أو رفض عمليات التبادل عند الحاجة.
  * سجل كامل للأنشطة (**Activity Logs**) مع عداد للإشعارات غير المقروءة.

### الأمان والحماية (Security)
* تشفير كلمات المرور باستخدام **bcryptjs** والمصادقة عبر رموز **JWT**.
* حماية الخادم باستخدام **Helmet** و**CORS** و**HPP** و**Rate Limiting** للحد من الطلبات المتكررة ومنع هجمات القوة الغاشمة.
* تعقيم المدخلات (**Input Sanitization**) لمنع حقن NoSQL وXSS.

---

## التقنيات المستخدمة (Tech Stack)

| الطبقة | التقنيات والأدوات |
| :--- | :--- |
| **الواجهة الأمامية (Frontend)** | React 18, Vite, Tailwind CSS v4, React Router v6, Axios, Socket.IO Client |
| **الواجهة الخلفية (Backend)** | Node.js, Express.js, Mongoose, Socket.IO, JSON Web Token (JWT), bcryptjs, Nodemailer |
| **قاعدة البيانات والتخزين** | MongoDB, Cloudinary (لتخزين صور الكتب) |
| **الأمان والمراقبة** | Helmet, Express Rate Limit, HPP, CORS, Morgan |

---

## هيكلية المشروع (Project Structure)

```text
bookswap-platform-v2/
├── backend/
│   ├── config/          # إعدادات قاعدة البيانات (db.js) و Cloudinary
│   ├── controllers/     # منطق الأعمال (authController, bookController, adminController)
│   ├── middleware/      # الحماية، المصادقة، التحقق من المدخلات، ومعالجة الأخطاء
│   ├── models/          # نماذج Mongoose (User, Book, ActivityLog)
│   ├── routes/          # مسارات API (/api/auth, /api/books, /api/admin)
│   ├── scripts/         # سكربت إعداد حساب المدير (makeAdmin.js)
│   ├── utils/           # أدوات JWT, OTP, البريد الإلكتروني, التعقيم, و Socket.IO
│   ├── server.js        # نقطة انطلاق الخادم و WebSockets
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/         # عميل Axios وعميل Socket.IO
│   │   ├── components/  # المكونات (Navbar, Footer, BookCard, AddBookForm, ...)
│   │   ├── context/     # إدارة حالة المصادقة (AuthContext) واللغة/الثيم (PreferencesContext)
│   │   ├── pages/       # الصفحات (Home, Login, Register, ForgotPassword, SwapInbox, AdminDashboard, Policy)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── README.md
```

---

## التثبيت والتشغيل المحلي (Local Setup)

### 1. متطلبات التشغيل
* **Node.js** (الإصدار 18 أو أحدث)
* **MongoDB** (محلي أو عبر MongoDB Atlas)
* حساب **Cloudinary** (اختياري؛ في حال عدم ضبطه تُحفظ الصور بصيغة Data URL تلقائياً)
* حساب **SMTP** مثل Gmail App Password (اختياري؛ في حال عدم ضبطه تُطبع رموز OTP في الطرفية بوضع التطوير)

### 2. إعداد وتشغيل الخادم الخلفي (`backend`)

```bash
cd backend
npm install
```

أنشئ ملف `.env` داخل مجلد `backend` وأضف المتغيرات التالية:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/bookswap
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# تفعيل موافقة المدير قبل نشر الكتب (true أو false)
ADMIN_APPROVAL_REQUIRED=true

# مفتاح تسجيل حساب مدير جديد من الواجهة
ADMIN_SETUP_KEY=your_admin_secret_key

# إعدادات Cloudinary (اختياري)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# إعدادات البريد الإلكتروني SMTP لإرسال رموز OTP (اختياري)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
APP_NAME=بادل كتابك
```

لتشغيل الخادم في وضع التطوير:
```bash
npm run dev
```

لإنشاء أو ترقية حساب مدير عبر سطر الأوامر:
```bash
npm run admin:setup admin@example.com "StrongPass123!" "Admin Name"
```

### 3. إعداد وتشغيل الواجهة الأمامية (`frontend`)

افتح طرفية جديدة وانتقل إلى مجلد `frontend`:

```bash
cd frontend
npm install
```

أنشئ ملف `.env` داخل مجلد `frontend` (عند الحاجة لتغيير رابط الخادم):

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

لتشغيل الواجهة الأمامية:
```bash
npm run dev
```

ثم افتح المتصفح على العنوان: `http://localhost:5173`

---

## أهم مسارات API

| المسار | الوصف | الصلاحية |
| :--- | :--- | :--- |
| `POST /api/auth/register` | إنشاء حساب وإرسال رمز OTP | عام |
| `POST /api/auth/login` | تسجيل الدخول | عام |
| `GET /api/auth/me` | جلب بيانات المستخدم الحالي | مسجل الدخول |
| `GET /api/books` | عرض الكتب المنشورة (وكتب المستخدم المعلقة) | عام / اختياري |
| `POST /api/books` | إضافة كتاب جديد | مسجل الدخول |
| `PUT /api/books/:id` | تعديل بيانات كتاب | مالك الكتاب |
| `DELETE /api/books/:id` | حذف كتاب | مالك الكتاب |
| `POST /api/books/:id/exchange` | إرسال طلب تبديل خاص | مسجل الدخول |
| `PATCH /api/books/:id/swap-requests/:requestId` | قبول أو رفض طلب تبديل | مالك الكتاب |
| `GET /api/books/swap-inbox` | صندوق رسائل التبديل الواردة والصادرة | مسجل الدخول |
| `GET /api/admin/overview` | إحصائيات وسجل نشاطات المنصة | المدير (`admin`) |
| `PATCH /api/admin/activities/:id/review` | الموافقة على نشر كتاب أو رفضه | المدير (`admin`) |

---

## 📄 الترخيص

هذا المشروع مطوَّر لأغراض تعليمية ومجتمعية لتسهيل تبادل الكتب والمعرفة.