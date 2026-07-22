const shiftService = require('../services/shiftService');

const getMyShifts = async (req, res, next) => {
  try {
    const { month, year } = req.query;
    const shifts = await shiftService.getMyShifts(req.user.id, {
      month: Number(month),
      year:  Number(year),
    });
    res.json({ success: true, shifts });
  } catch (err) {
    next(err);
  }
};

const getAllShifts = async (req, res, next) => {
  try {
    const { month, year, status } = req.query;
    const shifts = await shiftService.getAllShifts({
      month: Number(month),
      year:  Number(year),
      status,
    });
    res.json({ success: true, shifts });
  } catch (err) {
    next(err);
  }
};

const createShift = async (req, res, next) => {
  try {
    const shift = await shiftService.createShift(req.user.id, req.body);
    res.status(201).json({ success: true, shift });
  } catch (err) {
    next(err);
  }
};

const deleteShift = async (req, res, next) => {
  try {
    const result = await shiftService.deleteShift(req.params.id, req.user.id, req.user.role);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

const approveShift = async (req, res, next) => {
  try {
    const shift = await shiftService.approveShift(req.params.id, req.user.id);
    res.json({ success: true, shift });
  } catch (err) {
    next(err);
  }
};

const rejectShift = async (req, res, next) => {
  try {
    const { note } = req.body;
    const shift = await shiftService.rejectShift(req.params.id, req.user.id, note);
    res.json({ success: true, shift });
  } catch (err) {
    next(err);
  }
};

module.exports = { getMyShifts, getAllShifts, createShift, deleteShift, approveShift, rejectShift };
