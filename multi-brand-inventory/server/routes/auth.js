const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');
const bcrypt  = require('bcryptjs');
const crypto  = require('crypto');
const prisma  = require('../config/db.js');
const protect = require('../middleware/auth.js');

// ── Token helpers ──────────────────────────────────────────────────────────

const REFRESH_COOKIE = 'refreshToken';
const REFRESH_DAYS   = 90;

/** Short-lived access token — 1 hour */
function issueAccessToken(admin) {
  return jwt.sign(
    { id: admin.id, role: admin.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
}

/** Generate a cryptographically random refresh token string */
function generateRefreshToken() {
  return crypto.randomBytes(64).toString('hex');
}

/** Store a hashed refresh token in DB and set httpOnly cookie */
async function persistRefreshToken(res, admin) {
  const raw      = generateRefreshToken();
  const hash     = await bcrypt.hash(raw, 10);
  const expiresAt = new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000);

  await prisma.refreshToken.create({
    data: { adminId: admin.id, tokenHash: hash, expiresAt },
  });

  res.cookie(REFRESH_COOKIE, raw, {
    httpOnly: true,
    secure:   process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge:   REFRESH_DAYS * 24 * 60 * 60 * 1000,
    path:     '/',
  });
}

/** Clear the refresh cookie */
function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE, {
    httpOnly: true,
    secure:   process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path:     '/',
  });
}

// ── POST /api/auth/signup ──────────────────────────────────────────────────
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name?.trim())     return res.status(400).json({ message: 'Name is required' });
    if (!email?.trim())    return res.status(400).json({ message: 'Email is required' });
    if (!password || password.length < 6)
      return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const existing = await prisma.admin.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (existing) return res.status(409).json({ message: 'An account with this email already exists' });

    const hashed = await bcrypt.hash(password, 10);
    await prisma.admin.create({
      data: {
        name:     name.trim(),
        email:    email.trim().toLowerCase(),
        password: hashed,
        role:     'ADMIN',
        status:   'pending',   // must be approved by SUPER_ADMIN before login
      },
    });

    res.status(201).json({ message: 'Account created. Awaiting approval from the Super Admin.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/auth/login ───────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: 'Email and password are required' });

    const admin = await prisma.admin.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (!admin) return res.status(401).json({ message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

    // Status gate — pending or rejected cannot log in
    if (admin.status === 'pending')
      return res.status(403).json({ message: 'Your account is pending approval. Please wait for the Super Admin to approve it.' });
    if (admin.status === 'rejected')
      return res.status(403).json({ message: 'Your account has been rejected. Contact the Super Admin.' });

    const accessToken = issueAccessToken(admin);
    await persistRefreshToken(res, admin);

    res.json({
      accessToken,
      admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/auth/refresh ─────────────────────────────────────────────────
router.post('/refresh', async (req, res) => {
  try {
    const raw = req.cookies?.[REFRESH_COOKIE];
    if (!raw) return res.status(401).json({ message: 'No refresh token' });

    // Find all non-revoked, non-expired tokens for candidate matching
    const candidates = await prisma.refreshToken.findMany({
      where:   { revoked: false, expiresAt: { gt: new Date() } },
      include: { admin: true },
    });

    // bcrypt.compare each until we find a match (tokens are hashed)
    let matched = null;
    for (const candidate of candidates) {
      const ok = await bcrypt.compare(raw, candidate.tokenHash);
      if (ok) { matched = candidate; break; }
    }

    if (!matched) return res.status(401).json({ message: 'Invalid or expired refresh token' });

    const { admin } = matched;

    if (admin.status !== 'approved')
      return res.status(403).json({ message: 'Account not approved' });

    // Rotate: revoke old token, issue new pair
    await prisma.refreshToken.update({
      where: { id: matched.id },
      data:  { revoked: true },
    });

    const accessToken = issueAccessToken(admin);
    await persistRefreshToken(res, admin);

    res.json({
      accessToken,
      admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/auth/logout ──────────────────────────────────────────────────
router.post('/logout', async (req, res) => {
  try {
    const raw = req.cookies?.[REFRESH_COOKIE];
    if (raw) {
      // Revoke the matching token in DB
      const candidates = await prisma.refreshToken.findMany({
        where: { revoked: false },
      });
      for (const candidate of candidates) {
        const ok = await bcrypt.compare(raw, candidate.tokenHash);
        if (ok) {
          await prisma.refreshToken.update({ where: { id: candidate.id }, data: { revoked: true } });
          break;
        }
      }
    }
    clearRefreshCookie(res);
    res.json({ message: 'Logged out' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/auth/me ───────────────────────────────────────────────────────
router.get('/me', protect, async (req, res) => {
  try {
    const admin = await prisma.admin.findUnique({
      where:  { id: req.admin.id },
      select: { id: true, name: true, email: true, role: true, status: true },
    });
    res.json(admin);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
