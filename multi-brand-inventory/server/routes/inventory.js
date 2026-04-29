const express = require('express');
const router  = express.Router();
const prisma  = require('../config/db.js');

// GET /api/inventory — all products with live inventory quantities
router.get('/', async (req, res) => {
  try {
    const records = await prisma.inventory.findMany({
      include: {
        product: {
          include: { brand: { select: { name: true } } },
        },
      },
      orderBy: { quantity: 'asc' }, // low stock floats to top
    });

    const inventory = records.map((r) => ({
      id:                r.product.id,
      sku:               r.product.sku,
      name:              r.product.name,
      brand:             r.product.brand?.name || '—',
      category:          r.product.category,
      color:             r.product.color,
      size:              r.product.size,
      printName:         r.product.printName,
      price:             r.product.price,
      quantity:          r.quantity,
      lowStockThreshold: r.lowStockThreshold,
      updatedAt:         r.updatedAt,
      status:
        r.quantity === 0                        ? 'Out of Stock'
        : r.quantity <= r.lowStockThreshold     ? 'Low Stock'
        : 'In Stock',
    }));

    const totalProducts = inventory.length;
    const totalStock    = inventory.reduce((s, p) => s + p.quantity, 0);
    const outOfStock    = inventory.filter(p => p.status === 'Out of Stock').length;
    const lowStock      = inventory.filter(p => p.status === 'Low Stock').length;

    res.json({ inventory, totalProducts, totalStock, outOfStock, lowStock });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
