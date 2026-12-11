import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { BellRing, CheckCircle2, Heart, MapPin, PenLine, Plus, ShoppingCart, Star, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge, StatusBadge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/Feedback';
import { Modal } from '@/components/common/Modal';
import { Checkbox, Input, Select } from '@/components/common/Inputs';
import { FormFileUpload, FormInput, FormTextarea } from '@/components/forms/FormFields';
import { RatingStars } from '@/components/ecommerce/EcommerceComponents';
import { useWishlist } from '@/context/WishlistContext';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { productApi } from '@/features/products/product.api';
import { orderApi } from '@/features/orders/order.api';
import { reviewApi } from '@/features/reviews/review.api';
import { customerApi } from '@/features/customers/customer.api';
import { stockAlertApi } from '@/features/notifications/notification.api';
import { queryKeys } from '@/api/queryKeys';
import { reviewSchema } from '@/schemas/validationSchemas';
import { ORDER_STATUS } from '@/constants/orderStatus';
import { formatBDT, formatDate, getEffectivePrice } from '@/utils/formatters';
import { confirmAction } from '@/utils/swal';
export const CustomerWishlistPage = () => {
  const {
    wishlistIds,
    removeFromWishlist
  } = useWishlist();
  const {
    addToCart
  } = useCart();
  const {
    data: allProducts = []
  } = useQuery({
    queryKey: queryKeys.products.all,
    queryFn: () => productApi.getAll()
  });
  const wishlistProducts = allProducts.filter(p => wishlistIds.includes(p.id));
  const moveToCart = product => {
    if (product.stock <= 0) {
      toast.error('Product is currently out of stock.');
      return;
    }
    if (addToCart(product, 1)) {
      removeFromWishlist(product.id);
    }
  };
  return <div className="space-y-5">
      <PageHeader title="My Wishlist" subtitle={`${wishlistProducts.length} saved item(s)`} />

      {wishlistProducts.length === 0 ? <EmptyState icon={Heart} title="Your wishlist is empty" description="Save items you like while browsing to compare or move to your cart later." /> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {wishlistProducts.map(p => <Card key={p.id} className="overflow-hidden">
              <Link to={`/products/${p.id}`}>
                <img src={p.images?.[0]} alt={p.name} className="h-44 w-full object-cover bg-slate-50" />
              </Link>
              <CardContent className="p-4 space-y-2.5">
                <Link to={`/products/${p.id}`} className="text-sm font-semibold text-slate-900 hover:text-indigo-600 line-clamp-1">
                  {p.name}
                </Link>
                <div className="flex items-center justify-between">
                  <span className="text-base font-bold text-slate-900">
                    {formatBDT(getEffectivePrice(p))}
                  </span>
                  <Badge variant={p.stock > 0 ? 'success' : 'danger'}>
                    {p.stock > 0 ? 'In Stock' : 'Out of Stock'}
                  </Badge>
                </div>
                <div className="flex gap-2 pt-1">
                  <Button size="sm" leftIcon={ShoppingCart} className="flex-1" disabled={p.stock <= 0} onClick={() => moveToCart(p)}>
                    Move to Cart
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => removeFromWishlist(p.id)} aria-label="Remove">
                    <Trash2 className="h-4 w-4 text-rose-500" />
                  </Button>
                </div>
              </CardContent>
            </Card>)}
        </div>}
    </div>;
};
export const CustomerReviewsPage = () => {
  const {
    user
  } = useAuth();
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [reviewImages, setReviewImages] = useState([]);
  const qc = useQueryClient();
  const {
    data: orders = []
  } = useQuery({
    queryKey: queryKeys.orders.list({
      customerId: user?.id
    }),
    queryFn: () => orderApi.getAllOrders({
      customerId: user.id
    }),
    enabled: Boolean(user?.id)
  });
  const {
    data: myReviews = []
  } = useQuery({
    queryKey: queryKeys.reviews.byCustomer(user?.id),
    queryFn: () => reviewApi.getAll({
      customerId: user.id
    }),
    enabled: Boolean(user?.id)
  });
  const purchasedProductsMap = {};
  orders.filter(o => o.status === ORDER_STATUS.DELIVERED).forEach(o => {
    o.suborders?.forEach(s => {
      s.items.forEach(i => {
        purchasedProductsMap[i.productId] = {
          productId: i.productId,
          productName: i.productName,
          image: i.image
        };
      });
    });
  });
  const purchasedProducts = Object.values(purchasedProductsMap);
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
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      rating: 5,
      title: '',
      comment: ''
    }
  });
  const selectedRating = Number(watch('rating')) || 5;
  const createMutation = useMutation({
    mutationFn: payload => reviewApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: queryKeys.reviews.all
      });
      qc.invalidateQueries({
        queryKey: queryKeys.reviews.byCustomer(user.id)
      });
      qc.invalidateQueries({
        queryKey: queryKeys.products.all
      });
      toast.success('Thank you! Your review has been published.');
      setSelectedProduct(null);
      setReviewImages([]);
      reset();
    },
    onError: err => toast.error(err.message)
  });
  const onSubmit = values => {
    createMutation.mutate({
      ...values,
      productId: selectedProduct.productId,
      customerId: user.id,
      customerName: user.name,
      images: reviewImages
    });
  };
  return <div className="space-y-6">
      <PageHeader title="My Reviews" subtitle="Review delivered products and view your submitted ratings." />

      <Card>
        <CardHeader>
          <CardTitle subtitle="Products from your delivered orders eligible for review">
            Purchased Products
          </CardTitle>
          <Badge variant="neutral">{purchasedProducts.length} item(s)</Badge>
        </CardHeader>
        <CardContent>
          {purchasedProducts.length === 0 ? (
            <EmptyState title="No delivered products yet" description="Once an order is delivered, you can rate and review items here." />
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2">
              {purchasedProducts.map(p => {
                const alreadyReviewed = myReviews.some(r => r.productId === p.productId);
                return (
                  <div
                    key={p.productId}
                    className="flex items-center justify-between gap-3.5 rounded-xl border border-slate-200 bg-white p-3.5 transition-all hover:border-slate-300 hover:shadow-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={p.image}
                        alt={p.productName}
                        className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-cover"
                      />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 line-clamp-2">
                          {p.productName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {alreadyReviewed ? 'Review published' : 'Delivered • Eligible for review'}
                        </p>
                      </div>
                    </div>
                    {alreadyReviewed ? (
                      <Badge variant="success" className="shrink-0">
                        <CheckCircle2 className="h-3 w-3" />
                        Reviewed
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        leftIcon={PenLine}
                        onClick={() => setSelectedProduct(p)}
                      >
                        Write Review
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle subtitle="Your published marketplace feedback">
            Submitted Reviews
          </CardTitle>
          <Badge variant="primary">{myReviews.length} review(s)</Badge>
        </CardHeader>
        <CardContent className="space-y-3.5">
          {myReviews.length === 0 ? (
            <p className="text-xs text-slate-500">You have not written any reviews yet.</p>
          ) : (
            myReviews.map(rev => (
              <div
                key={rev.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/40 p-4 sm:flex-row sm:items-start"
              >
                {rev.productImage ? (
                  <img
                    src={rev.productImage}
                    alt={rev.productName}
                    className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 bg-white object-cover"
                  />
                ) : null}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">{rev.productName}</p>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-500 border border-slate-200">
                      {formatDate(rev.createdAt)}
                    </span>
                  </div>
                  <RatingStars rating={rev.rating} />
                  <p className="text-xs font-semibold text-slate-800">{rev.title}</p>
                  <p className="text-xs leading-relaxed text-slate-600">{rev.comment}</p>
                  {rev.images?.length ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {rev.images.map((src, i) => (
                        <img
                          key={i}
                          src={src}
                          alt="Review upload"
                          className="h-12 w-12 rounded-lg object-cover border border-slate-200"
                        />
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Modal open={Boolean(selectedProduct)} onClose={() => setSelectedProduct(null)} title={`Review: ${selectedProduct?.productName}`}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">
              Your Rating <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setValue('rating', star, { shouldValidate: true })}
                  aria-label={`Rate ${star} stars`}
                  className="rounded-lg p-1 transition-transform hover:scale-110 cursor-pointer"
                >
                  <Star
                    className={`h-6 w-6 ${
                      star <= selectedRating
                        ? 'fill-amber-400 text-amber-400'
                        : 'fill-slate-100 text-slate-300'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 text-xs font-medium text-slate-600">
                {selectedRating} / 5
              </span>
            </div>
          </div>
          <FormInput label="Review Title" name="title" register={register} error={errors.title} required />
          <FormTextarea label="Your Comment" name="comment" register={register} error={errors.comment} required />
          <FormFileUpload label="Review Images (Optional UI Preview)" images={reviewImages} onChange={setReviewImages} maxFiles={3} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSelectedProduct(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting || createMutation.isPending} leftIcon={Star}>
              Submit Review
            </Button>
          </div>
        </form>
      </Modal>
    </div>;
};
export const CustomerAddressesPage = () => {
  const {
    user,
    refreshUser
  } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    label: 'Home',
    recipientName: user?.name || '',
    phone: user?.phone || '',
    city: 'Dhaka',
    area: '',
    addressLine: '',
    isDefault: false
  });
  const addresses = user?.addresses || [];
  const handleSave = async e => {
    e.preventDefault();
    await customerApi.saveAddress(user.id, form);
    await refreshUser();
    toast.success('Delivery address saved');
    setModalOpen(false);
    setForm({
      label: 'Office',
      recipientName: user?.name || '',
      phone: user?.phone || '',
      city: 'Dhaka',
      area: '',
      addressLine: '',
      isDefault: false
    });
  };
  const handleDelete = async addrId => {
    const ok = await confirmAction({
      title: 'Delete Address?',
      text: 'Remove this saved delivery address?',
      confirmText: 'Delete',
      danger: true
    });
    if (ok) {
      await customerApi.deleteAddress(user.id, addrId);
      await refreshUser();
      toast.success('Address deleted');
    }
  };
  return <div className="space-y-5">
      <PageHeader title="My Addresses" subtitle="Manage your Bangladesh delivery locations." actions={<Button size="sm" leftIcon={Plus} onClick={() => setModalOpen(true)}>
            Add Address
          </Button>} />

      {addresses.length === 0 ? <EmptyState icon={MapPin} title="No saved addresses" /> : <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map(addr => <Card key={addr.id}>
              <CardContent className="p-5 flex items-start justify-between gap-3">
                <div className="space-y-1 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{addr.label}</span>
                    {addr.isDefault ? <Badge variant="primary">Default</Badge> : null}
                  </div>
                  <p className="font-medium text-slate-800">{addr.recipientName} • {addr.phone}</p>
                  <p>{addr.addressLine}</p>
                  <p>{addr.area}, {addr.city}</p>
                </div>
                <Button variant="ghost" size="xs" onClick={() => handleDelete(addr.id)}>
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              </CardContent>
            </Card>)}
        </div>}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Delivery Address">
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input required placeholder="Label (Home / Office)" value={form.label} onChange={e => setForm({
            ...form,
            label: e.target.value
          })} />
            <Input required placeholder="Recipient Name" value={form.recipientName} onChange={e => setForm({
            ...form,
            recipientName: e.target.value
          })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input required placeholder="Phone (017XXXXXXXX)" value={form.phone} onChange={e => setForm({
            ...form,
            phone: e.target.value
          })} />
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
          <Input required placeholder="Area / Thana (e.g. Banani, GEC Circle)" value={form.area} onChange={e => setForm({
          ...form,
          area: e.target.value
        })} />
          <Input required placeholder="House, Road, Block" value={form.addressLine} onChange={e => setForm({
          ...form,
          addressLine: e.target.value
        })} />
          <Checkbox label="Set as default shipping address" checked={form.isDefault} onChange={e => setForm({
          ...form,
          isDefault: e.target.checked
        })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Address</Button>
          </div>
        </form>
      </Modal>
    </div>;
};
export const CustomerStockAlertsPage = () => {
  const {
    user
  } = useAuth();
  const qc = useQueryClient();
  const {
    data: alerts = []
  } = useQuery({
    queryKey: queryKeys.stockAlerts.byCustomer(user?.id),
    queryFn: () => stockAlertApi.getForCustomer(user.id),
    enabled: Boolean(user?.id)
  });
  const handleRemove = async id => {
    await stockAlertApi.remove(id);
    qc.invalidateQueries({
      queryKey: queryKeys.stockAlerts.byCustomer(user.id)
    });
    toast.success('Stock alert removed');
  };
  return <div className="space-y-5">
      <PageHeader title="Stock Alerts" subtitle="Products you subscribed to via 'Notify Me' when out of stock." />

      {alerts.length === 0 ? <EmptyState icon={BellRing} title="No active stock alerts" description="Click 'Notify Me' on any out-of-stock product to receive an instant restock notification." /> : <div className="grid gap-4 sm:grid-cols-2">
          {alerts.map(a => <Card key={a.id}>
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <Link to={`/products/${a.productId}`} className="text-sm font-semibold text-slate-900 hover:text-indigo-600">
                    {a.product?.name || a.productName}
                  </Link>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={a.notified || (a.product?.stock ?? 0) > 0 ? 'APPROVED' : 'PENDING'} label={a.notified || (a.product?.stock ?? 0) > 0 ? 'Restocked!' : 'Waiting for Restock'} />
                    <span className="text-xs text-slate-500">
                      Subscribed {formatDate(a.createdAt)}
                    </span>
                  </div>
                </div>
                <Button size="xs" variant="ghost" onClick={() => handleRemove(a.id)}>
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              </CardContent>
            </Card>)}
        </div>}
    </div>;
};
