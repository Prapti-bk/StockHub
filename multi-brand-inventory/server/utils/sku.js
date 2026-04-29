const prisma = require('../config/db.js');

// Generates a unique 6-digit SKU, retries if duplicate found (max 10 attempts)
const generateUniqueSKU = async () => {
  const MAX_RETRIES = 10;
  for (let i = 0; i < MAX_RETRIES; i++) {
    const sku = String(Math.floor(100000 + Math.random() * 900000));
    const found = await prisma.product.findUnique({ where: { sku } });
    if (!found) return sku;
  }
  throw new Error('Could not generate a unique SKU after multiple attempts. Please try again.');
};

module.exports = { generateUniqueSKU };
