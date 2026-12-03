import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeftRight,
  Banknote,
  Bell,
  Boxes,
  FileWarning,
  FolderTree,
  LayoutDashboard,
  Package,
  Percent,
  PlusCircle,
  Settings,
  ShoppingBag,
  Star,
  Store,
  User,
  Wallet,
} from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { useAuth } from '@/context/AuthContext';
import { notificationApi } from '@/features/notifications/notification.api';
import { queryKeys } from '@/api/queryKeys';

const VENDOR_NAV = [
  { to: '/vendor', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/vendor/store', label: 'My Store', icon: Store },
  { to: '/vendor/products', label: 'Products', icon: Package },
  { to: '/vendor/products/add', label: 'Add Product', icon: PlusCircle },
  { to: '/vendor/categories', label: 'Categories', icon: FolderTree },
  { to: '/vendor/inventory', label: 'Inventory', icon: Boxes },
  { to: '/vendor/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/vendor/discounts', label: 'Discounts', icon: Percent },
  { to: '/vendor/reviews', label: 'Reviews', icon: Star },
  { to: '/vendor/reports', label: 'Reports', icon: FileWarning },
  { to: '/vendor/wallet', label: 'Wallet', icon: Wallet },
  { to: '/vendor/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/vendor/withdrawals', label: 'Withdrawals', icon: Banknote },
  { to: '/vendor/notifications', label: 'Notifications', icon: Bell },
  { to: '/vendor/profile', label: 'Profile', icon: User },
  { to: '/vendor/settings', label: 'Store Settings', icon: Settings },
];

export function VendorLayout() {
  const { user } = useAuth();

  const { data: notifications = [] } = useQuery({
    queryKey: queryKeys.notifications.all(user?.id),
    queryFn: () => notificationApi.getForUser(user.id),
    enabled: Boolean(user?.id),
  });
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <DashboardShell
      brandTitle={user?.vendorProfile?.storeName || 'Vendor Center'}
      roleLabel="Vendor Dashboard"
      navItems={VENDOR_NAV}
      notificationsPath="/vendor/notifications"
      unreadCount={unreadCount}
    />
  );
}

export default VendorLayout;
