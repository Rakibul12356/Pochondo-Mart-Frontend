import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Truck,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { MainContainer } from '@/components/common/MainContainer';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import {
  CategoryCard,
  PriceDisplay,
  ProductGrid,
  RatingStars,
  StockStatus,
  VendorCard,
} from '@/components/ecommerce/EcommerceComponents';
import { productApi } from '@/features/products/product.api';
import { categoryApi } from '@/features/categories/category.api';
import { vendorApi } from '@/features/vendors/vendor.api';
import { stockAlertApi } from '@/features/notifications/notification.api';
import { queryKeys } from '@/api/queryKeys';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { VENDOR_STATUS } from '@/constants/orderStatus';

function SectionHeader({ title, subtitle, to, linkLabel = 'View all' }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">{title}</h2>
        {subtitle ? <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p> : null}
      </div>
      {to ? (
        <Link
          to={to}
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
        >
          <span>{linkLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      ) : null}
    </div>
  );
}

export function HomePage() {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [quickProduct, setQuickProduct] = useState(null);
  const { user, isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const { data: products = [] } = useQuery({
    queryKey: queryKeys.products.list({ onlyActive: true }),
    queryFn: () => productApi.getAll({ onlyActive: true }),
  });

  const { data: categories = [] } = useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: categoryApi.getAll,
  });

  const { data: vendors = [] } = useQuery({
    queryKey: queryKeys.vendors.list({ status: VENDOR_STATUS.APPROVED }),
    queryFn: () => vendorApi.getAll({ status: VENDOR_STATUS.APPROVED }),
  });

  const handleNotifyMe = async (product) => {
    if (!isAuthenticated) {
      toast.error('Please sign in as a customer to subscribe to stock alerts.');
      navigate('/login');
      return;
    }
    const res = await stockAlertApi.subscribe(user.id, product);
    if (res.alreadySubscribed) {
      toast('You are already subscribed for restock alerts on this item.');
    } else {
      toast.success(`Subscribed! We will notify you when ${product.name} is back in stock.`);
    }
  };

  const featuredProducts = products.filter((p) => p.isFeatured).slice(0, 4);
  const trendingProducts = products.filter((p) => p.isTrending).slice(0, 4);
  const bestSelling = [...products].sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0)).slice(0, 4);
  const discounted = products.filter((p) => p.discountPercentage > 0).slice(0, 4);
  const recentlyAdded = [...products]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 4);

  const handleNewsletter = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    toast.success(`Subscribed ${newsletterEmail} to weekly BanglaMart deals!`);
    setNewsletterEmail('');
  };

  return (
    <div>
      {/* Hero Banner */}
      <section className="border-b border-slate-200 bg-white py-10 sm:py-14">
        <MainContainer>
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                <Sparkles className="h-3.5 w-3.5" />
                Verified Multi-Vendor Marketplace • Bangladesh
              </span>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
                Everything you need, sourced from trusted local stores.
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Shop electronics, Tangail handloom, Sylhet estate tea, and daily essentials in a single checkout with transparent multi-vendor delivery and buyer protection.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link to="/products">
                  <Button size="lg" rightIcon={ArrowRight}>
                    Explore Marketplace
                  </Button>
                </Link>
                <Link to="/register/vendor">
                  <Button variant="outline" size="lg">
                    Become a Vendor
                  </Button>
                </Link>
              </div>
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-100 max-w-lg">
                <div>
                  <p className="text-lg font-bold text-slate-900">40+</p>
                  <p className="text-xs text-slate-500">Curated Products</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-slate-900">{vendors.length}</p>
                  <p className="text-xs text-slate-500">Verified Stores</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-slate-900">৳5,000+</p>
                  <p className="text-xs text-slate-500">Free Shipping</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
                      <Truck className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">Nationwide Dispatch</h3>
                      <p className="text-xs text-slate-500">Dhaka, Chattogram, Tangail, Rajshahi, Sylhet</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">72-Hour Escrow Protection</h3>
                      <p className="text-xs text-slate-500">Vendor payouts held safely for 3 days after delivery</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-white">
                      <Wallet className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">Online & Cash on Delivery</h3>
                      <p className="text-xs text-slate-500">Flexible BDT checkout across all stores</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </MainContainer>
      </section>

      <MainContainer className="space-y-14 py-12">
        {/* Featured Categories */}
        <section>
          <SectionHeader
            title="Featured Categories"
            subtitle="Explore products across 8 curated marketplace departments"
            to="/products"
            linkLabel="Browse all"
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {categories.map((cat) => (
              <CategoryCard key={cat.id} category={cat} />
            ))}
          </div>
        </section>

        {/* Featured Products */}
        <section>
          <SectionHeader
            title="Featured Products"
            subtitle="Handpicked items from BanglaMart Official and top vendors"
            to="/products"
          />
          <ProductGrid
            products={featuredProducts}
            onNotifyMe={handleNotifyMe}
            onQuickView={setQuickProduct}
          />
        </section>

        {/* Trending Products */}
        <section>
          <SectionHeader
            title="Trending Now"
            subtitle="Most viewed and wishlisted items this week"
            to="/products?sort=rating"
          />
          <ProductGrid
            products={trendingProducts}
            onNotifyMe={handleNotifyMe}
            onQuickView={setQuickProduct}
          />
        </section>

        {/* Best Selling Products */}
        <section>
          <SectionHeader
            title="Best Selling Products"
            subtitle="Customer favorites with the highest verified orders"
            to="/products?sort=bestselling"
          />
          <ProductGrid
            products={bestSelling}
            onNotifyMe={handleNotifyMe}
            onQuickView={setQuickProduct}
          />
        </section>

        {/* Top Vendors */}
        <section>
          <SectionHeader
            title="Top Verified Vendors"
            subtitle="Trusted merchants across Bangladesh"
            to="/products"
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {vendors.slice(0, 4).map((vendor) => (
              <VendorCard key={vendor.id} vendor={vendor} />
            ))}
          </div>
        </section>

        {/* Discounted Products */}
        <section>
          <SectionHeader
            title="Special Deals & Discounts"
            subtitle="Limited-time price drops across active vendor stores"
            to="/products?discounted=true"
          />
          <ProductGrid
            products={discounted}
            onNotifyMe={handleNotifyMe}
            onQuickView={setQuickProduct}
          />
        </section>

        {/* Recently Added */}
        <section>
          <SectionHeader
            title="Recently Added"
            subtitle="Fresh arrivals published across the marketplace"
            to="/products?sort=newest"
          />
          <ProductGrid
            products={recentlyAdded}
            onNotifyMe={handleNotifyMe}
            onQuickView={setQuickProduct}
          />
        </section>

        {/* Newsletter */}
        <section className="rounded-2xl border border-slate-200 bg-slate-900 p-6 text-white sm:p-10">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
                <CheckCircle2 className="h-4 w-4" />
                Weekly Deals & Restock Digest
              </div>
              <h2 className="mt-2 text-2xl font-bold text-white">
                Get exclusive BDT offers in your inbox
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Use promo code <code className="rounded bg-slate-800 px-1.5 py-0.5 text-indigo-300">BANGLA10</code> at checkout for 10% off orders over ৳1,500.
              </p>
            </div>
            <form onSubmit={handleNewsletter} className="flex w-full max-w-md gap-2">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
              />
              <Button type="submit" size="lg">
                Subscribe
              </Button>
            </form>
          </div>
        </section>
      </MainContainer>

      {/* Quick View Modal */}
      <Modal
        open={Boolean(quickProduct)}
        onClose={() => setQuickProduct(null)}
        title={quickProduct?.name}
        subtitle={`${quickProduct?.categoryName} • ${quickProduct?.vendorName}`}
        size="md"
      >
        {quickProduct ? (
          <div className="space-y-4">
            <img
              src={quickProduct.images?.[0]}
              alt={quickProduct.name}
              className="h-56 w-full rounded-xl border border-slate-200 object-cover"
            />
            <div className="flex items-center justify-between">
              <PriceDisplay
                regularPrice={quickProduct.regularPrice}
                discountPrice={quickProduct.discountPrice}
              />
              <StockStatus stock={quickProduct.stock} />
            </div>
            <RatingStars rating={quickProduct.rating} reviewCount={quickProduct.reviewCount} />
            <p className="text-sm text-slate-600">{quickProduct.description}</p>
            <div className="flex items-center gap-2 pt-2">
              {quickProduct.stock > 0 ? (
                <Button
                  className="flex-1"
                  onClick={() => {
                    addToCart(quickProduct, 1);
                    setQuickProduct(null);
                  }}
                >
                  Add to Cart
                </Button>
              ) : (
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    handleNotifyMe(quickProduct);
                    setQuickProduct(null);
                  }}
                >
                  Notify Me When Restocked
                </Button>
              )}
              <Link to={`/products/${quickProduct.id}`} onClick={() => setQuickProduct(null)}>
                <Button variant="outline">Full Details</Button>
              </Link>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
