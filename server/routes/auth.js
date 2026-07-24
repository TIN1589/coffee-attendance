const express = require('express');
const router  = express.Router();

const { login, refresh, getMe, logout } = require('../controllers/authController');
const { verifyToken }                   = require('../middleware/auth');
const { authLimiter }                   = require('../middleware/rateLimiter');
const { csrfGuard }                     = require('../middleware/csrfGuard');
const { loginRules, validate }          = require('../validations/validators');

// POST /api/auth/login  — rate-limited + validated
router.post('/login', authLimiter, loginRules, validate, login);

// POST /api/auth/refresh — reads refreshToken from httpOnly cookie
// csrfGuard: validates Origin header to prevent CSRF when SameSite=None (cross-origin prod)
router.post('/refresh', csrfGuard, refresh);

// POST /api/auth/logout — clears the httpOnly cookie server-side
// csrfGuard: same reason as /refresh (cookie-only, no Bearer token)
router.post('/logout', csrfGuard, logout);

// GET  /api/auth/me  — protected by Bearer token (verifyToken already handles CSRF implicitly)
router.get('/me', verifyToken, getMe);

module.exports = router;
