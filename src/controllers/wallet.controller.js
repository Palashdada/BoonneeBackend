/**
 * Wallet controller
 * Handles vendor wallet operations
 */
const VendorWallet = require('../models/VendorWallet');
const WalletLedger = require('../models/WalletLedger');

/**
 * Get vendor's wallet
 * GET /vendor/wallet
 */
const getMyWallet = async (req, res, next) => {
  try {
    const vendorId = req.user.id;

    let wallet = await VendorWallet.findOne({ vendorId });

    // Create wallet if it doesn't exist
    if (!wallet) {
      wallet = await VendorWallet.create({
        vendorId,
        balance: 0,
        totalEarned: 0,
        totalPaidOut: 0,
      });
    }

    res.json({
      success: true,
      wallet,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get vendor's wallet ledger
 * GET /vendor/ledger?page=1&limit=10
 */
const getMyLedger = async (req, res, next) => {
  try {
    const vendorId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    // Optional filters
    const query = { vendorId };
    if (req.query.type) {
      query.type = req.query.type;
    }

    // Get ledger entries with pagination
    const ledger = await WalletLedger.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Get total count
    const total = await WalletLedger.countDocuments(query);

    res.json({
      success: true,
      count: ledger.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      ledger,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyWallet,
  getMyLedger,
};

