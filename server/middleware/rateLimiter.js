const rateLimit = require('express-rate-limit');

/** Applied globally – generous limits for normal use */
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,   // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});

/** Stricter limiter for login – prevent brute force */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,  // only count failed attempts
  message: { success: false, message: 'Too many login attempts. Try again in 15 minutes.' },
});

module.exports = { globalLimiter, authLimiter };
