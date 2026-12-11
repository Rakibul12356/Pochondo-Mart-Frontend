import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { DataTable } from '@/components/tables/DataTable';
import { Badge, StatusBadge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { Input, Switch } from '@/components/common/Inputs';
import { Modal } from '@/components/common/Modal';
import { useAuth } from '@/context/AuthContext';
import { adminApi } from '@/features/admin/admin.api';
import { queryKeys } from '@/api/queryKeys';
import { formatBDT, formatDate, formatDateTime } from '@/utils/formatters';
export const SuperAdminCouponsPage = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    code: '',
    discountPercent: 10,
    minOrderAmount: 1000,
    maxDiscount: 500
  });
  const qc = useQueryClient();
  const {
    data: coupons = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.coupons.all,
    queryFn: adminApi.getCoupons
  });
  const handleCreate = async e => {
    e.preventDefault();
    await adminApi.createCoupon(form);
    qc.invalidateQueries({
      queryKey: queryKeys.coupons.all
    });
    toast.success('Coupon created');
    setModalOpen(false);
  };
  const handleToggle = async id => {
    await adminApi.toggleCoupon(id);
    qc.invalidateQueries({
      queryKey: queryKeys.coupons.all
    });
    toast.success('Coupon status updated');
  };
  const columns = [{
    key: 'code',
    label: 'Code',
    render: r => <Badge variant="primary">{r.code}</Badge>
  }, {
    key: 'discount',
    label: 'Discount',
    render: r => r.discountPercent ? `${r.discountPercent}% (max ${formatBDT(r.maxDiscount || 0)})` : formatBDT(r.discountFlat)
  }, {
    key: 'minOrderAmount',
    label: 'Min Order',
    render: r => formatBDT(r.minOrderAmount)
  }, {
    key: 'expiresAt',
    label: 'Expires',
    render: r => formatDate(r.expiresAt)
  }, {
    key: 'isActive',
    label: 'Active',
    render: r => <Switch checked={r.isActive} onChange={() => handleToggle(r.id)} />
  }];
  return <div className="space-y-5">
      <PageHeader title="Coupon Management" subtitle="Create and toggle promotional discount codes for checkout." actions={<Button size="sm" leftIcon={Plus} onClick={() => setModalOpen(true)}>Create Coupon</Button>} />
      <DataTable columns={columns} data={coupons} loading={isLoading} searchKeys={['code']} />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Promotional Coupon">
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Coupon Code</label>
            <Input required value={form.code} onChange={e => setForm({
            ...form,
            code: e.target.value
          })} placeholder="EID2027" />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Percent (%)</label>
              <Input type="number" value={form.discountPercent} onChange={e => setForm({
              ...form,
              discountPercent: e.target.value
            })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Max Discount (৳)</label>
              <Input type="number" value={form.maxDiscount} onChange={e => setForm({
              ...form,
              maxDiscount: e.target.value
            })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Min Order (৳)</label>
              <Input type="number" value={form.minOrderAmount} onChange={e => setForm({
              ...form,
              minOrderAmount: e.target.value
            })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Create Coupon</Button>
          </div>
        </form>
      </Modal>
    </div>;
};
export const SuperAdminAuditLogsPage = () => {
  const {
    data: logs = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.auditLogs.all,
    queryFn: adminApi.getAuditLogs
  });
  const columns = [{
    key: 'createdAt',
    label: 'Timestamp',
    sortable: true,
    render: r => formatDateTime(r.createdAt)
  }, {
    key: 'actorName',
    label: 'Actor',
    sortable: true
  }, {
    key: 'actorRole',
    label: 'Role',
    render: r => <StatusBadge status={r.actorRole} />
  }, {
    key: 'module',
    label: 'Module',
    render: r => <Badge variant="neutral">{r.module}</Badge>
  }, {
    key: 'action',
    label: 'Action'
  }];
  return <div className="space-y-5">
      <PageHeader title="Audit Logs" subtitle="Security and governance trail of administrative actions." />
      <DataTable columns={columns} data={logs} loading={isLoading} searchKeys={['actorName', 'module', 'action']} />
    </div>;
};
export const PlatformSettingsPage = () => {
  const {
    user
  } = useAuth();
  const qc = useQueryClient();
  const {
    data: settings
  } = useQuery({
    queryKey: queryKeys.settings.all,
    queryFn: adminApi.getSettings
  });
  const [draft, setDraft] = useState(null);
  const current = draft || settings || {};
  const handleSave = async e => {
    e.preventDefault();
    await adminApi.updateSettings(current, user?.name);
    qc.invalidateQueries({
      queryKey: queryKeys.settings.all
    });
    toast.success('Marketplace settings saved!');
    setDraft(null);
  };
  return <div className="space-y-6 max-w-3xl">
      <PageHeader title="System & Marketplace Settings" subtitle="Configure storefront branding, shipping thresholds, escrow hold hours, and operating parameters." />
      <Card>
        <CardHeader>
          <CardTitle>Storefront & System Parameters</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Marketplace Name</label>
                <Input value={current.marketplaceName || ''} onChange={e => setDraft({
                ...current,
                marketplaceName: e.target.value
              })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Support Email</label>
                <Input value={current.supportEmail || ''} onChange={e => setDraft({
                ...current,
                supportEmail: e.target.value
              })} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tagline</label>
              <Input value={current.tagline || ''} onChange={e => setDraft({
              ...current,
              tagline: e.target.value
            })} />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Hold Duration (Hours)</label>
                <Input type="number" value={current.defaultHoldHours ?? 72} onChange={e => setDraft({
                ...current,
                defaultHoldHours: Number(e.target.value)
              })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Free Shipping Over (৳)</label>
                <Input type="number" value={current.freeShippingThreshold ?? 5000} onChange={e => setDraft({
                ...current,
                freeShippingThreshold: Number(e.target.value)
              })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Standard Shipping Fee (৳)</label>
                <Input type="number" value={current.standardShippingFee ?? 80} onChange={e => setDraft({
                ...current,
                standardShippingFee: Number(e.target.value)
              })} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Min Withdrawal (৳)</label>
                <Input type="number" value={current.minWithdrawalAmount ?? 500} onChange={e => setDraft({
                ...current,
                minWithdrawalAmount: Number(e.target.value)
              })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Withdrawal Fee Flat (৳)</label>
                <Input type="number" value={current.withdrawalFeeFlat ?? 15} onChange={e => setDraft({
                ...current,
                withdrawalFeeFlat: Number(e.target.value)
              })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Withdrawal Fee %</label>
                <Input type="number" value={current.withdrawalFeePercent ?? 0} onChange={e => setDraft({
                ...current,
                withdrawalFeePercent: Number(e.target.value)
              })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Max Pending Withdrawals</label>
                <Input type="number" value={current.maxPendingWithdrawals ?? 1} onChange={e => setDraft({
                ...current,
                maxPendingWithdrawals: Number(e.target.value)
              })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Max Daily Withdrawal (৳)</label>
                <Input type="number" value={current.maxDailyWithdrawalAmount ?? 50000} onChange={e => setDraft({
                ...current,
                maxDailyWithdrawalAmount: Number(e.target.value)
              })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Monthly Platform Expenses (৳)</label>
                <Input type="number" value={current.platformExpensesMonthly ?? 18500} onChange={e => setDraft({
                ...current,
                platformExpensesMonthly: Number(e.target.value)
              })} />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2">
              <Switch label="Auto-Publish Vendor Products (ACTIVE)" checked={Boolean(current.autoPublishVendorProducts)} onChange={val => setDraft({
              ...current,
              autoPublishVendorProducts: val
            })} />
              <Switch label="Maintenance Mode" checked={Boolean(current.maintenanceMode)} onChange={val => setDraft({
              ...current,
              maintenanceMode: val
            })} />
              <Switch label="Mock Email Channel" checked={current.mockNotifyEmail !== false} onChange={val => setDraft({
              ...current,
              mockNotifyEmail: val
            })} />
              <Switch label="Mock SMS Channel" checked={current.mockNotifySms !== false} onChange={val => setDraft({
              ...current,
              mockNotifySms: val
            })} />
            </div>

            <Button type="submit" leftIcon={Save}>Save Settings</Button>
          </form>
        </CardContent>
      </Card>
    </div>;
};
