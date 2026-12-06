import { CalendarCheck, Lock, Server, BadgeCheck, Layers, RefreshCw } from "lucide-react";
import { Container, Display, Eyebrow } from "./primitives";

const POINTS = [
  { icon: CalendarCheck, title: "Rules-based availability", body: "Slots come from branch hours, staff schedules, resources and live bookings." },
  { icon: Lock, title: "Concurrency-safe reservations", body: "Two people can't take the same slot — holds are serialized and verified." },
  { icon: Server, title: "Redis-based booking protection", body: "A distributed lock backs every reservation, with a database invariant behind it." },
  { icon: BadgeCheck, title: "Payment webhook verification", body: "Bookings confirm only from a signature-verified payment event." },
  { icon: Layers, title: "Multi-tenant data isolation", body: "Every query is scoped to its business and branch, enforced at the API." },
  { icon: RefreshCw, title: "Real-time synchronization", body: "Changes propagate to every connected dashboard as they happen." },
];

export function Trust() {
  return (
    <section className="border-t border-hair">
      <Container className="py-20 lg:py-28">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <Eyebrow>Reliability</Eyebrow>
            <Display as="h2" className="mt-5 text-[32px] leading-[1.08] sm:text-[42px]">
              Reliable scheduling. Confident operations.
            </Display>
            <p className="mt-5 max-w-sm text-[16px] leading-relaxed text-coal/70">
              The parts customers never see are the ones that keep every booking correct under load.
            </p>
          </div>
          <div className="divide-y divide-hair">
            {POINTS.map((p) => (
              <div key={p.title} className="flex gap-4 py-5 first:pt-0">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-hair bg-white"><p.icon className="h-5 w-5 text-emer" /></span>
                <div>
                  <h3 className="text-[16px] font-medium text-coal">{p.title}</h3>
                  <p className="mt-1 text-[14.5px] leading-relaxed text-coal/70">{p.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
