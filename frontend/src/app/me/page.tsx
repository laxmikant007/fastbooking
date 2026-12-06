"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Hotel, Destination, todayISO, addDaysISO } from "@/lib/hotels";
import { CustomerNav } from "@/components/customer/CustomerNav";
import { HotelSearch, SearchValues } from "@/components/customer/HotelSearch";
import { HotelCard, HotelCardSkeleton } from "@/components/customer/HotelCard";
import { Spinner } from "@/components/ui";

export default function DiscoveryPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [search, setSearch] = useState<SearchValues>({ city: "", checkIn: todayISO(), checkOut: addDaysISO(todayISO(), 2), guests: 2, rooms: 1 });

  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);

  const hotelsQ = useQuery({ queryKey: ["hotels"], queryFn: () => api.get<Hotel[]>("/public/hotels"), enabled: !!user });
  const destQ = useQuery({ queryKey: ["destinations"], queryFn: () => api.get<Destination[]>("/public/destinations"), enabled: !!user });

  const dateQuery = `&checkIn=${search.checkIn}&checkOut=${search.checkOut}&guests=${search.guests}&rooms=${search.rooms}`;

  const filtered = useMemo(() => {
    const all = hotelsQ.data ?? [];
    const c = search.city.trim().toLowerCase();
    if (!c) return all;
    return all.filter((h) => h.city?.toLowerCase().includes(c) || h.name.toLowerCase().includes(c));
  }, [hotelsQ.data, search.city]);

  const topRated = useMemo(() => (hotelsQ.data ?? []).filter((h) => (h.rating ?? 0) >= 4.5), [hotelsQ.data]);

  if (loading || !user) return <div className="flex min-h-screen items-center justify-center bg-white"><Spinner /></div>;

  return (
    <div className="min-h-screen bg-white">
      <CustomerNav />
      <main className="mx-auto max-w-[1200px] px-5 pb-20 lg:px-8">
        {/* Hero + search */}
        <section className="py-8 lg:py-12">
          <h1 className="max-w-2xl font-serif text-[34px] leading-[1.1] tracking-tight text-coal sm:text-[44px]">
            Find a place worth travelling for.
          </h1>
          <p className="mt-3 max-w-xl text-[16px] text-ash">Search hotels across India, compare rooms, and book in minutes — with instant confirmation.</p>
          <div className="mt-6">
            <HotelSearch initial={search} destinations={destQ.data ?? []} onSearch={setSearch} />
          </div>
        </section>

        {/* Destinations */}
        {(destQ.data?.length ?? 0) > 0 && (
          <Section title="Popular destinations">
            <div className="flex gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {destQ.data!.map((d) => (
                <button key={d.city} onClick={() => setSearch((s) => ({ ...s, city: d.city }))}
                  className="group relative h-36 w-56 shrink-0 overflow-hidden rounded-2xl text-left">
                  {d.photo ? <img src={d.photo} alt={d.city} className="absolute inset-0 h-full w-full object-cover transition group-hover:scale-105" /> : <div className="absolute inset-0 bg-mist" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-3 left-4 text-white">
                    <div className="text-[16px] font-semibold">{d.city}</div>
                    <div className="text-[12px] opacity-90">{d.hotels} {d.hotels === 1 ? "hotel" : "hotels"}</div>
                  </div>
                </button>
              ))}
            </div>
          </Section>
        )}

        {/* Featured / results */}
        <Section title={search.city ? `Stays in ${search.city}` : "Featured hotels"}
          action={search.city ? <button onClick={() => setSearch((s) => ({ ...s, city: "" }))} className="text-[13px] font-medium text-brand">Clear</button> : undefined}>
          {hotelsQ.isLoading ? (
            <Grid>{Array.from({ length: 8 }).map((_, i) => <HotelCardSkeleton key={i} />)}</Grid>
          ) : filtered.length === 0 ? (
            <EmptyState city={search.city} onClear={() => setSearch((s) => ({ ...s, city: "" }))} />
          ) : (
            <Grid>{filtered.map((h) => <HotelCard key={h._id} hotel={h} query={dateQuery} />)}</Grid>
          )}
        </Section>

        {/* Popular (top rated) — only when not filtering and inventory supports it */}
        {!search.city && topRated.length >= 2 && (
          <Section title="Top-rated stays">
            <Grid>{topRated.slice(0, 4).map((h) => <HotelCard key={h._id} hotel={h} query={dateQuery} />)}</Grid>
          </Section>
        )}
      </main>
    </div>
  );
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[20px] font-semibold tracking-tight text-coal">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">{children}</div>;
}

function EmptyState({ city, onClear }: { city: string; onClear: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-hair-strong bg-mist/50 px-6 py-16 text-center">
      <p className="text-[16px] font-medium text-coal">No hotels found{city ? ` in "${city}"` : ""}.</p>
      <p className="mt-1 text-[14px] text-ash">Try another destination or clear your search.</p>
      <button onClick={onClear} className="mt-4 rounded-xl bg-brand px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-brand-dark">Show all hotels</button>
      <Link href="/me/bookings" className="ml-2 inline-block rounded-xl border border-hair px-5 py-2.5 text-[14px] font-semibold text-coal hover:bg-white">My bookings</Link>
    </div>
  );
}
