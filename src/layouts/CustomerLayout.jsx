import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Bell,
  BellRing,
  ChevronRight,
  Heart,
  Home,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MapPin,
  Package,
  RotateCcw,
  ShoppingBag,
  Star,
  User,
  UserCog,
} from 'lucide-react';
import { PublicNavbar } from '@/components/ecommerce/PublicNavbar';
import { MainContainer } from '@/components/common/MainContainer';
import { Breadcrumbs } from '@/components/common/PaginationAndHeader';
import { useAuth } from '@/context/AuthContext';
import { notificationApi } from '@/features/notifications/notification.api';
import { queryKeys } from '@/api/queryKeys';
import { confirmAction } from '@/utils/swal';
import { cn } from '@/utils/cn';

const ROUTE_TITLES = {
  '/customer': 'Overview',
  '/customer/account': 'Account',
  '/customer/profile': 'Profile & Password',
  '/customer/orders': 'My Orders',
  '/customer/returns': 'My Returns',
  '/customer/stock-alerts': 'Notified Products',
  '/customer/wishlist': 'Wishlists',
  '/customer/addresses': 'Delivery Address',
  '/customer/reviews': 'My Reviews',
  '/customer/notifications': 'Notifications',
  '/customer/reports': 'Support & Reports',
  '/customer/change-password': 'Change Password',
};

export const CustomerLayout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const { data: notifications = [] } = useQuery({
    queryKey: queryKeys.notifications.all(user?.id),
    queryFn: () => notificationApi.getForUser(user.id),
    enabled: Boolean(user?.id),
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const sidebarItems = [
    { to: '/customer', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/customer/orders', label: 'My Orders', icon: Package },
    { to: '/customer/returns', label: 'My Returns', icon: RotateCcw },
    { to: '/customer/stock-alerts', label: 'Notified Products', icon: BellRing },
    { to: '/customer/wishlist', label: 'Wishlists', icon: Heart },
    { to: '/customer/addresses', label: 'Delivery Address', icon: MapPin },
    { to: '/customer/reviews', label: 'My Reviews', icon: Star },
    {
      to: '/customer/notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : null,
    },
    { to: '/customer/reports', label: 'Support & Reports', icon: LifeBuoy },
  ];

  const mobileTabs = [
    { to: '/customer', label: 'Home', icon: Home },
    { to: '/customer/orders', label: 'Orders', icon: Package },
    { to: '/customer/wishlist', label: 'Wishlist', icon: Heart },
    { to: '/products', label: 'Shop', icon: ShoppingBag },
    { to: '/customer/account', label: 'Account', icon: User },
  ];

  const isAccountHub = location.pathname === '/customer/account';
  const isProfileActive =
    location.pathname === '/customer/profile' ||
    location.pathname === '/customer/account' ||
    location.pathname === '/customer/change-password';

  const currentTitle =
    ROUTE_TITLES[location.pathname] ||
    (location.pathname.startsWith('/customer/orders/') ? 'Order Details' : 'Account');

  const handleMobileLogout = async () => {
    const ok = await confirmAction({
      title: 'Sign out?',
      text: 'Do you want to sign out of your account?',
      confirmText: 'Sign Out',
      icon: 'question',
    });
    if (ok) {
      logout();
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/70 pb-16 sm:pb-10">
      {/* Same top navbar as public storefront, without the category tab bar */}
      <PublicNavbar showCategoryBar={false} />

      <main className="py-5 sm:py-8">
        <MainContainer>
          <Breadcrumbs
            items={[
              { label: 'Home', to: '/' },
              { label: 'Account', to: '/customer/account' },
              ...(!isAccountHub ? [{ label: currentTitle }] : []),
            ]}
          />

          <div className="mt-2 grid items-start gap-6 lg:grid-cols-12">
            {/* Left Account Card + Stacked Navigation Cards
                Mobile: shown ONLY on /customer/account; Desktop (lg+): always visible */}
            <aside
              className={cn(
                'lg:col-span-4 xl:col-span-3 space-y-3 no-print',
                isAccountHub ? 'block' : 'hidden lg:block'
              )}
            >
              <Link
                to="/customer/profile"
                className={cn(
                  'flex items-center gap-3.5 rounded-xl border bg-white p-4 transition-all shadow-[var(--bm-shadow-card)]',
                  isProfileActive
                    ? 'border-blue-600 ring-1 ring-blue-600/20'
                    : 'border-slate-200 hover:border-slate-300'
                )}
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-50 text-slate-500">
                  {user?.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-6 w-6" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {user?.name || 'Customer'}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {user?.phone || user?.email}
                  </p>
                  <span className="mt-1.5 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    Free shipping over ৳5,000
                  </span>
                </div>
              </Link>

              <nav className="space-y-2" aria-label="Customer account menu">
                {/* Explicit Profile & Password option on mobile Account Hub */}
                <NavLink
                  to="/customer/profile"
                  className={({ isActive }) =>
                    cn(
                      'flex lg:hidden items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3 text-sm font-medium transition-all shadow-[var(--bm-shadow-card)]',
                      isActive
                        ? 'border-blue-600 bg-blue-50/40 text-blue-700 ring-1 ring-blue-600/15'
                        : 'border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50/70'
                    )
                  }
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <UserCog className="h-4 w-4 shrink-0 text-slate-500" />
                    <span className="truncate">Edit Profile &amp; Password</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                </NavLink>

                {sidebarItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3 text-sm font-medium transition-all shadow-[var(--bm-shadow-card)]',
                        isActive
                          ? 'border-blue-600 bg-blue-50/40 text-blue-700 ring-1 ring-blue-600/15'
                          : 'border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50/70'
                      )
                    }
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <item.icon className="h-4 w-4 shrink-0 text-slate-500" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0">
                      {item.badge ? (
                        <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          {item.badge}
                        </span>
                      ) : null}
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </span>
                  </NavLink>
                ))}

                <button
                  type="button"
                  onClick={handleMobileLogout}
                  className="flex lg:hidden w-full items-center justify-between gap-3 rounded-xl border border-rose-200 bg-white px-4 py-3 text-sm font-medium text-rose-600 transition-all hover:bg-rose-50 cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <LogOut className="h-4 w-4 shrink-0" />
                    <span>Log out</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-rose-400" />
                </button>
              </nav>
            </aside>

            {/* Right Main Content Panel
                Mobile: hidden on /customer/account hub; shown immediately at top on subpages */}
            <section
              className={cn(
                'lg:col-span-8 xl:col-span-9 min-w-0',
                isAccountHub ? 'hidden lg:block' : 'block'
              )}
            >
              {!isAccountHub ? (
                <Link
                  to="/customer/account"
                  className="mb-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 lg:hidden no-print"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Account Menu</span>
                </Link>
              ) : null}
              <Outlet />
            </section>
          </div>
        </MainContainer>
      </main>

      {/* Lightweight mobile bottom navigation for Customer */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-slate-200 bg-white py-2 sm:hidden no-print">
        {mobileTabs.map((t) => {
          const active =
            t.to === '/customer/account'
              ? isAccountHub || location.pathname === '/customer/profile'
              : location.pathname === t.to;
          return (
            <Link
              key={t.to}
              to={t.to}
              className={cn(
                'flex flex-col items-center gap-0.5 text-[10px] font-medium',
                active ? 'text-blue-600' : 'text-slate-500'
              )}
            >
              <t.icon className="h-4 w-4" />
              <span>{t.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default CustomerLayout;
