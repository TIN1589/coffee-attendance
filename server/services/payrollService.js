/**
 * payrollService.js
 * Aggregates approved shifts into monthly payroll records.
 * Uses upsert so re-generating is safe (idempotent).
 */
const Payroll = require('../models/Payroll');
const Shift   = require('../models/Shift');
const User    = require('../models/User');

/**
 * Generate (or regenerate) payroll for all employees in a given month/year.
 * Only approved shifts are included.
 */
const generatePayroll = async (month, year, adminId) => {
  const start = new Date(year, month - 1, 1);
  const end   = new Date(year, month, 0, 23, 59, 59);

  // Fetch all approved shifts in the month
  const shifts = await Shift.find({
    date: { $gte: start, $lte: end },
    status: 'approved',
    shiftType: { $ne: 'off' },   // off days have 0 pay but we skip them
  }).lean();

  // Group shifts by employee
  const byEmployee = shifts.reduce((acc, shift) => {
    const id = shift.employeeId.toString();
    if (!acc[id]) acc[id] = [];
    acc[id].push(shift);
    return acc;
  }, {});

  const results = [];

  for (const [employeeId, empShifts] of Object.entries(byEmployee)) {
    const totalHours = empShifts.reduce((s, sh) => s + sh.hours, 0);
    const totalPay   = empShifts.reduce((s, sh) => s + sh.totalPay, 0);

    const shiftSnapshots = empShifts.map((sh) => ({
      shiftId:   sh._id,
      date:      sh.date,
      shiftType: sh.shiftType,
      hours:     sh.hours,
      pay:       sh.totalPay,
    }));

    // upsert: replace existing draft, keep status if already confirmed/paid
    const payroll = await Payroll.findOneAndUpdate(
      { employeeId, month, year },
      {
        $set: {
          totalHours,
          totalPay,
          shifts: shiftSnapshots,
          confirmedBy: adminId,
        },
        $setOnInsert: { status: 'draft' },
      },
      { upsert: true, new: true }
    );

    results.push(payroll);
  }

  return results;
};

/**
 * Get payroll for a specific month/year, populated with employee info.
 */
const getMonthlyPayroll = async (month, year) => {
  return Payroll.find({ month, year })
    .populate('employeeId', 'name email position role')
    .sort({ totalPay: -1 })
    .lean();
};

/**
 * Get payroll for a single employee (for My Payslip page).
 */
const getMyPayroll = async (employeeId, month, year) => {
  return Payroll.findOne({ employeeId, month, year }).lean();
};

module.exports = { generatePayroll, getMonthlyPayroll, getMyPayroll };
