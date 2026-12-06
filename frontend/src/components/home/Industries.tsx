import { Scissors, Stethoscope, HeartPulse, Car } from "lucide-react";
import { Container, Display } from "./primitives";

const INDUSTRIES = [
  { icon: Scissors, title: "Salons & Beauty", body: "Chairs, stylists and services across locations, with memberships and repeat clients.", use: "e.g. a 4-branch salon chain booking cuts, color and spa by stylist." },
  { icon: Stethoscope, title: "Healthcare & Clinics", body: "Providers, rooms and equipment scheduled together, with patient history on hand.", use: "e.g. a dental group matching consults to a dentist and a chair." },
  { icon: HeartPulse, title: "Wellness & Fitness", body: "Classes, therapists and sessions with packages and recurring appointments.", use: "e.g. a physio studio selling 10-session plans and tracking usage." },
  { icon: Car, title: "Automotive Services", body: "Service bays, technicians and job slots, with clear status and payment.", use: "e.g. a car-care centre reserving a bay and a technician per job." },
];

export function Industries() {
  return (
    <section id="industries" className="scroll-mt-20 border-t border-hair bg-mist">
      <Container className="py-20 lg:py-28">
        <div className="max-w-2xl">
          <Display as="h2" className="text-[32px] leading-[1.08] sm:text-[44px]">
            Built for businesses that run on appointments.
          </Display>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2">
          {INDUSTRIES.map((it) => (
            <div key={it.title} className="group rounded-2xl border border-hair bg-white p-6 transition hover:border-hair-strong">
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emer-tint"><it.icon className="h-[22px] w-[22px] text-emer" /></span>
                <div>
                  <h3 className="text-[18px] font-medium text-coal">{it.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-coal/70">{it.body}</p>
                </div>
              </div>
              <p className="mt-4 border-t border-hair pt-4 text-[13px] italic leading-relaxed text-ash">{it.use}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
