import { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MainContainer } from '@/components/common/MainContainer';
import { PageHeader, Pagination } from '@/components/common/PaginationAndHeader';
import { Checkbox, Input, SearchInput, Select } from '@/components/common/Inputs';
import { EmptyState, Skeleton } from '@/components/common/Feedback';
import { ProductGrid } from '@/components/ecommerce/EcommerceComponents';
import { Button } from '@/components/common/Button';
import { productApi } from '@/features/products/product.api';
import { categoryApi } from '@/features/categories/category.api';
import { stockAlertApi } from '@/features/notifications/notification.api';
import { queryKeys } from '@/api/queryKeys';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
export const ProductCatalogPage = ({
  mode = 'all'
}) => {
  const {
    categoryId: paramCategoryId
  } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    user,
    isAuthenticated
  } = useAuth();
  const initialQuery = searchParams.get('q') || '';
  const initialSort = searchParams.get('sort') || 'newest';
  const initialDiscounted = searchParams.get('discounted') === 'true';
  const initialSubcategoryId = searchParams.get('sub') || '';
  const [search, setSearch] = useState(initialQuery);
  const [categoryId, setCategoryId] = useState(paramCategoryId || '');
  const [subcategoryId, setSubcategoryId] = useState(initialSubcategoryId);
  const [sort, setSort] = useState(initialSort);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [discountedOnly, setDiscountedOnly] = useState(initialDiscounted);
  const [page, setPage] = useState(1);
  const pageSize = 12;
  const activeCategoryId = mode === 'category' ? paramCategoryId : categoryId;
  const {
    data: categories = []
  } = useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: categoryApi.getAll
  });
  const {
    data: products = [],
    isLoading
  } = useQuery({
    queryKey: queryKeys.products.list({
      onlyActive: true,
      categoryId: activeCategoryId,
      subcategoryId,
      search,
      sort,
      minPrice,
      maxPrice,
      inStockOnly,
      discountedOnly
    }),
    queryFn: () => productApi.getAll({
      onlyActive: true,
      categoryId: activeCategoryId,
      subcategoryId,
      search,
      sort,
      minPrice,
      maxPrice,
      inStockOnly,
      discountedOnly
    })
  });
  const activeCategory = categories.find(c => c.id === activeCategoryId);
  const activeSubcategories = (activeCategory?.subcategories || []).filter((s) => s.isActive !== false);
  const activeSubcategory = activeSubcategories.find((s) => s.id === subcategoryId);
  const totalPages = Math.max(1, Math.ceil(products.length / pageSize));
  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return products.slice(start, start + pageSize);
  }, [products, page]);
  const handleNotifyMe = async product => {
    if (!isAuthenticated) {
      toast.error('Please sign in to subscribe to stock alerts.');
      navigate('/login');
      return;
    }
    const res = await stockAlertApi.subscribe(user.id, product);
    toast.success(res.alreadySubscribed ? 'Already subscribed to restock alert.' : `We will notify you when ${product.name} is restocked.`);
  };
  const title = mode === 'category'
    ? activeSubcategory
      ? `${activeCategory?.name} · ${activeSubcategory.name}`
      : activeCategory?.name || 'Category Products'
    : mode === 'search'
      ? `Search Results${search ? `: "${search}"` : ''}`
      : 'All Marketplace Products';
  const subtitleBits = `${products.length} product(s)`;
  return <MainContainer className="py-8">
      <PageHeader title={title} subtitle={`${subtitleBits} available across verified stores`} breadcrumbs={[{
      label: 'Home',
      to: '/'
    }, {
      label: mode === 'category' ? activeCategory?.name || 'Category' : 'Products',
      ...(mode === 'category' && activeSubcategory ? { to: `/categories/${activeCategoryId}` } : {}),
    }, ...(mode === 'category' && activeSubcategory ? [{ label: activeSubcategory.name }] : [])]} />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Filter sidebar */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4 shadow-[var(--bm-shadow-card)]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Filters</h3>
              <button type="button" onClick={() => {
              setSearch('');
              if (mode !== 'category') setCategoryId('');
              setSubcategoryId('');
              setMinPrice('');
              setMaxPrice('');
              setInStockOnly(false);
              setDiscountedOnly(false);
              setSort('newest');
              setPage(1);
              setSearchParams({});
            }} className="text-xs font-medium text-indigo-600 hover:underline cursor-pointer">
                Reset
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Search</label>
              <SearchInput value={search} onChange={e => {
              setSearch(e.target.value);
              setPage(1);
            }} onClear={() => {
              setSearch('');
              setPage(1);
            }} placeholder="Product, brand, store..." />
            </div>

            {mode !== 'category' ? <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                <Select value={categoryId} onChange={e => {
              setCategoryId(e.target.value);
              setSubcategoryId('');
              setPage(1);
            }}>
                  <option value="">All Categories</option>
                  {categories.map(c => <option key={c.id} value={c.id}>
                      {c.name} ({c.productCount})
                    </option>)}
                </Select>
              </div> : null}

            {activeCategoryId && activeSubcategories.length ? (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Subcategory</label>
                <Select
                  value={subcategoryId}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSubcategoryId(next);
                    setPage(1);
                    const nextParams = new URLSearchParams(searchParams);
                    if (next) nextParams.set('sub', next);
                    else nextParams.delete('sub');
                    setSearchParams(nextParams);
                  }}
                >
                  <option value="">All Subcategories</option>
                  {activeSubcategories.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Price Range (৳)</label>
              <div className="grid grid-cols-2 gap-2">
                <Input type="number" placeholder="Min ৳" value={minPrice} onChange={e => {
                setMinPrice(e.target.value);
                setPage(1);
              }} />
                <Input type="number" placeholder="Max ৳" value={maxPrice} onChange={e => {
                setMaxPrice(e.target.value);
                setPage(1);
              }} />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <Checkbox label="In stock only" checked={inStockOnly} onChange={e => {
              setInStockOnly(e.target.checked);
              setPage(1);
            }} />
              <Checkbox label="Discounted deals only" checked={discountedOnly} onChange={e => {
              setDiscountedOnly(e.target.checked);
              setPage(1);
            }} />
            </div>
          </div>
        </aside>

        {/* Product Results */}
        <div className="lg:col-span-9 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-xs text-slate-600">
              Showing <strong>{paginated.length}</strong> of <strong>{products.length}</strong> items
            </p>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Sort by:</span>
              <Select value={sort} onChange={e => setSort(e.target.value)} className="w-44 text-xs">
                <option value="newest">Recently Added</option>
                <option value="bestselling">Best Selling</option>
                <option value="rating">Highest Rated</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </Select>
            </div>
          </div>

          {isLoading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-72 w-full" />)}
            </div> : paginated.length === 0 ? <EmptyState title="No matching products" description="Try clearing some filters or searching with a different keyword." actionLabel="Browse all products" onAction={() => {
          setSearch('');
          setCategoryId('');
          setSubcategoryId('');
          setMinPrice('');
          setMaxPrice('');
          setInStockOnly(false);
          setDiscountedOnly(false);
          navigate('/products');
        }} /> : <>
              <ProductGrid products={paginated} cols={3} onNotifyMe={handleNotifyMe} />
              <div className="rounded-xl border border-slate-200 bg-white">
                <Pagination page={page} totalPages={totalPages} totalItems={products.length} pageSize={pageSize} onPageChange={setPage} />
              </div>
            </>}
        </div>
      </div>
    </MainContainer>;
};
