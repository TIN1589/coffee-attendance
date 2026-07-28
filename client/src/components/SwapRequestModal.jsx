import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { X, ArrowRightLeft } from 'lucide-react';
import api from '../api/axiosConfig';
import { createSwapRequest } from '../app/slices/swapSlice';
import { format } from 'date-fns';

const SHIFT_LABEL  = {
  morning:   'Ca sáng',
  afternoon: 'Ca chiều',
  evening:   'Ca tối',
  off:       'Ngày nghỉ',
};

export default function SwapRequestModal({ sourceShift, onClose }) {
  const dispatch = useDispatch();
  const { isLoading } = useSelector((s) => s.swaps);
  const { user } = useSelector((s) => s.auth);

  const [users, setUsers] = useState([]);
  const [targetEmployeeId, setTargetEmployeeId] = useState('');
  
  const [targetShifts, setTargetShifts] = useState([]);
  const [targetShiftId, setTargetShiftId] = useState('');

  // Fetch users on mount
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const { data } = await api.get('/users');
        // Filter out current user
        setUsers(data.users.filter(u => u._id !== user._id && u._id !== user.id));
      } catch (err) {
        console.error('Failed to fetch users', err);
      }
    };
    fetchUsers();
  }, [user]);

  // Fetch target employee shifts when selected
  useEffect(() => {
    if (!targetEmployeeId) {
      setTargetShifts([]);
      setTargetShiftId('');
      return;
    }
    const fetchTargetShifts = async () => {
      try {
        const date = new Date(sourceShift.date);
        const month = date.getMonth() + 1;
        const year = date.getFullYear();
        // Allow user to pick from current month shifts
        const { data } = await api.get('/shifts/all', { params: { month, year, status: 'approved' } });
        const shifts = data.shifts.filter(s => (s.employeeId?._id || s.employeeId) === targetEmployeeId);
        setTargetShifts(shifts);
      } catch (err) {
        console.error('Failed to fetch target shifts', err);
      }
    };
    fetchTargetShifts();
  }, [targetEmployeeId, sourceShift.date]);

  const handleSubmit = async () => {
    if (!targetEmployeeId) return;
    
    const payload = {
      requesterShiftId: sourceShift._id || sourceShift.id,
      targetEmployeeId,
      ...(targetShiftId ? { targetShiftId } : {})
    };
    
    const result = await dispatch(createSwapRequest(payload));
    if (createSwapRequest.fulfilled.match(result)) {
      onClose();
    }
  };

  const displayDate = format(new Date(sourceShift.date || sourceShift.start), 'dd/MM/yyyy');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="text-[#1E3A5F]" />
            <div>
              <h2 className="font-bold text-gray-800">Yêu cầu đổi ca</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Ca của bạn: {SHIFT_LABEL[sourceShift.shiftType] || sourceShift.extendedProps?.shiftType} - {displayDate}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full">
            <X size={18} className="text-gray-500" />
          </button>
        </div>

        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Chọn nhân viên muốn đổi/nhường ca
            </label>
            <select
              value={targetEmployeeId}
              onChange={(e) => setTargetEmployeeId(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#1E3A5F] focus:outline-none"
            >
              <option value="">-- Chọn nhân viên --</option>
              {users.map(u => (
                <option key={u._id} value={u._id}>{u.name} - {u.position}</option>
              ))}
            </select>
          </div>

          {targetEmployeeId && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Chọn ca của họ (để hoán đổi)
              </label>
              <select
                value={targetShiftId}
                onChange={(e) => setTargetShiftId(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#1E3A5F] focus:outline-none"
              >
                <option value="">-- Không đổi ca, chỉ nhường ca --</option>
                {targetShifts.map(s => (
                  <option key={s._id} value={s._id}>
                    {SHIFT_LABEL[s.shiftType]} - {format(new Date(s.date), 'dd/MM/yyyy')}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 border border-gray-300 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Huỷ
          </button>
          <button
            onClick={handleSubmit}
            disabled={!targetEmployeeId || isLoading}
            className="flex-1 py-2.5 bg-[#1E3A5F] hover:bg-[#2E86AB] text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Đang gửi...' : 'Xác nhận gửi'}
          </button>
        </div>
      </div>
    </div>
  );
}
