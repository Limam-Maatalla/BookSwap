const express = require('express');
const {
  getOverview,
  markNotificationsRead,
  reviewActivity,
  toggleSuspendUser,
  rejectSwapByAdmin,
} = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/overview', getOverview);
router.patch('/notifications/read', markNotificationsRead);
router.patch('/activities/:id/review', reviewActivity);
router.patch('/users/:userId/suspend', toggleSuspendUser);
router.patch('/books/:bookId/reject-swap', rejectSwapByAdmin);
router.patch('/books/:bookId/swap-requests/:requestId/reject', rejectSwapByAdmin);

module.exports = router;
