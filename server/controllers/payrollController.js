// ── payrollController.js ──────────────────────────────────
const payrollService = require('../services/payrollService');

const getMonthlyPayroll = async (req, res, next) => {
  try {
    const { month, year } = req.query;
    // Employee: get own payslip; Manager/Admin: get all
    if (req.user.role === 'employee') {
      const payroll = await payrollService.getMyPayroll(
        req.user.id, Number(month), Number(year)
      );
      return res.json({ success: true, payroll });
    }
    const payrolls = await payrollService.getMonthlyPayroll(Number(month), Number(year));
    res.json({ success: true, payrolls });
  } catch (err) {
    next(err);
  }
};

const generatePayroll = async (req, res, next) => {
  try {
    const { month, year } = req.body;
    const payrolls = await payrollService.generatePayroll(
      Number(month), Number(year), req.user.id
    );
    res.json({ success: true, count: payrolls.length, payrolls });
  } catch (err) {
    next(err);
  }
};

module.exports = { getMonthlyPayroll, generatePayroll };
