import { useEffect, useState, useCallback } from 'react';
import { useSelector } from 'react-redux';
import api from '../api/axiosConfig';
import { format } from 'date-fns';
import { DollarSign, Clock, Calendar, TrendingUp } from 'lucide-react';

const SHIFT_LABEL = {
  morning: 'Ca sáng', afternoon: 'Ca chiều', evening: 'Ca tối', off: 'Ngày nghỉ',
};

// ── Stat card ─────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={22} className="text-white" />
      </div>
      <div>
        <p className="text-xs text-gray-500 font-medium">{label}</p>
        <p className="text-xl font-bold text-gray-800 mt-0.5">{value}</p>
      </div>
    </div>
  );
}

// ── Employee payslip view ─────────────────────────────────
function MyPayslip({ month, year }) {
  const [payroll, setPayroll]   = useState(null);
  const [loading, setLoading]   = useState(false);

  useEffect(() => {
    setLoading(true);
    api.get('/payroll/month', { params: { month, year } })
      .then(({ data }) => setPayroll(data.payroll))
      .catch(() => setPayroll(null))
      .finally(() => setLoading(false));
  }, [month, year]);

  if (loading) return <p className="text-gray-400 py-12 text-center">Đang tải...</p>;
  if (!payroll) return (
    <div className="text-center py-16">
      <DollarSign size={40} className="text-gray-300 mx-auto mb-3" />
      <p className="text-gray-500">Chưa có dữ liệu lương cho tháng này.</p>
      <p className="text-xs text-gray-400 mt-1">Quản lý chưa tổng hợp lương tháng {month}/{year}</p>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Clock}     label="Tổng giờ làm"     value={`${payroll.totalHours}h`}                      color="bg-blue-500" />
        <StatCard icon={Calendar}  label="Số ca làm"        value={`${payroll.shifts?.length || 0} ca`}           color="bg-indigo-500" />
        <StatCard icon={DollarSign} label="Tổng lương"      value={payroll.totalPay.toLocaleString('vi-VN') + ' ₫'} color="bg-green-500" />
        <StatCard icon={TrendingUp} label="Trạng thái"      value={
          payroll.status === 'paid' ? '💰 Đã thanh toán' :
          payroll.status === 'confirmed' ? '✅ Đã xác nhận' : '📋 Bản nháp'
        } color="bg-orange-500" />
      </div>

      {/* Shift breakdown table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800">Chi tiết các ca làm</h3>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              {['Ngày', 'Ca làm', 'Số giờ', 'Đơn giá/h', 'Thành tiền'].map((h) => (
                <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {payroll.shifts?.map((s, i) => (
              <tr key={s.shiftId || i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                <td className="px-5 py-3 text-gray-700">{format(new Date(s.date), 'dd/MM/yyyy')}</td>
                <td className="px-5 py-3 text-gray-700">{SHIFT_LABEL[s.shiftType] || s.shiftType}</td>
                <td className="px-5 py-3 text-gray-700">{s.hours}h</td>
                <td className="px-5 py-3 text-gray-700">
                  {s.hours > 0 ? (s.pay / s.hours).toLocaleString('vi-VN') + ' ₫' : '—'}
                </td>
                <td className="px-5 py-3 font-semibold text-green-700">
                  {s.pay.toLocaleString('vi-VN')} ₫
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-green-50 border-t-2 border-green-200">
              <td colSpan={4} className="px-5 py-3 font-bold text-gray-800 text-right">TỔNG CỘNG</td>
              <td className="px-5 py-3 font-bold text-green-700 text-lg">
                {payroll.totalPay.toLocaleString('vi-VN')} ₫
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

// ── Manager/Admin: all employees payroll view ─────────────
function TeamPayroll({ month, year }) {
  const [payrolls, setPayrolls] = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [generating, setGen]    = useState(false);

  const fetchData = useCallback(() => {
    setLoading(true);
    api.get('/payroll/month', { params: { month, year } })
      .then(({ data }) => setPayrolls(data.payrolls || []))
      .catch(() => setPayrolls([]))
      .finally(() => setLoading(false));
  }, [month, year]);

  useEffect(fetchData, [fetchData]);

  const handleGenerate = async () => {
    setGen(true);
    try {
      await api.post('/payroll/generate', { month, year });
      fetchData();
    } finally {
      setGen(false);
    }
  };

  const grandTotal = payrolls.reduce((s, p) => s + p.totalPay, 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="bg-white border border-gray-200 rounded-2xl px-5 py-3 shadow-sm">
          <p className="text-xs text-gray-500">Tổng quỹ lương tháng {month}/{year}</p>
          <p className="text-2xl font-bold text-green-600">{grandTotal.toLocaleString('vi-VN')} ₫</p>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="px-5 py-2.5 bg-[#1E3A5F] hover:bg-[#2E86AB] text-white text-sm font-semibold
                     rounded-xl transition-colors disabled:opacity-50"
        >
          {generating ? 'Đang tổng hợp...' : '⚡ Tổng hợp lương tháng'}
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              {['Nhân viên', 'Vị trí', 'Tổng giờ', 'Số ca', 'Tổng lương', 'Trạng thái'].map((h) => (
                <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="text-center py-12 text-gray-400">Đang tải...</td></tr>
            ) : payrolls.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-12 text-gray-400">
                Chưa có dữ liệu. Nhấn "Tổng hợp lương tháng" để tạo.
              </td></tr>
            ) : (
              payrolls.map((p, i) => (
                <tr key={p._id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50/40'}>
                  <td className="px-5 py-3 font-medium text-gray-800">{p.employeeId?.name}</td>
                  <td className="px-5 py-3 text-gray-600">
                    {
                      p.employeeId?.position === 'quan_ly' ? 'Quản lý' :
                      p.employeeId?.position === 'admin_system' ? 'Admin System' :
                      p.employeeId?.position === 'phuc_vu' ? 'Phục vụ' :
                      p.employeeId?.position === 'thu_ngan' ? 'Thu ngân' :
                      p.employeeId?.position === 'pha_che' ? 'Pha chế' : (p.employeeId?.position || '—')
                    }
                  </td>
                  <td className="px-5 py-3 text-gray-700">{p.totalHours}h</td>
                  <td className="px-5 py-3 text-gray-700">{p.shifts?.length} ca</td>
                  <td className="px-5 py-3 font-bold text-green-700">
                    {p.totalPay.toLocaleString('vi-VN')} ₫
                  </td>
                  <td className="px-5 py-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium
                      ${p.status === 'paid'      ? 'bg-green-100 text-green-700' :
                        p.status === 'confirmed' ? 'bg-blue-100 text-blue-700' :
                                                   'bg-gray-100 text-gray-600'}`}>
                      {p.status === 'paid' ? '💰 Đã TT' : p.status === 'confirmed' ? '✅ Xác nhận' : '📋 Nháp'}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Page root ─────────────────────────────────────────────
export default function PayrollPage() {
  const { user } = useSelector((s) => s.auth);
  const today    = new Date();
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year,  setYear]  = useState(today.getFullYear());

  const isManager = user?.role === 'manager' || user?.role === 'admin';

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Bảng lương</h1>
          <p className="text-sm text-gray-500 mt-1">
            {isManager ? 'Tổng hợp lương nhân viên theo tháng' : 'Phiếu lương của bạn'}
          </p>
        </div>
        {/* Month/year picker */}
        <div className="flex gap-2">
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i+1} value={i+1}>Tháng {i+1}</option>
            ))}
          </select>
          <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))}
            className="w-24 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none" />
        </div>
      </div>

      {isManager
        ? <TeamPayroll  month={month} year={year} />
        : <MyPayslip    month={month} year={year} />
      }
    </div>
  );
}
