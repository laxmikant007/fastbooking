import { Star } from "lucide-react";

/** Compact rating pill: ★ 4.6 · (1,284). */
export function Rating({ rating, reviewCount, className = "" }: { rating?: number | null; reviewCount?: number | null; className?: string }) {
  if (rating == null) return null;
  return (
    <span className={`inline-flex items-center gap-1 text-[13px] text-coal ${className}`}>
      <Star className="h-3.5 w-3.5 fill-brand text-brand" />
      <span className="font-semibold">{rating.toFixed(1)}</span>
      {reviewCount ? <span className="text-ash">· {reviewCount.toLocaleString()} reviews</span> : null}
    </span>
  );
}

/** Hotel star-class (1–5 small stars). */
export function StarClass({ count }: { count?: number | null }) {
  if (!count) return null;
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${count}-star`}>
      {Array.from({ length: count }).map((_, i) => <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />)}
    </span>
  );
}
