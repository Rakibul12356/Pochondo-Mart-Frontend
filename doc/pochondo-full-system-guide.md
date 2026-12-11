# Pochondo Multi-Vendor Ecommerce — Full System Guide (Step by Step)

This document describes the **entire frontend system** as implemented today: architecture, roles, data store, order lifecycle, **return & refund flow**, wallets, dashboards, and how to run / extend it.

Brand: **Pochondo**  
Stack: **Vite + React 19 + React Router 7 + TanStack Query + Zod + RHF + Tailwind 4**  
Data layer (current): **Mock API + `localStorage` DB** (`bm_marketplace_db_v6`)

---

## 1. What this project is

Pochondo is a Bangladesh-oriented multi-vendor marketplace frontend where:

1. **Customers** browse products, cart/checkout, track orders, request returns.
2. **Vendors** sell products, manage inventory/orders, see returns, withdraw earnings.
3. **Admins** operate catalog, orders, returns/refunds, vendors, withdrawals (permission-gated).
4. **Super Admins** do everything Admin can, plus admin users, permissions, finance, coupons, audit logs, system settings.

There is **no real backend yet**. All APIs under `src/features/*/…api.js` branch on `USE_MOCK_API` and read/write a seeded mock DB.

---

## 2. Run the project (step by step)

1. Install Node.js (LTS recommended).
2. Open the repo root: `multiVendorEcommerce`.
3. Run `npm install`.
4. Run `npm run dev` (runs `node init` then Vite).
5. Open the printed local URL (usually `http://localhost:5173`).
6. Log in with seeded demo users from seed data (customer / vendor / admin / super-admin).
7. To reset demo data: call `resetDemoDatabase()` from mock DB (or clear `localStorage` key `bm_marketplace_db_v6` and reload).

Production build:

1. `npm run build`
2. `npm run preview` locally, or deploy `dist/` (Vercel uses `vercel.json` SPA rewrites).

---

## 3. High-level folder map

| Path | Purpose |
|------|---------|
| `src/main.jsx` / `App.jsx` | App bootstrap |
| `src/providers/AppProviders.jsx` | Query client, auth, cart, wishlist, toasts |
| `src/routes/router.jsx` | All routes |
| `src/routes/ProtectedRoute.jsx` | Role + permission guards |
| `src/layouts/*` | Public / Customer / Vendor / Admin / SuperAdmin shells |
| `src/pages/*` | Screen UIs by role |
| `src/features/*/*.api.js` | Feature APIs (mock + future HTTP) |
| `src/mocks/seedData.js` | Initial demo dataset |
| `src/mocks/mockDb.js` | `getDb` / `saveDb` / `updateDb` |
| `src/constants/*` | Roles, permissions, order/return statuses |
| `src/schemas/validationSchemas.js` | Zod schemas for forms |
| `src/utils/businessLogic.js` | Money, holds, cancel/return rules |
| `src/components/*` | Shared UI (Button, Modal, DataTable, ecommerce chrome) |
| `doc/*` | Notes and this guide |

---

## 4. Roles & route homes

Defined in `src/constants/roles.js`:

| Role | Home route |
|------|------------|
| `SUPER_ADMIN` | `/super-admin` |
| `ADMIN` | `/admin` |
| `VENDOR` | `/vendor` |
| `CUSTOMER` | `/customer` |

**Step-by-step auth:**

1. User opens `/login` and submits credentials.
2. `auth.api` validates against mock `users`.
3. `AuthContext` stores session (user + permissions).
4. Router redirects to `ROLE_HOME_ROUTES[role]`.
5. Protected layouts wrap children; missing permission → `/access-denied`.

Admin permissions live in `src/constants/permissions.js` and are enforced with `PermissionRoute` + nav filtering in `AdminLayout`.

---

## 5. Mock database (step by step)

1. On first load, `getDb()` looks for `localStorage['bm_marketplace_db_v6']`.
2. If missing, it soft-migrates from `bm_marketplace_db_v5` if present.
3. Otherwise it calls `createInitialSeedData()` and saves.
4. Migrations currently ensure:
   - `heroSlides` exist / image URLs upgraded
   - `returnRequests` array exists
5. Every write goes through `updateDb(draft => …)` which clones, mutates, and `saveDb`.

**Main collections:** `users`, `vendors`, `customers`, `categories`, `products`, `orders`, `suborders`, `walletTransactions`, `withdrawals`, `reviews`, `reports`, `notifications`, `stockAlerts`, `wishlists`, `coupons`, `auditLogs`, `settings`, `heroSlides`, **`returnRequests`**.

---

## 6. Public storefront flow (step by step)

1. **Home** (`/`) — hero offer slider (`HeroOfferSlider` + `heroApi.getActive`), featured products, categories, vendors.
2. **Catalog** (`/products`, `/categories/:id`, `/search`) — filter/sort via `productApi`.
3. **Product detail** (`/products/:id`) — variants, add to cart, wishlist, reviews, stock alerts.
4. **Vendor store** (`/vendors/:id`).
5. **Cart** — `CartContext`; UI drawer (`CartDrawer`) + `/cart` page.
6. **Checkout** (`/checkout`) — shipping address + payment method (`ONLINE` | `COD`).
7. **Place order** — `orderApi.placeOrder`:
   - Validates stock
   - Splits cart into **suborders** by seller (`PLATFORM` vs each `vendorId`)
   - Snapshots prices, commission, earnings per line
   - Creates parent `orders` row + notifications
8. **Confirmation** (`/order-confirmation/:orderId`).

Static pages: About, Contact, FAQ, Privacy, Terms.

---

## 7. Order lifecycle (step by step)

Statuses (`ORDER_STATUS`):

`PENDING → CONFIRMED → PROCESSING → SHIPPED → DELIVERED`  
or cancel to `CANCELLED` (customer only while `PENDING` / `CONFIRMED`).

### 7.1 Customer

1. Open **My Orders** (`/customer/orders`).
2. Open detail (`/customer/orders/:orderId`) — track steps, invoice print, cancel if allowed.
3. After **DELIVERED**, return window starts (see §8).

### 7.2 Vendor

1. Open **Orders** (`/vendor/orders`) — sees only own suborders.
2. Advance status along allowed transitions (`ORDER_STATUS_TRANSITIONS`).
3. On delivery, `deliveredAt` is set; **72h escrow hold** begins (`HOLD_DURATION_HOURS`).

### 7.3 Admin / Super Admin

1. View all parent orders + suborders.
2. Can update status / handle payment views / reports.

### 7.4 Money on delivery

- Online: typically `paymentStatus = PAID`.
- COD: often becomes paid on delivery in seed/logic.
- Vendor earnings sit in **hold** until `holdReleaseAt`, then can release to available balance (wallet APIs).

---

## 8. Return & refund system (full step-by-step)

### 8.1 Business rules (as coded)

| Rule | Value |
|------|--------|
| Return request window | **3 days** after `deliveredAt` (`RETURN_WINDOW_DAYS`) |
| Who can request | Customer, order must be `DELIVERED`, no open return |
| Courier cost on approved return | **Vendor borne** (`courierCostBorneBy: 'VENDOR'`) |
| Who decides | **Admin / Super Admin** approve / reject / refund |
| Vendor role | Visibility + optional Support / Dispute note (not final) |
| COD refund channel | Must be **bKash / Nagad / Bank Transfer** (not ORIGINAL) |
| Online refund channel | ORIGINAL or alternate wallet/bank |
| Refund SLA | **3 days** after approve / processing start (`RETURN_REFUND_SLA_DAYS`) |
| On complete refund | Restock items, claw back released earnings (wallet DEBIT), clear return holds |

### 8.2 Return statuses

```
RETURN_REQUESTED
  → RETURN_APPROVED → RETURN_ITEM_RECEIVED → REFUND_PROCESSING → REFUNDED
  → RETURN_REJECTED
  → RETURN_CANCELLED   (customer, only while REQUESTED)
```

Constants: `src/constants/orderStatus.js`  
API: `src/features/returns/return.api.js`  
Schema: `returnRequestSchema` in `validationSchemas.js`

### 8.3 Customer — request a return

1. Delivered order appears in `/customer/orders/:orderId`.
2. Banner shows return deadline (`getReturnDeadline`).
3. Click **Request Return** → `ReturnRequestModal`.
4. Select line items (default: all).
5. Choose reason + details (Zod-validated).
6. Choose refund channel (+ account fields if not ORIGINAL).
7. Submit → `returnApi.create`:
   - Validates window & ownership
   - Creates `returnRequests` row + timeline
   - Sets order `refundStatus = PENDING`
   - Notifies vendors (items), admins, customer
8. Track under **My Returns** (`/customer/returns` / `:returnId`).
9. Customer may **Cancel** only while `RETURN_REQUESTED`.

### 8.4 Vendor — visibility & response

1. Open `/vendor/returns` (nav: Returns).
2. List is filtered to returns containing that vendor’s items.
3. Open detail → see reason, items (own only), timeline.
4. While `RETURN_REQUESTED`, vendor can **Support** or **Dispute** with a note (`returnApi.vendorRespond`).
5. Final approve/reject remains with Admin.

### 8.5 Admin / Super Admin — process return

Routes:

- `/admin/returns`, `/admin/returns/:returnId`
- `/super-admin/returns`, `/super-admin/returns/:returnId`

**Step-by-step processing:**

1. Open return list → filter by status if needed.
2. Open detail. Review reason, items, vendor response, refund channel.
3. **Approve** (`returnApi.approve`):
   - Status → `RETURN_APPROVED`
   - Sets `refundDueAt` (+3 days)
   - Marks related unpaid suborders with `returnHold` (freeze escrow release)
   - Notifies customer + vendors
4. Or **Reject** with reason → `RETURN_REJECTED`, clear holds, order refund status rejected.
5. When package arrives → **Mark Received** → `RETURN_ITEM_RECEIVED`.
6. **Start Refund** → `REFUND_PROCESSING` (resets SLA clock).
7. **Complete Refund** (`returnApi.completeRefund`):
   - Status → `REFUNDED`
   - Order `refundStatus = PROCESSED` (online payment may show `REFUNDED`)
   - Restock quantities
   - If vendor earnings already released → wallet `DEBIT` / `RETURN_REFUND`
   - Reduce suborder earnings/commission snapshots
   - Notify customer + vendors

### 8.6 UI entry points summary

| Role | List | Detail | Create |
|------|------|--------|--------|
| Customer | `/customer/returns` | `/customer/returns/:id` | From order detail modal |
| Vendor | `/vendor/returns` | `/vendor/returns/:id` | — |
| Admin | `/admin/returns` | `/admin/returns/:id` | — |
| Super Admin | `/super-admin/returns` | `/super-admin/returns/:id` | — |

---

## 9. Wallet, withdrawals, commission (step by step)

1. On each vendor line item, commission is snapshotted from category rate (`calculateItemFinancials`).
2. Platform items → 100% platform revenue.
3. After delivery + hold period, earnings become releasable.
4. Vendor dashboard **Wallet** shows available / hold / withdrawn.
5. Vendor requests **Withdrawal** with payout info.
6. Admin/Super Admin approve → processing → completed (or reject).
7. Returns can reverse released earnings (§8.5 step 7).

---

## 10. Catalog & content ops

### Products / categories

- Vendor: CRUD own products (if vendor approved), inventory, discounts.
- Admin/Super Admin: all products, categories (with `otherName` + subcategories), commission mgmt.
- Public catalog uses category + subcategory filters sitewide.

### Hero offer slider

1. Super Admin / Admin (settings permission) open **Offer Slider**.
2. CRUD slides via `heroApi` (image upload as data URL / URL).
3. Home page auto-rotates active slides.

---

## 11. Engagement features

| Feature | Where |
|---------|--------|
| Wishlist | Customer + `WishlistContext` |
| Reviews | Product page + customer/vendor/admin lists |
| Stock alerts | Customer subscribe when OOS |
| Reports | Customer/vendor submit; admin resolves |
| Notifications | Per-user list; created by order/return/wallet flows |
| Coupons | Super Admin; applied at checkout when present |
| Audit logs | Super Admin |

---

## 12. Forms & validation pattern (step by step)

1. Define Zod schema in `validationSchemas.js`.
2. Wire `useForm({ resolver: zodResolver(schema) })`.
3. Use `FormInput` / `FormSelect` / `FormTextarea` / `FormFileUpload`.
4. On submit, call feature API; invalidate `queryKeys.*`.
5. Show `toast` / SweetAlert (`swal.js`) for confirmations.

Return form uses `returnRequestSchema` with `superRefine` for account fields when channel ≠ ORIGINAL.

---

## 13. React Query keys

Centralized in `src/api/queryKeys.js`. Returns keys:

```js
returns: {
  all: ['returns'],
  list: (filters) => ['returns', 'list', filters],
  detail: (id) => ['returns', 'detail', id],
  byOrder: (orderId) => ['returns', 'order', orderId],
}
```

After mutations, invalidate `returns` + related `orders` / `wallets` / `notifications`.

---

## 14. Dashboard shells & chrome

- Public: `PublicNavbar`, `PublicFooter`, mobile drawer (portal), cart drawer.
- Customer: `CustomerLayout` sidebar + mobile tabs.
- Vendor/Admin/SuperAdmin: `DashboardShell` with role nav.
- Branding via `BrandLogo` / Pochondo assets under `public/` and `src/assets/`.

---

## 15. Switching to a real backend (future steps)

1. Set `USE_MOCK_API = false` in `axiosInstance`.
2. Implement matching REST endpoints for each `*.api.js` method.
3. Keep the same response shapes the UI already expects.
4. Move return state machine + escrow rules server-side (source of truth).
5. Replace local image data URLs with uploaded CDN URLs.
6. Add real payment gateway + courier webhooks for delivery/return pickup.

Suggested return endpoints:

- `POST /returns`
- `GET /returns?customerId|vendorId|status`
- `GET /returns/:id`
- `POST /returns/:id/vendor-respond`
- `POST /returns/:id/approve|reject|item-received|refund-processing|refund|cancel`

---

## 16. Quick test checklist (returns)

1. Login as **customer** with a **delivered** order inside 3 days.
2. Order detail → Request Return → submit with COD → must force bKash/Nagad/Bank.
3. Confirm row in `/customer/returns`.
4. Login as **vendor** of those items → `/vendor/returns` → Support/Dispute.
5. Login as **admin** → Approve → Mark Received → Start Refund → Complete Refund.
6. Confirm stock increased, notifications created, order refund status processed.
7. Try requesting again on same order while open → blocked.
8. Try after window expired → blocked.

---

## 17. Related docs

- `doc/pochondo-missing-improvements-note.md` — remaining marketplace gaps (payments, courier integrations, etc.).
- This guide — full current system + return frontend.

---

## 18. File index for the return feature

| File | Role |
|------|------|
| `src/constants/orderStatus.js` | Return statuses, window, SLA, reasons, channels |
| `src/utils/businessLogic.js` | `canRequestReturn`, window helpers |
| `src/schemas/validationSchemas.js` | `returnRequestSchema` |
| `src/features/returns/return.api.js` | Full mock lifecycle API |
| `src/api/queryKeys.js` | `returns.*` keys |
| `src/mocks/mockDb.js` | DB v6 + `returnRequests` ensure |
| `src/mocks/seedData.js` | Seeds empty `returnRequests` |
| `src/pages/customer/CustomerReturnsPages.jsx` | Modal + list + detail |
| `src/pages/customer/CustomerOrdersPages.jsx` | Order detail return CTA |
| `src/pages/shared/ReturnsManagementPages.jsx` | Vendor/Admin/SuperAdmin UI |
| `src/routes/router.jsx` | Routes |
| `src/layouts/*Layout.jsx` | Nav links |

---

## 19. Mock payment, logistics, disputes & edge flows (no real keys yet)

### Payment (placeholder for Stripe / SSLCommerz)

1. Checkout: **ONLINE** (gateway ledger) or **COD** (cash ledger).
2. Online gateways (mock): bKash, Nagad, SSLCommerz, Stripe.
3. Optional **Force payment failure** → `paymentStatus = FAILED` → customer **Retry Payment** on order detail.
4. Ledgers stored as `paymentAccounting`: `ONLINE_GATEWAY` vs `COD_CASH` (COD paid only on delivery).

### Logistics (placeholder for Pathao / RedX / Steadfast)

1. Vendor/Admin **Assign Courier** before **SHIPPED**.
2. Providers: Pathao, RedX, Steadfast, Platform Fleet (mock AWB).
3. Admin can also advance **PLATFORM** suborder statuses.

### Disputes

1. Customer opens dispute on SHIPPED/DELIVERED shipment → freezes `hasDispute` / hold release.
2. Admin/Super Admin `/disputes`: Review → Resolve / Reject.

### Vendor suspend cascade

1. Login deactivated, catalog products `SUSPENDED`, `walletFrozen`, open shipments `vendorSuspendedHold`, pending withdrawals auto-rejected.

### Withdrawal rules (settings-driven)

- Min amount, flat/% fee, max pending requests, daily cap — enforced in `withdrawal.api.js`.

### Notifications

- In-app rows may include `EMAIL_MOCK` / `SMS_MOCK` channels (toggles in System Settings).

*Last updated with mock payment/logistics/dispute/security flows + returns.*

