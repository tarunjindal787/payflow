"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatINRCompact } from "@/lib/format";
import type { AgeingBracket } from "@/lib/types";

// Sequential single-hue (overdue red) ramp, light -> dark, encoding rising
// ageing severity — never a rainbow across unrelated hues.
const SEVERITY_RAMP = [
  "oklch(0.87 0.03 25)",
  "oklch(0.78 0.08 25)",
  "oklch(0.68 0.14 25)",
  "oklch(0.58 0.19 25)",
  "oklch(0.46 0.18 25)",
];

interface AgeingChartDatum {
  bracket: AgeingBracket;
  label: string;
  amount: number;
}

// Short enough to stay legible at mobile widths without rotating or
// colliding — the full label still rides the tooltip.
const SHORT_LABEL: Record<AgeingBracket, string> = {
  under30: "<30",
  d31to45: "31–45",
  d46to90: "46–90",
  d91to360: "91–360",
  above360: ">360",
};

function ChartTooltip({ active, payload }: { active?: boolean; payload?: { payload: AgeingChartDatum }[] }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
      <div className="font-medium text-popover-foreground">{d.label}</div>
      <div className="tabular text-muted-foreground">{formatINRCompact(d.amount)} outstanding</div>
    </div>
  );
}

export function AgeingChart({ data }: { data: AgeingChartDatum[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap={10}>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
        <XAxis
          dataKey="bracket"
          tickLine={false}
          axisLine={{ stroke: "var(--border)" }}
          tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          tickFormatter={(v: AgeingBracket) => SHORT_LABEL[v]}
          interval={0}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          tickFormatter={(v: number) => formatINRCompact(v)}
          width={56}
        />
        <Tooltip cursor={{ fill: "var(--muted)" }} content={<ChartTooltip />} />
        <Bar dataKey="amount" radius={[4, 4, 0, 0]} maxBarSize={44} isAnimationActive={false}>
          {data.map((d, i) => (
            <Cell key={d.bracket} fill={SEVERITY_RAMP[i] ?? SEVERITY_RAMP[SEVERITY_RAMP.length - 1]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
