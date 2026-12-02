# بادل كتابك (BookSwap) v2 — Cloudinary + WebSockets (Socket.IO)

تمت إضافة:
1. رفع صور الكتب مباشرة إلى **Cloudinary** عبر `backend/config/cloudinary.js` وربطها بـ `createBook` (مع إرجاع الصورة تلقائياً في حال عدم ضبط مفاتيح Cloudinary بعد).
2. إشعارات فورية للمدير عبر **WebSockets (`socket.io` + `socket.io-client`)** في غرفة `admins` الموثّقة بـ JWT عند حدوث أي نشاط جديد أو طلب موافقة.
