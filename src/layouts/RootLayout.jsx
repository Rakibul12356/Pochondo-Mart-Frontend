import { Outlet } from 'react-router-dom';
import { CartDrawer } from '@/components/ecommerce/CartDrawer';

export function RootLayout() {
  return (
    <>
      <Outlet />
      <CartDrawer />
    </>
  );
}

export default RootLayout;
