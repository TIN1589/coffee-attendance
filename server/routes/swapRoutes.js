const express = require('express');
const router = express.Router();
const swapController = require('../controllers/swapController');
const { verifyToken, roleCheck } = require('../middleware/auth');
const { validate, createSwapRules } = require('../validations/validators');

router.use(verifyToken);

router.post('/', createSwapRules, validate, swapController.createSwapRequest);
router.patch('/:id/respond', swapController.targetRespond);
router.patch('/:id/approve', roleCheck('manager', 'admin'), swapController.managerApprove);
router.get('/my', swapController.getMySwapRequests);
router.get('/all', roleCheck('manager', 'admin'), swapController.getAllSwapRequests);

module.exports = router;
