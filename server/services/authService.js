/**
 * authService.js
 * All authentication business logic lives here.
 * Controllers just call these functions and return the result.
 */
const User = require('../models/User');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require('../utils/generateToken');

/**
 * Login: validate credentials, return access + refresh tokens.
 */
const login = async (email, password) => {
  // Must explicitly select password since it has select:false
  const user = await User.findOne({ email }).select('+password');

  if (!user || !user.isActive) {
    const err = new Error('Invalid credentials');
    err.statusCode = 401;
    throw err;
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    const err = new Error('Invalid credentials');
    err.statusCode = 401;
    throw err;
  }

  const accessToken  = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // Persist refresh token (plain – hash in production for extra security)
  user.refreshToken = refreshToken;
  await user.save();

  return { accessToken, refreshToken, user: user.toSafeObject() };
};

/**
 * Refresh: verify refresh token, issue new access token.
 */
const refresh = async (refreshToken) => {
  if (!refreshToken) {
    const err = new Error('Refresh token required');
    err.statusCode = 400;
    throw err;
  }

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    const err = new Error('Invalid refresh token');
    err.statusCode = 401;
    throw err;
  }

  const user = await User.findById(payload.id).select('+refreshToken');
  if (!user || user.refreshToken !== refreshToken) {
    const err = new Error('Refresh token mismatch');
    err.statusCode = 401;
    throw err;
  }

  // Bug #2 fix: check isActive on every token refresh.
  // When admin deactivates an account, the next refresh attempt (within 15 min)
  // will be blocked here — enforcing revocation without a DB hit per request.
  if (!user.isActive) {
    const err = new Error('Account has been deactivated');
    err.statusCode = 401;
    throw err;
  }

  const accessToken = generateAccessToken(user);
  return { accessToken };
};

/**
 * Get current user by id (for /me endpoint).
 */
const getMe = async (userId) => {
  const user = await User.findById(userId)
    .select('-password -refreshToken')  // explicit — không bao giờ lộ sensitive fields
    .lean();
  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }
  return user;
};

module.exports = { login, refresh, getMe };
