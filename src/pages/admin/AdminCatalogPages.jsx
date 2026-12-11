import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CheckCircle, PauseCircle, Percent, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { DataTable, TableActions } from '@/components/tables/DataTable';
import { Badge, StatusBadge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Select, Switch } from '@/components/common/Inputs';
import { Modal } from '@/components/common/Modal';
import { FormCheckbox, FormInput, FormTextarea } from '@/components/forms/FormFields';
import { productApi } from '@/features/products/product.api';
import { categoryApi } from '@/features/categories/category.api';
import { analyticsApi } from '@/features/analytics/analytics.api';
import { queryKeys } from '@/api/queryKeys';
import { categorySchema } from '@/schemas/validationSchemas';
import { PRODUCT_OWNER_TYPE, PRODUCT_STATUS } from '@/constants/orderStatus';
import { formatBDT } from '@/utils/formatters';
import { confirmAction, showSuccessAlert } from '@/utils/swal';
export const AdminProductsPage = ({
  addPath = '/admin/products/add'
}) => {
  const [ownerFilter, setOwnerFilter] = useState('');
  const qc = useQueryClient();
  const {
    data: products = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.products.list({
      ownerType: ownerFilter
    }),
    queryFn: () => productApi.getAll({
      ownerType: ownerFilter
    })
  });
  const toggleStatus = async product => {
    const next = product.status === PRODUCT_STATUS.ACTIVE ? PRODUCT_STATUS.SUSPENDED : PRODUCT_STATUS.ACTIVE;
    const ok = await confirmAction({
      title: `${next === PRODUCT_STATUS.SUSPENDED ? 'Suspend' : 'Activate'} ${product.name}?`,
      text: next === PRODUCT_STATUS.SUSPENDED ? 'Suspended products are hidden from public storefront listings.' : 'This product will become visible on the public marketplace.',
      confirmText: next === PRODUCT_STATUS.SUSPENDED ? 'Suspend' : 'Activate',
      danger: next === PRODUCT_STATUS.SUSPENDED
    });
    if (ok) {
      await productApi.update(product.id, {
        status: next
      });
      qc.invalidateQueries({
        queryKey: queryKeys.products.all
      });
      toast.success(`Product marked ${next}`);
    }
  };
  const columns = [{
    key: 'name',
    label: 'Product',
    sortable: true,
    render: r => <div>
          <p className="font-semibold text-slate-900">{r.name}</p>
          <p className="text-[11px] text-slate-500">SKU: {r.sku} • {r.brand}</p>
        </div>
  }, {
    key: 'ownerType',
    label: 'Owner',
    render: r => <div>
          <StatusBadge status={r.ownerType} />
          <p className="mt-0.5 text-[11px] text-slate-500">{r.vendorName}</p>
        </div>
  }, {
    key: 'categoryName',
    label: 'Category'
  }, {
    key: 'effectivePrice',
    label: 'Price',
    sortable: true,
    render: r => formatBDT(r.effectivePrice)
  }, {
    key: 'stock',
    label: 'Stock',
    sortable: true
  }, {
    key: 'status',
    label: 'Status',
    render: r => <StatusBadge status={r.status} />
  }, {
    key: 'actions',
    label: 'Action',
    align: 'right',
    render: r => <Button size="xs" variant={r.status === PRODUCT_STATUS.ACTIVE ? 'danger' : 'success'} leftIcon={r.status === PRODUCT_STATUS.ACTIVE ? PauseCircle : CheckCircle} onClick={() => toggleStatus(r)}>
          {r.status === PRODUCT_STATUS.ACTIVE ? 'Suspend' : 'Activate'}
        </Button>
  }];
  return <div className="space-y-5">
      <PageHeader title="All Marketplace Products" subtitle="Manage platform-owned products (ownerType = PLATFORM) and moderate vendor listings." actions={<Link to={addPath}>
            <Button size="sm" leftIcon={Plus}>Add Platform Product</Button>
          </Link>} />

      <DataTable columns={columns} data={products} loading={isLoading} searchPlaceholder="Search product, SKU, brand, vendor..." searchKeys={['name', 'sku', 'brand', 'vendorName', 'categoryName']} filters={<Select value={ownerFilter} onChange={e => setOwnerFilter(e.target.value)} className="w-44 text-xs">
            <option value="">All Owners</option>
            <option value={PRODUCT_OWNER_TYPE.PLATFORM}>Platform Owned</option>
            <option value={PRODUCT_OWNER_TYPE.VENDOR}>Vendor Owned</option>
          </Select>} />
    </div>;
};
export const AdminCategoriesPage = () => {
  const emptySub = () => ({
    id: `sub-new-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: '',
    otherName: '',
    description: '',
    isActive: true,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [subcategories, setSubcategories] = useState([emptySub()]);
  const qc = useQueryClient();
  const {
    data: categories = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: categoryApi.getAll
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
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: '',
      otherName: '',
      description: '',
      commissionRate: 5,
      isCommissionActive: true,
      isFeatured: true,
      subcategories: [emptySub()],
    }
  });

  const openCreate = () => {
    const initialSubs = [emptySub()];
    setEditing(null);
    setSubcategories(initialSubs);
    reset({
      name: '',
      otherName: '',
      description: '',
      commissionRate: 5,
      isCommissionActive: true,
      isFeatured: true,
      subcategories: initialSubs,
    });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    const subs = cat.subcategories?.length
      ? cat.subcategories.map((s) => ({ ...s }))
      : [emptySub()];
    setEditing(cat);
    setSubcategories(subs);
    reset({
      name: cat.name,
      otherName: cat.otherName || '',
      description: cat.description,
      commissionRate: cat.commissionRate,
      isCommissionActive: cat.isCommissionActive,
      isFeatured: cat.isFeatured,
      subcategories: subs,
    });
    setModalOpen(true);
  };

  const updateSub = (index, field, value) => {
    setSubcategories((prev) => {
      const next = prev.map((s, i) => (i === index ? { ...s, [field]: value } : s));
      reset((current) => ({ ...current, subcategories: next }));
      return next;
    });
  };

  const addSub = () => {
    setSubcategories((prev) => {
      const next = [...prev, emptySub()];
      reset((current) => ({ ...current, subcategories: next }));
      return next;
    });
  };

  const removeSub = (index) => {
    setSubcategories((prev) => {
      const next = prev.length <= 1 ? prev : prev.filter((_, i) => i !== index);
      reset((current) => ({ ...current, subcategories: next }));
      return next;
    });
  };

  const onSubmit = async (values) => {
    const payload = {
      ...values,
      subcategories,
    };
    if (editing) {
      const ok = await confirmAction({
        title: `Update ${editing.name}?`,
        text: 'Any commission rate change applies only to future orders. Historical orders remain locked at their snapshot rates.',
        confirmText: 'Save Changes'
      });
      if (!ok) return;
      await categoryApi.update(editing.id, payload);
      toast.success('Category updated');
    } else {
      await categoryApi.create(payload);
      toast.success('Category created');
    }
    qc.invalidateQueries({
      queryKey: queryKeys.categories.all
    });
    setModalOpen(false);
    setEditing(null);
  };
  const handleDelete = async cat => {
    const ok = await confirmAction({
      title: `Delete ${cat.name}?`,
      text: 'Categories with existing products cannot be deleted.',
      confirmText: 'Delete',
      danger: true
    });
    if (ok) {
      try {
        await categoryApi.remove(cat.id);
        qc.invalidateQueries({
          queryKey: queryKeys.categories.all
        });
        toast.success('Category removed');
      } catch (err) {
        toast.error(err.message);
      }
    }
  };
  const columns = [{
    key: 'name',
    label: 'Category',
    sortable: true,
    render: (r) => (
      <div>
        <p className="font-medium text-slate-900">{r.name}</p>
        {r.otherName ? <p className="text-[11px] text-slate-500">{r.otherName}</p> : null}
      </div>
    ),
  }, {
    key: 'otherName',
    label: 'Other Name',
    sortable: true,
  }, {
    key: 'subcategories',
    label: 'Subcategories',
    render: (r) => (
      <span className="text-xs text-slate-600">
        {(r.subcategories || []).length} sub
        {(r.subcategories || []).length ? `: ${(r.subcategories || []).slice(0, 2).map((s) => s.name).join(', ')}${(r.subcategories || []).length > 2 ? '…' : ''}` : ''}
      </span>
    ),
  }, {
    key: 'description',
    label: 'Description'
  }, {
    key: 'productCount',
    label: 'Products',
    sortable: true
  }, {
    key: 'commissionRate',
    label: 'Commission Rate',
    sortable: true,
    render: r => <Badge variant="primary">{r.commissionRate}%</Badge>
  }, {
    key: 'isCommissionActive',
    label: 'Rule Active',
    render: r => <StatusBadge status={r.isCommissionActive ? 'ACTIVE' : 'INACTIVE'} />
  }, {
    key: 'actions',
    label: 'Actions',
    align: 'right',
    render: r => <TableActions onEdit={() => openEdit(r)} onDelete={() => handleDelete(r)} />
  }];
  return <div className="space-y-5">
      <PageHeader title="Category Management" subtitle="Manage categories, other names, subcategories, and commission rates." actions={<Button size="sm" leftIcon={Plus} onClick={openCreate}>
            Add Category
          </Button>} />

      <DataTable columns={columns} data={categories} loading={isLoading} searchKeys={['name', 'otherName', 'description']} />

      <Modal open={modalOpen} onClose={() => {
      setModalOpen(false);
      setEditing(null);
    }} title={editing ? `Edit Category: ${editing.name}` : 'Create Category'} size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput label="Category Name" name="name" register={register} error={errors.name} required />
            <FormInput label="Other Name (Optional)" name="otherName" register={register} error={errors.otherName} placeholder="e.g. Tech & Audio" />
          </div>
          <FormTextarea label="Description" name="description" register={register} error={errors.description} required />
          <FormInput label="Commission Rate (%)" name="commissionRate" type="number" register={register} error={errors.commissionRate} required />
          <div className="flex flex-wrap gap-4">
            <FormCheckbox label="Commission Rule Active" name="isCommissionActive" register={register} />
            <FormCheckbox label="Featured on Storefront" name="isFeatured" register={register} />
          </div>

          <div className="rounded-xl border border-slate-200 p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-slate-900">Subcategories</h4>
                <p className="text-[11px] text-slate-500">Each subcategory needs a name and other name.</p>
              </div>
              <Button type="button" size="sm" variant="outline" leftIcon={Plus} onClick={addSub}>
                Add Sub
              </Button>
            </div>
            {errors.subcategories?.message ? (
              <p className="text-xs text-rose-600">{errors.subcategories.message}</p>
            ) : null}
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {subcategories.map((sub, index) => (
                <div key={sub.id || index} className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Subcategory {index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeSub(index)}
                      className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      aria-label="Remove subcategory"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">Name</label>
                      <input
                        value={sub.name}
                        onChange={(e) => updateSub(index, 'name', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        placeholder="Subcategory name"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">Other Name (Optional)</label>
                      <input
                        value={sub.otherName}
                        onChange={(e) => updateSub(index, 'otherName', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        placeholder="Alternate label"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
                    <input
                      value={sub.description || ''}
                      onChange={(e) => updateSub(index, 'description', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      placeholder="Optional short description"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isSubmitting}>Save Category</Button>
          </div>
        </form>
      </Modal>
    </div>;
};
export const AdminCommissionsPage = () => {
  const qc = useQueryClient();
  const [editingCat, setEditingCat] = useState(null);
  const [rateDraft, setRateDraft] = useState('');
  const {
    data: categories = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: categoryApi.getAll
  });
  const {
    data: analytics
  } = useQuery({
    queryKey: queryKeys.analytics.dashboard('admin-commissions', {}),
    queryFn: () => analyticsApi.getPlatformAnalytics({})
  });
  const catSalesMap = Object.fromEntries((analytics?.categorySales || []).map(c => [c.id, c]));
  const handleUpdateRate = async e => {
    e.preventDefault();
    const nextRate = Number(rateDraft);
    if (nextRate < 0 || nextRate > 50) {
      toast.error('Commission rate must be between 0% and 50%.');
      return;
    }
    const ok = await confirmAction({
      title: `Change ${editingCat.name} Commission to ${nextRate}%?`,
      text: 'WARNING: Changing this rate applies ONLY to future orders. All historical orders preserve their original commission snapshot.',
      confirmText: 'Update Commission Rate',
      icon: 'warning'
    });
    if (!ok) return;
    await categoryApi.update(editingCat.id, {
      commissionRate: nextRate
    });
    qc.invalidateQueries({
      queryKey: queryKeys.categories.all
    });
    showSuccessAlert('Commission Updated', `${editingCat.name} rate set to ${nextRate}% for future orders.`);
    setEditingCat(null);
  };
  const handleToggleRule = async cat => {
    const ok = await confirmAction({
      title: `${cat.isCommissionActive ? 'Deactivate' : 'Activate'} commission rule for ${cat.name}?`,
      text: 'This affects only future orders placed after this change.',
      confirmText: 'Confirm'
    });
    if (!ok) return;
    await categoryApi.update(cat.id, {
      isCommissionActive: !cat.isCommissionActive
    });
    qc.invalidateQueries({
      queryKey: queryKeys.categories.all
    });
    toast.success('Commission rule toggled');
  };
  const columns = [{
    key: 'name',
    label: 'Category',
    sortable: true
  }, {
    key: 'commissionRate',
    label: 'Current Rate',
    sortable: true,
    render: r => <Badge variant="primary">{r.commissionRate}%</Badge>
  }, {
    key: 'isCommissionActive',
    label: 'Rule Active',
    render: r => <Switch checked={r.isCommissionActive} onChange={() => handleToggleRule(r)} />
  }, {
    key: 'histSales',
    label: 'Historical Sales',
    render: r => formatBDT(catSalesMap[r.id]?.sales || 0)
  }, {
    key: 'histComm',
    label: 'Collected Commission',
    render: r => <span className="font-semibold text-emerald-700">
          {formatBDT(catSalesMap[r.id]?.commission || 0)}
        </span>
  }, {
    key: 'actions',
    label: 'Action',
    align: 'right',
    render: r => <Button size="xs" variant="outline" leftIcon={Percent} onClick={() => {
      setEditingCat(r);
      setRateDraft(String(r.commissionRate));
    }}>
          Edit Rate
        </Button>
  }];
  return <div className="space-y-5">
      <PageHeader title="Commission Management" subtitle="Configure category-based commission rates applied to vendor-owned products." />

      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <p className="font-semibold">Immutable Historical Snapshot Policy</p>
          <p className="mt-0.5">
            Commission rates are stored as snapshots on each order item at checkout. Updating a category rate below affects <strong>future orders only</strong> and never recalculates historical settlements.
          </p>
        </div>
      </div>

      <DataTable columns={columns} data={categories} loading={isLoading} searchKeys={['name']} />

      <Modal open={Boolean(editingCat)} onClose={() => setEditingCat(null)} title={`Edit Commission: ${editingCat?.name}`} subtitle="Applies strictly to future orders">
        <form onSubmit={handleUpdateRate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              New Commission Rate (%)
            </label>
            <input type="number" min={0} max={50} step="0.5" required value={rateDraft} onChange={e => setRateDraft(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditingCat(null)}>Cancel</Button>
            <Button type="submit">Update Rate</Button>
          </div>
        </form>
      </Modal>
    </div>;
};
