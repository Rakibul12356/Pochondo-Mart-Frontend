import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { useCart } from '@/context/CartContext';
import { formatBDT } from '@/utils/formatters';
import { cn } from '@/utils/cn';

const DRAWER_MS = 280;

export function CartDrawer() {
  const {
    items,
    vendorGroups,
    subtotal,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();
  const navigate = useNavigate();
  const [mounted, setMounted] = useState(false);
  const [entered, setEntered] = useState(false);

  const shippingFee = subtotal >= 5000 || subtotal === 0 ? 0 : 80;
  const total = subtotal + shippingFee;

  useEffect(() => {
    if (isCartOpen) {
      setMounted(true);
      const frame = requestAnimationFrame(() => {
        requestAnimationFrame(() => setEntered(true));
      });
      return () => cancelAnimationFrame(frame);
    }

    setEntered(false);
    const timeout = setTimeout(() => setMounted(false), DRAWER_MS);
    return () => clearTimeout(timeout);
  }, [isCartOpen]);

  useEffect(() => {
    if (!mounted) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mounted]);

  const goCheckout = () => {
    closeCart();
    navigate('/checkout');
  };

  const goShopping = () => {
    closeCart();
    navigate('/products');
  };

  if (!mounted || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <button
        type="button"
        aria-label="Close cart"
        className={cn(
          'absolute inset-0 cursor-pointer bg-slate-900/50 transition-opacity ease-out',
          entered ? 'opacity-100' : 'opacity-0'
        )}
        style={{ transitionDuration: `${DRAWER_MS}ms` }}
        onClick={closeCart}
      />

      <aside
        className={cn(
          'absolute inset-y-0 right-0 z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl transition-transform ease-out will-change-transform',
          entered ? 'translate-x-0' : 'translate-x-full'
        )}
        style={{ transitionDuration: `${DRAWER_MS}ms` }}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Shopping Cart</h2>
            <p className="text-[11px] text-slate-500">
              {items.length
                ? `${items.length} item(s) • ${vendorGroups.length} seller(s)`
                : 'Your selected marketplace items'}
            </p>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-slate-900">Your cart is empty</p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Browse Pochondo products across electronics, fashion, groceries, and more.
              </p>
              <Button className="mt-5" variant="outline" onClick={goShopping}>
                Start Shopping
              </Button>
            </div>
          ) : (
            <div className="space-y-4 p-4">
              {vendorGroups.map((group) => (
                <div
                  key={group.sellerKey}
                  className="overflow-hidden rounded-xl border border-slate-200"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                      <Store className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                      <span className="truncate">{group.sellerName}</span>
                      <Badge variant={group.ownerType === 'PLATFORM' ? 'primary' : 'neutral'}>
                        {group.ownerType === 'PLATFORM' ? 'Official' : 'Vendor'}
                      </Badge>
                    </div>
                    <span className="shrink-0 text-[11px] font-semibold text-slate-900">
                      {formatBDT(group.subtotal)}
                    </span>
                  </div>

                  <ul className="divide-y divide-slate-100">
                    {group.items.map((item) => (
                      <li
                        key={`${item.productId}-${item.variant}`}
                        className="flex gap-3 p-3"
                      >
                        <Link
                          to={`/products/${item.productId}`}
                          onClick={closeCart}
                          className="shrink-0"
                        >
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-16 w-16 rounded-lg border border-slate-200 object-cover"
                          />
                        </Link>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link
                                to={`/products/${item.productId}`}
                                onClick={closeCart}
                                className="line-clamp-2 text-xs font-semibold text-slate-900 hover:text-indigo-600"
                              >
                                {item.name}
                              </Link>
                              <p className="mt-0.5 text-[11px] text-slate-500">
                                {item.variant} • {formatBDT(item.unitPrice)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.productId, item.variant)}
                              className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                              aria-label="Remove item"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <div className="inline-flex items-center rounded-lg border border-slate-200">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.productId, item.variant, item.quantity - 1)
                                }
                                className="p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                                aria-label="Decrease"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="w-7 text-center text-xs font-semibold">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.productId, item.variant, item.quantity + 1)
                                }
                                className="p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                                aria-label="Increase"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <p className="text-xs font-bold text-slate-900">
                              {formatBDT(item.unitPrice * item.quantity)}
                            </p>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer"
              >
                Clear cart
              </button>
            </div>
          )}
        </div>

        {items.length > 0 ? (
          <div className="border-t border-slate-100 bg-white p-4 space-y-3">
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-medium text-slate-900">{formatBDT(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery</span>
                <span className="font-medium text-slate-900">
                  {shippingFee === 0 ? 'Free' : formatBDT(shippingFee)}
                </span>
              </div>
              {shippingFee > 0 ? (
                <p className="text-[11px] text-indigo-600">
                  Add {formatBDT(5000 - subtotal)} more for free shipping.
                </p>
              ) : null}
              <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-bold text-slate-900">
                <span>Total</span>
                <span>{formatBDT(total)}</span>
              </div>
            </div>

            <Button className="w-full" size="lg" rightIcon={ArrowRight} onClick={goCheckout}>
              Proceed to Checkout
            </Button>
            <Button className="w-full" variant="outline" onClick={goShopping}>
              Continue Shopping
            </Button>
          </div>
        ) : null}
      </aside>
    </div>,
    document.body
  );
}
