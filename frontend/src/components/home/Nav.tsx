"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import clsx from "clsx";
import { btn } from "./primitives";

const LINKS = [
  { label: "Platform", href: "#showcase" },
  { label: "Solutions", href: "#industries" },
  { label: "Features", href: "#capabilities" },
  { label: "Resources", href: "#how" },
];

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={clsx("sticky top-0 z-50 bg-white/85 backdrop-blur transition-shadow", scrolled ? "border-b border-hair shadow-hair" : "border-b border-transparent")}>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-emer text-[15px] font-bold text-white">F</span>
          <span className="text-[17px] font-semibold tracking-tight text-coal">FastBooking</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-[14px] text-coal/70 transition hover:bg-mist hover:text-coal">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link href="/login" className="rounded-lg px-3 py-2 text-[14px] font-medium text-coal/80 transition hover:text-coal">Sign in</Link>
          <Link href="/login" className={clsx(btn.brand, "px-4 py-2 text-[14px]")}>Get started</Link>
        </div>

        <button onClick={() => setOpen((v) => !v)} className="grid h-9 w-9 place-items-center rounded-lg border border-hair text-coal md:hidden" aria-label="Menu">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-hair bg-white md:hidden">
          <div className="space-y-1 px-5 py-4">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2.5 text-[15px] text-coal/80 hover:bg-mist">
                {l.label}
              </a>
            ))}
            <div className="flex gap-2 pt-2">
              <Link href="/login" className={clsx(btn.outline, "flex-1 py-2.5 text-[14px]")}>Sign in</Link>
              <Link href="/login" className={clsx(btn.brand, "flex-1 py-2.5 text-[14px]")}>Get started</Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
