import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Banknote,
  Clock,
  DollarSign,
  Landmark,
  Package,
  Percent,
  ShoppingBag,
  Store,
  TrendingUp,
  Users,
  Wallet,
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
} from '@/components/charts/MarketplaceCharts';
import { analyticsApi } from '@/features/analytics/analytics.api';
import { queryKeys } from '@/api/queryKeys';
import { formatBDT } from '@/utils/formatters';

export function SuperAdminOverviewPage({ analyticsOnly = false }) {
  const [dateFilter, setDateFilter] = useState({ preset: 'all', startDate: '', endDate: '' });

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.analytics.dashboard('super-admin', dateFilter),
    queryFn: () => analyticsApi.getPlatformAnalytics(dateFilter),
  });

  const kpis = data?.kpis || {};

  const platformVsVendorData = [
    {
      name: 'Revenue Split',
      platformOwn: kpis.platformProductRevenue || 0,
      commission: kpis.platformCommissionRevenue || 0,
      vendorNet: kpis.totalVendorEarnings || 0,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={analyticsOnly ? 'Super Admin Advanced Analytics' : 'Super Admin Overview'}
        subtitle="Complete marketplace governance, separated platform vs vendor revenue, and escrow liquidity."
        actions={<DateRangeFilter value={dateFilter} onChange={setDateFilter} />}
      />

      {isLoading ? (
        <Skeleton className="h-44 w-full" />
      ) : (
        <>
          {!analyticsOnly ? (
            <StatCardGrid cols={4}>
              <StatCard title="Gross Marketplace Sales (GMV)" value={formatBDT(kpis.grossMarketplaceSales)} icon={TrendingUp} tone="indigo" subtitle="Total buyer order volume" />
              <StatCard title="Platform-Owned Revenue" value={formatBDT(kpis.platformProductRevenue)} icon={Landmark} tone="emerald" subtitle="100% platform-owned stock" />
              <StatCard title="Vendor Product Sales" value={formatBDT(kpis.vendorProductSales)} icon={Store} tone="sky" />
              <StatCard title="Commission Revenue" value={formatBDT(kpis.platformCommissionRevenue)} icon={Percent} tone="emerald" />
              <StatCard title="Total Platform Revenue" value={formatBDT(kpis.totalPlatformRevenue)} icon={DollarSign} tone="indigo" subtitle="Platform sales + commission" />
              <StatCard title="Total Vendor Earnings" value={formatBDT(kpis.totalVendorEarnings)} icon={Wallet} tone="slate" />
              <StatCard title="Total Hold Balance (72h)" value={formatBDT(kpis.totalHoldBalance)} icon={Clock} tone="amber" />
              <StatCard title="Available Vendor Balance" value={formatBDT(kpis.totalAvailableVendorBalance)} icon={Banknote} tone="emerald" />
              <StatCard title="Total Withdrawals Paid" value={formatBDT(kpis.totalWithdrawals)} icon={Banknote} tone="sky" />
              <StatCard title="Pending Withdrawals" value={formatBDT(kpis.pendingWithdrawals)} icon={Clock} tone="amber" />
              <StatCard title="Customers / Vendors" value={`${kpis.totalCustomers || 0} / ${kpis.totalVendors || 0}`} icon={Users} tone="indigo" />
              <StatCard title="Products / Orders" value={`${kpis.totalProducts || 0} / ${kpis.totalOrders || 0}`} icon={Package} tone="slate" />
            </StatCardGrid>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-2">
            <RevenueLineChart
              data={data?.revenueTrend || []}
              title="Overall Revenue Line Chart"
              subtitle="GMV vs Platform Revenue over time"
            />
            <SalesBarChart
              data={data?.monthlySeries || []}
              title="Monthly Revenue Bar Chart"
              subtitle="Monthly marketplace sales & platform income"
            />
            <SalesBarChart
              data={platformVsVendorData}
              title="Platform vs Vendor Revenue Comparison"
              subtitle="Platform-owned sales, commission, and vendor net earnings"
              xKey="name"
              bars={[
                { dataKey: 'platformOwn', name: 'Platform Product Sales', color: '#4f46e5' },
                { dataKey: 'commission', name: 'Platform Commission', color: '#10b981' },
                { dataKey: 'vendorNet', name: 'Vendor Net Earnings', color: '#f59e0b' },
              ]}
            />
            <CategoryPieChart
              data={data?.categorySales || []}
              title="Category-wise Sales Pie Chart"
              subtitle="GMV distribution across categories"
            />
            <SalesBarChart
              data={data?.categorySales || []}
              title="Category-wise Commission Bar Chart"
              subtitle="Platform commission earned per category"
              xKey="name"
              bars={[{ dataKey: 'commission', name: 'Commission Earned', color: '#4f46e5' }]}
            />
            <CommissionChart
              data={data?.revenueTrend || []}
              title="Platform Commission Trends"
            />
            <SalesBarChart
              data={data?.monthlySeries || []}
              title="Vendor & Order Growth Chart"
              subtitle="Monthly vendor onboarding & order count"
              xKey="month"
              currency={false}
              bars={[
                { dataKey: 'orders', name: 'Orders', color: '#0ea5e9' },
                { dataKey: 'vendors', name: 'Active Vendors', color: '#10b981' },
              ]}
            />
            <OrderStatusChart
              data={data?.statusCounts || []}
              title="Order, Cancellation & Fulfillment Breakdown"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <CategoryPieChart
              data={data?.paymentDistribution || []}
              title="Payment Method Distribution"
              subtitle="Online Payment vs Cash on Delivery"
              dataKey="value"
              currency={false}
            />

            <Card>
              <CardHeader>
                <CardTitle>Cancellation & Refund Snapshot</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Cancelled Orders</span>
                  <span className="font-bold text-rose-600">{kpis.cancelledOrders || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Delivered Orders</span>
                  <span className="font-bold text-emerald-600">{kpis.deliveredOrders || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Refunds Volume</span>
                  <span className="font-bold text-slate-900">{formatBDT(kpis.refundsTotal)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2">
                  <span className="text-slate-600">Cancellation Rate</span>
                  <span className="font-bold text-slate-900">
                    {kpis.totalOrders
                      ? `${Math.round(((kpis.cancelledOrders || 0) / kpis.totalOrders) * 100)}%`
                      : '0%'}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Top Performing Vendors</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-slate-100 p-0">
                {(data?.topVendors || []).slice(0, 5).map((v, idx) => (
                  <div key={v.id} className="flex items-center justify-between px-4 py-3 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">{idx + 1}. {v.name}</p>
                      <p className="text-slate-500">Commission: {formatBDT(v.commission)}</p>
                    </div>
                    <span className="font-bold">{formatBDT(v.sales)}</span>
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
