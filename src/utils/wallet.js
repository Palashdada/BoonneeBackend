/**
 * Wallet utility functions
 * Handles commission calculation and wallet operations
 */
const VendorWallet = require('../models/VendorWallet');
const WalletLedger = require('../models/WalletLedger');
const config = require('../config/env');

/**
 * Calculate commission for an order item
 * @param {Number} itemTotal - Total amount for the item
 * @param {Number} commissionPct - Commission percentage (default from config)
 * @returns {Object} { commissionPct, commissionAmount, vendorNetAmount }
 */
const calculateCommission = (itemTotal, commissionPct = null) => {
  const pct = commissionPct !== null ? commissionPct : config.commissionPct;
  const commissionAmount = parseFloat(((itemTotal * pct) / 100).toFixed(2));
  const vendorNetAmount = parseFloat((itemTotal - commissionAmount).toFixed(2));

  return {
    commissionPct: pct,
    commissionAmount,
    vendorNetAmount,
  };
};

/**
 * Process wallet credits for a paid order
 * Creates wallet if missing, updates balance, and creates ledger entries
 * @param {Object} order - Order document
 * @returns {Promise<void>}
 */
const processOrderWalletCredits = async (order) => {
  // Check if already processed (idempotency)
  if (order.walletProcessed) {
    return;
  }

  // Process each item
  for (const item of order.items) {
    const vendorId = item.vendorId;

    // Calculate commission if not already calculated
    if (!item.commissionAmount && !item.vendorNetAmount) {
      const commission = calculateCommission(item.itemTotal);
      item.commissionPct = commission.commissionPct;
      item.commissionAmount = commission.commissionAmount;
      item.vendorNetAmount = commission.vendorNetAmount;
    }

    // Get or create vendor wallet
    let wallet = await VendorWallet.findOne({ vendorId });
    if (!wallet) {
      wallet = await VendorWallet.create({
        vendorId,
        balance: 0,
        totalEarned: 0,
        totalPaidOut: 0,
      });
    }

    // Update wallet balance
    wallet.balance = parseFloat((wallet.balance + item.vendorNetAmount).toFixed(2));
    wallet.totalEarned = parseFloat((wallet.totalEarned + item.vendorNetAmount).toFixed(2));

    await wallet.save();

    // Create ledger entries
    // SALE_CREDIT - Full item total
    await WalletLedger.create({
      vendorId,
      type: 'SALE_CREDIT',
      amount: item.itemTotal,
      orderCode: order.orderCode,
      note: `Sale credit for order ${order.orderCode}`,
    });

    // COMMISSION_DEBIT - Commission deducted
    await WalletLedger.create({
      vendorId,
      type: 'COMMISSION_DEBIT',
      amount: item.commissionAmount,
      orderCode: order.orderCode,
      note: `Commission (${item.commissionPct}%) for order ${order.orderCode}`,
    });
  }

  // Mark order as processed
  order.walletProcessed = true;
  await order.save();
};

module.exports = {
  calculateCommission,
  processOrderWalletCredits,
};

