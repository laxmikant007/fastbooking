"use client";
import Link from "next/link";
import clsx from "clsx";
import { Container, Eyebrow, Reveal, btn } from "./primitives";
import { DashboardPreview } from "./DashboardPreview";

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <Container className="pt-14 sm:pt-20 lg:pt-24">
        <div className="grid items-end gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16">
          {/* left */}
          <Reveal className="pb-6 lg:pb-14">
            <Eyebrow>The operating system for service businesses</Eyebrow>
            <h1 className="mt-5 font-serif text-[40px] font-normal leading-[1.03] tracking-[-0.025em] text-coal sm:text-[56px] lg:text-[64px]">
              Every location.
              <br />
              One seamless way to manage bookings.
            </h1>
            <p className="mt-6 max-w-[34rem] text-[17px] leading-relaxed text-coal/70 sm:text-[18px]">
              Manage your branches, teams, appointments and payments from one place. Give your customers a
              faster, simpler way to book.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href="#showcase" className={btn.ink}>Explore the platform</a>
              <Link href="/book" className={btn.outline}>Book an appointment</Link>
            </div>
            <p className="mt-6 text-[13.5px] text-ash">
              Built for multi-location businesses&nbsp;·&nbsp;Real-time availability&nbsp;·&nbsp;Secure bookings
            </p>
          </Reveal>

          {/* right — product preview */}
          <Reveal delay={120} className="relative">
            <div aria-hidden className="pointer-events-none absolute -inset-x-8 -top-10 bottom-0 -z-10 rounded-[40px] bg-emer-tint/60 blur-2xl" />
            <DashboardPreview />
          </Reveal>
        </div>
      </Container>
      <div className={clsx("mt-16 border-b border-hair sm:mt-20")} />
    </section>
  );
}
