"use client";
import { useEffect, useRef, useState } from "react";
import { MapPin, CalendarDays, Users, Search, Minus, Plus } from "lucide-react";
import { todayISO, addDaysISO, Destination } from "@/lib/hotels";

export interface SearchValues { city: string; checkIn: string; checkOut: string; guests: number; rooms: number }

export function HotelSearch({ initial, destinations = [], onSearch }: {
  initial?: Partial<SearchValues>; destinations?: Destination[]; onSearch: (v: SearchValues) => void;
}) {
  const [city, setCity] = useState(initial?.city ?? "");
  const [checkIn, setCheckIn] = useState(initial?.checkIn ?? todayISO());
  const [checkOut, setCheckOut] = useState(initial?.checkOut ?? addDaysISO(todayISO(), 2));
  const [guests, setGuests] = useState(initial?.guests ?? 2);
  const [rooms, setRooms] = useState(initial?.rooms ?? 1);
  const [guestsOpen, setGuestsOpen] = useState(false);
  const pop = useRef<HTMLDivElement>(null);

  // keep check-out after check-in
  useEffect(() => { if (checkOut <= checkIn) setCheckOut(addDaysISO(checkIn, 1)); }, [checkIn, checkOut]);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (pop.current && !pop.current.contains(e.target as Node)) setGuestsOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  function submit() { onSearch({ city: city.trim(), checkIn, checkOut, guests, rooms }); }

  const cell = "flex min-w-0 flex-col gap-0.5 px-4 py-2.5";
  const label = "text-[11px] font-semibold uppercase tracking-wide text-ash";
  const field = "w-full bg-transparent text-[14.5px] font-medium text-coal outline-none placeholder:text-ash/70 [color-scheme:light]";

  return (
    <div className="rounded-2xl border border-hair bg-white p-1.5 shadow-card">
      <div className="grid grid-cols-1 divide-y divide-hair md:grid-cols-[1.4fr_1fr_1fr_1.1fr_auto] md:divide-x md:divide-y-0">
        <div className={cell}>
          <span className={label}><MapPin className="mr-1 inline h-3 w-3 text-brand" />Where</span>
          <input list="fb-cities" className={field} placeholder="City or hotel" value={city} onChange={(e) => setCity(e.target.value)} />
          <datalist id="fb-cities">{destinations.map((d) => <option key={d.city} value={d.city} />)}</datalist>
        </div>
        <div className={cell}>
          <span className={label}><CalendarDays className="mr-1 inline h-3 w-3 text-brand" />Check-in</span>
          <input type="date" className={field} min={todayISO()} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
        </div>
        <div className={cell}>
          <span className={label}><CalendarDays className="mr-1 inline h-3 w-3 text-brand" />Check-out</span>
          <input type="date" className={field} min={addDaysISO(checkIn, 1)} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
        </div>
        <div className={`${cell} relative`} ref={pop}>
          <span className={label}><Users className="mr-1 inline h-3 w-3 text-brand" />Guests</span>
          <button type="button" className={`${field} text-left`} onClick={() => setGuestsOpen((v) => !v)}>
            {guests} guest{guests > 1 ? "s" : ""} · {rooms} room{rooms > 1 ? "s" : ""}
          </button>
          {guestsOpen && (
            <div className="absolute left-0 top-full z-20 mt-2 w-64 rounded-xl border border-hair bg-white p-3 shadow-float">
              <Stepper label="Guests" value={guests} min={1} max={30} onChange={setGuests} />
              <Stepper label="Rooms" value={rooms} min={1} max={10} onChange={setRooms} />
            </div>
          )}
        </div>
        <div className="flex items-center justify-end p-1.5">
          <button onClick={submit} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 text-[15px] font-semibold text-white transition hover:bg-brand-dark md:w-auto">
            <Search className="h-[18px] w-[18px]" /> Search
          </button>
        </div>
      </div>
    </div>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  const btn = "grid h-8 w-8 place-items-center rounded-full border border-hair text-coal transition hover:border-brand disabled:opacity-40";
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-[14px] text-coal">{label}</span>
      <div className="flex items-center gap-3">
        <button className={btn} onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Decrease ${label}`}><Minus className="h-4 w-4" /></button>
        <span className="w-6 text-center text-[14px] font-medium tabular-nums">{value}</span>
        <button className={btn} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`Increase ${label}`}><Plus className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
