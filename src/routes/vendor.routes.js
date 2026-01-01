/**
 * Vendor routes
 * All routes require VENDOR role
 */
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/auth');
const { createStore, getMyStore, updateStore } = require('../controllers/store.controller');
const {
  createProduct,
  getMyProducts,
  updateMyProduct,
  deleteMyProduct,
} = require('../controllers/product.controller');
const { getVendorOrders, updateItemStatus } = require('../controllers/order.controller');
const { getMyWallet, getMyLedger } = require('../controllers/wallet.controller');
const { createPayoutRequest, getMyPayoutRequests } = require('../controllers/payout.controller');

// All vendor routes require authentication and VENDOR role
router.use(protect);
router.use(authorize('VENDOR'));

// Store routes
router.post('/store', createStore);
router.get('/store', getMyStore);
router.patch('/store', updateStore);

// Product routes
router.post('/products', createProduct);
router.get('/products', getMyProducts);
router.patch('/products/:id', updateMyProduct);
router.delete('/products/:id', deleteMyProduct);

// Order routes
router.get('/orders', getVendorOrders);
router.patch('/orders/:orderCode/items/:itemId/status', updateItemStatus);

// Wallet routes
router.get('/wallet', getMyWallet);
router.get('/ledger', getMyLedger);

// Payout routes
router.post('/payouts', createPayoutRequest);
router.get('/payouts', getMyPayoutRequests);

module.exports = router;

