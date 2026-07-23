# DomainIQ AI — Monetization + Admin

## Security first
You pasted **live** Razorpay keys in chat/CSV. Rotate them in Razorpay Dashboard → Settings → API Keys **before** I wire anything up. I will then store the fresh keys via a secure form (never in code). Please also delete `rzp-key.csv`.

## Stack additions
- **Lovable Cloud** (Postgres + Auth) — enabled at start.
- **Razorpay** Standard Checkout (Orders API + webhook signature verification).

## Data model (Cloud / Postgres)
- `profiles` — `user_id (fk auth.users)`, `email`, `mobile` (nullable), `credits int default 0`, `created_at`.
- `user_roles` — enum `app_role` (`admin`, `user`); `has_role()` security-definer function (per project rules).
- `payment_orders` — `id`, `user_id`, `razorpay_order_id`, `razorpay_payment_id`, `amount_paise`, `currency`, `status` (`created|paid|failed`), `credits_awarded`, timestamps.
- `credit_ledger` — `id`, `user_id`, `delta`, `reason` (`signup_bonus|domain_search|admin_adjust|refund`), `domain` (nullable), `created_at`.
- `app_settings` — singleton row: `registration_fee_paise`, `signup_credits`, `credits_per_search`. Editable from admin panel.
- RLS: users read/update only their own rows; admins read/update all via `has_role`. Grants per the public-schema-grants rule.

## Auth
- Email + password **and** Google (via `lovable.auth.signInWithOAuth('google')`).
- Signup flow: create account → land on `/checkout` → Razorpay Checkout for `₹199` → on webhook `payment.captured`, mark order paid, credit 500, mark profile `active`.
- Users cannot access the app until their profile is `active` (payment confirmed).
- `/reset-password` page for password reset.
- Initial super-admin: `rajeshvc.work@gmail.com` — I'll seed the `admin` role via migration keyed to that email (activates the first time you sign up with that address). Password is set by you through the normal signup form; I never see it.

## Payments (Razorpay)
- Secrets stored: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (rotated values).
- `createOrder` server fn → creates a Razorpay order for current `registration_fee_paise`, inserts `payment_orders` row.
- Public route `/api/public/razorpay/webhook` → verifies `X-Razorpay-Signature` (HMAC-SHA256, timing-safe), on `payment.captured` marks order paid, awards credits, writes ledger entry. Idempotent by `razorpay_payment_id`.
- Client uses Razorpay Checkout JS (`checkout.razorpay.com/v1/checkout.js`) with `key_id` (publishable) — server verifies signature.

## Credits & search gating
- One free preview for anonymous visitors, tracked via signed HttpOnly cookie (`preview_used=1`). After that, redirect to `/auth`.
- Logged-in, non-admin: `analyzeDomain` server fn takes a credit inside a transaction (row-level lock on profile); records `credit_ledger` entry with the domain. If credits = 0 → error prompting a top-up (future). Admin role bypasses the deduction.
- Domain history shown in the user dashboard.

## Admin console (`/_authenticated/admin`, gated by `has_role('admin')`)
- **Users**: table with email, credits, status, joined, last search. Actions: adjust credits, deactivate, promote/demote admin, resend verification.
- **Payments**: all `payment_orders` with filter by status. Actions: manually mark paid (rare), refund note, view Razorpay IDs.
- **Settings**: edit `registration_fee_paise`, `signup_credits`, `credits_per_search`.
- **Admins**: list of admin users; add another admin by email; change own email/password (via Cloud auth self-service).
- Admin has **unlimited** searches — `analyzeDomain` skips credit deduction when caller has admin role.

## Routes
```
src/routes/
  index.tsx                 (public, 1 free preview then redirect)
  auth.tsx                  (login + signup + Google)
  reset-password.tsx
  checkout.tsx              (Razorpay Checkout after signup)
  _authenticated/
    route.tsx               (integration-managed gate)
    dashboard.tsx           (credits balance + search + history)
    account.tsx             (change email/password/mobile)
    admin/
      route.tsx             (gate: has_role admin)
      index.tsx             (users)
      payments.tsx
      settings.tsx
  api/public/
    razorpay/webhook.ts     (signed webhook)
```

## Order of work
1. Confirm keys are rotated → open secret form for `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.
2. Enable Lovable Cloud; migration for tables + RLS + grants + `has_role` + admin seed.
3. Auth pages + Google + protected layout.
4. Checkout page + order server fn + webhook route.
5. Credit-metered `analyzeDomain` + one-free-preview cookie.
6. Admin console (users / payments / settings / admins).
7. Configure webhook URL in Razorpay dashboard (I'll give you the exact URL to paste — `https://domainiq-insight.lovable.app/api/public/razorpay/webhook`).

## Not included (say the word to add)
- INR→USD toggle, coupon codes, top-up credit packs, invoicing/GST, refunds automation, multi-tenant orgs, 2FA, audit log export.

Reply **"rotated"** with confirmation that you've regenerated the Razorpay keys and deleted the CSV, and I'll start with step 1.
