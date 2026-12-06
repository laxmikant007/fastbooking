import Link from "next/link";
import { Container } from "./primitives";

export function FinalCTA() {
  return (
    <section className="border-t border-hair">
      <Container className="py-20 lg:py-24">
        <div className="relative overflow-hidden rounded-[22px] bg-coal px-6 py-16 text-center sm:px-16 sm:py-20">
          <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-emer/20 blur-3xl" />
          <h2 className="relative font-serif text-[36px] font-normal leading-[1.05] tracking-[-0.02em] text-white sm:text-[54px]">
            Make every appointment count.
          </h2>
          <p className="relative mx-auto mt-5 max-w-xl text-[17px] leading-relaxed text-white/70">
            Bring your locations, people and bookings together with FastBooking.
          </p>
          <div className="relative mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link href="/login" className="inline-flex items-center justify-center rounded-xl bg-emer px-6 py-3 text-[15px] font-medium text-white transition hover:bg-emer-dark">
              Get started
            </Link>
            <Link href="/book" className="inline-flex items-center justify-center rounded-xl border border-white/25 bg-white/5 px-6 py-3 text-[15px] font-medium text-white backdrop-blur transition hover:bg-white/10">
              Book an appointment
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
