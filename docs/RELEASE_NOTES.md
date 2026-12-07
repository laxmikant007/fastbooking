# FastBooking v1.0.0

**Live demo:** https://fastbooking.laxmikant.space · **API/Swagger:** https://fastbooking-api.laxmikant.space/api/docs

A multi-tenant booking SaaS built for the Rockfort IT Round-1 assignment, configured as a **hotel
booking platform**. Guests search a hotel, pick a property, room and check-in time, register or sign in
(email or Google), pay with **Stripe, Razorpay or crypto (NOWPayments)**, and get an email receipt.
Staff manage everything from a role-aware admin dashboard in real time.

## Highlights

- **Register-first booking flow** — logged-out guests are routed to sign in / create an account, then
  returned to complete the booking, which is recorded under their account.
- **Google sign-in** — Google Identity Services on the client; the backend verifies the ID token with
  `google-auth-library` (no client secret needed) and issues a FastBooking JWT.
- **Three payment gateways, one interface** — Stripe (hosted Checkout), Razorpay (UPI/cards) and
  **NOWPayments crypto** (BTC/ETH/USDT, invoice priced in USD) all sit behind one `PaymentProvider`
  contract. A booking is confirmed **only** by the signature-verified webhook/IPN (idempotent); on
  success the guest is emailed a **confirmation + receipt** via Resend.
- **6-role RBAC** (Super Admin, Hotel Owner, Branch Manager, Receptionist, Service Provider, Customer)
  with full tenant + branch isolation and a **role-based sidebar** — Receptionists and Service Providers
  see fewer areas than Owners/Admins.
- **Availability + booking engine** with 3-layer concurrency protection (Redis locks → transactional
  re-check + unique indexes → reservation TTL): exactly one of N racing bookings wins.
- **Real-time admin dashboard** (Socket.IO) — sparkline KPIs with deltas, trend charts, a 7/30/90-day
  range toggle, status donut, and upcoming bookings listed by **guest name**.
- **Hotel data with photos** — Hotel Sunrise / Avenue / Grand Mirage, room types with imagery.

## Tech stack

- **Backend:** Node.js, Express, TypeScript, MongoDB (replica set, transactions), Redis, Socket.IO,
  Stripe + Razorpay + NOWPayments, Resend. Jest + supertest + mongodb-memory-server (53 tests).
- **Frontend:** Next.js 14 (App Router, static export), TypeScript, Tailwind CSS, TanStack Query.
- **Infra:** Docker on hermes-1 behind a Cloudflare Tunnel; frontend on Cloudflare Pages. CI/CD via
  GitHub Actions (test → deploy on every push to `main`).

## Demo logins

| Role | Email | Password |
|------|-------|----------|
| Super Admin | `admin@fastbooking.com` | `Demo@1234` |
| Hotel Owner | `owner@sunrise.fastbooking.test` | `Password123!` |
| Receptionist | `reception@sunrise.fastbooking.test` | `Password123!` |
| Guest | `guest@fastbooking.com` | `Password123!` |

## Running locally

See the [README](../README.md) — `docker compose up` + `npm run seed:demo` + `npm run dev`, under 10 commands.
