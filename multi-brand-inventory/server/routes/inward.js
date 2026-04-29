const express = require('express');
const router  = express.Router();
const prisma  = require('../config/db.js');

// GET /api/inward — full immutable history
router.get('/', async (req, res) => {
  try {
    const entries = await prisma.inwardStock.findMany({
      include: {
        product: { select: { id: true, name: true, sku: true, category: true, color: true, size: true, printName: true } },
        admin:   { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(entries);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/inward — inward transaction by SKU
router.post('/', async (req, res) => {
  try {
    const { sku, quantity, costPrice, supplierName, note } = req.body;
    const adminId = req.admin.id; // set by auth middleware

    if (!sku?.trim())              return res.status(400).json({ message: 'SKU is required' });
    if (!quantity || quantity <= 0) return res.status(400).json({ message: 'Valid quantity is required' });
    if (!costPrice || costPrice <= 0) return res.status(400).json({ message: 'Valid cost price is required' });
    if (!supplierName?.trim())     return res.status(400).json({ message: 'Supplier name is required' });

    const product = await prisma.product.findUnique({
      where:   { sku: sku.trim() },
      include: { inventory: true },
    });
    if (!product)           return res.status(404).json({ message: `No product found with SKU "${sku.trim()}"` });
    if (!product.inventory) return res.status(500).json({ message: 'Inventory record missing for this product' });

    const entry = await prisma.$transaction(async (tx) => {
      // 1. Write immutable inward record
      const record = await tx.inwardStock.create({
        data: {
          productId:    product.id,
          adminId,
          quantity:     +quantity,
          costPrice:    +costPrice,
          supplierName: supplierName.trim(),
          note:         note?.trim() || '',
        },
        include: {
          product: { select: { id: true, name: true, sku: true, color: true, size: true, printName: true } },
          admin:   { select: { id: true, name: true } },
        },
      });

      // 2. Increment inventory quantity
      await tx.inventory.update({
        where: { productId: product.id },
        data:  { quantity: { increment: +quantity } },
      });

      return record;
    });

    res.status(201).json(entry);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
