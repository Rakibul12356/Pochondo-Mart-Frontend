import { useEffect, useState } from 'react';
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Store,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/common/Badge';
import { BrandLogo } from '@/components/common/BrandLogo';
import { confirmAction, showSuccessAlert } from '@/utils/swal';
import { cn } from '@/utils/cn';
import { ROLE_LABELS } from '@/constants/roles';

const SIDEBAR_STORAGE_KEY = 'bm_sidebar_collapsed';

export function DashboardSidebar({
  brandTitle = 'Pochondo',
  roleLabel,
  navItems = [],
  collapsed = false,
  onToggleCollapse,
  onItemClick,
}) {
  const isMainPlatformBrand = brandTitle === 'Pochondo';
  return (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div
        className={cn(
          'flex h-16 items-center border-b border-slate-100',
          collapsed ? 'justify-center px-2' : 'justify-between gap-2.5 px-4'
        )}
      >
        {isMainPlatformBrand ? (
          <div className={cn('flex items-center min-w-0', collapsed && 'justify-center')}>
            {collapsed ? (
              <BrandLogo variant="mark" />
            ) : (
              <div>
                <BrandLogo imgClassName="h-7 w-auto" />
                <p className="text-[10px] font-medium text-indigo-600 truncate mt-0.5">{roleLabel}</p>
              </div>
            )}
          </div>
        ) : (
          <div className={cn('flex items-center gap-2.5 min-w-0', collapsed && 'justify-center')}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Store className="h-5 w-5" />
            </div>
            {!collapsed ? (
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">{brandTitle}</p>
                <p className="text-[11px] font-medium text-indigo-600 truncate">{roleLabel}</p>
              </div>
            ) : null}
          </div>
        )}

        {onToggleCollapse && !collapsed ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            className="hidden lg:inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            title={collapsed ? item.label : undefined}
            onClick={onItemClick}
            className={({ isActive }) =>
              cn(
                'flex items-center rounded-lg py-2.5 text-sm font-medium transition-colors',
                collapsed ? 'justify-center px-2' : 'justify-between gap-2.5 px-3',
                isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              )
            }
          >
            <span className={cn('flex items-center min-w-0', !collapsed && 'gap-2.5')}>
              {item.icon ? <item.icon className="h-4 w-4 shrink-0" /> : null}
              {!collapsed ? <span className="truncate">{item.label}</span> : null}
            </span>
            {!collapsed && item.badge ? (
              <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                {item.badge}
              </span>
            ) : null}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-2.5 space-y-2">
        {onToggleCollapse && collapsed ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Expand sidebar"
            aria-label="Expand sidebar"
            className="hidden lg:flex w-full items-center justify-center rounded-lg border border-slate-200 bg-white py-2 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : null}
        <Link
          to="/"
          title={collapsed ? 'Visit Storefront' : undefined}
          className={cn(
            'flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors',
            collapsed ? 'px-2' : 'gap-2 px-3'
          )}
        >
          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          {!collapsed ? <span>Visit Storefront</span> : null}
        </Link>
      </div>
    </div>
  );
}

export function MobileSidebar({ open, onClose, brandTitle, roleLabel, navItems }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="fixed inset-0 bg-slate-900/50" onClick={onClose} />
      <div className="relative z-10 h-full w-72 max-w-[85vw] bg-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
        <DashboardSidebar
          brandTitle={brandTitle}
          roleLabel={roleLabel}
          navItems={navItems}
          onItemClick={onClose}
        />
      </div>
    </div>
  );
}

export function DashboardHeader({
  onOpenMobileMenu,
  collapsed = false,
  onToggleCollapse,
  notificationsPath,
  unreadCount = 0,
}) {
  const { user, logout, resetDemoData } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    const ok = await confirmAction({
      title: 'Sign out?',
      text: 'You will be logged out of your dashboard session.',
      confirmText: 'Sign Out',
      icon: 'question',
    });
    if (ok) {
      logout();
      navigate('/login');
    }
  };

  const handleResetDemo = async () => {
    const ok = await confirmAction({
      title: 'Reset Demo Data?',
      text: 'This restores all products, orders, commissions, wallets, and approvals back to the original seed dataset.',
      confirmText: 'Reset Data',
      danger: true,
    });
    if (ok) {
      await resetDemoData();
      await showSuccessAlert('Demo data restored', 'All records have been reset to default.');
      window.location.reload();
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 no-print">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open sidebar"
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>

        {onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-indigo-600 transition-colors cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        ) : null}

        <div className="hidden sm:block">
          <span className="text-xs font-medium text-slate-400">Workspace</span>
          <p className="text-sm font-semibold text-slate-800">
            {ROLE_LABELS[user?.role] || 'Dashboard'} Portal
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleResetDemo}
          title="Reset Demo Data"
          className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Demo</span>
        </button>

        {notificationsPath ? (
          <Link
            to={notificationsPath}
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
        ) : null}

        <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-1.5">
          <Avatar name={user?.name} size="sm" />
          <div className="hidden md:block leading-tight">
            <p className="text-xs font-semibold text-slate-900">{user?.name}</p>
            <p className="text-[11px] text-slate-500">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className="ml-1 rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}

export function DashboardShell({
  brandTitle,
  roleLabel,
  navItems,
  notificationsPath,
  unreadCount = 0,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
    } catch {
      // Ignore storage error
    }
  }, [collapsed]);

  const toggleCollapse = () => setCollapsed((prev) => !prev);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside
        className={cn(
          'hidden lg:block lg:shrink-0 transition-all duration-200',
          collapsed ? 'lg:w-20' : 'lg:w-64'
        )}
      >
        <div className="sticky top-0 h-screen">
          <DashboardSidebar
            brandTitle={brandTitle}
            roleLabel={roleLabel}
            navItems={navItems}
            collapsed={collapsed}
            onToggleCollapse={toggleCollapse}
          />
        </div>
      </aside>

      <MobileSidebar
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        brandTitle={brandTitle}
        roleLabel={roleLabel}
        navItems={navItems}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardHeader
          onOpenMobileMenu={() => setMobileOpen(true)}
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
          notificationsPath={notificationsPath}
          unreadCount={unreadCount}
        />
        <main className="flex-1 p-4 sm:p-6">
          <div className="max-w-container px-0">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
