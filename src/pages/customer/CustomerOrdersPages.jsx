import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Eye, MapPin, Printer, RefreshCw, RotateCcw, ShieldAlert, Truck, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge, Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { Select } from '@/components/common/Inputs';
import { ErrorState, Skeleton } from '@/components/common/Feedback';
import { useAuth } from '@/context/AuthContext';
import { orderApi } from '@/features/orders/order.api';
import { returnApi } from '@/features/returns/return.api';
import { disputeApi } from '@/features/disputes/dispute.api';
import { queryKeys } from '@/api/queryKeys';
import { canCustomerCancelOrder, canRequestReturn, getReturnDeadline } from '@/utils/businessLogic';
import { formatBDT, formatDateTime } from '@/utils/formatters';
import { confirmWithReason, showSuccessAlert } from '@/utils/swal';
import { ORDER_STATUS, PAYMENT_STATUS } from '@/constants/orderStatus';
import { ReturnRequestModal } from '@/pages/customer/CustomerReturnsPages';
export const CustomerOrdersPage = () => {
  const {
    user
  } = useAuth();
  const [statusFilter, setStatusFilter] = useState('');
  const navigate = useNavigate();
  const qc = useQueryClient();
  const {
    data: orders = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.orders.list({
      customerId: user?.id,
      status: statusFilter
    }),
    queryFn: () => orderApi.getAllOrders({
      customerId: user.id,
      status: statusFilter
    }),
    enabled: Boolean(user?.id)
  });
  const cancelMutation = useMutation({
    mutationFn: ({
      orderId,
      reason
    }) => orderApi.cancelOrderByCustomer(orderId, reason),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: queryKeys.orders.all
      });
      qc.invalidateQueries({
        queryKey: queryKeys.products.all
      });
      showSuccessAlert('Order Cancelled', 'Your order has been cancelled and stock restored.');
    },
    onError: err => toast.error(err.message)
  });
  const handleCancel = async order => {
    const {
      confirmed,
      reason
    } = await confirmWithReason({
      title: `Cancel Order ${order.id}?`,
      text: 'Orders can only be cancelled before processing begins. Please tell us why you are cancelling.',
      inputLabel: 'Cancellation Reason',
      inputPlaceholder: 'e.g. Ordered wrong variant or changing delivery address',
      confirmText: 'Confirm Cancellation',
      danger: true
    });
    if (confirmed) {
      cancelMutation.mutate({
        orderId: order.id,
        reason
      });
    }
  };
  const columns = [{
    key: 'id',
    label: 'Order ID',
    sortable: true,
    render: row => <Link to={`/customer/orders/${row.id}`} className="font-semibold text-indigo-600 hover:underline">
          {row.id}
        </Link>
  }, {
    key: 'createdAt',
    label: 'Date',
    sortable: true,
    render: row => <span className="text-xs text-slate-600">{formatDateTime(row.createdAt)}</span>
  }, {
    key: 'suborders',
    label: 'Sellers',
    render: row => <span className="text-xs">{row.suborders?.length || 1} shipment(s)</span>
  }, {
    key: 'totalAmount',
    label: 'Total',
    sortable: true,
    render: row => <span className="font-semibold text-slate-900">{formatBDT(row.totalAmount)}</span>
  }, {
    key: 'paymentStatus',
    label: 'Payment',
    render: row => <div className="flex items-center gap-1.5">
          <StatusBadge status={row.paymentStatus} />
          <span className="text-[11px] text-slate-500">{row.paymentMethod}</span>
        </div>
  }, {
    key: 'status',
    label: 'Status',
    render: row => <StatusBadge status={row.status} />
  }, {
    key: 'actions',
    label: 'Actions',
    align: 'right',
    render: row => <div className="inline-flex items-center gap-2">
          <Button size="xs" variant="outline" leftIcon={Eye} onClick={() => navigate(`/customer/orders/${row.id}`)}>
            Details
          </Button>
          {canCustomerCancelOrder(row.status) ? <Button size="xs" variant="danger" leftIcon={XCircle} onClick={() => handleCancel(row)}>
              Cancel
            </Button> : null}
        </div>
  }];
  return <div className="space-y-5">
      <PageHeader title="My Orders" subtitle="View order details, track deliveries, download invoices, or cancel eligible orders (PENDING / CONFIRMED)." />

      <DataTable columns={columns} data={orders} loading={isLoading} searchPlaceholder="Search by Order ID..." searchKeys={['id', 'status']} filters={<Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-44 text-xs">
            <option value="">All Statuses</option>
            {Object.values(ORDER_STATUS).map(st => <option key={st} value={st}>
                {st}
              </option>)}
          </Select>} />
    </div>;
};
const TRACK_STEPS = [ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED, ORDER_STATUS.PROCESSING, ORDER_STATUS.SHIPPED, ORDER_STATUS.DELIVERED];
export const CustomerOrderDetailPage = () => {
  const {
    orderId
  } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [returnOpen, setReturnOpen] = useState(false);
  const {
    data: order,
    isLoading,
    isError,
    refetch
  } = useQuery({
    queryKey: queryKeys.orders.detail(orderId),
    queryFn: () => orderApi.getOrderById(orderId),
    enabled: Boolean(orderId)
  });
  const { data: orderReturns = [] } = useQuery({
    queryKey: queryKeys.returns.byOrder(orderId),
    queryFn: () => returnApi.getForOrder(orderId),
    enabled: Boolean(orderId)
  });
  const openReturn = orderReturns.find(
    (r) => !['RETURN_REJECTED', 'REFUNDED', 'RETURN_CANCELLED'].includes(r.status),
  );
  const eligibleForReturn = canRequestReturn(order, openReturn);
  const cancelMutation = useMutation({
    mutationFn: reason => orderApi.cancelOrderByCustomer(orderId, reason),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: queryKeys.orders.all
      });
      qc.invalidateQueries({
        queryKey: queryKeys.orders.detail(orderId)
      });
      showSuccessAlert('Order Cancelled', 'Cancellation reason recorded.');
    },
    onError: err => toast.error(err.message)
  });
  const retryMutation = useMutation({
    mutationFn: () => orderApi.retryPayment(orderId),
    onSuccess: (ord) => {
      qc.invalidateQueries({ queryKey: queryKeys.orders.detail(orderId) });
      qc.invalidateQueries({ queryKey: queryKeys.orders.all });
      if (ord.paymentStatus === PAYMENT_STATUS.PAID) {
        showSuccessAlert('Payment Successful', 'Mock gateway captured the payment.');
      } else {
        toast.error(ord.paymentError || 'Payment still failed — try again.');
      }
    },
    onError: (err) => toast.error(err.message),
  });
  const disputeMutation = useMutation({
    mutationFn: ({ suborderId, reason, description }) =>
      disputeApi.open({
        customer: user,
        orderId,
        suborderId,
        reason,
        description,
      }),
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: queryKeys.disputes.all });
      qc.invalidateQueries({ queryKey: queryKeys.orders.detail(orderId) });
      showSuccessAlert('Dispute Opened', `${d.id} — vendor earnings stay on hold.`);
    },
    onError: (err) => toast.error(err.message),
  });
  if (isLoading) return <Skeleton className="h-96 w-full" />;
  if (isError || !order) return <ErrorState title="Order not found" onRetry={refetch} />;
  const handleCancel = async () => {
    const {
      confirmed,
      reason
    } = await confirmWithReason({
      title: `Cancel Order ${order.id}?`,
      text: 'Cancellation is allowed only before processing begins. Please enter a reason.',
      inputLabel: 'Cancellation Reason',
      confirmText: 'Cancel Order'
    });
    if (confirmed) cancelMutation.mutate(reason);
  };
  const refreshReturns = () => {
    qc.invalidateQueries({ queryKey: queryKeys.returns.all });
    qc.invalidateQueries({ queryKey: queryKeys.returns.byOrder(orderId) });
    qc.invalidateQueries({ queryKey: queryKeys.orders.detail(orderId) });
  };
  return <div className="space-y-6">
      <PageHeader title={`Order ${order.id}`} subtitle={`Placed on ${formatDateTime(order.createdAt)}`} breadcrumbs={[{
      label: 'Dashboard',
      to: '/customer'
    }, {
      label: 'My Orders',
      to: '/customer/orders'
    }, {
      label: order.id
    }]} actions={<div className="flex flex-wrap gap-2 no-print">
            <Button variant="outline" size="sm" leftIcon={Printer} onClick={() => window.print()}>
              Print / Download Invoice
            </Button>
            {order.paymentStatus === PAYMENT_STATUS.FAILED ? (
              <Button
                variant="primary"
                size="sm"
                leftIcon={RefreshCw}
                loading={retryMutation.isPending}
                onClick={() => retryMutation.mutate()}
              >
                Retry Payment
              </Button>
            ) : null}
            {eligibleForReturn ? <Button variant="outline" size="sm" leftIcon={RotateCcw} onClick={() => setReturnOpen(true)}>
                Request Return
              </Button> : null}
            {openReturn ? <Button variant="secondary" size="sm" leftIcon={Eye} onClick={() => navigate(`/customer/returns/${openReturn.id}`)}>
                View Return
              </Button> : null}
            {canCustomerCancelOrder(order.status) ? <Button variant="danger" size="sm" leftIcon={XCircle} onClick={handleCancel}>
                Cancel Order
              </Button> : null}
          </div>} />

      {order.paymentStatus === PAYMENT_STATUS.FAILED ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <strong>Payment failed</strong> via {order.paymentGateway || 'gateway'}.{' '}
          {order.paymentError} Ledger: {order.paymentAccounting || 'ONLINE_GATEWAY'}.
        </div>
      ) : null}

      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
        Payment: <strong>{order.paymentMethod}</strong>
        {order.paymentGateway ? ` · ${order.paymentGateway}` : ''}
        {order.paymentAccounting ? ` · ledger ${order.paymentAccounting}` : ''}
      </div>

      {order.status === ORDER_STATUS.DELIVERED && order.deliveredAt ? <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
          Return window closes {formatDateTime(getReturnDeadline(order.deliveredAt))}
          {eligibleForReturn ? ' — you can still request a return.' : openReturn ? ` — open return: ${openReturn.id}.` : ' — window closed or not eligible.'}
        </div> : null}

      {orderReturns.length ? <Card>
          <CardHeader>
            <CardTitle subtitle="Return requests linked to this order">Returns</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {orderReturns.map((r) => (
              <Link
                key={r.id}
                to={`/customer/returns/${r.id}`}
                className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs hover:bg-slate-50"
              >
                <span className="font-semibold text-indigo-600">{r.id}</span>
                <StatusBadge status={r.status} />
                <span className="font-semibold">{formatBDT(r.refundAmount)}</span>
              </Link>
            ))}
          </CardContent>
        </Card> : null}

      <ReturnRequestModal
        open={returnOpen}
        onClose={() => setReturnOpen(false)}
        order={order}
        onSuccess={refreshReturns}
      />

      {/* Order status & info */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Order Status</p>
            <div className="mt-1.5">
              <StatusBadge status={order.status} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Payment</p>
            <div className="mt-1.5 flex items-center gap-2">
              <StatusBadge status={order.paymentStatus} />
              <span className="text-xs text-slate-600">{order.paymentMethod}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Refund Status</p>
            <div className="mt-1.5">
              <StatusBadge status={order.refundStatus} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Order Total</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{formatBDT(order.totalAmount)}</p>
          </CardContent>
        </Card>
      </div>

      {order.cancellationReason ? <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
          <strong>Cancellation Reason:</strong> {order.cancellationReason}
        </div> : null}

      {/* Track Order Progress */}
      {order.status !== ORDER_STATUS.CANCELLED ? <Card>
          <CardHeader>
            <CardTitle subtitle="Live shipment progression">Track Order</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-5 gap-2">
              {TRACK_STEPS.map((step, idx) => {
            const activeIdx = TRACK_STEPS.indexOf(order.status);
            const done = idx <= activeIdx;
            return <div key={step} className="flex flex-col items-center text-center">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${done ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                    </div>
                    <span className="mt-1.5 text-[11px] font-medium text-slate-700">{step}</span>
                  </div>;
          })}
            </div>
          </CardContent>
        </Card> : null}

      {/* Suborders & Invoice items */}
      <div className="space-y-4">
        {order.suborders?.map(sub => <Card key={sub.id}>
            <CardHeader>
              <div>
                <CardTitle subtitle={`Tracking: ${sub.trackingCode}`}>
                  {sub.sellerName} ({sub.id})
                </CardTitle>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={sub.status} />
                <Badge variant="neutral">{sub.ownerType}</Badge>
                {sub.courierProvider ? (
                  <Badge variant="info">
                    {sub.courierProvider} · {sub.courierAwb || sub.trackingCode}
                  </Badge>
                ) : null}
                {sub.hasDispute ? <Badge variant="danger">Dispute</Badge> : null}
                {[ORDER_STATUS.SHIPPED, ORDER_STATUS.DELIVERED].includes(sub.status) &&
                !sub.hasDispute ? (
                  <Button
                    size="xs"
                    variant="outline"
                    leftIcon={ShieldAlert}
                    loading={disputeMutation.isPending}
                    onClick={async () => {
                      const { confirmed, reason } = await confirmWithReason({
                        title: `Open dispute on ${sub.id}?`,
                        text: 'Freezes vendor earnings hold until admin resolves.',
                        inputLabel: 'Dispute details',
                        confirmText: 'Open Dispute',
                        danger: true,
                      });
                      if (confirmed) {
                        disputeMutation.mutate({
                          suborderId: sub.id,
                          reason: 'Customer dispute',
                          description: reason,
                        });
                      }
                    }}
                  >
                    Open Dispute
                  </Button>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Mobile Item Cards */}
              <div className="space-y-2.5 md:hidden">
                {sub.items.map(item => (
                  <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-1 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-slate-900">{item.productName}</p>
                      <span className="shrink-0 font-bold text-slate-900">{formatBDT(item.lineTotal)}</span>
                    </div>
                    <p className="text-slate-500">
                      {item.variant} · {formatBDT(item.unitPrice)} × {item.quantity}
                    </p>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-500">
                      <th className="py-2">Product</th>
                      <th className="py-2">Variant</th>
                      <th className="py-2">Unit Price</th>
                      <th className="py-2">Qty</th>
                      <th className="py-2 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sub.items.map(item => <tr key={item.id}>
                        <td className="py-2.5 font-medium text-slate-900">{item.productName}</td>
                        <td className="py-2.5 text-slate-500">{item.variant}</td>
                        <td className="py-2.5">{formatBDT(item.unitPrice)}</td>
                        <td className="py-2.5">{item.quantity}</td>
                        <td className="py-2.5 text-right font-semibold">{formatBDT(item.lineTotal)}</td>
                      </tr>)}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-xs">
                <span className="text-slate-500 flex items-center gap-1">
                  <Truck className="h-3.5 w-3.5" /> Delivery: {sub.shippingAddress}
                </span>
                <span className="font-bold text-slate-900">Suborder Total: {formatBDT(sub.subtotal)}</span>
              </div>
            </CardContent>
          </Card>)}
      </div>

      {/* Delivery & Invoice Summary */}
      <Card>
        <CardContent className="p-5 flex flex-wrap justify-between gap-4 text-sm">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" /> Shipping To
            </p>
            <p className="font-semibold text-slate-900">{order.shippingAddress?.recipientName}</p>
            <p className="text-xs text-slate-600">{order.shippingAddress?.phone}</p>
            <p className="text-xs text-slate-600">
              {order.shippingAddress?.addressLine}, {order.shippingAddress?.area},{' '}
              {order.shippingAddress?.city}
            </p>
          </div>
          <div className="min-w-[220px] space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Items Subtotal</span>
              <span>{formatBDT(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Shipping Fee</span>
              <span>{order.shippingFee === 0 ? 'Free' : formatBDT(order.shippingFee)}</span>
            </div>
            {order.discountTotal > 0 ? <div className="flex justify-between text-emerald-600">
                <span>Coupon Discount</span>
                <span>-{formatBDT(order.discountTotal)}</span>
              </div> : null}
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
              <span>Grand Total</span>
              <span>{formatBDT(order.totalAmount)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>;
};
