/**
 * Store controller
 * Handles store creation, retrieval, and updates for vendors
 */
const Store = require('../models/Store');

/**
 * Create a new store
 * POST /vendor/store
 * Only VENDOR role can create a store
 * One vendor can have only one store
 */
const createStore = async (req, res, next) => {
  try {
    const { name, logo, address, phone } = req.body;
    const vendorId = req.user.id;

    // Validate required fields
    if (!name || !address || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, address, and phone',
      });
    }

    // Check if vendor already has a store
    const existingStore = await Store.findOne({ vendorId });
    if (existingStore) {
      return res.status(400).json({
        success: false,
        message: 'You already have a store. One vendor can have only one store.',
      });
    }

    // Create store
    const store = await Store.create({
      vendorId,
      name,
      logo: logo || '',
      address,
      phone,
    });

    res.status(201).json({
      success: true,
      message: 'Store created successfully',
      store,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get vendor's own store
 * GET /vendor/store
 */
const getMyStore = async (req, res, next) => {
  try {
    const vendorId = req.user.id;

    const store = await Store.findOne({ vendorId }).populate('vendorId', 'name email');

    if (!store) {
      return res.status(404).json({
        success: false,
        message: 'Store not found. Please create a store first.',
      });
    }

    res.json({
      success: true,
      store,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update vendor's own store
 * PATCH /vendor/store
 */
const updateStore = async (req, res, next) => {
  try {
    const vendorId = req.user.id;
    const { name, logo, address, phone, isActive } = req.body;

    const store = await Store.findOne({ vendorId });

    if (!store) {
      return res.status(404).json({
        success: false,
        message: 'Store not found',
      });
    }

    // Update fields
    if (name !== undefined) store.name = name;
    if (logo !== undefined) store.logo = logo;
    if (address !== undefined) store.address = address;
    if (phone !== undefined) store.phone = phone;
    if (isActive !== undefined) store.isActive = isActive;

    await store.save();

    res.json({
      success: true,
      message: 'Store updated successfully',
      store,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createStore,
  getMyStore,
  updateStore,
};

