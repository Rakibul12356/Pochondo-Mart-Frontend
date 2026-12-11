import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowDownLeft, ArrowUpRight, Landmark, Percent, Wallet } from 'lucide-react';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { StatCard, StatCardGrid } from '@/components/dashboard/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { DataTable } from '@/components/tables/DataTable';
import { Badge, StatusBadge } from '@/components/common/Badge';
import { analyticsApi } from '@/features/analytics/analytics.api';
import { walletApi } from '@/features/wallets/wallet.api';
import { vendorApi } from '@/features/vendors/vendor.api';
import { queryKeys } from '@/api/queryKeys';
import { formatBDT, formatDateTime } from '@/utils/formatters';
export const SuperAdminFinancialOverviewPage = () => {
  const {
    data
  } = useQuery({
    queryKey: queryKeys.analytics.dashboard('super-admin-fin', {}),
    queryFn: () => analyticsApi.getPlatformAnalytics({})
  });
  const kpis = data?.kpis || {};
  const netPlatformIncome = kpis.netPlatformIncome || 0;
  return <div className="space-y-6">
      <PageHeader title="Platform Financial Overview" subtitle="Strict separation between Gross Marketplace Sales (GMV) and actual Platform Income." />

      <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-xs text-indigo-900">
        <AlertCircle className="h-5 w-5 shrink-0 text-indigo-600" />
        <div>
          <p className="font-semibold">Accounting Separation Rule</p>
          <p className="mt-0.5">
            Gross Marketplace Sales ({formatBDT(kpis.grossMarketplaceSales)}) represents total buyer checkout volume and is <strong>not</strong> platform profit. Platform Income consists exclusively of Platform-Owned Product Sales + Category-Based Vendor Commission − Platform Expenses.
          </p>
        </div>
      </div>

      <StatCardGrid cols={3}>
        <StatCard title="Platform-Owned Product Sales" value={formatBDT(kpis.platformProductRevenue)} icon={Landmark} tone="indigo" subtitle="100% platform revenue" />
        <StatCard title="Category-Based Vendor Commission" value={formatBDT(kpis.platformCommissionRevenue)} icon={Percent} tone="emerald" subtitle="Snapshot rates on vendor items" />
        <StatCard title="Total Platform Gross Revenue" value={formatBDT(kpis.totalPlatformRevenue)} icon={Landmark} tone="emerald" />
        <StatCard title="Platform Operating Expenses" value={formatBDT(kpis.platformExpenses)} icon={ArrowUpRight} tone="rose" subtitle="Monthly hosting, support & logistics" />
        <StatCard title="Refunds Issued" value={formatBDT(kpis.refundsTotal)} icon={ArrowUpRight} tone="amber" subtitle="Cancelled prepaid orders" />
        <StatCard title="Net Platform Income" value={formatBDT(netPlatformIncome)} icon={Wallet} tone="indigo" subtitle="Revenue minus expenses" />
      </StatCardGrid>

      <Card>
        <CardHeader>
          <CardTitle subtitle="Breakdown of marketplace funds">Financial Reconciliation Statement</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-sm">
          <div className="flex justify-between py-1.5 border-b border-slate-100">
            <span className="text-slate-600">Gross Marketplace Sales (GMV)</span>
            <span className="font-semibold text-slate-900">{formatBDT(kpis.grossMarketplaceSales)}</span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-slate-100">
            <span className="text-slate-600">Less: Vendor Net Earnings Payable</span>
            <span className="font-semibold text-slate-700">-{formatBDT(kpis.totalVendorEarnings)}</span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-slate-100">
            <span className="text-slate-600">Platform Revenue (Own Products + Commission)</span>
            <span className="font-semibold text-indigo-700">{formatBDT(kpis.totalPlatformRevenue)}</span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-slate-100">
            <span className="text-slate-600">Less: Platform Expenses</span>
            <span className="font-semibold text-rose-600">-{formatBDT(kpis.platformExpenses)}</span>
          </div>
          <div className="flex justify-between pt-2 text-base font-bold text-slate-900">
            <span>Net Platform Income</span>
            <span className="text-emerald-700">{formatBDT(netPlatformIncome)}</span>
          </div>
        </CardContent>
      </Card>
    </div>;
};
export const SuperAdminTransactionsPage = () => {
  const {
    data: transactions = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.wallets.transactions({}),
    queryFn: () => walletApi.getAllTransactions()
  });
  const columns = [{
    key: 'createdAt',
    label: 'Date',
    sortable: true,
    render: r => formatDateTime(r.createdAt)
  }, {
    key: 'vendorName',
    label: 'Vendor',
    sortable: true
  }, {
    key: 'type',
    label: 'Type',
    render: r => <Badge variant={r.direction === 'CREDIT' ? 'success' : 'warning'}>
          {r.direction === 'CREDIT' ? <ArrowDownLeft className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}
          {r.type}
        </Badge>
  }, {
    key: 'description',
    label: 'Description'
  }, {
    key: 'amount',
    label: 'Amount',
    align: 'right',
    sortable: true,
    render: r => <span className={`font-bold ${r.direction === 'CREDIT' ? 'text-emerald-600' : 'text-rose-600'}`}>
          {formatBDT(r.amount)}
        </span>
  }];
  return <div className="space-y-5">
      <PageHeader title="Platform Wallet Transactions" subtitle="All vendor hold-release credits and withdrawal payout debits." />
      <DataTable columns={columns} data={transactions} loading={isLoading} searchKeys={['vendorName', 'description', 'type']} />
    </div>;
};
export const SuperAdminVendorWalletsPage = () => {
  const {
    data: vendors = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.vendors.all,
    queryFn: () => vendorApi.getAll()
  });
  const columns = [{
    key: 'storeName',
    label: 'Vendor Store',
    sortable: true
  }, {
    key: 'status',
    label: 'Status',
    render: r => <StatusBadge status={r.status} />
  }, {
    key: 'totalEarnings',
    label: 'Total Earnings',
    sortable: true,
    render: r => formatBDT(r.totalEarnings)
  }, {
    key: 'availableBalance',
    label: 'Available Balance',
    sortable: true,
    render: r => <span className="font-semibold text-emerald-700">{formatBDT(r.availableBalance)}</span>
  }, {
    key: 'holdBalance',
    label: 'Hold Balance (72h)',
    sortable: true,
    render: r => <span className="font-semibold text-amber-600">{formatBDT(r.holdBalance)}</span>
  }, {
    key: 'totalWithdrawn',
    label: 'Withdrawn',
    sortable: true,
    render: r => formatBDT(r.totalWithdrawn)
  }, {
    key: 'totalPlatformCommission',
    label: 'Commission Paid',
    sortable: true,
    render: r => formatBDT(r.totalPlatformCommission)
  }];
  return <div className="space-y-5">
      <PageHeader title="Vendor Wallets Overview" subtitle="Live breakdown of vendor balances, 72-hour holds, and payouts." />
      <DataTable columns={columns} data={vendors} loading={isLoading} searchKeys={['storeName', 'ownerName']} />
    </div>;
};
