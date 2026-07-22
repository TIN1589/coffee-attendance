const mongoose = require('mongoose');

const payrollSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    month: { type: Number, required: true, min: 1, max: 12 },
    year:  { type: Number, required: true },
    totalHours: { type: Number, default: 0 },
    totalPay:   { type: Number, default: 0 },

    // Snapshot of approved shifts for this period
    shifts: [
      {
        shiftId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Shift' },
        date:      Date,
        shiftType: String,
        hours:     Number,
        pay:       Number,
      },
    ],

    status: {
      type: String,
      enum: ['draft', 'confirmed', 'paid'],
      default: 'draft',
    },
    confirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// ── One payroll record per employee per month/year ────────
payrollSchema.index({ employeeId: 1, month: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('Payroll', payrollSchema);
