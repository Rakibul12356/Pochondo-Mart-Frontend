import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus, ShieldCheck, UserCog } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { DataTable } from '@/components/tables/DataTable';
import { Badge, StatusBadge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { Checkbox, Switch } from '@/components/common/Inputs';
import { Modal } from '@/components/common/Modal';
import { Tabs } from '@/components/common/NavigationUI';
import { FormInput } from '@/components/forms/FormFields';
import { useAuth } from '@/context/AuthContext';
import { adminApi } from '@/features/admin/admin.api';
import { queryKeys } from '@/api/queryKeys';
import { ALL_PERMISSIONS, PERMISSION_GROUPS } from '@/constants/permissions';
import { adminAccountSchema } from '@/schemas/validationSchemas';
import { formatDate } from '@/utils/formatters';
import { confirmAction } from '@/utils/swal';
export const SuperAdminAdminsPage = () => {
  const {
    user
  } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'permissions' ? 'permissions' : 'accounts';
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedPerms, setSelectedPerms] = useState([]);
  const qc = useQueryClient();
  const {
    data: admins = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.admins.all,
    queryFn: adminApi.getAdmins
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
    resolver: zodResolver(adminAccountSchema),
    values: editing ? {
      name: editing.name,
      email: editing.email,
      phone: editing.phone,
      department: editing.department || 'Operations',
      isActive: editing.isActive,
      permissions: editing.permissions || []
    } : {
      name: '',
      email: '',
      phone: '',
      department: 'Operations',
      isActive: true,
      permissions: []
    }
  });
  const openCreate = () => {
    setEditing(null);
    setSelectedPerms([]);
    reset();
    setModalOpen(true);
  };
  const openEdit = adm => {
    setEditing(adm);
    setSelectedPerms(adm.permissions || []);
    setModalOpen(true);
  };
  const togglePerm = permKey => {
    setSelectedPerms(prev => prev.includes(permKey) ? prev.filter(p => p !== permKey) : [...prev, permKey]);
  };
  const onSubmit = async values => {
    try {
      if (editing) {
        await adminApi.updateAdmin(editing.id, {
          ...values,
          permissions: selectedPerms
        }, user?.name);
        toast.success('Admin account updated');
      } else {
        await adminApi.createAdmin({
          ...values,
          permissions: selectedPerms
        }, user?.name);
        toast.success('Admin account created (demo password: Password123!)');
      }
      qc.invalidateQueries({
        queryKey: queryKeys.admins.all
      });
      setModalOpen(false);
    } catch (err) {
      toast.error(err.message);
    }
  };
  const handleToggleActive = async adm => {
    const next = !adm.isActive;
    const ok = await confirmAction({
      title: `${next ? 'Activate' : 'Deactivate'} Admin ${adm.name}?`,
      confirmText: next ? 'Activate' : 'Deactivate',
      danger: !next
    });
    if (ok) {
      await adminApi.updateAdmin(adm.id, {
        isActive: next
      }, user?.name);
      qc.invalidateQueries({
        queryKey: queryKeys.admins.all
      });
      toast.success(`Admin ${next ? 'activated' : 'deactivated'}`);
    }
  };
  const columns = [{
    key: 'name',
    label: 'Admin',
    sortable: true,
    render: r => <div>
          <p className="font-semibold text-slate-900">{r.name}</p>
          <p className="text-[11px] text-slate-500">{r.email}</p>
        </div>
  }, {
    key: 'department',
    label: 'Department'
  }, {
    key: 'permissions',
    label: 'Permissions',
    render: r => <Badge variant="primary">
          {r.permissions?.length || 0} / {ALL_PERMISSIONS.length} granted
        </Badge>
  }, {
    key: 'isActive',
    label: 'Status',
    render: r => <Switch checked={r.isActive} onChange={() => handleToggleActive(r)} />
  }, {
    key: 'createdAt',
    label: 'Created',
    render: r => formatDate(r.createdAt)
  }, {
    key: 'actions',
    label: 'Action',
    align: 'right',
    render: r => <Button size="xs" variant="outline" leftIcon={Pencil} onClick={() => openEdit(r)}>
          Edit & Perms
        </Button>
  }];
  return <div className="space-y-5">
      <PageHeader title="Admin & Permission Management" subtitle="Create, activate/deactivate, and assign granular permissions to Admin accounts." actions={<Button size="sm" leftIcon={Plus} onClick={openCreate}>
            Create Admin
          </Button>} />

      <Tabs
        activeTab={activeTab}
        onChange={(tab) => setSearchParams(tab === 'permissions' ? { tab: 'permissions' } : {})}
        tabs={[
          { value: 'accounts', label: 'Admin Accounts', icon: UserCog, badge: admins.length },
          { value: 'permissions', label: 'Roles & Permissions Matrix', icon: ShieldCheck },
        ]}
      />

      {activeTab === 'permissions' ? (
        <SuperAdminPermissionsPage embedded />
      ) : (
        <DataTable columns={columns} data={admins} loading={isLoading} searchKeys={['name', 'email', 'department']} />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit Admin: ${editing.name}` : 'Create New Admin Account'} size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput label="Full Name" name="name" register={register} error={errors.name} required />
            <FormInput label="Email" name="email" type="email" register={register} error={errors.email} required />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput label="Phone" name="phone" register={register} error={errors.phone} required />
            <FormInput label="Department" name="department" register={register} error={errors.department} required />
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Assign Permissions ({selectedPerms.length})
              </h4>
              <div className="flex gap-2">
                <Button type="button" size="xs" variant="ghost" onClick={() => setSelectedPerms(ALL_PERMISSIONS)}>
                  Select All
                </Button>
                <Button type="button" size="xs" variant="ghost" onClick={() => setSelectedPerms([])}>
                  Clear
                </Button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {PERMISSION_GROUPS.map(grp => <div key={grp.group} className="rounded-xl border border-slate-200 p-3 space-y-2">
                  <p className="text-xs font-semibold text-slate-900">{grp.group}</p>
                  {grp.items.map(item => <Checkbox key={item.key} label={item.label} checked={selectedPerms.includes(item.key)} onChange={() => togglePerm(item.key)} />)}
                </div>)}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isSubmitting}>Save Admin</Button>
          </div>
        </form>
      </Modal>
    </div>;
};
export const SuperAdminPermissionsPage = ({ embedded = false }) => {
  const {
    user
  } = useAuth();
  const qc = useQueryClient();
  const {
    data: admins = []
  } = useQuery({
    queryKey: queryKeys.admins.all,
    queryFn: adminApi.getAdmins
  });
  const updateMutation = useMutation({
    mutationFn: ({
      adminId,
      permissions
    }) => adminApi.updateAdmin(adminId, {
      permissions
    }, user?.name),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: queryKeys.admins.all
      });
      toast.success('Permission matrix updated');
    }
  });
  const handleToggle = (admin, permKey) => {
    const current = admin.permissions || [];
    const next = current.includes(permKey) ? current.filter(p => p !== permKey) : [...current, permKey];
    updateMutation.mutate({
      adminId: admin.id,
      permissions: next
    });
  };
  return <div className="space-y-6">
      {!embedded ? (
        <PageHeader title="Roles & Permission Matrix" subtitle="Super Admin holds all 16 permissions automatically. Toggle explicit permissions per Admin below." />
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-indigo-600" />
            <CardTitle subtitle="Super Admin role bypasses restrictions and holds full platform control">
              Role Hierarchy & Access Matrix
            </CardTitle>
          </div>
          <StatusBadge status="ACTIVE" label="Live Enforcement" />
        </CardHeader>
        <CardContent className="p-0">
          {/* Mobile Cards */}
          <div className="space-y-3 bg-slate-50/60 p-3.5 md:hidden">
            {PERMISSION_GROUPS.flatMap(g => g.items).map(perm => (
              <div key={perm.key} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">{perm.key}</p>
                    <p className="text-[11px] text-slate-500">{perm.description}</p>
                  </div>
                  <Badge variant="success" className="shrink-0">Super Admin</Badge>
                </div>
                <div className="space-y-2">
                  {admins.map(adm => {
                    const granted = (adm.permissions || []).includes(perm.key);
                    return (
                      <div key={adm.id} className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 truncate">{adm.name}</p>
                          <p className="text-[10px] text-slate-400 truncate">{adm.email}</p>
                        </div>
                        <Switch checked={granted} onChange={() => handleToggle(adm, perm.key)} />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Matrix Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-4 py-3">Permission Key</th>
                  <th className="px-4 py-3">Super Admin</th>
                  {admins.map(adm => <th key={adm.id} className="px-4 py-3">
                      <div>{adm.name}</div>
                      <div className="text-[10px] font-normal text-slate-400">{adm.email}</div>
                    </th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {PERMISSION_GROUPS.flatMap(g => g.items).map(perm => <tr key={perm.key} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{perm.key}</p>
                      <p className="text-[11px] text-slate-500">{perm.description}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="success">Granted</Badge>
                    </td>
                    {admins.map(adm => {
                      const granted = (adm.permissions || []).includes(perm.key);
                      return <td key={adm.id} className="px-4 py-3">
                              <Switch checked={granted} onChange={() => handleToggle(adm, perm.key)} />
                            </td>;
                    })}
                  </tr>)}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>;
};
