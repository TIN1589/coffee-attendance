const swapService = require('../services/swapService');

const createSwapRequest = async (req, res, next) => {
  try {
    const swap = await swapService.createSwapRequest(req.user.id, req.body);
    res.status(201).json({ success: true, data: swap });
  } catch (err) {
    err.statusCode = 400; // Hint for errorHandler
    next(err);
  }
};

const targetRespond = async (req, res, next) => {
  try {
    const { action } = req.body;
    const swap = await swapService.targetRespond(req.params.id, req.user.id, action);
    res.json({ success: true, data: swap });
  } catch (err) {
    err.statusCode = 400;
    next(err);
  }
};

const managerApprove = async (req, res, next) => {
  try {
    const { action } = req.body;
    const swap = await swapService.managerApprove(req.params.id, req.user.id, action);
    res.json({ success: true, data: swap });
  } catch (err) {
    err.statusCode = 400;
    next(err);
  }
};

const getMySwapRequests = async (req, res, next) => {
  try {
    const swaps = await swapService.getMySwapRequests(req.user.id);
    res.json({ success: true, data: swaps });
  } catch (err) {
    next(err);
  }
};

const getAllSwapRequests = async (req, res, next) => {
  try {
    const swaps = await swapService.getAllSwapRequests();
    res.json({ success: true, data: swaps });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createSwapRequest,
  targetRespond,
  managerApprove,
  getMySwapRequests,
  getAllSwapRequests,
};
