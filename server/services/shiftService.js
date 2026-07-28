/**
 * shiftService.js
 * All shift-related business logic: validation rules, creation,
 * approval workflow, and query helpers.
 */
const Shift = require('../models/Shift');
const User  = require('../models/User');
const { calculateShiftPay } = require('../utils/salaryCalculator');

// ── Helpers ───────────────────────────────────────────────

/** Strip time from a date so comparisons are date-only */
const toDateOnly = (d) => {
  const date = new Date(d);
  date.setUTCHours(0, 0, 0, 0);
  return date;
};

// ── Business Rules ────────────────────────────────────────

const MAX_DAYS_AHEAD = 30; // Cho phép nhân viên đăng ký ca trước tối đa 30 ngày (1 tháng)

const validateShiftDate = (date) => {
  const today    = toDateOnly(new Date());
  const target   = toDateOnly(date);
  const maxDate  = toDateOnly(new Date(Date.now() + MAX_DAYS_AHEAD * 86400000));

  if (target < today) {
    const err = new Error('Không thể đăng ký ca cho ngày trong quá khứ');
    err.statusCode = 400;
    throw err;
  }
  if (target > maxDate) {
    const err = new Error(`Chỉ được phép đăng ký ca trước tối đa ${MAX_DAYS_AHEAD} ngày`);
    err.statusCode = 400;
    throw err;
  }
};

// ── Service methods ───────────────────────────────────────

/**
 * Create a new shift for the requesting employee.
 * Enforces: no past dates, max 7 days ahead, no duplicate per day.
 */
const createShift = async (employeeId, { date, shiftType, note }) => {
  validateShiftDate(date);

  // Lookup employee position to calculate pay
  const employee = await User.findById(employeeId).lean();
  if (!employee) {
    const err = new Error('Employee not found');
    err.statusCode = 404;
    throw err;
  }

  // Calculate and snapshot salary at creation time
  const { hours, hourlyRate, totalPay } = calculateShiftPay(employee.position, shiftType);

  // Mongoose unique index (employeeId+date) will throw 11000 if duplicate
  try {
    const shift = await Shift.create({
      employeeId,
      date: toDateOnly(date),
      shiftType,
      hours,
      hourlyRate,
      totalPay,
      note: note || '',
    });
    return shift;
  } catch (err) {
    if (err.code === 11000) {
      const dupErr = new Error('Bạn đã đăng ký ca làm cho ngày này rồi. Mỗi ngày chỉ được đăng ký 1 ca.');
      dupErr.statusCode = 409;
      throw dupErr;
    }
    throw err;
  }
};

/**
 * Get all shifts for a single employee, optionally filtered by month/year.
 */
const getMyShifts = async (employeeId, { month, year }) => {
  const filter = { employeeId };

  if (month && year) {
    const m = Number(month);
    const y = Number(year);
    const start = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0));
    const end   = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999));
    filter.date = { $gte: start, $lte: end };
  }

  return Shift.find(filter)
    .sort({ date: 1 })
    .lean();   // lean() returns plain JS objects – faster for read-only
};

/**
 * Get all shifts (for manager view), with employee info populated.
 */
const getAllShifts = async ({ month, year, status }) => {
  const filter = {};

  if (month && year) {
    const m = Number(month);
    const y = Number(year);
    const start = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0));
    const end   = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999));
    filter.date = { $gte: start, $lte: end };
  }
  if (status) filter.status = status;

  return Shift.find(filter)
    .populate('employeeId', 'name email position role')  // only needed fields
    .sort({ date: 1, createdAt: -1 })
    .lean();
};

/**
 * Approve a shift. Only pending shifts can be approved.
 */
const approveShift = async (shiftId, managerId) => {
  const shift = await Shift.findById(shiftId);
  if (!shift) {
    const err = new Error('Shift not found');
    err.statusCode = 404;
    throw err;
  }
  if (shift.status !== 'pending') {
    const err = new Error('Only pending shifts can be approved');
    err.statusCode = 400;
    throw err;
  }

  shift.status     = 'approved';
  shift.approvedBy = managerId;
  await shift.save();
  return shift;
};

/**
 * Reject a shift with an optional reason note.
 */
const rejectShift = async (shiftId, managerId, note) => {
  const shift = await Shift.findById(shiftId);
  if (!shift) {
    const err = new Error('Shift not found');
    err.statusCode = 404;
    throw err;
  }
  if (shift.status !== 'pending') {
    const err = new Error('Only pending shifts can be rejected');
    err.statusCode = 400;
    throw err;
  }

  shift.status     = 'rejected';
  shift.approvedBy = managerId;
  shift.note       = note || '';
  await shift.save();
  return shift;
};

/**
 * Delete a shift. Employees can only delete their own pending shifts.
 */
const deleteShift = async (shiftId, employeeId, role) => {
  const shift = await Shift.findById(shiftId);
  if (!shift) {
    const err = new Error('Shift not found');
    err.statusCode = 404;
    throw err;
  }

  // Employees can only delete own pending shifts; managers/admin can delete any
  if (role === 'employee') {
    if (shift.employeeId.toString() !== employeeId) {
      const err = new Error('Not authorized to delete this shift');
      err.statusCode = 403;
      throw err;
    }
    if (shift.status !== 'pending') {
      const err = new Error('Cannot delete an already approved/rejected shift');
      err.statusCode = 400;
      throw err;
    }
  }

  await shift.deleteOne();
  return { deleted: true };
};

module.exports = {
  createShift,
  getMyShifts,
  getAllShifts,
  approveShift,
  rejectShift,
  deleteShift,
};
