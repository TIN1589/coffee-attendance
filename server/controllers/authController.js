/**
 * authController.js
 * Controllers are intentionally thin: parse request → call service → send response.
 * All business logic belongs in authService.js.
 *
 * Bug #3 fix: refresh token is delivered via httpOnly cookie only.
 * JS cannot read httpOnly cookies, so XSS cannot steal the refresh token.
 * Access token (15 min) stays in localStorage — short window limits damage.
 */
const authService = require('../services/authService');

// Cookie config shared between login and logout
const REFRESH_COOKIE_OPTS = {
  httpOnly: true,                                           // JS cannot read
  secure: process.env.NODE_ENV === 'production',            // HTTPS only in prod
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,                        // 7 days in ms
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const { refreshToken, accessToken, user } = await authService.login(email, password);

    // Set refresh token as httpOnly cookie — never exposed to JS
    res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTS);

    // Return only the access token + user in the response body
    res.json({ success: true, accessToken, user });
  } catch (err) {
    next(err);
  }
};

const refresh = async (req, res, next) => {
  try {
    // Read from httpOnly cookie — not from request body
    const refreshToken = req.cookies?.refreshToken || null;
    const result = await authService.refresh(refreshToken);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await authService.getMe(req.user.id);
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

/**
 * Logout: clear the httpOnly refresh token cookie server-side.
 * Client must also remove the access token from localStorage.
 */
const logout = (req, res) => {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  });
  res.json({ success: true, message: 'Logged out' });
};

module.exports = { login, refresh, getMe, logout };
