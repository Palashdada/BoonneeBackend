/**
 * Payment controller
 * Handles SSLCommerz payment integration
 */
const Order = require('../models/Order');
const config = require('../config/env');
const SSLCommerzPayment = require('sslcommerz-lts').SSLCommerzPayment;
const { processOrderWalletCredits } = require('../utils/wallet');

/**
 * Initialize SSLCommerz payment session
 * POST /payments/sslcommerz/init
 * Customer only - for their own orders
 */
const initPayment = async (req, res, next) => {
  try {
    const { orderCode } = req.body;
    const customerId = req.user.id;

    if (!orderCode) {
      return res.status(400).json({
        success: false,
        message: 'Order code is required',
      });
    }

    // Find order
    const order = await Order.findOne({ orderCode });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    // Verify ownership
    if (order.customerId.toString() !== customerId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only initiate payment for your own orders',
      });
    }

    // Check if order is already paid
    if (order.paymentStatus === 'PAID') {
      return res.status(400).json({
        success: false,
        message: 'Order is already paid',
      });
    }

    // Check if payment method is ONLINE
    if (order.paymentMethod !== 'ONLINE') {
      return res.status(400).json({
        success: false,
        message: 'Order payment method is not ONLINE',
      });
    }

    // Check if transaction already exists
    if (order.transactionId) {
      return res.status(400).json({
        success: false,
        message: 'Payment session already initiated for this order',
      });
    }

    // Validate SSLCommerz config
    if (!config.sslczStoreId || !config.sslczStorePasswd) {
      return res.status(500).json({
        success: false,
        message: 'SSLCommerz configuration is missing',
      });
    }

    // Generate unique transaction ID
    const tranId = `${orderCode}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    // Initialize SSLCommerz
    const sslcommerz = new SSLCommerzPayment(
      config.sslczStoreId,
      config.sslczStorePasswd,
      config.sslczIsLive
    );

    // Prepare payment data
    const paymentData = {
      total_amount: order.grandTotal,
      currency: 'BDT',
      tran_id: tranId,
      success_url: `${config.backendBaseUrl}/payments/sslcommerz/success`,
      fail_url: `${config.backendBaseUrl}/payments/sslcommerz/fail`,
      cancel_url: `${config.backendBaseUrl}/payments/sslcommerz/cancel`,
      ipn_url: `${config.backendBaseUrl}/payments/sslcommerz/ipn`,
      shipping_method: 'Courier',
      product_name: `Order ${order.orderCode}`,
      product_category: 'General',
      product_profile: 'general',
      cus_name: order.shippingAddress.name,
      cus_email: req.user.email || 'customer@example.com',
      cus_add1: order.shippingAddress.address,
      cus_add2: order.shippingAddress.area || '',
      cus_city: order.shippingAddress.city,
      cus_state: order.shippingAddress.city,
      cus_postcode: '1000',
      cus_country: 'Bangladesh',
      cus_phone: order.shippingAddress.phone,
      cus_fax: order.shippingAddress.phone,
      ship_name: order.shippingAddress.name,
      ship_add1: order.shippingAddress.address,
      ship_add2: order.shippingAddress.area || '',
      ship_city: order.shippingAddress.city,
      ship_state: order.shippingAddress.city,
      ship_postcode: '1000',
      ship_country: 'Bangladesh',
    };

    // Initiate payment session
    const session = await sslcommerz.init(paymentData);

    if (!session || !session.GatewayPageURL) {
      return res.status(500).json({
        success: false,
        message: 'Failed to initialize payment session',
      });
    }

    // Store transaction ID and session key on order
    order.transactionId = tranId;
    order.sessionKey = session.sessionkey || '';
    await order.save();

    res.json({
      success: true,
      message: 'Payment session initialized',
      GatewayPageURL: session.GatewayPageURL,
      tranId,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Validate payment using SSLCommerz validation API
 * @param {String} valId - Validation ID from SSLCommerz
 * @returns {Object} Validation result
 */
const validatePayment = async (valId) => {
  try {
    if (!config.sslczStoreId || !config.sslczStorePasswd) {
      throw new Error('SSLCommerz configuration is missing');
    }

    const sslcommerz = new SSLCommerzPayment(
      config.sslczStoreId,
      config.sslczStorePasswd,
      config.sslczIsLive
    );

    const validationResult = await sslcommerz.validate({ val_id: valId });

    return validationResult;
  } catch (error) {
    throw error;
  }
};

/**
 * Update order payment status after successful validation
 * @param {Object} order - Order document
 * @param {Object} validationResult - Validation result from SSLCommerz
 */
const updateOrderAfterPayment = async (order, validationResult) => {
  // Update payment status
  order.paymentStatus = 'PAID';
  order.valId = validationResult.val_id || '';

  // Update order status to CONFIRMED if not already
  if (order.status === 'PENDING') {
    order.status = 'CONFIRMED';
  }

  // Update all item statuses to CONFIRMED
  order.items.forEach((item) => {
    if (item.itemStatus === 'PENDING') {
      item.itemStatus = 'CONFIRMED';
    }
  });

  await order.save();

  // Process wallet credits (commission calculation and wallet updates)
  await processOrderWalletCredits(order);
};

/**
 * Payment success callback
 * POST/GET /payments/sslcommerz/success
 * Public route - called by SSLCommerz
 */
const paymentSuccess = async (req, res, next) => {
  try {
    const { val_id, tran_id, status } = req.body || req.query;

    if (!val_id || !tran_id) {
      return res.redirect(`${config.frontendBaseUrl}/payment/failed?error=missing_params`);
    }

    // Find order by transaction ID
    const order = await Order.findOne({ transactionId: tran_id });

    if (!order) {
      return res.redirect(`${config.frontendBaseUrl}/payment/failed?error=order_not_found`);
    }

    // If already paid, redirect to success
    if (order.paymentStatus === 'PAID') {
      return res.redirect(`${config.frontendBaseUrl}/payment/success?orderCode=${order.orderCode}`);
    }

    // Validate payment with SSLCommerz
    try {
      const validationResult = await validatePayment(val_id);

      // Check if payment is valid
      if (
        validationResult.status === 'VALID' ||
        validationResult.status === 'VALIDATED' ||
        status === 'VALID'
      ) {
        // Verify amount matches
        if (parseFloat(validationResult.amount) !== order.grandTotal) {
          console.error('Payment amount mismatch', {
            expected: order.grandTotal,
            received: validationResult.amount,
          });
          return res.redirect(`${config.frontendBaseUrl}/payment/failed?error=amount_mismatch`);
        }

        // Update order
        await updateOrderAfterPayment(order, validationResult);

        // Redirect to frontend success page
        return res.redirect(
          `${config.frontendBaseUrl}/payment/success?orderCode=${order.orderCode}`
        );
      } else {
        // Payment validation failed
        return res.redirect(`${config.frontendBaseUrl}/payment/failed?error=validation_failed`);
      }
    } catch (validationError) {
      console.error('Payment validation error:', validationError);
      return res.redirect(`${config.frontendBaseUrl}/payment/failed?error=validation_error`);
    }
  } catch (error) {
    next(error);
  }
};

/**
 * Payment fail callback
 * POST/GET /payments/sslcommerz/fail
 * Public route - called by SSLCommerz
 */
const paymentFail = async (req, res, next) => {
  try {
    const { tran_id } = req.body || req.query;

    if (tran_id) {
      const order = await Order.findOne({ transactionId: tran_id });
      if (order) {
        // Log failure but don't change order status
        console.log(`Payment failed for order: ${order.orderCode}`);
      }
    }

    // Redirect to frontend failure page
    res.redirect(`${config.frontendBaseUrl}/payment/failed`);
  } catch (error) {
    next(error);
  }
};

/**
 * Payment cancel callback
 * POST/GET /payments/sslcommerz/cancel
 * Public route - called by SSLCommerz
 */
const paymentCancel = async (req, res, next) => {
  try {
    const { tran_id } = req.body || req.query;

    if (tran_id) {
      const order = await Order.findOne({ transactionId: tran_id });
      if (order) {
        // Log cancellation but don't change order status
        console.log(`Payment cancelled for order: ${order.orderCode}`);
      }
    }

    // Redirect to frontend cancellation page
    res.redirect(`${config.frontendBaseUrl}/payment/cancelled`);
  } catch (error) {
    next(error);
  }
};

/**
 * IPN (Instant Payment Notification) callback
 * POST /payments/sslcommerz/ipn
 * Public route - called by SSLCommerz server-to-server
 */
const paymentIPN = async (req, res, next) => {
  try {
    const { val_id, tran_id, status } = req.body;

    if (!val_id || !tran_id) {
      return res.status(400).json({
        success: false,
        message: 'Missing required parameters',
      });
    }

    // Find order by transaction ID
    const order = await Order.findOne({ transactionId: tran_id });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    // If already paid, return success
    if (order.paymentStatus === 'PAID') {
      return res.status(200).json({
        success: true,
        message: 'Order already paid',
      });
    }

    // Validate payment with SSLCommerz
    try {
      const validationResult = await validatePayment(val_id);

      // Check if payment is valid
      if (
        validationResult.status === 'VALID' ||
        validationResult.status === 'VALIDATED' ||
        status === 'VALID'
      ) {
        // Verify amount matches
        if (parseFloat(validationResult.amount) !== order.grandTotal) {
          console.error('Payment amount mismatch in IPN', {
            expected: order.grandTotal,
            received: validationResult.amount,
          });
          return res.status(400).json({
            success: false,
            message: 'Amount mismatch',
          });
        }

        // Update order
        await updateOrderAfterPayment(order, validationResult);

        return res.status(200).json({
          success: true,
          message: 'Payment validated and order updated',
        });
      } else {
        return res.status(400).json({
          success: false,
          message: 'Payment validation failed',
        });
      }
    } catch (validationError) {
      console.error('IPN validation error:', validationError);
      return res.status(500).json({
        success: false,
        message: 'Validation error',
      });
    }
  } catch (error) {
    next(error);
  }
};

module.exports = {
  initPayment,
  paymentSuccess,
  paymentFail,
  paymentCancel,
  paymentIPN,
};

