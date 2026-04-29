const express = require('express');
const router = express.Router();
const prisma = require('../config/db.js');

router.get('/', async (req, res) => {
  try {
    const brands = await prisma.brand.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(brands);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, description } = req.body
    if (!name || !name.trim())
      return res.status(400).json({ message: 'Brand name is required' })
    const brand = await prisma.brand.create({ data: { name: name.trim(), description: description?.trim() || '' } });
    res.status(201).json(brand);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { name, description } = req.body
    if (!name || !name.trim())
      return res.status(400).json({ message: 'Brand name is required' })
    const brand = await prisma.brand.update({
      where: { id: req.params.id },
      data: { name: name.trim(), description: description?.trim() || '' },
    });
    res.json(brand);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.brand.delete({ where: { id: req.params.id } });
    res.json({ message: 'Brand deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
