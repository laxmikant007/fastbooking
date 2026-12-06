"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LayoutGrid, CalendarCheck, CalendarDays, Settings2, BarChart3, LogOut, Menu, X } from "lucide-react";
import clsx from "clsx";
import { useAuth } from "@/lib/auth";
import { Spinner } from "@/components/ui";
import { Logo } from "@/components/Logo";
import { PushRegistrar } from "@/components/PushRegistrar";

// Authorization matrix (spec §6.5): which roles see each workspace area.
const ALL = ["SUPER_ADMIN", "BUSINESS_OWNER", "BRANCH_MANAGER", "RECEPTIONIST", "SERVICE_PROVIDER"];
const NAV: { href: string; label: string; icon: typeof LayoutGrid; roles: string[] }[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutGrid, roles: ALL },
  { href: "/appointments", label: "Bookings", icon: CalendarCheck, roles: ALL },
  { href: "/calendar", label: "Calendar", icon: CalendarDays, roles: ALL },
  { href: "/manage", label: "Manage", icon: Settings2, roles: ["SUPER_ADMIN", "BUSINESS_OWNER", "BRANCH_MANAGER"] },
  { href: "/reports", label: "Reports", icon: BarChart3, roles: ["SUPER_ADMIN", "BUSINESS_OWNER", "BRANCH_MANAGER"] },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const path = (pathname || "/").replace(/\/+$/, "") || "/"; // trailing-slash safe

  useEffect(() => {
    if (!loading && (!user || user.role === "CUSTOMER")) router.replace("/login");
  }, [loading, user, router]);
  // Enforce the authorization matrix at the route level: a role that can't see an area is bounced to Overview.
  useEffect(() => {
    if (loading || !user) return;
    const item = NAV.find((n) => n.href === path);
    if (item && !item.roles.includes(user.role)) router.replace("/dashboard");
  }, [loading, user, path, router]);
  useEffect(() => { setOpen(false); }, [pathname]);

  if (loading || !user) return <div className="flex min-h-screen items-center justify-center bg-mist"><Spinner /></div>;

  const nav = NAV.filter((n) => n.roles.includes(user.role));
  const title = NAV.find((n) => n.href === path)?.label ?? "Overview";
  const initials = (user.name || user.email || "U").slice(0, 2).toUpperCase();

  const SidebarInner = (
    <>
      <div className="flex h-16 items-center px-5">
        <Link href="/dashboard" aria-label="FastBooking"><Logo className="h-7" /></Link>
      </div>
      <div className="px-3">
        <div className="px-3 pb-2 pt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-ash">Workspace</div>
        <nav className="space-y-0.5">
          {nav.map((n) => {
            const active = path === n.href;
            return (
              <Link key={n.href} href={n.href}
                className={clsx("flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] transition",
                  active ? "bg-brand/10 font-medium text-brand" : "text-coal/70 hover:bg-mist hover:text-coal")}>
                <n.icon className={clsx("h-[18px] w-[18px]", active ? "text-brand" : "text-ash")} />
                {n.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="mt-auto border-t border-hair p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/10 text-[12px] font-semibold text-brand">{initials}</span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium text-coal">{user.name || user.email}</div>
            <div className="truncate text-[11px] text-ash">{user.role.replace("_", " ")}</div>
          </div>
          <button onClick={() => { logout(); router.push("/login"); }} aria-label="Sign out" className="grid h-8 w-8 place-items-center rounded-lg text-ash transition hover:bg-mist hover:text-red-600">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-mist">
      {/* sidebar (fixed on md+) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-hair bg-white md:flex">{SidebarInner}</aside>

      {/* mobile off-canvas */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-coal/30" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col border-r border-hair bg-white">{SidebarInner}</aside>
        </div>
      )}

      <div className="md:pl-64">
        {/* top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-hair bg-white/85 px-5 backdrop-blur">
          <div className="flex items-center gap-3">
            <button onClick={() => setOpen(true)} className="grid h-9 w-9 place-items-center rounded-lg border border-hair text-coal md:hidden" aria-label="Menu">
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <h1 className="text-[17px] font-semibold tracking-tight text-coal">{title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[12px] font-medium text-emerald-700 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-brand/10 text-[12px] font-semibold text-brand">{initials}</span>
          </div>
        </header>
        <main className="mx-auto max-w-[1200px] p-5 sm:p-6 lg:p-8">{children}</main>
      </div>
      <PushRegistrar />
    </div>
  );
}
