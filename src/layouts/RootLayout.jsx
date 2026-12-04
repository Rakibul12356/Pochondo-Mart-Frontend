import { Outlet } from 'react-router-dom';
import { CartDrawer } from '@/components/ecommerce/CartDrawer';
export const RootLayout = () => {
  return <>
      <Outlet />
      <CartDrawer />
    </>;
};
export default RootLayout;
