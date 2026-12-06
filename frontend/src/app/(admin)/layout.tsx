"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Spinner } from "@/components/ui";
import { PushRegistrar } from "@/components/PushRegistrar";

const NAV = [
  ["/dashboard", "Overview"],
  ["/appointments", "Appointments"],
  ["/calendar", "Calendar"],
  ["/manage", "Manage"],
  ["/reports", "Reports"],
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && (!user || user.role === "CUSTOMER")) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) return <div className="flex min-h-screen items-center justify-center"><Spinner /></div>;

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-60 shrink-0 border-r border-line bg-ink-800/50 p-4 sm:block">
        <Link href="/dashboard" className="text-lg font-semibold">Fast<span className="text-acc">Booking</span></Link>
        <nav className="mt-6 space-y-1">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href}
              className={`block rounded-lg px-3 py-2 text-sm ${pathname === href ? "bg-acc/15 text-acc" : "text-mute hover:bg-ink-700 hover:text-slate-100"}`}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-8 border-t border-line pt-4 text-xs text-mute">
          <div className="text-slate-300">{user.name || user.email}</div>
          <div className="mt-0.5">{user.role}</div>
          <button onClick={() => { logout(); router.push("/login"); }} className="mt-3 text-rose-400 hover:underline">Sign out</button>
        </div>
      </aside>
      <main className="flex-1 overflow-x-hidden p-6">{children}</main>
      <PushRegistrar />
    </div>
  );
}
