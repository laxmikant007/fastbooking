import Link from "next/link";

const COLS: { heading: string; links: { label: string; href: string }[] }[] = [
  { heading: "Platform", links: [
    { label: "Features", href: "#capabilities" },
    { label: "Branch management", href: "#showcase" },
    { label: "Scheduling", href: "#how" },
    { label: "Payments", href: "#showcase" },
  ] },
  { heading: "Solutions", links: [
    { label: "Salons", href: "#industries" },
    { label: "Clinics", href: "#industries" },
    { label: "Wellness", href: "#industries" },
    { label: "Automotive", href: "#industries" },
  ] },
  { heading: "Company", links: [
    { label: "About", href: "#showcase" },
    { label: "Contact", href: "mailto:hello@fastbooking.laxmikant.space" },
    { label: "Support", href: "mailto:support@fastbooking.laxmikant.space" },
  ] },
  { heading: "Account", links: [
    { label: "Sign in", href: "/login" },
    { label: "Customer booking", href: "/book" },
  ] },
];

export function Footer() {
  return (
    <footer className="bg-night text-white">
      <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div className="max-w-xs">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-emer text-[15px] font-bold text-white">F</span>
              <span className="text-[17px] font-semibold tracking-tight">FastBooking</span>
            </div>
            <p className="mt-4 text-[14px] leading-relaxed text-white/60">
              One platform to run multi-location service businesses — and a faster way for customers to book.
            </p>
          </div>
          {COLS.map((c) => (
            <div key={c.heading}>
              <h4 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#7fc6a6]">{c.heading}</h4>
              <ul className="mt-4 space-y-2.5">
                {c.links.map((l) => (
                  <li key={l.label}>
                    {l.href.startsWith("/") ? (
                      <Link href={l.href} className="text-[14px] text-white/70 transition hover:text-white">{l.label}</Link>
                    ) : (
                      <a href={l.href} className="text-[14px] text-white/70 transition hover:text-white">{l.label}</a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-[13px] text-white/50 sm:flex-row sm:items-center">
          <span>© {new Date().getFullYear()} FastBooking. All rights reserved.</span>
          <span>Built for multi-location service businesses.</span>
        </div>
      </div>
    </footer>
  );
}
