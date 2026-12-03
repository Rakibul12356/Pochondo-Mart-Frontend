import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BellRing,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  ShoppingCart,
  Store,
  Truck,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { MainContainer } from '@/components/common/MainContainer';
import { Breadcrumbs } from '@/components/common/PaginationAndHeader';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card, CardContent } from '@/components/common/Card';
import { ErrorState, Skeleton } from '@/components/common/Feedback';
import {
  PriceDisplay,
  ProductGallery,
  ProductGrid,
  QuantitySelector,
  RatingStars,
  StockStatus,
  WishlistButton,
} from '@/components/ecommerce/EcommerceComponents';
import { productApi } from '@/features/products/product.api';
import { reviewApi } from '@/features/reviews/review.api';
import { stockAlertApi } from '@/features/notifications/notification.api';
import { queryKeys } from '@/api/queryKeys';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { formatDate } from '@/utils/formatters';
import { withRouter } from '@/routes/withRouter';
import { cn } from '@/utils/cn';

function ProductDetailsPage({ params, navigate }) {
  const productId = params.productId;
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState('');
  const { user, isAuthenticated } = useAuth();
  const { addToCart } = useCart();

  const {
    data: product,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: queryKeys.products.detail(productId),
    queryFn: () => productApi.getById(productId),
    enabled: Boolean(productId),
  });

  const { data: reviews = [] } = useQuery({
    queryKey: queryKeys.reviews.byProduct(productId),
    queryFn: () => reviewApi.getAll({ productId }),
    enabled: Boolean(productId),
  });

  const { data: allCategoryProducts = [] } = useQuery({
    queryKey: queryKeys.products.list({ categoryId: product?.categoryId, onlyActive: true }),
    queryFn: () => productApi.getAll({ categoryId: product.categoryId, onlyActive: true }),
    enabled: Boolean(product?.categoryId),
  });

  if (isLoading) {
    return (
      <MainContainer className="py-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      </MainContainer>
    );
  }

  if (isError || !product) {
    return (
      <MainContainer className="py-12">
        <ErrorState
          title="Product not found"
          description="This item may have been removed or is unavailable."
          onRetry={refetch}
        />
      </MainContainer>
    );
  }

  const activeVariant = selectedVariant || product.variants?.[0] || 'Standard';
  const relatedProducts = allCategoryProducts.filter((p) => p.id !== product.id).slice(0, 4);

  const handleNotifyMe = async (target = product) => {
    if (!isAuthenticated) {
      toast.error('Please sign in as a customer to subscribe to stock alerts.');
      navigate('/login');
      return;
    }
    const res = await stockAlertApi.subscribe(user.id, target);
    toast.success(
      res.alreadySubscribed
        ? 'Already subscribed to stock alerts for this product.'
        : `You will be notified as soon as ${target.name} is restocked.`
    );
  };

  const handleBuyNow = () => {
    addToCart(product, quantity, activeVariant);
    navigate('/checkout');
  };

  return (
    <MainContainer className="py-8 space-y-12">
      <div>
        <Breadcrumbs
          items={[
            { label: 'Home', to: '/' },
            { label: product.categoryName, to: `/categories/${product.categoryId}` },
            { label: product.name },
          ]}
        />

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <ProductGallery images={product.images} name={product.name} />
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">{product.categoryName}</Badge>
              <Badge variant="neutral">SKU: {product.sku}</Badge>
              <StockStatus stock={product.stock} />
            </div>

            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{product.name}</h1>

            <div className="flex flex-wrap items-center gap-4">
              <RatingStars rating={product.rating} reviewCount={product.reviewCount} size="md" />
              <span className="text-xs text-slate-500">Brand: <strong>{product.brand}</strong></span>
              <span className="text-xs text-slate-500">{product.soldCount || 0} sold</span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <PriceDisplay
                regularPrice={product.regularPrice}
                discountPrice={product.discountPrice}
                size="lg"
              />
              {product.discountSchedule?.endDate && product.discountPrice ? (
                <p className="mt-1 text-xs text-rose-600 font-medium">
                  Promotional offer valid until {formatDate(product.discountSchedule.endDate)}
                </p>
              ) : null}
            </div>

            {/* Variants */}
            {product.variants?.length ? (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Available Variants
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => (
                    <button
                      key={variant}
                      type="button"
                      onClick={() => setSelectedVariant(variant)}
                      className={cn(
                        'rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                        activeVariant === variant
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      )}
                    >
                      {variant}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Quantity & Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {product.stock > 0 ? (
                <>
                  <QuantitySelector
                    value={quantity}
                    max={product.stock}
                    onChange={setQuantity}
                  />
                  <Button
                    size="lg"
                    leftIcon={ShoppingCart}
                    onClick={() => addToCart(product, quantity, activeVariant)}
                    className="flex-1 min-w-[140px]"
                  >
                    Add to Cart
                  </Button>
                  <Button
                    size="lg"
                    variant="secondary"
                    leftIcon={Zap}
                    onClick={handleBuyNow}
                    className="flex-1 min-w-[130px]"
                  >
                    Buy Now
                  </Button>
                </>
              ) : (
                <Button
                  size="lg"
                  variant="outline"
                  leftIcon={BellRing}
                  onClick={() => handleNotifyMe(product)}
                  className="flex-1"
                >
                  Notify Me When Back in Stock
                </Button>
              )}
              <WishlistButton product={product} className="h-11 w-11" />
            </div>

            {/* Vendor & Delivery Info */}
            <div className="grid gap-3 sm:grid-cols-2">
              <Card>
                <CardContent className="p-4 flex items-start gap-3">
                  <Store className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">Sold By</p>
                    {product.vendorId ? (
                      <Link
                        to={`/vendors/${product.vendorId}`}
                        className="text-sm font-semibold text-indigo-600 hover:underline truncate block"
                      >
                        {product.vendorName}
                      </Link>
                    ) : (
                      <p className="text-sm font-semibold text-slate-900">
                        BanglaMart Official
                      </p>
                    )}
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {product.ownerType === 'PLATFORM' ? 'Official Platform Stock' : 'Verified Merchant'}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4 flex items-start gap-3">
                  <Truck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-slate-500">Delivery Information</p>
                    <p className="text-sm font-semibold text-slate-900">24–48h inside Dhaka</p>
                    <p className="mt-0.5 text-[11px] text-slate-500 flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> 2–4 days nationwide • COD available
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
              <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Product Description
              </h3>
              <p>{product.description}</p>
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> 7-Day Easy Return
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" /> Buyer Protection Enabled
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">
          Customer Reviews ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-sm text-slate-500">
              No written reviews yet. Purchased customers can submit a review from their Customer Dashboard.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {reviews.map((rev) => (
              <Card key={rev.id}>
                <CardContent className="p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <RatingStars rating={rev.rating} />
                    <span className="text-xs text-slate-400">{formatDate(rev.createdAt)}</span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900">{rev.title}</h4>
                  <p className="text-xs leading-relaxed text-slate-600">{rev.comment}</p>
                  <p className="text-[11px] font-medium text-slate-500">— {rev.customerName}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Related Products</h2>
          <ProductGrid products={relatedProducts} onNotifyMe={handleNotifyMe} />
        </section>
      ) : null}
    </MainContainer>
  );
}

export default withRouter(ProductDetailsPage);
