import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, PackageOpen, RotateCcw, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { Modal } from '@/components/common/Modal';
import { Select } from '@/components/common/Inputs';
import { FormInput, FormSelect, FormTextarea } from '@/components/forms/FormFields';
import { ErrorState, Skeleton } from '@/components/common/Feedback';
import { useAuth } from '@/context/AuthContext';
import { returnApi } from '@/features/returns/return.api';
import { queryKeys } from '@/api/queryKeys';
import {
  PAYMENT_METHODS,
  RETURN_REASONS,
  RETURN_STATUS,
  RETURN_WINDOW_DAYS,
} from '@/constants/orderStatus';
import { returnRequestSchema } from '@/schemas/validationSchemas';
import { formatBDT, formatDateTime } from '@/utils/formatters';
import { confirmAction, showSuccessAlert } from '@/utils/swal';

export const ReturnRequestModal = ({ open, onClose, order, onSuccess }) => {
  const { user } = useAuth();
  const isCod = order?.paymentMethod === PAYMENT_METHODS.COD;
  const allItems = useMemo(
    () =>
      (order?.suborders || []).flatMap((s) =>
        (s.items || []).map((it) => ({
          ...it,
          suborderId: s.id,
          sellerName: s.sellerName,
        })),
      ),
    [order],
  );
  const [selectedIds, setSelectedIds] = useState([]);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(returnRequestSchema),
    defaultValues: {
      reason: '',
      reasonDetail: '',
      refundChannel: isCod ? 'bKash' : 'ORIGINAL',
      refundAccountNumber: '',
      refundAccountName: '',
    },
  });

  const refundChannel = useWatch({ control, name: 'refundChannel' });

  useEffect(() => {
    if (open && order) {
      setSelectedIds(allItems.map((it) => it.id));
      reset({
        reason: '',
        reasonDetail: '',
        refundChannel: isCod ? 'bKash' : 'ORIGINAL',
        refundAccountNumber: '',
        refundAccountName: '',
      });
    }
  }, [open, order, allItems, isCod, reset]);

  const toggleItem = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const createMutation = useMutation({
    mutationFn: (payload) => returnApi.create(payload),
    onSuccess: (ret) => {
      showSuccessAlert('Return Submitted', `${ret.id} is under review.`);
      onSuccess?.(ret);
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  const onSubmit = (values) => {
    if (!selectedIds.length) {
      toast.error('Select at least one item to return.');
      return;
    }
    createMutation.mutate({
      customer: user,
      orderId: order.id,
      itemIds: selectedIds,
      ...values,
    });
  };

  const channelOptions = isCod
    ? [
        { value: 'bKash', label: 'bKash' },
        { value: 'Nagad', label: 'Nagad' },
        { value: 'Bank Transfer', label: 'Bank Transfer' },
      ]
    : [
        { value: 'ORIGINAL', label: 'Original payment method' },
        { value: 'bKash', label: 'bKash' },
        { value: 'Nagad', label: 'Nagad' },
        { value: 'Bank Transfer', label: 'Bank Transfer' },
      ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Request Return — ${order?.id || ''}`}
      subtitle={`Within ${RETURN_WINDOW_DAYS} days of delivery. Courier cost (if approved) is borne by the vendor.`}
      size="lg"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            leftIcon={RotateCcw}
            loading={isSubmitting || createMutation.isPending}
            onClick={handleSubmit(onSubmit)}
          >
            Submit Return
          </Button>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Items to return
          </p>
          <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-2">
            {allItems.map((it) => (
              <label
                key={it.id}
                className="flex cursor-pointer items-start gap-3 rounded-md px-2 py-2 hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={selectedIds.includes(it.id)}
                  onChange={() => toggleItem(it.id)}
                />
                <div className="min-w-0 flex-1 text-xs">
                  <p className="font-semibold text-slate-900">{it.productName}</p>
                  <p className="text-slate-500">
                    {it.sellerName} · {it.variant} · Qty {it.quantity}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-semibold">{formatBDT(it.lineTotal)}</span>
              </label>
            ))}
          </div>
        </div>

        <FormSelect
          label="Return reason"
          name="reason"
          register={register}
          error={errors.reason}
          required
          placeholder="Select reason"
          options={RETURN_REASONS.map((r) => ({ value: r, label: r }))}
        />
        <FormTextarea
          label="Details"
          name="reasonDetail"
          register={register}
          error={errors.reasonDetail}
          required
          rows={3}
          placeholder="Describe the issue so we can process faster"
        />
        <FormSelect
          label="Refund channel"
          name="refundChannel"
          register={register}
          error={errors.refundChannel}
          required
          options={channelOptions}
          hint={
            isCod
              ? 'COD orders cannot refund to original cash — provide bKash / Nagad / bank.'
              : undefined
          }
        />
        {refundChannel && refundChannel !== 'ORIGINAL' ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <FormInput
              label="Account number"
              name="refundAccountNumber"
              register={register}
              error={errors.refundAccountNumber}
              required
              placeholder="01XXXXXXXXX or account no."
            />
            <FormInput
              label="Account holder name"
              name="refundAccountName"
              register={register}
              error={errors.refundAccountName}
              required
            />
          </div>
        ) : null}
      </form>
    </Modal>
  );
};

export const CustomerReturnsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');

  const { data: returns = [], isLoading } = useQuery({
    queryKey: queryKeys.returns.list({ customerId: user?.id, status: statusFilter }),
    queryFn: () =>
      returnApi.getAll({ customerId: user.id, status: statusFilter || undefined }),
    enabled: Boolean(user?.id),
  });

  const cancelMutation = useMutation({
    mutationFn: (returnId) =>
      returnApi.cancelByCustomer(returnId, { customerId: user.id }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.returns.all });
      showSuccessAlert('Return Cancelled', 'Your return request was cancelled.');
    },
    onError: (err) => toast.error(err.message),
  });

  const handleCancel = async (row) => {
    const ok = await confirmAction({
      title: `Cancel ${row.id}?`,
      text: 'You can only cancel while the request is still pending review.',
      confirmText: 'Cancel Return',
      danger: true,
    });
    if (ok) cancelMutation.mutate(row.id);
  };

  const columns = [
    {
      key: 'id',
      label: 'Return ID',
      sortable: true,
      render: (row) => (
        <Link
          to={`/customer/returns/${row.id}`}
          className="font-semibold text-indigo-600 hover:underline"
        >
          {row.id}
        </Link>
      ),
    },
    {
      key: 'orderId',
      label: 'Order',
      render: (row) => (
        <Link
          to={`/customer/orders/${row.orderId}`}
          className="text-xs text-indigo-600 hover:underline"
        >
          {row.orderId}
        </Link>
      ),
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
        <div className="inline-flex items-center gap-2">
          <Button
            size="xs"
            variant="outline"
            leftIcon={Eye}
            onClick={() => navigate(`/customer/returns/${row.id}`)}
          >
            Details
          </Button>
          {row.status === RETURN_STATUS.REQUESTED ? (
            <Button
              size="xs"
              variant="danger"
              leftIcon={XCircle}
              onClick={() => handleCancel(row)}
            >
              Cancel
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Returns"
        subtitle={`Request returns within ${RETURN_WINDOW_DAYS} days of delivery. Refunds are completed within 3 days after acceptance / processing.`}
      />
      <DataTable
        columns={columns}
        data={returns}
        loading={isLoading}
        searchPlaceholder="Search return or order ID..."
        searchKeys={['id', 'orderId', 'reason', 'status']}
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

export const CustomerReturnDetailPage = () => {
  const { returnId } = useParams();
  const { data: ret, isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.returns.detail(returnId),
    queryFn: () => returnApi.getById(returnId),
    enabled: Boolean(returnId),
  });

  if (isLoading) return <Skeleton className="h-96 w-full" />;
  if (isError || !ret) return <ErrorState title="Return not found" onRetry={refetch} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Return ${ret.id}`}
        subtitle={`Order ${ret.orderId} · ${formatDateTime(ret.createdAt)}`}
        breadcrumbs={[
          { label: 'Dashboard', to: '/customer' },
          { label: 'Returns', to: '/customer/returns' },
          { label: ret.id },
        ]}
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
            <p className="text-xs text-slate-500">Refund Amount</p>
            <p className="mt-1 text-lg font-bold">{formatBDT(ret.refundAmount)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Refund Channel</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">{ret.refundChannel}</p>
            {ret.refundAccountNumber ? (
              <p className="text-xs text-slate-500">
                {ret.refundAccountName} · {ret.refundAccountNumber}
              </p>
            ) : null}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Refund Due</p>
            <p className="mt-1 text-sm font-semibold">
              {ret.refundDueAt ? formatDateTime(ret.refundDueAt) : '—'}
            </p>
          </CardContent>
        </Card>
      </div>

      {ret.rejectReason ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
          <strong>Rejected:</strong> {ret.rejectReason}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle subtitle={ret.reasonDetail}>Reason: {ret.reason}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {(ret.items || []).map((it) => (
            <div
              key={it.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 px-3 py-2 text-xs"
            >
              <div>
                <p className="font-semibold text-slate-900">{it.productName}</p>
                <p className="text-slate-500">
                  {it.sellerName} · Qty {it.quantity}
                </p>
              </div>
              <span className="font-semibold">{formatBDT(it.lineTotal)}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle subtitle="Status history">Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3">
            {(ret.timeline || []).map((step, idx) => (
              <li key={`${step.at}-${idx}`} className="flex gap-3 text-xs">
                <PackageOpen className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                <div>
                  <p className="font-semibold text-slate-800">
                    <StatusBadge status={step.status} />{' '}
                    <span className="ml-1 text-slate-500">{formatDateTime(step.at)}</span>
                  </p>
                  <p className="mt-1 text-slate-600">
                    {step.by}: {step.note}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
};
