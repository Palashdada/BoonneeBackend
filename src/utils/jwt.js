/**
 * JWT utility functions for signing and verifying tokens
 */
const jwt = require('jsonwebtoken');
const config = require('../config/env');

/**
 * Sign a JWT token with user payload
 * @param {Object} payload - User data to encode in token
 * @returns {String} JWT token
 */
const signToken = (payload) => {
  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
};

/**
 * Verify a JWT token
 * @param {String} token - JWT token to verify
 * @returns {Object} Decoded token payload
 * @throws {Error} If token is invalid or expired
 */
const verifyToken = (token) => {
  return jwt.verify(token, config.jwtSecret);
};

module.exports = {
  signToken,
  verifyToken,
};

