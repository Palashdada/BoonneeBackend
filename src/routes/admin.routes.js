/**
 * Admin routes
 * All routes require ADMIN role
 */
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/auth');
const {
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/category.controller');
const {
  getProductsByStatus,
  approveProduct,
  rejectProduct,
} = require('../controllers/product.controller');
const { getAllOrders, updateOrderStatus } = require('../controllers/order.controller');
const {
  getAllPayoutRequests,
  approvePayoutRequest,
  rejectPayoutRequest,
  markPayoutAsPaid,
} = require('../controllers/payout.controller');

// All admin routes require authentication and ADMIN role
router.use(protect);
router.use(authorize('ADMIN'));

// Category routes
router.post('/categories', createCategory);
router.patch('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

// Product routes
router.get('/products', getProductsByStatus);
router.patch('/products/:id/approve', approveProduct);
router.patch('/products/:id/reject', rejectProduct);

// Order routes
router.get('/orders', getAllOrders);
router.patch('/orders/:orderCode/status', updateOrderStatus);

// Payout routes
router.get('/payouts', getAllPayoutRequests);
router.patch('/payouts/:id/approve', approvePayoutRequest);
router.patch('/payouts/:id/reject', rejectPayoutRequest);
router.patch('/payouts/:id/paid', markPayoutAsPaid);

module.exports = router;

