/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { MapPin } from "lucide-react";
import { Hotel, inr } from "@/lib/hotels";
import { Rating } from "./Stars";

export function HotelCard({ hotel, query = "" }: { hotel: Hotel; query?: string }) {
  return (
    <Link href={`/hotel?id=${hotel._id}${query}`} className="group block">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-mist">
        {hotel.photoUrl ? (
          <img src={hotel.photoUrl} alt={hotel.name} loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]" />
        ) : <div className="h-full w-full bg-hair" />}
        {hotel.propertyType && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-coal shadow-hair">{hotel.propertyType}</span>
        )}
      </div>
      <div className="mt-2.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate text-[15px] font-semibold text-coal">{hotel.name}</h3>
          <Rating rating={hotel.rating} />
        </div>
        {hotel.city && <p className="mt-0.5 flex items-center gap-1 text-[13px] text-ash"><MapPin className="h-3.5 w-3.5" /> {hotel.city}</p>}
        {hotel.priceFrom != null && (
          <p className="mt-1.5 text-[14px] text-coal"><span className="font-semibold">{inr(hotel.priceFrom)}</span><span className="text-ash"> / night</span></p>
        )}
      </div>
    </Link>
  );
}

export function HotelCardSkeleton() {
  return (
    <div>
      <div className="aspect-[4/3] animate-pulse rounded-2xl bg-mist" />
      <div className="mt-3 h-4 w-2/3 animate-pulse rounded bg-mist" />
      <div className="mt-2 h-3 w-1/3 animate-pulse rounded bg-mist" />
    </div>
  );
}
