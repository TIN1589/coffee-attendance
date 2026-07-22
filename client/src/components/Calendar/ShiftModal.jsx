import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createShift } from '../../app/slices/shiftSlice';
import { X, Coffee } from 'lucide-react';

const SHIFT_OPTIONS = [
  { value: 'morning',   label: 'Ca Sáng',   time: '6:00 – 12:00',   color: 'bg-amber-100 border-amber-400 text-amber-800' },
  { value: 'afternoon', label: 'Ca Chiều',   time: '12:00 – 17:00',  color: 'bg-sky-100 border-sky-400 text-sky-800' },
  { value: 'evening',   label: 'Ca Tối',    time: '17:00 – 22:00',  color: 'bg-indigo-100 border-indigo-400 text-indigo-800' },
  { value: 'off',       label: 'Ngày nghỉ', time: 'Không làm việc', color: 'bg-gray-100 border-gray-400 text-gray-700' },
];

/**
 * ShiftModal — shown when employee clicks a date on the calendar.
 * Uses radio-card selection, no prompt().
 */
export default function ShiftModal({ date, onClose }) {
  const dispatch  = useDispatch();
  const { isLoading } = useSelector((s) => s.shifts);
  const [selected, setSelected] = useState('morning');
  const [note, setNote]         = useState('');

  const handleSubmit = async () => {
    const result = await dispatch(createShift({ date, shiftType: selected, note }));
    // Chỉ đóng modal khi tạo ca thành công
    if (createShift.fulfilled.match(result)) {
      onClose();
    }
  };

  const displayDate = new Date(date).toLocaleDateString('vi-VN', {
    weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric',
  });

  return (
    // Backdrop
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-bold text-gray-800">Đăng ký ca làm</h2>
            <p className="text-xs text-gray-500 mt-0.5">{displayDate}</p>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full">
            <X size={18} className="text-gray-500" />
          </button>
        </div>

        {/* Shift type radio cards */}
        <div className="space-y-2 mb-4">
          {SHIFT_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className={`flex items-center gap-3 border-2 rounded-xl px-4 py-3 cursor-pointer transition-all
                ${selected === opt.value
                  ? opt.color + ' border-current'
                  : 'border-gray-200 hover:border-gray-300 bg-white'}`}
            >
              <input
                type="radio"
                name="shiftType"
                value={opt.value}
                checked={selected === opt.value}
                onChange={() => setSelected(opt.value)}
                className="sr-only"
              />
              <Coffee size={16} className="shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-semibold">{opt.label}</p>
                <p className="text-xs opacity-70">{opt.time}</p>
              </div>
              {selected === opt.value && (
                <span className="text-xs font-bold">✓</span>
              )}
            </label>
          ))}
        </div>

        {/* Optional note */}
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ghi chú (tuỳ chọn)..."
          rows={2}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm
                     focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none mb-4"
        />

        {/* Actions */}
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 border border-gray-300 rounded-xl text-sm font-medium
                       text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Huỷ
          </button>
          <button
            onClick={handleSubmit}
            disabled={isLoading}
            className="flex-1 py-2.5 bg-[#1E3A5F] hover:bg-[#2E86AB] text-white
                       rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Đang lưu...' : 'Xác nhận'}
          </button>
        </div>
      </div>
    </div>
  );
}
