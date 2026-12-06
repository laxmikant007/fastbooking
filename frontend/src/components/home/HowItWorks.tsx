import { Search, CalendarClock, CheckCircle2 } from "lucide-react";
import { Container, Display } from "./primitives";

const STEPS = [
  { n: "01", icon: Search, title: "Discover", body: "Customers select a branch and the service they need." },
  { n: "02", icon: CalendarClock, title: "Choose a time", body: "The availability engine finds suitable slots based on real business rules." },
  { n: "03", icon: CheckCircle2, title: "Confirm", body: "Customers complete the booking and receive confirmation." },
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 border-t border-hair">
      <Container className="py-20 lg:py-28">
        <div className="max-w-2xl">
          <Display as="h2" className="text-[32px] leading-[1.08] sm:text-[44px]">
            From first click to confirmed booking.
          </Display>
        </div>
        <div className="relative mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
          <div aria-hidden className="absolute left-0 right-0 top-6 hidden border-t border-dashed border-hair md:block" />
          {STEPS.map((s) => (
            <div key={s.n} className="relative">
              <div className="flex items-center gap-4">
                <span className="relative z-10 grid h-12 w-12 place-items-center rounded-full border border-hair bg-white shadow-hair">
                  <s.icon className="h-5 w-5 text-emer" />
                </span>
                <span className="font-serif text-[40px] leading-none text-coal/15">{s.n}</span>
              </div>
              <h3 className="mt-5 text-[19px] font-medium text-coal">{s.title}</h3>
              <p className="mt-2 max-w-xs text-[15px] leading-relaxed text-coal/70">{s.body}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
