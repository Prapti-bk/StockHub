require('dotenv').config();
const express      = require('express');
const cors         = require('cors');
const cookieParser = require('cookie-parser');
const protect      = require('./middleware/auth.js');
const superAdmin   = require('./middleware/superAdmin.js');

const app = express();

app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:3000',
    /\.vercel\.app$/,
    process.env.FRONTEND_URL,
  ].filter(Boolean),
  credentials: true,   // required for cookies
}));

app.use(express.json());
app.use(cookieParser());

// ── Public ────────────────────────────────────────────────────────────────
app.use('/api/auth', require('./routes/auth.js'));

// ── Super Admin only ──────────────────────────────────────────────────────
app.use('/api/users', protect, superAdmin, require('./routes/users.js'));

// ── Protected (any approved user) ────────────────────────────────────────
app.use('/api/brands',    protect, require('./routes/brands.js'));
app.use('/api/products',  protect, require('./routes/products.js'));
app.use('/api/inward',    protect, require('./routes/inward.js'));
app.use('/api/outward',   protect, require('./routes/outward.js'));
app.use('/api/orders',    protect, require('./routes/orders.js'));
app.use('/api/dashboard', protect, require('./routes/dashboard.js'));
app.use('/api/inventory', protect, require('./routes/inventory.js'));

app.get('/', (req, res) => res.json({ message: 'Multi-Brand Inventory API running' }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));

module.exports = app;
