import { useEffect, useState } from 'react';
import api from '../api/axiosConfig';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Users, Clock, DollarSign, TrendingUp, CheckCircle, AlertCircle } from 'lucide-react';

// ── Color palette for charts ──────────────────────────────
const PIE_COLORS = ['#2E86AB', '#1E3A5F', '#22C55E', '#F97316', '#8B5CF6'];

const POSITION_MAP = {
  phuc_vu: 'Phục vụ',
  thu_ngan: 'Thu ngân',
  pha_che: 'Pha chế',
  quan_ly: 'Quản lý',
  admin_system: 'Admin System',
};

// ── KPI card ──────────────────────────────────────────────
function KpiCard({ icon: Icon, label, value, sub, color, trend }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={20} className="text-white" />
        </div>
        {trend !== undefined && (
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full
            ${trend >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {trend >= 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
      <p className="text-sm font-medium text-gray-600 mt-0.5">{label}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

// ── Section wrapper ───────────────────────────────────────
function Section({ title, children }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
      <h2 className="font-semibold text-gray-700 mb-4 text-sm uppercase tracking-wide">{title}</h2>
      {children}
    </div>
  );
}

// ── Custom tooltip for bar chart ──────────────────────────
const BarTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-lg px-4 py-3 text-sm">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      <p className="text-blue-600">Giờ làm: <strong>{payload[0]?.value}h</strong></p>
      {payload[1] && <p className="text-green-600">Ca duyệt: <strong>{payload[1]?.value}</strong></p>}
    </div>
  );
};

// ── Main Dashboard ────────────────────────────────────────
export default function AdminDashboard() {
  const today = new Date();
  const [stats,      setStats]    = useState(null);
  const [shifts,     setShifts]   = useState([]);
  const [payrolls,   setPayrolls] = useState([]);
  const [loading,    setLoading]  = useState(true);

  const month = today.getMonth() + 1;
  const year  = today.getFullYear();

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [statsRes, shiftsRes, payrollRes] = await Promise.all([
          api.get('/users/dashboard'),
          api.get('/shifts/all', { params: { month, year } }),
          api.get('/payroll/month', { params: { month, year } }),
        ]);
        setStats(statsRes.data.stats);
        setShifts(shiftsRes.data.shifts  || []);
        setPayrolls(payrollRes.data.payrolls || []);
      } catch (err) {
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [month, year]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-400 animate-pulse">Đang tải dashboard...</p>
      </div>
    );
  }

  // ── Derived data ────────────────────────────────────────
  const approvedShifts = shifts.filter((s) => s.status === 'approved');
  const pendingShifts  = shifts.filter((s) => s.status === 'pending');
  const totalHours     = approvedShifts.reduce((s, sh) => s + sh.hours, 0);
  const totalPayroll   = payrolls.reduce((s, p) => s + p.totalPay, 0);

  // Group hours by day for bar chart (last 14 days)
  const hoursPerDay = approvedShifts.reduce((acc, s) => {
    const day = new Date(s.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
    acc[day] = (acc[day] || 0) + s.hours;
    return acc;
  }, {});
  const barData = Object.entries(hoursPerDay)
    .slice(-14)
    .map(([date, hours]) => ({ date, hours }));

  // Position salary distribution for pie chart
  const bySalaryPosition = payrolls.reduce((acc, p) => {
    const pos = p.employeeId?.position || 'other';
    acc[pos] = (acc[pos] || 0) + p.totalPay;
    return acc;
  }, {});
  const pieData = Object.entries(bySalaryPosition).map(([name, value]) => ({
    name: POSITION_MAP[name] || name.replace('_', ' '),
    value,
  }));

  // Role distribution for second pie
  const roleData = (stats?.byRole || []).map((r) => ({
    name: r._id, value: r.count,
  }));

  // Recent activity feed (last 8 shifts sorted by createdAt desc)
  const recentActivity = [...shifts]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 8);

  return (
    <div className="p-6 space-y-6 overflow-auto">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">
          Tổng quan hoạt động tháng {month}/{year}
        </p>
      </div>

      {/* ── Row 1: KPI cards ─────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          icon={Users}       color="bg-[#1E3A5F]"
          label="Nhân viên đang hoạt động"
          value={stats?.total || 0}
          sub={`${roleData.find(r => r.name === 'employee')?.value || 0} nhân viên · ${roleData.find(r => r.name === 'manager')?.value || 0} quản lý`}
        />
        <KpiCard
          icon={CheckCircle} color="bg-green-500"
          label="Ca đã duyệt tháng này"
          value={approvedShifts.length}
          sub={`${totalHours}h tổng giờ làm`}
        />
        <KpiCard
          icon={AlertCircle} color="bg-orange-500"
          label="Ca chờ duyệt"
          value={pendingShifts.length}
          sub="Cần xử lý"
          trend={pendingShifts.length > 0 ? undefined : 0}
        />
        <KpiCard
          icon={DollarSign}  color="bg-emerald-600"
          label="Quỹ lương tháng"
          value={totalPayroll > 0 ? (totalPayroll / 1000000).toFixed(1) + ' triệu ₫' : '—'}
          sub="Các ca đã duyệt"
        />
      </div>

      {/* ── Row 2: Bar chart + Pie chart ─────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Bar chart: daily working hours */}
        <Section title="📊 Giờ làm theo ngày (14 ngày gần nhất)">
          <div className="lg:col-span-2" style={{ height: 220 }}>
            {barData.length === 0 ? (
              <p className="text-gray-400 text-sm text-center pt-16">Chưa có dữ liệu</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip content={<BarTooltip />} />
                  <Bar dataKey="hours" fill="#2E86AB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Section>

        {/* Pie chart: salary by position */}
        <Section title="🥧 Phân bổ lương theo vị trí">
          <div style={{ height: 220 }}>
            {pieData.length === 0 ? (
              <p className="text-gray-400 text-sm text-center pt-16">Chưa tổng hợp lương</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="45%"
                    outerRadius={75}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v) => v.toLocaleString('vi-VN') + ' ₫'}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Section>
      </div>

      {/* ── Row 3: Today's schedule + Activity feed ──────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Today's schedule */}
        <Section title={`📅 Lịch hôm nay — ${today.toLocaleDateString('vi-VN')}`}>
          {(() => {
            const todayStr = today.toISOString().split('T')[0];
            const todayShifts = shifts.filter(
              (s) => new Date(s.date).toISOString().split('T')[0] === todayStr
            );
            if (todayShifts.length === 0) return (
              <p className="text-gray-400 text-sm py-4 text-center">Không có ca nào hôm nay</p>
            );
            return (
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {todayShifts.map((s) => (
                  <div key={s._id} className="flex items-center justify-between
                       bg-gray-50 rounded-xl px-4 py-2.5">
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        {s.employeeId?.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {s.shiftType === 'morning'   ? '6:00–12:00' :
                         s.shiftType === 'afternoon' ? '12:00–17:00' : '17:00–22:00'}
                        &nbsp;·&nbsp;
                        {POSITION_MAP[s.employeeId?.position] || s.employeeId?.position?.replace('_', ' ')}
                      </p>
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium
                      ${s.status === 'approved' ? 'bg-green-100 text-green-700' :
                        s.status === 'pending'  ? 'bg-orange-100 text-orange-700' :
                                                   'bg-red-100 text-red-700'}`}>
                      {s.status === 'approved' ? '✅ Duyệt' :
                       s.status === 'pending'  ? '⏳ Chờ' : '❌ Từ chối'}
                    </span>
                  </div>
                ))}
              </div>
            );
          })()}
        </Section>

        {/* Activity feed */}
        <Section title="🔔 Hoạt động gần nhất">
          <div className="space-y-2 max-h-52 overflow-y-auto">
            {recentActivity.length === 0 ? (
              <p className="text-gray-400 text-sm py-4 text-center">Chưa có hoạt động</p>
            ) : recentActivity.map((s) => {
              const timeAgo = new Date(s.createdAt).toLocaleDateString('vi-VN', {
                day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
              });
              return (
                <div key={s._id} className="flex items-start gap-3 py-2 border-b border-gray-100 last:border-0">
                  <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0
                    ${s.status === 'approved' ? 'bg-green-500' :
                      s.status === 'pending'  ? 'bg-orange-400' : 'bg-red-500'}`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700">
                      <span className="font-medium">{s.employeeId?.name}</span>
                      {' đăng ký '}
                      <span className="font-medium">
                        {s.shiftType === 'morning' ? 'ca sáng' :
                         s.shiftType === 'afternoon' ? 'ca chiều' :
                         s.shiftType === 'evening' ? 'ca tối' : 'ngày nghỉ'}
                      </span>
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">{timeAgo}</p>
                  </div>
                  <span className={`text-xs shrink-0 px-2 py-0.5 rounded-full
                    ${s.status === 'approved' ? 'bg-green-100 text-green-600' :
                      s.status === 'pending'  ? 'bg-orange-100 text-orange-600' :
                                                 'bg-red-100 text-red-600'}`}>
                    {s.status === 'approved' ? 'Duyệt' :
                     s.status === 'pending'  ? 'Chờ' : 'Từ chối'}
                  </span>
                </div>
              );
            })}
          </div>
        </Section>
      </div>

      {/* ── Row 4: Staff overview table ──────────────────── */}
      <Section title="👥 Tổng hợp nhân viên tháng này">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              {['Nhân viên', 'Vị trí', 'Ca đã duyệt', 'Tổng giờ', 'Lương (₫)', 'Trạng thái'].map((h) => (
                <th key={h} className="text-left pb-2 text-xs font-semibold text-gray-500 uppercase">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {payrolls.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-8 text-gray-400 text-sm">
                Tổng hợp lương tháng để xem dữ liệu
              </td></tr>
            ) : payrolls.map((p, i) => {
              const empApproved = approvedShifts.filter(
                (s) => s.employeeId?._id === p.employeeId?._id
              ).length;
              return (
                <tr key={p._id} className={`border-b border-gray-50 ${i % 2 === 0 ? '' : 'bg-gray-50/30'}`}>
                  <td className="py-2.5 font-medium text-gray-800">{p.employeeId?.name}</td>
                  <td className="py-2.5 text-gray-600">
                    {POSITION_MAP[p.employeeId?.position] || p.employeeId?.position?.replace('_', ' ')}
                  </td>
                  <td className="py-2.5 text-gray-700">{empApproved} ca</td>
                  <td className="py-2.5 text-gray-700">{p.totalHours}h</td>
                  <td className="py-2.5 font-semibold text-green-700">{p.totalPay.toLocaleString('vi-VN')}</td>
                  <td className="py-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium
                      ${p.status === 'paid'      ? 'bg-green-100 text-green-700' :
                        p.status === 'confirmed' ? 'bg-blue-100 text-blue-700'  :
                                                   'bg-gray-100 text-gray-600'}`}>
                      {p.status === 'paid' ? '💰 Đã TT' : p.status === 'confirmed' ? '✅ XN' : '📋 Nháp'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Section>
    </div>
  );
}
