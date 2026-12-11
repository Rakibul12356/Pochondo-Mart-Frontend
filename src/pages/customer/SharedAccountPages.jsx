import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Bell, Camera, CheckCheck, CheckCircle2, KeyRound, Lock, Plus, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/Feedback';
import { Modal } from '@/components/common/Modal';
import { FormInput, FormSelect, FormTextarea } from '@/components/forms/FormFields';
import { Input, Select } from '@/components/common/Inputs';
import { useAuth } from '@/context/AuthContext';
import { notificationApi } from '@/features/notifications/notification.api';
import { reportApi } from '@/features/reports/report.api';
import { authApi } from '@/features/auth/auth.api';
import { queryKeys } from '@/api/queryKeys';
import { REPORT_CATEGORIES } from '@/constants/orderStatus';
import { changePasswordSchema, reportSchema } from '@/schemas/validationSchemas';
import { formatDateTime, formatRelativeTime } from '@/utils/formatters';
export const NotificationsPage = ({
  roleTitle = 'Notifications'
}) => {
  const {
    user
  } = useAuth();
  const qc = useQueryClient();
  const {
    data: notifications = []
  } = useQuery({
    queryKey: queryKeys.notifications.all(user?.id),
    queryFn: () => notificationApi.getForUser(user.id),
    enabled: Boolean(user?.id)
  });
  const markRead = async id => {
    await notificationApi.markAsRead(id);
    qc.invalidateQueries({
      queryKey: queryKeys.notifications.all(user.id)
    });
  };
  const markAll = async () => {
    await notificationApi.markAllRead(user.id);
    qc.invalidateQueries({
      queryKey: queryKeys.notifications.all(user.id)
    });
    toast.success('All notifications marked as read');
  };
  return <div className="space-y-5">
      <PageHeader title={roleTitle} subtitle="Stay updated on orders, payouts, stock alerts, and platform actions." actions={notifications.some(n => !n.isRead) ? <Button size="sm" variant="outline" leftIcon={CheckCheck} onClick={markAll}>
              Mark All Read
            </Button> : null} />

      {notifications.length === 0 ? <EmptyState icon={Bell} title="You're all caught up" description="No notifications at the moment." /> : <Card>
          <CardContent className="divide-y divide-slate-100 p-0">
            {notifications.map(n => <div key={n.id} onClick={() => !n.isRead && markRead(n.id)} className={`flex items-start justify-between gap-4 p-4 transition-colors ${!n.isRead ? 'bg-indigo-50/40 cursor-pointer hover:bg-indigo-50/70' : ''}`}>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{n.title}</span>
                    {!n.isRead ? <span className="h-2 w-2 rounded-full bg-indigo-600" /> : null}
                  </div>
                  <p className="text-xs text-slate-600">{n.message}</p>
                  <p className="text-[11px] text-slate-400">
                    {formatRelativeTime(n.createdAt)}
                    {n.channels?.length
                      ? ` · ${(n.channels || []).join(' · ')}`
                      : ' · IN_APP'}
                  </p>
                </div>
                <StatusBadge status={n.type} />
              </div>)}
          </CardContent>
        </Card>}
    </div>;
};
export const SubmitReportsPage = ({
  title = 'Support & Reports'
}) => {
  const {
    user
  } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const qc = useQueryClient();
  const {
    data: reports = []
  } = useQuery({
    queryKey: queryKeys.reports.list({
      reporterId: user?.id
    }),
    queryFn: () => reportApi.getAll({
      reporterId: user.id
    }),
    enabled: Boolean(user?.id)
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: {
      errors,
      isSubmitting
    }
  } = useForm({
    resolver: zodResolver(reportSchema)
  });
  const createMutation = useMutation({
    mutationFn: values => reportApi.create({
      ...values,
      reporterId: user.id,
      reporterRole: user.role,
      reporterName: user.vendorProfile?.storeName || user.name
    }),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: queryKeys.reports.all
      });
      toast.success('Report submitted to Admin review queue.');
      reset();
      setModalOpen(false);
    }
  });
  return <div className="space-y-5">
      <PageHeader title={title} subtitle="Submit issues to Admin / Super Admin and track resolution responses." actions={<Button size="sm" leftIcon={Plus} onClick={() => setModalOpen(true)}>
            Submit Report
          </Button>} />

      {reports.length === 0 ? <EmptyState title="No submitted reports" description="Click 'Submit Report' if you need assistance." /> : <div className="space-y-3">
          {reports.map(rep => <Card key={rep.id}>
              <CardContent className="p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-indigo-600">{rep.id}</span>
                    <span className="text-sm font-semibold text-slate-900">{rep.subject}</span>
                  </div>
                  <StatusBadge status={rep.status} />
                </div>
                <p className="text-xs text-slate-600">{rep.description}</p>
                <div className="flex flex-wrap gap-3 text-[11px] text-slate-400">
                  <span>Category: {rep.category}</span>
                  {rep.relatedOrderId ? <span>Order: {rep.relatedOrderId}</span> : null}
                  <span>Submitted: {formatDateTime(rep.createdAt)}</span>
                </div>
                {rep.adminResponse ? <div className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900">
                    <strong>Admin Response:</strong> {rep.adminResponse}
                  </div> : null}
              </CardContent>
            </Card>)}
        </div>}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Submit Support / Issue Report">
        <form onSubmit={handleSubmit(v => createMutation.mutate(v))} className="space-y-4">
          <FormSelect label="Category" name="category" register={register} error={errors.category} required placeholder="Select issue category" options={REPORT_CATEGORIES.map(c => ({
          value: c,
          label: c
        }))} />
          <FormInput label="Subject" name="subject" register={register} error={errors.subject} required />
          <FormInput label="Related Order ID (Optional)" name="relatedOrderId" register={register} error={errors.relatedOrderId} placeholder="e.g. ORD-1017" />
          <FormTextarea label="Description" name="description" register={register} error={errors.description} required />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isSubmitting || createMutation.isPending}>Submit</Button>
          </div>
        </form>
      </Modal>
    </div>;
};
export const ProfileSettingsPage = () => {
  const {
    user,
    refreshUser
  } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    gender: user?.gender || '',
    dob: user?.dob || '',
    city: user?.city || 'Dhaka',
    address: user?.address || '',
    avatar: user?.avatar || '',
  });
  const [saving, setSaving] = useState(false);

  const {
    register: registerPwd,
    handleSubmit: handlePwdSubmit,
    reset: resetPwd,
    formState: { errors: pwdErrors, isSubmitting: pwdSubmitting },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
  });

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, avatar: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      await authApi.updateProfile(user.id, form);
      await refreshUser();
      toast.success('Profile updated successfully');
    } finally {
      setSaving(false);
    }
  };

  const onChangePassword = async (values) => {
    try {
      await authApi.changePassword(user.id, values);
      toast.success('Password updated successfully');
      resetPwd();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <Card>
      <CardContent className="p-6 sm:p-8 space-y-8">
        {/* Avatar — top-left */}
        <div className="flex items-start justify-start">
          <div className="relative">
            <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-slate-200 bg-slate-50 text-slate-400">
              {form.avatar ? (
                <img src={form.avatar} alt={form.name} className="h-full w-full object-cover" />
              ) : (
                <User className="h-11 w-11" strokeWidth={1.5} />
              )}
            </div>
            <label
              title="Change profile photo"
              className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-blue-900 text-white shadow-sm hover:bg-blue-800 transition-colors"
            >
              <Camera className="h-3.5 w-3.5" />
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>
        </div>

        {/* Profile Form */}
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <Input
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Gender</label>
              <Select
                value={form.gender}
                onChange={e => setForm({ ...form, gender: e.target.value })}
              >
                <option value="">Select an option</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date of Birth</label>
              <Input
                type="date"
                value={form.dob}
                onChange={e => setForm({ ...form, dob: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
              <div className="relative">
                <Input value={user?.email || ''} disabled className="pr-9 bg-slate-50" />
                <CheckCircle2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mobile No</label>
              <Input
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
              <Input
                value={form.city}
                onChange={e => setForm({ ...form, city: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
              <Input
                value={form.address}
                onChange={e => setForm({ ...form, address: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              loading={saving}
              className="bg-blue-900 hover:bg-blue-800 px-6"
            >
              Update Profile
            </Button>
          </div>
        </form>

        {/* Integrated Change Password Section */}
        <div className="border-t border-slate-100 pt-6">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Lock className="h-4 w-4 text-slate-500" />
            <span>Change Password</span>
          </h3>
          <form onSubmit={handlePwdSubmit(onChangePassword)} className="space-y-4">
            <div className="space-y-4">
              <FormInput
                label="Current Password"
                name="currentPassword"
                type="password"
                register={registerPwd}
                error={pwdErrors.currentPassword}
                required
              />
              <FormInput
                label="New Password"
                name="newPassword"
                type="password"
                register={registerPwd}
                error={pwdErrors.newPassword}
                required
              />
              <FormInput
                label="Confirm Password"
                name="confirmPassword"
                type="password"
                register={registerPwd}
                error={pwdErrors.confirmPassword}
                required
              />
            </div>
            <div className="flex justify-end">
              <Button
                type="submit"
                loading={pwdSubmitting}
                className="bg-blue-900 hover:bg-blue-800 px-6"
              >
                Change Password
              </Button>
            </div>
          </form>
        </div>
      </CardContent>
    </Card>
  );
};
export const ChangePasswordPage = () => {
  const {
    user
  } = useAuth();
  const {
    register,
    handleSubmit,
    reset,
    formState: {
      errors,
      isSubmitting
    }
  } = useForm({
    resolver: zodResolver(changePasswordSchema)
  });
  const onSubmit = async values => {
    try {
      await authApi.changePassword(user.id, values);
      toast.success('Password updated successfully');
      reset();
    } catch (err) {
      toast.error(err.message);
    }
  };
  return <div className="space-y-6 max-w-lg">
      <PageHeader title="Change Password" subtitle="Update your account login password." />
      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormInput label="Current Password" name="currentPassword" type="password" register={register} error={errors.currentPassword} required />
            <FormInput label="New Password" name="newPassword" type="password" register={register} error={errors.newPassword} required />
            <FormInput label="Confirm New Password" name="confirmPassword" type="password" register={register} error={errors.confirmPassword} required />
            <Button type="submit" loading={isSubmitting} leftIcon={KeyRound}>
              Update Password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>;
};
