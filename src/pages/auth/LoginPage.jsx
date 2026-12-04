import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, KeyRound, Shield, Store, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/common/Button';
import { Card, CardContent } from '@/components/common/Card';
import { Checkbox } from '@/components/common/Inputs';
import { FormError } from '@/components/forms/FormFields';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { loginSchema } from '@/schemas/validationSchemas';
import { ROLE_HOME_ROUTES } from '@/constants/roles';
import { DEMO_PASSWORD } from '@/mocks/seedData';

const DEMO_ACCOUNTS = [
  { role: 'Super Admin', email: 'superadmin@marketplace.com', icon: Shield, badge: 'Full Platform' },
  { role: 'Admin', email: 'admin@marketplace.com', icon: KeyRound, badge: 'Operations' },
  { role: 'Vendor', email: 'vendor@marketplace.com', icon: Store, badge: 'Dhaka Tech Hub' },
  { role: 'Customer', email: 'customer@marketplace.com', icon: User, badge: 'Nadia Rahman' },
];

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: true },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const user = await login(values);
      toast.success(`Welcome back, ${user.name}!`);
      const from = location.state?.from?.pathname;
      const roleHome = ROLE_HOME_ROUTES[user.role] || '/';
      if (from && !from.startsWith('/login')) {
        navigate(roleHome, { replace: true });
      } else {
        navigate(roleHome, { replace: true });
      }
    } catch (err) {
      setServerError(err.message || 'Invalid credentials');
    }
  };

  const fillDemo = (email) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', DEMO_PASSWORD, { shouldValidate: true });
    setServerError('');
  };

  return (
    <div className="flex min-h-[calc(100vh-140px)] items-center justify-center py-10 px-4">
      <div className="w-full max-w-4xl grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardContent className="p-6 sm:p-8">
            <div className="mb-6">
              <BrandLogo size="lg" showTagline className="mb-4" />
              <h1 className="text-2xl font-bold text-slate-900">Sign in to Pochondo</h1>
              <p className="mt-1 text-sm text-slate-500">
                Access your marketplace account or role dashboard.
              </p>
            </div>

            {serverError ? (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {serverError}
              </div>
            ) : null}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  {...register('email')}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <FormError message={errors.email?.message} />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-700">Password</label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-indigo-600 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    {...register('password')}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <FormError message={errors.password?.message} />
              </div>

              <div className="flex items-center justify-between">
                <Checkbox label="Remember me on this device" {...register('rememberMe')} />
              </div>

              <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
                Sign In
              </Button>
            </form>

            <div className="mt-6 border-t border-slate-100 pt-5 text-center text-xs text-slate-600">
              New to Pochondo?{' '}
              <Link to="/register/customer" className="font-semibold text-indigo-600 hover:underline">
                Register as Customer
              </Link>{' '}
              or{' '}
              <Link to="/register/vendor" className="font-semibold text-indigo-600 hover:underline">
                Apply as Vendor
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 bg-slate-900 text-white border-slate-800">
          <CardContent className="p-6">
            <span className="inline-flex items-center rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-300">
              Demo Credentials
            </span>
            <h2 className="mt-3 text-base font-bold text-white">One-Click Role Testing</h2>
            <p className="mt-1 text-xs text-slate-400">
              Click any predefined demo role below to auto-fill credentials. Shared demo password:{' '}
              <code className="rounded bg-slate-800 px-1.5 py-0.5 text-indigo-300">
                {DEMO_PASSWORD}
              </code>
            </p>

            <div className="mt-4 space-y-2.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-700/80 bg-slate-800/60 p-3 text-left transition-colors hover:border-indigo-400 hover:bg-slate-800 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600/20 text-indigo-300">
                      <acc.icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white">{acc.role}</p>
                      <p className="truncate text-[11px] text-slate-400">{acc.email}</p>
                    </div>
                  </div>
                  <span className="ml-2 shrink-0 rounded-md bg-slate-700 px-2 py-0.5 text-[10px] font-medium text-slate-200">
                    {acc.badge}
                  </span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
