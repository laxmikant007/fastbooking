"use client";
/* eslint-disable @next/next/no-img-element */
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { GoogleSignIn } from "@/components/GoogleSignIn";

const HERO = "/login-hero.jpg";

function HeroPanel({ className = "", logoDark = true, tall = true }: { className?: string; logoDark?: boolean; tall?: boolean }) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <img src={HERO} alt="A cosy hotel stay with scenic mountain views" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-black/25" />
      {logoDark && <div className="absolute left-8 top-8"><Logo dark className="h-7" /></div>}
      {tall && (
        <div className="absolute inset-x-8 bottom-12 max-w-sm text-white">
          <h2 className="font-serif text-[29px] leading-[1.15] tracking-tight">Every stay starts with a better booking.</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-white/85">Discover exceptional stays, explore beautiful places, and book your next experience with confidence.</p>
        </div>
      )}
    </div>
  );
}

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
  const isSignup = mode === "signup";

  function go(role: string) { router.push(next || (role === "CUSTOMER" ? "/me" : "/dashboard")); }

  async function onGoogle(idToken: string) {
    setError("");
    try { const user = await loginWithGoogle(idToken); go(user.role); }
    catch (err) { setError((err as Error).message); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const user = isSignup ? await register({ name, email, password }) : await login(email, password);
      go(user.role);
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  const input = "w-full rounded-[11px] border border-[#E7E9EE] bg-white px-3.5 py-2.5 text-[14.5px] text-[#172033] outline-none transition placeholder:text-[#9AA0AC] focus:border-brand focus:ring-4 focus:ring-brand/10";
  const label = "mb-1.5 block text-[13px] font-medium text-[#172033]";

  return (
    <main className="min-h-screen bg-[#FAFAF8] lg:grid lg:grid-cols-2">
      {/* Mobile banner (top) */}
      <HeroPanel className="h-[28vh] min-h-[180px] lg:hidden" tall={false} />

      {/* LEFT — form */}
      <section className="flex flex-col px-5 py-8 sm:px-10 lg:px-0">
        <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col">
          <div className="mb-8 flex items-center justify-between">
            <Link href="/" className="hidden lg:block"><Logo className="h-7" /></Link>
            <Link href="/" className="ml-auto flex items-center gap-1.5 text-[13.5px] text-[#737B89] transition hover:text-[#172033]">
              <ArrowLeft className="h-4 w-4" /> Back to home
            </Link>
          </div>

          <div className="flex flex-1 flex-col justify-center">
            <div className="animate-[fadeUp_0.4s_ease]">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-brand">{isSignup ? "Join FastBooking" : "Welcome back"}</p>
              <h1 className="mt-2 text-[28px] font-semibold tracking-tight text-[#172033]">{isSignup ? "Create your account" : "Sign in"}</h1>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[#737B89]">
                {isSignup ? "Register once to book and manage your stays across every FastBooking hotel." : next ? "Sign in to continue to your booking." : "Welcome back. Sign in to continue discovering and booking your next stay."}
              </p>

              <div className="mt-7 flex justify-center">
                <GoogleSignIn onToken={onGoogle} />
              </div>

              <div className="my-6 flex items-center gap-3 text-[12px] text-[#9AA0AC]">
                <span className="h-px flex-1 bg-[#E7E9EE]" /> or continue with email <span className="h-px flex-1 bg-[#E7E9EE]" />
              </div>

              <form onSubmit={submit} className="space-y-4">
                {isSignup && (
                  <div>
                    <label className={label}>Full name</label>
                    <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className={input} placeholder="Your name" />
                  </div>
                )}
                <div>
                  <label className={label}>Email address</label>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={input} placeholder="you@example.com" />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <label className={label}>Password</label>
                    {!isSignup && <button type="button" onClick={() => setError("Password reset is coming soon — use Google or a demo login below.")} className="mb-1.5 text-[12.5px] font-medium text-brand hover:underline">Forgot password?</button>}
                  </div>
                  <div className="relative">
                    <input type={showPwd ? "text" : "password"} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className={`${input} pr-11`} placeholder={isSignup ? "At least 6 characters" : "••••••••"} />
                    <button type="button" onClick={() => setShowPwd((v) => !v)} aria-label={showPwd ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-[#9AA0AC] transition hover:text-[#172033]">
                      {showPwd ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                    </button>
                  </div>
                </div>

                {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-600">{error}</p>}

                <button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-[11px] bg-brand py-3 text-[15px] font-semibold text-white transition hover:bg-brand-dark active:scale-[0.99] disabled:opacity-60">
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {busy ? (isSignup ? "Creating account…" : "Signing in…") : isSignup ? "Create account" : "Sign in"}
                </button>
              </form>

              <p className="mt-6 text-center text-[14px] text-[#737B89]">
                {isSignup ? "Already have an account?" : "Don’t have an account?"}{" "}
                <button onClick={() => { setMode(isSignup ? "signin" : "signup"); setError(""); }} className="font-semibold text-brand hover:underline">
                  {isSignup ? "Sign in" : "Create account"}
                </button>
              </p>

              <details className="mt-8 rounded-xl border border-[#E7E9EE] bg-white/60 px-4 py-3 text-[12.5px] text-[#737B89]">
                <summary className="cursor-pointer select-none font-medium text-[#172033]">Demo logins</summary>
                <div className="mt-2 space-y-0.5">
                  <div>Super admin · <span className="font-mono">admin@fastbooking.com</span> / <span className="font-mono">Demo@1234</span></div>
                  <div>Guest · <span className="font-mono">guest@fastbooking.com</span> / <span className="font-mono">Password123!</span></div>
                  <div>Staff · owner@ · manager@ · reception@ · frontdesk@<span className="text-[#9AA0AC]">sunrise.fastbooking.test</span> · <span className="font-mono">Password123!</span></div>
                </div>
              </details>
            </div>
          </div>
        </div>
      </section>

      {/* RIGHT — hospitality photography (desktop) */}
      <HeroPanel className="hidden lg:block" />
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-[#FAFAF8]" />}>
      <LoginInner />
    </Suspense>
  );
}
