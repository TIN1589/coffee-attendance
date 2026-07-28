const rateLimit = require('express-rate-limit');

const isDev = process.env.NODE_ENV === 'development' || !process.env.NODE_ENV;

/** Applied globally – generous limits for normal use */
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,   // 15 minutes
  max: isDev ? 5000 : 200,    // nới rộng giới hạn khi dev/test
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});

/** Stricter limiter for login – prevent brute force */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 100 : 10,       // nới rộng giới hạn đăng nhập sai khi dev
  skipSuccessfulRequests: true,  // only count failed attempts
  message: { success: false, message: 'Too many login attempts. Try again in 15 minutes.' },
});

module.exports = { globalLimiter, authLimiter };
