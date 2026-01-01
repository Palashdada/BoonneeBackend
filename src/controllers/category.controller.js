/**
 * Category controller
 * Handles category CRUD operations
 */
const Category = require('../models/Category');

/**
 * Create a new category (Admin only)
 * POST /admin/categories
 */
const createCategory = async (req, res, next) => {
  try {
    const { name, parentId } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required',
      });
    }

    // Validate parentId if provided
    if (parentId) {
      const parent = await Category.findById(parentId);
      if (!parent) {
        return res.status(400).json({
          success: false,
          message: 'Parent category not found',
        });
      }
    }

    const category = await Category.create({
      name,
      parentId: parentId || null,
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      category,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update a category (Admin only)
 * PATCH /admin/categories/:id
 */
const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, parentId, isActive } = req.body;

    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    // Validate parentId if provided
    if (parentId !== undefined) {
      if (parentId === null) {
        category.parentId = null;
      } else {
        // Prevent setting parent to itself
        if (parentId === id) {
          return res.status(400).json({
            success: false,
            message: 'Category cannot be its own parent',
          });
        }

        const parent = await Category.findById(parentId);
        if (!parent) {
          return res.status(400).json({
            success: false,
            message: 'Parent category not found',
          });
        }
      }
    }

    // Update fields
    if (name !== undefined) category.name = name;
    if (parentId !== undefined) category.parentId = parentId;
    if (isActive !== undefined) category.isActive = isActive;

    await category.save();

    res.json({
      success: true,
      message: 'Category updated successfully',
      category,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Soft delete a category (Admin only)
 * DELETE /admin/categories/:id
 * Sets isActive to false
 */
const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    // Soft delete
    category.isActive = false;
    await category.save();

    res.json({
      success: true,
      message: 'Category deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all active categories with parent-child structure
 * GET /categories
 * Public route
 */
const getCategories = async (req, res, next) => {
  try {
    // Get all active categories
    const categories = await Category.find({ isActive: true })
      .select('name slug parentId')
      .sort({ name: 1 });

    // Build parent-child structure
    const categoryMap = {};
    const rootCategories = [];

    // First pass: create map of all categories
    categories.forEach((cat) => {
      categoryMap[cat._id.toString()] = {
        ...cat.toObject(),
        subcategories: [],
      };
    });

    // Second pass: build tree structure
    categories.forEach((cat) => {
      const categoryObj = categoryMap[cat._id.toString()];
      if (cat.parentId) {
        const parent = categoryMap[cat.parentId.toString()];
        if (parent) {
          parent.subcategories.push(categoryObj);
        }
      } else {
        rootCategories.push(categoryObj);
      }
    });

    res.json({
      success: true,
      count: categories.length,
      categories: rootCategories,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createCategory,
  updateCategory,
  deleteCategory,
  getCategories,
};

