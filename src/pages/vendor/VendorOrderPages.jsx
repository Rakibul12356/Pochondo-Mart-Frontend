import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { DataTable } from '@/components/tables/DataTable';
import { Badge, StatusBadge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { Select } from '@/components/common/Inputs';
import { ErrorState, Skeleton } from '@/components/common/Feedback';
import { useAuth } from '@/context/AuthContext';
import { orderApi } from '@/features/orders/order.api';
import { queryKeys } from '@/api/queryKeys';
import { COURIER_PROVIDERS, ORDER_STATUS } from '@/constants/orderStatus';
import { getAllowedNextStatuses } from '@/utils/businessLogic';
import { formatBDT, formatDateTime } from '@/utils/formatters';
import { confirmAction, confirmWithReason } from '@/utils/swal';
export const VendorOrdersPage = () => {
  const {
    user
  } = useAuth();
  const vendorId = user?.vendorId || user?.vendorProfile?.id;
  const [statusFilter, setStatusFilter] = useState('');
  const navigate = useNavigate();
  const {
    data: suborders = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.orders.suborders({
      vendorId,
      status: statusFilter
    }),
    queryFn: () => orderApi.getSuborders({
      vendorId,
      status: statusFilter
    }),
    enabled: Boolean(vendorId)
  });
  const columns = [{
    key: 'id',
    label: 'Suborder ID',
    sortable: true,
    render: r => <Link to={`/vendor/orders/${r.id}`} className="font-semibold text-indigo-600 hover:underline">
          {r.id}
        </Link>
  }, {
    key: 'parentOrderId',
    label: 'Parent Order',
    sortable: true
  }, {
    key: 'customerName',
    label: 'Customer',
    render: r => <div>
          <p className="font-medium text-slate-900">{r.customerName}</p>
          <p className="text-[11px] text-slate-500">{r.shippingCity}</p>
        </div>
  }, {
    key: 'subtotal',
    label: 'Sales',
    sortable: true,
    render: r => formatBDT(r.subtotal)
  }, {
    key: 'vendorEarnings',
    label: 'Your Earnings',
    sortable: true,
    render: r => <span className="font-semibold text-emerald-700">{formatBDT(r.vendorEarnings)}</span>
  }, {
    key: 'status',
    label: 'Status',
    render: r => <StatusBadge status={r.status} />
  }, {
    key: 'actions',
    label: 'Action',
    align: 'right',
    render: r => <Button size="xs" variant="outline" leftIcon={Eye} onClick={() => navigate(`/vendor/orders/${r.id}`)}>
          Manage
        </Button>
  }];
  return <div className="space-y-5">
      <PageHeader title="Vendor Orders" subtitle="Manage only your store's suborders and advance fulfillment status." />
      <DataTable columns={columns} data={suborders} loading={isLoading} searchPlaceholder="Search suborder, parent order, customer..." searchKeys={['id', 'parentOrderId', 'customerName', 'shippingCity']} filters={<Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-44 text-xs">
            <option value="">All Statuses</option>
            {Object.values(ORDER_STATUS).map(s => <option key={s} value={s}>
                {s}
              </option>)}
          </Select>} />
    </div>;
};
export const VendorOrderDetailPage = () => {
  const {
    orderId: suborderId
  } = useParams();
  const qc = useQueryClient();
  const {
    data: suborder,
    isLoading,
    isError,
    refetch
  } = useQuery({
    queryKey: queryKeys.orders.suborderDetail(suborderId),
    queryFn: () => orderApi.getSuborderById(suborderId),
    enabled: Boolean(suborderId)
  });
  const [courierProvider, setCourierProvider] = useState('Pathao');
  const statusMutation = useMutation({
    mutationFn: ({
      nextStatus,
      reason
    }) => orderApi.updateSuborderStatus(suborderId, nextStatus, reason),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: queryKeys.orders.all
      });
      qc.invalidateQueries({
        queryKey: queryKeys.orders.suborderDetail(suborderId)
      });
      qc.invalidateQueries({
        queryKey: queryKeys.wallets.all
      });
      toast.success('Order status updated!');
    },
    onError: err => toast.error(err.message)
  });
  const courierMutation = useMutation({
    mutationFn: () =>
      orderApi.assignCourier(suborderId, { courierProvider }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.orders.suborderDetail(suborderId) });
      toast.success('Courier assigned (mock logistics)');
    },
    onError: (err) => toast.error(err.message),
  });
  if (isLoading) return <Skeleton className="h-80 w-full" />;
  if (isError || !suborder) return <ErrorState title="Suborder not found" onRetry={refetch} />;
  const allowedNext = getAllowedNextStatuses(suborder.status);
  const handleTransition = async nextStatus => {
    if (nextStatus === ORDER_STATUS.CANCELLED) {
      const {
        confirmed,
        reason
      } = await confirmWithReason({
        title: `Cancel Suborder ${suborder.id}?`,
        inputLabel: 'Cancellation Reason',
        confirmText: 'Cancel Suborder'
      });
      if (confirmed) statusMutation.mutate({
        nextStatus,
        reason
      });
      return;
    }
    if (nextStatus === ORDER_STATUS.SHIPPED && !suborder.courierProvider) {
      toast.error('Assign a courier first (Pathao / RedX / Steadfast / Platform Fleet).');
      return;
    }
    const ok = await confirmAction({
      title: `Move to ${nextStatus}?`,
      text: nextStatus === ORDER_STATUS.DELIVERED ? 'Marking as DELIVERED starts the 72-hour hold period for your earnings.' : `Confirm updating ${suborder.id} status to ${nextStatus}.`,
      confirmText: `Mark ${nextStatus}`
    });
    if (ok) statusMutation.mutate({
      nextStatus
    });
  };
  return <div className="space-y-6">
      <PageHeader title={`Suborder ${suborder.id}`} subtitle={`Parent Order: ${suborder.parentOrderId} • Placed ${formatDateTime(suborder.createdAt)}`} breadcrumbs={[{
      label: 'Vendor',
      to: '/vendor'
    }, {
      label: 'Orders',
      to: '/vendor/orders'
    }, {
      label: suborder.id
    }]} actions={<div className="flex flex-wrap gap-2">
            {allowedNext.map(next => <Button key={next} size="sm" variant={next === ORDER_STATUS.CANCELLED ? 'danger' : 'primary'} onClick={() => handleTransition(next)} loading={statusMutation.isPending}>
                {next === ORDER_STATUS.CONFIRMED ? 'Confirm Order' : next === ORDER_STATUS.PROCESSING ? 'Start Processing' : next === ORDER_STATUS.SHIPPED ? 'Mark as Shipped' : next === ORDER_STATUS.DELIVERED ? 'Mark Delivered' : 'Cancel Order'}
              </Button>)}
          </div>} />

      {suborder.cancellationReason ? <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
          <strong>Cancellation Reason:</strong> {suborder.cancellationReason}
        </div> : null}

      {suborder.vendorSuspendedHold ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          Store is suspended — fulfillment is on hold until admin reactivates your account.
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle subtitle="Mock logistics only — Pathao / RedX / Steadfast real API later">
            Courier assignment
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          {suborder.courierProvider ? (
            <Badge variant="info">
              {suborder.courierProvider} · AWB {suborder.courierAwb || suborder.trackingCode}
            </Badge>
          ) : (
            <>
              <Select
                value={courierProvider}
                onChange={(e) => setCourierProvider(e.target.value)}
                className="w-48 text-xs"
              >
                {COURIER_PROVIDERS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
              <Button
                size="sm"
                leftIcon={Truck}
                loading={courierMutation.isPending}
                onClick={() => courierMutation.mutate()}
                disabled={['DELIVERED', 'CANCELLED'].includes(suborder.status)}
              >
                Assign Courier
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Fulfillment Status</p>
            <div className="mt-1.5"><StatusBadge status={suborder.status} /></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Order Sales</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{formatBDT(suborder.subtotal)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Platform Commission Snapshot</p>
            <p className="mt-1 text-lg font-bold text-amber-600">{formatBDT(suborder.commissionAmount)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Net Vendor Earnings</p>
            <p className="mt-1 text-lg font-bold text-emerald-600">{formatBDT(suborder.vendorEarnings)}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle subtitle="Commission rates are locked as snapshots at checkout">
              Purchased Items
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {/* Mobile Cards */}
            <div className="space-y-2.5 bg-slate-50/60 p-3.5 md:hidden">
              {suborder.items.map(item => (
                <div key={item.id} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                    <p className="font-semibold text-slate-900">
                      {item.productName} <span className="font-normal text-slate-400">({item.variant})</span>
                    </p>
                    <span className="shrink-0 font-bold text-emerald-700">{formatBDT(item.vendorEarnings)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Qty × Line Total</span>
                    <span>{item.quantity} × {formatBDT(item.lineTotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Commission ({item.commissionRateSnapshot}%)</span>
                    <span className="text-amber-600">{formatBDT(item.commissionAmount)}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Qty</th>
                    <th className="px-4 py-3">Line Total</th>
                    <th className="px-4 py-3">Comm. Rate</th>
                    <th className="px-4 py-3">Commission</th>
                    <th className="px-4 py-3 text-right">Vendor Earning</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {suborder.items.map(item => <tr key={item.id}>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {item.productName} <span className="text-slate-400">({item.variant})</span>
                      </td>
                      <td className="px-4 py-3">{item.quantity}</td>
                      <td className="px-4 py-3">{formatBDT(item.lineTotal)}</td>
                      <td className="px-4 py-3">{item.commissionRateSnapshot}%</td>
                      <td className="px-4 py-3 text-amber-600">{formatBDT(item.commissionAmount)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                        {formatBDT(item.vendorEarnings)}
                      </td>
                    </tr>)}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Customer Delivery Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-slate-600">
            <p className="text-sm font-semibold text-slate-900">{suborder.customerName}</p>
            <p>Phone: {suborder.customerPhone}</p>
            <p>City: {suborder.shippingCity}</p>
            <p>Address: {suborder.shippingAddress}</p>
            <p className="pt-2 flex items-center gap-1.5 text-indigo-600 font-medium">
              <Truck className="h-4 w-4" /> Tracking: {suborder.trackingCode}
            </p>
            <div className="pt-2 flex items-center gap-2">
              <span>Payment:</span>
              <StatusBadge status={suborder.paymentStatus} />
              <span>({suborder.paymentMethod})</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>;
};
