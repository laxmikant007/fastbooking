import { CalendarCheck, ShieldCheck, RefreshCw, CalendarClock, CreditCard, UserRound, Package, BarChart3 } from "lucide-react";
import { Container, Display } from "./primitives";

const ITEMS = [
  { icon: CalendarCheck, title: "Smart availability", body: "Slots are computed from real business rules, not a fixed timetable." },
  { icon: ShieldCheck, title: "Double-booking protection", body: "Reservations are concurrency-safe, so a slot can only be taken once." },
  { icon: RefreshCw, title: "Real-time updates", body: "Every booking, change and cancellation syncs across dashboards instantly." },
  { icon: CalendarClock, title: "Staff & resource scheduling", body: "Match appointments to the right provider, room and equipment." },
  { icon: CreditCard, title: "Secure payments", body: "Verified payment webhooks confirm bookings — never the browser alone." },
  { icon: UserRound, title: "Customer management", body: "Histories, notes, invoices and preferences in one customer record." },
  { icon: Package, title: "Memberships & packages", body: "Sell sessions and plans, and track redemptions without over-use." },
  { icon: BarChart3, title: "Business analytics", body: "Revenue, utilization, retention and cancellations across branches." },
];

export function Capabilities() {
  return (
    <section id="capabilities" className="scroll-mt-20 border-t border-hair bg-mist">
      <Container className="py-20 lg:py-28">
        <div className="max-w-2xl">
          <Display as="h2" className="text-[32px] leading-[1.08] sm:text-[44px]">
            More control over every part of your operation.
          </Display>
        </div>
        <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-hair bg-hair sm:grid-cols-2 lg:grid-cols-4">
          {ITEMS.map((it) => (
            <div key={it.title} className="bg-white p-6">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emer-tint"><it.icon className="h-5 w-5 text-emer" /></span>
              <h3 className="mt-4 text-[15.5px] font-semibold text-coal">{it.title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-coal/65">{it.body}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
