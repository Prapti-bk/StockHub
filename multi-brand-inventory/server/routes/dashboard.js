const express = require('express');
const router  = express.Router();
const prisma  = require('../config/db.js');

router.get('/', async (req, res) => {
  try {
    // All inventory records joined with product + brand
    const inventoryRecords = await prisma.inventory.findMany({
      include: {
        product: { include: { brand: true } },
      },
    });

    const totalProducts   = inventoryRecords.length;
    const totalStockValue = inventoryRecords.reduce(
      (sum, r) => sum + r.product.price * r.quantity, 0
    );

    // Products at or below their low-stock threshold
    const lowStockProducts = inventoryRecords
      .filter((r) => r.quantity <= r.lowStockThreshold)
      .map((r) => ({
        id:                r.product.id,
        sku:               r.product.sku,
        name:              r.product.name,
        quantity:          r.quantity,
        lowStockThreshold: r.lowStockThreshold,
        brand:             r.product.brand?.name,
        restockSuggestion: r.lowStockThreshold * 3,
      }));

    // Brand-wise total stock
    const brandStock = {};
    inventoryRecords.forEach((r) => {
      const b = r.product.brand?.name || 'Unknown';
      brandStock[b] = (brandStock[b] || 0) + r.quantity;
    });
    const brandWiseStock = Object.entries(brandStock).map(([brand, stock]) => ({ brand, stock }));

    // Last 5 inward entries
    const recentInward = await prisma.inwardStock.findMany({
      take:    5,
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { name: true, sku: true } },
        admin:   { select: { name: true } },
      },
    });

    // Last 5 orders
    const recentOrders = await prisma.order.findMany({
      take:    5,
      orderBy: { date: 'desc' },
      include: {
        items: { include: { product: { select: { name: true, sku: true } } } },
      },
    });

    // Top 5 selling products by total outward quantity (via orders)
    const topSellingRaw = await prisma.outwardStock.groupBy({
      by:      ['productId'],
      where:   { orderId: { not: null } },
      _sum:    { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take:    5,
    });

    const topSelling = await Promise.all(
      topSellingRaw.map(async (item) => {
        const product = await prisma.product.findUnique({ where: { id: item.productId } });
        return { name: product?.name || 'Unknown', sku: product?.sku, totalSold: item._sum.quantity };
      })
    );

    res.json({
      totalProducts,
      totalStockValue,
      lowStockProducts,
      brandWiseStock,
      recentInward,
      recentOrders,
      topSelling,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
