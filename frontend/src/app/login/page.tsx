"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Logo } from "@/components/Logo";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.23 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z" />
    </svg>
  );
}

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("owner0@fastbooking.test");
  const [password, setPassword] = useState("Password123!");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const user = await login(email, password);
      router.push(user.role === "CUSTOMER" ? "/me" : "/dashboard");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const inputCls = "w-full rounded-xl border border-hair-strong bg-white px-3.5 py-2.5 text-[14.5px] text-coal outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15";

  return (
    <main className="flex min-h-screen flex-col bg-mist">
      <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between px-6 py-5">
        <Link href="/"><Logo className="h-7" /></Link>
        <Link href="/" className="flex items-center gap-1.5 text-[14px] text-ash transition hover:text-coal"><ArrowLeft className="h-4 w-4" /> Back to home</Link>
      </div>

      <div className="flex flex-1 items-center justify-center px-6 pb-16">
        <div className="w-full max-w-[420px]">
          <div className="rounded-2xl border border-hair bg-white p-7 shadow-card">
            <h1 className="text-[22px] font-semibold tracking-tight text-coal">Sign in</h1>
            <p className="mt-1 text-[14px] text-ash">Welcome back. Use a seeded demo login or your own account.</p>

            <button
              onClick={() => setNote("Google sign-in is being set up — please use email for now.")}
              className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-xl border border-hair-strong bg-white px-4 py-2.5 text-[14.5px] font-medium text-coal transition hover:bg-mist">
              <GoogleIcon /> Continue with Google
            </button>
            {note && <p className="mt-2 text-[12.5px] text-ash">{note}</p>}

            <div className="my-5 flex items-center gap-3 text-[12px] text-ash">
              <span className="h-px flex-1 bg-hair" /> or <span className="h-px flex-1 bg-hair" />
            </div>

            <form onSubmit={submit} className="space-y-4">
              <label className="block">
                <span className="mb-1 block text-[13px] font-medium text-coal">Email</span>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
              </label>
              <label className="block">
                <span className="mb-1 block text-[13px] font-medium text-coal">Password</span>
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
              </label>
              {error && <p className="text-[13px] text-red-600">{error}</p>}
              <button type="submit" disabled={busy}
                className="w-full rounded-xl bg-brand px-4 py-2.5 text-[15px] font-medium text-white transition hover:bg-brand-dark disabled:opacity-50">
                {busy ? "Signing in…" : "Sign in"}
              </button>
            </form>
          </div>

          <div className="mt-4 rounded-xl border border-hair bg-white p-4 text-[12px] text-ash">
            <div className="font-medium text-coal">Demo logins · password <span className="font-mono">Password123!</span></div>
            <div className="mt-1.5 space-y-0.5">
              <div>superadmin@ · owner0@ · manager0@ · reception0@</div>
              <div>provider0@ · customer@ <span className="text-ash/70">fastbooking.test</span></div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
