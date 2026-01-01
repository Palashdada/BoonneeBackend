/**
 * Payment routes
 * SSLCommerz payment integration
 */
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/auth');
const {
  initPayment,
  paymentSuccess,
  paymentFail,
  paymentCancel,
  paymentIPN,
} = require('../controllers/payment.controller');

// Customer route - requires authentication and CUSTOMER role
router.post('/sslcommerz/init', protect, authorize('CUSTOMER'), initPayment);

// Public callback routes - called by SSLCommerz
// Support both POST and GET for compatibility
router.post('/sslcommerz/success', paymentSuccess);
router.get('/sslcommerz/success', paymentSuccess);
router.post('/sslcommerz/fail', paymentFail);
router.get('/sslcommerz/fail', paymentFail);
router.post('/sslcommerz/cancel', paymentCancel);
router.get('/sslcommerz/cancel', paymentCancel);
router.post('/sslcommerz/ipn', paymentIPN);

module.exports = router;

