const express = require('express');
const router  = express.Router();

const ctrl                       = require('../controllers/payrollController');
const { verifyToken, roleCheck } = require('../middleware/auth');

router.use(verifyToken);

router.get('/month',     ctrl.getMonthlyPayroll);
router.post('/generate', roleCheck('manager', 'admin'), ctrl.generatePayroll);

module.exports = router;
