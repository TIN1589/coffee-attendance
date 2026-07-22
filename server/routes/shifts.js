const express = require('express');
const router  = express.Router();

const ctrl                      = require('../controllers/shiftController');
const { verifyToken, roleCheck } = require('../middleware/auth');
const { createShiftRules, validate } = require('../validations/validators');

// All shift routes require authentication
router.use(verifyToken);

// Employee: own schedule
router.get('/my',  ctrl.getMyShifts);
router.post('/',   createShiftRules, validate, ctrl.createShift);
router.delete('/:id', ctrl.deleteShift);

// Manager + Admin: all schedules & approval
router.get('/all',           roleCheck('manager', 'admin'), ctrl.getAllShifts);
router.patch('/:id/approve', roleCheck('manager', 'admin'), ctrl.approveShift);
router.patch('/:id/reject',  roleCheck('manager', 'admin'), ctrl.rejectShift);

module.exports = router;
