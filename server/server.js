require('dotenv').config();
const express      = require('express');
const helmet       = require('helmet');
const morgan       = require('morgan');
const cors         = require('cors');
const cookieParser = require('cookie-parser');

const connectDB = require('./config/db');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { globalLimiter } = require('./middleware/rateLimiter');

// ── Route imports ─────────────────────────────────────────
const authRoutes    = require('./routes/auth');
const shiftRoutes   = require('./routes/shifts');
const payrollRoutes = require('./routes/payroll');
const userRoutes    = require('./routes/users');
const swapRoutes    = require('./routes/swapRoutes');

// ── Bootstrap ─────────────────────────────────────────────
connectDB();

const app = express();

// ── Security middleware ────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(globalLimiter);          // apply rate limit to all routes
app.use(morgan('dev'));
app.use(express.json());
app.use(cookieParser());          // parse httpOnly cookies for auth/refresh

// ── Routes ────────────────────────────────────────────────
app.use('/api/auth',    authRoutes);
app.use('/api/shifts',  shiftRoutes);
app.use('/api/payroll', payrollRoutes);
app.use('/api/users',   userRoutes);
app.use('/api/swaps',   swapRoutes);

// ── Health check ──────────────────────────────────────────
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

// ── Error handling (must be last) ─────────────────────────
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
