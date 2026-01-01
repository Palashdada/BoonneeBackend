/**
 * Public product routes
 */
const express = require('express');
const router = express.Router();
const { getProducts, getProductBySlug } = require('../controllers/product.controller');

// Public routes - no authentication required
router.get('/', getProducts);
router.get('/:slug', getProductBySlug);

module.exports = router;

