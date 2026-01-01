/**
 * Store model
 * One vendor can have only ONE store
 */
const mongoose = require('mongoose');
const { generateSlug, generateUniqueSlug } = require('../utils/slug');

const storeSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Vendor ID is required'],
      unique: true, // One vendor can have only one store
    },
    name: {
      type: String,
      required: [true, 'Store name is required'],
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    logo: {
      type: String,
      default: '',
    },
    address: {
      type: String,
      required: [true, 'Store address is required'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Store phone is required'],
      trim: true,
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
storeSchema.pre('save', async function (next) {
  // Generate slug if name is modified
  if (this.isModified('name')) {
    const baseSlug = generateSlug(this.name);
    this.slug = await generateUniqueSlug(baseSlug, this.constructor, this._id);
  }
  next();
});

module.exports = mongoose.model('Store', storeSchema);

