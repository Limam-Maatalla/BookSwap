const mongoose = require('mongoose');

const swapRequestSchema = new mongoose.Schema(
  {
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    requesterName: {
      type: String,
      required: true,
    },
    requesterEmail: {
      type: String,
      default: '',
    },
    requesterPhone: {
      type: String,
      default: '',
    },
    contactMethod: {
      type: String,
      enum: ['whatsapp', 'telegram'],
      default: 'whatsapp',
    },
    contactHandle: {
      type: String,
      default: '',
    },
    offeredBookTitle: {
      type: String,
      required: true,
    },
    offeredBookImage: {
      type: String,
      default: '',
    },
    message: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'عنوان الكتاب مطلوب'],
      trim: true,
      minlength: [2, 'عنوان الكتاب قصير جداً'],
      maxlength: [120, 'عنوان الكتاب طويل جداً'],
    },
    author: {
      type: String,
      required: [true, 'اسم المؤلف مطلوب'],
      trim: true,
      minlength: [2, 'اسم المؤلف قصير جداً'],
      maxlength: [100, 'اسم المؤلف طويل جداً'],
    },
    city: {
      type: String,
      required: [true, 'المدينة مطلوبة'],
      trim: true,
      minlength: [2, 'المدينة قصيرة جداً'],
      maxlength: [80, 'المدينة طويلة جداً'],
    },
    phone: {
      type: String,
      required: [true, 'رقم الهاتف مطلوب'],
      trim: true,
      minlength: [8, 'رقم الهاتف غير صالح'],
      maxlength: [20, 'رقم الهاتف غير صالح'],
    },
    description: {
      type: String,
      required: [true, 'وصف الكتاب مطلوب'],
      trim: true,
      minlength: [10, 'وصف الكتاب يجب أن يكون 10 أحرف على الأقل'],
      maxlength: [600, 'وصف الكتاب طويل جداً'],
    },
    image: {
      type: String,
      default: '',
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'مالك الكتاب مطلوب'],
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
    // Private swap requests visible ONLY to the book owner & the requester
    swapRequests: {
      type: [swapRequestSchema],
      default: [],
    },
    // Public confirmed swap fields (populated ONLY when book owner clicks "موافق")
    isSwapped: {
      type: Boolean,
      default: false,
    },
    swapRequestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    swapRequesterName: {
      type: String,
      default: '',
    },
    offeredBookTitle: {
      type: String,
      default: '',
    },
    offeredBookImage: {
      type: String,
      default: '',
    },
    swappedAt: {
      type: Date,
      default: null,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Book', bookSchema);
