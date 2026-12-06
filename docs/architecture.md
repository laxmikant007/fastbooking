# FastBooking — Architecture

## System

```mermaid
flowchart LR
  subgraph Web[Next.js 14 frontend]
    P[Public booking portal]
    A[Admin dashboard + calendar]
    C[Customer portal]
  end
  subgraph API[Express + TypeScript API]
    MW[authGuard · RBAC · tenantScope]
    AV[Availability engine]
    BK[Booking engine]
    PM[Payments Stripe/Razorpay]
    SK[Socket.IO]
    JB[node-schedule jobs]
  end
  DB[(MongoDB — Mongoose)]
  RD[(Redis — locks)]

  Web -->|HTTP /api| MW
  Web <-->|WebSocket| SK
  MW --> AV & BK & PM
  AV --> DB
  BK --> DB
  BK --> RD
  PM --> DB
  JB --> DB
  Stripe[Stripe/Razorpay] -->|verified webhook| PM
```

## Scheduling engine

For `(branch, service, date)`:

```mermaid
flowchart TB
  BH[Branch operating hours for weekday] --> I1
  EW[Employee working windows at branch] --> I1[Intersect]
  I1 --> S1[− breaks]
  S1 --> S2[− approved leaves]
  S2 --> S3[− existing bookings across ALL branches]
  S3 --> SL[Slice into duration+prep+cleanup blocks]
  SL --> RV{Required resource free?}
  RV -->|yes| OUT[Emit slot: start, employee, resources]
  RV -->|no| DROP[Drop slot]
```

## Booking concurrency (3 layers)

```mermaid
sequenceDiagram
  participant C1 as Customer A
  participant C2 as Customer B
  participant R as Redis
  participant M as MongoDB
  C1->>R: SET lock:emp:slot NX
  C2->>R: SET lock:emp:slot NX
  R-->>C1: OK (acquired)
  R-->>C2: nil (locked) → 409
  C1->>M: txn: insert Reservation (unique employeeId+slotStart)
  M-->>C1: ok (+ TTL expiresAt)
  Note over M: If the lock were bypassed, the unique index still rejects the 2nd insert (dup key → 409)
  C1->>M: on payment webhook: txn Reservation → Appointment, delete Reservation
```

## Payment confirmation (idempotent, webhook-only)

```mermaid
sequenceDiagram
  participant FE as Frontend
  participant API as API
  participant PV as Stripe/Razorpay
  FE->>API: POST /payments/intent (groupId)
  API->>PV: create intent/order
  API-->>FE: clientSecret / orderId
  FE->>PV: pay (Elements/Checkout)
  PV->>API: webhook (signed)
  API->>API: verify signature → insert ProcessedWebhook(provider,eventId) [unique]
  API->>API: duplicate? → no-op. first time → mark Payment PAID + confirm booking
```

## Data model (core)

Business ─< Branch ─< (Service, Employee, Resource, Customer) ; Reservation (TTL + unique) → Appointment ;
Payment ↔ Appointment ; ProcessedWebhook (idempotency) ; Package/PurchasedPackage ; Waitlist ; AuditLog ;
Notification. Every tenant collection carries `businessId`; branch-bound ones carry `branchId`/`branchIds`.
