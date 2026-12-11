import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Eye, ShieldOff, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { StatCard, StatCardGrid } from '@/components/dashboard/StatCard';
import { Select } from '@/components/common/Inputs';
import { ErrorState, Skeleton } from '@/components/common/Feedback';
import { vendorApi } from '@/features/vendors/vendor.api';
import { productApi } from '@/features/products/product.api';
import { reportApi } from '@/features/reports/report.api';
import { queryKeys } from '@/api/queryKeys';
import { VENDOR_STATUS } from '@/constants/orderStatus';
import { formatBDT, formatDate } from '@/utils/formatters';
import { confirmAction, confirmWithReason, showSuccessAlert } from '@/utils/swal';
export const AdminVendorsPage = ({
  basePath = '/admin'
}) => {
  const [statusFilter, setStatusFilter] = useState('');
  const navigate = useNavigate();
  const qc = useQueryClient();
  const {
    data: vendors = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.vendors.list({
      status: statusFilter
    }),
    queryFn: () => vendorApi.getAll({
      status: statusFilter
    })
  });
  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
      reason
    }) => vendorApi.updateStatus(id, status, reason),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({
        queryKey: queryKeys.vendors.all
      });
      showSuccessAlert('Vendor Updated', `Vendor status updated to ${vars.status}.`);
    },
    onError: err => toast.error(err.message)
  });
  const handleAction = async (vendor, nextStatus) => {
    if (nextStatus === VENDOR_STATUS.REJECTED || nextStatus === VENDOR_STATUS.SUSPENDED) {
      const {
        confirmed,
        reason
      } = await confirmWithReason({
        title: `${nextStatus === VENDOR_STATUS.REJECTED ? 'Reject' : 'Suspend'} ${vendor.storeName}?`,
        inputLabel: 'Reason',
        confirmText: nextStatus === VENDOR_STATUS.REJECTED ? 'Reject Vendor' : 'Suspend Vendor'
      });
      if (confirmed) statusMutation.mutate({
        id: vendor.id,
        status: nextStatus,
        reason
      });
      return;
    }
    const ok = await confirmAction({
      title: `${nextStatus === VENDOR_STATUS.APPROVED ? 'Approve' : 'Reactivate'} ${vendor.storeName}?`,
      text: 'This vendor will be allowed to publish and manage store products.',
      confirmText: nextStatus === VENDOR_STATUS.APPROVED ? 'Approve Vendor' : 'Reactivate'
    });
    if (ok) statusMutation.mutate({
      id: vendor.id,
      status: nextStatus
    });
  };
  const columns = [{
    key: 'storeName',
    label: 'Store & Owner',
    sortable: true,
    render: r => <div>
          <p className="font-semibold text-slate-900">{r.storeName}</p>
          <p className="text-[11px] text-slate-500">{r.ownerName} • {r.city}</p>
        </div>
  }, {
    key: 'productCount',
    label: 'Products',
    sortable: true
  }, {
    key: 'totalSales',
    label: 'Total Sales',
    sortable: true,
    render: r => formatBDT(r.totalSales)
  }, {
    key: 'totalEarnings',
    label: 'Earnings',
    sortable: true,
    render: r => formatBDT(r.totalEarnings)
  }, {
    key: 'status',
    label: 'Status',
    render: r => <StatusBadge status={r.status} />
  }, {
    key: 'actions',
    label: 'Actions',
    align: 'right',
    render: r => <div className="inline-flex flex-wrap justify-end gap-1.5">
          <Button size="xs" variant="outline" leftIcon={Eye} onClick={() => navigate(`${basePath}/vendors/${r.id}`)}>
            Details
          </Button>
          {r.status === VENDOR_STATUS.PENDING ? <>
              <Button size="xs" variant="success" leftIcon={Check} onClick={() => handleAction(r, VENDOR_STATUS.APPROVED)}>
                Approve
              </Button>
              <Button size="xs" variant="danger" leftIcon={X} onClick={() => handleAction(r, VENDOR_STATUS.REJECTED)}>
                Reject
              </Button>
            </> : r.status === VENDOR_STATUS.APPROVED ? <Button size="xs" variant="danger" leftIcon={ShieldOff} onClick={() => handleAction(r, VENDOR_STATUS.SUSPENDED)}>
              Suspend
            </Button> : <Button size="xs" variant="success" leftIcon={Check} onClick={() => handleAction(r, VENDOR_STATUS.APPROVED)}>
              Reactivate
            </Button>}
        </div>
  }];
  return <div className="space-y-5">
      <PageHeader title="Vendor Management" subtitle="Review applications, approve stores, suspend non-compliant vendors, and inspect earnings." />
      <DataTable columns={columns} data={vendors} loading={isLoading} searchPlaceholder="Search store, owner, city..." searchKeys={['storeName', 'ownerName', 'city', 'email']} filters={<Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-40 text-xs">
            <option value="">All Statuses</option>
            {Object.values(VENDOR_STATUS).map(s => <option key={s} value={s}>{s}</option>)}
          </Select>} />
    </div>;
};
export const AdminVendorDetailPage = ({
  basePath = '/admin'
}) => {
  const {
    vendorId
  } = useParams();
  const {
    data: vendor,
    isLoading,
    isError
  } = useQuery({
    queryKey: queryKeys.vendors.detail(vendorId),
    queryFn: () => vendorApi.getById(vendorId),
    enabled: Boolean(vendorId)
  });
  const {
    data: products = []
  } = useQuery({
    queryKey: queryKeys.products.list({
      vendorId
    }),
    queryFn: () => productApi.getAll({
      vendorId
    }),
    enabled: Boolean(vendorId)
  });
  const {
    data: reports = []
  } = useQuery({
    queryKey: queryKeys.reports.list({
      reporterId: vendor?.userId
    }),
    queryFn: () => reportApi.getAll({
      reporterId: vendor.userId
    }),
    enabled: Boolean(vendor?.userId)
  });
  if (isLoading) return <Skeleton className="h-72 w-full" />;
  if (isError || !vendor) return <ErrorState title="Vendor not found" />;
  return <div className="space-y-6">
      <PageHeader title={vendor.storeName} subtitle={`Owner: ${vendor.ownerName} • ${vendor.email} • Joined ${formatDate(vendor.joinedAt)}`} breadcrumbs={[{
      label: 'Vendors',
      to: `${basePath}/vendors`
    }, {
      label: vendor.storeName
    }]} actions={<StatusBadge status={vendor.status} />} />

      <StatCardGrid cols={4}>
        <StatCard title="Total Sales" value={formatBDT(vendor.totalSales)} tone="indigo" />
        <StatCard title="Vendor Earnings" value={formatBDT(vendor.totalEarnings)} tone="emerald" />
        <StatCard title="Available Balance" value={formatBDT(vendor.availableBalance)} tone="sky" />
        <StatCard title="Hold Balance (72h)" value={formatBDT(vendor.holdBalance)} tone="amber" />
      </StatCardGrid>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Store Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-slate-600">
            <p><strong>City:</strong> {vendor.city}</p>
            <p><strong>Address:</strong> {vendor.address}</p>
            <p><strong>Trade License:</strong> {vendor.tradeLicense}</p>
            <p><strong>Description:</strong> {vendor.description}</p>
            <p><strong>Payout Account:</strong> {vendor.payoutInfo?.method} — {vendor.payoutInfo?.accountNumber}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Vendor Reports ({reports.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {reports.length === 0 ? <p className="text-slate-500">No reports filed by this vendor.</p> : reports.map(r => <div key={r.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5">
                  <span className="font-medium text-slate-800">{r.subject}</span>
                  <StatusBadge status={r.status} />
                </div>)}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Vendor Products ({products.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {/* Mobile Cards */}
          <div className="space-y-2.5 bg-slate-50/60 p-3.5 md:hidden">
            {products.map(p => (
              <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5 text-xs">
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                  <div>
                    <p className="font-semibold text-slate-900">{p.name}</p>
                    <p className="text-[11px] text-slate-400">SKU: {p.sku}</p>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Price</span>
                  <span className="font-semibold text-slate-900">{formatBDT(p.effectivePrice)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Stock</span>
                  <span>{p.stock}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-slate-500">
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map(p => <tr key={p.id}>
                    <td className="px-4 py-3">{p.sku}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{p.name}</td>
                    <td className="px-4 py-3">{formatBDT(p.effectivePrice)}</td>
                    <td className="px-4 py-3">{p.stock}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  </tr>)}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>;
};
