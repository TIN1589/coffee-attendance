// ── routes/payroll.js ─────────────────────────────────────
const express = require('express');
const payrollRouter = express.Router();

const payrollCtrl                = require('../controllers/payrollController');
const { verifyToken, roleCheck } = require('../middleware/auth');

payrollRouter.use(verifyToken);

// All authenticated users can GET their own payroll (controller handles role split)
payrollRouter.get('/month',      payrollCtrl.getMonthlyPayroll);

// Only manager / admin can generate payroll
payrollRouter.post('/generate',  roleCheck('manager', 'admin'), payrollCtrl.generatePayroll);

module.exports = payrollRouter;


// ── routes/users.js ───────────────────────────────────────
const userRouter = express.Router();
const userCtrl   = require('../controllers/userController');

userRouter.use(verifyToken);

// Dashboard stats: manager can view, admin can view
userRouter.get('/dashboard', roleCheck('manager', 'admin'), userCtrl.getDashboardStats);

// User CRUD: admin only
userRouter.get('/',     roleCheck('admin'), userCtrl.getUsers);
userRouter.post('/',    roleCheck('admin'), userCtrl.createUser);
userRouter.patch('/:id', roleCheck('admin'), userCtrl.updateUser);

module.exports = { payrollRouter, userRouter };
