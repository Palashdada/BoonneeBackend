/**
 * Payout controller
 * Handles vendor payout requests
 */
const PayoutRequest = require('../models/PayoutRequest');
const VendorWallet = require('../models/VendorWallet');
const WalletLedger = require('../models/WalletLedger');

// ==================== VENDOR ROUTES ====================

/**
 * Create payout request
 * POST /vendor/payouts
 */
const createPayoutRequest = async (req, res, next) => {
  try {
    const vendorId = req.user.id;
    const { amount, method, accountInfo } = req.body;

    // Validate required fields
    if (!amount || !method || !accountInfo) {
      return res.status(400).json({
        success: false,
        message: 'Please provide amount, method, and accountInfo',
      });
    }

    // Validate amount
    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Payout amount must be greater than 0',
      });
    }

    // Validate method
    if (!['BKASH', 'NAGAD', 'BANK'].includes(method)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payout method. Must be BKASH, NAGAD, or BANK',
      });
    }

    // Get vendor wallet
    let wallet = await VendorWallet.findOne({ vendorId });
    if (!wallet) {
      wallet = await VendorWallet.create({
        vendorId,
        balance: 0,
        totalEarned: 0,
        totalPaidOut: 0,
      });
    }

    // Check if vendor has sufficient balance
    if (wallet.balance < amount) {
      return res.status(400).json({
        success: false,
        message: `Insufficient balance. Available: ${wallet.balance}, Requested: ${amount}`,
      });
    }

    // Create payout request
    const payoutRequest = await PayoutRequest.create({
      vendorId,
      amount,
      method,
      accountInfo,
      status: 'PENDING',
    });

    res.status(201).json({
      success: true,
      message: 'Payout request created successfully',
      payoutRequest,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get vendor's payout requests
 * GET /vendor/payouts
 */
const getMyPayoutRequests = async (req, res, next) => {
  try {
    const vendorId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build query
    const query = { vendorId };
    if (req.query.status) {
      query.status = req.query.status;
    }

    // Get payout requests with pagination
    const payoutRequests = await PayoutRequest.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Get total count
    const total = await PayoutRequest.countDocuments(query);

    res.json({
      success: true,
      count: payoutRequests.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      payoutRequests,
    });
  } catch (error) {
    next(error);
  }
};

// ==================== ADMIN ROUTES ====================

/**
 * Get all payout requests (Admin only)
 * GET /admin/payouts?status=PENDING
 */
const getAllPayoutRequests = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build query
    const query = {};
    if (req.query.status) {
      query.status = req.query.status;
    }

    // Get payout requests with pagination
    const payoutRequests = await PayoutRequest.find(query)
      .populate('vendorId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Get total count
    const total = await PayoutRequest.countDocuments(query);

    res.json({
      success: true,
      count: payoutRequests.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      payoutRequests,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Approve payout request (Admin only)
 * PATCH /admin/payouts/:id/approve
 */
const approvePayoutRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { adminNote } = req.body;

    const payoutRequest = await PayoutRequest.findById(id);

    if (!payoutRequest) {
      return res.status(404).json({
        success: false,
        message: 'Payout request not found',
      });
    }

    if (payoutRequest.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: `Payout request is already ${payoutRequest.status}`,
      });
    }

    payoutRequest.status = 'APPROVED';
    if (adminNote) {
      payoutRequest.adminNote = adminNote;
    }

    await payoutRequest.save();

    res.json({
      success: true,
      message: 'Payout request approved',
      payoutRequest,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Reject payout request (Admin only)
 * PATCH /admin/payouts/:id/reject
 */
const rejectPayoutRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { adminNote } = req.body;

    const payoutRequest = await PayoutRequest.findById(id);

    if (!payoutRequest) {
      return res.status(404).json({
        success: false,
        message: 'Payout request not found',
      });
    }

    if (payoutRequest.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: `Payout request is already ${payoutRequest.status}`,
      });
    }

    payoutRequest.status = 'REJECTED';
    if (adminNote) {
      payoutRequest.adminNote = adminNote;
    }

    await payoutRequest.save();

    res.json({
      success: true,
      message: 'Payout request rejected',
      payoutRequest,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mark payout as paid (Admin only)
 * PATCH /admin/payouts/:id/paid
 * Deducts amount from wallet and creates PAYOUT_DEBIT ledger entry
 */
const markPayoutAsPaid = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { adminNote } = req.body;

    const payoutRequest = await PayoutRequest.findById(id);

    if (!payoutRequest) {
      return res.status(404).json({
        success: false,
        message: 'Payout request not found',
      });
    }

    if (payoutRequest.status !== 'APPROVED') {
      return res.status(400).json({
        success: false,
        message: 'Payout request must be APPROVED before marking as PAID',
      });
    }

    // Get vendor wallet
    let wallet = await VendorWallet.findOne({ vendorId: payoutRequest.vendorId });
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: 'Vendor wallet not found',
      });
    }

    // Check if wallet has sufficient balance
    if (wallet.balance < payoutRequest.amount) {
      return res.status(400).json({
        success: false,
        message: `Insufficient wallet balance. Available: ${wallet.balance}, Required: ${payoutRequest.amount}`,
      });
    }

    // Deduct from wallet
    wallet.balance = parseFloat((wallet.balance - payoutRequest.amount).toFixed(2));
    wallet.totalPaidOut = parseFloat((wallet.totalPaidOut + payoutRequest.amount).toFixed(2));
    await wallet.save();

    // Create PAYOUT_DEBIT ledger entry
    await WalletLedger.create({
      vendorId: payoutRequest.vendorId,
      type: 'PAYOUT_DEBIT',
      amount: payoutRequest.amount,
      note: `Payout via ${payoutRequest.method} - Request ID: ${payoutRequest._id}`,
    });

    // Update payout request status
    payoutRequest.status = 'PAID';
    if (adminNote) {
      payoutRequest.adminNote = adminNote;
    }
    await payoutRequest.save();

    res.json({
      success: true,
      message: 'Payout marked as paid and wallet updated',
      payoutRequest,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  // Vendor
  createPayoutRequest,
  getMyPayoutRequests,
  // Admin
  getAllPayoutRequests,
  approvePayoutRequest,
  rejectPayoutRequest,
  markPayoutAsPaid,
};

