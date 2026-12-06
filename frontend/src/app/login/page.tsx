"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { GoogleSignIn } from "@/components/GoogleSignIn";

function LoginInner() {
  const { login, register, loginWithGoogle } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const [mode, setMode] = useState<"signin" | "signup">(next ? "signup" : "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onGoogle(idToken: string) {
    setError("");
    try { const user = await loginWithGoogle(idToken); go(user.role); }
    catch (err) { setError((err as Error).message); }
  }

  function go(role: string) {
    if (next) router.push(next);
    else router.push(role === "CUSTOMER" ? "/me" : "/dashboard");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const user = mode === "signup"
        ? await register({ name, email, password })
        : await login(email, password);
      go(user.role);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const inputCls = "w-full rounded-xl border border-hair-strong bg-white px-3.5 py-2.5 text-[14.5px] text-coal outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15";
  const isSignup = mode === "signup";

  return (
    <main className="flex min-h-screen flex-col bg-mist">
      <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between px-6 py-5">
        <Link href="/"><Logo className="h-7" /></Link>
        <Link href="/" className="flex items-center gap-1.5 text-[14px] text-ash transition hover:text-coal"><ArrowLeft className="h-4 w-4" /> Back to home</Link>
      </div>

      <div className="flex flex-1 items-center justify-center px-6 pb-16">
        <div className="w-full max-w-[420px]">
          <div className="rounded-2xl border border-hair bg-white p-7 shadow-card">
            {/* Sign in / Create account toggle */}
            <div className="flex rounded-xl bg-mist p-1 text-[13.5px] font-medium">
              <button onClick={() => { setMode("signin"); setError(""); }}
                className={`flex-1 rounded-lg px-3 py-1.5 transition ${!isSignup ? "bg-white text-coal shadow-hair" : "text-ash"}`}>Sign in</button>
              <button onClick={() => { setMode("signup"); setError(""); }}
                className={`flex-1 rounded-lg px-3 py-1.5 transition ${isSignup ? "bg-white text-coal shadow-hair" : "text-ash"}`}>Create account</button>
            </div>

            <h1 className="mt-5 text-[22px] font-semibold tracking-tight text-coal">{isSignup ? "Create your account" : "Sign in"}</h1>
            <p className="mt-1 text-[14px] text-ash">
              {isSignup ? "Register once to book and manage your stays." : next ? "Sign in to continue to your booking." : "Welcome back. Use a seeded demo login or your own account."}
            </p>

            <div className="mt-6 flex justify-center">
              <GoogleSignIn onToken={onGoogle} />
            </div>

            <div className="my-5 flex items-center gap-3 text-[12px] text-ash">
              <span className="h-px flex-1 bg-hair" /> or <span className="h-px flex-1 bg-hair" />
            </div>

            <form onSubmit={submit} className="space-y-4">
              {isSignup && (
                <label className="block">
                  <span className="mb-1 block text-[13px] font-medium text-coal">Full name</span>
                  <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="Your name" />
                </label>
              )}
              <label className="block">
                <span className="mb-1 block text-[13px] font-medium text-coal">Email</span>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="you@example.com" />
              </label>
              <label className="block">
                <span className="mb-1 block text-[13px] font-medium text-coal">Password</span>
                <div className="relative">
                  <input type={showPwd ? "text" : "password"} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputCls} pr-11`} placeholder={isSignup ? "At least 6 characters" : ""} />
                  <button type="button" onClick={() => setShowPwd((v) => !v)} aria-label={showPwd ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 grid w-11 place-items-center text-ash transition hover:text-coal">
                    {showPwd ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                  </button>
                </div>
              </label>
              {error && <p className="text-[13px] text-red-600">{error}</p>}
              <button type="submit" disabled={busy}
                className="w-full rounded-xl bg-brand px-4 py-2.5 text-[15px] font-medium text-white transition hover:bg-brand-dark disabled:opacity-50">
                {busy ? (isSignup ? "Creating…" : "Signing in…") : isSignup ? "Create account" : "Sign in"}
              </button>
            </form>
          </div>

          <div className="mt-4 rounded-xl border border-hair bg-white p-4 text-[12px] text-ash">
            <div className="font-medium text-coal">Demo staff logins</div>
            <div className="mt-1.5 space-y-0.5">
              <div>Super admin · <span className="font-mono">admin@fastbooking.com</span> / <span className="font-mono">Demo@1234</span></div>
              <div>owner@ · manager@ · reception@ · frontdesk@ <span className="text-ash/70">sunrise.fastbooking.test</span></div>
              <div>Guest · <span className="font-mono">guest@fastbooking.com</span> · others <span className="font-mono">Password123!</span></div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-mist" />}>
      <LoginInner />
    </Suspense>
  );
}
