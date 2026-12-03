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

export function AdminProductsPage({ addPath = '/admin/products/add' }) {
  const [ownerFilter, setOwnerFilter] = useState('');
  const qc = useQueryClient();

  const { data: products = [], isLoading } = useQuery({
    queryKey: queryKeys.products.list({ ownerType: ownerFilter }),
    queryFn: () => productApi.getAll({ ownerType: ownerFilter }),
  });

  const toggleStatus = async (product) => {
    const next =
      product.status === PRODUCT_STATUS.ACTIVE
        ? PRODUCT_STATUS.SUSPENDED
        : PRODUCT_STATUS.ACTIVE;
    const ok = await confirmAction({
      title: `${next === PRODUCT_STATUS.SUSPENDED ? 'Suspend' : 'Activate'} ${product.name}?`,
      text:
        next === PRODUCT_STATUS.SUSPENDED
          ? 'Suspended products are hidden from public storefront listings.'
          : 'This product will become visible on the public marketplace.',
      confirmText: next === PRODUCT_STATUS.SUSPENDED ? 'Suspend' : 'Activate',
      danger: next === PRODUCT_STATUS.SUSPENDED,
    });
    if (ok) {
      await productApi.update(product.id, { status: next });
      qc.invalidateQueries({ queryKey: queryKeys.products.all });
      toast.success(`Product marked ${next}`);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Product',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.name}</p>
          <p className="text-[11px] text-slate-500">SKU: {r.sku} • {r.brand}</p>
        </div>
      ),
    },
    {
      key: 'ownerType',
      label: 'Owner',
      render: (r) => (
        <div>
          <StatusBadge status={r.ownerType} />
          <p className="mt-0.5 text-[11px] text-slate-500">{r.vendorName}</p>
        </div>
      ),
    },
    { key: 'categoryName', label: 'Category' },
    {
      key: 'effectivePrice',
      label: 'Price',
      sortable: true,
      render: (r) => formatBDT(r.effectivePrice),
    },
    { key: 'stock', label: 'Stock', sortable: true },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'actions',
      label: 'Action',
      align: 'right',
      render: (r) => (
        <Button
          size="xs"
          variant={r.status === PRODUCT_STATUS.ACTIVE ? 'danger' : 'success'}
          leftIcon={r.status === PRODUCT_STATUS.ACTIVE ? PauseCircle : CheckCircle}
          onClick={() => toggleStatus(r)}
        >
          {r.status === PRODUCT_STATUS.ACTIVE ? 'Suspend' : 'Activate'}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="All Marketplace Products"
        subtitle="Manage platform-owned products (ownerType = PLATFORM) and moderate vendor listings."
        actions={
          <Link to={addPath}>
            <Button size="sm" leftIcon={Plus}>Add Platform Product</Button>
          </Link>
        }
      />

      <DataTable
        columns={columns}
        data={products}
        loading={isLoading}
        searchPlaceholder="Search product, SKU, brand, vendor..."
        searchKeys={['name', 'sku', 'brand', 'vendorName', 'categoryName']}
        filters={
          <Select
            value={ownerFilter}
            onChange={(e) => setOwnerFilter(e.target.value)}
            className="w-44 text-xs"
          >
            <option value="">All Owners</option>
            <option value={PRODUCT_OWNER_TYPE.PLATFORM}>Platform Owned</option>
            <option value={PRODUCT_OWNER_TYPE.VENDOR}>Vendor Owned</option>
          </Select>
        }
      />
    </div>
  );
}

export function AdminCategoriesPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const qc = useQueryClient();

  const { data: categories = [], isLoading } = useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: categoryApi.getAll,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(categorySchema),
    values: editing
      ? {
          name: editing.name,
          description: editing.description,
          commissionRate: editing.commissionRate,
          isCommissionActive: editing.isCommissionActive,
          isFeatured: editing.isFeatured,
        }
      : { name: '', description: '', commissionRate: 5, isCommissionActive: true, isFeatured: true },
  });

  const onSubmit = async (values) => {
    if (editing) {
      const ok = await confirmAction({
        title: `Update ${editing.name}?`,
        text: 'Any commission rate change applies only to future orders. Historical orders remain locked at their snapshot rates.',
        confirmText: 'Save Changes',
      });
      if (!ok) return;
      await categoryApi.update(editing.id, values);
      toast.success('Category updated');
    } else {
      await categoryApi.create(values);
      toast.success('Category created');
    }
    qc.invalidateQueries({ queryKey: queryKeys.categories.all });
    setModalOpen(false);
    setEditing(null);
    reset();
  };

  const handleDelete = async (cat) => {
    const ok = await confirmAction({
      title: `Delete ${cat.name}?`,
      text: 'Categories with existing products cannot be deleted.',
      confirmText: 'Delete',
      danger: true,
    });
    if (ok) {
      try {
        await categoryApi.remove(cat.id);
        qc.invalidateQueries({ queryKey: queryKeys.categories.all });
        toast.success('Category removed');
      } catch (err) {
        toast.error(err.message);
      }
    }
  };

  const columns = [
    { key: 'name', label: 'Category', sortable: true },
    { key: 'description', label: 'Description' },
    { key: 'productCount', label: 'Products', sortable: true },
    {
      key: 'commissionRate',
      label: 'Commission Rate',
      sortable: true,
      render: (r) => <Badge variant="primary">{r.commissionRate}%</Badge>,
    },
    {
      key: 'isCommissionActive',
      label: 'Rule Active',
      render: (r) => <StatusBadge status={r.isCommissionActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => (
        <TableActions
          onEdit={() => {
            setEditing(r);
            setModalOpen(true);
          }}
          onDelete={() => handleDelete(r)}
        />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Category Management"
        subtitle="Create and organize marketplace categories and their default commission percentages."
        actions={
          <Button
            size="sm"
            leftIcon={Plus}
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            Add Category
          </Button>
        }
      />

      <DataTable columns={columns} data={categories} loading={isLoading} searchKeys={['name', 'description']} />

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        title={editing ? `Edit Category: ${editing.name}` : 'Create Category'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormInput label="Category Name" name="name" register={register} error={errors.name} required />
          <FormTextarea label="Description" name="description" register={register} error={errors.description} required />
          <FormInput label="Commission Rate (%)" name="commissionRate" type="number" register={register} error={errors.commissionRate} required />
          <div className="flex flex-wrap gap-4">
            <FormCheckbox label="Commission Rule Active" name="isCommissionActive" register={register} />
            <FormCheckbox label="Featured on Storefront" name="isFeatured" register={register} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isSubmitting}>Save Category</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function AdminCommissionsPage() {
  const qc = useQueryClient();
  const [editingCat, setEditingCat] = useState(null);
  const [rateDraft, setRateDraft] = useState('');

  const { data: categories = [], isLoading } = useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: categoryApi.getAll,
  });

  const { data: analytics } = useQuery({
    queryKey: queryKeys.analytics.dashboard('admin-commissions', {}),
    queryFn: () => analyticsApi.getPlatformAnalytics({}),
  });

  const catSalesMap = Object.fromEntries(
    (analytics?.categorySales || []).map((c) => [c.id, c])
  );

  const handleUpdateRate = async (e) => {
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
      icon: 'warning',
    });
    if (!ok) return;

    await categoryApi.update(editingCat.id, { commissionRate: nextRate });
    qc.invalidateQueries({ queryKey: queryKeys.categories.all });
    showSuccessAlert('Commission Updated', `${editingCat.name} rate set to ${nextRate}% for future orders.`);
    setEditingCat(null);
  };

  const handleToggleRule = async (cat) => {
    const ok = await confirmAction({
      title: `${cat.isCommissionActive ? 'Deactivate' : 'Activate'} commission rule for ${cat.name}?`,
      text: 'This affects only future orders placed after this change.',
      confirmText: 'Confirm',
    });
    if (!ok) return;
    await categoryApi.update(cat.id, { isCommissionActive: !cat.isCommissionActive });
    qc.invalidateQueries({ queryKey: queryKeys.categories.all });
    toast.success('Commission rule toggled');
  };

  const columns = [
    { key: 'name', label: 'Category', sortable: true },
    {
      key: 'commissionRate',
      label: 'Current Rate',
      sortable: true,
      render: (r) => <Badge variant="primary">{r.commissionRate}%</Badge>,
    },
    {
      key: 'isCommissionActive',
      label: 'Rule Active',
      render: (r) => (
        <Switch checked={r.isCommissionActive} onChange={() => handleToggleRule(r)} />
      ),
    },
    {
      key: 'histSales',
      label: 'Historical Sales',
      render: (r) => formatBDT(catSalesMap[r.id]?.sales || 0),
    },
    {
      key: 'histComm',
      label: 'Collected Commission',
      render: (r) => (
        <span className="font-semibold text-emerald-700">
          {formatBDT(catSalesMap[r.id]?.commission || 0)}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Action',
      align: 'right',
      render: (r) => (
        <Button
          size="xs"
          variant="outline"
          leftIcon={Percent}
          onClick={() => {
            setEditingCat(r);
            setRateDraft(String(r.commissionRate));
          }}
        >
          Edit Rate
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Commission Management"
        subtitle="Configure category-based commission rates applied to vendor-owned products."
      />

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

      <Modal
        open={Boolean(editingCat)}
        onClose={() => setEditingCat(null)}
        title={`Edit Commission: ${editingCat?.name}`}
        subtitle="Applies strictly to future orders"
      >
        <form onSubmit={handleUpdateRate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              New Commission Rate (%)
            </label>
            <input
              type="number"
              min={0}
              max={50}
              step="0.5"
              required
              value={rateDraft}
              onChange={(e) => setRateDraft(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditingCat(null)}>Cancel</Button>
            <Button type="submit">Update Rate</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
