"use client";
import clsx from "clsx";
import { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("card p-5", className)}>{children}</div>;
}

export function Button({ variant = "primary", className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" }) {
  return <button className={clsx(variant === "primary" ? "btn-primary" : "btn-ghost", "disabled:opacity-50", className)} {...props} />;
}

export function Input({ label, className, ...props }: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <label className="block">
      {label && <span className="label">{label}</span>}
      <input className={clsx("input", className)} {...props} />
    </label>
  );
}

export function Select({ label, children, className, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <label className="block">
      {label && <span className="label">{label}</span>}
      <select className={clsx("input", className)} {...props}>
        {children}
      </select>
    </label>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="card p-5">
      <div className="text-xs uppercase tracking-wide text-mute">{label}</div>
      <div className="mt-1 text-3xl font-semibold">{value}</div>
      {hint && <div className="mt-1 text-xs text-mute">{hint}</div>}
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  CONFIRMED: "bg-acc/15 text-acc",
  COMPLETED: "bg-sky-500/15 text-sky-300",
  CANCELLED: "bg-rose-500/15 text-rose-300",
  NO_SHOW: "bg-amber-500/15 text-amber-300",
  PENDING: "bg-slate-500/20 text-slate-300",
};
export function StatusPill({ status }: { status: string }) {
  return <span className={clsx("pill", STATUS_COLORS[status] ?? "bg-slate-500/20 text-slate-300")}>{status}</span>;
}

export function Spinner() {
  return <div className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-acc" />;
}
