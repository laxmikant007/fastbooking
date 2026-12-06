# FastBooking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A working multi-tenant service-booking SaaS (backend + frontend) demonstrating deep concurrency, availability, payment-integrity and tenant-isolation engineering for the Rockfort Round-1 assignment.

**Architecture:** Express+TS+Mongoose backend (rightMove feature-module pattern) with Redis + MongoDB; a pure availability engine; 3-layer booking concurrency; provider-agnostic payments; Socket.IO real-time; node-schedule jobs. Next.js+TS frontend (deHertz dark UI) over the API.

**Tech Stack:** Node 20, Express, TypeScript, Mongoose/MongoDB Atlas, Redis (ioredis), Socket.IO, Stripe, Razorpay, Resend, pino, node-schedule, swagger-ui-express, zod; Next.js 14, TanStack Query, socket.io-client; Jest + supertest + mongodb-memory-server; Docker, GitHub Actions, Cloudflare Pages.

**Spec:** `docs/superpowers/specs/2026-12-06-fastbooking-saas-design.md`

## Global Constraints
- Backend mirrors `rightMove/backend` layout: `src/{config,connections,middlewares,models,modules/*,services,sockets,jobs,seed,utils}`; each module = `{x}.route|controller|service|validator|interface.ts`.
- TypeScript strict; pino for all logs (JSON to stdout); zod validation on every request body.
- Secrets: `.env` only (gitignored); repo ships `.env.example`. No key/password/URI committed — scan each commit.
- Multi-tenant: every tenant collection has `businessId`; all reads/writes go through `scopedQuery`; RBAC enforced at API for the 6 roles.
- Bookings confirmed only via verified payment webhook, never the frontend response.
- Meaningful commit per task; push to `github.com/laxmikant007/fastbooking` main.
- Fake data only.

## Review Focus
- **Concurrent identical booking** (two requests, same employee+slot, same ms): exactly one `Appointment`; the other gets 409 — Task 6.
- **Abandoned checkout**: held `Reservation` auto-expires via TTL and the slot is bookable again — Task 6.
- **Duplicate payment webhook** (same `providerEventId` twice): one `Payment`, one confirmation — Task 7.
- **Cross-branch employee overlap**: employee booked at branch A is unavailable at branch B for the same interval — Task 5.
- **Cross-tenant/branch read**: a Branch Manager querying another business or an unauthorized branch gets denied/empty — Task 3.

---

### Task 0: Monorepo scaffold + backend skeleton + infra
**Files:** `backend/` (package.json, tsconfig, Dockerfile, .env.example, src/index.ts, src/config, src/connections/{mongo,redis}.ts, src/utils/{logger,apiError,apiResponse}.ts, src/middlewares/errorHandler.ts, src/modules/health/*), `frontend/` (Next.js app shell), `docker-compose.yml`, `.github/workflows/ci.yml`, root `README.md` stub.
**Interfaces — Produces:** `connectMongo()`, `getRedis(): Redis`, `logger` (pino), `ApiError`, `sendResponse`, Express `app`.
- [ ] Write a supertest test hitting `GET /api/health` expecting `{status:"ok"}` (200).
- [ ] Run it — FAIL (no server).
- [ ] Implement the skeleton: bootstrap Express with helmet, cors, rate-limit, json, pino-http, errorHandler, mount health module; `connectMongo`/`getRedis` from env; Dockerfile (multi-stage) + docker-compose (mongo+redis+backend); `ci.yml` (install, typecheck, test, docker build).
- [ ] Run test — PASS. Run `docker compose config` to validate.
- [ ] Commit `chore: scaffold backend, docker, CI, health endpoint`.

### Task 1: Data models + indexes
**Files:** `backend/src/models/*.model.ts` + `src/models/interfaces/*.ts` for every collection in spec §5.
**Interfaces — Produces:** exported Mongoose models + TS interfaces for Business, Branch, User, ServiceCategory, Service, Employee, Resource, Customer, Reservation, Appointment, Payment, ProcessedWebhook, Package, Waitlist, AuditLog, Notification.
- [ ] Write a test asserting Reservation has a unique index on `{employeeId,slotStart}` and a TTL index on `{expiresAt}`, and ProcessedWebhook unique on `{provider,providerEventId}` (read `Model.schema.indexes()`).
- [ ] Run — FAIL.
- [ ] Implement schemas with fields + indexes per spec §5 (Reservation TTL via `expires`; partial unique for resource slots).
- [ ] Run — PASS. Commit `feat: mongoose models and indexes`.

### Task 2: Auth + roles
**Files:** `src/modules/auth/*`, `src/constants/roles.ts`, `src/utils/jwt.ts`.
**Interfaces — Consumes:** User model. **Produces:** `POST /api/auth/register|login`; JWT payload `{userId,businessId,role,allowedBranchIds}`; `hashPassword`/`verifyPassword`; `signToken`/`verifyToken`; `ROLES` enum (SUPER_ADMIN, BUSINESS_OWNER, BRANCH_MANAGER, RECEPTIONIST, SERVICE_PROVIDER, CUSTOMER).
- [ ] Test: register+login returns a JWT whose decoded payload carries role+businessId; wrong password → 401.
- [ ] Run — FAIL. Implement (bcrypt + jsonwebtoken). Run — PASS. Commit.

### Task 3: RBAC + tenant isolation middleware
**Files:** `src/middlewares/{auth,rbac,tenantScope}.ts`, `src/utils/scopedQuery.ts`.
**Interfaces — Consumes:** JWT verify, ROLES. **Produces:** `authGuard`, `requireRole(...roles)`, `tenantScope` (sets `req.scope={businessId,allowedBranchIds,role}`), `scopedQuery(model, req, filter)` injecting tenant+branch constraints.
- [ ] Test: Branch Manager with `allowedBranchIds=[A]` requesting branch B data → denied/empty; business X user cannot read business Y; SUPER_ADMIN bypasses business scope.
- [ ] Run — FAIL. Implement. Run — PASS. Commit.

### Task 4: Core CRUD modules
**Files:** `src/modules/{business,branch,category,service,employee,resource,customer}/*` (5-file pattern each), swagger setup in `src/config/swagger.ts`.
**Interfaces — Consumes:** models, authGuard, requireRole, tenantScope, scopedQuery, zod validators. **Produces:** REST CRUD per entity (list w/ pagination+search+filter, get, create, update, delete) scoped by tenant; OpenAPI at `/api/docs`.
- [ ] Test (representative = Branch): create under business X; list returns only X's branches; a receptionist without the branch is denied create; pagination returns `{data,total,page}`.
- [ ] Run — FAIL. Implement all 7 modules following the one pattern (DRY: shared `crudController` helper where clean); wire swagger. Run — PASS. Commit per 2–3 modules.

### Task 5: Availability engine
**Files:** `src/services/availability.ts` (pure), `src/utils/interval.ts`, `src/modules/availability/*`.
**Interfaces — Consumes:** Branch, Employee, Appointment, Resource, Service. **Produces:** `computeSlots({branchId,serviceId,date,employeeId?}): Slot[]` where `Slot={start,end,employeeId,resourceIds}`; `interval.subtract(base, busy[])`.
- [ ] Tests: (a) slots = branch hours minus employee break minus existing appointment, sliced by duration+prep+cleanup; (b) employee with an appointment at branch A is unavailable for the overlapping interval when queried for branch B; (c) a service needing a resource yields no slot when all matching resources are busy.
- [ ] Run — FAIL. Implement interval math + engine. Run — PASS. Commit.

### Task 6: Booking + 3-layer concurrency
**Files:** `src/services/booking.ts`, `src/modules/booking/*`, `src/utils/lock.ts` (redis).
**Interfaces — Consumes:** availability, Reservation, Appointment, redis, mongoose session. **Produces:** `hold({...}): Reservation` (redis lock per employee+resource → create Reservation rows → release lock; relies on unique index for the hard guarantee; `expiresAt=now+TTL`); `confirm(reservationId, paymentId): Appointment` (txn); `reschedule`, `cancel(policy)`; multi-service acquires all locks or rolls back.
- [ ] Tests: (a) `Promise.all` of two identical holds → exactly one succeeds, other throws 409 (duplicate key); (b) a Reservation past `expiresAt` is gone (TTL) and the slot is holdable again — simulate by deleting via the sweeper and asserting; (c) multi-service needing two employees+one resource reserves a valid combination atomically; (d) cancel within policy window → allowed, outside → charged.
- [ ] Run — FAIL. Implement. Run — PASS. Commit (this is the centerpiece — commit granularly).

### Task 7: Payments (Stripe + Razorpay) + idempotency
**Files:** `src/services/payment/{index,stripe,razorpay}.ts`, `src/modules/payment/*` (incl. `webhook` route with raw-body).
**Interfaces — Consumes:** ProcessedWebhook, Payment, booking.confirm. **Produces:** `PaymentProvider` interface `{createIntent(order), verifyWebhook(req): Event, }`; both adapters; `POST /api/payment/intent`, `POST /api/payment/webhook/:provider`.
- [ ] Tests: (a) same webhook event id delivered twice → one Payment, one booking.confirm call (mock), second is a no-op; (b) invalid signature → 400, no state change; (c) booking is confirmed only after webhook, not on intent creation.
- [ ] Run — FAIL. Implement (Stripe deep; Razorpay adapter parity; webhook signature verify; ProcessedWebhook unique-insert as the idempotency gate). Run — PASS. Commit.

### Task 8: Real-time + notifications + jobs + email
**Files:** `src/sockets/index.ts`, `src/services/notify.ts` (in-app + Resend adapter), `src/jobs/{reservationSweeper,reminders,membershipExpiry,waitlist}.ts`.
**Interfaces — Consumes:** booking events, Notification, Resend. **Produces:** `io` with rooms `biz:{id}`/`branch:{id}`; `emitAppointment(event)`; `notify(userId,type,payload)` → Notification + optional email; scheduled jobs registered on boot, each single-flight guarded.
- [ ] Tests: creating an appointment emits to the branch room (socket.io-client test); `notify` writes a Notification; sweeper deletes only expired reservations; a job guarded so a second concurrent run no-ops.
- [ ] Run — FAIL. Implement. Run — PASS. Commit.

### Task 9: Packages/memberships, waitlist, audit, reports, dashboard
**Files:** `src/modules/{package,waitlist,audit,report,dashboard}/*`, `src/utils/csv.ts`.
**Interfaces — Produces:** package purchase + `redeem()` (guards remaining sessions/expiry/duplicate); waitlist join + notify-on-cancel (no duplicate booking); `audit(actor,action,resource,before,after)`; report aggregations (branch revenue, service popularity, employee utilization, cancellation rate, outstanding) with date-range + CSV; dashboard KPIs.
- [ ] Tests: redeeming a package with 0 remaining → rejected; redeeming twice concurrently → only one decrement; report revenue aggregation matches seeded sums; a cancelled appointment notifies the first eligible waitlisted customer once.
- [ ] Run — FAIL. Implement (lean). Run — PASS. Commit.

### Task 10: Seeder
**Files:** `src/seed/demo.seed.ts`, `npm run seed:demo`.
**Interfaces — Consumes:** all models + hashPassword.
- [ ] Test: after seeding (against memory server) counts ≥ 3 businesses, 10 branches, 30 employees, 40 services, 20 resources, 100 customers, 500 appointments, 10 plans, 200 payments; prints one login per role.
- [ ] Run — FAIL. Implement deterministic seeder. Run — PASS. Commit.

### Task 11: Frontend scaffold + auth + design system
**Files:** `frontend/` — app shell, `lib/api.ts` (fetch + token), `lib/socket.ts`, auth pages, `components/ui/*` (deHertz dark tokens via frontend-design plugin), `app/layout.tsx`.
**Interfaces — Produces:** `apiFetch`, `useAuth`, themed primitives (Button, Card, Table, Input, Chart).
- [ ] Verify: login against the API persists the JWT and renders a protected layout (component/e2e smoke). Commit.

### Task 12: Public booking portal (polished)
**Files:** `frontend/app/book/*`.
- [ ] Flow: branch → services → provider → live available slot (from `/availability`) → hold → pay (Stripe/Razorpay test) → confirmation. Smoke test the happy path. Commit.

### Task 13: Admin dashboard (polished)
**Files:** `frontend/app/(admin)/*`.
- [ ] KPIs + charts + date-range/branch filters; management tables (branches/services/employees/resources/customers) with server-side pagination/search. Commit.

### Task 14: Interactive calendar + customer portal (MVP)
**Files:** `frontend/app/(admin)/calendar/*`, `frontend/app/(portal)/*`.
- [ ] Calendar day/week/month, drag-drop reschedule calling the backend (conflict validated server-side, reverts on 409); customer portal: upcoming appointments, invoices, memberships. Smoke. Commit.

### Task 15: Deliverables
**Files:** `README.md`, `docs/architecture.md` (+ diagram), `docs/postman_collection.json`, `.env.example` (both apps), `docs/recording-script.md`.
- [ ] README: <10-command setup, 6 role logins, architecture overview, **Decisions** (from spec §15). Export OpenAPI/Postman. Architecture diagram (mermaid). Recording script. Commit.

### Task 16 (gated on creds): Deploy
**Files:** `.github/workflows/deploy.yml`, Oracle compose, CF Pages config.
- [ ] When user provides Oracle SSH + Stripe/Razorpay/Resend keys + DNS approval: deploy backend Docker to `fastbooking-api.laxmikant.online`, frontend to Cloudflare Pages `fastbooking.laxmikant.space`; verify health + a live booking. DNS records added only with explicit user approval.
