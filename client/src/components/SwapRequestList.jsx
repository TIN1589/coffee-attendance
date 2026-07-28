import { useDispatch, useSelector } from 'react-redux';
import { respondToSwap } from '../app/slices/swapSlice';
import { format } from 'date-fns';
import { Check, X } from 'lucide-react';

const SHIFT_LABEL  = {
  morning:   'Sáng',
  afternoon: 'Chiều',
  evening:   'Tối',
  off:       'Nghỉ',
};

export default function SwapRequestList() {
  const dispatch = useDispatch();
  const { incomingRequests, isLoading } = useSelector(s => s.swaps);

  const pendingIncoming = incomingRequests.filter(req => req.status === 'pending_target');

  if (pendingIncoming.length === 0) {
    return null;
  }

  const handleRespond = (id, action) => {
    dispatch(respondToSwap({ id, action }));
  };

  return (
    <div className="mb-6 bg-orange-50 border border-orange-200 rounded-2xl p-4 shadow-sm">
      <h3 className="font-bold text-orange-800 mb-3 text-sm uppercase tracking-wide">
        Yêu cầu đổi ca chờ bạn phản hồi ({pendingIncoming.length})
      </h3>
      <div className="space-y-2">
        {pendingIncoming.map(req => (
          <div key={req._id} className="bg-white rounded-xl p-3 border border-orange-100 flex items-center justify-between shadow-sm">
            <div>
              <p className="text-sm text-gray-800 font-medium">
                {req.requesterId?.name} muốn {req.targetShiftId ? 'đổi ca với bạn' : 'nhường ca cho bạn'}
              </p>
              <div className="text-xs text-gray-500 mt-1 flex gap-2">
                <span>Ca của họ: {SHIFT_LABEL[req.requesterShiftId?.shiftType]} ({req.requesterShiftId?.date && format(new Date(req.requesterShiftId?.date), 'dd/MM/yyyy')})</span>
                {req.targetShiftId && (
                  <span>⇌ Đổi lấy ca: {SHIFT_LABEL[req.targetShiftId?.shiftType]} ({req.targetShiftId?.date && format(new Date(req.targetShiftId?.date), 'dd/MM/yyyy')})</span>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <button 
                disabled={isLoading}
                onClick={() => handleRespond(req._id, 'accept')}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-green-100 text-green-600 hover:bg-green-200 transition-colors disabled:opacity-50"
                title="Chấp nhận"
              >
                <Check size={16} />
              </button>
              <button 
                disabled={isLoading}
                onClick={() => handleRespond(req._id, 'decline')}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-red-100 text-red-600 hover:bg-red-200 transition-colors disabled:opacity-50"
                title="Từ chối"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
