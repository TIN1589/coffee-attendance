const { verifyAccessToken } = require('../utils/generateToken');

/**
 * verifyToken
 * Reads Bearer token from Authorization header, verifies it,
 * and attaches decoded payload to req.user.
 */
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = verifyAccessToken(token);
    req.user = decoded;   // { id, role, position }
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};

/**
 * roleCheck(...allowedRoles)
 * Factory that returns middleware allowing only specified roles.
 *
 * Usage:
 *   router.get('/all', verifyToken, roleCheck('manager', 'admin'), controller)
 */
const roleCheck = (...allowedRoles) => (req, res, next) => {
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Required roles: ${allowedRoles.join(', ')}`,
    });
  }
  next();
};

module.exports = { verifyToken, roleCheck };
