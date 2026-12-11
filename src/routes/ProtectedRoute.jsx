import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { ROLE_HOME_ROUTES, ROLES } from '@/constants/roles';
import { Spinner } from '@/components/common/Feedback';
export const ProtectedRoute = ({
  allowedRoles,
  requiredPermission,
  children
}) => {
  const {
    user,
    isAuthenticated,
    isInitializing,
    hasPermission
  } = useAuth();
  const location = useLocation();
  if (isInitializing) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Spinner size="lg" />
      </div>;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{
      from: location
    }} replace />;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const home = ROLE_HOME_ROUTES[user.role] || '/';
    return <Navigate to="/access-denied" state={{
      redirectHome: home
    }} replace />;
  }
  if (requiredPermission && !hasPermission(requiredPermission)) {
    return <Navigate to="/access-denied" replace />;
  }
  return children || <Outlet />;
};
export const SuperAdminRoute = ({
  children
}) => {
  return <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]}>
      {children}
    </ProtectedRoute>;
};
export const AdminRoute = ({
  children
}) => {
  return <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
      {children}
    </ProtectedRoute>;
};
export const VendorRoute = ({
  children
}) => {
  return <ProtectedRoute allowedRoles={[ROLES.VENDOR]}>
      {children}
    </ProtectedRoute>;
};
export const CustomerRoute = ({
  children
}) => {
  return <ProtectedRoute allowedRoles={[ROLES.CUSTOMER]}>
      {children}
    </ProtectedRoute>;
};
export const PermissionRoute = ({
  permission,
  children
}) => {
  return <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.SUPER_ADMIN]} requiredPermission={permission}>
      {children}
    </ProtectedRoute>;
};
