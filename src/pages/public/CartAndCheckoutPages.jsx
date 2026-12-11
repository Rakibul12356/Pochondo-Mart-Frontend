import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, CreditCard, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import { MainContainer } from '@/components/common/MainContainer';
import { PageHeader } from '@/components/common/PaginationAndHeader';
import { Button } from '@/components/common/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { Badge, StatusBadge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/Feedback';
import { FormInput, FormSelect, FormTextarea } from '@/components/forms/FormFields';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { orderApi } from '@/features/orders/order.api';
import { checkoutSchema } from '@/schemas/validationSchemas';
import { formatBDT, formatDateTime } from '@/utils/formatters';
import { queryKeys } from '@/api/queryKeys';
import { ROLES } from '@/constants/roles';

/** Deep-link helper: opens the right-side cart drawer, then leaves /cart. */
export const CartPage = () => {
  const {
    openCart
  } = useCart();
  const navigate = useNavigate();
  useEffect(() => {
    openCart();
    navigate('/', {
      replace: true
    });
  }, [openCart, navigate]);
  return null;
};
export const CheckoutPage = () => {
  const {
    items,
    vendorGroups,
    subtotal,
    clearCart,
    openCart
  } = useCart();
  const {
    user,
    isAuthenticated
  } = useAuth();
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const navigate = useNavigate();
  const qc = useQueryClient();
  const defaultAddr = user?.addresses?.find(a => a.isDefault) || user?.addresses?.[0];
  const {
    register,
    handleSubmit,
    watch,
    formState: {
      errors,
      isSubmitting
    }
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: defaultAddr?.recipientName || user?.name || '',
      phone: defaultAddr?.phone || user?.phone || '',
      city: defaultAddr?.city || user?.city || 'Dhaka',
      area: defaultAddr?.area || 'Uttara / Dhanmondi',
      addressLine: defaultAddr?.addressLine || user?.address || '',
      paymentMethod: 'ONLINE',
      paymentGateway: 'SSLCommerz',
      simulatePaymentFail: false,
      notes: ''
    }
  });
  const paymentMethod = watch('paymentMethod');
  const paymentGateway = watch('paymentGateway');
  const simulatePaymentFail = watch('simulatePaymentFail');
  if (!items.length) {
    return <MainContainer className="py-12">
        <EmptyState title="No items in checkout" description="Add products to your cart before proceeding to checkout." actionLabel="Browse Products" onAction={() => navigate('/products')} />
      </MainContainer>;
  }
  const shippingFee = subtotal >= 5000 ? 0 : 80;
  let estimatedDiscount = 0;
  if (appliedCoupon.toUpperCase() === 'BANGLA10' && subtotal >= 1500) {
    estimatedDiscount = Math.min(Math.round(subtotal * 0.1), 1000);
  } else if (appliedCoupon.toUpperCase() === 'DHAKA200' && subtotal >= 2000) {
    estimatedDiscount = 200;
  }
  const grandTotal = Math.max(0, subtotal - estimatedDiscount + shippingFee);
  const onSubmit = async values => {
    if (!isAuthenticated) {
      toast.error('Please sign in with a customer account to place an order.');
      navigate('/login');
      return;
    }
    if (user.role !== ROLES.CUSTOMER) {
      toast.error('Switch to a Customer account (customer@marketplace.com) to place marketplace orders.');
      return;
    }
    try {
      const order = await orderApi.placeOrder({
        customer: user,
        shippingAddress: values,
        paymentMethod: values.paymentMethod,
        paymentGateway:
          values.paymentMethod === 'COD' ? 'COD' : values.paymentGateway || 'SSLCommerz',
        simulatePaymentFail: Boolean(values.simulatePaymentFail),
        items,
        couponCode: appliedCoupon
      });
      clearCart();
      qc.invalidateQueries({
        queryKey: queryKeys.orders.all
      });
      qc.invalidateQueries({
        queryKey: queryKeys.products.all
      });
      if (order.paymentStatus === 'FAILED') {
        toast.error(order.paymentError || 'Payment failed — retry from order details.');
      } else {
        toast.success(`Order ${order.id} placed successfully!`);
      }
      navigate(`/order-confirmation/${order.id}`, {
        replace: true
      });
    } catch (err) {
      toast.error(err.message || 'Failed to place order');
    }
  };
  return <MainContainer className="py-8">
      <PageHeader title="Checkout" subtitle={`Your cart will automatically create 1 Parent Order and ${vendorGroups.length} Seller Suborder(s)`} breadcrumbs={[{
      label: 'Cart',
      onClick: openCart
    }, {
      label: 'Checkout'
    }]} />

      {!isAuthenticated ? <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <span>
            Please sign in as a Customer (demo: <strong>customer@marketplace.com</strong> /{' '}
            <code>Password123!</code>) to complete checkout.
          </span>
          <Link to="/login">
            <Button size="sm">Sign In Now</Button>
          </Link>
        </div> : null}

      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Delivery Address (Bangladesh)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput label="Recipient Name" name="fullName" register={register} error={errors.fullName} required />
                <FormInput label="Mobile Number" name="phone" register={register} error={errors.phone} required placeholder="017XXXXXXXX" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormSelect label="City" name="city" register={register} error={errors.city} required options={[{
                value: 'Dhaka',
                label: 'Dhaka'
              }, {
                value: 'Chattogram',
                label: 'Chattogram'
              }, {
                value: 'Tangail',
                label: 'Tangail'
              }, {
                value: 'Rajshahi',
                label: 'Rajshahi'
              }, {
                value: 'Sylhet',
                label: 'Sylhet'
              }]} />
                <FormInput label="Area / Thana" name="area" register={register} error={errors.area} required />
              </div>
              <FormInput label="Full Street Address" name="addressLine" register={register} error={errors.addressLine} required />
              <FormTextarea label="Delivery Notes (Optional)" name="notes" register={register} error={errors.notes} rows={2} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle subtitle="Mock flow only — Stripe / SSLCommerz real keys later">
                Payment Method
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${paymentMethod === 'ONLINE' ? 'border-indigo-600 bg-indigo-50/50' : 'border-slate-200 bg-white'}`}>
                  <input type="radio" value="ONLINE" {...register('paymentMethod')} className="mt-1" />
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <CreditCard className="h-4 w-4 text-indigo-600" />
                      <span>Online (Gateway ledger)</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Books as ONLINE_GATEWAY. Can fail + retry from order page.
                    </p>
                  </div>
                </label>

                <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${paymentMethod === 'COD' ? 'border-indigo-600 bg-indigo-50/50' : 'border-slate-200 bg-white'}`}>
                  <input type="radio" value="COD" {...register('paymentMethod')} className="mt-1" />
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <Truck className="h-4 w-4 text-emerald-600" />
                      <span>Cash on Delivery</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Separate COD_CASH ledger — marked paid only on delivery.
                    </p>
                  </div>
                </label>
              </div>

              {paymentMethod === 'ONLINE' ? (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Mock gateway
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {['bKash', 'Nagad', 'SSLCommerz', 'Stripe'].map((gw) => (
                      <label
                        key={gw}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                          paymentGateway === gw
                            ? 'border-indigo-600 bg-white font-semibold text-indigo-700'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      >
                        <input type="radio" value={gw} {...register('paymentGateway')} />
                        {gw}
                        {gw === 'Stripe' || gw === 'SSLCommerz' ? (
                          <span className="text-[10px] font-normal text-slate-400">(later real)</span>
                        ) : null}
                      </label>
                    ))}
                  </div>
                  {errors.paymentGateway ? (
                    <p className="text-xs text-rose-600">{errors.paymentGateway.message}</p>
                  ) : null}
                  <label className="flex items-center gap-2 text-xs text-slate-700">
                    <input type="checkbox" {...register('simulatePaymentFail')} />
                    Force payment failure (to test retry flow)
                    {simulatePaymentFail ? (
                      <span className="text-rose-600">— will create FAILED payment</span>
                    ) : null}
                  </label>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle>Split Shipment & Total</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {vendorGroups.map(g => <div key={g.sellerKey} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                    <p className="text-xs font-semibold text-slate-800">{g.sellerName}</p>
                    <ul className="mt-1.5 space-y-1">
                      {g.items.map(i => <li key={`${i.productId}-${i.variant}`} className="flex justify-between text-xs text-slate-600">
                          <span className="truncate pr-2">
                            {i.name} × {i.quantity}
                          </span>
                          <span className="font-medium text-slate-900 shrink-0">
                            {formatBDT(i.unitPrice * i.quantity)}
                          </span>
                        </li>)}
                    </ul>
                  </div>)}
              </div>

              <div className="flex gap-2">
                <input type="text" value={couponCode} onChange={e => setCouponCode(e.target.value)} placeholder="Promo code (BANGLA10)" className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                <Button type="button" variant="outline" size="sm" onClick={() => {
                const code = couponCode.trim().toUpperCase();
                if (code === 'BANGLA10' || code === 'DHAKA200') {
                  setAppliedCoupon(code);
                  toast.success(`Coupon ${code} applied!`);
                } else {
                  toast.error('Try BANGLA10 (10% off ৳1,500+) or DHAKA200');
                }
              }}>
                  Apply
                </Button>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatBDT(subtotal)}</span>
                </div>
                {estimatedDiscount > 0 ? <div className="flex justify-between text-emerald-600">
                    <span>Coupon ({appliedCoupon})</span>
                    <span>-{formatBDT(estimatedDiscount)}</span>
                  </div> : null}
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Fee</span>
                  <span>{shippingFee === 0 ? 'Free' : formatBDT(shippingFee)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-slate-900">
                  <span>Payable Total</span>
                  <span>{formatBDT(grandTotal)}</span>
                </div>
              </div>

              <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
                Place Demo Order ({formatBDT(grandTotal)})
              </Button>
            </CardContent>
          </Card>
        </div>
      </form>
    </MainContainer>;
};
export const OrderConfirmationPage = () => {
  const {
    orderId
  } = useParams();
  const {
    data: order,
    isLoading
  } = useQuery({
    queryKey: queryKeys.orders.detail(orderId),
    queryFn: () => orderApi.getOrderById(orderId),
    enabled: Boolean(orderId)
  });
  if (isLoading) {
    return <MainContainer className="py-12 text-center text-sm text-slate-500">
        Loading order confirmation...
      </MainContainer>;
  }
  if (!order) {
    return <MainContainer className="py-12">
        <EmptyState title="Order not found" />
      </MainContainer>;
  }
  return <MainContainer className="py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardContent className="p-6 text-center space-y-2">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h1 className="text-2xl font-bold text-slate-900">Order Confirmed!</h1>
            <p className="text-sm text-slate-600">
              Parent Order <strong>{order.id}</strong> placed on {formatDateTime(order.createdAt)}.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-2">
              <StatusBadge status={order.status} />
              <StatusBadge status={order.paymentStatus} />
              <Badge variant="neutral">{order.paymentMethod}</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle subtitle="Each seller fulfills their own suborder independently">
              Split Vendor Suborders ({order.suborders?.length || 0})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {order.suborders?.map(sub => <div key={sub.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-indigo-600">{sub.id}</span>
                    <p className="text-sm font-semibold text-slate-900">{sub.sellerName}</p>
                  </div>
                  <StatusBadge status={sub.status} />
                </div>
                <ul className="divide-y divide-slate-100 text-xs">
                  {sub.items.map(item => <li key={item.id} className="flex justify-between py-1.5 text-slate-700">
                      <span>
                        {item.productName} ({item.variant}) × {item.quantity}
                      </span>
                      <span className="font-semibold">{formatBDT(item.lineTotal)}</span>
                    </li>)}
                </ul>
              </div>)}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Link to={`/customer/orders/${order.id}`}>
                <Button>View & Track Order</Button>
              </Link>
              <Link to="/products">
                <Button variant="outline">Continue Shopping</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainContainer>;
};
