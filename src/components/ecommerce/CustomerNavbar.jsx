import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  LogOut,
  Menu,
  ShoppingBag,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { MainContainer } from '@/components/common/MainContainer';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { confirmAction } from '@/utils/swal';
import { cn } from '@/utils/cn';

export function CustomerNavbar({ unreadCount = 0 }) {
  const [mobileMenu, setMobileMenu] = useState(false);
  const { user, logout } = useAuth();
  const { totalCount: cartCount, openCart } = useCart();
  const navigate = useNavigate();

  const links = [
    { to: '/customer', label: 'Overview', end: true },
    { to: '/customer/orders', label: 'My Orders' },
    { to: '/customer/wishlist', label: 'Wishlist' },
    { to: '/customer/reviews', label: 'Reviews' },
    { to: '/customer/addresses', label: 'Addresses' },
    { to: '/customer/stock-alerts', label: 'Stock Alerts' },
    { to: '/customer/reports', label: 'Support' },
    { to: '/customer/profile', label: 'Profile' },
  ];

  const handleLogout = async () => {
    const ok = await confirmAction({
      title: 'Sign out?',
      text: 'Return to marketplace login?',
      confirmText: 'Sign Out',
      icon: 'question',
    });
    if (ok) {
      logout();
      navigate('/login');
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm no-print">
      <MainContainer className="flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenu((v) => !v)}
            aria-label="Toggle customer menu"
            className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden cursor-pointer"
          >
            {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link to="/" className="flex items-center shrink-0">
            <BrandLogo size="sm" />
          </Link>
        </div>

        {/* Clean top navigation bar for Customer (no permanent desktop sidebar) */}
        <nav className="hidden lg:flex items-center gap-1">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                )
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/products"
            className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Shop</span>
          </Link>

          <button
            type="button"
            onClick={openCart}
            className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 cursor-pointer"
            aria-label="Cart"
          >
            <ShoppingCart className="h-4 w-4" />
            {cartCount > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            ) : null}
          </button>

          <Link
            to="/customer/notifications"
            className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            ) : null}
          </Link>

          <div className="hidden sm:flex items-center gap-2 pl-1">
            <Link
              to="/customer/profile"
              className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-800"
            >
              <User className="h-3.5 w-3.5" />
              <span>{user?.name?.split(' ')[0]}</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </MainContainer>

      {mobileMenu ? (
        <div className="border-t border-slate-100 bg-white px-4 py-3 lg:hidden">
          <div className="grid grid-cols-2 gap-1.5">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                onClick={() => setMobileMenu(false)}
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-3 py-2 text-xs font-medium',
                    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-50'
                  )
                }
              >
                {l.label}
              </NavLink>
            ))}
            <NavLink
              to="/customer/change-password"
              onClick={() => setMobileMenu(false)}
              className="rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Change Password
            </NavLink>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
