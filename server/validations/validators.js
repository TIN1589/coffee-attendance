const { body, validationResult } = require('express-validator');

// ── Helper: run validations and return 400 on error ───────
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

// ── Auth validations ──────────────────────────────────────
const loginRules = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password is required'),
];

const createUserRules = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').isIn(['employee', 'manager', 'admin']).withMessage('Invalid role'),
  body('position')
    .optional({ checkFalsy: true })
    .isIn(['phuc_vu', 'thu_ngan', 'pha_che', 'quan_ly', 'admin_system'])
    .withMessage('Invalid position'),
];

// ── Shift creation ────────────────────────────────────────
const createShiftRules = [
  body('date').isISO8601().withMessage('Valid date required (ISO 8601)'),
  body('shiftType')
    .isIn(['morning', 'afternoon', 'evening', 'off'])
    .withMessage('shiftType must be morning | afternoon | evening | off'),
];

// ── Swap Request ──────────────────────────────────────────
const createSwapRules = [
  body('requesterShiftId').isMongoId().withMessage('Valid requesterShiftId required'),
  body('targetEmployeeId').isMongoId().withMessage('Valid targetEmployeeId required'),
  body('targetShiftId').optional({ checkFalsy: true }).isMongoId().withMessage('Valid targetShiftId required if provided'),
];

module.exports = {
  validate,
  loginRules,
  createUserRules,
  createShiftRules,
  createSwapRules,
};
