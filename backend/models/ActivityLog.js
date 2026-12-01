const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    actorName: {
      type: String,
      required: true,
    },
    actorEmail: {
      type: String,
      required: true,
    },
    actionType: {
      type: String,
      enum: [
        'REGISTER',
        'ADMIN_PROFILE_UPDATED',
        'ADMIN_REGISTER',
        'REGISTER_OTP_SENT',
        'LOGIN',
        'FIRST_LOGIN_OTP_SENT',
        'FIRST_LOGIN_OTP_VERIFIED',
        'BOOK_CREATED',
        'BOOK_PUBLISHED',
        'BOOK_DELETED',
        'BOOK_SWAP_REQUESTED',
        'BOOK_SWAPPED',
        'ACTIVITY_APPROVED',
        'ACTIVITY_REJECTED',
      ],
      required: true,
    },
    targetType: {
      type: String,
      enum: ['USER', 'BOOK', 'AUTH', 'ACTIVITY'],
      required: true,
    },
    targetId: {
      type: String,
      default: '',
    },
    summary: {
      type: String,
      required: true,
    },
    requiresApproval: {
      type: Boolean,
      default: false,
    },
    approvalStatus: {
      type: String,
      enum: ['not_required', 'pending', 'approved', 'rejected'],
      default: 'not_required',
    },
    isReadByAdmin: {
      type: Boolean,
      default: false,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ActivityLog', activityLogSchema);
