import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  ChevronDown,
  ChevronUp,
  Heart,
  LayoutGrid,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { MainContainer } from "@/components/common/MainContainer";
import { BrandLogo } from "@/components/common/BrandLogo";
import { Button } from "@/components/common/Button";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { categoryApi } from "@/features/categories/category.api";
import { notificationApi } from "@/features/notifications/notification.api";
import { queryKeys } from "@/api/queryKeys";
import { ROLE_HOME_ROUTES, ROLES } from "@/constants/roles";
import { confirmAction } from "@/utils/swal";
import { cn } from "@/utils/cn";

const DRAWER_MS = 280;

const OFFER_RAIL_ITEMS = [
  "Free shipping over ৳5,000 nationwide",
  "Flash deals on Electronics & Gadgets this week",
  "Verified vendors across Dhaka, Chattogram, Tangail, Rajshahi & Sylhet",
  "New arrivals: Tangail sarees, Sylhet tea & home essentials",
  "COD available on selected products",
  "Sell on Pochondo — grow your store with us",
];

export const PublicNavbar = ({ showCategoryBar = true } = {}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);
  const [drawerMounted, setDrawerMounted] = useState(false);
  const [drawerEntered, setDrawerEntered] = useState(false);
  const navigate = useNavigate();
  const { user, isAuthenticated, role, logout } = useAuth();
  const { totalCount: cartCount, openCart } = useCart();
  const { count: wishlistCount } = useWishlist();
  const isCustomer = isAuthenticated && role === ROLES.CUSTOMER;
  const { data: categories = [] } = useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: categoryApi.getAll,
  });
  const { data: notifications = [] } = useQuery({
    queryKey: queryKeys.notifications.all(user?.id),
    queryFn: () => notificationApi.getForUser(user.id),
    enabled: Boolean(isCustomer && user?.id),
  });
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    if (!accountOpen) return undefined;
    const handleOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setAccountOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [accountOpen]);
  useEffect(() => {
    if (mobileOpen) {
      setDrawerMounted(true);
      const frame = requestAnimationFrame(() => {
        requestAnimationFrame(() => setDrawerEntered(true));
      });
      return () => cancelAnimationFrame(frame);
    }
    setDrawerEntered(false);
    const timeout = setTimeout(() => setDrawerMounted(false), DRAWER_MS);
    return () => clearTimeout(timeout);
  }, [mobileOpen]);
  useEffect(() => {
    if (!drawerMounted) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [drawerMounted]);
  const closeMobileMenu = () => setMobileOpen(false);
  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    closeMobileMenu();
    navigate(
      trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/products",
    );
  };
  const handleLogout = async () => {
    const ok = await confirmAction({
      title: "Sign out?",
      text: "Do you want to sign out of your account?",
      confirmText: "Sign Out",
      icon: "question",
    });
    if (ok) {
      logout();
      navigate("/");
    }
  };
  const mobileDrawer =
    drawerMounted && typeof document !== "undefined"
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] lg:hidden"
            role="dialog"
            aria-modal="true"
          >
            <button
              type="button"
              aria-label="Close menu"
              className={cn(
                "absolute inset-0 cursor-pointer bg-slate-900/50 transition-opacity ease-out",
                drawerEntered ? "opacity-100" : "opacity-0",
              )}
              style={{
                transitionDuration: `${DRAWER_MS}ms`,
              }}
              onClick={closeMobileMenu}
            />
            <div
              className={cn(
                "absolute inset-y-0 left-0 z-10 flex h-full w-[min(20rem,85vw)] flex-col bg-white shadow-2xl transition-transform ease-out will-change-transform",
                drawerEntered ? "translate-x-0" : "-translate-x-full",
              )}
              style={{
                transitionDuration: `${DRAWER_MS}ms`,
              }}
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <BrandLogo size="sm" />
                <button
                  type="button"
                  onClick={closeMobileMenu}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-4">
                <form onSubmit={handleSearch} className="flex gap-1.5">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search marketplace..."
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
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
                    onClick={closeMobileMenu}
                    className="block rounded-lg px-2 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    All Products
                  </Link>
                  {categories.map((c) => (
                    <Link
                      key={c.id}
                      to={`/categories/${c.id}`}
                      onClick={closeMobileMenu}
                      className="block rounded-lg px-2 py-2 text-sm text-slate-600 hover:bg-slate-50"
                    >
                      <span className="font-medium text-slate-700">{c.name}</span>
                    </Link>
                  ))}
                </div>

                <div className="mt-6 space-y-1 border-t border-slate-100 pt-4">
                  <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Account
                  </p>
                  {isCustomer ? (
                    <>
                      <Link
                        to="/customer/orders"
                        onClick={closeMobileMenu}
                        className="block rounded-lg px-2 py-2 text-sm text-slate-600 hover:bg-slate-50"
                      >
                        My Orders
                      </Link>
                      <Link
                        to="/customer/notifications"
                        onClick={closeMobileMenu}
                        className="flex items-center justify-between rounded-lg px-2 py-2 text-sm text-slate-600 hover:bg-slate-50"
                      >
                        <span>Notifications</span>
                        {unreadCount > 0 ? (
                          <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {unreadCount}
                          </span>
                        ) : null}
                      </Link>
                    </>
                  ) : null}
                  <Link
                    to="/register/vendor"
                    onClick={closeMobileMenu}
                    className="block rounded-lg px-2 py-2 text-sm text-slate-600 hover:bg-slate-50"
                  >
                    Sell on Pochondo
                  </Link>
                  <Link
                    to="/faq"
                    onClick={closeMobileMenu}
                    className="block rounded-lg px-2 py-2 text-sm text-slate-600 hover:bg-slate-50"
                  >
                    Help & FAQ
                  </Link>
                </div>

                <div className="mt-auto space-y-2 border-t border-slate-100 pt-4">
                  {isAuthenticated ? (
                    <>
                      <Button
                        className="w-full"
                        onClick={() => {
                          closeMobileMenu();
                          navigate(ROLE_HOME_ROUTES[role] || "/");
                        }}
                      >
                        Go to Dashboard
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={handleLogout}
                      >
                        Sign Out
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        className="w-full"
                        onClick={() => {
                          closeMobileMenu();
                          navigate("/login");
                        }}
                      >
                        Login
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => {
                          closeMobileMenu();
                          navigate("/register/customer");
                        }}
                      >
                        Create Account
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        {/* Full-width scrolling offer rail */}
        <div className="w-full border-b border-slate-100 bg-slate-900 text-[11px] text-slate-200">
          <div className="flex w-full items-center">
            <div className="min-w-0 flex-1 overflow-hidden py-1.5">
              <div className="offer-rail-track" aria-hidden="true">
                {[0, 1].map((copy) => (
                  <div key={copy} className="flex shrink-0 items-center">
                    {OFFER_RAIL_ITEMS.map((offer) => (
                      <span
                        key={`${copy}-${offer}`}
                        className="inline-flex items-center whitespace-nowrap px-6"
                      >
                        <span className="mr-6 text-indigo-300" aria-hidden="true">
                          •
                        </span>
                        {offer}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
              <p className="sr-only">
                {OFFER_RAIL_ITEMS.join('. ')}
              </p>
            </div>
            <div className="hidden sm:flex shrink-0 items-center gap-4 border-l border-slate-700/80 bg-slate-900 px-4 py-1.5">
              <Link
                to="/register/vendor"
                className="whitespace-nowrap hover:text-white transition-colors"
              >
                Sell on Pochondo
              </Link>
              <Link
                to="/faq"
                className="whitespace-nowrap hover:text-white transition-colors"
              >
                Help & FAQ
              </Link>
            </div>
          </div>
        </div>

        {/* Main header */}
        <MainContainer className="flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-4">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link to="/" className="flex min-w-0 items-center shrink">
              <BrandLogo size="sm" className="sm:hidden" />
              <BrandLogo
                size="md"
                showTagline
                className="hidden sm:inline-flex"
              />
            </Link>
          </div>

          {/* Search */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 max-w-xl"
          >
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
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {isAuthenticated ? (
              <div className="hidden sm:flex items-center gap-1.5">
                {/* Account Dropdown */}
                <div ref={accountRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setAccountOpen((prev) => !prev)}
                    aria-expanded={accountOpen}
                    aria-haspopup="menu"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                  >
                    <User className="h-4 w-4 text-slate-600" />
                    <span>Account</span>
                    {accountOpen ? (
                      <ChevronUp className="h-3.5 w-3.5 text-slate-500" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                    )}
                  </button>

                  {accountOpen ? (
                    <div
                      role="menu"
                      className="absolute right-0 z-50 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountOpen(false);
                          navigate(ROLE_HOME_ROUTES[role] || "/");
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-indigo-600 cursor-pointer"
                      >
                        <LayoutGrid className="h-4 w-4 text-slate-500" />
                        <span>Dashboard</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountOpen(false);
                          handleLogout();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <LogOut className="h-4 w-4 text-slate-500" />
                        <span>Log out</span>
                      </button>
                    </div>
                  ) : null}
                </div>

                {/* Customer-only Orders & Notifications */}
                {isCustomer ? (
                  <>
                    <Link
                      to="/customer/orders"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                    >
                      <Package className="h-4 w-4 text-slate-600" />
                      <span>Orders</span>
                    </Link>

                    <Link
                      to="/customer/notifications"
                      className="relative inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                      aria-label="Notifications"
                    >
                      <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
                      {unreadCount > 0 ? (
                        <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                          {unreadCount}
                        </span>
                      ) : null}
                    </Link>
                  </>
                ) : null}
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2 mr-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/login")}
                >
                  Login
                </Button>
                <Button
                  size="sm"
                  onClick={() => navigate("/register/customer")}
                >
                  Register
                </Button>
              </div>
            )}

            {isCustomer ? (
              <Link
                to="/customer/notifications"
                className="relative inline-flex sm:hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                ) : null}
              </Link>
            ) : null}

            <Link
              to={isCustomer ? "/customer/wishlist" : "/products"}
              className="relative inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Wishlist"
            >
              <Heart className="h-4 w-4 sm:h-5 sm:w-5" />
              {wishlistCount > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {wishlistCount}
                </span>
              ) : null}
            </Link>

            <button
              type="button"
              onClick={openCart}
              className="relative inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              aria-label="Shopping Cart"
            >
              <ShoppingCart className="h-4 w-4 sm:h-5 sm:w-5" />
              {cartCount > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              ) : null}
            </button>
          </div>
        </MainContainer>

        {/* Category nav bar */}
        {showCategoryBar ? (
          <div className="hidden lg:block border-t border-slate-100 bg-slate-50/70">
            <MainContainer className="flex items-center gap-6 overflow-x-auto py-2 text-xs font-medium text-slate-600">
              <NavLink
                to="/products"
                className={({ isActive }) =>
                  cn(
                    "whitespace-nowrap hover:text-indigo-600",
                    isActive && "text-indigo-600 font-semibold",
                  )
                }
              >
                All Products
              </NavLink>
              {categories.map((cat) => (
                <NavLink
                  key={cat.id}
                  to={`/categories/${cat.id}`}
                  title={cat.name}
                  className={({ isActive }) =>
                    cn(
                      "whitespace-nowrap hover:text-indigo-600",
                      isActive && "text-indigo-600 font-semibold",
                    )
                  }
                >
                  {cat.name}
                </NavLink>
              ))}
            </MainContainer>
          </div>
        ) : null}
      </header>

      {mobileDrawer}
    </>
  );
};
