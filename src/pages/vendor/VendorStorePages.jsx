import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Plus, Star, Store, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { Badge, StatusBadge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Input, Select, Textarea } from '@/components/common/Inputs';
import { EmptyState } from '@/components/common/Feedback';
import { Modal } from '@/components/common/Modal';
import { RatingStars } from '@/components/ecommerce/EcommerceComponents';
import { useAuth } from '@/context/AuthContext';
import { vendorApi } from '@/features/vendors/vendor.api';
import { reviewApi } from '@/features/reviews/review.api';
import { queryKeys } from '@/api/queryKeys';
import { formatDate } from '@/utils/formatters';
import { confirmAction } from '@/utils/swal';

const PAYOUT_METHOD_OPTIONS = ['bKash', 'Nagad', 'Rocket', 'Bank Transfer'];

const emptyPayoutDraft = () => ({
  id: null,
  method: 'bKash',
  accountNumber: '',
  accountName: '',
  bankName: '',
  label: '',
  isDefault: false,
});

export const VendorStoreSettingsPage = ({ title = 'My Store & Settings' }) => {
  const { user, refreshUser } = useAuth();
  const vendor = user?.vendorProfile || {};
  const initialMethods = useMemo(() => {
    if (Array.isArray(vendor.payoutMethods) && vendor.payoutMethods.length) {
      return vendor.payoutMethods;
    }
    if (vendor.payoutInfo) {
      return [
        {
          id: `pm-${vendor.id || 'tmp'}-1`,
          method: vendor.payoutInfo.method || 'bKash',
          accountNumber: vendor.payoutInfo.accountNumber || '',
          accountName: vendor.payoutInfo.accountName || '',
          bankName: vendor.payoutInfo.bankName || '',
          label: vendor.payoutInfo.method || 'Primary',
          isDefault: true,
        },
      ];
    }
    return [];
  }, [vendor]);

  const [form, setForm] = useState({
    storeName: vendor.storeName || '',
    city: vendor.city || 'Dhaka',
    address: vendor.address || '',
    description: vendor.description || '',
  });
  const [payoutMethods, setPayoutMethods] = useState(initialMethods);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState(emptyPayoutDraft());

  const openAdd = () => {
    setDraft({
      ...emptyPayoutDraft(),
      accountName: vendor.ownerName || vendor.storeName || '',
      isDefault: payoutMethods.length === 0,
    });
    setModalOpen(true);
  };

  const openEdit = (pm) => {
    setDraft({ ...pm });
    setModalOpen(true);
  };

  const savePayoutDraft = () => {
    if (!draft.accountNumber || draft.accountNumber.trim().length < 6) {
      toast.error('Enter a valid account / wallet number');
      return;
    }
    if (!draft.accountName || draft.accountName.trim().length < 2) {
      toast.error('Account holder name is required');
      return;
    }
    if (draft.method === 'Bank Transfer' && (!draft.bankName || draft.bankName.trim().length < 2)) {
      toast.error('Bank name is required for Bank Transfer');
      return;
    }

    const normalized = {
      id: draft.id || `pm-${Date.now()}`,
      method: draft.method,
      accountNumber: draft.accountNumber.trim(),
      accountName: draft.accountName.trim(),
      bankName: draft.method === 'Bank Transfer' ? draft.bankName.trim() : '',
      label: (draft.label || draft.method).trim(),
      isDefault: Boolean(draft.isDefault),
    };

    setPayoutMethods((prev) => {
      const exists = prev.some((p) => p.id === normalized.id);
      let next = exists
        ? prev.map((p) => (p.id === normalized.id ? normalized : p))
        : [...prev, normalized];
      if (normalized.isDefault) {
        next = next.map((p) => ({ ...p, isDefault: p.id === normalized.id }));
      } else if (!next.some((p) => p.isDefault) && next.length) {
        next = next.map((p, idx) => ({ ...p, isDefault: idx === 0 }));
      }
      return next;
    });
    setModalOpen(false);
  };

  const removePayout = async (id) => {
    if (payoutMethods.length <= 1) {
      toast.error('Keep at least one payout method for withdrawals.');
      return;
    }
    const ok = await confirmAction({
      title: 'Remove payout method?',
      text: 'You can add it again later from Store Settings.',
      confirmText: 'Remove',
      danger: true,
    });
    if (!ok) return;
    setPayoutMethods((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (!next.some((p) => p.isDefault) && next[0]) {
        next[0] = { ...next[0], isDefault: true };
      }
      return next;
    });
  };

  const setDefault = (id) => {
    setPayoutMethods((prev) => prev.map((p) => ({ ...p, isDefault: p.id === id })));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!payoutMethods.length) {
      toast.error('Add at least one payout method (bKash / Nagad / Bank).');
      return;
    }
    setSaving(true);
    try {
      const defaultPm = payoutMethods.find((p) => p.isDefault) || payoutMethods[0];
      await vendorApi.updateStore(vendor.id, {
        storeName: form.storeName,
        city: form.city,
        address: form.address,
        description: form.description,
        payoutMethods,
        payoutInfo: {
          method: defaultPm.method,
          accountNumber: defaultPm.accountNumber,
          accountName: defaultPm.accountName,
          bankName: defaultPm.bankName || '',
        },
      });
      await refreshUser();
      toast.success('Store settings & payout methods saved!');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title={title}
        subtitle="Full store profile plus multiple payout methods (bKash, Nagad, Rocket, Bank). Withdrawals pick from these saved accounts; Admin approval starts payout."
      />

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Store className="h-5 w-5" />
              </div>
              <CardTitle subtitle={`Trade License: ${vendor.tradeLicense || 'N/A'}`}>
                {vendor.storeName}
              </CardTitle>
            </div>
            <StatusBadge status={vendor.status} />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Store Name</label>
                <Input
                  value={form.storeName}
                  onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">City</label>
                <Select
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                >
                  <option value="Dhaka">Dhaka</option>
                  <option value="Chattogram">Chattogram</option>
                  <option value="Tangail">Tangail</option>
                  <option value="Rajshahi">Rajshahi</option>
                  <option value="Sylhet">Sylhet</option>
                </Select>
              </div>
              <div className="sm:col-span-2 lg:col-span-1">
                <label className="mb-1 block text-xs font-medium text-slate-700">Store Address</label>
                <Input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  required
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Store Description</label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle subtitle="Add bKash, Nagad, Rocket, or Bank. Withdraw page only lists these.">
              Payout methods
            </CardTitle>
            <Button type="button" size="sm" leftIcon={Plus} onClick={openAdd}>
              Add method
            </Button>
          </CardHeader>
          <CardContent>
            {payoutMethods.length === 0 ? (
              <EmptyState
                title="No payout methods yet"
                description="Add at least one wallet or bank account to request withdrawals."
                actionLabel="Add payout method"
                onAction={openAdd}
              />
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {payoutMethods.map((pm) => (
                  <div
                    key={pm.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {pm.label || pm.method}
                        </p>
                        <p className="text-xs text-slate-500">{pm.method}</p>
                      </div>
                      {pm.isDefault ? (
                        <Badge variant="success">Default</Badge>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDefault(pm.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:underline"
                        >
                          <Star className="h-3 w-3" /> Set default
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-slate-700">
                      {pm.accountName}
                      <br />
                      {pm.accountNumber}
                      {pm.bankName ? (
                        <>
                          <br />
                          {pm.bankName}
                        </>
                      ) : null}
                    </p>
                    <div className="flex gap-2 pt-1">
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        leftIcon={Pencil}
                        onClick={() => openEdit(pm)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="xs"
                        variant="danger"
                        leftIcon={Trash2}
                        onClick={() => removePayout(pm.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" loading={saving}>
            Save Store Settings
          </Button>
        </div>
      </form>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={draft.id ? 'Edit payout method' : 'Add payout method'}
        subtitle="Saved methods appear on the Withdrawals page for selection."
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={savePayoutDraft}>
              Save method
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Type</label>
            <Select
              value={draft.method}
              onChange={(e) => setDraft({ ...draft, method: e.target.value })}
            >
              {PAYOUT_METHOD_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Label (optional)</label>
            <Input
              value={draft.label}
              onChange={(e) => setDraft({ ...draft, label: e.target.value })}
              placeholder="e.g. Personal bKash"
            />
          </div>
          {draft.method === 'Bank Transfer' ? (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Bank name</label>
              <Input
                value={draft.bankName}
                onChange={(e) => setDraft({ ...draft, bankName: e.target.value })}
                placeholder="e.g. Dutch-Bangla Bank"
              />
            </div>
          ) : null}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Account / Wallet number
            </label>
            <Input
              value={draft.accountNumber}
              onChange={(e) => setDraft({ ...draft, accountNumber: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Account holder name
            </label>
            <Input
              value={draft.accountName}
              onChange={(e) => setDraft({ ...draft, accountName: e.target.value })}
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={Boolean(draft.isDefault)}
              onChange={(e) => setDraft({ ...draft, isDefault: e.target.checked })}
            />
            Set as default for withdrawals
          </label>
        </div>
      </Modal>
    </div>
  );
};

export const VendorReviewsPage = () => {
  const { user } = useAuth();
  const vendorId = user?.vendorId || user?.vendorProfile?.id;
  const { data: reviews = [] } = useQuery({
    queryKey: queryKeys.reviews.byVendor(vendorId),
    queryFn: () => reviewApi.getAll({ vendorId }),
    enabled: Boolean(vendorId),
  });
  return (
    <div className="space-y-5">
      <PageHeader title="Store Reviews" subtitle="Customer feedback across your listed products." />
      {reviews.length === 0 ? (
        <EmptyState title="No customer reviews yet" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {reviews.map((rev) => (
            <Card key={rev.id}>
              <CardContent className="space-y-2 p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-900">{rev.productName}</p>
                  <span className="text-xs text-slate-400">{formatDate(rev.createdAt)}</span>
                </div>
                <RatingStars rating={rev.rating} />
                <p className="text-xs font-semibold text-slate-800">{rev.title}</p>
                <p className="text-xs text-slate-600">{rev.comment}</p>
                <p className="text-[11px] text-slate-500">Customer: {rev.customerName}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
