import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';

/**
 * ProtectedRoute
 * Redirects to /login if not authenticated.
 * Optionally checks allowed roles — unauthorized users see a 403 message.
 *
 * Usage:
 *   <Route element={<ProtectedRoute />}>             ← any logged-in user
 *   <Route element={<ProtectedRoute roles={['admin']} />}> ← admin only
 */
const ProtectedRoute = ({ roles }) => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  if (roles && user && !roles.includes(user.role)) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-red-500 text-lg font-semibold">
          403 — Bạn không có quyền truy cập trang này.
        </p>
      </div>
    );
  }

  return <Outlet />;
};

export default ProtectedRoute;
