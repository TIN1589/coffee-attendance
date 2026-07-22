const mongoose = require('mongoose');

const shiftSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      index: true,
    },
    shiftType: {
      type: String,
      enum: ['morning', 'afternoon', 'evening', 'off'],
      required: [true, 'Shift type is required'],
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    // ── Salary snapshot (calculated at creation, never recalculated) ──
    hours:       { type: Number, default: 0 },
    hourlyRate:  { type: Number, default: 0 },
    totalPay:    { type: Number, default: 0 },

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    note: {
      type: String,
      maxlength: [300, 'Note cannot exceed 300 characters'],
      default: '',
    },
  },
  { timestamps: true }
);

// ── Compound index: one shift per employee per day ────────
shiftSchema.index({ employeeId: 1, date: 1 }, { unique: true });

// ── Index for manager queries (filter by date range) ──────
shiftSchema.index({ date: 1, status: 1 });

module.exports = mongoose.model('Shift', shiftSchema);
