"use client";
import { useQuery } from "@tanstack/react-query";
import { X, Mail, CreditCard, CalendarDays, User, MapPin, CheckCircle2, Loader2, ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { StatusPill } from "@/components/ui";

interface Details {
  booking: { ref: string; hotel?: string | null; city?: string | null; property?: string | null; address?: string | null; room: string; checkIn: string; checkOut: string; nights: number; rooms: number; guests: number; status: string; totalPrice: number; amountPaid: number; policies?: { checkIn?: string; checkOut?: string; cancellation?: string } | null };
  customer: { name?: string | null; email?: string | null; phone?: string | null };
  payment?: { provider: string; amount: number; currency: string; status: string; providerRef: string } | null;
  confirmation: { emailed: boolean; to?: string | null; subject: string };
}

const inr = (n?: number) => `₹${Math.round(n ?? 0).toLocaleString("en-IN")}`;
const fmt = (s: string) => new Date(s).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function BookingDetailsModal({ apptId, onClose }: { apptId: string; onClose: () => void }) {
  const { data, isLoading, isError } = useQuery({ queryKey: ["booking-details", apptId], queryFn: () => api.get<Details>(`/appointments/${apptId}/details`) });

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white shadow-float sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 flex items-center justify-between border-b border-hair bg-white px-5 py-3.5">
          <h3 className="text-[16px] font-semibold text-coal">Booking details</h3>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-ash hover:bg-mist" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>

        {isLoading && <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-ash" /></div>}
        {isError && <p className="px-5 py-10 text-center text-[14px] text-ash">Could not load this booking.</p>}

        {data && (
          <div className="space-y-5 p-5">
            {/* header: hotel + ref + status */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[17px] font-semibold text-coal">{data.booking.hotel || "Hotel"}</div>
                {(data.booking.property || data.booking.city) && <div className="mt-0.5 flex items-center gap-1 text-[13px] text-ash"><MapPin className="h-3.5 w-3.5" />{data.booking.property || data.booking.city}</div>}
              </div>
              <div className="text-right"><StatusPill status={data.booking.status} /><div className="mt-1 font-mono text-[11px] text-ash">{data.booking.ref}</div></div>
            </div>

            {/* dates */}
            <div className="rounded-xl border border-hair bg-mist/50 p-3">
              <div className="flex items-center justify-between">
                <div><div className="text-[10px] font-semibold uppercase text-ash">Check-in</div><div className="text-[13.5px] font-semibold text-coal">{fmt(data.booking.checkIn)}</div></div>
                <div className="flex flex-col items-center px-2 text-ash"><span className="text-[10px]">{data.booking.nights} night{data.booking.nights > 1 ? "s" : ""}</span><ArrowRight className="h-4 w-4" /></div>
                <div className="text-right"><div className="text-[10px] font-semibold uppercase text-ash">Check-out</div><div className="text-[13.5px] font-semibold text-coal">{fmt(data.booking.checkOut)}</div></div>
              </div>
              <div className="mt-2 border-t border-hair pt-2 text-center text-[12px] text-ash">{data.booking.room} · {data.booking.guests} guest{data.booking.guests > 1 ? "s" : ""} · {data.booking.rooms} room{data.booking.rooms > 1 ? "s" : ""}</div>
            </div>

            {/* guest */}
            <Section icon={User} title="Guest">
              <Row k="Name" v={data.customer.name || "—"} />
              <Row k="Email" v={data.customer.email || "—"} />
              <Row k="Phone" v={data.customer.phone || "—"} />
            </Section>

            {/* receipt / payment */}
            <Section icon={CreditCard} title="Payment & receipt">
              <Row k="Room total" v={inr(data.booking.totalPrice)} />
              <Row k="Amount paid" v={inr(data.booking.amountPaid)} strong />
              {data.payment && <>
                <Row k="Method" v={{ stripe: "Card (Stripe)", razorpay: "Razorpay", nowpayments: "Crypto (NOWPayments)" }[data.payment.provider] || data.payment.provider} />
                <Row k="Payment status" v={data.payment.status} />
                <Row k="Reference" v={data.payment.providerRef} mono />
              </>}
            </Section>

            {/* confirmation email */}
            <Section icon={Mail} title="Confirmation email">
              {data.confirmation.emailed ? (
                <div className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-[13px] text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>Sent to <span className="font-medium">{data.confirmation.to}</span><div className="text-emerald-700/80">Subject: {data.confirmation.subject}</div></div>
                </div>
              ) : (
                <p className="text-[13px] text-ash">No confirmation email yet{data.customer.email ? "" : " (guest has no email on file)"} — it is sent automatically once payment is verified.</p>
              )}
            </Section>

            {data.booking.policies?.cancellation && <p className="text-[12px] text-ash">{data.booking.policies.cancellation}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

function Section({ icon: Icon, title, children }: { icon: typeof User; title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-ash"><Icon className="h-3.5 w-3.5" />{title}</div>
      <div className="space-y-1">{children}</div>
    </div>
  );
}
function Row({ k, v, strong, mono }: { k: string; v: string; strong?: boolean; mono?: boolean }) {
  return <div className="flex items-start justify-between gap-3 text-[13px]"><span className="text-ash">{k}</span><span className={`text-right ${strong ? "font-semibold text-coal" : "text-coal/85"} ${mono ? "font-mono text-[11.5px]" : ""}`}>{v}</span></div>;
}
