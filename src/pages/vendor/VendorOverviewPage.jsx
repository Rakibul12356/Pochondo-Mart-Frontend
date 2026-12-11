import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Banknote, CheckCircle2, Clock, DollarSign, Package, Percent, ShoppingBag, Wallet, XCircle } from 'lucide-react';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { StatCard, StatCardGrid } from '@/components/dashboard/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Skeleton } from '@/components/common/Feedback';
import { OrderStatusChart, RevenueLineChart, SalesBarChart } from '@/components/charts/MarketplaceCharts';
import { useAuth } from '@/context/AuthContext';
import { analyticsApi } from '@/features/analytics/analytics.api';
import { queryKeys } from '@/api/queryKeys';
import { VENDOR_STATUS } from '@/constants/orderStatus';
import { formatBDT } from '@/utils/formatters';
export const VendorApprovalNotice = ({
  vendor
}) => {
  if (!vendor || vendor.status === VENDOR_STATUS.APPROVED) return null;
  return <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
      <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
      <div>
        <p className="font-semibold">
          Vendor Account Status: {vendor.status}
        </p>
        <p className="mt-0.5">
          Your store must be approved by an Admin before you can publish new products or manage store listings.
          {vendor.statusReason ? ` Note: ${vendor.statusReason}` : ''}
        </p>
      </div>
    </div>;
};
export const VendorOverviewPage = () => {
  const {
    user
  } = useAuth();
  const vendorId = user?.vendorId || user?.vendorProfile?.id;
  const {
    data,
    isLoading
  } = useQuery({
    queryKey: queryKeys.analytics.dashboard('vendor', vendorId),
    queryFn: () => analyticsApi.getVendorAnalytics(vendorId),
    enabled: Boolean(vendorId)
  });
  const kpis = data?.kpis || {};
  return <div className="space-y-6">
      <PageHeader title="Vendor Dashboard" subtitle={`Store performance and financial summary for ${user?.vendorProfile?.storeName || 'your store'}`} actions={user?.vendorProfile?.status === VENDOR_STATUS.APPROVED ? <Link to="/vendor/products/add">
              <Button size="sm">Add New Product</Button>
            </Link> : null} />

      <VendorApprovalNotice vendor={user?.vendorProfile} />

      {isLoading ? <Skeleton className="h-44 w-full" /> : <>
          <StatCardGrid cols={3}>
            <StatCard title="Total Sales" value={formatBDT(kpis.totalSales)} icon={DollarSign} tone="indigo" />
            <StatCard title="Total Earnings (Net)" value={formatBDT(kpis.totalEarnings)} icon={Wallet} tone="emerald" />
            <StatCard title="Available Balance" value={formatBDT(kpis.availableBalance)} icon={Banknote} tone="emerald" subtitle="Ready for withdrawal" />
            <StatCard title="Hold Balance (72h)" value={formatBDT(kpis.holdBalance)} icon={Clock} tone="amber" subtitle="3-day post-delivery escrow" />
            <StatCard title="Platform Commission" value={formatBDT(kpis.totalPlatformCommission)} icon={Percent} tone="slate" />
            <StatCard title="Total Products" value={kpis.totalProducts || 0} icon={Package} tone="sky" />
            <StatCard title="Total Suborders" value={kpis.totalOrders || 0} icon={ShoppingBag} tone="indigo" />
            <StatCard title="Delivered Orders" value={kpis.deliveredOrders || 0} icon={CheckCircle2} tone="emerald" />
            <StatCard title="Cancelled Orders" value={kpis.cancelledOrders || 0} icon={XCircle} tone="rose" />
          </StatCardGrid>

          <div className="grid gap-6 lg:grid-cols-2">
            <RevenueLineChart data={data?.salesTrend || []} title="Sales & Earnings Overview" subtitle="Recent 30-day sales vs net vendor earnings" series={[{
          dataKey: 'sales',
          name: 'Gross Sales',
          color: '#4f46e5'
        }, {
          dataKey: 'earnings',
          name: 'Vendor Earnings',
          color: '#10b981'
        }, {
          dataKey: 'commission',
          name: 'Commission',
          color: '#f59e0b'
        }]} />
            <SalesBarChart data={data?.salesTrend || []} title="Period Sales Comparison" subtitle="Sales vs net earnings by period" xKey="label" bars={[{
          dataKey: 'sales',
          name: 'Sales',
          color: '#4f46e5'
        }, {
          dataKey: 'earnings',
          name: 'Net Earnings',
          color: '#10b981'
        }]} />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <OrderStatusChart data={data?.statusCounts || []} title="Order Status Breakdown" subtitle="Distribution across your suborders" />
            </div>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle subtitle="Your highest-grossing catalog items">Top Selling Products</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {/* Mobile Card List */}
                <div className="space-y-2.5 p-3.5 md:hidden">
                  {(!data?.topProducts || data.topProducts.length === 0) ? (
                    <p className="py-4 text-center text-xs text-slate-500">No sales recorded yet.</p>
                  ) : (
                    data.topProducts.map((p) => (
                      <div key={p.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-1.5 text-xs">
                        <p className="font-semibold text-slate-900">{p.name}</p>
                        <div className="flex items-center justify-between text-slate-600">
                          <span>Units Sold: <strong className="text-slate-900">{p.units}</strong></span>
                          <span className="font-bold text-slate-900">{formatBDT(p.revenue)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3">Units Sold</th>
                        <th className="px-4 py-3 text-right">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data?.topProducts || []).map(p => <tr key={p.id}>
                          <td className="px-4 py-3 font-medium text-slate-900">{p.name}</td>
                          <td className="px-4 py-3 text-slate-600">{p.units}</td>
                          <td className="px-4 py-3 text-right font-semibold text-slate-900">
                            {formatBDT(p.revenue)}
                          </td>
                        </tr>)}
                      {!data?.topProducts || data.topProducts.length === 0 ? <tr>
                          <td colSpan={3} className="px-4 py-6 text-center text-slate-500">
                            No sales recorded yet.
                          </td>
                        </tr> : null}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </>}
    </div>;
};
