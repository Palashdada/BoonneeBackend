/**
 * Category model
 * Supports parent-child category structure
 */
const mongoose = require('mongoose');
const { generateSlug, generateUniqueSlug } = require('../utils/slug');

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Generate slug before saving
categorySchema.pre('save', async function (next) {
  // Generate slug if name is modified
  if (this.isModified('name')) {
    const baseSlug = generateSlug(this.name);
    this.slug = await generateUniqueSlug(baseSlug, this.constructor, this._id);
  }
  next();
});

module.exports = mongoose.model('Category', categorySchema);

