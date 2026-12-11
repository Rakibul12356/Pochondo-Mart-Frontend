import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { CartDrawer } from '@/components/ecommerce/CartDrawer';

export const RootLayout = () => {
  const { pathname, search } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, search]);

  return (
    <>
      <Outlet />
      <CartDrawer />
    </>
  );
};

export default RootLayout;
