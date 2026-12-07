"use client";
/* eslint-disable @next/next/no-img-element */
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, MapPin, Wifi, Car, Utensils, Waves, Wind, Coffee, Dumbbell, Sparkles, Check, Users, X, ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { HotelDetail, Room, Availability, inr, todayISO, addDaysISO, nights, fmtStay } from "@/lib/hotels";
import { fetchPaymentMethods, payWithStripe, payWithRazorpay, payWithCrypto, PaymentMethods } from "@/lib/payment";
import { PaymentChooser } from "@/components/customer/PaymentChooser";
import { CustomerNav } from "@/components/customer/CustomerNav";
import { Rating, StarClass } from "@/components/customer/Stars";
import { Spinner } from "@/components/ui";

const AMENITY_ICON: Record<string, typeof Wifi> = {
  "free wi-fi": Wifi, parking: Car, restaurant: Utensils, "swimming pool": Waves, pool: Waves,
  "air conditioning": Wind, bar: Coffee, "fitness centre": Dumbbell, gym: Dumbbell, spa: Sparkles,
};
const amenityIcon = (a: string) => AMENITY_ICON[a.toLowerCase()] ?? Check;

function HotelDetailInner() {
  const params = useSearchParams();
  const router = useRouter();
  const { user, loading } = useAuth();
  const id = params.get("id") || "";

  const [checkIn, setCheckIn] = useState(params.get("checkIn") || todayISO());
  const [checkOut, setCheckOut] = useState(params.get("checkOut") || addDaysISO(todayISO(), 2));
  const [guests, setGuests] = useState(Number(params.get("guests") || 2));
  const [rooms, setRooms] = useState(Number(params.get("rooms") || 1));
  const [roomId, setRoomId] = useState("");
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [methods, setMethods] = useState<PaymentMethods>({ stripe: true, razorpay: false, nowpayments: false });
  const [chooserOpen, setChooserOpen] = useState(false);

  useEffect(() => { if (checkOut <= checkIn) setCheckOut(addDaysISO(checkIn, 1)); }, [checkIn, checkOut]);
  useEffect(() => { fetchPaymentMethods().then(setMethods).catch(() => {}); }, []);

  const detailQ = useQuery({ queryKey: ["hotel", id], queryFn: () => api.get<HotelDetail>(`/public/hotels/${id}`), enabled: !!id });
  const room = useMemo(() => detailQ.data?.rooms.find((r) => r._id === roomId), [detailQ.data, roomId]);

  const availQ = useQuery({
    queryKey: ["avail", roomId, checkIn, checkOut, rooms],
    queryFn: () => api.get<Availability>(`/public/hotels/${id}/availability?roomTypeId=${roomId}&checkIn=${checkIn}&checkOut=${checkOut}&rooms=${rooms}`),
    enabled: !!roomId && nights(checkIn, checkOut) >= 1,
  });

  function reserve() {
    if (!room) return;
    if (!user) { router.push(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`); return; }
    setErr("");
    const count = (methods.stripe ? 1 : 0) + (methods.razorpay ? 1 : 0) + (methods.nowpayments ? 1 : 0);
    if (count >= 2) { setChooserOpen(true); return; } // ask which they prefer
    proceed(methods.razorpay ? "razorpay" : methods.nowpayments ? "nowpayments" : "stripe");
  }

  async function proceed(provider: "razorpay" | "stripe" | "nowpayments") {
    if (!room) return;
    setBusy(true); setErr("");
    try {
      const held = await api.post<{ groupId: string }>("/bookings/stay/hold", { roomTypeId: room._id, checkIn, checkOut, rooms, guests });
      if (provider === "stripe") {
        await payWithStripe(held.groupId, id); // redirects
      } else if (provider === "nowpayments") {
        await payWithCrypto(held.groupId, id); // redirects to NOWPayments hosted invoice
      } else {
        setChooserOpen(false);
        await payWithRazorpay(held.groupId, { name: user?.name, email: user?.email, onClose: () => setBusy(false) });
      }
    } catch (e) { setErr((e as Error).message); setBusy(false); setChooserOpen(false); }
  }

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-white"><Spinner /></div>;
  if (detailQ.isLoading) return <div className="min-h-screen bg-white"><CustomerNav /><div className="mx-auto max-w-[1200px] px-5 py-10"><div className="h-7 w-64 animate-pulse rounded bg-mist" /><div className="mt-5 grid gap-3 md:grid-cols-[2fr_1fr_1fr]"><div className="aspect-[16/10] animate-pulse rounded-2xl bg-mist md:row-span-2" /><div className="aspect-[4/3] animate-pulse rounded-2xl bg-mist" /><div className="aspect-[4/3] animate-pulse rounded-2xl bg-mist" /></div></div></div>;
  if (detailQ.isError || !detailQ.data) return <NotFound />;

  const { hotel, branch, rooms: roomTypes } = detailQ.data;
  const gallery = (hotel.images?.length ? hotel.images : [hotel.photoUrl].filter(Boolean)) as string[];
  const n = nights(checkIn, checkOut);

  return (
    <div className="min-h-screen bg-white pb-24 lg:pb-0">
      <CustomerNav />
      <main className="mx-auto max-w-[1200px] px-5 py-6 lg:px-8">
        {/* breadcrumb */}
        <nav className="flex items-center gap-1 text-[13px] text-ash">
          <Link href="/me" className="hover:text-coal">Stays</Link><ChevronRight className="h-3.5 w-3.5" />
          {hotel.city && <><span className="hover:text-coal">{hotel.city}</span><ChevronRight className="h-3.5 w-3.5" /></>}
          <span className="text-coal">{hotel.name}</span>
        </nav>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="font-serif text-[28px] tracking-tight text-coal sm:text-[32px]">{hotel.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] text-ash">
              <Rating rating={hotel.rating} reviewCount={hotel.reviewCount} />
              <StarClass count={hotel.starCategory} />
              <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {branch?.name || hotel.city}</span>
            </div>
          </div>
        </div>

        {/* gallery */}
        <Gallery images={gallery} onOpen={setLightbox} />

        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
          {/* left */}
          <div className="min-w-0">
            {hotel.propertyType && <p className="text-[15px] font-semibold text-coal">{hotel.propertyType} in {hotel.city}</p>}
            {hotel.description && <p className="mt-2 text-[15px] leading-relaxed text-coal/80">{hotel.description}</p>}

            {(hotel.amenities?.length ?? 0) > 0 && (
              <section className="mt-8 border-t border-hair pt-8">
                <h2 className="text-[18px] font-semibold text-coal">What this place offers</h2>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {hotel.amenities!.map((a) => { const Icon = amenityIcon(a); return (
                    <div key={a} className="flex items-center gap-2.5 text-[14px] text-coal/85"><Icon className="h-[18px] w-[18px] text-ash" /> {a}</div>
                  ); })}
                </div>
              </section>
            )}

            {hotel.policies && (
              <section className="mt-8 border-t border-hair pt-8">
                <h2 className="text-[18px] font-semibold text-coal">Things to know</h2>
                <div className="mt-3 grid gap-2 text-[14px] text-coal/80 sm:grid-cols-2">
                  <div>Check-in: <span className="font-medium text-coal">{hotel.policies.checkIn}</span></div>
                  <div>Check-out: <span className="font-medium text-coal">{hotel.policies.checkOut}</span></div>
                  {hotel.policies.cancellation && <div className="sm:col-span-2 text-ash">{hotel.policies.cancellation}</div>}
                </div>
              </section>
            )}

            {/* rooms */}
            <section className="mt-8 border-t border-hair pt-8">
              <h2 className="text-[18px] font-semibold text-coal">Choose your room</h2>
              <p className="mt-1 text-[13.5px] text-ash">{n > 0 ? `${n} night${n > 1 ? "s" : ""} · ${guests} guest${guests > 1 ? "s" : ""}` : "Select dates"}</p>
              <div className="mt-4 space-y-4">
                {roomTypes.map((r) => (
                  <RoomCard key={r._id} room={r} nights={n} selected={roomId === r._id} onSelect={() => { setRoomId(r._id); setErr(""); }} />
                ))}
              </div>
            </section>
          </div>

          {/* booking panel */}
          <aside className="lg:sticky lg:top-20 lg:self-start">
            <div className="hidden rounded-2xl border border-hair p-5 shadow-card lg:block">
              <BookingPanel {...{ room, checkIn, checkOut, guests, rooms, setCheckIn, setCheckOut, setGuests, setRooms, avail: availQ.data, availLoading: availQ.isFetching, busy, err, onReserve: reserve, loggedIn: !!user }} />
            </div>
          </aside>
        </div>
      </main>

      {/* mobile sticky reserve bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-hair bg-white/95 p-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3">
          <div className="min-w-0">
            {room ? <div className="text-[14px] font-semibold text-coal">{availQ.data ? inr(availQ.data.total) : inr(room.basePrice * Math.max(1, n))}<span className="text-[12px] font-normal text-ash"> · {n || 1} night{(n || 1) > 1 ? "s" : ""}</span></div>
              : <div className="text-[13px] text-ash">Select a room to reserve</div>}
          </div>
          <button onClick={reserve} disabled={!room || busy || availQ.data?.available === false}
            className="shrink-0 rounded-xl bg-brand px-6 py-3 text-[15px] font-semibold text-white disabled:opacity-50">
            {busy ? "…" : "Reserve"}
          </button>
        </div>
        {err && <p className="mt-1 text-center text-[12px] text-red-600">{err}</p>}
      </div>

      <PaymentChooser open={chooserOpen} total={availQ.data?.total} busy={busy} methods={methods}
        stay={{ hotel: hotel.name, room: room?.name, checkIn, checkOut, nights: n, guests, rooms }}
        onPick={(p) => proceed(p)} onClose={() => { if (!busy) setChooserOpen(false); }} />

      {lightbox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" onClick={() => setLightbox(null)}>
          <button className="absolute right-5 top-5 text-white/80 hover:text-white" aria-label="Close"><X className="h-7 w-7" /></button>
          <img src={lightbox} alt="" className="max-h-[90vh] max-w-full rounded-lg object-contain" />
        </div>
      )}
    </div>
  );
}

function Gallery({ images, onOpen }: { images: string[]; onOpen: (src: string) => void }) {
  if (!images.length) return null;
  const [hero, ...rest] = images;
  return (
    <div className="mt-5 grid grid-cols-2 gap-2 overflow-hidden rounded-2xl md:grid-cols-4 md:grid-rows-2">
      <button onClick={() => onOpen(hero)} className="relative col-span-2 row-span-2 aspect-[4/3] md:aspect-auto">
        <img src={hero} alt="" className="h-full w-full object-cover transition hover:brightness-95" />
      </button>
      {rest.slice(0, 4).map((src, i) => (
        <button key={i} onClick={() => onOpen(src)} className="relative hidden aspect-[4/3] md:block">
          <img src={src} alt="" className="h-full w-full object-cover transition hover:brightness-95" />
          {i === 3 && images.length > 5 && <span className="absolute bottom-2 right-2 rounded-lg bg-white/90 px-2 py-1 text-[12px] font-semibold text-coal">+{images.length - 5} photos</span>}
        </button>
      ))}
    </div>
  );
}

function RoomCard({ room, nights: n, selected, onSelect }: { room: Room; nights: number; selected: boolean; onSelect: () => void }) {
  return (
    <div className={`flex flex-col gap-4 rounded-2xl border p-3 transition sm:flex-row ${selected ? "border-brand ring-1 ring-brand" : "border-hair"}`}>
      <img src={room.photoUrl || room.images?.[0]} alt={room.name} className="h-40 w-full shrink-0 rounded-xl object-cover sm:h-32 sm:w-44" />
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="text-[15px] font-semibold text-coal">{room.name}</h3>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[12.5px] text-ash">
          {room.maxOccupancy && <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Up to {room.maxOccupancy}</span>}
          {room.bedConfig && <span>{room.bedConfig}</span>}
        </div>
        {(room.amenities?.length ?? 0) > 0 && <div className="mt-1.5 flex flex-wrap gap-1.5">{room.amenities!.slice(0, 4).map((a) => <span key={a} className="rounded-full bg-mist px-2 py-0.5 text-[11px] text-coal/70">{a}</span>)}</div>}
        <div className="mt-auto flex items-end justify-between pt-3">
          <div className="text-[14px] text-coal"><span className="text-[17px] font-semibold">{inr(room.basePrice)}</span><span className="text-ash"> / night</span></div>
          <button onClick={onSelect} className={`rounded-xl px-4 py-2 text-[13.5px] font-semibold transition ${selected ? "bg-brand/10 text-brand" : "bg-coal text-white hover:bg-coal/90"}`}>
            {selected ? "Selected ✓" : "Select"}
          </button>
        </div>
      </div>
    </div>
  );
}

function BookingPanel(p: {
  room?: Room; checkIn: string; checkOut: string; guests: number; rooms: number;
  setCheckIn: (s: string) => void; setCheckOut: (s: string) => void; setGuests: (n: number) => void; setRooms: (n: number) => void;
  avail?: Availability; availLoading: boolean; busy: boolean; err: string; onReserve: () => void; loggedIn: boolean;
}) {
  const n = nights(p.checkIn, p.checkOut);
  const unavailable = p.avail?.available === false;
  const field = "w-full rounded-lg border border-hair px-3 py-2 text-[13.5px] text-coal outline-none focus:border-brand [color-scheme:light]";
  return (
    <div>
      {p.room ? (
        <div className="flex items-baseline justify-between">
          <div className="text-[20px] font-semibold text-coal">{inr(p.room.basePrice)}<span className="text-[13px] font-normal text-ash"> / night</span></div>
          {p.room.maxOccupancy && <span className="text-[12px] text-ash">Sleeps {p.room.maxOccupancy}</span>}
        </div>
      ) : <div className="text-[15px] font-semibold text-coal">Reserve your stay</div>}
      {p.room && <div className="mt-1 text-[13px] text-ash">{p.room.name}</div>}

      <div className="mt-4 overflow-hidden rounded-xl border border-hair">
        <div className="grid grid-cols-2 divide-x divide-hair border-b border-hair">
          <label className="p-2.5"><span className="block text-[11px] font-semibold uppercase text-ash">Check-in</span><input type="date" min={todayISO()} value={p.checkIn} onChange={(e) => p.setCheckIn(e.target.value)} className="mt-0.5 w-full bg-transparent text-[13.5px] font-medium text-coal outline-none [color-scheme:light]" /></label>
          <label className="p-2.5"><span className="block text-[11px] font-semibold uppercase text-ash">Check-out</span><input type="date" min={addDaysISO(p.checkIn, 1)} value={p.checkOut} onChange={(e) => p.setCheckOut(e.target.value)} className="mt-0.5 w-full bg-transparent text-[13.5px] font-medium text-coal outline-none [color-scheme:light]" /></label>
        </div>
        <div className="grid grid-cols-2 divide-x divide-hair">
          <label className="p-2.5"><span className="block text-[11px] font-semibold uppercase text-ash">Guests</span>
            <select value={p.guests} onChange={(e) => p.setGuests(Number(e.target.value))} className={`mt-0.5 w-full bg-transparent text-[13.5px] font-medium text-coal outline-none`}>{Array.from({ length: 10 }).map((_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>
          <label className="p-2.5"><span className="block text-[11px] font-semibold uppercase text-ash">Rooms</span>
            <select value={p.rooms} onChange={(e) => p.setRooms(Number(e.target.value))} className={`mt-0.5 w-full bg-transparent text-[13.5px] font-medium text-coal outline-none`}>{Array.from({ length: 5 }).map((_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>
        </div>
      </div>

      {/* Goibibo-style stay confirmation so the guest is sure of the dates */}
      {n >= 1 && (
        <div className="mt-3 rounded-xl border border-brand/20 bg-brand/5 p-3">
          <div className="flex items-center justify-between">
            <div><div className="text-[10.5px] font-semibold uppercase tracking-wide text-ash">Check-in</div><div className="text-[13.5px] font-semibold text-coal">{fmtStay(p.checkIn)}</div></div>
            <div className="flex flex-col items-center px-2 text-ash"><span className="text-[10px]">{n} night{n > 1 ? "s" : ""}</span><ArrowRight className="h-4 w-4" /></div>
            <div className="text-right"><div className="text-[10.5px] font-semibold uppercase tracking-wide text-ash">Check-out</div><div className="text-[13.5px] font-semibold text-coal">{fmtStay(p.checkOut)}</div></div>
          </div>
          <div className="mt-2 border-t border-brand/15 pt-2 text-center text-[12px] text-ash">{p.guests} guest{p.guests > 1 ? "s" : ""} · {p.rooms} room{p.rooms > 1 ? "s" : ""}{p.room ? ` · ${p.room.name}` : ""}</div>
        </div>
      )}

      {!p.room ? (
        <p className="mt-4 text-center text-[13px] text-ash">Select a room to see the total.</p>
      ) : (
        <>
          <div className="mt-4 space-y-2 text-[13.5px]">
            {p.availLoading ? <div className="h-16 animate-pulse rounded-lg bg-mist" /> : p.avail ? (
              <>
                <Row k={`${inr(p.avail.pricePerNight)} × ${p.avail.nights} night${p.avail.nights > 1 ? "s" : ""}${p.avail.rooms > 1 ? ` × ${p.avail.rooms} rooms` : ""}`} v={inr(p.avail.subtotal)} />
                <Row k="Taxes & fees" v={inr(p.avail.taxes)} />
                <div className="flex items-center justify-between border-t border-hair pt-2.5 text-[15px] font-semibold text-coal"><span>Total</span><span>{inr(p.avail.total)}</span></div>
                {unavailable && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12.5px] text-red-600">No rooms available for these dates. Try different dates or fewer rooms.</p>}
                {!unavailable && p.avail.availableCount <= 3 && <p className="text-[12px] text-amber-600">Only {p.avail.availableCount} left for your dates.</p>}
              </>
            ) : null}
          </div>
          {p.err && <p className="mt-3 text-[13px] text-red-600">{p.err}</p>}
          <button onClick={p.onReserve} disabled={p.busy || unavailable || n < 1}
            className="mt-4 w-full rounded-xl bg-brand py-3 text-[15px] font-semibold text-white transition hover:bg-brand-dark disabled:opacity-50">
            {p.busy ? "Processing…" : p.loggedIn ? "Reserve now" : "Sign in to reserve"}
          </button>
          <p className="mt-2 text-center text-[12px] text-ash">You won’t be charged until the next step.</p>
        </>
      )}
    </div>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => <div className="flex items-center justify-between text-coal/80"><span>{k}</span><span>{v}</span></div>;

function NotFound() {
  return (
    <div className="min-h-screen bg-white"><CustomerNav />
      <div className="mx-auto max-w-md px-6 py-24 text-center">
        <h1 className="text-[22px] font-semibold text-coal">Hotel not found</h1>
        <p className="mt-2 text-[14px] text-ash">This property may no longer be available.</p>
        <Link href="/me" className="mt-6 inline-block rounded-xl bg-brand px-5 py-2.5 text-[14px] font-semibold text-white">Explore hotels</Link>
      </div>
    </div>
  );
}

export default function HotelDetailPage() {
  return <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-white"><Spinner /></div>}><HotelDetailInner /></Suspense>;
}
