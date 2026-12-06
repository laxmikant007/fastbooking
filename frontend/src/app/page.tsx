import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 text-center">
      <span className="pill bg-acc/15 text-acc">Multi-tenant · Real-time · Concurrency-safe</span>
      <h1 className="mt-6 text-5xl font-semibold tracking-tight sm:text-6xl">
        FastBooking
      </h1>
      <p className="mt-4 max-w-xl text-lg text-mute">
        One platform to run multi-location service businesses — branches, staff, availability, bookings,
        payments and customers — and a public portal where customers book in seconds.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/book" className="btn-primary px-6 py-3 text-base">Book an appointment</Link>
        <Link href="/login" className="btn-ghost px-6 py-3 text-base">Staff / Admin sign in</Link>
      </div>
      <div className="mt-16 grid w-full gap-4 sm:grid-cols-3">
        {[
          ["Rules-based availability", "Slots computed from branch hours, staff schedules, resources and live bookings."],
          ["No double booking", "Redis locks + unique indexes + reservation TTL keep every slot consistent."],
          ["Secure payments", "Stripe & Razorpay with webhook verification and idempotency."],
        ].map(([t, d]) => (
          <div key={t} className="card p-5 text-left">
            <div className="font-medium text-acc">{t}</div>
            <div className="mt-1 text-sm text-mute">{d}</div>
          </div>
        ))}
      </div>
    </main>
  );
}
