import { createContext, useContext, useMemo, useState } from 'react';
import { getEffectivePrice } from '@/utils/formatters';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState([]);

  const addItem = (product, quantity = 1, variant = null) => {
    setItems((prev) => {
      const key = `${product.id}-${variant || 'default'}`;
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key ? { ...i, quantity: i.quantity + quantity } : i,
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          image: product.images?.[0],
          unitPrice: getEffectivePrice(product),
          quantity,
          variant: variant || product.variants?.[0] || 'Standard',
          vendorId: product.vendorId,
          ownerType: product.ownerType,
          sellerName: product.vendorName || 'Seller',
        },
      ];
    });
  };

  const updateQty = (key, quantity) => {
    setItems((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, quantity: Math.max(0, quantity) } : i))
        .filter((i) => i.quantity > 0),
    );
  };

  const removeItem = (key) => setItems((prev) => prev.filter((i) => i.key !== key));
  const clearCart = () => setItems([]);

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    [items],
  );

  const vendorGroups = useMemo(() => {
    const map = {};
    items.forEach((i) => {
      const sellerKey = i.ownerType === 'PLATFORM' ? 'PLATFORM' : i.vendorId || 'UNKNOWN';
      if (!map[sellerKey]) {
        map[sellerKey] = {
          sellerKey,
          sellerName: i.sellerName,
          items: [],
        };
      }
      map[sellerKey].items.push(i);
    });
    return Object.values(map);
  }, [items]);

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        subtotal,
        vendorGroups,
        itemCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
