"use client";
import { CreditCard, Smartphone, Bitcoin, X, Loader2, ArrowRight } from "lucide-react";
import { inr, fmtStay } from "@/lib/hotels";

export interface StaySummary { hotel?: string; room?: string; checkIn: string; checkOut: string; nights: number; guests: number; rooms: number }

export function PaymentChooser({ open, total, busy, methods, stay, onPick, onClose }: {
  open: boolean; total?: number; busy: boolean;
  methods: { stripe: boolean; razorpay: boolean; nowpayments: boolean };
  stay?: StaySummary;
  onPick: (p: "razorpay" | "stripe" | "nowpayments") => void; onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={busy ? undefined : onClose}>
      <div className="w-full max-w-md rounded-t-2xl bg-white p-6 shadow-float sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-[18px] font-semibold text-coal">Review &amp; pay</h3>
            {total != null && <p className="mt-0.5 text-[13.5px] text-ash">Total payable · <span className="font-semibold text-coal">{inr(total)}</span></p>}
          </div>
          <button onClick={onClose} disabled={busy} className="grid h-8 w-8 place-items-center rounded-lg text-ash hover:bg-mist disabled:opacity-40" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>

        {stay && (
          <div className="mt-4 rounded-xl border border-hair bg-mist/50 p-3">
            {stay.hotel && <div className="text-[14px] font-semibold text-coal">{stay.hotel}</div>}
            {stay.room && <div className="text-[12.5px] text-ash">{stay.room}</div>}
            <div className="mt-2 flex items-center justify-between">
              <div><div className="text-[10px] font-semibold uppercase text-ash">Check-in</div><div className="text-[13px] font-semibold text-coal">{fmtStay(stay.checkIn)}</div></div>
              <div className="flex flex-col items-center px-2 text-ash"><span className="text-[10px]">{stay.nights} night{stay.nights > 1 ? "s" : ""}</span><ArrowRight className="h-4 w-4" /></div>
              <div className="text-right"><div className="text-[10px] font-semibold uppercase text-ash">Check-out</div><div className="text-[13px] font-semibold text-coal">{fmtStay(stay.checkOut)}</div></div>
            </div>
            <div className="mt-2 border-t border-hair pt-2 text-center text-[11.5px] text-ash">{stay.guests} guest{stay.guests > 1 ? "s" : ""} · {stay.rooms} room{stay.rooms > 1 ? "s" : ""}</div>
          </div>
        )}
        <p className="mt-4 text-[13px] font-medium text-coal">Choose how to pay</p>

        <div className="mt-5 space-y-3">
          {methods.razorpay && (
            <Option icon={Smartphone} title="Razorpay" subtitle="UPI · Cards · Net banking · Wallets" badge="Recommended in India" busy={busy} onClick={() => onPick("razorpay")} />
          )}
          {methods.stripe && (
            <Option icon={CreditCard} title="Card payment" subtitle="International & domestic cards (Stripe)" busy={busy} onClick={() => onPick("stripe")} />
          )}
          {methods.nowpayments && (
            <Option icon={Bitcoin} title="Crypto" subtitle="BTC, ETH, USDT & 100+ coins (NOWPayments)" badge="Web3" busy={busy} onClick={() => onPick("nowpayments")} />
          )}
        </div>
        <p className="mt-4 text-center text-[12px] text-ash">Payments are processed securely. You can review before confirming.</p>
      </div>
    </div>
  );
}

function Option({ icon: Icon, title, subtitle, badge, busy, onClick }: {
  icon: typeof CreditCard; title: string; subtitle: string; badge?: string; busy: boolean; onClick: () => void;
}) {
  return (
    <button onClick={onClick} disabled={busy}
      className="flex w-full items-center gap-4 rounded-xl border border-hair p-4 text-left transition hover:border-brand hover:bg-brand/5 disabled:opacity-60">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand"><Icon className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2"><span className="text-[15px] font-semibold text-coal">{title}</span>{badge && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700">{badge}</span>}</span>
        <span className="mt-0.5 block text-[12.5px] text-ash">{subtitle}</span>
      </span>
      {busy && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-ash" />}
    </button>
  );
}
