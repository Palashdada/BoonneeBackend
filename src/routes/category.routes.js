/**
 * Public category routes
 */
const express = require('express');
const router = express.Router();
const { getCategories } = require('../controllers/category.controller');

// Public route - no authentication required
router.get('/', getCategories);

module.exports = router;

