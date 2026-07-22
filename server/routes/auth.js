const express = require('express');
const router  = express.Router();

const { login, refresh, getMe } = require('../controllers/authController');
const { verifyToken }           = require('../middleware/auth');
const { authLimiter }           = require('../middleware/rateLimiter');
const { loginRules, validate }  = require('../validations/validators');

// POST /api/auth/login  — rate-limited + validated
router.post('/login', authLimiter, loginRules, validate, login);

// POST /api/auth/refresh
router.post('/refresh', refresh);

// GET  /api/auth/me  — protected
router.get('/me', verifyToken, getMe);

module.exports = router;
