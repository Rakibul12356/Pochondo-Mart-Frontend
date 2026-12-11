import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Eye,
  PackageCheck,
  RotateCcw,
  ThumbsDown,
  ThumbsUp,
  Wallet,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { Select } from '@/components/common/Inputs';
import { ErrorState, Skeleton } from '@/components/common/Feedback';
import { useAuth } from '@/context/AuthContext';
import { returnApi } from '@/features/returns/return.api';
import { queryKeys } from '@/api/queryKeys';
import { RETURN_STATUS } from '@/constants/orderStatus';
import { ROLES } from '@/constants/roles';
import { formatBDT, formatDateTime } from '@/utils/formatters';
import { confirmAction, confirmWithReason, showSuccessAlert } from '@/utils/swal';

const invalidateReturns = (qc, returnId) => {
  qc.invalidateQueries({ queryKey: queryKeys.returns.all });
  if (returnId) qc.invalidateQueries({ queryKey: queryKeys.returns.detail(returnId) });
  qc.invalidateQueries({ queryKey: queryKeys.orders.all });
  qc.invalidateQueries({ queryKey: queryKeys.wallets.all });
  qc.invalidateQueries({ queryKey: ['notifications'] });
};

/**
 * @param {'vendor' | 'admin' | 'super-admin'} mode
 */
export const ReturnsListPage = ({ mode = 'admin', basePath }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('');
  const root =
    basePath ||
    (mode === 'vendor' ? '/vendor' : mode === 'super-admin' ? '/super-admin' : '/admin');

  const filters = useMemo(() => {
    const f = { status: statusFilter || undefined };
    if (mode === 'vendor') f.vendorId = user?.vendorProfile?.id || user?.vendorId;
    return f;
  }, [mode, statusFilter, user]);

  const { data: returns = [], isLoading } = useQuery({
    queryKey: queryKeys.returns.list({ ...filters, mode }),
    queryFn: () => returnApi.getAll(filters),
    enabled: mode !== 'vendor' || Boolean(filters.vendorId),
  });

  const columns = [
    {
      key: 'id',
      label: 'Return ID',
      sortable: true,
      render: (row) => (
        <Link
          to={`${root}/returns/${row.id}`}
          className="font-semibold text-indigo-600 hover:underline"
        >
          {row.id}
        </Link>
      ),
    },
    {
      key: 'orderId',
      label: 'Order',
      render: (row) => <span className="text-xs font-medium">{row.orderId}</span>,
    },
    {
      key: 'customerName',
      label: 'Customer',
      render: (row) => <span className="text-xs">{row.customerName}</span>,
    },
    {
      key: 'createdAt',
      label: 'Requested',
      sortable: true,
      render: (row) => (
        <span className="text-xs text-slate-600">{formatDateTime(row.createdAt)}</span>
      ),
    },
    {
      key: 'refundAmount',
      label: 'Amount',
      render: (row) => <span className="font-semibold">{formatBDT(row.refundAmount)}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <Button
          size="xs"
          variant="outline"
          leftIcon={Eye}
          onClick={() => navigate(`${root}/returns/${row.id}`)}
        >
          Manage
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={mode === 'vendor' ? 'Return Requests' : 'Returns & Refunds'}
        subtitle={
          mode === 'vendor'
            ? 'View returns that include your products. Final approve / refund is done by Admin.'
            : 'Approve, receive items, and complete refunds. Courier cost on approved returns is borne by the vendor.'
        }
      />
      <DataTable
        columns={columns}
        data={returns}
        loading={isLoading}
        searchPlaceholder="Search return, order, customer..."
        searchKeys={['id', 'orderId', 'customerName', 'reason', 'status']}
        filters={
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-52 text-xs"
          >
            <option value="">All Statuses</option>
            {Object.values(RETURN_STATUS).map((st) => (
              <option key={st} value={st}>
                {st.replace(/_/g, ' ')}
              </option>
            ))}
          </Select>
        }
      />
    </div>
  );
};

export const ReturnDetailPage = ({ mode = 'admin', basePath }) => {
  const { returnId } = useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const root =
    basePath ||
    (mode === 'vendor' ? '/vendor' : mode === 'super-admin' ? '/super-admin' : '/admin');
  const isStaff = mode === 'admin' || mode === 'super-admin' || user?.role === ROLES.ADMIN || user?.role === ROLES.SUPER_ADMIN;
  const isVendor = mode === 'vendor';
  const vendorId = user?.vendorProfile?.id || user?.vendorId;

  const { data: ret, isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.returns.detail(returnId),
    queryFn: () => returnApi.getById(returnId),
    enabled: Boolean(returnId),
  });

  const onDone = (title, text) => {
    invalidateReturns(qc, returnId);
    showSuccessAlert(title, text);
  };

  const vendorRespondMutation = useMutation({
    mutationFn: ({ decision, note }) =>
      returnApi.vendorRespond(returnId, {
        vendorUser: user,
        vendorId,
        decision,
        note,
      }),
    onSuccess: () => onDone('Response Sent', 'Admin will make the final decision.'),
    onError: (err) => toast.error(err.message),
  });

  const approveMutation = useMutation({
    mutationFn: (note) => returnApi.approve(returnId, { actor: user, note }),
    onSuccess: () => onDone('Return Approved', 'Customer can ship the item back. Courier cost: vendor.'),
    onError: (err) => toast.error(err.message),
  });

  const rejectMutation = useMutation({
    mutationFn: (reason) => returnApi.reject(returnId, { actor: user, reason }),
    onSuccess: () => onDone('Return Rejected', 'Customer has been notified.'),
    onError: (err) => toast.error(err.message),
  });

  const receivedMutation = useMutation({
    mutationFn: (note) => returnApi.markItemReceived(returnId, { actor: user, note }),
    onSuccess: () => onDone('Item Received', 'You can now process the refund.'),
    onError: (err) => toast.error(err.message),
  });

  const startRefundMutation = useMutation({
    mutationFn: (note) => returnApi.startRefund(returnId, { actor: user, note }),
    onSuccess: () => onDone('Refund Processing', 'Complete payout within 3 days.'),
    onError: (err) => toast.error(err.message),
  });

  const completeRefundMutation = useMutation({
    mutationFn: (note) => returnApi.completeRefund(returnId, { actor: user, note }),
    onSuccess: () => onDone('Refunded', 'Stock restored and vendor earnings adjusted.'),
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) return <Skeleton className="h-96 w-full" />;
  if (isError || !ret) return <ErrorState title="Return not found" onRetry={refetch} />;

  const handleVendorRespond = async (decision) => {
    const { confirmed, reason } = await confirmWithReason({
      title: decision === 'APPROVE' ? 'Support this return?' : 'Dispute this return?',
      text: 'Your note is visible to Admin. Final decision remains with Admin / Super Admin.',
      inputLabel: 'Vendor note',
      confirmText: decision === 'APPROVE' ? 'Support Return' : 'Dispute Return',
      danger: decision !== 'APPROVE',
    });
    if (confirmed) vendorRespondMutation.mutate({ decision, note: reason });
  };

  const handleApprove = async () => {
    const ok = await confirmAction({
      title: `Approve ${ret.id}?`,
      text: 'Courier cost for the return shipment is borne by the vendor.',
      confirmText: 'Approve Return',
    });
    if (ok) approveMutation.mutate('Approved by admin');
  };

  const handleReject = async () => {
    const { confirmed, reason } = await confirmWithReason({
      title: `Reject ${ret.id}?`,
      text: 'Provide a clear rejection reason for the customer.',
      inputLabel: 'Rejection reason',
      confirmText: 'Reject Return',
      danger: true,
    });
    if (confirmed) rejectMutation.mutate(reason);
  };

  const visibleItems = isVendor
    ? (ret.items || []).filter((it) => it.vendorId === vendorId)
    : ret.items || [];

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Return ${ret.id}`}
        subtitle={`${ret.customerName} · Order ${ret.orderId}`}
        breadcrumbs={[
          { label: 'Returns', to: `${root}/returns` },
          { label: ret.id },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            {isVendor && ret.status === RETURN_STATUS.REQUESTED && !ret.vendorResponse ? (
              <>
                <Button
                  size="sm"
                  variant="success"
                  leftIcon={ThumbsUp}
                  loading={vendorRespondMutation.isPending}
                  onClick={() => handleVendorRespond('APPROVE')}
                >
                  Support
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  leftIcon={ThumbsDown}
                  loading={vendorRespondMutation.isPending}
                  onClick={() => handleVendorRespond('REJECT')}
                >
                  Dispute
                </Button>
              </>
            ) : null}

            {isStaff && ret.status === RETURN_STATUS.REQUESTED ? (
              <>
                <Button
                  size="sm"
                  variant="success"
                  leftIcon={CheckCircle2}
                  loading={approveMutation.isPending}
                  onClick={handleApprove}
                >
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  leftIcon={XCircle}
                  loading={rejectMutation.isPending}
                  onClick={handleReject}
                >
                  Reject
                </Button>
              </>
            ) : null}

            {isStaff && ret.status === RETURN_STATUS.APPROVED ? (
              <>
                <Button
                  size="sm"
                  leftIcon={PackageCheck}
                  loading={receivedMutation.isPending}
                  onClick={() => receivedMutation.mutate('Item received')}
                >
                  Mark Received
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={Wallet}
                  loading={startRefundMutation.isPending}
                  onClick={() => startRefundMutation.mutate('Refund started')}
                >
                  Start Refund
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  leftIcon={XCircle}
                  onClick={handleReject}
                >
                  Reject
                </Button>
              </>
            ) : null}

            {isStaff &&
            (ret.status === RETURN_STATUS.ITEM_RECEIVED ||
              ret.status === RETURN_STATUS.REFUND_PROCESSING) ? (
              <>
                {ret.status === RETURN_STATUS.ITEM_RECEIVED ? (
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={RotateCcw}
                    loading={startRefundMutation.isPending}
                    onClick={() => startRefundMutation.mutate('Refund started')}
                  >
                    Start Refund
                  </Button>
                ) : null}
                <Button
                  size="sm"
                  variant="success"
                  leftIcon={Wallet}
                  loading={completeRefundMutation.isPending}
                  onClick={() => completeRefundMutation.mutate('Refund paid')}
                >
                  Complete Refund
                </Button>
              </>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Status</p>
            <div className="mt-1.5">
              <StatusBadge status={ret.status} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Refund</p>
            <p className="mt-1 text-lg font-bold">{formatBDT(ret.refundAmount)}</p>
            <p className="text-xs text-slate-500">
              {ret.refundChannel}
              {ret.refundAccountNumber ? ` · ${ret.refundAccountNumber}` : ''}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Payment Method</p>
            <p className="mt-1 text-sm font-semibold">{ret.paymentMethod}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Courier Cost</p>
            <p className="mt-1 text-sm font-semibold">Vendor borne</p>
            {ret.refundDueAt ? (
              <p className="text-xs text-slate-500">Due {formatDateTime(ret.refundDueAt)}</p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {ret.vendorResponse ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
          <strong>Vendor response:</strong> {ret.vendorResponse.decision} —{' '}
          {ret.vendorResponse.note || 'No note'} ({formatDateTime(ret.vendorRespondedAt)})
        </div>
      ) : null}

      {ret.rejectReason ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <strong>Rejected:</strong> {ret.rejectReason}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle subtitle={ret.reasonDetail}>Reason: {ret.reason}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {visibleItems.map((it) => (
            <div
              key={it.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 px-3 py-2 text-xs"
            >
              <div>
                <p className="font-semibold text-slate-900">{it.productName}</p>
                <p className="text-slate-500">
                  {it.sellerName} · Qty {it.quantity} · {it.suborderId}
                </p>
              </div>
              <span className="font-semibold">{formatBDT(it.lineTotal)}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle subtitle="Audit trail">Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3">
            {(ret.timeline || []).map((step, idx) => (
              <li key={`${step.at}-${idx}`} className="text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={step.status} />
                  <span className="text-slate-500">{formatDateTime(step.at)}</span>
                  <span className="font-medium text-slate-700">{step.by}</span>
                </div>
                <p className="mt-1 text-slate-600">{step.note}</p>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
};
