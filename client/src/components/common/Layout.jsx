import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logoutUser } from '../../app/slices/authSlice';

import {
  CalendarDays, Users, DollarSign,
  LayoutDashboard, LogOut, Coffee,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/my-schedule',   label: 'Lịch của tôi',    icon: CalendarDays, roles: ['employee','manager','admin'] },
  { to: '/team-schedule', label: 'Lịch nhân viên',  icon: Users,        roles: ['manager','admin'] },
  { to: '/payroll',       label: 'Bảng lương',       icon: DollarSign,   roles: ['employee','manager','admin'] },
  { to: '/dashboard',     label: 'Dashboard',        icon: LayoutDashboard, roles: ['admin'] },
];

export default function Layout() {
  const dispatch  = useDispatch();
  const navigate  = useNavigate();
  const { user }  = useSelector((s) => s.auth);

  const handleLogout = () => {
    dispatch(logoutUser()).finally(() => navigate('/login'));
  };


  const visibleNav = NAV_ITEMS.filter(
    (item) => !user || item.roles.includes(user.role)
  );

  return (
    <div className="flex h-screen bg-gray-50 font-[Inter,sans-serif]">
      {/* ── Sidebar ─────────────────────────────────────── */}
      <aside className="w-60 bg-[#1E3A5F] text-white flex flex-col shadow-xl">
        {/* Logo */}
        <div className="flex items-center gap-2 px-6 py-5 border-b border-white/10">
          <Coffee size={24} />
          <span className="font-bold text-lg tracking-wide">CaféShift</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {visibleNav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors
                 ${isActive
                   ? 'bg-white/20 text-white'
                   : 'text-white/70 hover:bg-white/10 hover:text-white'}`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

          {/* User info + logout */}
          <div className="px-4 py-4 border-t border-white/10">
            <p className="text-xs text-white/50 mb-1">Đang đăng nhập</p>
            <p className="text-sm font-semibold truncate">{user?.name}</p>
            <p className="text-xs text-white/60 mb-3">
              {user?.role === 'admin' ? 'Admin' : user?.role === 'manager' ? 'Quản lý' : 'Nhân viên'}
              {' · '}
              {
                user?.position === 'quan_ly' ? 'Quản lý' :
                user?.position === 'admin_system' ? 'Admin System' :
                user?.position === 'phuc_vu' ? 'Phục vụ' :
                user?.position === 'thu_ngan' ? 'Thu ngân' :
                user?.position === 'pha_che' ? 'Pha chế' : (user?.position || 'Chưa xếp vị trí')
              }
            </p>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-xs text-red-300 hover:text-red-100 transition-colors"
          >
            <LogOut size={14} />
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* ── Main content ─────────────────────────────────── */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
