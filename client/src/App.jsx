import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Toaster } from 'react-hot-toast';

import { fetchMe, clearLocalAuth } from './app/slices/authSlice';

import ProtectedRoute from './routes/ProtectedRoute';

import LoginPage       from './pages/LoginPage';
import MySchedule      from './pages/MySchedule';
import TeamSchedule    from './pages/TeamSchedule';
import PayrollPage     from './pages/PayrollPage';
import AdminDashboard  from './pages/AdminDashboard';
import Layout          from './components/common/Layout';

export default function App() {
  const dispatch        = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.auth);

  // On mount: always try to restore session.
  // If access token is valid → success.
  // If expired → Axios interceptor auto-refreshes via httpOnly cookie.
  // If cookie also expired/missing → fetchMe rejected → redirect to login.
  useEffect(() => {
    dispatch(fetchMe());

    const handleAuthLogout = () => {
      dispatch(clearLocalAuth());
    };
    window.addEventListener('auth:logout', handleAuthLogout);
    return () => window.removeEventListener('auth:logout', handleAuthLogout);
  }, [dispatch]);


  return (
    <BrowserRouter>
      {/* Global toast container */}
      <Toaster
        position="top-right"
        toastOptions={{ duration: 3500, style: { fontFamily: 'Inter, sans-serif' } }}
      />

      <Routes>
        {/* Public */}
        <Route path="/login" element={
          isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />
        } />

        {/* Protected: all roles */}
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/"               element={<MySchedule />} />
            <Route path="/my-schedule"    element={<MySchedule />} />
            <Route path="/payroll"        element={<PayrollPage />} />
          </Route>
        </Route>

        {/* Protected: manager + admin */}
        <Route element={<ProtectedRoute roles={['manager', 'admin']} />}>
          <Route element={<Layout />}>
            <Route path="/team-schedule"  element={<TeamSchedule />} />
          </Route>
        </Route>

        {/* Protected: admin only */}
        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route element={<Layout />}>
            <Route path="/dashboard"      element={<AdminDashboard />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
