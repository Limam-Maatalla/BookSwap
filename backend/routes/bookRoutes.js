const express = require('express');
const {
  getBooks,
  getMyBooks,
  getSwapInbox,
  createBook,
  updateBook,
  deleteBook,
  exchangeBook,
  respondToSwapRequest,
} = require('../controllers/bookController');
const { protect, optionalProtect } = require('../middleware/authMiddleware');
const { validateBookPayload } = require('../middleware/validationMiddleware');

const router = express.Router();

router.get('/', optionalProtect, getBooks);
router.get('/mine', protect, getMyBooks);
router.get('/swap-inbox', protect, getSwapInbox);
router.post('/', protect, validateBookPayload, createBook);
router.put('/:id', protect, validateBookPayload, updateBook);
router.patch('/:id', protect, updateBook);
router.delete('/:id', protect, deleteBook);
router.post('/:id/exchange', protect, exchangeBook);
router.patch('/:id/swap-requests/:requestId', protect, respondToSwapRequest);

module.exports = router;
