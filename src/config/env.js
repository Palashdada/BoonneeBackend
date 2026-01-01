/**
 * Environment configuration
 * Loads and validates environment variables using dotenv
 */
require('dotenv').config();

const config = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/boonnee',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  // SSLCommerz Configuration
  sslczStoreId: process.env.SSLCZ_STORE_ID,
  sslczStorePasswd: process.env.SSLCZ_STORE_PASSWD,
  sslczIsLive: process.env.SSLCZ_IS_LIVE === 'true',
  backendBaseUrl: process.env.BACKEND_BASE_URL || 'http://localhost:5000',
  frontendBaseUrl: process.env.FRONTEND_BASE_URL || 'http://localhost:5173',
  // Commission Configuration
  commissionPct: parseFloat(process.env.COMMISSION_PCT) || 5, // Default 5%
};

// Validate required environment variables
if (!config.jwtSecret) {
  console.warn('Warning: JWT_SECRET is not set. Using default (not recommended for production)');
  config.jwtSecret = 'default-secret-change-in-production';
}

module.exports = config;

