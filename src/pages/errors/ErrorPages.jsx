import { Link, useNavigate } from 'react-router-dom';
import { FileQuestion, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/context/AuthContext';
import { ROLE_HOME_ROUTES } from '@/constants/roles';
export const AccessDeniedPage = () => {
  const {
    role,
    isAuthenticated
  } = useAuth();
  const navigate = useNavigate();
  const home = isAuthenticated ? ROLE_HOME_ROUTES[role] || '/' : '/login';
  return <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <h1 className="mt-5 text-2xl font-bold text-slate-900">Access Denied (403)</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        You do not have permission to view this dashboard or route with your current role.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Button onClick={() => navigate(home)}>
          {isAuthenticated ? 'Go to My Dashboard' : 'Sign In'}
        </Button>
        <Link to="/">
          <Button variant="outline">Back to Storefront</Button>
        </Link>
      </div>
    </div>;
};
export const NotFoundPage = () => {
  return <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
        <FileQuestion className="h-8 w-8" />
      </div>
      <h1 className="mt-5 text-2xl font-bold text-slate-900">Page Not Found (404)</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        The marketplace page you are looking for does not exist or has been moved.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link to="/">
          <Button>Return Home</Button>
        </Link>
        <Link to="/products">
          <Button variant="outline">Browse Products</Button>
        </Link>
      </div>
    </div>;
};
