import { useState } from 'react';
import { BellRing, Heart, Minus, Plus, ShoppingCart, Star, Store } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { calculateDiscountPercentage, formatBDT, getEffectivePrice } from '@/utils/formatters';
import { cn } from '@/utils/cn';

export function PriceDisplay({ regularPrice, discountPrice, size = 'md' }) {
  const effective = discountPrice && discountPrice < regularPrice ? discountPrice : regularPrice;
  const pct = calculateDiscountPercentage(regularPrice, discountPrice);

  const textSizes = {
    sm: 'text-sm font-bold',
    md: 'text-base font-bold',
    lg: 'text-2xl font-extrabold',
  };

  return (
    <div className="flex flex-wrap items-baseline gap-2">
      <span className={cn('text-slate-900', textSizes[size])}>{formatBDT(effective)}</span>
      {pct > 0 ? (
        <>
          <span className="text-xs text-slate-400 line-through">{formatBDT(regularPrice)}</span>
          <Badge variant="danger" className="px-1.5 py-0 text-[10px]">
            -{pct}%
          </Badge>
        </>
      ) : null}
    </div>
  );
}

export function RatingStars({ rating = 0, reviewCount, size = 'sm' }) {
  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const rounded = Math.round(rating);
  return (
    <div className="inline-flex items-center gap-1">
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(
              iconSize,
              star <= rounded ? 'fill-amber-400 text-amber-400' : 'text-slate-200 fill-slate-200'
            )}
          />
        ))}
      </div>
      <span className="text-xs font-medium text-slate-700">{Number(rating || 0).toFixed(1)}</span>
      {reviewCount !== undefined ? (
        <span className="text-xs text-slate-400">({reviewCount})</span>
      ) : null}
    </div>
  );
}

export function StockStatus({ stock = 0 }) {
  if (stock <= 0) {
    return <Badge variant="danger">Out of Stock</Badge>;
  }
  if (stock <= 10) {
    return <Badge variant="warning">Low Stock ({stock})</Badge>;
  }
  return <Badge variant="success">In Stock</Badge>;
}

export function QuantitySelector({ value, max = 99, onChange }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => onChange(Math.max(1, value - 1))}
        disabled={value <= 1}
        aria-label="Decrease quantity"
        className="flex h-9 w-9 items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="w-10 text-center text-sm font-semibold text-slate-900">{value}</span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label="Increase quantity"
        className="flex h-9 w-9 items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function WishlistButton({ product, className = '' }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const active = isWishlisted(product.id);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleWishlist(product.id, product.name);
      }}
      aria-label={active ? 'Remove from wishlist' : 'Add to wishlist'}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-full border bg-white/95 shadow-xs transition-colors cursor-pointer',
        active
          ? 'border-rose-200 text-rose-600 hover:bg-rose-50'
          : 'border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200',
        className
      )}
    >
      <Heart className={cn('h-4 w-4', active && 'fill-rose-500')} />
    </button>
  );
}

export function AddToCartButton({ product, quantity = 1, variant, onNotifyMe, fullWidth = true }) {
  const { addToCart } = useCart();

  if (product.stock <= 0) {
    return (
      <Button
        variant="outline"
        size="sm"
        leftIcon={BellRing}
        onClick={(e) => {
          e.preventDefault();
          onNotifyMe?.(product);
        }}
        className={fullWidth ? 'w-full' : ''}
      >
        Notify Me
      </Button>
    );
  }

  return (
    <Button
      variant="primary"
      size="sm"
      leftIcon={ShoppingCart}
      onClick={(e) => {
        e.preventDefault();
        addToCart(product, quantity, variant);
      }}
      className={fullWidth ? 'w-full' : ''}
    >
      Add to Cart
    </Button>
  );
}

export function ProductGallery({ images = [], name = 'Product' }) {
  const [selected, setSelected] = useState(0);
  const current = images[selected] || images[0];

  return (
    <div className="space-y-3">
      <div className="aspect-[5/4] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
        <img
          src={current}
          alt={name}
          className="h-full w-full object-cover"
        />
      </div>
      {images.length > 1 ? (
        <div className="flex gap-2.5 overflow-x-auto">
          {images.map((src, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setSelected(idx)}
              className={cn(
                'h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-colors cursor-pointer',
                selected === idx ? 'border-indigo-600' : 'border-slate-200 opacity-75 hover:opacity-100'
              )}
            >
              <img src={src} alt={`${name} ${idx + 1}`} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function ProductCard({ product, onNotifyMe, onQuickView }) {
  const pct = calculateDiscountPercentage(product.regularPrice, product.discountPrice);
  const effectivePrice = getEffectivePrice(product);

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[var(--bm-shadow-card)] transition-all hover:shadow-md">
      <Link to={`/products/${product.id}`} className="relative block aspect-[5/4] overflow-hidden bg-slate-50">
        <img
          src={product.images?.[0]}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-103"
        />
        {pct > 0 ? (
          <span className="absolute left-2.5 top-2.5 rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white shadow-xs">
            -{pct}%
          </span>
        ) : null}
        <WishlistButton product={product} className="absolute right-2.5 top-2.5" />
      </Link>

      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <span className="truncate font-medium text-indigo-600">{product.categoryName}</span>
          <StockStatus stock={product.stock} />
        </div>

        <Link
          to={`/products/${product.id}`}
          className="mt-1.5 line-clamp-2 text-sm font-semibold text-slate-900 hover:text-indigo-600 transition-colors"
        >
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
            {pct > 0 ? (
              <span className="text-xs text-slate-400 line-through">
                {formatBDT(product.regularPrice)}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5">
            <AddToCartButton product={product} onNotifyMe={onNotifyMe} />
            {onQuickView ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onQuickView(product)}
                className="shrink-0 px-2.5"
              >
                View
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductGrid({ products = [], onNotifyMe, onQuickView, cols = 4 }) {
  const colClass =
    cols === 3
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4';
  return (
    <div className={cn('grid gap-4', colClass)}>
      {products.map((p) => (
        <ProductCard
          key={p.id}
          product={p}
          onNotifyMe={onNotifyMe}
          onQuickView={onQuickView}
        />
      ))}
    </div>
  );
}

export function VendorCard({ vendor }) {
  return (
    <Link
      to={`/vendors/${vendor.id}`}
      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-[var(--bm-shadow-card)] transition-all hover:border-indigo-200 hover:shadow-md"
    >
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
    </Link>
  );
}

export function CategoryCard({ category }) {
  return (
    <Link
      to={`/categories/${category.id}`}
      className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-[var(--bm-shadow-card)] transition-all hover:border-indigo-300 hover:shadow-md"
    >
      <div>
        <div
          className="flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold"
          style={{ backgroundColor: category.bg || '#eef2ff', color: category.color || '#4f46e5' }}
        >
          {category.name.slice(0, 2).toUpperCase()}
        </div>
        <h3 className="mt-3 text-sm font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
          {category.name}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs text-slate-500">{category.description}</p>
      </div>
      <div className="mt-3 text-xs font-medium text-slate-600">
        {category.productCount ?? 0} items
      </div>
    </Link>
  );
}
