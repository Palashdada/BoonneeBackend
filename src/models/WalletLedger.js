/**
 * WalletLedger model
 * Tracks all wallet transactions
 */
const mongoose = require('mongoose');

const walletLedgerSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Vendor ID is required'],
    },
    type: {
      type: String,
      enum: ['SALE_CREDIT', 'COMMISSION_DEBIT', 'PAYOUT_DEBIT', 'REFUND_DEBIT'],
      required: [true, 'Ledger type is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: 0,
    },
    orderCode: {
      type: String,
      default: '',
      trim: true,
    },
    note: {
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
walletLedgerSchema.index({ vendorId: 1 });
walletLedgerSchema.index({ createdAt: -1 });
walletLedgerSchema.index({ type: 1 });
walletLedgerSchema.index({ orderCode: 1 });

module.exports = mongoose.model('WalletLedger', walletLedgerSchema);

