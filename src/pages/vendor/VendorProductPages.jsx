import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Percent, Plus, Save, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { DataTable, TableActions } from '@/components/tables/DataTable';
import { StatusBadge, Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { Input, Select } from '@/components/common/Inputs';
import { Modal } from '@/components/common/Modal';
import { FormCheckbox, FormFileUpload, FormInput, FormSelect, FormTextarea } from '@/components/forms/FormFields';
import { useAuth } from '@/context/AuthContext';
import { productApi } from '@/features/products/product.api';
import { categoryApi } from '@/features/categories/category.api';
import { queryKeys } from '@/api/queryKeys';
import { productSchema } from '@/schemas/validationSchemas';
import { PRODUCT_OWNER_TYPE, VENDOR_STATUS } from '@/constants/orderStatus';
import { calculateDiscountPercentage, formatBDT } from '@/utils/formatters';
import { confirmAction, showSuccessAlert } from '@/utils/swal';
import { VendorApprovalNotice } from './VendorOverviewPage';
export const VendorProductsPage = () => {
  const {
    user
  } = useAuth();
  const vendorId = user?.vendorId || user?.vendorProfile?.id;
  const isApproved = user?.vendorProfile?.status === VENDOR_STATUS.APPROVED;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const {
    data: products = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.products.list({
      vendorId
    }),
    queryFn: () => productApi.getAll({
      vendorId
    }),
    enabled: Boolean(vendorId)
  });
  const deleteMutation = useMutation({
    mutationFn: id => productApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: queryKeys.products.all
      });
      showSuccessAlert('Deleted', 'Product removed from your store.');
    }
  });
  const handleDelete = async product => {
    const ok = await confirmAction({
      title: `Delete ${product.name}?`,
      text: 'This action removes the product from the marketplace catalog.',
      confirmText: 'Delete Product',
      danger: true
    });
    if (ok) deleteMutation.mutate(product.id);
  };
  const columns = [{
    key: 'name',
    label: 'Product',
    sortable: true,
    render: row => <div className="flex items-center gap-3">
          <img src={row.images?.[0]} alt={row.name} className="h-10 w-10 rounded-lg object-cover border border-slate-200" />
          <div>
            <p className="font-semibold text-slate-900">{row.name}</p>
            <p className="text-[11px] text-slate-500">SKU: {row.sku} • {row.categoryName}</p>
          </div>
        </div>
  }, {
    key: 'regularPrice',
    label: 'Price',
    sortable: true,
    render: row => <div>
          <p className="font-semibold text-slate-900">{formatBDT(row.effectivePrice)}</p>
          {row.discountPercentage > 0 ? <p className="text-[11px] text-rose-600">
              <span className="line-through text-slate-400 mr-1">{formatBDT(row.regularPrice)}</span>
              -{row.discountPercentage}%
            </p> : null}
        </div>
  }, {
    key: 'stock',
    label: 'Stock',
    sortable: true,
    render: row => <Badge variant={row.stock === 0 ? 'danger' : row.stock <= 10 ? 'warning' : 'success'}>
          {row.stock} in stock
        </Badge>
  }, {
    key: 'soldCount',
    label: 'Sold',
    sortable: true
  }, {
    key: 'status',
    label: 'Status',
    render: row => <StatusBadge status={row.status} />
  }, {
    key: 'actions',
    label: 'Actions',
    align: 'right',
    render: row => <TableActions onView={() => navigate(`/products/${row.id}`)} onEdit={() => navigate(`/vendor/products/edit/${row.id}`)} onDelete={() => handleDelete(row)} />
  }];
  return <div className="space-y-5">
      <PageHeader title="My Products" subtitle="Vendor products publish automatically as ACTIVE upon creation." actions={isApproved ? <Link to="/vendor/products/add">
              <Button size="sm" leftIcon={Plus}>Add Product</Button>
            </Link> : null} />

      <VendorApprovalNotice vendor={user?.vendorProfile} />

      <DataTable columns={columns} data={products} loading={isLoading} searchPlaceholder="Search by product name or SKU..." searchKeys={['name', 'sku', 'categoryName']} />
    </div>;
};
export const ProductFormPage = ({
  mode = 'vendor'
}) => {
  const {
    productId
  } = useParams();
  const isEdit = Boolean(productId);
  const {
    user
  } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const vendorId = user?.vendorId || user?.vendorProfile?.id;
  const isVendorApproved = mode !== 'vendor' || user?.vendorProfile?.status === VENDOR_STATUS.APPROVED;
  const productsPath = mode === 'admin' ? '/admin/products' : '/vendor/products';
  const {
    data: categories = []
  } = useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: categoryApi.getAll
  });
  const {
    data: existingProduct
  } = useQuery({
    queryKey: queryKeys.products.detail(productId),
    queryFn: () => productApi.getById(productId),
    enabled: isEdit
  });
  const [images, setImages] = useState([]);
  const displayImages = images.length > 0 ? images : existingProduct?.images || [];
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: {
      errors,
      isSubmitting
    }
  } = useForm({
    resolver: zodResolver(productSchema),
    values: existingProduct ? {
      name: existingProduct.name,
      sku: existingProduct.sku,
      categoryId: existingProduct.categoryId,
      subcategoryId: existingProduct.subcategoryId || '',
      brand: existingProduct.brand,
      regularPrice: existingProduct.regularPrice,
      discountPrice: existingProduct.discountPrice || '',
      stock: existingProduct.stock,
      description: existingProduct.description,
      variantsText: existingProduct.variants?.join(', ') || '',
      discountStart: existingProduct.discountSchedule?.startDate?.slice(0, 10) || '',
      discountEnd: existingProduct.discountSchedule?.endDate?.slice(0, 10) || '',
      isFeatured: existingProduct.isFeatured
    } : {
      categoryId: '',
      subcategoryId: '',
      stock: 10,
      isFeatured: false
    }
  });
  const selectedCatId = watch('categoryId');
  const selectedSubId = watch('subcategoryId');
  const selectedCat = categories.find(c => c.id === selectedCatId);
  const subcategoryOptions = (selectedCat?.subcategories || []).filter((s) => s.isActive !== false);

  useEffect(() => {
    if (!selectedCatId) {
      setValue('subcategoryId', '');
      return;
    }
    const stillValid = (selectedCat?.subcategories || []).some((s) => s.id === selectedSubId);
    if (selectedSubId && !stillValid) {
      setValue('subcategoryId', '');
    }
  }, [selectedCatId, selectedSubId, selectedCat, setValue]);
  const onSubmit = async values => {
    if (!isVendorApproved) {
      toast.error('Vendor account must be APPROVED before publishing products.');
      return;
    }
    const variants = values.variantsText ? values.variantsText.split(',').map(s => s.trim()).filter(Boolean) : ['Standard'];
    const payload = {
      ...values,
      variants,
      images: displayImages,
      ownerType: mode === 'admin' ? PRODUCT_OWNER_TYPE.PLATFORM : PRODUCT_OWNER_TYPE.VENDOR,
      vendorId: mode === 'admin' ? null : vendorId
    };
    try {
      if (isEdit) {
        await productApi.update(productId, payload);
        toast.success('Product updated!');
      } else {
        await productApi.create(payload);
        toast.success('Product published (status: ACTIVE)!');
      }
      qc.invalidateQueries({
        queryKey: queryKeys.products.all
      });
      navigate(productsPath);
    } catch (err) {
      toast.error(err.message);
    }
  };
  return <div className="w-full space-y-6">
      <PageHeader
        title={isEdit ? 'Edit Product' : mode === 'admin' ? 'Add Platform-Owned Product' : 'Add New Product'}
        subtitle={mode === 'admin' ? 'Platform products have ownerType = PLATFORM, vendorId = null, and 100% platform revenue.' : 'Automatically published with ACTIVE status upon submission.'}
        breadcrumbs={[{
          label: 'Products',
          to: productsPath
        }, {
          label: isEdit ? 'Edit Product' : 'Add Product'
        }]}
        actions={<Link to={productsPath}>
            <Button variant="outline" size="sm">Back to Products</Button>
          </Link>}
      />

      {mode === 'vendor' ? <VendorApprovalNotice vendor={user?.vendorProfile} /> : null}

      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput label="Product Name" name="name" register={register} error={errors.name} required />
              <FormInput label="SKU" name="sku" register={register} error={errors.sku} required placeholder="e.g. ELC-1055" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormSelect
                label="Category"
                name="categoryId"
                register={register}
                error={errors.categoryId}
                required
                placeholder="Select category"
                options={categories.map((c) => ({
                  value: c.id,
                  label: `${c.name} (${c.commissionRate}% commission)`,
                }))}
              />
              <FormSelect
                label="Subcategory"
                name="subcategoryId"
                register={register}
                error={errors.subcategoryId}
                required
                placeholder={selectedCatId ? 'Select subcategory' : 'Select category first'}
                options={subcategoryOptions.map((s) => ({
                  value: s.id,
                  label: s.name,
                }))}
              />
            </div>

            <FormInput label="Brand" name="brand" register={register} error={errors.brand} required />

            {selectedCat && mode === 'vendor' ? <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs text-indigo-800">
                Category commission rate for <strong>{selectedCat.name}</strong>:{' '}
                <strong>{selectedCat.commissionRate}%</strong>
                {selectedSubId ? ` · Sub: ${subcategoryOptions.find((s) => s.id === selectedSubId)?.name || ''}` : ''}
                {' '}(applied to discounted amount on future orders).
              </div> : null}

            <div className="grid gap-4 sm:grid-cols-3">
              <FormInput label="Regular Price (৳)" name="regularPrice" type="number" register={register} error={errors.regularPrice} required />
              <FormInput label="Discount Price (৳)" name="discountPrice" type="number" register={register} error={errors.discountPrice} hint="Optional, must be < regular price" />
              <FormInput label="Stock Quantity" name="stock" type="number" register={register} error={errors.stock} required />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput label="Discount Start (Optional)" name="discountStart" type="date" register={register} error={errors.discountStart} />
              <FormInput label="Discount End (Optional)" name="discountEnd" type="date" register={register} error={errors.discountEnd} />
            </div>

            <FormInput label="Variants (Comma-separated)" name="variantsText" register={register} error={errors.variantsText} placeholder="e.g. Black, Silver, 128GB" />

            <FormTextarea label="Product Description" name="description" register={register} error={errors.description} required rows={4} />

            <FormFileUpload label="Product Images (Multiple Upload Preview)" images={displayImages} onChange={setImages} multiple maxFiles={5} />

            <FormCheckbox label="Feature this product on homepage highlights" name="isFeatured" register={register} />

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => navigate(-1)}>
                Cancel
              </Button>
              <Button type="submit" loading={isSubmitting} disabled={!isVendorApproved}>
                {isEdit ? 'Save Product Changes' : 'Publish Product'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>;
};
export const VendorInventoryPage = () => {
  const {
    user
  } = useAuth();
  const vendorId = user?.vendorId || user?.vendorProfile?.id;
  const qc = useQueryClient();
  const [stockDrafts, setStockDrafts] = useState({});
  const {
    data: products = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.products.list({
      vendorId
    }),
    queryFn: () => productApi.getAll({
      vendorId
    }),
    enabled: Boolean(vendorId)
  });
  const saveStock = async product => {
    const nextStock = stockDrafts[product.id] !== undefined ? Number(stockDrafts[product.id]) : product.stock;
    if (nextStock < 0) {
      toast.error('Stock cannot be negative.');
      return;
    }
    await productApi.update(product.id, {
      stock: nextStock
    });
    qc.invalidateQueries({
      queryKey: queryKeys.products.all
    });
    toast.success(`Stock updated to ${nextStock} for ${product.name}`);
  };
  const columns = [{
    key: 'sku',
    label: 'SKU',
    sortable: true
  }, {
    key: 'name',
    label: 'Product',
    sortable: true
  }, {
    key: 'stock',
    label: 'Current Stock',
    sortable: true,
    render: row => <Badge variant={row.stock === 0 ? 'danger' : row.stock <= 10 ? 'warning' : 'success'}>
          {row.stock}
        </Badge>
  }, {
    key: 'adjust',
    label: 'Adjust Stock',
    render: row => <div className="flex items-center gap-2">
          <Input type="number" min={0} value={stockDrafts[row.id] ?? row.stock} onChange={e => setStockDrafts({
        ...stockDrafts,
        [row.id]: e.target.value
      })} className="w-24 h-8 text-xs" />
          <Button size="xs" leftIcon={Save} onClick={() => saveStock(row)}>
            Save
          </Button>
        </div>
  }];
  return <div className="space-y-5">
      <PageHeader title="Inventory Management" subtitle="Update stock counts. Restocking a 0-stock product automatically notifies subscribed customers." />
      <DataTable columns={columns} data={products} loading={isLoading} searchKeys={['name', 'sku']} />
    </div>;
};
export const VendorDiscountsPage = () => {
  const {
    user
  } = useAuth();
  const vendorId = user?.vendorId || user?.vendorProfile?.id;
  const qc = useQueryClient();
  const [editing, setEditing] = useState(null);
  const [discountInput, setDiscountInput] = useState('');
  const [endDate, setEndDate] = useState('');
  const {
    data: products = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.products.list({
      vendorId
    }),
    queryFn: () => productApi.getAll({
      vendorId
    }),
    enabled: Boolean(vendorId)
  });
  const handleSaveDiscount = async e => {
    e.preventDefault();
    const val = Number(discountInput);
    if (val <= 0 || val >= editing.regularPrice) {
      toast.error('Discount price must be greater than 0 and strictly less than regular price.');
      return;
    }
    await productApi.update(editing.id, {
      discountPrice: val,
      discountSchedule: {
        startDate: new Date().toISOString(),
        endDate: endDate || null
      }
    });
    qc.invalidateQueries({
      queryKey: queryKeys.products.all
    });
    toast.success('Discount updated!');
    setEditing(null);
  };
  const handleRemoveDiscount = async product => {
    await productApi.update(product.id, {
      discountPrice: null,
      discountSchedule: null
    });
    qc.invalidateQueries({
      queryKey: queryKeys.products.all
    });
    toast.success('Discount removed.');
  };
  const columns = [{
    key: 'name',
    label: 'Product',
    sortable: true
  }, {
    key: 'regularPrice',
    label: 'Regular Price',
    sortable: true,
    render: r => formatBDT(r.regularPrice)
  }, {
    key: 'discountPrice',
    label: 'Discount Price',
    render: r => r.discountPrice ? <span className="font-semibold text-emerald-700">
            {formatBDT(r.discountPrice)} (-{calculateDiscountPercentage(r.regularPrice, r.discountPrice)}%)
          </span> : <span className="text-xs text-slate-400">No discount</span>
  }, {
    key: 'soldCount',
    label: 'Units Sold',
    sortable: true
  }, {
    key: 'actions',
    label: 'Actions',
    align: 'right',
    render: r => <div className="inline-flex gap-2">
          <Button size="xs" variant="outline" leftIcon={Tag} onClick={() => {
        setEditing(r);
        setDiscountInput(r.discountPrice || Math.round(r.regularPrice * 0.9));
        setEndDate(r.discountSchedule?.endDate?.slice(0, 10) || '');
      }}>
            {r.discountPrice ? 'Edit Discount' : 'Set Discount'}
          </Button>
          {r.discountPrice ? <Button size="xs" variant="ghost" className="text-rose-600" onClick={() => handleRemoveDiscount(r)}>
              Remove
            </Button> : null}
        </div>
  }];
  return <div className="space-y-5">
      <PageHeader title="Discount Management" subtitle="Set, schedule, or remove promotional pricing on your products. Discount price must remain below regular price." />
      <DataTable columns={columns} data={products} loading={isLoading} searchKeys={['name', 'sku']} />

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={`Set Discount: ${editing?.name}`}>
        {editing ? <form onSubmit={handleSaveDiscount} className="space-y-4">
            <p className="text-xs text-slate-600">
              Regular Price: <strong>{formatBDT(editing.regularPrice)}</strong>
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Discount Price (৳) *
              </label>
              <Input type="number" required min={1} max={editing.regularPrice - 1} value={discountInput} onChange={e => setDiscountInput(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Schedule End Date (Optional)
              </label>
              <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit">Apply Discount</Button>
            </div>
          </form> : null}
      </Modal>
    </div>;
};
export const VendorCategoriesPage = () => {
  const {
    data: categories = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: categoryApi.getAll
  });
  return <div className="space-y-5">
      <PageHeader title="Marketplace Categories & Commission Rates" subtitle="Platform commission rates per category applied at order checkout." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading ? null : categories.map(c => <Card key={c.id}>
                <CardHeader>
                  <CardTitle subtitle={`${c.productCount} items`}>{c.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <p className="text-slate-600">{c.description}</p>
                  <div className="space-y-1 rounded-lg bg-slate-50 p-2">
                    <p className="font-medium text-slate-700">Subcategories</p>
                    {(c.subcategories || []).map((s) => (
                      <p key={s.id} className="text-slate-500">
                        {s.name}
                      </p>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Percent className="h-3.5 w-3.5" /> Commission
                    </span>
                    <Badge variant="primary">{c.commissionRate}%</Badge>
                  </div>
                </CardContent>
              </Card>)}
      </div>
    </div>;
};
