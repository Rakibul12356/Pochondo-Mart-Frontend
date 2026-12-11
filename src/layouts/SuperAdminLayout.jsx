import { useQuery } from '@tanstack/react-query';
import { Activity, ArrowLeftRight, Banknote, BarChart3, Cog, CreditCard, FileWarning, FolderTree, Image, Landmark, LayoutDashboard, Package, Percent, RotateCcw, ShieldAlert, ShoppingBag, Star, Store, Ticket, User, UserCog, Users, Wallet } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { useAuth } from '@/context/AuthContext';
import { notificationApi } from '@/features/notifications/notification.api';
import { queryKeys } from '@/api/queryKeys';
const SUPER_ADMIN_NAV = [{
  to: '/super-admin',
  label: 'Overview',
  icon: LayoutDashboard,
  end: true
}, {
  to: '/super-admin/admins',
  label: 'Admins',
  icon: UserCog
}, {
  to: '/super-admin/customers',
  label: 'Customers',
  icon: Users
}, {
  to: '/super-admin/vendors',
  label: 'Vendors',
  icon: Store
}, {
  to: '/super-admin/products',
  label: 'Products',
  icon: Package
}, {
  to: '/super-admin/categories',
  label: 'Categories',
  icon: FolderTree
}, {
  to: '/super-admin/commissions',
  label: 'Commission Settings',
  icon: Percent
}, {
  to: '/super-admin/orders',
  label: 'Orders',
  icon: ShoppingBag
}, {
  to: '/super-admin/returns',
  label: 'Returns',
  icon: RotateCcw
}, {
  to: '/super-admin/disputes',
  label: 'Disputes',
  icon: ShieldAlert
}, {
  to: '/super-admin/payments',
  label: 'Payments',
  icon: CreditCard
}, {
  to: '/super-admin/financial-overview',
  label: 'Financial Overview',
  icon: Landmark
}, {
  to: '/super-admin/transactions',
  label: 'Platform Transactions',
  icon: ArrowLeftRight
}, {
  to: '/super-admin/vendor-wallets',
  label: 'Vendor Wallets',
  icon: Wallet
}, {
  to: '/super-admin/withdrawals',
  label: 'Withdrawals',
  icon: Banknote
}, {
  to: '/super-admin/reports',
  label: 'Reports',
  icon: FileWarning
}, {
  to: '/super-admin/analytics',
  label: 'Analytics',
  icon: BarChart3
}, {
  to: '/super-admin/coupons',
  label: 'Coupons',
  icon: Ticket
}, {
  to: '/super-admin/reviews',
  label: 'Reviews',
  icon: Star
}, {
  to: '/super-admin/audit-logs',
  label: 'Audit Logs',
  icon: Activity
}, {
  to: '/super-admin/hero-slides',
  label: 'Offer Slider',
  icon: Image
}, {
  to: '/super-admin/system-settings',
  label: 'System Settings',
  icon: Cog
}, {
  to: '/super-admin/profile',
  label: 'Profile',
  icon: User
}];
export const SuperAdminLayout = () => {
  const {
    user
  } = useAuth();
  const {
    data: notifications = []
  } = useQuery({
    queryKey: queryKeys.notifications.all(user?.id),
    queryFn: () => notificationApi.getForUser(user.id),
    enabled: Boolean(user?.id)
  });
  const unreadCount = notifications.filter(n => !n.isRead).length;
  return <DashboardShell brandTitle="Pochondo" roleLabel="Super Admin" navItems={SUPER_ADMIN_NAV} unreadCount={unreadCount} />;
};
export default SuperAdminLayout;
