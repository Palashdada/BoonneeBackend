/**
 * Order model
 * Supports multi-vendor orders with item-level status tracking
 */
const mongoose = require('mongoose');
const { generateOrderCode } = require('../utils/order');

// Item schema (embedded in Order)
const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Store',
      required: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    titleSnapshot: {
      type: String,
      required: true,
    },
    priceSnapshot: {
      type: Number,
      required: true,
      min: 0,
    },
    qty: {
      type: Number,
      required: true,
      min: 1,
    },
    itemTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    commissionPct: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    commissionAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    vendorNetAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    itemStatus: {
      type: String,
      enum: ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'],
      default: 'PENDING',
    },
  },
  { _id: true }
);

const orderSchema = new mongoose.Schema(
  {
    orderCode: {
      type: String,
      unique: true,
      required: true,
      uppercase: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Customer ID is required'],
    },
    shippingAddress: {
      name: {
        type: String,
        required: [true, 'Shipping name is required'],
        trim: true,
      },
      phone: {
        type: String,
        required: [true, 'Shipping phone is required'],
        trim: true,
      },
      address: {
        type: String,
        required: [true, 'Shipping address is required'],
        trim: true,
      },
      city: {
        type: String,
        required: [true, 'Shipping city is required'],
        trim: true,
      },
      area: {
        type: String,
        default: '',
        trim: true,
      },
    },
    paymentMethod: {
      type: String,
      enum: ['COD', 'ONLINE'],
      default: 'COD',
    },
    paymentStatus: {
      type: String,
      enum: ['UNPAID', 'PAID'],
      default: 'UNPAID',
    },
    transactionId: {
      type: String,
      default: '',
      trim: true,
    },
    sessionKey: {
      type: String,
      default: '',
      trim: true,
    },
    valId: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'],
      default: 'PENDING',
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    shippingFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    grandTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    walletProcessed: {
      type: Boolean,
      default: false,
    },
    items: [orderItemSchema],
  },
  {
    timestamps: true,
  }
);

// Indexes for performance
orderSchema.index({ orderCode: 1 });
orderSchema.index({ customerId: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ 'items.vendorId': 1 }); // For vendor queries

// Generate order code before saving
orderSchema.pre('save', async function (next) {
  if (!this.orderCode) {
    let orderCode = generateOrderCode();
    let isUnique = false;
    let attempts = 0;
    const maxAttempts = 10;

    // Ensure uniqueness
    while (!isUnique && attempts < maxAttempts) {
      const existing = await mongoose.model('Order').findOne({ orderCode });
      if (!existing) {
        isUnique = true;
      } else {
        orderCode = generateOrderCode();
        attempts++;
      }
    }

    if (!isUnique) {
      return next(new Error('Failed to generate unique order code'));
    }

    this.orderCode = orderCode;
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);

