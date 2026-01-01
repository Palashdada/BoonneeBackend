/**
 * Customer order routes
 * All routes require CUSTOMER role
 */
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/auth');
const { checkout, getMyOrders, getOrderByCode } = require('../controllers/order.controller');

// All customer order routes require authentication and CUSTOMER role
router.use(protect);
router.use(authorize('CUSTOMER'));

// Order routes
router.post('/checkout', checkout);
router.get('/', getMyOrders);
router.get('/:orderCode', getOrderByCode);

module.exports = router;

