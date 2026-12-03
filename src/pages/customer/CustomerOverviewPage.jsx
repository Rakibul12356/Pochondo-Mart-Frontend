import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bell, CheckCircle2, Clock, Package, ShoppingBag, XCircle } from 'lucide-react';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { StatCard, StatCardGrid } from '@/components/dashboard/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { StatusBadge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/Feedback';
import { useAuth } from '@/context/AuthContext';
import { orderApi } from '@/features/orders/order.api';
import { notificationApi } from '@/features/notifications/notification.api';
import { queryKeys } from '@/api/queryKeys';
import { ORDER_STATUS } from '@/constants/orderStatus';
import { formatBDT, formatDate, formatRelativeTime } from '@/utils/formatters';

export function CustomerOverviewPage() {
  const { user } = useAuth();

  const { data: orders = [] } = useQuery({
    queryKey: queryKeys.orders.list({ customerId: user?.id }),
    queryFn: () => orderApi.getAllOrders({ customerId: user.id }),
    enabled: Boolean(user?.id),
  });

  const { data: notifications = [] } = useQuery({
    queryKey: queryKeys.notifications.all(user?.id),
    queryFn: () => notificationApi.getForUser(user.id),
    enabled: Boolean(user?.id),
  });

  const pendingCount = orders.filter((o) =>
    [ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED, ORDER_STATUS.PROCESSING, ORDER_STATUS.SHIPPED].includes(o.status)
  ).length;
  const deliveredCount = orders.filter((o) => o.status === ORDER_STATUS.DELIVERED).length;
  const cancelledCount = orders.filter((o) => o.status === ORDER_STATUS.CANCELLED).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.name?.split(' ')[0]}`}
        subtitle="Track your orders, wishlist, stock alerts, and delivery addresses."
        actions={
          <Link to="/products">
            <Button leftIcon={ShoppingBag} size="sm">
              Browse Products
            </Button>
          </Link>
        }
      />

      <StatCardGrid cols={4}>
        <StatCard title="Total Orders" value={orders.length} icon={Package} tone="indigo" />
        <StatCard title="Pending / Active" value={pendingCount} icon={Clock} tone="amber" />
        <StatCard title="Delivered Orders" value={deliveredCount} icon={CheckCircle2} tone="emerald" />
        <StatCard title="Cancelled Orders" value={cancelledCount} icon={XCircle} tone="rose" />
      </StatCardGrid>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle subtitle="Your latest marketplace purchases">Recent Orders</CardTitle>
            <Link to="/customer/orders" className="text-xs font-semibold text-indigo-600 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {orders.length === 0 ? (
              <div className="p-6">
                <EmptyState title="No orders yet" description="Place your first order from the marketplace." />
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {orders.slice(0, 5).map((order) => (
                  <Link
                    key={order.id}
                    to={`/customer/orders/${order.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{order.id}</p>
                      <p className="text-xs text-slate-500">
                        {formatDate(order.createdAt)} • {order.suborders?.length || 1} shipment(s)
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={order.status} />
                      <span className="text-sm font-bold text-slate-900">
                        {formatBDT(order.totalAmount)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle subtitle="Latest order & restock updates">Recent Notifications</CardTitle>
            <Link to="/customer/notifications" className="text-xs font-semibold text-indigo-600 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">No notifications yet.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {notifications.slice(0, 5).map((ntf) => (
                  <div key={ntf.id} className="flex items-start gap-3 px-5 py-3.5">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                      <Bell className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900 truncate">{ntf.title}</p>
                        {!ntf.isRead ? (
                          <span className="h-2 w-2 rounded-full bg-indigo-600 shrink-0" />
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">{ntf.message}</p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {formatRelativeTime(ntf.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
