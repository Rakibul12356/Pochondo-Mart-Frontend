import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Store } from 'lucide-react';
import toast from 'react-hot-toast';
import { MainContainer } from '@/components/common/MainContainer';
import { Breadcrumbs } from '@/components/common/PaginationAndHeader';
import { Badge, StatusBadge } from '@/components/common/Badge';
import { SearchInput } from '@/components/common/Inputs';
import { EmptyState, ErrorState, Skeleton } from '@/components/common/Feedback';
import { ProductGrid, RatingStars } from '@/components/ecommerce/EcommerceComponents';
import { vendorApi } from '@/features/vendors/vendor.api';
import { productApi } from '@/features/products/product.api';
import { stockAlertApi } from '@/features/notifications/notification.api';
import { queryKeys } from '@/api/queryKeys';
import { useAuth } from '@/context/AuthContext';
export const VendorStorePage = () => {
  const {
    vendorId
  } = useParams();
  const [search, setSearch] = useState('');
  const {
    user,
    isAuthenticated
  } = useAuth();
  const navigate = useNavigate();
  const {
    data: vendor,
    isLoading: loadingVendor,
    isError
  } = useQuery({
    queryKey: queryKeys.vendors.detail(vendorId),
    queryFn: () => vendorApi.getById(vendorId),
    enabled: Boolean(vendorId)
  });
  const {
    data: products = [],
    isLoading: loadingProducts
  } = useQuery({
    queryKey: queryKeys.products.list({
      vendorId,
      onlyActive: true,
      search
    }),
    queryFn: () => productApi.getAll({
      vendorId,
      onlyActive: true,
      search
    }),
    enabled: Boolean(vendorId)
  });
  const handleNotifyMe = async product => {
    if (!isAuthenticated) {
      toast.error('Sign in to subscribe to restock alerts.');
      navigate('/login');
      return;
    }
    await stockAlertApi.subscribe(user.id, product);
    toast.success(`Subscribed to stock alert for ${product.name}`);
  };
  if (loadingVendor) {
    return <MainContainer className="py-8">
        <Skeleton className="h-44 w-full" />
      </MainContainer>;
  }
  if (isError || !vendor) {
    return <MainContainer className="py-12">
        <ErrorState title="Vendor store not found" />
      </MainContainer>;
  }
  return <MainContainer className="py-8 space-y-8">
      <div>
        <Breadcrumbs items={[{
        label: 'Home',
        to: '/'
      }, {
        label: 'Products',
        to: '/products'
      }, {
        label: vendor.storeName
      }]} />

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[var(--bm-shadow-card)]">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-bold text-white">
                <Store className="h-8 w-8" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-slate-900">{vendor.storeName}</h1>
                  <StatusBadge status={vendor.status} />
                </div>
                <p className="mt-1 text-sm text-slate-600 max-w-2xl">{vendor.description}</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <RatingStars rating={vendor.rating} reviewCount={vendor.totalReviews} />
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {vendor.address}
                  </span>
                  <Badge variant="neutral">{products.length} Active Items</Badge>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-900">Store Catalog</h2>
        <SearchInput value={search} onChange={e => setSearch(e.target.value)} onClear={() => setSearch('')} placeholder="Search inside store..." className="w-full sm:w-64" />
      </div>

      {loadingProducts ? <Skeleton className="h-64 w-full" /> : products.length === 0 ? <EmptyState title="No products found in this store" /> : <ProductGrid products={products} onNotifyMe={handleNotifyMe} />}
    </MainContainer>;
};
