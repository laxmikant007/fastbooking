# FastBooking — Multi-Location Service Booking & Business Management SaaS

**Design spec** · 2026-12-06 · Rockfort IT Infosoft Round-1 assignment

## 1. Intent & success criteria

Build a **multi-tenant service-booking SaaS** that demonstrates *engineering depth* — concurrency,
accurate availability, payment integrity, tenant isolation, clean code — in order to reach the Round-2
technical interview. The reviewer explicitly rewards **"partial but working and well-explained over
complete but broken,"** and will ask the author to **explain the code** in Round 2.

**Success =** a working end-to-end booking workflow (public portal → real available slot → payment →
confirmed appointment → live dashboard update), with automated tests proving the hard scenarios, clean
modular code the author fully understands, and a README/recording that explains the decisions.

**Hard deadline:** Mon 7 Dec 2026, 18:00 IST (~30h from spec time). This is the governing constraint;
scope is chosen to fit it.

## 2. Constraints

- Node.js + Express + **TypeScript** backend; **Next.js + TypeScript** frontend; **MongoDB** (Atlas);
  **Socket.IO**; **Stripe + Razorpay** test mode.
- Backend mirrors the existing `rightMove/backend` structure and conventions (feature modules, pino
  logging, redis, node-schedule, swagger, joi/zod validation, helmet, rate-limit).
- Fake data only; nothing copied from any real product.
- Repo `github.com/laxmikant007/fastbooking`, meaningful incremental commits (one per phase minimum),
  not a single final upload.
- **Secrets:** `atlas-credentials.env` → `backend/.env` at build time. Repo ships `.env.example` only.
  Every commit scanned; no key/password/URI committed.
- Author must be able to explain all code → favor clarity over cleverness; document decisions.

## 3. Scope

### In scope — "deep spine" (bulletproof)
Auth + 6 roles + RBAC + complete tenant isolation; business/branch/service/employee/resource/customer
management; **availability engine**; **booking with 3-layer concurrency protection** + reservation
expiry; reschedule/cancel policies; **Stripe payments** with webhook signature verification +
idempotency; Socket.IO real-time dashboard sync + in-app notifications; node-schedule background jobs;
seeder; automated tests for all hard scenarios; public booking portal + admin dashboard.

### In scope — "lean but working" (functional MVP, added per user request)
**Razorpay** as a second payment adapter behind the same interface (Stripe is demoed deeply);
interactive drag-drop **calendar** (backend-validated); **customer portal** (upcoming appts, invoices,
memberships); basic **packages/memberships** (purchase + redeem with duplicate-redemption guard);
basic **waitlist** (join + notify-on-cancel); **audit log** on sensitive mutations; **reports** with
MongoDB aggregation + CSV export.

### Out of scope (documented in README "Decisions")
Recurring/group bookings, dynamic pricing, employee commissions, Google Calendar sync, QR check-in,
PWA, advanced analytics, real email/SMS (simulated via Notification records + logs). Deferred because
the brief ranks the spine above these and the deadline forbids doing both well.

## 4. Architecture & repo layout

```
fastbooking/
├── backend/
│   └── src/
│       ├── config/            env loading, constants
│       ├── connections/       mongoose, redis
│       ├── middlewares/       auth (JWT), rbac, tenantScope, errorHandler, rateLimit, validate
│       ├── models/            mongoose schemas + TS interfaces
│       ├── modules/           feature modules (see §7): {x}.route|controller|service|validator|interface
│       ├── services/          cross-cutting: availability, booking, payment (Stripe|Razorpay), notify
│       ├── sockets/           socket.io server + event emitters
│       ├── jobs/              node-schedule: reservationSweeper, reminders, membershipExpiry, waitlist
│       ├── seed/              demo.seed.ts
│       ├── utils/             logger (pino), interval math, csv, apiError, apiResponse
│       └── index.ts           app bootstrap
│   ├── Dockerfile  ·  .env.example  ·  tsconfig.json  ·  package.json
├── frontend/   Next.js 14 (App Router) + TS, TanStack Query, socket.io-client, deHertz dark UI
├── docs/       architecture diagram, ERD, OpenAPI export, Decisions
├── docker-compose.yml   mongo + redis + backend (local dev)
└── .github/workflows/ci.yml
```

## 5. Data model (collections + key indexes)

| Collection | Key fields | Critical indexes |
|---|---|---|
| Business | name, ownerId, settings | — |
| Branch | businessId, address, operatingHours[], holidays[], timezone, facilities[] | `{businessId}` |
| User | businessId?, role, email, passwordHash, allowedBranchIds[] | `{email}` unique, `{businessId,role}` |
| ServiceCategory | businessId, name | `{businessId}` |
| Service | businessId, categoryId, duration, prepTime, cleanupTime, requiredSkills[], requiredResourceTypes[], branchPricing[] | `{businessId}` |
| Employee | businessId, userId, branchIds[], skills[], schedules[], breaks[], leaves[] | `{businessId}`, `{branchIds}` |
| Resource | businessId, branchId, type, name | `{businessId,branchId,type}` |
| Customer | businessId, name, contact, notes, preferences | `{businessId}`, text on name/contact |
| **Reservation** | businessId, branchId, employeeId, resourceIds[], slotStart, slotEnd, status, expiresAt | **unique `{employeeId,slotStart}`**, **unique `{resourceId,slotStart}`** (partial), **TTL `{expiresAt}`** |
| Appointment | businessId, branchId, customerId, employeeId, resourceIds[], services[], start, end, totalPrice, status, paymentId | `{businessId,branchId,start}`, `{employeeId,start}` |
| Payment | businessId, appointmentId, provider, providerRef, amount, status, type | `{appointmentId}` |
| ProcessedWebhook | provider, providerEventId | **unique `{provider,providerEventId}`** |
| Package / Membership | businessId, sessions, discount, redemptions[], expiresAt | `{businessId}` |
| Waitlist | businessId, branchId, serviceId, customerId, window | `{businessId,branchId,serviceId}` |
| AuditLog | businessId, actorId, action, resource, before, after, ts | `{businessId,ts}` |
| Notification | userId, type, read, payload, ts | `{userId,read}` |

## 6. The hard parts

### 6.1 Concurrency — 3-layer defense-in-depth
1. **Redis lock** `SET lock:emp:{employeeId}:{slotStart} NX PX 5000` (and one per resource) guards the
   check-and-reserve critical section for fast mutual exclusion.
2. **Unique compound indexes** on `Reservation (employeeId,slotStart)` and `(resourceId,slotStart)` —
   the database-level invariant. A losing writer gets a duplicate-key error → 409. Holds even if Redis
   is down.
3. **TTL index** on `Reservation.expiresAt` auto-releases abandoned holds (no cron needed); a
   node-schedule sweeper is a belt-and-braces backup.

Confirmed booking = a MongoDB transaction converting a held `Reservation` → `Appointment`. Multi-service
bookings acquire **all** locks (employee(s) + resource(s)) before committing; any failure rolls back all.
Answers brief scenarios 1, 2, 4, 5.

### 6.2 Availability engine (pure, unit-tested)
For `(branch, service, date)`: begin with branch operating hours for that weekday (respecting timezone &
holidays) → subtract employee off-hours/breaks/approved leave → subtract existing appointments for that
employee across **all** their branches (prevents cross-branch overlap) → subtract resource-busy intervals
for required resource types → slice remaining free intervals into `duration + prep + cleanup` slots.
Interval arithmetic in a standalone module with its own unit tests; no hardcoded slots.

### 6.3 Payment integrity
Provider adapter interface (`createIntent`, `verifyWebhook`, `parseEvent`) with Stripe + Razorpay
implementations. Flow: create intent → client pays → **provider webhook** (signature verified) →
dedupe via `ProcessedWebhook` unique index → confirm `Appointment` + record `Payment`. Bookings are
**never** confirmed from the frontend response. Supports full/advance/outstanding/cancellation-charge/
refund. Answers brief scenario 3.

### 6.4 Tenant isolation
`tenantScope` middleware reads `businessId` + `allowedBranchIds` from the JWT; a `scopedQuery` helper
injects them into every data access. RBAC middleware enforces the 6-role permission matrix at the API
layer. Cross-tenant and cross-branch access is covered by automated tests (must deny).

### 6.5 Roles & permissions (enforced at API)
Super Admin (all businesses) · Business Owner (own business, all branches) · Branch Manager (allowed
branches) · Receptionist (allowed branches, booking ops) · Service Provider (own schedule/appointments) ·
Customer (own bookings/portal, public booking).

## 7. Backend modules & API surface
`auth`, `business`, `branch`, `service`, `employee`, `resource`, `customer`, `availability`, `booking`
(create/reschedule/cancel + reservation hold), `payment` (+ `webhook`), `package`, `waitlist`, `report`,
`notification`, `audit`, `dashboard`, `health`. Each module follows the rightMove 5-file pattern. All
documented via swagger-ui-express (OpenAPI) + a Postman collection export.

## 8. Real-time & background jobs
- **Socket.IO** rooms per `businessId`/`branchId`; emits on appointment create/cancel/reschedule and
  availability change → dashboards + calendars update live. In-app notifications persisted + pushed.
- **node-schedule jobs:** reservation sweeper (backup to TTL), appointment reminders, membership
  expiry, waitlist notifier, payment reconciliation. Each job is idempotent / single-flight guarded.

## 9. Seeder
One command (`npm run seed:demo`) → ≥3 businesses, 10 branches, 30 employees, 40 services, 20 resources,
100 customers, 500 appointments (mixed statuses), 10 membership plans, 200 payment transactions. Deterministic
test logins printed for all 6 roles.

## 10. Automated tests (Jest + supertest + mongodb-memory-server)
auth · role permissions · business isolation · branch-level access · availability calculation ·
concurrent bookings (parallel requests, exactly one wins) · resource conflicts · reservation expiry ·
payment idempotency (duplicate webhook) · cancellation policy · membership redemption guard.

## 11. Frontend surfaces (deHertz dark design language, frontend-design plugin)
- **Public booking portal** (polished, mobile-responsive): branch → services → provider → real slot → pay.
- **Admin dashboard** (polished): KPIs, charts, date-range + branch filters, management screens.
- **Interactive calendar** (MVP): day/week/month, drag-drop reschedule validated on the backend.
- **Customer portal** (MVP): upcoming appointments, invoices, membership benefits.
Next.js → Express API via TanStack Query; `socket.io-client` for live updates.

## 12. Infra / CI-CD / deploy
- **Every push → GitHub Actions** (`ci.yml`): typecheck + lint + tests + build backend Docker image; red
  fails the pipeline.
- **Backend** → Docker on the Oracle server at **`fastbooking-api.laxmikant.online`**; pino JSON logs to
  stdout (`docker logs -f`). TLS via Cloudflare proxy / origin cert.
- **Frontend** → Cloudflare Pages at **`fastbooking.laxmikant.space`** (`@cloudflare/next-on-pages`).
- **Email** → **Resend** (booking confirmations, reminders) from `laxmikant.space`; other notifications
  in-app + simulated. Behind a `notify` interface so it's swappable/mockable in tests.
- **DNS** (both domains on Cloudflare account `84a8…4415`): records added **only with explicit user
  approval** — Claude hands over exact records or drives the user's logged-in Cloudflare tab on request.
  Never open a logged-out browser profile.
- Deploy steps authored but **gated on creds the user provides** (Oracle SSH, Stripe, Razorpay, Resend
  key) — the only external blockers.

## 13. Deliverables
Public repo w/ incremental commits · README (<10-command setup, 6 role logins, architecture overview,
**Decisions** section) · `.env.example` only · docker-compose for local dev · seeders · Swagger/OpenAPI +
Postman collection · architecture diagram · automated tests + run instructions · 5–10 min screen recording
(workflows, architecture, edge-case handling).

## 14. Open blockers (need from user)
Stripe test keys · Razorpay test keys · Oracle server SSH/host for deploy · confirmation Stripe is the
deep-demo provider. None block starting the build; payments/deploy phases consume them when provided.

## 15. Decisions (seeds the README section)
3-layer concurrency (not single lock/index) for defense-in-depth & explainability · availability computed
from business rules not hardcoded slots · payment confirmed only via verified webhook · breadth modules
(Razorpay, calendar, customer portal, packages, waitlist) built lean behind clean interfaces · real
email/SMS simulated · advanced/bonus features deferred to protect the spine within the deadline.
