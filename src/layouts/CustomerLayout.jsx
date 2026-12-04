import { Outlet, Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Heart, Home, Package, ShoppingBag, User } from 'lucide-react';
import { CustomerNavbar } from '@/components/ecommerce/CustomerNavbar';
import { MainContainer } from '@/components/common/MainContainer';
import { useAuth } from '@/context/AuthContext';
import { notificationApi } from '@/features/notifications/notification.api';
import { queryKeys } from '@/api/queryKeys';
import { cn } from '@/utils/cn';

export function CustomerLayout() {
  const { user } = useAuth();
  const location = useLocation();

  const { data: notifications = [] } = useQuery({
    queryKey: queryKeys.notifications.all(user?.id),
    queryFn: () => notificationApi.getForUser(user.id),
    enabled: Boolean(user?.id),
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const mobileTabs = [
    { to: '/customer', label: 'Home', icon: Home },
    { to: '/customer/orders', label: 'Orders', icon: Package },
    { to: '/customer/wishlist', label: 'Wishlist', icon: Heart },
    { to: '/products', label: 'Shop', icon: ShoppingBag },
    { to: '/customer/profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-16 sm:pb-0">
      <CustomerNavbar unreadCount={unreadCount} />
      <main className="py-6 sm:py-8">
        <MainContainer>
          <Outlet />
        </MainContainer>
      </main>

      {/* Lightweight mobile bottom navigation for Customer */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-slate-200 bg-white py-2 sm:hidden no-print">
        {mobileTabs.map((t) => {
          const active = location.pathname === t.to;
          return (
            <Link
              key={t.to}
              to={t.to}
              className={cn(
                'flex flex-col items-center gap-0.5 text-[10px] font-medium',
                active ? 'text-indigo-600' : 'text-slate-500'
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
}

export default CustomerLayout;
