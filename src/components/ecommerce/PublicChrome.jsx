import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  ShoppingCart,
  Store,
  User,
  X,
} from 'lucide-react';
import { MainContainer } from '@/components/common/MainContainer';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { categoryApi } from '@/features/categories/category.api';
import { queryKeys } from '@/api/queryKeys';
import { ROLE_HOME_ROUTES } from '@/constants/roles';
import { confirmAction } from '@/utils/swal';
import { cn } from '@/utils/cn';

export function PublicNavbar() {
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const { user, isAuthenticated, role, logout } = useAuth();
  const { totalCount: cartCount } = useCart();
  const { count: wishlistCount } = useWishlist();

  const { data: categories = [] } = useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: categoryApi.getAll,
  });

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileOpen(false);
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/products');
  };

  const handleLogout = async () => {
    const ok = await confirmAction({
      title: 'Sign out?',
      text: 'Do you want to sign out of your account?',
      confirmText: 'Sign Out',
      icon: 'question',
    });
    if (ok) {
      logout();
      navigate('/');
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      {/* Top utility bar */}
      <div className="border-b border-slate-100 bg-slate-900 py-1.5 text-[11px] text-slate-200">
        <MainContainer className="flex items-center justify-between gap-4">
          <p className="truncate">
            Nationwide delivery across Dhaka, Chattogram, Tangail, Rajshahi & Sylhet • Free shipping over ৳5,000
          </p>
          <div className="hidden sm:flex items-center gap-4 shrink-0">
            <Link to="/register/vendor" className="hover:text-white transition-colors">
              Sell on BanglaMart
            </Link>
            <Link to="/faq" className="hover:text-white transition-colors">
              Help & FAQ
            </Link>
          </div>
        </MainContainer>
      </div>

      {/* Main header */}
      <MainContainer className="flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                Bangla<span className="text-indigo-600">Mart</span>
              </span>
            </div>
          </Link>
        </div>

        {/* Search */}
        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-xl">
          <div className="relative flex w-full">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, brands, or vendor stores..."
              className="w-full rounded-l-lg border border-slate-300 bg-slate-50/60 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-r-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Search className="h-4 w-4" />
              <span>Search</span>
            </button>
          </div>
        </form>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Link
            to={isAuthenticated ? '/customer/wishlist' : '/products'}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            aria-label="Wishlist"
          >
            <Heart className="h-5 w-5" />
            {wishlistCount > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                {wishlistCount}
              </span>
            ) : null}
          </Link>

          <Link
            to="/cart"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            aria-label="Shopping Cart"
          >
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            ) : null}
          </Link>

          {isAuthenticated ? (
            <div className="hidden sm:flex items-center gap-2 ml-1">
              <Button
                variant="outline"
                size="sm"
                leftIcon={LayoutDashboard}
                onClick={() => navigate(ROLE_HOME_ROUTES[role] || '/')}
              >
                {user?.name?.split(' ')[0]}
              </Button>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2 ml-1">
              <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
                Login
              </Button>
              <Button size="sm" onClick={() => navigate('/register/customer')}>
                Register
              </Button>
            </div>
          )}
        </div>
      </MainContainer>

      {/* Category nav bar */}
      <div className="hidden lg:block border-t border-slate-100 bg-slate-50/70">
        <MainContainer className="flex items-center gap-6 overflow-x-auto py-2 text-xs font-medium text-slate-600">
          <NavLink
            to="/products"
            className={({ isActive }) =>
              cn('whitespace-nowrap hover:text-indigo-600', isActive && 'text-indigo-600 font-semibold')
            }
          >
            All Products
          </NavLink>
          {categories.slice(0, 8).map((cat) => (
            <NavLink
              key={cat.id}
              to={`/categories/${cat.id}`}
              className={({ isActive }) =>
                cn('whitespace-nowrap hover:text-indigo-600', isActive && 'text-indigo-600 font-semibold')
              }
            >
              {cat.name}
            </NavLink>
          ))}
        </MainContainer>
      </div>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-white p-5 shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <span className="text-base font-bold text-slate-900">BanglaMart Menu</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSearch} className="mt-4 flex gap-1.5">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search marketplace..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <Button type="submit" size="sm">
                Go
              </Button>
            </form>

            <div className="mt-5 space-y-1">
              <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Browse
              </p>
              <Link
                to="/products"
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-2 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                All Products
              </Link>
              {categories.map((c) => (
                <Link
                  key={c.id}
                  to={`/categories/${c.id}`}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-lg px-2 py-2 text-sm text-slate-600 hover:bg-slate-50"
                >
                  {c.name}
                </Link>
              ))}
            </div>

            <div className="mt-auto border-t border-slate-100 pt-4 space-y-2">
              {isAuthenticated ? (
                <>
                  <Button
                    className="w-full"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate(ROLE_HOME_ROUTES[role] || '/');
                    }}
                  >
                    Go to Dashboard
                  </Button>
                  <Button variant="outline" className="w-full" onClick={handleLogout}>
                    Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    className="w-full"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate('/login');
                    }}
                  >
                    Login
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate('/register/customer');
                    }}
                  >
                    Create Account
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <MainContainer className="py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Store className="h-4 w-4" />
              </div>
              <span className="text-base font-bold text-slate-900">BanglaMart</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              Bangladesh’s trusted multi-vendor marketplace connecting verified local merchants and official platform essentials with nationwide delivery.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Marketplace
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li><Link to="/products" className="hover:text-indigo-600">All Products</Link></li>
              <li><Link to="/cart" className="hover:text-indigo-600">Shopping Cart</Link></li>
              <li><Link to="/register/vendor" className="hover:text-indigo-600">Become a Vendor</Link></li>
              <li><Link to="/login" className="hover:text-indigo-600">Demo Accounts Login</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Company & Help
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li><Link to="/about" className="hover:text-indigo-600">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-indigo-600">Contact Us</Link></li>
              <li><Link to="/faq" className="hover:text-indigo-600">Frequently Asked Questions</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Legal & Support
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li><Link to="/privacy-policy" className="hover:text-indigo-600">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-indigo-600">Terms & Conditions</Link></li>
              <li className="text-slate-500 pt-1">Dhaka HQ: Banani Road 11, Dhaka 1213</li>
              <li className="text-slate-500">Support: +880 9612-004455</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} BanglaMart Marketplace. All rights reserved.</p>
          <p>Currency: Bangladeshi Taka (৳ BDT)</p>
        </div>
      </MainContainer>
    </footer>
  );
}

export function CustomerNavbar({ unreadCount = 0 }) {
  const [mobileMenu, setMobileMenu] = useState(false);
  const { user, logout } = useAuth();
  const { totalCount: cartCount } = useCart();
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

          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Store className="h-4 w-4" />
            </div>
            <span className="text-base font-bold text-slate-900">BanglaMart</span>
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

          <Link
            to="/cart"
            className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
            aria-label="Cart"
          >
            <ShoppingCart className="h-4 w-4" />
            {cartCount > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            ) : null}
          </Link>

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
