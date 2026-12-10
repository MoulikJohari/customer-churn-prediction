"use client";

import type { ReactNode } from "react";

/** Shared Recharts styling so every chart reads as one system. */

export const INK_3 = "#A3BDCA";
export const GRID = "rgb(255 255 255 / 0.08)";
export const SURFACE = "#134A63";
export const CHURN = "#E76F51";
export const STAY = "#8FD3B6";
export const AMBER = "#F4A259";

export const axisProps = {
  tick: { fill: INK_3, fontSize: 12 },
  tickLine: false,
  axisLine: { stroke: GRID },
} as const;

export const cursorFill = { fill: "rgb(255 255 255 / 0.06)" };

type TooltipEntry = {
  name?: string | number;
  value?: number | string | readonly (number | string)[];
  color?: string;
  dataKey?: unknown;
  payload?: Record<string, unknown>;
};

/** Dark tooltip card. `format` turns a raw value into display text. */
export function TooltipBox({
  active,
  payload,
  label,
  format = (v) => String(v),
  title,
}: {
  active?: boolean;
  payload?: readonly TooltipEntry[];
  label?: ReactNode;
  format?: (v: number | string, entry: TooltipEntry) => ReactNode;
  title?: (label: ReactNode, payload: readonly TooltipEntry[]) => ReactNode;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-bg/95 px-3 py-2 text-sm shadow-xl">
      <p className="mb-1 font-semibold text-ink">{title ? title(label, payload) : label}</p>
      {payload.map((p, i) => (
        <p key={i} className="flex items-center gap-2 text-ink-2">
          <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: p.color }} aria-hidden />
          {p.name}: <span className="font-semibold tabular-nums text-ink">{format(Array.isArray(p.value) ? p.value.join(" – ") : ((p.value as number | string | undefined) ?? ""), p)}</span>
        </p>
      ))}
    </div>
  );
}

export function Legend({ items }: { items: { label: string; color: string; dashed?: boolean }[] }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-2">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2">
          {i.dashed ? (
            <span className="inline-block w-4 border-t-2 border-dashed" style={{ borderColor: i.color }} aria-hidden />
          ) : (
            <span className="inline-block h-3 w-3 rounded-sm" style={{ background: i.color }} aria-hidden />
          )}
          {i.label}
        </li>
      ))}
    </ul>
  );
}
