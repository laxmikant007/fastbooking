"use client";
import { ReactNode } from "react";

/** A clean SVG donut chart with a center label. No dependencies. */
export function Donut({ segments, size = 148, thickness = 18, center }: {
  segments: { label: string; value: number; color: string }[];
  size?: number; thickness?: number; center?: ReactNode;
}) {
  const total = Math.max(1, segments.reduce((s, x) => s + x.value, 0));
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EEF0EE" strokeWidth={thickness} />
          {segments.map((s) => {
            const len = (s.value / total) * c;
            const el = (
              <circle key={s.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color}
                strokeWidth={thickness} strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} strokeLinecap="butt" />
            );
            offset += len;
            return el;
          })}
        </svg>
        {center && <div className="absolute inset-0 grid place-items-center text-center">{center}</div>}
      </div>
      <ul className="space-y-1.5">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center gap-2 text-[13px]">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
            <span className="text-coal/70">{s.label}</span>
            <span className="font-medium tabular-nums text-coal">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A minimal vertical bar chart (pixel heights so bars render reliably). */
export function Bars({ data, height = 180, color = "#1463E8" }: {
  data: { label: string; value: number }[]; height?: number; color?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const barMax = height - 28; // leave room for the label row
  return (
    <div className="flex items-end gap-3" style={{ height }}>
      {data.map((d) => (
        <div key={d.label} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2" style={{ height }}>
          <div className="group relative w-full max-w-[64px] rounded-t-md transition-all"
            style={{ height: Math.max(3, (d.value / max) * barMax), background: color }}>
            <span className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-coal px-1.5 py-0.5 text-[10px] text-white opacity-0 transition group-hover:opacity-100">{d.value.toLocaleString()}</span>
          </div>
          <span className="w-full truncate text-center text-[10.5px] text-ash">{d.label}</span>
        </div>
      ))}
    </div>
  );
}
