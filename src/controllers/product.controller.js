/**
 * Product controller
 * Handles product CRUD operations for vendors, admins, and public
 */
const Product = require('../models/Product');
const Store = require('../models/Store');
const Category = require('../models/Category');

// ==================== VENDOR ROUTES ====================

/**
 * Create a new product
 * POST /vendor/products
 * Vendor can only create products for their own store
 */
const createProduct = async (req, res, next) => {
  try {
    const { title, description, price, discount, stock, images, categoryId, storeId } = req.body;
    const vendorId = req.user.id;

    // Validate required fields
    if (!title || !price || stock === undefined || !categoryId || !storeId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide title, price, stock, categoryId, and storeId',
      });
    }

    // Validate price and stock
    if (price < 0) {
      return res.status(400).json({
        success: false,
        message: 'Price must be greater than or equal to 0',
      });
    }

    if (stock < 0) {
      return res.status(400).json({
        success: false,
        message: 'Stock must be greater than or equal to 0',
      });
    }

    // Verify store exists and belongs to vendor
    const store = await Store.findById(storeId);
    if (!store) {
      return res.status(404).json({
        success: false,
        message: 'Store not found',
      });
    }

    if (store.vendorId.toString() !== vendorId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only create products for your own store',
      });
    }

    // Verify category exists and is active
    const category = await Category.findById(categoryId);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    if (!category.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Category is not active',
      });
    }

    // Create product (status defaults to PENDING)
    const product = await Product.create({
      title,
      description: description || '',
      price,
      discount: discount || 0,
      stock,
      images: images || [],
      categoryId,
      storeId,
      vendorId,
      status: 'PENDING',
    });

    // Populate references
    await product.populate('categoryId', 'name slug');
    await product.populate('storeId', 'name slug');
    await product.populate('vendorId', 'name email');

    res.status(201).json({
      success: true,
      message: 'Product created successfully. Waiting for admin approval.',
      product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get vendor's own products with pagination
 * GET /vendor/products
 */
const getMyProducts = async (req, res, next) => {
  try {
    const vendorId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build query
    const query = { vendorId };

    // Optional status filter
    if (req.query.status) {
      query.status = req.query.status;
    }

    // Get products with pagination
    const products = await Product.find(query)
      .populate('categoryId', 'name slug')
      .populate('storeId', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Get total count
    const total = await Product.countDocuments(query);

    res.json({
      success: true,
      count: products.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      products,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update vendor's own product
 * PATCH /vendor/products/:id
 */
const updateMyProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const vendorId = req.user.id;
    const { title, description, price, discount, stock, images, categoryId } = req.body;

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    // Verify product belongs to vendor
    if (product.vendorId.toString() !== vendorId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only update your own products',
      });
    }

    // If status is APPROVED, changing it back to PENDING for review
    if (product.status === 'APPROVED' && Object.keys(req.body).length > 0) {
      product.status = 'PENDING';
    }

    // Update fields
    if (title !== undefined) product.title = title;
    if (description !== undefined) product.description = description;
    if (price !== undefined) {
      if (price < 0) {
        return res.status(400).json({
          success: false,
          message: 'Price must be greater than or equal to 0',
        });
      }
      product.price = price;
    }
    if (discount !== undefined) {
      if (discount < 0 || discount > 100) {
        return res.status(400).json({
          success: false,
          message: 'Discount must be between 0 and 100',
        });
      }
      product.discount = discount;
    }
    if (stock !== undefined) {
      if (stock < 0) {
        return res.status(400).json({
          success: false,
          message: 'Stock must be greater than or equal to 0',
        });
      }
      product.stock = stock;
    }
    if (images !== undefined) product.images = images;
    if (categoryId !== undefined) {
      // Verify category exists and is active
      const category = await Category.findById(categoryId);
      if (!category) {
        return res.status(404).json({
          success: false,
          message: 'Category not found',
        });
      }
      if (!category.isActive) {
        return res.status(400).json({
          success: false,
          message: 'Category is not active',
        });
      }
      product.categoryId = categoryId;
    }

    await product.save();

    // Populate references
    await product.populate('categoryId', 'name slug');
    await product.populate('storeId', 'name slug');
    await product.populate('vendorId', 'name email');

    res.json({
      success: true,
      message: 'Product updated successfully',
      product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Soft delete vendor's own product
 * DELETE /vendor/products/:id
 */
const deleteMyProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const vendorId = req.user.id;

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    // Verify product belongs to vendor
    if (product.vendorId.toString() !== vendorId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own products',
      });
    }

    // Soft delete
    product.isActive = false;
    await product.save();

    res.json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// ==================== ADMIN ROUTES ====================

/**
 * Get products by status (Admin only)
 * GET /admin/products?status=PENDING
 */
const getProductsByStatus = async (req, res, next) => {
  try {
    const status = req.query.status || 'PENDING';
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Validate status
    if (!['PENDING', 'APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be PENDING, APPROVED, or REJECTED',
      });
    }

    const query = { status };

    // Get products with pagination
    const products = await Product.find(query)
      .populate('categoryId', 'name slug')
      .populate('storeId', 'name slug')
      .populate('vendorId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Get total count
    const total = await Product.countDocuments(query);

    res.json({
      success: true,
      count: products.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      products,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Approve a product (Admin only)
 * PATCH /admin/products/:id/approve
 */
const approveProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    product.status = 'APPROVED';
    await product.save();

    // Populate references
    await product.populate('categoryId', 'name slug');
    await product.populate('storeId', 'name slug');
    await product.populate('vendorId', 'name email');

    res.json({
      success: true,
      message: 'Product approved successfully',
      product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Reject a product (Admin only)
 * PATCH /admin/products/:id/reject
 * Optional reason in body
 */
const rejectProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    product.status = 'REJECTED';
    await product.save();

    // Populate references
    await product.populate('categoryId', 'name slug');
    await product.populate('storeId', 'name slug');
    await product.populate('vendorId', 'name email');

    res.json({
      success: true,
      message: 'Product rejected successfully',
      reason: reason || 'No reason provided',
      product,
    });
  } catch (error) {
    next(error);
  }
};

// ==================== PUBLIC ROUTES ====================

/**
 * Get all approved and active products with filters
 * GET /products
 * Query params: q, category, minPrice, maxPrice, sort, page, limit
 */
const getProducts = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    // Build query - only APPROVED and isActive products
    const query = {
      status: 'APPROVED',
      isActive: true,
    };

    // Search by title or description
    if (req.query.q) {
      query.$or = [
        { title: { $regex: req.query.q, $options: 'i' } },
        { description: { $regex: req.query.q, $options: 'i' } },
      ];
    }

    // Filter by category
    if (req.query.category) {
      query.categoryId = req.query.category;
    }

    // Filter by price range
    if (req.query.minPrice || req.query.maxPrice) {
      query.price = {};
      if (req.query.minPrice) {
        query.price.$gte = parseFloat(req.query.minPrice);
      }
      if (req.query.maxPrice) {
        query.price.$lte = parseFloat(req.query.maxPrice);
      }
    }

    // Sort options
    let sort = { createdAt: -1 }; // Default: newest first
    if (req.query.sort) {
      switch (req.query.sort) {
        case 'price-asc':
          sort = { price: 1 };
          break;
        case 'price-desc':
          sort = { price: -1 };
          break;
        case 'newest':
          sort = { createdAt: -1 };
          break;
        case 'oldest':
          sort = { createdAt: 1 };
          break;
        default:
          sort = { createdAt: -1 };
      }
    }

    // Get products with pagination
    const products = await Product.find(query)
      .populate('categoryId', 'name slug')
      .populate('storeId', 'name slug')
      .select('-vendorId -status') // Don't expose vendorId and status to public
      .sort(sort)
      .skip(skip)
      .limit(limit);

    // Get total count
    const total = await Product.countDocuments(query);

    res.json({
      success: true,
      count: products.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      products,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single product by slug
 * GET /products/:slug
 * Only if APPROVED and isActive
 */
const getProductBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;

    const product = await Product.findOne({
      slug,
      status: 'APPROVED',
      isActive: true,
    })
      .populate('categoryId', 'name slug')
      .populate('storeId', 'name slug logo')
      .select('-vendorId -status'); // Don't expose vendorId and status to public

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    res.json({
      success: true,
      product,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  // Vendor
  createProduct,
  getMyProducts,
  updateMyProduct,
  deleteMyProduct,
  // Admin
  getProductsByStatus,
  approveProduct,
  rejectProduct,
  // Public
  getProducts,
  getProductBySlug,
};

