/**
 * Order utility functions
 * - generateOrderCode: Creates unique order codes
 * - calculateTotals: Calculates order totals
 */

/**
 * Generate unique order code
 * Format: BOON-YYYYMMDD-XXXX (where XXXX is a 4-digit random number)
 * @returns {String} Order code
 */
const generateOrderCode = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const dateStr = `${year}${month}${day}`;
  
  // Generate 4-digit random number
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  
  return `BOON-${dateStr}-${randomNum}`;
};

/**
 * Calculate order totals
 * @param {Array} items - Order items with priceSnapshot and qty
 * @param {Number} shippingFee - Shipping fee (default 0)
 * @returns {Object} { subtotal, shippingFee, grandTotal }
 */
const calculateTotals = (items, shippingFee = 0) => {
  const subtotal = items.reduce((sum, item) => {
    return sum + item.priceSnapshot * item.qty;
  }, 0);

  const grandTotal = subtotal + shippingFee;

  return {
    subtotal: parseFloat(subtotal.toFixed(2)),
    shippingFee: parseFloat(shippingFee.toFixed(2)),
    grandTotal: parseFloat(grandTotal.toFixed(2)),
  };
};

module.exports = {
  generateOrderCode,
  calculateTotals,
};

