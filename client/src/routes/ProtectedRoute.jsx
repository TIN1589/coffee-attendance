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
  const { isAuthenticated, user, isFetchingMe } = useSelector((state) => state.auth);

  // Đang fetch user sau khi refresh trang → chờ trước khi quyết định redirect
  if (isFetchingMe) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-[#1E3A5F] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">Đang xác thực...</p>
        </div>
      </div>
    );
  }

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
