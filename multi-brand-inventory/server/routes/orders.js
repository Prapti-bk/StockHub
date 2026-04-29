const express = require('express');
const router  = express.Router();
const prisma  = require('../config/db.js');

// Valid status transitions
const TRANSITIONS = {
  pending:    'approved',
  approved:   'dispatched',
  dispatched: 'delivered',
};

const ORDER_INCLUDE = {
  items: {
    include: {
      product: {
        select: { id: true, name: true, sku: true, color: true, size: true, printName: true },
      },
    },
  },
};

// GET /api/orders
router.get('/', async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      include: ORDER_INCLUDE,
      orderBy: { date: 'desc' },
    });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/orders — create order, validate stock, write OutwardStock
router.post('/', async (req, res) => {
  try {
    const { retailerName, dropAddress, contactNumber, products, totalAmount } = req.body;
    const adminId = req.admin.id;

    if (!retailerName?.trim())  return res.status(400).json({ message: 'Retailer name is required' });
    if (!dropAddress?.trim())   return res.status(400).json({ message: 'Drop address is required' });
    if (!contactNumber?.trim()) return res.status(400).json({ message: 'Contact number is required' });
    if (!/^\d{10}$/.test(contactNumber.trim()))
      return res.status(400).json({ message: 'Contact number must be exactly 10 digits' });
    if (!products?.length) return res.status(400).json({ message: 'At least one product is required' });

    const order = await prisma.$transaction(async (tx) => {
      const resolvedItems = [];
      for (const item of products) {
        const product = await tx.product.findUnique({
          where:   { sku: item.sku },
          include: { inventory: true },
        });
        if (!product)
          throw Object.assign(new Error(`No product found with SKU "${item.sku}"`), { status: 404 });
        if (!product.inventory)
          throw Object.assign(new Error(`Inventory record missing for SKU "${item.sku}"`), { status: 500 });
        if (product.inventory.quantity < +item.quantity)
          throw Object.assign(
            new Error(`Insufficient stock for SKU "${item.sku}" (${product.name}). Available: ${product.inventory.quantity}`),
            { status: 400 }
          );
        resolvedItems.push({ product, quantity: +item.quantity, price: +item.price });
      }

      const newOrder = await tx.order.create({
        data: {
          retailerName:  retailerName.trim(),
          dropAddress:   dropAddress.trim(),
          contactNumber: contactNumber.trim(),
          totalAmount:   +totalAmount,
          status:        'pending',
          items: {
            create: resolvedItems.map(({ product, quantity, price }) => ({
              productId: product.id, quantity, price,
            })),
          },
        },
        include: ORDER_INCLUDE,
      });

      // Write OutwardStock + decrement inventory at order creation
      for (const { product, quantity, price } of resolvedItems) {
        await tx.outwardStock.create({
          data: {
            productId: product.id,
            adminId,
            orderId:   newOrder.id,
            quantity,
            salePrice: price,
            note:      `Order — ${retailerName.trim()}`,
          },
        });
        await tx.inventory.update({
          where: { productId: product.id },
          data:  { quantity: { decrement: quantity } },
        });
      }

      return newOrder;
    });

    res.status(201).json(order);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message });
  }
});

// PATCH /api/orders/:id/status — advance status with transition validation
router.patch('/:id/status', async (req, res) => {
  try {
    const { status: newStatus, lrNumber, transporterName } = req.body;

    // Fetch current order
    const current = await prisma.order.findUnique({ where: { id: req.params.id } });
    if (!current) return res.status(404).json({ message: 'Order not found' });

    // Enforce valid transition
    const expected = TRANSITIONS[current.status];
    if (!expected)
      return res.status(400).json({ message: `Order is already in a final state: ${current.status}` });
    if (newStatus !== expected)
      return res.status(400).json({
        message: `Invalid transition. Order is "${current.status}", can only move to "${expected}"`,
      });

    // ── Dispatched: require LR number + transporter name ──────────────────
    if (newStatus === 'dispatched') {
      if (!lrNumber?.trim())
        return res.status(400).json({ message: 'LR number is required to dispatch an order' });
      if (!transporterName?.trim())
        return res.status(400).json({ message: 'Transporter name is required to dispatch an order' });

      // LR number must be globally unique
      const existing = await prisma.order.findUnique({ where: { lrNumber: lrNumber.trim() } });
      if (existing && existing.id !== req.params.id)
        return res.status(409).json({ message: `LR number "${lrNumber.trim()}" is already used by another order` });

      const order = await prisma.order.update({
        where: { id: req.params.id },
        data: {
          status:          'dispatched',
          lrNumber:        lrNumber.trim(),
          transporterName: transporterName.trim(),
          dispatchedAt:    new Date(),
        },
        include: ORDER_INCLUDE,
      });
      return res.json(order);
    }

    // ── Delivered ──────────────────────────────────────────────────────────
    if (newStatus === 'delivered') {
      const { deliveredAt } = req.body;
      // Use provided date if given, otherwise default to now
      const deliveryDate = deliveredAt ? new Date(deliveredAt) : new Date();
      if (isNaN(deliveryDate.getTime()))
        return res.status(400).json({ message: 'Invalid delivery date' });

      const order = await prisma.order.update({
        where: { id: req.params.id },
        data:  { status: 'delivered', deliveredAt: deliveryDate },
        include: ORDER_INCLUDE,
      });
      return res.json(order);
    }

    // ── Approved ──────────────────────────────────────────────────────────
    const order = await prisma.order.update({
      where: { id: req.params.id },
      data:  { status: newStatus },
      include: ORDER_INCLUDE,
    });
    res.json(order);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
