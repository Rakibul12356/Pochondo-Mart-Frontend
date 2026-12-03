import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import { getDb, updateDb } from '@/mocks/mockDb';

const GUEST_WISHLIST_KEY = 'bm_guest_wishlist_v1';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const [wishlistIds, setWishlistIds] = useState([]);

  useEffect(() => {
    if (user?.id) {
      const db = getDb();
      setWishlistIds(db.wishlists?.[user.id] || []);
    } else {
      try {
        const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
        setWishlistIds(raw ? JSON.parse(raw) : []);
      } catch {
        setWishlistIds([]);
      }
    }
  }, [user?.id]);

  const persistWishlist = useCallback(
    (nextIds) => {
      setWishlistIds(nextIds);
      if (user?.id) {
        updateDb((draft) => {
          if (!draft.wishlists) draft.wishlists = {};
          draft.wishlists[user.id] = nextIds;
          return draft;
        });
      } else {
        localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(nextIds));
      }
    },
    [user?.id]
  );

  const isWishlisted = useCallback(
    (productId) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    (productId, productName = 'Product') => {
      const exists = wishlistIds.includes(productId);
      const next = exists
        ? wishlistIds.filter((id) => id !== productId)
        : [productId, ...wishlistIds];
      persistWishlist(next);
      toast.success(
        exists ? `Removed ${productName} from wishlist` : `Saved ${productName} to wishlist`
      );
    },
    [wishlistIds, persistWishlist]
  );

  const removeFromWishlist = useCallback(
    (productId) => {
      persistWishlist(wishlistIds.filter((id) => id !== productId));
    },
    [wishlistIds, persistWishlist]
  );

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        count: wishlistIds.length,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider');
  return ctx;
}
