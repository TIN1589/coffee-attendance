const express = require('express');
const router  = express.Router();

const ctrl                       = require('../controllers/userController');
const { verifyToken, roleCheck } = require('../middleware/auth');
const { createUserRules, validate } = require('../validations/validators');

router.use(verifyToken);

router.get('/dashboard', roleCheck('manager', 'admin'), ctrl.getDashboardStats);
router.get('/',          roleCheck('admin'),             ctrl.getUsers);
router.post('/',         roleCheck('admin'), createUserRules, validate, ctrl.createUser);
router.patch('/:id',     roleCheck('admin'),             ctrl.updateUser);

module.exports = router;
