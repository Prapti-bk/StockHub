const express = require('express');
const router  = express.Router();
const prisma  = require('../config/db.js');

const include = {
  product: { select: { id: true, name: true, sku: true, category: true, color: true, size: true, printName: true } },
  admin:   { select: { id: true, name: true } },
  order:   { select: { id: true, retailerName: true } },
};

// GET /api/outward — full outward history (manual + order-based), newest first
router.get('/', async (req, res) => {
  try {
    const entries = await prisma.outwardStock.findMany({
      include,
      orderBy: { createdAt: 'desc' },
    });
    // Attach a type flag so the client can distinguish
    const result = entries.map(e => ({
      ...e,
      type: e.orderId ? 'order' : 'manual',
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/outward — manual outward transaction by SKU (not tied to an order)
router.post('/', async (req, res) => {
  try {
    const { sku, quantity, salePrice, note } = req.body;
    const adminId = req.admin.id;

    if (!sku?.trim())                         return res.status(400).json({ message: 'SKU is required' });
    if (!quantity || quantity <= 0)            return res.status(400).json({ message: 'Valid quantity is required' });
    if (salePrice === undefined || salePrice < 0) return res.status(400).json({ message: 'Valid sale price is required' });

    const product = await prisma.product.findUnique({
      where:   { sku: sku.trim() },
      include: { inventory: true },
    });
    if (!product)           return res.status(404).json({ message: `No product found with SKU "${sku.trim()}"` });
    if (!product.inventory) return res.status(500).json({ message: 'Inventory record missing for this product' });
    if (product.inventory.quantity < +quantity) {
      return res.status(400).json({
        message: `Insufficient stock for SKU "${sku.trim()}". Available: ${product.inventory.quantity}`,
      });
    }

    const entry = await prisma.$transaction(async (tx) => {
      const record = await tx.outwardStock.create({
        data: {
          productId: product.id,
          adminId,
          quantity:  +quantity,
          salePrice: +salePrice,
          note:      note?.trim() || '',
          orderId:   null,   // explicitly null = manual
        },
        include,
      });
      await tx.inventory.update({
        where: { productId: product.id },
        data:  { quantity: { decrement: +quantity } },
      });
      return record;
    });

    res.status(201).json({ ...entry, type: 'manual' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
