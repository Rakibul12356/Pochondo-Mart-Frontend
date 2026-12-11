import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, Eye, MessageSquare, ShieldAlert, Truck, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { DataTable } from '@/components/tables/DataTable';
import { Badge, StatusBadge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { Select, Textarea } from '@/components/common/Inputs';
import { Modal } from '@/components/common/Modal';
import { ErrorState, Skeleton } from '@/components/common/Feedback';
import { RatingStars } from '@/components/ecommerce/EcommerceComponents';
import { orderApi } from '@/features/orders/order.api';
import { reportApi } from '@/features/reports/report.api';
import { withdrawalApi } from '@/features/withdrawals/withdrawal.api';
import { reviewApi } from '@/features/reviews/review.api';
import { disputeApi } from '@/features/disputes/dispute.api';
import { queryKeys } from '@/api/queryKeys';
import { COURIER_PROVIDERS, DISPUTE_STATUS, ORDER_STATUS, REPORT_CATEGORIES, REPORT_STATUS, WITHDRAWAL_STATUS } from '@/constants/orderStatus';
import { canCustomerCancelOrder, getAllowedNextStatuses } from '@/utils/businessLogic';
import { formatBDT, formatDate, formatDateTime } from '@/utils/formatters';
import { confirmAction, confirmWithReason, showSuccessAlert } from '@/utils/swal';
import { useAuth } from '@/context/AuthContext';
export const AdminOrdersPage = ({
  basePath = '/admin'
}) => {
  const [statusFilter, setStatusFilter] = useState('');
  const navigate = useNavigate();
  const {
    data: orders = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.orders.list({
      status: statusFilter
    }),
    queryFn: () => orderApi.getAllOrders({
      status: statusFilter
    })
  });
  const columns = [{
    key: 'id',
    label: 'Order ID',
    sortable: true,
    render: r => <Link to={`${basePath}/orders/${r.id}`} className="font-semibold text-indigo-600 hover:underline">
          {r.id}
        </Link>
  }, {
    key: 'customerName',
    label: 'Customer',
    sortable: true,
    render: r => <div>
          <p className="font-medium text-slate-900">{r.customerName}</p>
          <p className="text-[11px] text-slate-500">{r.customerPhone}</p>
        </div>
  }, {
    key: 'suborders',
    label: 'Suborders',
    render: r => <Badge variant="neutral">{r.suborders?.length || 1} split</Badge>
  }, {
    key: 'totalAmount',
    label: 'Total',
    sortable: true,
    render: r => <span className="font-semibold">{formatBDT(r.totalAmount)}</span>
  }, {
    key: 'paymentStatus',
    label: 'Payment',
    render: r => <div className="flex items-center gap-1.5">
          <StatusBadge status={r.paymentStatus} />
          <span className="text-[11px] text-slate-500">{r.paymentMethod}</span>
        </div>
  }, {
    key: 'status',
    label: 'Status',
    render: r => <StatusBadge status={r.status} />
  }, {
    key: 'actions',
    label: 'Action',
    align: 'right',
    render: r => <Button size="xs" variant="outline" leftIcon={Eye} onClick={() => navigate(`${basePath}/orders/${r.id}`)}>
          Inspect
        </Button>
  }];
  return <div className="space-y-5">
      <PageHeader title="Orders & Suborders" subtitle="Inspect parent orders, vendor suborder splits, cancellations, and disputes." />
      <DataTable columns={columns} data={orders} loading={isLoading} searchPlaceholder="Search by Order ID or customer..." searchKeys={['id', 'customerName', 'customerPhone']} filters={<Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-44 text-xs">
            <option value="">All Statuses</option>
            {Object.values(ORDER_STATUS).map(s => <option key={s} value={s}>{s}</option>)}
          </Select>} />
    </div>;
};
export const AdminOrderDetailPage = ({
  basePath = '/admin'
}) => {
  const {
    orderId
  } = useParams();
  const qc = useQueryClient();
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
  const handleCancelOrder = async () => {
    const {
      confirmed,
      reason
    } = await confirmWithReason({
      title: `Cancel Order ${order.id}?`,
      inputLabel: 'Admin Cancellation Reason',
      confirmText: 'Cancel Order'
    });
    if (confirmed) {
      await orderApi.cancelOrderByCustomer(order.id, reason);
      qc.invalidateQueries({
        queryKey: queryKeys.orders.all
      });
      qc.invalidateQueries({
        queryKey: queryKeys.orders.detail(orderId)
      });
      showSuccessAlert('Order Cancelled', 'Order cancelled and stock restored.');
    }
  };
  const handleToggleDispute = async sub => {
    const next = !sub.hasDispute;
    const ok = await confirmAction({
      title: next ? `Flag Dispute on ${sub.id}?` : `Resolve Dispute on ${sub.id}?`,
      text: next ? 'Flagging a dispute blocks 72-hour hold release for this vendor suborder.' : 'Resolving the dispute allows eligible 72h hold funds to be released.',
      confirmText: next ? 'Flag Dispute' : 'Resolve Dispute',
      danger: next
    });
    if (ok) {
      await orderApi.toggleSuborderDispute(sub.id, next);
      qc.invalidateQueries({
        queryKey: queryKeys.orders.detail(orderId)
      });
      qc.invalidateQueries({
        queryKey: queryKeys.wallets.all
      });
      toast.success(next ? 'Dispute flagged on suborder' : 'Dispute cleared');
    }
  };
  if (isLoading) return <Skeleton className="h-80 w-full" />;
  if (isError || !order) return <ErrorState title="Order not found" onRetry={refetch} />;
  return <div className="space-y-6">
      <PageHeader title={`Parent Order ${order.id}`} subtitle={`Customer: ${order.customerName} (${order.customerPhone}) • ${formatDateTime(order.createdAt)}`} breadcrumbs={[{
      label: 'Orders',
      to: `${basePath}/orders`
    }, {
      label: order.id
    }]} actions={canCustomerCancelOrder(order.status) ? <Button size="sm" variant="danger" leftIcon={XCircle} onClick={handleCancelOrder}>
              Cancel Eligible Order
            </Button> : null} />

      {order.cancellationReason ? <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
          <strong>Cancellation Reason:</strong> {order.cancellationReason}
        </div> : null}

      <div className="grid gap-4 sm:grid-cols-4">
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Order Status</p><div className="mt-1.5"><StatusBadge status={order.status} /></div></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Payment</p><div className="mt-1.5"><StatusBadge status={order.paymentStatus} /></div></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Refund Status</p><div className="mt-1.5"><StatusBadge status={order.refundStatus} /></div></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Grand Total</p><p className="mt-1 text-lg font-bold">{formatBDT(order.totalAmount)}</p></CardContent></Card>
      </div>

      <div className="space-y-4">
        {order.suborders?.map(sub => <Card key={sub.id}>
            <CardHeader>
              <CardTitle subtitle={`Owner: ${sub.ownerType} • Subtotal: ${formatBDT(sub.subtotal)} • Commission: ${formatBDT(sub.commissionAmount)} • Vendor Earning: ${formatBDT(sub.vendorEarnings)}`}>
                {sub.id} — {sub.sellerName}
              </CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={sub.status} />
                {sub.courierProvider ? (
                  <Badge variant="info">
                    {sub.courierProvider} · {sub.courierAwb || sub.trackingCode}
                  </Badge>
                ) : null}
                {sub.paymentAccounting ? (
                  <Badge variant="neutral">{sub.paymentAccounting}</Badge>
                ) : null}
                {sub.ownerType === 'VENDOR' ? <Button size="xs" variant={sub.hasDispute ? 'success' : 'outline'} leftIcon={ShieldAlert} onClick={() => handleToggleDispute(sub)}>
                    {sub.hasDispute ? 'Clear Dispute' : 'Flag Dispute'}
                  </Button> : null}
                {!sub.courierProvider &&
                ![ORDER_STATUS.DELIVERED, ORDER_STATUS.CANCELLED].includes(sub.status) ? (
                  <Button
                    size="xs"
                    variant="outline"
                    leftIcon={Truck}
                    onClick={async () => {
                      try {
                        await orderApi.assignCourier(sub.id, { courierProvider: 'Platform Fleet' });
                        qc.invalidateQueries({ queryKey: queryKeys.orders.detail(orderId) });
                        toast.success('Assigned Platform Fleet (mock)');
                      } catch (err) {
                        toast.error(err.message);
                      }
                    }}
                  >
                    Assign Courier
                  </Button>
                ) : null}
                {getAllowedNextStatuses(sub.status).map((next) => (
                  <Button
                    key={next}
                    size="xs"
                    variant={next === ORDER_STATUS.CANCELLED ? 'danger' : 'primary'}
                    onClick={async () => {
                      try {
                        if (next === ORDER_STATUS.SHIPPED && !sub.courierProvider) {
                          toast.error('Assign courier first');
                          return;
                        }
                        const ok = await confirmAction({
                          title: `Mark ${sub.id} as ${next}?`,
                          confirmText: next,
                        });
                        if (!ok) return;
                        await orderApi.updateSuborderStatus(sub.id, next);
                        qc.invalidateQueries({ queryKey: queryKeys.orders.detail(orderId) });
                        qc.invalidateQueries({ queryKey: queryKeys.orders.all });
                        toast.success(`Updated to ${next}`);
                      } catch (err) {
                        toast.error(err.message);
                      }
                    }}
                  >
                    {next}
                  </Button>
                ))}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {/* Mobile Cards */}
              <div className="space-y-2.5 bg-slate-50/60 p-3.5 md:hidden">
                {sub.items.map(i => (
                  <div key={i.id} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5 text-xs">
                    <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                      <p className="font-semibold text-slate-900">{i.productName}</p>
                      <span className="shrink-0 font-bold text-slate-900">{formatBDT(i.lineTotal)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Quantity</span>
                      <span>{i.quantity}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Comm. Snapshot</span>
                      <span>{i.commissionRateSnapshot}%</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Platform Revenue</span>
                      <span className="font-medium text-indigo-700">{formatBDT(i.platformRevenue)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Vendor Earning</span>
                      <span className="font-semibold text-emerald-700">{formatBDT(i.vendorEarnings)}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50 text-slate-500">
                      <th className="px-4 py-2.5">Product</th>
                      <th className="px-4 py-2.5">Qty</th>
                      <th className="px-4 py-2.5">Line Total</th>
                      <th className="px-4 py-2.5">Comm. Snapshot</th>
                      <th className="px-4 py-2.5">Platform Rev.</th>
                      <th className="px-4 py-2.5 text-right">Vendor Earning</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sub.items.map(i => <tr key={i.id}>
                        <td className="px-4 py-2.5 font-medium text-slate-900">{i.productName}</td>
                        <td className="px-4 py-2.5">{i.quantity}</td>
                        <td className="px-4 py-2.5">{formatBDT(i.lineTotal)}</td>
                        <td className="px-4 py-2.5">{i.commissionRateSnapshot}%</td>
                        <td className="px-4 py-2.5 text-indigo-700">{formatBDT(i.platformRevenue)}</td>
                        <td className="px-4 py-2.5 text-right text-emerald-700 font-semibold">{formatBDT(i.vendorEarnings)}</td>
                      </tr>)}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>)}
      </div>
    </div>;
};
export const AdminPaymentsPage = () => {
  const {
    data: orders = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.orders.all,
    queryFn: () => orderApi.getAllOrders()
  });
  const columns = [{
    key: 'id',
    label: 'Order ID',
    sortable: true
  }, {
    key: 'customerName',
    label: 'Customer',
    sortable: true
  },   {
    key: 'paymentMethod',
    label: 'Method',
    render: (r) => (
      <div className="text-xs">
        <div className="font-medium">{r.paymentMethod}</div>
        <div className="text-slate-500">
          {r.paymentGateway || '—'} · {r.paymentAccounting || '—'}
        </div>
      </div>
    ),
  }, {
    key: 'totalAmount',
    label: 'Amount',
    sortable: true,
    render: r => <span className="font-semibold">{formatBDT(r.totalAmount)}</span>
  }, {
    key: 'paymentStatus',
    label: 'Payment Status',
    render: r => <StatusBadge status={r.paymentStatus} />
  }, {
    key: 'refundStatus',
    label: 'Refund Status',
    render: r => <StatusBadge status={r.refundStatus} />
  }, {
    key: 'createdAt',
    label: 'Date',
    render: r => formatDateTime(r.createdAt)
  }];
  return <div className="space-y-5">
      <PageHeader title="Payments & Refunds" subtitle="ONLINE_GATEWAY vs COD_CASH ledgers (mock). Stripe/SSLCommerz real keys later." />
      <DataTable columns={columns} data={orders} loading={isLoading} searchKeys={['id', 'customerName', 'paymentMethod', 'paymentStatus', 'paymentGateway']} />
    </div>;
};
export const AdminReportsPage = () => {
  const [statusFilter, setStatusFilter] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [activeReport, setActiveReport] = useState(null);
  const [responseText, setResponseText] = useState('');
  const [nextStatus, setNextStatus] = useState(REPORT_STATUS.RESOLVED);
  const qc = useQueryClient();
  const {
    data: reports = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.reports.list({
      status: statusFilter,
      category: catFilter
    }),
    queryFn: () => reportApi.getAll({
      status: statusFilter,
      category: catFilter
    })
  });
  const handleRespond = async e => {
    e.preventDefault();
    const ok = await confirmAction({
      title: `Mark Report ${activeReport.id} as ${nextStatus}?`,
      text: 'Your response will be visible to the reporter.',
      confirmText: 'Submit Resolution'
    });
    if (!ok) return;
    await reportApi.respond(activeReport.id, {
      status: nextStatus,
      adminResponse: responseText
    });
    qc.invalidateQueries({
      queryKey: queryKeys.reports.all
    });
    showSuccessAlert('Report Updated', `Report ${activeReport.id} marked ${nextStatus}.`);
    setActiveReport(null);
  };
  const columns = [{
    key: 'id',
    label: 'ID',
    sortable: true
  }, {
    key: 'reporterName',
    label: 'Reporter',
    render: r => <div>
          <p className="font-semibold text-slate-900">{r.reporterName}</p>
          <p className="text-[11px] text-slate-500">{r.reporterRole}</p>
        </div>
  }, {
    key: 'category',
    label: 'Category'
  }, {
    key: 'subject',
    label: 'Subject'
  }, {
    key: 'status',
    label: 'Status',
    render: r => <StatusBadge status={r.status} />
  }, {
    key: 'actions',
    label: 'Action',
    align: 'right',
    render: r => <Button size="xs" variant="outline" leftIcon={MessageSquare} onClick={() => {
      setActiveReport(r);
      setResponseText(r.adminResponse || '');
      setNextStatus(r.status === REPORT_STATUS.OPEN ? REPORT_STATUS.RESOLVED : r.status);
    }}>
          Review
        </Button>
  }];
  return <div className="space-y-5">
      <PageHeader title="Reports & Disputes" subtitle="Review vendor and customer reports and send official responses." />
      <DataTable columns={columns} data={reports} loading={isLoading} searchKeys={['id', 'reporterName', 'subject', 'category']} filters={<div className="flex flex-wrap gap-2">
            <Select value={catFilter} onChange={e => setCatFilter(e.target.value)} className="w-40 text-xs">
              <option value="">All Categories</option>
              {REPORT_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-36 text-xs">
              <option value="">All Statuses</option>
              {Object.values(REPORT_STATUS).map(s => <option key={s} value={s}>{s}</option>)}
            </Select>
          </div>} />

      <Modal open={Boolean(activeReport)} onClose={() => setActiveReport(null)} title={`Report ${activeReport?.id}: ${activeReport?.subject}`}>
        {activeReport ? <form onSubmit={handleRespond} className="space-y-4">
            <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700 space-y-1">
              <p><strong>From:</strong> {activeReport.reporterName} ({activeReport.reporterRole})</p>
              <p><strong>Category:</strong> {activeReport.category}</p>
              {activeReport.relatedOrderId ? <p><strong>Order:</strong> {activeReport.relatedOrderId}</p> : null}
              <p className="pt-1">{activeReport.description}</p>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Resolution Status</label>
              <Select value={nextStatus} onChange={e => setNextStatus(e.target.value)}>
                <option value={REPORT_STATUS.IN_REVIEW}>IN_REVIEW</option>
                <option value={REPORT_STATUS.RESOLVED}>RESOLVED</option>
                <option value={REPORT_STATUS.REJECTED}>REJECTED</option>
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Admin Response</label>
              <Textarea required rows={3} value={responseText} onChange={e => setResponseText(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setActiveReport(null)}>Cancel</Button>
              <Button type="submit">Update Report</Button>
            </div>
          </form> : null}
      </Modal>
    </div>;
};
export const AdminWithdrawalsPage = () => {
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [notes, setNotes] = useState('');
  const qc = useQueryClient();
  const {
    data: withdrawals = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.withdrawals.list({
      status: statusFilter
    }),
    queryFn: () => withdrawalApi.getAll({
      status: statusFilter
    })
  });
  const updateMutation = useMutation({
    mutationFn: ({
      id,
      nextStatus,
      adminNotes
    }) => withdrawalApi.updateStatus(id, nextStatus, adminNotes),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({
        queryKey: queryKeys.withdrawals.all
      });
      qc.invalidateQueries({
        queryKey: queryKeys.wallets.all
      });
      showSuccessAlert('Withdrawal Updated', `Request marked as ${vars.nextStatus}.`);
      setSelected(null);
    },
    onError: err => toast.error(err.message)
  });
  const handleStatusChange = async (wdr, nextStatus) => {
    const ok = await confirmAction({
      title: `Mark ${wdr.id} (${formatBDT(wdr.amount)}) as ${nextStatus}?`,
      text: `Vendor: ${wdr.vendorName} • ${wdr.method} (${wdr.accountNumber})`,
      confirmText: `Confirm ${nextStatus}`,
      danger: nextStatus === WITHDRAWAL_STATUS.REJECTED
    });
    if (ok) {
      updateMutation.mutate({
        id: wdr.id,
        nextStatus,
        adminNotes: notes || wdr.adminNotes
      });
    }
  };
  const columns = [{
    key: 'id',
    label: 'ID',
    sortable: true
  }, {
    key: 'vendorName',
    label: 'Vendor',
    sortable: true
  }, {
    key: 'amount',
    label: 'Amount',
    sortable: true,
    render: r => <span className="font-bold text-slate-900">{formatBDT(r.amount)}</span>
  }, {
    key: 'method',
    label: 'Payout Account',
    render: r => <div className="text-xs">
          <p className="font-medium text-slate-800">{r.method}</p>
          <p className="text-slate-500">{r.accountNumber}</p>
        </div>
  }, {
    key: 'status',
    label: 'Status',
    render: r => <StatusBadge status={r.status} />
  }, {
    key: 'actions',
    label: 'Actions',
    align: 'right',
    render: r => <Button size="xs" variant="outline" leftIcon={CheckCircle} onClick={() => {
      setSelected(r);
      setNotes(r.adminNotes || '');
    }}>
          Manage
        </Button>
  }];
  return <div className="space-y-5">
      <PageHeader title="Withdrawal Management" subtitle="Approve, process, complete, or reject vendor withdrawal requests." />
      <DataTable columns={columns} data={withdrawals} loading={isLoading} searchKeys={['id', 'vendorName', 'method', 'accountNumber']} filters={<Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-40 text-xs">
            <option value="">All Statuses</option>
            {Object.values(WITHDRAWAL_STATUS).map(s => <option key={s} value={s}>{s}</option>)}
          </Select>} />

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Manage Withdrawal ${selected?.id}`} subtitle={`${selected?.vendorName} — ${formatBDT(selected?.amount)}`}>
        {selected ? <div className="space-y-4">
            <div className="rounded-lg bg-slate-50 p-3.5 text-xs space-y-1">
              <p><strong>Method:</strong> {selected.method}</p>
              <p><strong>Account Number:</strong> {selected.accountNumber}</p>
              <p><strong>Account Holder:</strong> {selected.accountName}</p>
              <p><strong>Current Status:</strong> <StatusBadge status={selected.status} /></p>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Admin Notes</label>
              <Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder="Reference / transaction note..." />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              {selected.status === WITHDRAWAL_STATUS.PENDING ? <>
                  <Button size="sm" variant="danger" onClick={() => handleStatusChange(selected, WITHDRAWAL_STATUS.REJECTED)}>
                    Reject
                  </Button>
                  <Button size="sm" onClick={() => handleStatusChange(selected, WITHDRAWAL_STATUS.APPROVED)}>
                    Approve
                  </Button>
                </> : null}
              {selected.status === WITHDRAWAL_STATUS.APPROVED ? <Button size="sm" onClick={() => handleStatusChange(selected, WITHDRAWAL_STATUS.PROCESSING)}>
                  Mark Processing
                </Button> : null}
              {[WITHDRAWAL_STATUS.APPROVED, WITHDRAWAL_STATUS.PROCESSING].includes(selected.status) ? <Button size="sm" variant="success" onClick={() => handleStatusChange(selected, WITHDRAWAL_STATUS.COMPLETED)}>
                  Mark Completed
                </Button> : null}
            </div>
          </div> : null}
      </Modal>
    </div>;
};
export const AdminReviewsPage = () => {
  const {
    data: reviews = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.reviews.all,
    queryFn: () => reviewApi.getAll()
  });
  const columns = [{
    key: 'productName',
    label: 'Product',
    sortable: true
  }, {
    key: 'customerName',
    label: 'Customer',
    sortable: true
  }, {
    key: 'rating',
    label: 'Rating',
    sortable: true,
    render: r => <RatingStars rating={r.rating} />
  }, {
    key: 'title',
    label: 'Review'
  }, {
    key: 'createdAt',
    label: 'Date',
    render: r => formatDate(r.createdAt)
  }];
  return <div className="space-y-5">
      <PageHeader title="Marketplace Reviews" subtitle="Browse verified customer product ratings and feedback." />
      <DataTable columns={columns} data={reviews} loading={isLoading} searchKeys={['productName', 'customerName', 'title']} />
    </div>;
};

export const AdminDisputesPage = ({ basePath = '/admin' }) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const { data: disputes = [], isLoading } = useQuery({
    queryKey: queryKeys.disputes.list({ status: statusFilter }),
    queryFn: () => disputeApi.getAll({ status: statusFilter || undefined }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status, note }) =>
      disputeApi.updateStatus(id, { actor: user, status, note }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.disputes.all });
      qc.invalidateQueries({ queryKey: queryKeys.orders.all });
      qc.invalidateQueries({ queryKey: queryKeys.wallets.all });
      toast.success('Dispute updated');
    },
    onError: (err) => toast.error(err.message),
  });

  const columns = [
    { key: 'id', label: 'Dispute', sortable: true },
    { key: 'orderId', label: 'Order' },
    { key: 'suborderId', label: 'Shipment' },
    { key: 'customerName', label: 'Customer' },
    { key: 'sellerName', label: 'Seller' },
    { key: 'reason', label: 'Reason' },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex flex-wrap gap-1">
          {r.status === DISPUTE_STATUS.OPEN ? (
            <Button
              size="xs"
              variant="outline"
              onClick={() =>
                updateMutation.mutate({
                  id: r.id,
                  status: DISPUTE_STATUS.IN_REVIEW,
                  note: 'Taken into review',
                })
              }
            >
              Review
            </Button>
          ) : null}
          {[DISPUTE_STATUS.OPEN, DISPUTE_STATUS.IN_REVIEW].includes(r.status) ? (
            <>
              <Button
                size="xs"
                variant="success"
                onClick={async () => {
                  const { confirmed, reason } = await confirmWithReason({
                    title: `Resolve ${r.id}?`,
                    inputLabel: 'Resolution note',
                    confirmText: 'Resolve',
                    danger: false,
                  });
                  if (confirmed) {
                    updateMutation.mutate({
                      id: r.id,
                      status: DISPUTE_STATUS.RESOLVED,
                      note: reason,
                    });
                  }
                }}
              >
                Resolve
              </Button>
              <Button
                size="xs"
                variant="danger"
                onClick={async () => {
                  const { confirmed, reason } = await confirmWithReason({
                    title: `Reject ${r.id}?`,
                    inputLabel: 'Rejection note',
                    confirmText: 'Reject',
                  });
                  if (confirmed) {
                    updateMutation.mutate({
                      id: r.id,
                      status: DISPUTE_STATUS.REJECTED,
                      note: reason,
                    });
                  }
                }}
              >
                Reject
              </Button>
            </>
          ) : null}
          <Link
            to={`${basePath}/orders/${r.orderId}`}
            className="inline-flex h-7 items-center rounded-md border border-slate-300 px-2 text-xs"
          >
            Order
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Disputes"
        subtitle="Customer/vendor mediation. Open disputes freeze 72h earnings release."
      />
      <DataTable
        columns={columns}
        data={disputes}
        loading={isLoading}
        searchKeys={['id', 'orderId', 'suborderId', 'customerName', 'sellerName', 'reason']}
        filters={
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-44 text-xs"
          >
            <option value="">All Statuses</option>
            {Object.values(DISPUTE_STATUS).map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>
        }
      />
    </div>
  );
};
