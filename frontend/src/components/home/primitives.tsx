"use client";
import clsx from "clsx";
import { useEffect, useRef, useState, ReactNode, ElementType } from "react";

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("mx-auto w-full max-w-[1200px] px-5 sm:px-6 lg:px-8", className)}>{children}</div>;
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={clsx("text-[12px] font-semibold uppercase tracking-[0.16em] text-emer", className)}>{children}</span>
  );
}

/** Serif display heading. */
export function Display({ as: As = "h2", children, className }: { as?: ElementType; children: ReactNode; className?: string }) {
  return (
    <As className={clsx("font-serif font-normal tracking-[-0.02em] text-coal", className)}>{children}</As>
  );
}

export const btn = {
  brand: "inline-flex items-center justify-center gap-2 rounded-xl bg-emer px-5 py-3 text-[15px] font-medium text-white transition hover:bg-emer-dark",
  ink: "inline-flex items-center justify-center gap-2 rounded-xl bg-coal px-5 py-3 text-[15px] font-medium text-white transition hover:bg-coal/90",
  outline: "inline-flex items-center justify-center gap-2 rounded-xl border border-hair-strong bg-white px-5 py-3 text-[15px] font-medium text-coal transition hover:bg-mist",
};

/** One restrained reveal — a short fade/rise used only on the hero, not on every section. */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setShown(true), { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={clsx("transition-all duration-700 ease-out", shown ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0", className)}
    >
      {children}
    </div>
  );
}
