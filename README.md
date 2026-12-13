# KINETIC // 09 — Limited-Edition Streetwear & Sneaker Drop Platform

A modern full-stack e-commerce platform engineered for high-concurrency sneaker & technical streetwear drops. Built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Framer Motion**, **PostgreSQL + Drizzle ORM**, **SSE real-time inventory**, and **Stripe Checkout + Idempotent Webhooks**.

---

## Key Engineering Features

- **10-Minute Atomic Checkout Stock Reservations:** Prevents overselling during limited drops using transactional PostgreSQL reservations (`stock_reservations`) with automatic expiry cleanup.
- **Real-Time Inventory Telemetry (SSE):** `/api/drops/stream` pushes live variant availability across open browser sessions without polling reloads.
- **Multi-Gateway Payments (Google Pay / UPI, Razorpay, & Stripe):**
  - **Razorpay + Google Pay (UPI):** Creates Razorpay Orders via REST API, opens `checkout.js` with UPI/GPay pre-selected, verifies HMAC-SHA256 signatures (`/api/checkout/razorpay-verify`), and processes idempotent webhooks (`/api/webhooks/razorpay`).
  - **Stripe Checkout + Webhooks:** Creates Stripe Checkout sessions with dynamic promo coupons and verifies `/api/webhooks/stripe` using `webhook_events` deduplication.
  - **Built-In Sandbox Terminals:** When API keys are omitted, Google Pay (UPI/QR), Razorpay, and Stripe run through interactive Sandbox Terminals so every flow works end-to-end immediately.
- **Order State Machine & Printable Invoices:** Enforces valid transitions (`pending -> paid -> packed -> shipped -> delivered`) with visual tracking timelines and print-optimized tax invoices.
- **Role-Based Admin Console:** KPI metrics, live per-size inventory adjustments, order fulfillment management, and new drop SKU publishing—plus **1-Click Demo Buyer & Demo Admin** sign-in for recruiters.
- **Zero-Config Local PostgreSQL + Cloud Ready:** Uses real PostgreSQL (`drizzle-orm/pg-core`) via embedded PGlite locally when `DATABASE_URL` is unset, and switches seamlessly to Neon / Supabase PostgreSQL in production.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| Styling & Motion | Tailwind CSS v4, Framer Motion, Lucide Icons |
| Database & ORM | PostgreSQL (Neon / PGlite) + Drizzle ORM |
| Auth & Security | JWT HTTP-only cookies (`jose`), `bcryptjs`, Zod validation |
| Payments | Razorpay + Google Pay (UPI), Stripe Checkout + Webhooks |
| Testing & CI | Vitest, GitHub Actions |

---

## Local Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The database auto-initializes and seeds sample drops, promo codes (`KINETIC15`, `DROP09`), reviews, and demo accounts on first request.

### Demo Accounts
- **Buyer:** `buyer@kinetic09.studio` / `KineticBuyer09!` (or click **Demo Buyer** on `/login`)
- **Admin:** `admin@kinetic09.studio` / `KineticAdmin09!` (or click **Demo Admin** on `/login`)

---

## Production Deployment (Vercel + Neon + Stripe)

1. Push this repository to **GitHub**.
2. Create a free PostgreSQL database on **Neon** (`https://neon.tech`) or **Supabase** and copy the `DATABASE_URL`.
3. Import the repo in **Vercel** (`https://vercel.com`) and set environment variables:
   - `DATABASE_URL` — your Neon/Supabase Postgres connection string
   - `AUTH_SECRET` — random 32+ char secret
   - `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET` — Razorpay Test/Live keys (enables live Google Pay UPI, Cards, & NetBanking)
   - `RAZORPAY_WEBHOOK_SECRET` — Razorpay webhook secret for `/api/webhooks/razorpay`
   - `STRIPE_SECRET_KEY` — Stripe test/live secret key (`sk_test_...`)
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` — Stripe publishable key (`pk_test_...`)
   - `STRIPE_WEBHOOK_SECRET` — Stripe webhook signing secret (`whsec_...`)
   - `NEXT_PUBLIC_APP_URL` — your `https://your-app.vercel.app` URL
4. Point webhooks:
   - Razorpay → `https://your-app.vercel.app/api/webhooks/razorpay` (`payment.captured`, `order.paid`)
   - Stripe → `https://your-app.vercel.app/api/webhooks/stripe` (`checkout.session.completed`, `checkout.session.expired`)
5. Deploy! Tables and seed data auto-bootstrap on the first request.
