/**
 * salaryCalculator.js
 * Central source-of-truth for all salary calculations.
 * Keeping this in utils means it can be unit-tested independently
 * and reused across services without duplication.
 */

const RATES = {
  phuc_vu: {
    morning:   { hours: 6, rate: 25000 },
    afternoon: { hours: 5, rate: 23000 },
    evening:   { hours: 5, rate: 24000 },   // ca tối thưởng thêm 1k/h
  },
  thu_ngan: {
    morning:   { hours: 6, rate: 25000 },
    afternoon: { hours: 5, rate: 23000 },
    evening:   { hours: 5, rate: 24000 },
  },
  pha_che: {
    morning:   { hours: 6, rate: 30000 },
    afternoon: { hours: 5, rate: 28000 },
    evening:   { hours: 5, rate: 29000 },   // ca tối thưởng thêm 1k/h
  },
  quan_ly: {
    morning:   { hours: 6, rate: 35000 },
    afternoon: { hours: 5, rate: 33000 },
    evening:   { hours: 5, rate: 34000 },
  },
  admin_system: {
    morning:   { hours: 6, rate: 0 },
    afternoon: { hours: 5, rate: 0 },
    evening:   { hours: 5, rate: 0 },
  },
};

/**
 * Calculate shift pay for a given position and shiftType.
 * @param {string} position  – 'phuc_vu' | 'thu_ngan' | 'pha_che'
 * @param {string} shiftType – 'morning' | 'afternoon' | 'evening' | 'off'
 * @returns {{ hours: number, hourlyRate: number, totalPay: number }}
 */
const calculateShiftPay = (position, shiftType) => {
  // Off day = no pay
  if (shiftType === 'off') return { hours: 0, hourlyRate: 0, totalPay: 0 };

  const positionRates = RATES[position];
  if (!positionRates) throw new Error(`Unknown position: ${position}`);

  const shiftRates = positionRates[shiftType];
  if (!shiftRates) throw new Error(`Unknown shiftType: ${shiftType}`);

  const { hours, rate: hourlyRate } = shiftRates;

  return { hours, hourlyRate, totalPay: hours * hourlyRate };
};

/**
 * Human-readable shift time label for frontend display.
 */
const SHIFT_LABELS = {
  morning:   '6:00 – 12:00',
  afternoon: '12:00 – 17:00',
  evening:   '17:00 – 22:00',
  off:       'Ngày nghỉ',
};

module.exports = { calculateShiftPay, SHIFT_LABELS, RATES };
