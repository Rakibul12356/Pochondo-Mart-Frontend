import { Outlet } from 'react-router-dom';
import { PublicNavbar } from '@/components/ecommerce/PublicNavbar';
import { PublicFooter } from '@/components/ecommerce/PublicFooter';
export const PublicLayout = () => {
  return <div className="flex min-h-screen flex-col bg-slate-50">
      <PublicNavbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>;
};
export default PublicLayout;
