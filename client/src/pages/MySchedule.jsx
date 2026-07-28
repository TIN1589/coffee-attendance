import { useEffect, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

import { fetchMyShifts } from '../app/slices/shiftSlice';
import { fetchMySwaps } from '../app/slices/swapSlice';
import ShiftModal from '../components/Calendar/ShiftModal';
import SwapRequestModal from '../components/SwapRequestModal';
import SwapRequestList from '../components/SwapRequestList';

// Map shift status → background color for FullCalendar events
const STATUS_COLORS = {
  pending:  '#F97316',   // orange
  approved: '#22C55E',   // green
  rejected: '#EF4444',   // red
};

const SHIFT_ORDER = {
  morning:   1,
  afternoon: 2,
  evening:   3,
  off:       4,
};

const SHIFT_TIMES = {
  morning:   { start: '06:00:00', end: '12:00:00' },
  afternoon: { start: '12:00:00', end: '17:00:00' },
  evening:   { start: '17:00:00', end: '22:00:00' },
};

const SHIFT_TYPE_LABELS = {
  morning:   'Ca sáng (6:00 – 12:00)',
  afternoon: 'Ca chiều (12:00 – 17:00)',
  evening:   'Ca tối (17:00 – 22:00)',
  off:       'Ngày nghỉ',
};

export default function MySchedule() {
  const dispatch = useDispatch();
  const { myShifts, isLoading } = useSelector((s) => s.shifts);

  const [modalDate, setModalDate] = useState(null);
  const [swapSourceShift, setSwapSourceShift] = useState(null);

  const today = new Date();
  // Dùng state để theo dõi tháng/năm đang hiển thị trên calendar
  const [currentMonth, setCurrentMonth] = useState(today.getMonth() + 1);
  const [currentYear,  setCurrentYear]  = useState(today.getFullYear());

  useEffect(() => {
    dispatch(fetchMyShifts({ month: currentMonth, year: currentYear }));
    dispatch(fetchMySwaps());
  }, [dispatch, currentMonth, currentYear]);

  // Callback khi FullCalendar chuyển tháng/tuần (prev/next/today/view)
  const handleDatesSet = useCallback((info) => {
    // Lấy ngày giữa khoảng thời gian hiển thị (hoạt động tốt cho cả chế độ Tháng và Tuần)
    const mid = new Date((info.start.getTime() + info.end.getTime()) / 2);
    const m = mid.getMonth() + 1;
    const y = mid.getFullYear();
    setCurrentMonth(m);
    setCurrentYear(y);
  }, []);

  // Convert shifts to FullCalendar event objects với khung giờ chuẩn cho chế độ xem Tuần
  const events = myShifts
    .map((shift) => {
      const dateStr = format(new Date(shift.date), 'yyyy-MM-dd');
      const timeInfo = SHIFT_TIMES[shift.shiftType];

      if (timeInfo) {
        return {
          id:              shift._id,
          title:           SHIFT_TYPE_LABELS[shift.shiftType] || shift.shiftType,
          start:           `${dateStr}T${timeInfo.start}`,
          end:             `${dateStr}T${timeInfo.end}`,
          allDay:          false,
          backgroundColor: STATUS_COLORS[shift.status] || '#6B7280',
          borderColor:     STATUS_COLORS[shift.status] || '#6B7280',
          sortOrder:       SHIFT_ORDER[shift.shiftType] || 99,
          extendedProps:   {
            status:    shift.status,
            totalPay:  shift.totalPay,
            shiftType: shift.shiftType,
          },
        };
      }

      return {
        id:              shift._id,
        title:           SHIFT_TYPE_LABELS[shift.shiftType] || shift.shiftType,
        start:           dateStr,
        allDay:          true,
        backgroundColor: STATUS_COLORS[shift.status] || '#6B7280',
        borderColor:     STATUS_COLORS[shift.status] || '#6B7280',
        sortOrder:       SHIFT_ORDER[shift.shiftType] || 99,
        extendedProps:   {
          status:    shift.status,
          totalPay:  shift.totalPay,
          shiftType: shift.shiftType,
        },
      };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);

  // Called when employee clicks an empty day
  const handleDateClick = useCallback(({ dateStr }) => {
    // Chuẩn hóa dateStr (loại bỏ phần T00:00:00 nếu có từ chế độ xem tuần)
    const targetDate = dateStr.split('T')[0];
    const todayStr = format(new Date(), 'yyyy-MM-dd');

    if (targetDate < todayStr) {
      toast.error('Không thể đăng ký ca làm cho ngày trong quá khứ');
      return;
    }

    // Prevent clicking a day that already has a shift
    const exists = myShifts.some(
      (s) => format(new Date(s.date), 'yyyy-MM-dd') === targetDate
    );
    if (exists) {
      toast.info('Bạn đã đăng ký ca làm cho ngày này rồi');
      return;
    }

    setModalDate(targetDate);
  }, [myShifts]);

  const handleEventClick = useCallback(({ event }) => {
    const { status } = event.extendedProps;
    const shiftDate = new Date(event.startStr.split('T')[0]);
    const todayDate = new Date(new Date().toISOString().split('T')[0]);
    
    // Only allow swapping for approved shifts in the future
    if (status === 'approved' && shiftDate >= todayDate) {
      const shift = myShifts.find(s => s._id === event.id);
      if (shift) {
        setSwapSourceShift(shift);
      }
    } else {
      toast.info('Chỉ có thể đổi ca đã được duyệt và chưa làm');
    }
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

      <SwapRequestList />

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
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          locale="vi"
          events={events}
          eventOrder="sortOrder"
          dateClick={handleDateClick}
          eventClick={handleEventClick}
          datesSet={handleDatesSet}
          height="100%"
          slotMinTime="06:00:00"
          slotMaxTime="22:30:00"
          buttonText={{
            today: 'Hôm nay',
            month: 'Tháng',
            week: 'Tuần',
          }}
          headerToolbar={{
            left:  'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek',
          }}
          eventContent={(eventInfo) => {
            const { status } = eventInfo.event.extendedProps || {};
            const bgColor = STATUS_COLORS[status] || '#22C55E';

            return (
              <div
                className="px-2 py-1 truncate text-[11px] font-semibold text-white rounded-md shadow-sm h-full w-full flex flex-col justify-center"
                style={{ backgroundColor: bgColor }}
              >
                <span>{eventInfo.event.title}</span>
              </div>
            );
          }}
        />
      </div>

      {/* Shift registration modal */}
      {modalDate && (
        <ShiftModal
          date={modalDate}
          onClose={() => setModalDate(null)}
        />
      )}

      {/* Swap request modal */}
      {swapSourceShift && (
        <SwapRequestModal
          sourceShift={swapSourceShift}
          onClose={() => setSwapSourceShift(null)}
        />
      )}
    </div>
  );
}
