import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Store } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { StatusBadge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Input, Select, Textarea } from '@/components/common/Inputs';
import { EmptyState } from '@/components/common/Feedback';
import { RatingStars } from '@/components/ecommerce/EcommerceComponents';
import { useAuth } from '@/context/AuthContext';
import { vendorApi } from '@/features/vendors/vendor.api';
import { reviewApi } from '@/features/reviews/review.api';
import { queryKeys } from '@/api/queryKeys';
import { formatDate } from '@/utils/formatters';
export const VendorStoreSettingsPage = ({
  title = 'My Store & Settings'
}) => {
  const {
    user,
    refreshUser
  } = useAuth();
  const vendor = user?.vendorProfile || {};
  const [form, setForm] = useState({
    storeName: vendor.storeName || '',
    city: vendor.city || 'Dhaka',
    address: vendor.address || '',
    description: vendor.description || '',
    payoutMethod: vendor.payoutInfo?.method || 'bKash',
    payoutAccount: vendor.payoutInfo?.accountNumber || '',
    payoutName: vendor.payoutInfo?.accountName || ''
  });
  const [saving, setSaving] = useState(false);
  const handleSave = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      await vendorApi.updateStore(vendor.id, {
        storeName: form.storeName,
        city: form.city,
        address: form.address,
        description: form.description,
        payoutInfo: {
          method: form.payoutMethod,
          accountNumber: form.payoutAccount,
          accountName: form.payoutName
        }
      });
      await refreshUser();
      toast.success('Store settings updated!');
    } finally {
      setSaving(false);
    }
  };
  return <div className="space-y-6 max-w-3xl">
      <PageHeader title={title} subtitle="Manage your public store profile and default payout account." />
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
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Store Name</label>
                <Input value={form.storeName} onChange={e => setForm({
                ...form,
                storeName: e.target.value
              })} required />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                <Select value={form.city} onChange={e => setForm({
                ...form,
                city: e.target.value
              })}>
                  <option value="Dhaka">Dhaka</option>
                  <option value="Chattogram">Chattogram</option>
                  <option value="Tangail">Tangail</option>
                  <option value="Rajshahi">Rajshahi</option>
                  <option value="Sylhet">Sylhet</option>
                </Select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Store Address</label>
              <Input value={form.address} onChange={e => setForm({
              ...form,
              address: e.target.value
            })} required />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Store Description</label>
              <Textarea value={form.description} onChange={e => setForm({
              ...form,
              description: e.target.value
            })} rows={3} />
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Default Payout Account
              </h4>
              <div className="grid gap-4 sm:grid-cols-3">
                <Select value={form.payoutMethod} onChange={e => setForm({
                ...form,
                payoutMethod: e.target.value
              })}>
                  <option value="bKash">bKash</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Rocket">Rocket</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </Select>
                <Input placeholder="Account / Wallet Number" value={form.payoutAccount} onChange={e => setForm({
                ...form,
                payoutAccount: e.target.value
              })} />
                <Input placeholder="Account Holder Name" value={form.payoutName} onChange={e => setForm({
                ...form,
                payoutName: e.target.value
              })} />
              </div>
            </div>

            <Button type="submit" loading={saving}>Save Store Settings</Button>
          </form>
        </CardContent>
      </Card>
    </div>;
};
export const VendorReviewsPage = () => {
  const {
    user
  } = useAuth();
  const vendorId = user?.vendorId || user?.vendorProfile?.id;
  const {
    data: reviews = []
  } = useQuery({
    queryKey: queryKeys.reviews.byVendor(vendorId),
    queryFn: () => reviewApi.getAll({
      vendorId
    }),
    enabled: Boolean(vendorId)
  });
  return <div className="space-y-5">
      <PageHeader title="Store Reviews" subtitle="Customer feedback across your listed products." />
      {reviews.length === 0 ? <EmptyState title="No customer reviews yet" /> : <div className="grid gap-4 md:grid-cols-2">
          {reviews.map(rev => <Card key={rev.id}>
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-900">{rev.productName}</p>
                  <span className="text-xs text-slate-400">{formatDate(rev.createdAt)}</span>
                </div>
                <RatingStars rating={rev.rating} />
                <p className="text-xs font-semibold text-slate-800">{rev.title}</p>
                <p className="text-xs text-slate-600">{rev.comment}</p>
                <p className="text-[11px] text-slate-500">Customer: {rev.customerName}</p>
              </CardContent>
            </Card>)}
        </div>}
    </div>;
};
