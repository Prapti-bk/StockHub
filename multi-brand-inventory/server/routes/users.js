const express    = require('express');
const router     = express.Router();
const prisma     = require('../config/db.js');

// All routes here are already behind protect + superAdmin middleware (mounted in server.js)

const USER_SELECT = {
  id: true, name: true, email: true,
  role: true, status: true, createdAt: true,
};

// GET /api/users — list all non-super-admin users
router.get('/', async (req, res) => {
  try {
    const users = await prisma.admin.findMany({
      where:   { role: 'ADMIN' },
      select:  USER_SELECT,
      orderBy: { createdAt: 'desc' },
    });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/users/:id/approve
router.patch('/:id/approve', async (req, res) => {
  try {
    const user = await prisma.admin.update({
      where:  { id: req.params.id },
      data:   { status: 'approved' },
      select: USER_SELECT,
    });
    res.json(user);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/users/:id/reject
router.patch('/:id/reject', async (req, res) => {
  try {
    // Revoke all refresh tokens for this user on rejection
    await prisma.refreshToken.updateMany({
      where: { adminId: req.params.id },
      data:  { revoked: true },
    });
    const user = await prisma.admin.update({
      where:  { id: req.params.id },
      data:   { status: 'rejected' },
      select: USER_SELECT,
    });
    res.json(user);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/users/:id — permanently remove a user
router.delete('/:id', async (req, res) => {
  try {
    await prisma.refreshToken.deleteMany({ where: { adminId: req.params.id } });
    await prisma.admin.delete({ where: { id: req.params.id } });
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
