import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { getEffectivePrice } from '@/utils/formatters';
import { roundMoney } from '@/utils/businessLogic';

const CART_STORAGE_KEY = 'bm_cart_v1';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage error
    }
  }, [items]);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);
  const toggleCart = useCallback(() => setIsCartOpen((v) => !v), []);

  const addToCart = useCallback((product, quantity = 1, variant = null) => {
    if (!product || product.stock <= 0) {
      toast.error('This product is currently out of stock.');
      return;
    }
    const chosenVariant = variant || product.variants?.[0] || 'Standard';
    setItems((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && i.variant === chosenVariant
      );
      if (idx !== -1) {
        const nextQty = Math.min(product.stock, prev[idx].quantity + quantity);
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: nextQty, stock: product.stock };
        return copy;
      } 
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          image: product.images?.[0],
          regularPrice: product.regularPrice,
          discountPrice: product.discountPrice,
          unitPrice: getEffectivePrice(product),
          quantity: Math.min(product.stock, quantity),
          stock: product.stock,
          variant: chosenVariant,
          vendorId: product.vendorId,
          ownerType: product.ownerType,
          vendorName: product.vendorName || 'Pochondo Official',
          categoryId: product.categoryId,
          categoryName: product.categoryName,
        },
      ];
    });
    toast.success(`${product.name} added to cart`);
  }, []);

  const updateQuantity = useCallback((productId, variant, nextQuantity) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId && item.variant === variant) {
            const clamped = Math.max(0, Math.min(item.stock || 99, Number(nextQuantity)));
            return { ...item, quantity: clamped };
          }
          return item;
        })
        .filter((i) => i.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((productId, variant) => {
    setItems((prev) =>
      prev.filter((i) => !(i.productId === productId && i.variant === variant))
    );
    toast.success('Removed item from cart');
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalCount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => roundMoney(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0)),
    [items]
  );

  const vendorGroups = useMemo(() => {
    const map = {};
    items.forEach((item) => {
      const key = item.ownerType === 'PLATFORM' ? 'PLATFORM' : item.vendorId;
      if (!map[key]) {
        map[key] = {
          sellerKey: key,
          sellerName: item.vendorName || 'Pochondo Official',
          ownerType: item.ownerType,
          items: [],
          subtotal: 0,
        };
      }
      map[key].items.push(item);
      map[key].subtotal = roundMoney(map[key].subtotal + item.unitPrice * item.quantity);
    });
    return Object.values(map);
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotal,
        vendorGroups,
        isCartOpen,
        openCart,
        closeCart,
        toggleCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
