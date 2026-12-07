# FastBooking — Multi-Location Booking & Business Management SaaS

A multi-tenant SaaS for businesses that run across many branches, **configured here as a hotel booking
platform**: guests search a hotel, pick a property, room and check-in time, register/sign in, pay, and
receive an email receipt — while staff manage rooms, availability, bookings, payments and reports in
real time, with correctness under concurrency. The engine is generic (salons, clinics, wellness all
fit); the demo data and copy present it as hotels.

> **Live demo**
> - 🖥️ **App:** https://fastbooking.laxmikant.space
> - 🔌 **API + Swagger:** https://fastbooking-api.laxmikant.space/api/docs
>
> CI/CD: every push to `main` runs the test suite then auto-deploys the backend (GitHub Actions → hermes-1).

Built for the Rockfort IT Round-1 assignment. **Backend:** Node.js + Express + TypeScript + MongoDB +
Redis + Socket.IO. **Frontend:** Next.js 14 + TypeScript. **Payments:** Stripe + Razorpay + **NOWPayments
crypto** (test/sandbox). **Auth:** email/password + **Google sign-in** (ID-token verification).
**Email:** Resend booking receipts.

### Highlights
- **6-role RBAC** with full tenant + branch isolation; role-based sidebar (Receptionist/Service Provider
  see fewer areas than Owner/Super Admin).
- **Register-first booking** → guest picks **how to pay** → **Razorpay / Card (Stripe) / Crypto
  (NOWPayments, BTC·ETH·USDT)** → webhook confirms server-side → **confirmation email** to the guest.
- **Three payment gateways** behind one `PaymentProvider` interface — each server-verified and
  **idempotent**; a booking is confirmed only after a signature-verified webhook/IPN.
- **Availability engine** + **3-layer booking concurrency** (Redis locks → transactional re-check +
  unique indexes → reservation TTL) so exactly one of N racing bookings wins (no overbooking, test-proven).
- Real-time admin dashboards (Socket.IO) with sparkline KPIs, trend charts, an occupancy calendar, and
  one-tap booking details (receipt, payment method/amount, confirmation-email status).

---

## Quick start (local, < 10 commands)

```bash
# 1. clone
git clone https://github.com/laxmikant007/fastbooking.git && cd fastbooking

# 2. start MongoDB (replica set — needed for transactions) + Redis
docker compose up -d mongo mongo-init redis

# 3. backend
cd backend && cp .env.example .env            # set MONGODB_URI + REDIS_URL (compose defaults work)
npm install
npm run seed:demo                              # seeds 3 businesses … 500 appointments + role logins
npm run dev                                    # API on http://localhost:5000  (Swagger: /api/docs)

# 4. frontend (new terminal)
cd ../frontend && cp .env.example .env.local && npm install && npm run dev   # web on http://localhost:3000
```

> Prefer full Docker? `docker compose up --build` runs Mongo + Redis + the API together, then run the
> seeder once with `docker compose exec backend npm run seed:demo`.

### Test logins

| Role | Email | Password |
|------|-------|----------|
| Super Admin | `admin@fastbooking.com` | `Demo@1234` |
| Hotel Owner | `owner@sunrise.fastbooking.test` | `Password123!` |
| Branch Manager | `manager@sunrise.fastbooking.test` | `Password123!` |
| Receptionist | `reception@sunrise.fastbooking.test` | `Password123!` |
| Service Provider (Front Desk) | `frontdesk@sunrise.fastbooking.test` | `Password123!` |
| Guest (customer) | `guest@fastbooking.com` | `Password123!` |

Per-hotel staff also exist for `avenue` and `mirage` (same prefixes). Guests book at
**/book** (register-first) or sign in with Google; staff sign in at **/login**.

---

## Architecture overview

```mermaid
flowchart LR
  subgraph Client
    FE["<b>Frontend — Next.js 14</b> (static export)<br/>Cloudflare Pages<br/>guest portal · admin dashboard · calendar"]
  end

  CF["Cloudflare Tunnel<br/>(no open ports)"]

  subgraph Server["Oracle Cloud server — Docker"]
    API["<b>Backend — Express + TypeScript</b><br/>auth · 6-role RBAC · tenant isolation<br/>availability + booking engine (3-layer concurrency)<br/>payments · Socket.IO · cron jobs"]
    DB[("MongoDB<br/>replica set")]
    RD[("Redis<br/>locks")]
  end

  subgraph PAY["Payment gateways — server-verified, idempotent"]
    ST["Stripe Checkout"]
    RZ["Razorpay"]
    NP["NOWPayments<br/>(crypto · BTC/ETH/USDT)"]
  end

  GA["Google Identity<br/>OAuth ID-token"]
  RS["Resend<br/>receipt emails"]

  FE -- "HTTPS + WebSocket" --> CF --> API
  API <--> DB
  API <--> RD
  FE -. "ID token" .-> GA -. verify .-> API
  API -- "create checkout / invoice" --> ST & RZ & NP
  ST & RZ & NP -- "webhook / IPN (signature-verified)" --> API
  API -- "confirmation" --> RS
```

**Request flow:** the static frontend (Cloudflare Pages) calls the backend through a **Cloudflare Tunnel**
(the Oracle Cloud box has no open ports). The backend scopes every query by tenant, runs the availability
+ booking engine on MongoDB with Redis locks, and confirms a booking **only** after a signature-verified
webhook/IPN from the chosen gateway — then emails the receipt via Resend. Every push to `main` runs the
test suite and auto-deploys (GitHub Actions). Each backend feature is a module
(`routes → controller → service → validator`), following the `rightMove` convention. Full detail in
[`docs/architecture.md`](docs/architecture.md).

### The hard parts (where correctness matters)

- **No double-booking — 3 layers of defense:** a Redis lock serializes the check-and-reserve window; a
  **unique index** on `Reservation(employeeId, slotStart)` (and a partial one on `(resourceIds, slotStart)`)
  is the database-level guarantee if two writers race; a **TTL index** on `expiresAt` auto-releases
  abandoned holds. A confirmed booking is a transaction that converts the held reservation into an
  appointment. Multi-service bookings acquire **all** locks or roll back.
- **Availability** is computed from business rules — branch hours − staff off-hours/breaks/leave −
  existing bookings (across **all** the employee's branches) − busy resources — never hardcoded slots.
- **Payment integrity across 3 gateways:** Stripe, Razorpay and **NOWPayments (crypto)** sit behind one
  `PaymentProvider` interface. A booking is confirmed **only** from a signature-verified webhook/IPN
  (Stripe signature, Razorpay HMAC, NOWPayments HMAC-SHA512 over sorted JSON) — never the frontend
  response; a unique `(provider, eventId)` insert makes duplicate callbacks a no-op. Secrets are injected
  at deploy from GitHub Actions secrets, never committed.
- **Tenant isolation:** every query is forced through a scoped filter from the JWT; branch-scoped roles
  are restricted to their `allowedBranchIds`. Covered by automated tests.

---

## Tests

```bash
cd backend && npm test
```

36 tests covering auth, role permissions, **business/branch isolation**, **availability**,
**concurrent bookings** (exactly one wins), resource conflicts, **reservation expiry**, **payment
idempotency** (duplicate webhook), cancellation policy, and **membership redemption** guard.

## API docs

- Swagger UI: `http://localhost:5000/api/docs` · OpenAPI JSON: `/api/docs.json`
- Postman collection: [`docs/postman_collection.json`](docs/postman_collection.json)

---

## Decisions — what we chose, what we skipped, and why

The assignment rewards **"partial but working and well-explained over complete but broken,"** so we went
**deep on the spine** and **lean on breadth**, within a ~30-hour window.

**Chosen / deep:**
- **3-layer concurrency** (lock + unique index + TTL) rather than a single mechanism — defense in depth
  and easy to reason about; the unique index is the guarantee even if Redis is down.
- **Availability from business rules**, unit-tested in isolation (pure interval arithmetic).
- **Webhook-only payment confirmation** with idempotency — the frontend response never confirms a booking.
- **Full tenant + branch isolation** enforced centrally and tested.
- **MongoDB transactions** (hence the replica set) for atomic multi-item holds and confirm.

**Three payment gateways, one interface:** Stripe (hosted Checkout), **Razorpay** (UPI/cards, HMAC-verified)
and **NOWPayments** (crypto — hosted invoice, HMAC-SHA512 IPN) all implement the same `PaymentProvider`
contract, so the guest simply picks one at checkout and the confirm/idempotency path is identical. Crypto
invoices are priced in USD (NOWPayments sandbox estimates USD more reliably than INR); the booking stays INR.

**Lean but working:** the occupancy calendar + one-tap booking details (receipt, payment, confirmation
email), customer portal, packages/memberships, waitlist, audit log, reports + CSV.

**Skipped (documented, not attempted-and-broken):** recurring/group bookings, dynamic pricing, employee
commissions, Google Calendar sync, QR check-in, PWA, advanced analytics. Email/SMS are integrated via
Resend but **simulated** when no key is set. IANA timezone conversion is simplified (branch "HH:MM"
treated as wall-clock on the date) — noted so it isn't mistaken for a bug.

**Demo aid:** a dev-only `POST /api/payments/dev-confirm/:groupId` lets the booking flow complete in the
recording without wiring Stripe Elements. It is **disabled in production**, where the verified webhook is
the only path that confirms a booking.

---

## Deploy

Frontend → Cloudflare Pages (`fastbooking.laxmikant.space`). Backend → Docker on a VM
(`fastbooking-api.laxmikant.space`); pino logs to stdout (`docker logs -f`). CI runs typecheck + tests
+ docker build on every push (`.github/workflows/ci.yml`).
