# Pochondo missing/improve notes (from user)

Status after mock-flow pass (real Stripe/SSLCommerz + courier APIs deferred).

1. Order flow: ~~return/refund~~ · ~~payment fail/retry~~ · ~~dispute cases~~ — see `pochondo-full-system-guide.md`
2. Payment gateway: **mock flow done** (bKash/Nagad/SSLCommerz/Stripe labels + ONLINE_GATEWAY vs COD_CASH). Real Stripe + SSLCommerz keys later.
3. Shipping/logistics: **mock flow done** (Pathao/RedX/Steadfast/Platform Fleet assign; ship blocked without courier; admin can advance platform shipments). Real courier APIs later.
4. Notifications: **in-app + EMAIL_MOCK/SMS_MOCK channels** on order/cancel/status/withdrawal/dispute. Real email/SMS/push later.
6. Security/edge: ~~vendor suspend → products hidden, wallet frozen, withdrawals rejected, fulfillment hold~~ · ~~withdrawal min/fee/daily/pending rules from settings~~ · commission remains snapshot-at-order + 72h release.

Deferred (needs your keys / providers):
- Live Stripe + SSLCommerz capture/webhooks
- Pathao / RedX / Steadfast API + webhooks
- Real email / SMS / push providers
