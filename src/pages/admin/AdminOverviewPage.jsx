import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Banknote,
  CheckCircle2,
  DollarSign,
  Package,
  Percent,
  ShoppingBag,
  Store,
  Users,
  XCircle,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { StatCard, StatCardGrid } from '@/components/dashboard/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { DateRangeFilter } from '@/components/tables/FilterControls';
import { Skeleton } from '@/components/common/Feedback';
import {
  CategoryPieChart,
  CommissionChart,
  OrderStatusChart,
  RevenueLineChart,
  SalesBarChart,
  VendorPerformanceChart,
} from '@/components/charts/MarketplaceCharts';
import { analyticsApi } from '@/features/analytics/analytics.api';
import { queryKeys } from '@/api/queryKeys';
import { formatBDT } from '@/utils/formatters';

export function AdminOverviewPage({ showFullAnalytics = false }) {
  const [dateFilter, setDateFilter] = useState({ preset: 'all', startDate: '', endDate: '' });

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.analytics.dashboard('admin', dateFilter),
    queryFn: () => analyticsApi.getPlatformAnalytics(dateFilter),
  });

  const kpis = data?.kpis || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title={showFullAnalytics ? 'Marketplace Analytics' : 'Admin Dashboard'}
        subtitle="Real-time overview of marketplace orders, vendor sales, commissions, and payouts."
        actions={<DateRangeFilter value={dateFilter} onChange={setDateFilter} />}
      />

      {isLoading ? (
        <Skeleton className="h-44 w-full" />
      ) : (
        <>
          {!showFullAnalytics ? (
            <StatCardGrid cols={5}>
              <StatCard title="Gross Marketplace Sales" value={formatBDT(kpis.grossMarketplaceSales)} icon={DollarSign} tone="indigo" />
              <StatCard title="Platform Commission" value={formatBDT(kpis.platformCommissionRevenue)} icon={Percent} tone="emerald" />
              <StatCard title="Vendor Sales" value={formatBDT(kpis.vendorProductSales)} icon={Store} tone="sky" />
              <StatCard title="Total Orders" value={kpis.totalOrders || 0} icon={ShoppingBag} tone="indigo" />
              <StatCard title="Pending Withdrawals" value={formatBDT(kpis.pendingWithdrawals)} icon={Banknote} tone="amber" subtitle={`${kpis.pendingWithdrawalCount || 0} request(s)`} />
              <StatCard title="Total Products" value={kpis.totalProducts || 0} icon={Package} tone="slate" />
              <StatCard title="Total Customers" value={kpis.totalCustomers || 0} icon={Users} tone="sky" />
              <StatCard title="Total Vendors" value={kpis.totalVendors || 0} icon={Store} tone="indigo" />
              <StatCard title="Delivered Orders" value={kpis.deliveredOrders || 0} icon={CheckCircle2} tone="emerald" />
              <StatCard title="Cancelled Orders" value={kpis.cancelledOrders || 0} icon={XCircle} tone="rose" />
            </StatCardGrid>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-2">
            <RevenueLineChart
              data={data?.revenueTrend || []}
              title="Revenue Line Chart"
              subtitle="Gross sales vs platform revenue over recent intervals"
            />
            <SalesBarChart
              data={data?.monthlySeries || []}
              title="Monthly Sales Bar Chart"
              subtitle="Monthly GMV vs platform income"
            />
            <OrderStatusChart
              data={data?.statusCounts || []}
              title="Order Status Pie Chart"
            />
            <SalesBarChart
              data={data?.categorySales || []}
              title="Sales by Category Bar Chart"
              subtitle="Category GMV and commission collected"
              xKey="name"
              bars={[
                { dataKey: 'sales', name: 'Category Sales', color: '#4f46e5' },
                { dataKey: 'commission', name: 'Commission', color: '#10b981' },
              ]}
            />
            <VendorPerformanceChart data={data?.topVendors || []} />
            <CommissionChart data={data?.revenueTrend || []} />
            <CategoryPieChart
              data={data?.paymentDistribution || []}
              title="Payment Methods Pie Chart"
              subtitle="Online Payment vs Cash on Delivery orders"
              dataKey="value"
              currency={false}
            />
            <SalesBarChart
              data={data?.monthlySeries || []}
              title="Monthly Orders Chart"
              subtitle="Total order volume per month"
              xKey="month"
              currency={false}
              bars={[{ dataKey: 'orders', name: 'Orders', color: '#0ea5e9' }]}
            />
          </div>

          {/* Top Performers */}
          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Top Selling Vendors</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-slate-100 p-0">
                {(data?.topVendors || []).slice(0, 5).map((v, i) => (
                  <div key={v.id} className="flex items-center justify-between px-4 py-3 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {i + 1}. {v.name}
                      </p>
                      <p className="text-slate-500">{v.orders} suborders • {v.city}</p>
                    </div>
                    <span className="font-bold text-slate-900">{formatBDT(v.sales)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Top Selling Products</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-slate-100 p-0">
                {(data?.topProducts || []).slice(0, 5).map((p, i) => (
                  <div key={p.id} className="flex items-center justify-between px-4 py-3 text-xs">
                    <div className="min-w-0 pr-2">
                      <p className="font-semibold text-slate-900 truncate">
                        {i + 1}. {p.name}
                      </p>
                      <p className="text-slate-500">{p.units} units sold</p>
                    </div>
                    <span className="font-bold text-slate-900 shrink-0">{formatBDT(p.revenue)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Top Selling Categories</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-slate-100 p-0">
                {(data?.categorySales || []).slice(0, 5).map((c, i) => (
                  <div key={c.id} className="flex items-center justify-between px-4 py-3 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {i + 1}. {c.name}
                      </p>
                      <p className="text-slate-500">{c.units} units • {c.commissionRate}% rate</p>
                    </div>
                    <span className="font-bold text-slate-900">{formatBDT(c.sales)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
