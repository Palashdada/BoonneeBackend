/**
 * Product model
 * Products belong to a store and category
 */
const mongoose = require('mongoose');
const { generateSlug, generateUniqueSlug } = require('../utils/slug');

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price must be greater than or equal to 0'],
    },
    discount: {
      type: Number,
      default: 0,
      min: [0, 'Discount must be greater than or equal to 0'],
      max: [100, 'Discount cannot exceed 100'],
    },
    stock: {
      type: Number,
      required: [true, 'Product stock is required'],
      min: [0, 'Stock must be greater than or equal to 0'],
    },
    images: {
      type: [String],
      default: [],
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Store',
      required: [true, 'Store is required'],
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Vendor is required'],
    },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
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

// Indexes for performance
productSchema.index({ slug: 1 });
productSchema.index({ categoryId: 1 });
productSchema.index({ storeId: 1 });
productSchema.index({ vendorId: 1 });
productSchema.index({ status: 1 });
productSchema.index({ isActive: 1 });
productSchema.index({ status: 1, isActive: 1 }); // Compound index for public queries

// Generate slug before saving
productSchema.pre('save', async function (next) {
  // Generate slug if title is modified
  if (this.isModified('title')) {
    const baseSlug = generateSlug(this.title);
    this.slug = await generateUniqueSlug(baseSlug, this.constructor, this._id);
  }
  next();
});

// Virtual for discounted price
productSchema.virtual('discountedPrice').get(function () {
  if (this.discount > 0) {
    return this.price * (1 - this.discount / 100);
  }
  return this.price;
});

// Ensure virtuals are included in JSON
productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Product', productSchema);

