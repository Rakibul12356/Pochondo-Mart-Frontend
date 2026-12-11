import { useQuery } from '@tanstack/react-query';
import { Banknote, BarChart3, Bell, CreditCard, FileWarning, FolderTree, Image, LayoutDashboard, Package, Percent, PlusCircle, RotateCcw, Settings, ShieldAlert, ShoppingBag, Star, Store, User, Users } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { useAuth } from '@/context/AuthContext';
import { notificationApi } from '@/features/notifications/notification.api';
import { queryKeys } from '@/api/queryKeys';
import { PERMISSIONS } from '@/constants/permissions';
const ADMIN_NAV = [{
  to: '/admin',
  label: 'Dashboard',
  icon: LayoutDashboard,
  end: true
}, {
  to: '/admin/customers',
  label: 'Customers',
  icon: Users,
  perm: PERMISSIONS.CUSTOMER_VIEW
}, {
  to: '/admin/vendors',
  label: 'Vendors',
  icon: Store,
  perm: PERMISSIONS.VENDOR_VIEW
}, {
  to: '/admin/products',
  label: 'Products',
  icon: Package,
  perm: PERMISSIONS.PRODUCT_VIEW
}, {
  to: '/admin/products/add',
  label: 'Add Product',
  icon: PlusCircle,
  perm: PERMISSIONS.PRODUCT_MANAGE
}, {
  to: '/admin/categories',
  label: 'Categories',
  icon: FolderTree,
  perm: PERMISSIONS.PRODUCT_VIEW
}, {
  to: '/admin/commissions',
  label: 'Commission Mgmt',
  icon: Percent,
  perm: PERMISSIONS.COMMISSION_VIEW
}, {
  to: '/admin/orders',
  label: 'Orders',
  icon: ShoppingBag,
  perm: PERMISSIONS.ORDER_VIEW
}, {
  to: '/admin/returns',
  label: 'Returns',
  icon: RotateCcw,
  perm: PERMISSIONS.ORDER_VIEW
}, {
  to: '/admin/disputes',
  label: 'Disputes',
  icon: ShieldAlert,
  perm: PERMISSIONS.ORDER_VIEW
}, {
  to: '/admin/payments',
  label: 'Payments',
  icon: CreditCard,
  perm: PERMISSIONS.ORDER_VIEW
}, {
  to: '/admin/reviews',
  label: 'Reviews',
  icon: Star
}, {
  to: '/admin/reports',
  label: 'Reports',
  icon: FileWarning,
  perm: PERMISSIONS.REPORT_VIEW
}, {
  to: '/admin/withdrawals',
  label: 'Withdrawals',
  icon: Banknote,
  perm: PERMISSIONS.WITHDRAWAL_VIEW
}, {
  to: '/admin/analytics',
  label: 'Analytics',
  icon: BarChart3,
  perm: PERMISSIONS.ANALYTICS_VIEW
}, {
  to: '/admin/notifications',
  label: 'Notifications',
  icon: Bell
}, {
  to: '/admin/hero-slides',
  label: 'Offer Slider',
  icon: Image,
  perm: PERMISSIONS.SETTINGS_MANAGE
}, {
  to: '/admin/profile',
  label: 'Profile',
  icon: User
}, {
  to: '/admin/settings',
  label: 'Settings',
  icon: Settings,
  perm: PERMISSIONS.SETTINGS_MANAGE
}];
export const AdminLayout = () => {
  const {
    user,
    hasPermission
  } = useAuth();
  const visibleNav = ADMIN_NAV.filter(item => !item.perm || hasPermission(item.perm));
  const {
    data: notifications = []
  } = useQuery({
    queryKey: queryKeys.notifications.all(user?.id),
    queryFn: () => notificationApi.getForUser(user.id),
    enabled: Boolean(user?.id)
  });
  const unreadCount = notifications.filter(n => !n.isRead).length;
  return <DashboardShell brandTitle="Pochondo" roleLabel="Admin Control" navItems={visibleNav} notificationsPath="/admin/notifications" unreadCount={unreadCount} />;
};
export default AdminLayout;
