const express = require('express');
const router  = express.Router();
const prisma  = require('../config/db.js');
const { generateUniqueSKU } = require('../utils/sku.js');

// GET /api/products
router.get('/', async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      include: {
        brand:     { select: { id: true, name: true } },
        inventory: { select: { quantity: true, lowStockThreshold: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/products/sku/:sku — lookup by SKU (used by inward/order forms)
router.get('/sku/:sku', async (req, res) => {
  try {
    const product = await prisma.product.findUnique({
      where: { sku: req.params.sku },
      include: {
        brand:     { select: { id: true, name: true } },
        inventory: { select: { quantity: true, lowStockThreshold: true } },
      },
    });
    if (!product) return res.status(404).json({ message: `No product found with SKU "${req.params.sku}"` });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: {
        brand:     { select: { id: true, name: true } },
        inventory: { select: { quantity: true, lowStockThreshold: true } },
      },
    });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/products — create product + initialise Inventory row (qty = 0)
router.post('/', async (req, res) => {
  try {
    const { name, brandId, price, category, color, size, printName } = req.body;

    if (!name?.trim())        return res.status(400).json({ message: 'Product name is required' });
    if (!brandId)             return res.status(400).json({ message: 'Brand is required' });
    if (!price || price <= 0) return res.status(400).json({ message: 'Valid price is required' });
    if (!category?.trim())    return res.status(400).json({ message: 'Category is required' });
    if (!color?.trim())       return res.status(400).json({ message: 'Color is required' });
    if (!size?.trim())        return res.status(400).json({ message: 'Size is required' });
    if (!printName?.trim())   return res.status(400).json({ message: 'Print name is required' });

    const sku = await generateUniqueSKU();

    const product = await prisma.$transaction(async (tx) => {
      const p = await tx.product.create({
        data: {
          sku,
          name:      name.trim(),
          brandId,
          price:     +price,
          category:  category.trim(),
          color:     color.trim(),
          size:      size.trim(),
          printName: printName.trim(),
        },
      });
      await tx.inventory.create({
        data: { productId: p.id, quantity: 0, lowStockThreshold: 10 },
      });
      return p;
    });

    res.status(201).json(product);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ message: 'A product with this name, brand, color, size, and print already exists.' });
    }
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/products/:id — update static attributes only
router.put('/:id', async (req, res) => {
  try {
    const { name, brandId, price, category, color, size, printName } = req.body;

    if (!name?.trim())        return res.status(400).json({ message: 'Product name is required' });
    if (!brandId)             return res.status(400).json({ message: 'Brand is required' });
    if (!price || price <= 0) return res.status(400).json({ message: 'Valid price is required' });
    if (!category?.trim())    return res.status(400).json({ message: 'Category is required' });
    if (!color?.trim())       return res.status(400).json({ message: 'Color is required' });
    if (!size?.trim())        return res.status(400).json({ message: 'Size is required' });
    if (!printName?.trim())   return res.status(400).json({ message: 'Print name is required' });

    const product = await prisma.product.update({
      where: { id: req.params.id },
      data: {
        name:      name.trim(),
        brandId,
        price:     +price,
        category:  category.trim(),
        color:     color.trim(),
        size:      size.trim(),
        printName: printName.trim(),
      },
    });

    res.json(product);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ message: 'A product with this name, brand, color, size, and print already exists.' });
    }
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/products/:id
router.delete('/:id', async (req, res) => {
  try {
    const [inwardCount, outwardCount, orderItemCount] = await Promise.all([
      prisma.inwardStock.count({ where: { productId: req.params.id } }),
      prisma.outwardStock.count({ where: { productId: req.params.id } }),
      prisma.orderItem.count({ where: { productId: req.params.id } }),
    ]);

    if (inwardCount > 0 || outwardCount > 0 || orderItemCount > 0) {
      return res.status(400).json({ message: 'Cannot delete product with existing transaction history.' });
    }

    await prisma.$transaction([
      prisma.inventory.deleteMany({ where: { productId: req.params.id } }),
      prisma.product.delete({ where: { id: req.params.id } }),
    ]);

    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
