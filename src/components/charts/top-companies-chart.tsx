"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatINRCompact } from "@/lib/format";

interface TopCompanyDatum {
  name: string;
  amount: number;
}

const MAX_LABEL_CHARS = 16;

function truncateLabel(v: string): string {
  return v.length > MAX_LABEL_CHARS ? v.slice(0, MAX_LABEL_CHARS - 1) + "…" : v;
}

// A plain single-line <text> tick — Recharts' default category tick wraps
// long labels onto multiple lines within the axis width, which reads worse
// than a measured truncation (the full name still rides the tooltip).
function CompanyTick({ x, y, payload }: { x?: number; y?: number; payload?: { value: string } }) {
  if (x === undefined || y === undefined || !payload) return null;
  return (
    <text x={x} y={y} dy={4} textAnchor="end" fontSize={12} fill="var(--foreground)">
      {truncateLabel(payload.value)}
    </text>
  );
}

function ChartTooltip({ active, payload }: { active?: boolean; payload?: { payload: TopCompanyDatum }[] }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="max-w-56 rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
      <div className="truncate font-medium text-popover-foreground">{d.name}</div>
      <div className="tabular text-muted-foreground">{formatINRCompact(d.amount)} outstanding</div>
    </div>
  );
}

export function TopCompaniesChart({ data }: { data: TopCompanyDatum[] }) {
  const height = Math.max(data.length * 34, 160);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 48, left: 0, bottom: 0 }} barCategoryGap={8}>
        <CartesianGrid horizontal={false} stroke="var(--border)" />
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={132} tick={<CompanyTick />} />
        <Tooltip cursor={{ fill: "var(--muted)" }} content={<ChartTooltip />} />
        <Bar dataKey="amount" fill="var(--primary)" radius={[0, 4, 4, 0]} maxBarSize={18} isAnimationActive={false}>
          <LabelList
            dataKey="amount"
            position="right"
            formatter={(v?: unknown) => (typeof v === "number" ? formatINRCompact(v) : String(v ?? ""))}
            style={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
