import { createBrowserRouter, Navigate } from 'react-router-dom';
import RootLayout from '@/layouts/RootLayout';
import PublicLayout from '@/layouts/PublicLayout';
import CustomerLayout from '@/layouts/CustomerLayout';
import VendorLayout from '@/layouts/VendorLayout';
import AdminLayout from '@/layouts/AdminLayout';
import SuperAdminLayout from '@/layouts/SuperAdminLayout';
import {
  AdminRoute,
  CustomerRoute,
  PermissionRoute,
  SuperAdminRoute,
  VendorRoute,
} from '@/routes/ProtectedRoute';
import { PERMISSIONS } from '@/constants/permissions';

// Auth & Errors
import { LoginPage } from '@/pages/auth/LoginPage';
import { CustomerRegisterPage, VendorRegisterPage } from '@/pages/auth/RegisterPages';
import { ForgotPasswordPage, ResetPasswordPage } from '@/pages/auth/PasswordPages';
import { AccessDeniedPage, NotFoundPage } from '@/pages/errors/ErrorPages';

// Public Pages
import { HomePage } from '@/pages/public/HomePage';
import { ProductCatalogPage } from '@/pages/public/ProductCatalogPage';
import ProductDetailsPage from '@/pages/public/ProductDetailsPage';
import { VendorStorePage } from '@/pages/public/VendorStorePage';
import { CartPage, CheckoutPage, OrderConfirmationPage } from '@/pages/public/CartAndCheckoutPages';
import { AboutPage, ContactPage, FaqPage, LegalPage } from '@/pages/public/StaticInfoPages';

// Customer Pages
import { CustomerOverviewPage } from '@/pages/customer/CustomerOverviewPage';
import { CustomerOrderDetailPage, CustomerOrdersPage } from '@/pages/customer/CustomerOrdersPages';
import {
  CustomerReturnDetailPage,
  CustomerReturnsPage,
} from '@/pages/customer/CustomerReturnsPages';
import { ReturnDetailPage, ReturnsListPage } from '@/pages/shared/ReturnsManagementPages';
import {
  CustomerAddressesPage,
  CustomerReviewsPage,
  CustomerStockAlertsPage,
  CustomerWishlistPage,
} from '@/pages/customer/CustomerEngagementPages';
import {
  ChangePasswordPage,
  NotificationsPage,
  ProfileSettingsPage,
  SubmitReportsPage,
} from '@/pages/customer/SharedAccountPages';

// Vendor Pages
import { VendorOverviewPage } from '@/pages/vendor/VendorOverviewPage';
import {
  ProductFormPage,
  VendorCategoriesPage,
  VendorDiscountsPage,
  VendorInventoryPage,
  VendorProductsPage,
} from '@/pages/vendor/VendorProductPages';
import { VendorOrderDetailPage, VendorOrdersPage } from '@/pages/vendor/VendorOrderPages';
import {
  VendorTransactionsPage,
  VendorWalletPage,
  VendorWithdrawalsPage,
} from '@/pages/vendor/VendorWalletPages';
import { VendorReviewsPage, VendorStoreSettingsPage } from '@/pages/vendor/VendorStorePages';

// Admin Pages
import { AdminOverviewPage } from '@/pages/admin/AdminOverviewPage';
import { HeroSlidesPage } from '@/pages/admin/HeroSlidesPage';
import { AdminCustomersPage } from '@/pages/admin/AdminCustomersPage';
import { AdminVendorDetailPage, AdminVendorsPage } from '@/pages/admin/AdminVendorsPages';
import {
  AdminCategoriesPage,
  AdminCommissionsPage,
  AdminProductsPage,
} from '@/pages/admin/AdminCatalogPages';
import {
  AdminDisputesPage,
  AdminOrderDetailPage,
  AdminOrdersPage,
  AdminPaymentsPage,
  AdminReportsPage,
  AdminReviewsPage,
  AdminWithdrawalsPage,
} from '@/pages/admin/AdminOperationsPages';

// Super Admin Pages
import { SuperAdminOverviewPage } from '@/pages/super-admin/SuperAdminOverviewPage';
import {
  SuperAdminAdminsPage,
  SuperAdminPermissionsPage,
} from '@/pages/super-admin/SuperAdminAccessPages';
import {
  SuperAdminFinancialOverviewPage,
  SuperAdminTransactionsPage,
  SuperAdminVendorWalletsPage,
} from '@/pages/super-admin/SuperAdminFinancePages';
import {
  PlatformSettingsPage,
  SuperAdminAuditLogsPage,
  SuperAdminCouponsPage,
} from '@/pages/super-admin/SuperAdminGovernancePages';

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/products', element: <ProductCatalogPage mode="all" /> },
      { path: '/products/:productId', element: <ProductDetailsPage /> },
      { path: '/categories/:categoryId', element: <ProductCatalogPage mode="category" /> },
      { path: '/vendors/:vendorId', element: <VendorStorePage /> },
      { path: '/search', element: <ProductCatalogPage mode="search" /> },
      { path: '/cart', element: <CartPage /> },
      { path: '/checkout', element: <CheckoutPage /> },
      { path: '/order-confirmation/:orderId', element: <OrderConfirmationPage /> },
      { path: '/about', element: <AboutPage /> },
      { path: '/contact', element: <ContactPage /> },
      { path: '/faq', element: <FaqPage /> },
      { path: '/privacy-policy', element: <LegalPage type="privacy" /> },
      { path: '/terms', element: <LegalPage type="terms" /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register/customer', element: <CustomerRegisterPage /> },
      { path: '/register/vendor', element: <VendorRegisterPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },
    ],
  },
  {
    path: '/customer',
    element: (
      <CustomerRoute>
        <CustomerLayout />
      </CustomerRoute>
    ),
    children: [
      { index: true, element: <CustomerOverviewPage /> },
      { path: 'account', element: <ProfileSettingsPage /> },
      { path: 'profile', element: <ProfileSettingsPage /> },
      { path: 'orders', element: <CustomerOrdersPage /> },
      { path: 'orders/:orderId', element: <CustomerOrderDetailPage /> },
      { path: 'returns', element: <CustomerReturnsPage /> },
      { path: 'returns/:returnId', element: <CustomerReturnDetailPage /> },
      { path: 'track-order', element: <CustomerOrdersPage /> },
      { path: 'wishlist', element: <CustomerWishlistPage /> },
      { path: 'reviews', element: <CustomerReviewsPage /> },
      { path: 'addresses', element: <CustomerAddressesPage /> },
      { path: 'notifications', element: <NotificationsPage roleTitle="My Notifications" /> },
      { path: 'stock-alerts', element: <CustomerStockAlertsPage /> },
      { path: 'reports', element: <SubmitReportsPage title="Support & Issue Reports" /> },
      { path: 'change-password', element: <ChangePasswordPage /> },
    ],
  },
  {
    path: '/vendor',
    element: (
      <VendorRoute>
        <VendorLayout />
      </VendorRoute>
    ),
    children: [
      { index: true, element: <VendorOverviewPage /> },
      { path: 'store', element: <Navigate to="/vendor/settings" replace /> },
      { path: 'products', element: <VendorProductsPage /> },
      { path: 'products/add', element: <ProductFormPage mode="vendor" /> },
      { path: 'products/edit/:productId', element: <ProductFormPage mode="vendor" /> },
      { path: 'categories', element: <VendorCategoriesPage /> },
      { path: 'inventory', element: <VendorInventoryPage /> },
      { path: 'orders', element: <VendorOrdersPage /> },
      { path: 'orders/:orderId', element: <VendorOrderDetailPage /> },
      { path: 'returns', element: <ReturnsListPage mode="vendor" basePath="/vendor" /> },
      { path: 'returns/:returnId', element: <ReturnDetailPage mode="vendor" basePath="/vendor" /> },
      { path: 'discounts', element: <VendorDiscountsPage /> },
      { path: 'reviews', element: <VendorReviewsPage /> },
      { path: 'reports', element: <SubmitReportsPage title="Vendor Reports to Admin" /> },
      { path: 'wallet', element: <VendorWalletPage /> },
      { path: 'transactions', element: <VendorTransactionsPage /> },
      { path: 'withdrawals', element: <VendorWithdrawalsPage /> },
      { path: 'notifications', element: <NotificationsPage roleTitle="Vendor Notifications" /> },
      { path: 'profile', element: <ProfileSettingsPage /> },
      { path: 'settings', element: <VendorStoreSettingsPage title="Store Settings" /> },
    ],
  },
  {
    path: '/admin',
    element: (
      <AdminRoute>
        <AdminLayout />
      </AdminRoute>
    ),
    children: [
      { index: true, element: <AdminOverviewPage /> },
      {
        path: 'customers',
        element: (
          <PermissionRoute permission={PERMISSIONS.CUSTOMER_VIEW}>
            <AdminCustomersPage />
          </PermissionRoute>
        ),
      },
      {
        path: 'vendors',
        element: (
          <PermissionRoute permission={PERMISSIONS.VENDOR_VIEW}>
            <AdminVendorsPage basePath="/admin" />
          </PermissionRoute>
        ),
      },
      {
        path: 'vendors/:vendorId',
        element: (
          <PermissionRoute permission={PERMISSIONS.VENDOR_VIEW}>
            <AdminVendorDetailPage basePath="/admin" />
          </PermissionRoute>
        ),
      },
      {
        path: 'products',
        element: (
          <PermissionRoute permission={PERMISSIONS.PRODUCT_VIEW}>
            <AdminProductsPage addPath="/admin/products/add" />
          </PermissionRoute>
        ),
      },
      {
        path: 'products/add',
        element: (
          <PermissionRoute permission={PERMISSIONS.PRODUCT_MANAGE}>
            <ProductFormPage mode="admin" />
          </PermissionRoute>
        ),
      },
      {
        path: 'categories',
        element: (
          <PermissionRoute permission={PERMISSIONS.PRODUCT_VIEW}>
            <AdminCategoriesPage />
          </PermissionRoute>
        ),
      },
      {
        path: 'commissions',
        element: (
          <PermissionRoute permission={PERMISSIONS.COMMISSION_VIEW}>
            <AdminCommissionsPage />
          </PermissionRoute>
        ),
      },
      {
        path: 'orders',
        element: (
          <PermissionRoute permission={PERMISSIONS.ORDER_VIEW}>
            <AdminOrdersPage basePath="/admin" />
          </PermissionRoute>
        ),
      },
      {
        path: 'orders/:orderId',
        element: (
          <PermissionRoute permission={PERMISSIONS.ORDER_VIEW}>
            <AdminOrderDetailPage basePath="/admin" />
          </PermissionRoute>
        ),
      },
      {
        path: 'returns',
        element: (
          <PermissionRoute permission={PERMISSIONS.ORDER_VIEW}>
            <ReturnsListPage mode="admin" basePath="/admin" />
          </PermissionRoute>
        ),
      },
      {
        path: 'returns/:returnId',
        element: (
          <PermissionRoute permission={PERMISSIONS.ORDER_VIEW}>
            <ReturnDetailPage mode="admin" basePath="/admin" />
          </PermissionRoute>
        ),
      },
      {
        path: 'disputes',
        element: (
          <PermissionRoute permission={PERMISSIONS.ORDER_VIEW}>
            <AdminDisputesPage basePath="/admin" />
          </PermissionRoute>
        ),
      },
      {
        path: 'payments',
        element: (
          <PermissionRoute permission={PERMISSIONS.ORDER_VIEW}>
            <AdminPaymentsPage />
          </PermissionRoute>
        ),
      },
      { path: 'reviews', element: <AdminReviewsPage /> },
      {
        path: 'reports',
        element: (
          <PermissionRoute permission={PERMISSIONS.REPORT_VIEW}>
            <AdminReportsPage />
          </PermissionRoute>
        ),
      },
      {
        path: 'withdrawals',
        element: (
          <PermissionRoute permission={PERMISSIONS.WITHDRAWAL_VIEW}>
            <AdminWithdrawalsPage />
          </PermissionRoute>
        ),
      },
      {
        path: 'analytics',
        element: (
          <PermissionRoute permission={PERMISSIONS.ANALYTICS_VIEW}>
            <AdminOverviewPage showFullAnalytics />
          </PermissionRoute>
        ),
      },
      { path: 'notifications', element: <NotificationsPage roleTitle="Admin Notifications" /> },
      {
        path: 'hero-slides',
        element: (
          <PermissionRoute permission={PERMISSIONS.SETTINGS_MANAGE}>
            <HeroSlidesPage />
          </PermissionRoute>
        ),
      },
      { path: 'profile', element: <ProfileSettingsPage /> },
      {
        path: 'settings',
        element: (
          <PermissionRoute permission={PERMISSIONS.SETTINGS_MANAGE}>
            <PlatformSettingsPage />
          </PermissionRoute>
        ),
      },
    ],
  },
  {
    path: '/super-admin',
    element: (
      <SuperAdminRoute>
        <SuperAdminLayout />
      </SuperAdminRoute>
    ),
    children: [
      { index: true, element: <SuperAdminOverviewPage /> },
      { path: 'admins', element: <SuperAdminAdminsPage /> },
      { path: 'permissions', element: <Navigate to="/super-admin/admins?tab=permissions" replace /> },
      { path: 'customers', element: <AdminCustomersPage /> },
      { path: 'vendors', element: <AdminVendorsPage basePath="/super-admin" /> },
      { path: 'vendors/:vendorId', element: <AdminVendorDetailPage basePath="/super-admin" /> },
      { path: 'products', element: <AdminProductsPage addPath="/super-admin/products/add" /> },
      { path: 'products/add', element: <ProductFormPage mode="admin" /> },
      { path: 'categories', element: <AdminCategoriesPage /> },
      { path: 'commissions', element: <AdminCommissionsPage /> },
      { path: 'orders', element: <AdminOrdersPage basePath="/super-admin" /> },
      { path: 'orders/:orderId', element: <AdminOrderDetailPage basePath="/super-admin" /> },
      { path: 'returns', element: <ReturnsListPage mode="super-admin" basePath="/super-admin" /> },
      {
        path: 'returns/:returnId',
        element: <ReturnDetailPage mode="super-admin" basePath="/super-admin" />,
      },
      { path: 'disputes', element: <AdminDisputesPage basePath="/super-admin" /> },
      { path: 'payments', element: <AdminPaymentsPage /> },
      { path: 'financial-overview', element: <SuperAdminFinancialOverviewPage /> },
      { path: 'transactions', element: <SuperAdminTransactionsPage /> },
      { path: 'vendor-wallets', element: <SuperAdminVendorWalletsPage /> },
      { path: 'withdrawals', element: <AdminWithdrawalsPage /> },
      { path: 'reports', element: <AdminReportsPage /> },
      { path: 'analytics', element: <SuperAdminOverviewPage analyticsOnly /> },
      { path: 'coupons', element: <SuperAdminCouponsPage /> },
      { path: 'reviews', element: <AdminReviewsPage /> },
      { path: 'audit-logs', element: <SuperAdminAuditLogsPage /> },
      { path: 'hero-slides', element: <HeroSlidesPage /> },
      { path: 'website-settings', element: <Navigate to="/super-admin/system-settings" replace /> },
      { path: 'system-settings', element: <PlatformSettingsPage /> },
      { path: 'profile', element: <ProfileSettingsPage /> },
    ],
  },
  { path: '/access-denied', element: <AccessDeniedPage /> },
  { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
