/**
 * VendorWallet model
 * Tracks vendor wallet balance and earnings
 */
const mongoose = require('mongoose');

const vendorWalletSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Vendor ID is required'],
      unique: true,
    },
    balance: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalEarned: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalPaidOut: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Index for performance
vendorWalletSchema.index({ vendorId: 1 });

module.exports = mongoose.model('VendorWallet', vendorWalletSchema);

