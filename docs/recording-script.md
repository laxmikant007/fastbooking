# Screen recording script (5–10 min)

Goal: show the thinking and the hard parts, not a feature tour. Record with both servers running and the
DB seeded (`npm run seed:demo`).

## 0. Intro (30s)
"FastBooking — a multi-tenant service-booking SaaS. I'll focus on the engineering that's hard to get
right: availability, concurrency, payment integrity, and tenant isolation."

## 1. Public booking — the end-to-end spine (90s)
- Open `/book`. Pick a business → branch → service → date → **Find slots**.
- Call out: "These slots aren't hardcoded — they're computed from branch hours, the staff member's
  schedule across *all* their branches, and busy resources."
- Sign in as `customer@fastbooking.test`, confirm, show the success screen → `/me` shows the appointment.

## 2. Admin, live (60s)
- Sign in as `owner0@fastbooking.test` → dashboard shows KPIs and the new appointment; point at the
  **● Live** badge (Socket.IO). Cancel an appointment in another tab → watch the dashboard update.

## 3. The concurrency guarantee (90s) — the centerpiece
- Open `backend/src/services/booking.ts`. Walk the **3 layers**: Redis lock → unique index backstop →
  TTL expiry. "Even if the lock fails, the unique index guarantees one winner."
- Run `npm test -- booking` and show the test: two simultaneous holds → exactly one succeeds.

## 4. Payment integrity (60s)
- Open `backend/src/services/payment/service.ts`. "Bookings confirm only from a signature-verified
  webhook; the `ProcessedWebhook` unique insert makes duplicate webhooks a no-op."
- Run `npm test -- payment`: duplicate webhook → one appointment.

## 5. Isolation + availability tests (45s)
- `npm test` — 36 green. Highlight isolation and the three availability scenarios.

## 6. Architecture + decisions (60s)
- Show `docs/architecture.md` diagrams and the README **Decisions** section: deep spine, lean breadth,
  honestly-documented deferrals (drag-drop → click-reschedule, timezone simplification, dev-confirm aid).

## 7. Close (15s)
- Swagger at `/api/docs`, Postman collection, CI on every commit, Docker for local dev.
