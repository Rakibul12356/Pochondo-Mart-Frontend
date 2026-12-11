import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import { ROLES } from '@/constants/roles';
import { getDb, updateDb } from '@/mocks/mockDb';
import { promptCustomerLogin } from '@/utils/swal';
const WishlistContext = createContext(null);
export const WishlistProvider = ({
  children
}) => {
  const {
    user,
    isAuthenticated
  } = useAuth();
  const isCustomer = Boolean(isAuthenticated && user?.role === ROLES.CUSTOMER);
  const [wishlistIds, setWishlistIds] = useState([]);
  useEffect(() => {
    if (isCustomer && user?.id) {
      const db = getDb();
      setWishlistIds(db.wishlists?.[user.id] || []);
    } else {
      setWishlistIds([]);
    }
  }, [isCustomer, user?.id]);
  const persistWishlist = useCallback(nextIds => {
    if (!isCustomer || !user?.id) return;
    setWishlistIds(nextIds);
    updateDb(draft => {
      if (!draft.wishlists) draft.wishlists = {};
      draft.wishlists[user.id] = nextIds;
      return draft;
    });
  }, [isCustomer, user?.id]);
  const isWishlisted = useCallback(productId => isCustomer && wishlistIds.includes(productId), [isCustomer, wishlistIds]);
  const toggleWishlist = useCallback((productId, productName = 'Product') => {
    if (!isCustomer) {
      promptCustomerLogin('Only signed-in customer accounts can add products to the wishlist.').then(confirmed => {
        if (confirmed) {
          window.location.assign('/login');
        }
      });
      return false;
    }
    const exists = wishlistIds.includes(productId);
    const next = exists ? wishlistIds.filter(id => id !== productId) : [productId, ...wishlistIds];
    persistWishlist(next);
    toast.success(exists ? `Removed ${productName} from wishlist` : `Saved ${productName} to wishlist`);
    return true;
  }, [isCustomer, wishlistIds, persistWishlist]);
  const removeFromWishlist = useCallback(productId => {
    if (!isCustomer) return;
    persistWishlist(wishlistIds.filter(id => id !== productId));
  }, [isCustomer, wishlistIds, persistWishlist]);
  return <WishlistContext.Provider value={{
    wishlistIds,
    count: isCustomer ? wishlistIds.length : 0,
    isWishlisted,
    toggleWishlist,
    removeFromWishlist
  }}>
      {children}
    </WishlistContext.Provider>;
};
export const useWishlist = () => {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider');
  return ctx;
};
