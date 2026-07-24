/**
 * csrfGuard.js
 *
 * Problem context:
 *   In production (Vercel FE + Render BE = cross-origin), the refresh token cookie
 *   must use SameSite=None so browsers send it cross-origin.
 *   SameSite=None removes the automatic CSRF protection that SameSite=Lax provides.
 *
 * Affected endpoints (cookie-only, no Bearer token):
 *   POST /api/auth/refresh
 *   POST /api/auth/logout
 *
 * Fix: Validate the Origin header.
 *   - No Origin header   → non-browser caller (curl, server-to-server) — not a CSRF vector → allow
 *   - Origin matches CLIENT_URL → legitimate frontend → allow
 *   - Origin present but doesn't match → 403
 *
 * This is sufficient protection for these two endpoints:
 *   - /auth/refresh only re-issues a short-lived access token (no sensitive state mutation)
 *   - /auth/logout only clears the cookie (worst case: attacker logs the user out)
 *   - No CSRF token infrastructure needed at this scale
 *
 * Future note: if refresh token rotation is added (v1.2) and rotation has
 * meaningful side-effects, this guard remains sufficient as-is.
 */
const csrfGuard = (req, res, next) => {
  const origin  = req.headers.origin;

  // No Origin → request is not from a browser cross-site context → safe to proceed
  if (!origin) return next();

  const allowed = process.env.CLIENT_URL || 'http://localhost:5173';

  if (origin !== allowed) {
    return res.status(403).json({
      success: false,
      message: 'CSRF check failed: request origin not allowed',
    });
  }

  next();
};

module.exports = { csrfGuard };
