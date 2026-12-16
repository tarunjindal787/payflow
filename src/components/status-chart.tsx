"use client";

import { cn } from "@/lib/utils";
import { formatINRCompact } from "@/lib/format";
import type { ReminderStage } from "@/lib/types";

export type ChartStage = ReminderStage | "paid";

export interface StatusChartSegment {
  stage: ChartStage;
  label: string;
  amount: number;
  count: number;
  pending?: boolean;
}

const SEGMENT_STYLE: Record<ChartStage, { bar: string; dot: string }> = {
  none: { bar: "bg-muted-foreground/25", dot: "bg-muted-foreground" },
  stage1: { bar: "bg-info", dot: "bg-info" },
  stage2: { bar: "bg-pending", dot: "bg-pending" },
  stage3: { bar: "bg-overdue", dot: "bg-overdue" },
  paid: { bar: "bg-success", dot: "bg-success" },
};

interface StatusChartProps {
  segments: StatusChartSegment[];
  activeStage?: ChartStage | null;
  onSegmentClick?: (stage: ChartStage) => void;
  size?: "default" | "compact";
  className?: string;
}

export function StatusChart({ segments, activeStage, onSegmentClick, size = "default", className }: StatusChartProps) {
  const total = Math.max(
    segments.reduce((s, seg) => s + seg.amount, 0),
    1
  );
  const MIN_WIDTH_PCT = 6;

  return (
    <div className={cn("w-full", className)}>
      <div
        className={cn(
          "flex w-full gap-1 overflow-hidden rounded-md",
          size === "compact" ? "h-2.5" : "h-3.5"
        )}
        role="group"
        aria-label="Collection status chart"
      >
        {segments.map((seg) => {
          const pct = Math.max((seg.amount / total) * 100, seg.amount > 0 ? MIN_WIDTH_PCT : 2);
          const style = SEGMENT_STYLE[seg.stage];
          const isActive = activeStage === seg.stage;
          return (
            <button
              key={seg.stage}
              type="button"
              onClick={() => onSegmentClick?.(seg.stage)}
              style={{ flexGrow: pct, flexBasis: 0 }}
              className={cn(
                "group relative min-w-[6px] rounded-sm transition-all duration-300 ease-out",
                style.bar,
                onSegmentClick && "cursor-pointer hover:brightness-110",
                isActive && "ring-2 ring-foreground/60 ring-offset-1 ring-offset-background"
              )}
              title={`${seg.label} — ${formatINRCompact(seg.amount)} (${seg.count})`}
              aria-pressed={isActive}
            />
          );
        })}
      </div>
      {size === "default" && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5">
          {segments.map((seg) => {
            const style = SEGMENT_STYLE[seg.stage];
            return (
              <button
                key={seg.stage}
                type="button"
                onClick={() => onSegmentClick?.(seg.stage)}
                className={cn(
                  "flex items-center gap-1.5 text-xs text-muted-foreground transition-colors",
                  onSegmentClick && "cursor-pointer hover:text-foreground",
                  activeStage === seg.stage && "text-foreground font-medium"
                )}
              >
                <span className={cn("relative inline-flex h-1.5 w-1.5 rounded-full", style.dot)}>
                  {seg.pending && (
                    <span className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-60", style.dot)} />
                  )}
                </span>
                {seg.label}
                <span className="tabular text-foreground/70">{formatINRCompact(seg.amount)}</span>
                {seg.pending && <span className="font-medium text-overdue">● PENDING</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
