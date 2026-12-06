"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CalendarCheck, User, LogOut, ChevronDown } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Logo } from "@/components/Logo";

function Avatar({ url, initials, size = "h-7 w-7" }: { url?: string | null; initials: string; size?: string }) {
  if (url) return <img src={url} alt="" referrerPolicy="no-referrer" className={`${size} rounded-full object-cover`} />;
  return <span className={`grid ${size} place-items-center rounded-full bg-brand/10 text-[11px] font-semibold text-brand`}>{initials}</span>;
}

export function CustomerNav() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  const initials = (user?.name || user?.email || "U").slice(0, 2).toUpperCase();
  const firstName = user?.name ? user.name.split(" ")[0] : user?.email?.split("@")[0] || "Account";

  return (
    <header className="sticky top-0 z-40 border-b border-hair bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 lg:px-8">
        <Link href="/me" aria-label="FastBooking — Stays"><Logo className="h-7" /></Link>
        <nav className="hidden items-center gap-1 md:flex">
          <Link href="/me" className="rounded-lg px-3 py-2 text-[14px] font-medium text-coal hover:bg-mist">Stays</Link>
          <Link href="/me/bookings" className="rounded-lg px-3 py-2 text-[14px] font-medium text-ash hover:bg-mist hover:text-coal">My bookings</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/me/bookings" className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-medium text-ash hover:text-coal sm:inline-flex md:hidden lg:inline-flex">
            <CalendarCheck className="h-4 w-4" /> Trips
          </Link>
          <div className="relative" ref={ref}>
            <button onClick={() => setOpen((v) => !v)} className="flex items-center gap-2 rounded-full border border-hair py-1 pl-3 pr-1.5 transition hover:shadow-hair">
              <span className="hidden max-w-[120px] truncate text-[13px] font-medium text-coal sm:block">{firstName}</span>
              <Avatar url={user?.avatarUrl} initials={initials} />
              <ChevronDown className="h-3.5 w-3.5 text-ash" />
            </button>
            {open && (
              <div className="absolute right-0 top-full mt-2 w-56 overflow-hidden rounded-xl border border-hair bg-white py-1 shadow-float">
                <div className="flex items-center gap-3 border-b border-hair px-4 py-3">
                  <Avatar url={user?.avatarUrl} initials={initials} size="h-9 w-9" />
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold text-coal">{user?.name || "Guest"}</div>
                    <div className="truncate text-[12px] text-ash">{user?.email}</div>
                  </div>
                </div>
                <MenuLink href="/me/profile" icon={User} label="My profile" />
                <MenuLink href="/me/bookings" icon={CalendarCheck} label="My bookings" />
                <button onClick={() => { logout(); router.push("/login"); }}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-[14px] text-coal transition hover:bg-mist">
                  <LogOut className="h-4 w-4 text-ash" /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

function MenuLink({ href, icon: Icon, label }: { href: string; icon: typeof User; label: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 px-4 py-2.5 text-[14px] text-coal transition hover:bg-mist">
      <Icon className="h-4 w-4 text-ash" /> {label}
    </Link>
  );
}
