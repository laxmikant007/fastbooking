export interface Interval {
  start: Date;
  end: Date;
}

export const overlaps = (a: Interval, b: Interval): boolean => a.start < b.end && b.start < a.end;

/** Build a UTC Date from an ISO date ("YYYY-MM-DD") and a wall-clock "HH:MM". */
export function atTime(dateStr: string, hhmm: string): Date {
  return new Date(`${dateStr}T${hhmm.padStart(5, "0")}:00.000Z`);
}

/** Subtract busy intervals from one base interval, returning the free remainder(s). */
export function subtract(base: Interval, busy: Interval[]): Interval[] {
  let free: Interval[] = [{ ...base }];
  for (const b of busy) {
    const next: Interval[] = [];
    for (const f of free) {
      if (!overlaps(f, b)) { next.push(f); continue; }
      if (b.start > f.start) next.push({ start: f.start, end: new Date(Math.min(+f.end, +b.start)) });
      if (b.end < f.end) next.push({ start: new Date(Math.max(+f.start, +b.end)), end: f.end });
    }
    free = next.filter((i) => +i.end > +i.start);
  }
  return free;
}

export const subtractAll = (bases: Interval[], busy: Interval[]): Interval[] => bases.flatMap((b) => subtract(b, busy));

/** Slice a free interval into fixed-length blocks, stepping by stepMs. */
export function sliceBlocks(interval: Interval, blockMs: number, stepMs: number): Interval[] {
  const out: Interval[] = [];
  for (let s = +interval.start; s + blockMs <= +interval.end; s += stepMs) {
    out.push({ start: new Date(s), end: new Date(s + blockMs) });
  }
  return out;
}
