import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowDownLeft, ArrowUpRight, Banknote, Clock, FastForward, Lock, Percent, Unlock, Wallet } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { StatCard, StatCardGrid } from '@/components/dashboard/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge, StatusBadge } from '@/components/common/Badge';
import { DataTable } from '@/components/tables/DataTable';
import { FormInput, FormSelect, FormTextarea } from '@/components/forms/FormFields';
import { useAuth } from '@/context/AuthContext';
import { walletApi } from '@/features/wallets/wallet.api';
import { withdrawalApi } from '@/features/withdrawals/withdrawal.api';
import { queryKeys } from '@/api/queryKeys';
import { withdrawalRequestSchema } from '@/schemas/validationSchemas';
import { getHoldCountdownText, isHoldEligibleForRelease } from '@/utils/businessLogic';
import { formatBDT, formatDateTime } from '@/utils/formatters';
import { confirmAction, showSuccessAlert } from '@/utils/swal';
export const VendorWalletPage = () => {
  const {
    user
  } = useAuth();
  const vendorId = user?.vendorId || user?.vendorProfile?.id;
  const qc = useQueryClient();
  const {
    data,
    isLoading
  } = useQuery({
    queryKey: queryKeys.wallets.vendor(vendorId),
    queryFn: () => walletApi.getVendorWallet(vendorId),
    enabled: Boolean(vendorId)
  });
  const releaseMutation = useMutation({
    mutationFn: () => walletApi.releaseEligibleHoldFunds(vendorId),
    onSuccess: res => {
      qc.invalidateQueries({
        queryKey: queryKeys.wallets.vendor(vendorId)
      });
      qc.invalidateQueries({
        queryKey: queryKeys.analytics.dashboard('vendor', vendorId)
      });
      showSuccessAlert('Hold Funds Released', `${formatBDT(res.releasedTotal)} from ${res.releasedCount} eligible suborder(s) moved to Available Balance.`);
    },
    onError: err => toast.error(err.message)
  });
  const simulateExpiry = async suborderId => {
    await walletApi.simulateHoldExpiry(suborderId);
    qc.invalidateQueries({
      queryKey: queryKeys.wallets.vendor(vendorId)
    });
    toast.success('Simulated 72-hour hold expiry! You can now release the eligible funds.');
  };
  const summary = data?.summary || {};
  const holdSuborders = data?.holdSuborders || [];
  const transactions = data?.transactions || [];
  return <div className="space-y-6">
      <PageHeader title="Vendor Wallet & 72-Hour Hold Escrow" subtitle="Delivered vendor earnings remain on hold for 72 hours (3 days) before becoming withdrawable." actions={<Button leftIcon={Unlock} disabled={!summary.releasableCount} loading={releaseMutation.isPending} onClick={() => releaseMutation.mutate()}>
            Release Eligible Hold ({formatBDT(summary.releasableAmount || 0)})
          </Button>} />

      <StatCardGrid cols={5}>
        <StatCard title="Total Earnings" value={formatBDT(summary.totalEarnings)} icon={Wallet} tone="indigo" />
        <StatCard title="Available Balance" value={formatBDT(summary.availableBalance)} icon={Banknote} tone="emerald" />
        <StatCard title="Hold Balance (72h)" value={formatBDT(summary.holdBalance)} icon={Clock} tone="amber" />
        <StatCard title="Total Withdrawn" value={formatBDT(summary.totalWithdrawn)} icon={ArrowUpRight} tone="sky" />
        <StatCard title="Platform Commission" value={formatBDT(summary.totalPlatformCommission)} icon={Percent} tone="slate" />
      </StatCardGrid>

      <Card>
        <CardHeader>
          <CardTitle subtitle="Earnings held for 72 hours post-delivery. Blocked automatically if a refund or dispute is pending.">
            72-Hour Hold Queue ({holdSuborders.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? null : holdSuborders.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              All delivered suborders have been released to your Available Balance.
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="space-y-3 bg-slate-50/60 p-3.5 md:hidden">
                {holdSuborders.map(sub => {
                  const eligible = isHoldEligibleForRelease(sub);
                  const blocked = sub.hasDispute || sub.refundStatus === 'PENDING';
                  return (
                    <div key={sub.id} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                        <div>
                          <p className="font-semibold text-slate-900">{sub.id}</p>
                          <p className="text-[11px] text-slate-400">{sub.parentOrderId}</p>
                        </div>
                        <span className="font-bold text-slate-900">{formatBDT(sub.vendorEarnings)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Delivered</span>
                        <span className="text-slate-700">{formatDateTime(sub.deliveredAt)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Release (72h)</span>
                        <span className="text-slate-700">{formatDateTime(sub.holdReleaseAt)}</span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                        {blocked ? (
                          <Badge variant="danger"><Lock className="h-3 w-3" /> Blocked (Dispute/Refund)</Badge>
                        ) : eligible ? (
                          <Badge variant="success">Eligible for Release</Badge>
                        ) : (
                          <Badge variant="warning">{getHoldCountdownText(sub.holdReleaseAt)}</Badge>
                        )}
                        {!eligible && !blocked ? (
                          <Button size="xs" variant="outline" leftIcon={FastForward} onClick={() => simulateExpiry(sub.id)}>
                            Fast-Forward 72h
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-500">
                      <th className="px-4 py-3">Suborder</th>
                      <th className="px-4 py-3">Delivered At</th>
                      <th className="px-4 py-3">Release Date (72h)</th>
                      <th className="px-4 py-3">Countdown / Status</th>
                      <th className="px-4 py-3">Amount Held</th>
                      <th className="px-4 py-3 text-right">Demo Simulation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {holdSuborders.map(sub => {
                      const eligible = isHoldEligibleForRelease(sub);
                      const blocked = sub.hasDispute || sub.refundStatus === 'PENDING';
                      return <tr key={sub.id}>
                              <td className="px-4 py-3 font-semibold text-slate-900">
                                {sub.id} <span className="text-slate-400">({sub.parentOrderId})</span>
                              </td>
                              <td className="px-4 py-3 text-slate-600">{formatDateTime(sub.deliveredAt)}</td>
                              <td className="px-4 py-3 text-slate-600">{formatDateTime(sub.holdReleaseAt)}</td>
                              <td className="px-4 py-3">
                                {blocked ? <Badge variant="danger">
                                    <Lock className="h-3 w-3" /> Blocked (Dispute/Refund Pending)
                                  </Badge> : eligible ? <Badge variant="success">Eligible for Release</Badge> : <Badge variant="warning">{getHoldCountdownText(sub.holdReleaseAt)}</Badge>}
                              </td>
                              <td className="px-4 py-3 font-bold text-slate-900">
                                {formatBDT(sub.vendorEarnings)}
                              </td>
                              <td className="px-4 py-3 text-right">
                                {!eligible && !blocked ? <Button size="xs" variant="outline" leftIcon={FastForward} onClick={() => simulateExpiry(sub.id)}>
                                    Fast-Forward 72h
                                  </Button> : <span className="text-[11px] text-slate-400">—</span>}
                              </td>
                            </tr>;
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Wallet Transactions</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {/* Mobile Cards */}
          <div className="space-y-2.5 bg-slate-50/60 p-3.5 md:hidden">
            {transactions.slice(0, 8).map(tx => (
              <div key={tx.id} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={tx.direction === 'CREDIT' ? 'success' : 'warning'}>
                    {tx.direction === 'CREDIT' ? <ArrowDownLeft className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}
                    {tx.type}
                  </Badge>
                  <span className={`font-bold ${tx.direction === 'CREDIT' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {tx.direction === 'CREDIT' ? '+' : '-'}{formatBDT(tx.amount)}
                  </span>
                </div>
                <p className="text-slate-700">{tx.description}</p>
                <p className="text-[11px] text-slate-400">{formatDateTime(tx.createdAt)}</p>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.slice(0, 8).map(tx => <tr key={tx.id}>
                    <td className="px-4 py-3 text-slate-500">{formatDateTime(tx.createdAt)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={tx.direction === 'CREDIT' ? 'success' : 'warning'}>
                        {tx.direction === 'CREDIT' ? <ArrowDownLeft className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}
                        {tx.type}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{tx.description}</td>
                    <td className={`px-4 py-3 text-right font-bold ${tx.direction === 'CREDIT' ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {tx.direction === 'CREDIT' ? '+' : '-'}
                      {formatBDT(tx.amount)}
                    </td>
                  </tr>)}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>;
};
export const VendorTransactionsPage = () => {
  const {
    user
  } = useAuth();
  const vendorId = user?.vendorId || user?.vendorProfile?.id;
  const {
    data: transactions = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.wallets.transactions({
      vendorId
    }),
    queryFn: () => walletApi.getAllTransactions({
      vendorId
    }),
    enabled: Boolean(vendorId)
  });
  const columns = [{
    key: 'createdAt',
    label: 'Date',
    sortable: true,
    render: r => <span className="text-xs text-slate-600">{formatDateTime(r.createdAt)}</span>
  }, {
    key: 'type',
    label: 'Type',
    render: r => <Badge variant={r.direction === 'CREDIT' ? 'success' : 'warning'}>{r.type}</Badge>
  }, {
    key: 'description',
    label: 'Description'
  }, {
    key: 'commissionDeducted',
    label: 'Commission Deducted',
    render: r => formatBDT(r.commissionDeducted || 0)
  }, {
    key: 'amount',
    label: 'Amount',
    sortable: true,
    align: 'right',
    render: r => <span className={`font-bold ${r.direction === 'CREDIT' ? 'text-emerald-600' : 'text-rose-600'}`}>
          {r.direction === 'CREDIT' ? '+' : '-'}
          {formatBDT(r.amount)}
        </span>
  }];
  return <div className="space-y-5">
      <PageHeader title="Wallet Transactions" subtitle="Complete audit trail of 72-hour hold releases and withdrawal payouts." />
      <DataTable columns={columns} data={transactions} loading={isLoading} searchKeys={['description', 'type']} />
    </div>;
};
export const VendorWithdrawalsPage = () => {
  const {
    user
  } = useAuth();
  const vendorId = user?.vendorId || user?.vendorProfile?.id;
  const qc = useQueryClient();
  const [serverError, setServerError] = useState('');
  const {
    data: walletData
  } = useQuery({
    queryKey: queryKeys.wallets.vendor(vendorId),
    queryFn: () => walletApi.getVendorWallet(vendorId),
    enabled: Boolean(vendorId)
  });
  const {
    data: withdrawals = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.withdrawals.list({
      vendorId
    }),
    queryFn: () => withdrawalApi.getAll({
      vendorId
    }),
    enabled: Boolean(vendorId)
  });
  const availableBalance = walletData?.summary?.availableBalance || 0;
  const payoutMethods = user?.vendorProfile?.payoutMethods?.length
    ? user.vendorProfile.payoutMethods
    : user?.vendorProfile?.payoutInfo
      ? [
          {
            id: 'legacy-default',
            ...user.vendorProfile.payoutInfo,
            label: user.vendorProfile.payoutInfo.method,
            isDefault: true,
          },
        ]
      : [];
  const defaultMethodId =
    payoutMethods.find((m) => m.isDefault)?.id || payoutMethods[0]?.id || '';
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: {
      errors,
      isSubmitting
    }
  } = useForm({
    resolver: zodResolver(withdrawalRequestSchema),
    defaultValues: {
      payoutMethodId: defaultMethodId,
      amount: '',
      notes: '',
    }
  });
  const selectedId = watch('payoutMethodId');
  const selectedMethod = payoutMethods.find((m) => m.id === selectedId) || null;
  const fillTotalWithdraw = () => {
    if (availableBalance < minWithdrawal) {
      toast.error(`Minimum withdrawal is ৳${minWithdrawal.toLocaleString()}`);
      return;
    }
    setValue('amount', availableBalance, { shouldValidate: true, shouldDirty: true });
  };
  const onSubmit = async values => {
    setServerError('');
    if (!payoutMethods.length) {
      setServerError('Add a payout method in Store Settings first.');
      return;
    }
    if (Number(values.amount) > availableBalance) {
      setServerError(`Requested amount (${formatBDT(values.amount)}) exceeds Available Balance (${formatBDT(availableBalance)}).`);
      return;
    }
    const pm = payoutMethods.find((m) => m.id === values.payoutMethodId);
    if (!pm) {
      setServerError('Select a saved payout method.');
      return;
    }
    const ok = await confirmAction({
      title: `Confirm Withdrawal of ${formatBDT(values.amount)}?`,
      text: `Payout via ${pm.method} to ${pm.accountNumber} (${pm.accountName}). Admin must approve before money is sent.`,
      confirmText: 'Submit Request',
      icon: 'question'
    });
    if (!ok) return;
    try {
      await withdrawalApi.requestWithdrawal(vendorId, values);
      qc.invalidateQueries({
        queryKey: queryKeys.withdrawals.all
      });
      qc.invalidateQueries({
        queryKey: queryKeys.wallets.vendor(vendorId)
      });
      showSuccessAlert('Withdrawal Submitted', 'Request is PENDING. Admin approval moves it into processing / payout.');
      reset({
        payoutMethodId: values.payoutMethodId,
        amount: '',
        notes: '',
      });
    } catch (err) {
      setServerError(err.message);
    }
  };
  const columns = [{
    key: 'id',
    label: 'Request ID',
    sortable: true
  }, {
    key: 'requestedAt',
    label: 'Requested On',
    sortable: true,
    render: r => formatDateTime(r.requestedAt)
  }, {
    key: 'amount',
    label: 'Amount',
    sortable: true,
    render: r => <span className="font-bold text-slate-900">{formatBDT(r.amount)}</span>
  }, {
    key: 'method',
    label: 'Payment Details',
    render: r => <div className="text-xs">
          <p className="font-medium text-slate-900">{r.method}{r.bankName ? ` · ${r.bankName}` : ''}</p>
          <p className="text-slate-500">{r.accountNumber} ({r.accountName})</p>
        </div>
  }, {
    key: 'status',
    label: 'Status',
    render: r => <StatusBadge status={r.status} />
  }, {
    key: 'adminNotes',
    label: 'Admin Notes',
    render: r => <span className="text-xs text-slate-500">{r.adminNotes || '—'}</span>
  }];
  const holdBalance = walletData?.summary?.holdBalance || 0;
  const totalWithdrawn = walletData?.summary?.totalWithdrawn || 0;
  const minWithdrawal = 500;

  return <div className="space-y-6">
      <PageHeader title="Withdrawals" subtitle="Pick a saved payout method from Store Settings. Admin approval starts the payout process." />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">
              Available to withdraw
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-800">
              {formatBDT(availableBalance)}
            </p>
            <p className="mt-1 text-[11px] text-emerald-700/80">
              Ei amount porjonto request korte parben (min ৳{minWithdrawal.toLocaleString()}).
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              On hold (72h escrow)
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{formatBDT(holdBalance)}</p>
            <p className="mt-1 text-[11px] text-slate-500">Release hole available e ashbe.</p>
          </CardContent>
        </Card>
        <Card className="border-indigo-200 bg-indigo-50/40">
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-indigo-700">
              Total withdrawn
            </p>
            <p className="mt-1 text-2xl font-bold text-indigo-900">{formatBDT(totalWithdrawn)}</p>
            <p className="mt-1 text-[11px] text-indigo-700/80">
              Platform theke ekhon porjonto COMPLETED payout total.
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle subtitle={`You can withdraw up to ${formatBDT(availableBalance)}`}>
              Request Withdrawal
            </CardTitle>
          </CardHeader>
          <CardContent>
            {serverError ? <div className="mb-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div> : null}

            {!payoutMethods.length ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                No saved payout methods. Go to <strong>Store Settings</strong> and add bKash / Nagad / Bank first.
              </div>
            ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <FormSelect
                label="Saved payout method"
                name="payoutMethodId"
                register={register}
                error={errors.payoutMethodId}
                required
                options={payoutMethods.map((m) => ({
                  value: m.id,
                  label: `${m.label || m.method} — ${m.accountNumber}${m.isDefault ? ' (default)' : ''}`,
                }))}
              />
              {selectedMethod ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <strong>{selectedMethod.method}</strong>
                  {selectedMethod.bankName ? ` · ${selectedMethod.bankName}` : ''}
                  <br />
                  {selectedMethod.accountName} · {selectedMethod.accountNumber}
                </div>
              ) : null}
              <div className="space-y-1.5">
                <FormInput
                  label="Withdrawal Amount (৳)"
                  name="amount"
                  type="number"
                  register={register}
                  error={errors.amount}
                  required
                  hint={`Max ${formatBDT(availableBalance)} · Min ৳${minWithdrawal.toLocaleString()}`}
                />
                <button
                  type="button"
                  onClick={fillTotalWithdraw}
                  className="text-[11px] font-semibold text-indigo-600 hover:underline"
                  disabled={availableBalance < minWithdrawal}
                >
                  Withdraw total available ({formatBDT(availableBalance)})
                </button>
              </div>
              <FormTextarea label="Notes (Optional)" name="notes" register={register} error={errors.notes} rows={2} />
              <Button type="submit" className="w-full" loading={isSubmitting} disabled={availableBalance < minWithdrawal || !payoutMethods.length}>
                Submit for Admin Approval
              </Button>
            </form>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-7">
          <DataTable columns={columns} data={withdrawals} loading={isLoading} searchPlaceholder="Search withdrawal ID or method..." searchKeys={['id', 'method', 'status']} />
        </div>
      </div>
    </div>;
};
