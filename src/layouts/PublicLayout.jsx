import { Outlet } from 'react-router-dom';
import { PublicFooter, PublicNavbar } from '@/components/ecommerce/PublicChrome';

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <PublicNavbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}

export default PublicLayout;
