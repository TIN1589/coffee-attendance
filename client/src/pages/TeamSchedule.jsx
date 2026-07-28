import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { format } from 'date-fns';
import { CheckCircle, XCircle, Clock, ArrowRightLeft, Check, X } from 'lucide-react';
import { fetchAllShifts, approveShift, rejectShift } from '../app/slices/shiftSlice';
import { fetchAllSwaps, approveSwap } from '../app/slices/swapSlice';

const STATUS_BADGE = {
  pending:  'bg-orange-100 text-orange-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
};
const STATUS_LABEL = { pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Từ chối' };
const SHIFT_LABEL  = {
  morning:   'Ca sáng (6:00 – 12:00)',
  afternoon: 'Ca chiều (12:00 – 17:00)',
  evening:   'Ca tối (17:00 – 22:00)',
  off:       'Ngày nghỉ',
};
const SHIFT_ORDER = { morning: 1, afternoon: 2, evening: 3, off: 4 };

const POSITION_LABEL = {
  phuc_vu: 'Phục vụ',
  thu_ngan: 'Thu ngân',
  pha_che: 'Pha chế',
  quan_ly: 'Quản lý',
  admin_system: 'Admin System',
};

// ── Reject reason modal ───────────────────────────────────
function RejectModal({ onConfirm, onClose }) {
  const [note, setNote] = useState('');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm mx-4 p-6">
        <h3 className="font-bold text-gray-800 mb-2">Lý do từ chối</h3>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          placeholder="Nhập lý do (tuỳ chọn)..."
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm
                     focus:outline-none focus:ring-2 focus:ring-red-300 resize-none mb-4"
        />
        <div className="flex gap-2">
          <button onClick={onClose}
            className="flex-1 py-2 border rounded-xl text-sm text-gray-600 hover:bg-gray-50">
            Huỷ
          </button>
          <button onClick={() => onConfirm(note)}
            className="flex-1 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl text-sm font-semibold">
            Xác nhận từ chối
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────
export default function TeamSchedule() {
  const dispatch = useDispatch();
  const { allShifts, isLoading: shiftLoading } = useSelector((s) => s.shifts);
  const { allRequests, isLoading: swapLoading } = useSelector((s) => s.swaps);

  const today = new Date();
  const [activeTab, setActiveTab] = useState('shifts'); // 'shifts' | 'swaps'
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year,  setYear]  = useState(today.getFullYear());
  const [filterStatus, setFilterStatus] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null); // shiftId being rejected

  useEffect(() => {
    dispatch(fetchAllShifts({ month, year, status: filterStatus || undefined }));
    dispatch(fetchAllSwaps());
  }, [dispatch, month, year, filterStatus]);

  const handleApprove = (id) => dispatch(approveShift(id));

  const handleRejectConfirm = (note) => {
    dispatch(rejectShift({ id: rejectTarget, note }));
    setRejectTarget(null);
  };

  const pendingCount = allShifts.filter((s) => s.status === 'pending').length;
  const pendingSwapCount = allRequests.filter((r) => r.status === 'pending_approval').length;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Lịch nhân viên</h1>
          {(pendingCount > 0 || pendingSwapCount > 0) && (
            <p className="text-sm text-orange-600 mt-1">
              ⚠️ {pendingCount} ca chờ duyệt, {pendingSwapCount} yêu cầu đổi ca
            </p>
          )}
        </div>

        {/* Filters */}
        <div className="flex gap-2">
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i+1} value={i+1}>Tháng {i+1}</option>
            ))}
          </select>
          <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))}
            className="w-24 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
            <option value="">Tất cả trạng thái</option>
            <option value="pending">Chờ duyệt</option>
            <option value="approved">Đã duyệt</option>
            <option value="rejected">Từ chối</option>
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b border-gray-200 mb-6">
        <button 
          onClick={() => setActiveTab('shifts')}
          className={`py-3 px-2 font-medium text-sm transition-colors border-b-2 ${activeTab === 'shifts' ? 'border-[#1E3A5F] text-[#1E3A5F]' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          Danh sách ca làm
        </button>
        <button 
          onClick={() => setActiveTab('swaps')}
          className={`py-3 px-2 font-medium text-sm transition-colors border-b-2 flex items-center gap-1 ${activeTab === 'swaps' ? 'border-[#1E3A5F] text-[#1E3A5F]' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          <ArrowRightLeft size={16} /> Yêu cầu đổi ca
          {pendingSwapCount > 0 && (
            <span className="ml-1 bg-orange-100 text-orange-700 text-xs py-0.5 px-2 rounded-full">{pendingSwapCount}</span>
          )}
        </button>
      </div>

      {/* Content */}
      {activeTab === 'shifts' ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              {['Nhân viên', 'Vị trí', 'Ngày', 'Ca làm', 'Giờ', 'Lương ca', 'Trạng thái', 'Hành động'].map((h) => (
                <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wide">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shiftLoading ? (
              <tr><td colSpan={8} className="text-center py-12 text-gray-400">Đang tải...</td></tr>
            ) : allShifts.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-12 text-gray-400">Không có dữ liệu</td></tr>
            ) : (
              [...allShifts]
                .sort((a, b) => {
                  const dateDiff = new Date(a.date) - new Date(b.date);
                  if (dateDiff !== 0) return dateDiff;
                  return (SHIFT_ORDER[a.shiftType] || 99) - (SHIFT_ORDER[b.shiftType] || 99);
                })
                .map((shift, i) => (
                <tr key={shift._id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                  <td className="px-4 py-3 font-medium text-gray-800">
                    {shift.employeeId?.name || '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {POSITION_LABEL[shift.employeeId?.position] || shift.employeeId?.position || '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {format(new Date(shift.date), 'dd/MM/yyyy')}
                  </td>
                  <td className="px-4 py-3">{SHIFT_LABEL[shift.shiftType]}</td>
                  <td className="px-4 py-3 text-gray-600">{shift.hours}h</td>
                  <td className="px-4 py-3 text-gray-800 font-medium">
                    {shift.totalPay.toLocaleString('vi-VN')}₫
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_BADGE[shift.status]}`}>
                      {shift.status === 'pending'  && <Clock size={11} />}
                      {shift.status === 'approved' && <CheckCircle size={11} />}
                      {shift.status === 'rejected' && <XCircle size={11} />}
                      {STATUS_LABEL[shift.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {shift.status === 'pending' && (
                      <div className="flex gap-1.5">
                        <button onClick={() => handleApprove(shift._id)}
                          className="px-3 py-1 bg-green-500 hover:bg-green-600 text-white rounded-lg text-xs font-medium transition-colors">
                          Duyệt
                        </button>
                        <button onClick={() => setRejectTarget(shift._id)}
                          className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white rounded-lg text-xs font-medium transition-colors">
                          Từ chối
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4">
          {swapLoading ? (
            <p className="text-center py-12 text-gray-400">Đang tải...</p>
          ) : allRequests.length === 0 ? (
            <p className="text-center py-12 text-gray-400">Không có dữ liệu đổi ca</p>
          ) : (
            <div className="space-y-3">
              {allRequests.map(req => (
                <div key={req._id} className="border border-gray-100 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${req.status === 'pending_approval' ? 'bg-orange-100 text-orange-700' : req.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                        {req.status === 'pending_approval' ? 'Chờ duyệt' : req.status === 'approved' ? 'Đã duyệt' : req.status === 'pending_target' ? 'Chờ nv' : 'Từ chối'}
                      </span>
                      <span className="text-sm font-semibold text-gray-800">{req.requesterId?.name}</span>
                      <ArrowRightLeft size={14} className="text-gray-400 mx-1" />
                      <span className="text-sm font-semibold text-gray-800">{req.targetEmployeeId?.name}</span>
                    </div>
                    <div className="text-xs text-gray-600 space-y-1">
                      <p>Ca của <strong>{req.requesterId?.name}</strong>: {SHIFT_LABEL[req.requesterShiftId?.shiftType] || req.requesterShiftId?.shiftType} - {req.requesterShiftId?.date && format(new Date(req.requesterShiftId?.date), 'dd/MM/yyyy')}</p>
                      {req.targetShiftId ? (
                        <p>Ca của <strong>{req.targetEmployeeId?.name}</strong>: {SHIFT_LABEL[req.targetShiftId?.shiftType] || req.targetShiftId?.shiftType} - {req.targetShiftId?.date && format(new Date(req.targetShiftId?.date), 'dd/MM/yyyy')}</p>
                      ) : (
                        <p><strong>{req.requesterId?.name}</strong> xin nhường ca cho <strong>{req.targetEmployeeId?.name}</strong> (không lấy ca lại)</p>
                      )}
                    </div>
                  </div>
                  {req.status === 'pending_approval' && (
                    <div className="flex gap-2 shrink-0">
                      <button 
                        onClick={() => dispatch(approveSwap({ id: req._id, action: 'approve' }))}
                        className="flex items-center gap-1 px-3 py-1.5 bg-green-50 text-green-700 hover:bg-green-100 rounded-lg text-sm font-medium transition-colors"
                      >
                        <Check size={16} /> Duyệt
                      </button>
                      <button 
                        onClick={() => dispatch(approveSwap({ id: req._id, action: 'reject' }))}
                        className="flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg text-sm font-medium transition-colors"
                      >
                        <X size={16} /> Từ chối
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {rejectTarget && (
        <RejectModal
          onConfirm={handleRejectConfirm}
          onClose={() => setRejectTarget(null)}
        />
      )}
    </div>
  );
}
