import { Container, Display } from "./primitives";
import { BranchesPreview, SchedulePreview, TeamPreview, PaymentsPreview } from "./previews";

const FEATURES = [
  { title: "Multi-location management", body: "Run every branch from a single workspace while keeping local operations independent — hours, services, pricing and staff per location.", preview: <BranchesPreview /> },
  { title: "Intelligent scheduling", body: "Find available appointment slots using real staff schedules, business hours, resources and existing bookings — never a hardcoded time.", preview: <SchedulePreview /> },
  { title: "Team management", body: "Manage employees, working hours, service assignments and availability across branches, with one person able to work in several places.", preview: <TeamPreview /> },
  { title: "Payments and customers", body: "Keep bookings, payments, customer histories and business operations connected, from the first reminder to the final receipt.", preview: <PaymentsPreview /> },
];

export function Showcase() {
  return (
    <section id="showcase" className="scroll-mt-20">
      <Container className="py-20 lg:py-28">
        <div className="max-w-2xl">
          <Display as="h2" className="text-[32px] leading-[1.08] sm:text-[44px]">
            Everything your business needs. Nothing you don&rsquo;t.
          </Display>
        </div>

        <div className="mt-14 space-y-16 lg:space-y-24">
          {FEATURES.map((f, i) => (
            <div key={f.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
              <div className={i % 2 === 1 ? "lg:order-2" : ""}>
                <Display as="h3" className="text-[24px] leading-tight sm:text-[28px]">{f.title}</Display>
                <p className="mt-4 max-w-md text-[16px] leading-relaxed text-coal/70">{f.body}</p>
              </div>
              <div className={i % 2 === 1 ? "lg:order-1" : ""}>{f.preview}</div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
