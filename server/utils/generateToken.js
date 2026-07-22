const jwt = require('jsonwebtoken');

/**
 * Generate a short-lived access token (8 hours).
 * Payload includes id + role so middleware never needs a DB hit.
 */
const generateAccessToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role, position: user.position },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

/**
 * Generate a long-lived refresh token (7 days).
 * Stored (hashed ideally) in the User document.
 */
const generateRefreshToken = (user) =>
  jwt.sign(
    { id: user._id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );

const verifyAccessToken = (token) =>
  jwt.verify(token, process.env.JWT_SECRET);

const verifyRefreshToken = (token) =>
  jwt.verify(token, process.env.JWT_REFRESH_SECRET);

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
