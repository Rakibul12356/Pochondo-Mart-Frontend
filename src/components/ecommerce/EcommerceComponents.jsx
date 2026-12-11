import { useState } from 'react';
import {
  Baby,
  BellRing,
  BookOpen,
  Briefcase,
  Car,
  Dumbbell,
  Footprints,
  Gem,
  Gift,
  Guitar,
  Heart,
  HeartPulse,
  LayoutGrid,
  Luggage,
  Minus,
  PawPrint,
  Plus,
  Shirt,
  ShoppingBasket,
  ShoppingCart,
  Smartphone,
  Sofa,
  Sparkles,
  Sprout,
  Star,
  Store,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { calculateDiscountPercentage, formatBDT, getEffectivePrice } from '@/utils/formatters';
import { cn } from '@/utils/cn';
export const PriceDisplay = ({
  regularPrice,
  discountPrice,
  size = 'md'
}) => {
  const effective = discountPrice && discountPrice < regularPrice ? discountPrice : regularPrice;
  const pct = calculateDiscountPercentage(regularPrice, discountPrice);
  const textSizes = {
    sm: 'text-sm font-bold',
    md: 'text-base font-bold',
    lg: 'text-2xl font-extrabold'
  };
  return <div className="flex flex-wrap items-baseline gap-2">
      <span className={cn('text-slate-900', textSizes[size])}>{formatBDT(effective)}</span>
      {pct > 0 ? <>
          <span className="text-xs text-slate-400 line-through">{formatBDT(regularPrice)}</span>
          <Badge variant="danger" className="px-1.5 py-0 text-[10px]">
            -{pct}%
          </Badge>
        </> : null}
    </div>;
};
export const RatingStars = ({
  rating = 0,
  reviewCount,
  size = 'sm'
}) => {
  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const rounded = Math.round(rating);
  return <div className="inline-flex items-center gap-1">
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map(star => <Star key={star} className={cn(iconSize, star <= rounded ? 'fill-amber-400 text-amber-400' : 'text-slate-200 fill-slate-200')} />)}
      </div>
      <span className="text-xs font-medium text-slate-700">{Number(rating || 0).toFixed(1)}</span>
      {reviewCount !== undefined ? <span className="text-xs text-slate-400">({reviewCount})</span> : null}
    </div>;
};
export const StockStatus = ({
  stock = 0
}) => {
  if (stock <= 0) {
    return <Badge variant="danger">Out of Stock</Badge>;
  }
  if (stock <= 10) {
    return <Badge variant="warning">Low Stock ({stock})</Badge>;
  }
  return <Badge variant="success">In Stock</Badge>;
};
export const QuantitySelector = ({
  value,
  max = 99,
  onChange
}) => {
  return <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
      <button type="button" onClick={() => onChange(Math.max(1, value - 1))} disabled={value <= 1} aria-label="Decrease quantity" className="flex h-9 w-9 items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer">
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="w-10 text-center text-sm font-semibold text-slate-900">{value}</span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="Increase quantity" className="flex h-9 w-9 items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer">
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>;
};
export const WishlistButton = ({
  product,
  className = ''
}) => {
  const {
    isWishlisted,
    toggleWishlist
  } = useWishlist();
  const active = isWishlisted(product.id);
  return <button type="button" onClick={e => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id, product.name);
  }} aria-label={active ? 'Remove from wishlist' : 'Add to wishlist'} className={cn('inline-flex h-8 w-8 items-center justify-center rounded-full border bg-white/95 shadow-xs transition-colors cursor-pointer', active ? 'border-rose-200 text-rose-600 hover:bg-rose-50' : 'border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200', className)}>
      <Heart className={cn('h-4 w-4', active && 'fill-rose-500')} />
    </button>;
};
export const AddToCartButton = ({
  product,
  quantity = 1,
  variant,
  onNotifyMe,
  fullWidth = true,
  className = ''
}) => {
  const {
    addToCart
  } = useCart();
  const widthClass = fullWidth ? 'w-full' : '';
  if (product.stock <= 0) {
    return <Button variant="outline" size="sm" leftIcon={BellRing} onClick={e => {
      e.preventDefault();
      onNotifyMe?.(product);
    }} className={cn(widthClass, className)}>
        Notify Me
      </Button>;
  }
  return <Button variant="primary" size="sm" leftIcon={ShoppingCart} onClick={e => {
    e.preventDefault();
    addToCart(product, quantity, variant);
  }} className={cn(widthClass, className)}>
      Add to Cart
    </Button>;
};
export const ProductGallery = ({
  images = [],
  name = 'Product'
}) => {
  const [selected, setSelected] = useState(0);
  const current = images[selected] || images[0];
  return <div className="space-y-3">
      <div className="aspect-[5/4] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
        <img src={current} alt={name} className="h-full w-full object-cover" />
      </div>
      {images.length > 1 ? <div className="flex gap-2.5 overflow-x-auto">
          {images.map((src, idx) => <button key={idx} type="button" onClick={() => setSelected(idx)} className={cn('h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-colors cursor-pointer', selected === idx ? 'border-indigo-600' : 'border-slate-200 opacity-75 hover:opacity-100')}>
              <img src={src} alt={`${name} ${idx + 1}`} className="h-full w-full object-cover" />
            </button>)}
        </div> : null}
    </div>;
};
export const ProductCard = ({
  product,
  onNotifyMe
}) => {
  const pct = calculateDiscountPercentage(product.regularPrice, product.discountPrice);
  const effectivePrice = getEffectivePrice(product);
  return <div className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[var(--bm-shadow-card)] transition-all hover:shadow-md">
      <Link to={`/products/${product.id}`} className="relative block aspect-[5/4] overflow-hidden bg-slate-50">
        <img src={product.images?.[0]} alt={product.name} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-103" />
        {pct > 0 ? <span className="absolute left-2.5 top-2.5 rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white shadow-xs">
            -{pct}%
          </span> : null}
        <WishlistButton product={product} className="absolute right-2.5 top-2.5" />
      </Link>

      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <span className="truncate font-medium text-indigo-600">
            {product.categoryName}
            {product.subcategoryName ? ` · ${product.subcategoryName}` : ''}
          </span>
          <StockStatus stock={product.stock} />
        </div>

        <Link to={`/products/${product.id}`} className="mt-1.5 line-clamp-2 text-sm font-semibold text-slate-900 hover:text-indigo-600 transition-colors">
          {product.name}
        </Link>

        <div className="mt-1.5 flex items-center gap-1 text-xs text-slate-500">
          <Store className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">{product.vendorName}</span>
        </div>

        <div className="mt-2">
          <RatingStars rating={product.rating} reviewCount={product.reviewCount} />
        </div>

        <div className="mt-auto pt-3">
          <div className="mb-2.5 flex items-baseline gap-2">
            <span className="text-base font-bold text-slate-900">{formatBDT(effectivePrice)}</span>
            {pct > 0 ? <span className="text-xs text-slate-400 line-through">
                {formatBDT(product.regularPrice)}
              </span> : null}
          </div>

          <div className="flex items-center gap-1.5">
            <AddToCartButton
              product={product}
              onNotifyMe={onNotifyMe}
              fullWidth={false}
              className="flex-1 min-w-0 shrink"
            />
            <Link
              to={`/products/${product.id}`}
              className="inline-flex h-8 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1"
            >
              View
            </Link>
          </div>
        </div>
      </div>
    </div>;
};
export const ProductGrid = ({
  products = [],
  onNotifyMe,
  cols = 4
}) => {
  const colClass = cols === 3 ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4';
  return <div className={cn('grid gap-4', colClass)}>
      {products.map(p => <ProductCard key={p.id} product={p} onNotifyMe={onNotifyMe} />)}
    </div>;
};
export const VendorCard = ({
  vendor
}) => {
  return <Link to={`/vendors/${vendor.id}`} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-[var(--bm-shadow-card)] transition-all hover:border-indigo-200 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 font-bold text-base">
            {vendor.storeName?.slice(0, 2).toUpperCase()}
          </div>
          <Badge variant="primary">{vendor.city}</Badge>
        </div>
        <h3 className="mt-3 text-sm font-semibold text-slate-900">{vendor.storeName}</h3>
        <p className="mt-1 line-clamp-2 text-xs text-slate-500">{vendor.description}</p>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
        <RatingStars rating={vendor.rating} reviewCount={vendor.totalReviews} />
        <span className="font-medium text-indigo-600">{vendor.productCount} products</span>
      </div>
    </Link>;
};
const CATEGORY_ICON_MAP = {
  'grocery-food': ShoppingBasket,
  'fashion-clothing': Shirt,
  'electronics-gadgets': Smartphone,
  'beauty-personal-care': Sparkles,
  'home-living': Sofa,
  'baby-kids-toys': Baby,
  'sports-fitness': Dumbbell,
  'books-stationery': BookOpen,
  'automotive-accessories': Car,
  'gifts-handmade': Gift,
  'pet-supplies': PawPrint,
  'health-wellness': HeartPulse,
  'agriculture-gardening': Sprout,
  'industrial-tools': Wrench,
  'travel-accessories': Luggage,
  'jewelry-accessories': Gem,
  'shoes-footwear': Footprints,
  'musical-instruments': Guitar,
  'office-supplies': Briefcase,
  'kitchen-dining': UtensilsCrossed,
};

function getCategoryIcon(category) {
  if (!category) return LayoutGrid;
  if (CATEGORY_ICON_MAP[category.slug]) return CATEGORY_ICON_MAP[category.slug];
  const n = String(category.name || '').toLowerCase();
  if (n.includes('grocery') || n.includes('food')) return ShoppingBasket;
  if (n.includes('fashion') || n.includes('cloth')) return Shirt;
  if (n.includes('electron') || n.includes('gadget')) return Smartphone;
  if (n.includes('beauty') || n.includes('cosmetic')) return Sparkles;
  if (n.includes('home') || n.includes('living')) return Sofa;
  if (n.includes('baby') || n.includes('kid') || n.includes('toy')) return Baby;
  if (n.includes('sport') || n.includes('fit')) return Dumbbell;
  if (n.includes('book') || n.includes('station')) return BookOpen;
  if (n.includes('auto') || n.includes('car')) return Car;
  if (n.includes('gift') || n.includes('hand')) return Gift;
  if (n.includes('pet')) return PawPrint;
  if (n.includes('health') || n.includes('well')) return HeartPulse;
  if (n.includes('agri') || n.includes('garden')) return Sprout;
  if (n.includes('industr') || n.includes('tool')) return Wrench;
  if (n.includes('travel')) return Luggage;
  if (n.includes('jewel')) return Gem;
  if (n.includes('shoe') || n.includes('foot')) return Footprints;
  if (n.includes('music')) return Guitar;
  if (n.includes('office')) return Briefcase;
  if (n.includes('kitchen') || n.includes('dining')) return UtensilsCrossed;
  return LayoutGrid;
}

export const CategoryCard = ({
  category
}) => {
  const Icon = getCategoryIcon(category);
  return (
    <Link
      to={`/categories/${category.id}`}
      className="group flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-5 text-center shadow-[var(--bm-shadow-card)] transition-all hover:border-indigo-300 hover:shadow-md"
    >
      <div
        className="flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105"
        style={{
          backgroundColor: category.bg || '#eef2ff',
          color: category.color || '#4f46e5',
        }}
      >
        <Icon className="h-6 w-6" strokeWidth={1.8} />
      </div>
      <h3 className="mt-3 text-xs font-semibold text-slate-800 transition-colors group-hover:text-indigo-600 sm:text-sm">
        {category.name}
      </h3>
    </Link>
  );
};
