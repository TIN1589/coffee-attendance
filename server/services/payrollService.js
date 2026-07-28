/**
 * payrollService.js
 * Aggregates approved shifts into monthly payroll records.
 *
 * Idempotency rule:
 *   - status='draft'  → recalculate freely (shifts may have changed)
 *   - status='confirmed' | 'paid' → FROZEN, never overwrite totals
 *
 * This means generate is safe to re-run, but will NOT silently mutate
 * already-confirmed payrolls even if new shifts were approved after confirmation.
 */
const Payroll = require('../models/Payroll');
const Shift   = require('../models/Shift');
const User    = require('../models/User');

/**
 * Generate (or regenerate) payroll for all employees in a given month/year.
 * Only approved shifts are included.
 */
const generatePayroll = async (month, year, adminId) => {
  const m = Number(month);
  const y = Number(year);
  const start = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0));
  const end   = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999));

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

    // ── Bug fix: only update if still in 'draft' status ──────────────────
    // confirmed/paid payrolls are FROZEN — their totals must not change,
    // even if new shifts were approved after confirmation.
    let payroll = await Payroll.findOneAndUpdate(
      { employeeId, month, year, status: 'draft' },  // ← status guard
      {
        $set: {
          totalHours,
          totalPay,
          shifts: shiftSnapshots,
          confirmedBy: adminId,
        },
      },
      { new: true }
    );

    if (!payroll) {
      // findOneAndUpdate returned null → either record doesn't exist OR it's already confirmed/paid
      const existing = await Payroll.findOne({ employeeId, month, year });

      if (!existing) {
        // First time generating for this employee/month — create as draft
        payroll = await Payroll.create({
          employeeId,
          month,
          year,
          totalHours,
          totalPay,
          shifts: shiftSnapshots,
          confirmedBy: adminId,
          status: 'draft',
        });
      } else {
        // Already confirmed or paid — preserve exactly as-is, do NOT overwrite
        payroll = existing;
      }
    }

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
