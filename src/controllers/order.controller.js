/**
 * Order controller
 * Handles order operations for customers, vendors, and admins
 */
const Order = require('../models/Order');
const Product = require('../models/Product');
const { calculateTotals } = require('../utils/order');

// ==================== CUSTOMER ROUTES ====================

/**
 * Checkout - Create new order
 * POST /orders/checkout
 * Customer creates order from cart items
 */
const checkout = async (req, res, next) => {
  try {
    const { items, shippingAddress, paymentMethod, shippingFee } = req.body;
    const customerId = req.user.id;

    // Validate required fields
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least one item in the cart',
      });
    }

    if (!shippingAddress || !shippingAddress.name || !shippingAddress.phone || !shippingAddress.address || !shippingAddress.city) {
      return res.status(400).json({
        success: false,
        message: 'Please provide complete shipping address (name, phone, address, city)',
      });
    }

    // Validate and process each item
    const orderItems = [];
    const productIds = items.map((item) => item.productId);

    // Load all products at once
    const products = await Product.find({
      _id: { $in: productIds },
      status: 'APPROVED',
      isActive: true,
    });

    if (products.length !== productIds.length) {
      return res.status(400).json({
        success: false,
        message: 'One or more products are not available or not approved',
      });
    }

    // Create a map for quick lookup
    const productMap = {};
    products.forEach((product) => {
      productMap[product._id.toString()] = product;
    });

    // Process each cart item
    for (const cartItem of items) {
      const { productId, qty } = cartItem;

      if (!productId || !qty || qty < 1) {
        return res.status(400).json({
          success: false,
          message: 'Each item must have productId and qty (minimum 1)',
        });
      }

      const product = productMap[productId.toString()];

      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Product ${productId} not found or not available`,
        });
      }

      // Check stock availability
      if (product.stock < qty) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for product: ${product.title}. Available: ${product.stock}, Requested: ${qty}`,
        });
      }

      // Calculate item price (with discount)
      const itemPrice = product.discount > 0
        ? product.price * (1 - product.discount / 100)
        : product.price;

      // Create order item with snapshots
      orderItems.push({
        productId: product._id,
        storeId: product.storeId,
        vendorId: product.vendorId,
        titleSnapshot: product.title,
        priceSnapshot: parseFloat(itemPrice.toFixed(2)),
        qty,
        itemTotal: parseFloat((itemPrice * qty).toFixed(2)),
        itemStatus: 'PENDING',
      });
    }

    // Calculate totals
    const totals = calculateTotals(orderItems, shippingFee || 0);

    // Create order
    const order = await Order.create({
      customerId,
      shippingAddress,
      paymentMethod: paymentMethod || 'COD',
      subtotal: totals.subtotal,
      shippingFee: totals.shippingFee,
      grandTotal: totals.grandTotal,
      items: orderItems,
    });

    // Decrement stock for all products (using bulk operations for atomicity)
    const bulkOps = orderItems.map((item) => ({
      updateOne: {
        filter: { _id: item.productId },
        update: { $inc: { stock: -item.qty } },
      },
    }));

    await Product.bulkWrite(bulkOps);

    // Populate references
    await order.populate('customerId', 'name email');
    await order.populate('items.productId', 'title slug images');
    await order.populate('items.storeId', 'name slug');
    await order.populate('items.vendorId', 'name email');

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get customer's own orders
 * GET /orders
 */
const getMyOrders = async (req, res, next) => {
  try {
    const customerId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build query
    const query = { customerId };

    // Optional status filter
    if (req.query.status) {
      query.status = req.query.status;
    }

    // Get orders with pagination
    const orders = await Order.find(query)
      .populate('items.productId', 'title slug images')
      .populate('items.storeId', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Get total count
    const total = await Order.countDocuments(query);

    res.json({
      success: true,
      count: orders.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      orders,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get order details by order code
 * GET /orders/:orderCode
 * Only order owner can view
 */
const getOrderByCode = async (req, res, next) => {
  try {
    const { orderCode } = req.params;
    const customerId = req.user.id;

    const order = await Order.findOne({ orderCode })
      .populate('customerId', 'name email')
      .populate('items.productId', 'title slug images')
      .populate('items.storeId', 'name slug')
      .populate('items.vendorId', 'name email');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    // Verify ownership
    if (order.customerId._id.toString() !== customerId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only view your own orders',
      });
    }

    res.json({
      success: true,
      order,
    });
  } catch (error) {
    next(error);
  }
};

// ==================== VENDOR ROUTES ====================

/**
 * Get vendor's orders (only items belonging to vendor)
 * GET /vendor/orders
 */
const getVendorOrders = async (req, res, next) => {
  try {
    const vendorId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Find orders that contain items with this vendorId
    const orders = await Order.find({
      'items.vendorId': vendorId,
    })
      .populate('customerId', 'name email')
      .populate('items.productId', 'title slug images')
      .populate('items.storeId', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Filter items to show only vendor's items
    const filteredOrders = orders.map((order) => {
      const orderObj = order.toObject();
      orderObj.items = orderObj.items.filter(
        (item) => item.vendorId.toString() === vendorId.toString()
      );
      return orderObj;
    });

    // Get total count (orders with vendor's items)
    const total = await Order.countDocuments({
      'items.vendorId': vendorId,
    });

    res.json({
      success: true,
      count: filteredOrders.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      orders: filteredOrders,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update item status (vendor can only update their own items)
 * PATCH /vendor/orders/:orderCode/items/:itemId/status
 */
const updateItemStatus = async (req, res, next) => {
  try {
    const { orderCode, itemId } = req.params;
    const { itemStatus } = req.body;
    const vendorId = req.user.id;

    // Validate status
    const validStatuses = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
    if (!itemStatus || !validStatuses.includes(itemStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
      });
    }

    const order = await Order.findOne({ orderCode });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    // Find the item
    const item = order.items.id(itemId);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Order item not found',
      });
    }

    // Verify item belongs to vendor
    if (item.vendorId.toString() !== vendorId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only update status of your own items',
      });
    }

    // Update item status
    item.itemStatus = itemStatus;
    await order.save();

    // Populate references
    await order.populate('customerId', 'name email');
    await order.populate('items.productId', 'title slug images');
    await order.populate('items.storeId', 'name slug');
    await order.populate('items.vendorId', 'name email');

    res.json({
      success: true,
      message: 'Item status updated successfully',
      order,
    });
  } catch (error) {
    next(error);
  }
};

// ==================== ADMIN ROUTES ====================

/**
 * Get all orders (Admin only)
 * GET /admin/orders
 */
const getAllOrders = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build query
    const query = {};

    // Optional filters
    if (req.query.status) {
      query.status = req.query.status;
    }

    if (req.query.paymentStatus) {
      query.paymentStatus = req.query.paymentStatus;
    }

    // Get orders with pagination
    const orders = await Order.find(query)
      .populate('customerId', 'name email')
      .populate('items.productId', 'title slug images')
      .populate('items.storeId', 'name slug')
      .populate('items.vendorId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Get total count
    const total = await Order.countDocuments(query);

    res.json({
      success: true,
      count: orders.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      orders,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update order status (Admin only)
 * PATCH /admin/orders/:orderCode/status
 */
const updateOrderStatus = async (req, res, next) => {
  try {
    const { orderCode } = req.params;
    const { status } = req.body;

    // Validate status
    const validStatuses = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
      });
    }

    const order = await Order.findOne({ orderCode });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    order.status = status;
    await order.save();

    // Populate references
    await order.populate('customerId', 'name email');
    await order.populate('items.productId', 'title slug images');
    await order.populate('items.storeId', 'name slug');
    await order.populate('items.vendorId', 'name email');

    res.json({
      success: true,
      message: 'Order status updated successfully',
      order,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  // Customer
  checkout,
  getMyOrders,
  getOrderByCode,
  // Vendor
  getVendorOrders,
  updateItemStatus,
  // Admin
  getAllOrders,
  updateOrderStatus,
};

