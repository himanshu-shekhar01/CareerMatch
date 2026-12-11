import { Navigate, Outlet } from 'react-router-dom';
import { useAuth, getDashboardPathByRole } from '../context/AuthContext';

/**
 * Guards routes so only users with an allowed role can enter.
 * Redirects unauthorized roles to their own role dashboard.
 */
function RoleRoute({ allowedRoles = [] }) {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  return <Outlet />;
}

export default RoleRoute;
