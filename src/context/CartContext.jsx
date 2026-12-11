import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { ROLES } from '@/constants/roles';
import { getEffectivePrice } from '@/utils/formatters';
import { roundMoney } from '@/utils/businessLogic';
import { promptCustomerLogin } from '@/utils/swal';
const CART_STORAGE_KEY = 'bm_cart_v1';
const CartContext = createContext(null);
export const CartProvider = ({
  children
}) => {
  const {
    user,
    isAuthenticated
  } = useAuth();
  const isCustomer = Boolean(isAuthenticated && user?.role === ROLES.CUSTOMER);
  const storageKey = isCustomer && user?.id ? `${CART_STORAGE_KEY}_${user.id}` : null;
  const [cartState, setCartState] = useState({
    key: null,
    items: []
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  useEffect(() => {
    if (!storageKey) {
      setCartState({
        key: null,
        items: []
      });
      return;
    }
    try {
      const raw = localStorage.getItem(storageKey);
      setCartState({
        key: storageKey,
        items: raw ? JSON.parse(raw) : []
      });
    } catch {
      setCartState({
        key: storageKey,
        items: []
      });
    }
  }, [storageKey]);
  useEffect(() => {
    if (!cartState.key) return;
    try {
      localStorage.setItem(cartState.key, JSON.stringify(cartState.items));
    } catch {
      // Ignore storage error
    }
  }, [cartState]);
  const items = isCustomer ? cartState.items : [];
  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);
  const toggleCart = useCallback(() => setIsCartOpen(v => !v), []);
  const addToCart = useCallback((product, quantity = 1, variant = null) => {
    if (!isCustomer) {
      promptCustomerLogin().then(confirmed => {
        if (confirmed) {
          window.location.assign('/login');
        }
      });
      return false;
    }
    if (!product || product.stock <= 0) {
      toast.error('This product is currently out of stock.');
      return false;
    }
    const chosenVariant = variant || product.variants?.[0] || 'Standard';
    setCartState(prev => {
      const idx = prev.items.findIndex(i => i.productId === product.id && i.variant === chosenVariant);
      if (idx !== -1) {
        const nextQty = Math.min(product.stock, prev.items[idx].quantity + quantity);
        const copy = [...prev.items];
        copy[idx] = {
          ...copy[idx],
          quantity: nextQty,
          stock: product.stock
        };
        return {
          ...prev,
          items: copy
        };
      }
      return {
        ...prev,
        items: [...prev.items, {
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
          categoryName: product.categoryName
        }]
      };
    });
    toast.success(`${product.name} added to cart`);
    return true;
  }, [isCustomer]);
  const updateQuantity = useCallback((productId, variant, nextQuantity) => {
    if (!isCustomer) return;
    setCartState(prev => ({
      ...prev,
      items: prev.items.map(item => {
        if (item.productId === productId && item.variant === variant) {
          const clamped = Math.max(0, Math.min(item.stock || 99, Number(nextQuantity)));
          return {
            ...item,
            quantity: clamped
          };
        }
        return item;
      }).filter(i => i.quantity > 0)
    }));
  }, [isCustomer]);
  const removeFromCart = useCallback((productId, variant) => {
    if (!isCustomer) return;
    setCartState(prev => ({
      ...prev,
      items: prev.items.filter(i => !(i.productId === productId && i.variant === variant))
    }));
    toast.success('Removed item from cart');
  }, [isCustomer]);
  const clearCart = useCallback(() => {
    if (!isCustomer) return;
    setCartState(prev => ({
      ...prev,
      items: []
    }));
  }, [isCustomer]);
  const totalCount = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);
  const subtotal = useMemo(() => roundMoney(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0)), [items]);
  const vendorGroups = useMemo(() => {
    const map = {};
    items.forEach(item => {
      const key = item.ownerType === 'PLATFORM' ? 'PLATFORM' : item.vendorId;
      if (!map[key]) {
        map[key] = {
          sellerKey: key,
          sellerName: item.vendorName || 'Pochondo Official',
          ownerType: item.ownerType,
          items: [],
          subtotal: 0
        };
      }
      map[key].items.push(item);
      map[key].subtotal = roundMoney(map[key].subtotal + item.unitPrice * item.quantity);
    });
    return Object.values(map);
  }, [items]);
  return <CartContext.Provider value={{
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
    clearCart
  }}>
      {children}
    </CartContext.Provider>;
};
export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
};
