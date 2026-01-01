/**
 * PayoutRequest model
 * Tracks vendor payout requests
 */
const mongoose = require('mongoose');

const payoutRequestSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Vendor ID is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Payout amount is required'],
      min: 0,
    },
    method: {
      type: String,
      enum: ['BKASH', 'NAGAD', 'BANK'],
      required: [true, 'Payout method is required'],
    },
    accountInfo: {
      type: mongoose.Schema.Types.Mixed,
      required: [true, 'Account information is required'],
    },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'PAID'],
      default: 'PENDING',
    },
    adminNote: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for performance
payoutRequestSchema.index({ vendorId: 1 });
payoutRequestSchema.index({ status: 1 });
payoutRequestSchema.index({ createdAt: -1 });

module.exports = mongoose.model('PayoutRequest', payoutRequestSchema);

