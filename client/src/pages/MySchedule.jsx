import { useEffect, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

import { fetchMyShifts } from '../app/slices/shiftSlice';
import ShiftModal from '../components/Calendar/ShiftModal';

// Map shift status → background color for FullCalendar events
const STATUS_COLORS = {
  pending:  '#F97316',   // orange
  approved: '#22C55E',   // green
  rejected: '#EF4444',   // red
};

const SHIFT_TYPE_LABELS = {
  morning:   'Ca sáng',
  afternoon: 'Ca chiều',
  evening:   'Ca tối',
  off:       'Ngày nghỉ',
};

export default function MySchedule() {
  const dispatch = useDispatch();
  const { myShifts, isLoading } = useSelector((s) => s.shifts);

  const [modalDate, setModalDate] = useState(null);

  const today = new Date();
  // Dùng state để theo dõi tháng/năm đang hiển thị trên calendar
  const [currentMonth, setCurrentMonth] = useState(today.getMonth() + 1);
  const [currentYear,  setCurrentYear]  = useState(today.getFullYear());

  useEffect(() => {
    dispatch(fetchMyShifts({ month: currentMonth, year: currentYear }));
  }, [dispatch, currentMonth, currentYear]);

  // Callback khi FullCalendar chuyển tháng (prev/next/today)
  const handleDatesSet = useCallback((info) => {
    const currentStart = info.view.currentStart;
    const m = currentStart.getMonth() + 1;
    const y = currentStart.getFullYear();
    setCurrentMonth(m);
    setCurrentYear(y);
  }, []);

  // Convert shifts to FullCalendar event objects
  const events = myShifts.map((shift) => ({
    id:              shift._id,
    title:           SHIFT_TYPE_LABELS[shift.shiftType] || shift.shiftType,
    date:            format(new Date(shift.date), 'yyyy-MM-dd'),
    backgroundColor: STATUS_COLORS[shift.status] || '#6B7280',
    borderColor:     STATUS_COLORS[shift.status] || '#6B7280',
    extendedProps:   { status: shift.status, totalPay: shift.totalPay },
  }));

  // Called when employee clicks an empty day
  const handleDateClick = useCallback(({ dateStr }) => {
    // Prevent clicking past dates
    const clicked = new Date(dateStr);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    if (clicked < todayStart) return;

    // Prevent clicking a day that already has a shift
    const exists = myShifts.some(
      (s) => format(new Date(s.date), 'yyyy-MM-dd') === dateStr
    );
    if (exists) {
      toast.info('Bạn đã đăng ký ca làm cho ngày này rồi');
      return;
    }

    setModalDate(dateStr);
  }, [myShifts]);

  // Summary stats
  const approved = myShifts.filter((s) => s.status === 'approved');
  const totalPay = approved.reduce((sum, s) => sum + s.totalPay, 0);

  return (
    <div className="p-6 h-full flex flex-col">
      {/* Page header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Lịch của tôi</h1>
          <p className="text-sm text-gray-500 mt-1">
            Click vào ngày trống để đăng ký ca làm việc
          </p>
        </div>
        {/* Mini stats */}
        <div className="flex gap-3">
          {[
            { label: 'Ca đã duyệt', value: approved.length, color: 'text-green-600' },
            { label: 'Lương dự kiến', value: totalPay.toLocaleString('vi-VN') + ' ₫', color: 'text-blue-600' },
          ].map((stat) => (
            <div key={stat.label} className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-center shadow-sm">
              <p className={`text-lg font-bold ${stat.color}`}>{stat.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex gap-4 mb-4">
        {[
          { color: '#F97316', label: 'Chờ duyệt' },
          { color: '#22C55E', label: 'Đã duyệt' },
          { color: '#EF4444', label: 'Từ chối' },
        ].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full inline-block" style={{ background: color }} />
            <span className="text-xs text-gray-600">{label}</span>
          </div>
        ))}
      </div>

      {/* Calendar */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 flex-1 p-4 min-h-0 relative">
        {isLoading && (
          <div className="absolute inset-0 z-10 bg-white/60 flex items-center justify-center backdrop-blur-[1px]">
            <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl shadow-md border border-gray-100">
              <div className="w-4 h-4 border-2 border-[#1E3A5F] border-t-transparent rounded-full animate-spin" />
              <span className="text-xs text-gray-600 font-medium">Đang tải ca làm...</span>
            </div>
          </div>
        )}
        <FullCalendar
          plugins={[dayGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          locale="vi"
          events={events}
          dateClick={handleDateClick}
          datesSet={handleDatesSet}
          height="100%"
          buttonText={{
            today: 'Hôm nay',
            month: 'Tháng',
            week: 'Tuần',
          }}
          headerToolbar={{
            left:  'prev,next today',
            center: 'title',
            right: 'dayGridMonth,dayGridWeek',
          }}
          eventContent={(eventInfo) => (
            <div className="px-1 py-0.5 truncate text-xs font-medium text-white">
              {eventInfo.event.title}
            </div>
          )}
        />
      </div>

      {/* Shift registration modal */}
      {modalDate && (
        <ShiftModal
          date={modalDate}
          onClose={() => setModalDate(null)}
        />
      )}
    </div>
  );
}
