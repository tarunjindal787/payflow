"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UploadCloud, ShieldCheck, ArrowUpRight } from "lucide-react";
import { usePayflowStore } from "@/lib/store";
import { aggregateCompanies, computeDashboardStats } from "@/lib/derived";
import { formatINR, formatINRCompact } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusChart, type ChartStage } from "@/components/status-chart";
import { AgeingChart } from "@/components/charts/ageing-chart";
import { TopCompaniesChart } from "@/components/charts/top-companies-chart";
import { StageBadge } from "@/components/status-badge";

export default function OverviewPage() {
  const router = useRouter();
  const companies = usePayflowStore((s) => s.companies);
  const vouchers = usePayflowStore((s) => s.vouchers);
  const campaigns = usePayflowStore((s) => s.campaigns);
  const activity = usePayflowStore((s) => s.activity);
  const [activeStage, setActiveStage] = useState<ChartStage | null>(null);

  const stats = useMemo(() => computeDashboardStats(companies, vouchers, campaigns), [companies, vouchers, campaigns]);
  const aggregates = useMemo(() => aggregateCompanies(companies, vouchers), [companies, vouchers]);

  const attention = useMemo(
    () =>
      aggregates
        .filter((a) => !a.company.excluded && a.totalOutstanding > 0 && a.maxOverdueDays > 0)
        .sort((a, b) => b.maxOverdueDays - a.maxOverdueDays || b.totalOutstanding - a.totalOutstanding)
        .slice(0, 6),
    [aggregates]
  );

  const topCompanies = useMemo(
    () =>
      aggregates
        .filter((a) => a.totalOutstanding > 0)
        .sort((a, b) => b.totalOutstanding - a.totalOutstanding)
        .slice(0, 8)
        .map((a) => ({ name: a.company.name.replace(/^\d+\s*/, ""), amount: a.totalOutstanding })),
    [aggregates]
  );

  const upcoming = useMemo(
    () =>
      aggregates
        .filter((a) => !a.company.excluded && (a.nextStage === "stage1" || a.nextStage === "stage2"))
        .sort((a, b) => b.totalOutstanding - a.totalOutstanding)
        .slice(0, 5),
    [aggregates]
  );

  const chartSegments = stats.stageBuckets.map((b) => ({
    stage: (b.label === "Paid" ? "paid" : b.stage) as ChartStage,
    label: b.label,
    amount: b.amount,
    count: b.count,
    pending: b.label === "Stage 3" && stats.pendingApprovals > 0,
  }));

  function handleSegmentClick(stage: ChartStage) {
    setActiveStage((prev) => (prev === stage ? null : stage));
    if (stage === "stage3") router.push("/campaigns?stage=stage3");
    else if (stage === "paid") router.push("/receivables?status=paid");
    else router.push(`/receivables?stage=${stage}`);
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="text-xl font-semibold tracking-tight">Overview</h1>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href="/upload">
              <UploadCloud className="h-4 w-4" />
              Upload New Report
            </Link>
          </Button>
          <Button asChild>
            <Link href="/campaigns?stage=stage3">
              <ShieldCheck className="h-4 w-4" />
              Review Pending Approvals
              {stats.pendingApprovals > 0 && (
                <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-foreground/20 px-1 text-xs">
                  {stats.pendingApprovals}
                </span>
              )}
            </Link>
          </Button>
        </div>
      </div>

      <section className="flex flex-col gap-4">
        <div>
          <div className="text-sm text-muted-foreground">Total Outstanding</div>
          <div className="text-[2.75rem] font-semibold leading-none tracking-tight">
            {formatINR(stats.totalOutstanding)}
          </div>
        </div>
        <StatusChart segments={chartSegments} activeStage={activeStage} onSegmentClick={handleSegmentClick} />

        <div className="mt-2 flex flex-wrap items-center gap-x-8 gap-y-3 border-t pt-4">
          <StatTile label="Overdue Amount" value={formatINRCompact(stats.overdueAmount)} tone="overdue" />
          <StatTile label="Overdue Companies" value={String(stats.overdueCompanies)} tone="overdue" />
          <StatTile label="Pending Approvals" value={String(stats.pendingApprovals)} tone="pending" />
          <StatTile label="Emails Sent" value={String(stats.emailsSent)} tone="success" />
          <StatTile label="Total Companies" value={String(stats.totalCompanies)} />
          <StatTile label="Open Vouchers" value={String(stats.totalReceivables)} />
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">Ageing Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <AgeingChart data={stats.ageingBuckets} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">Companies by Outstanding Amount</CardTitle>
          </CardHeader>
          <CardContent>
            <TopCompaniesChart data={topCompanies} />
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-x-8 gap-y-6 lg:grid-cols-3">
        <ListPanel title="Companies Requiring Attention" seeAllHref="/companies">
          {attention.length === 0 && <EmptyRow text="Nothing overdue right now." />}
          {attention.map((a) => (
            <button
              key={a.company.id}
              onClick={() => router.push(`/companies?focus=${a.company.id}`)}
              className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-muted/50"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{a.company.name.replace(/^\d+\s*/, "")}</div>
                <div className="text-xs text-muted-foreground">{a.maxOverdueDays} days overdue</div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="tabular text-sm font-medium">{formatINRCompact(a.totalOutstanding)}</span>
                <StageBadge stage={a.nextStage} />
              </div>
            </button>
          ))}
        </ListPanel>

        <ListPanel title="Recent Activity">
          {activity.length === 0 && <EmptyRow text="No activity yet." />}
          {activity.slice(0, 7).map((a) => (
            <div key={a.id} className="flex items-start justify-between gap-3 py-2.5">
              <span className="text-sm">{a.message}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{a.timestamp}</span>
            </div>
          ))}
        </ListPanel>

        <ListPanel title="Upcoming Follow-ups" seeAllHref="/campaigns">
          {upcoming.length === 0 && <EmptyRow text="Nothing queued." />}
          {upcoming.map((a) => (
            <button
              key={a.company.id}
              onClick={() => router.push(`/campaigns?focus=${a.company.id}`)}
              className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-muted/50"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{a.company.name.replace(/^\d+\s*/, "")}</div>
                <div className="text-xs text-muted-foreground">Next: {a.nextStage === "stage1" ? "Stage 2" : "Stage 3"}</div>
              </div>
              <span className="tabular text-sm font-medium">{formatINRCompact(a.totalOutstanding)}</span>
            </button>
          ))}
        </ListPanel>
      </section>
    </div>
  );
}

function StatTile({ label, value, tone }: { label: string; value: string; tone?: "overdue" | "pending" | "success" }) {
  const toneClass =
    tone === "overdue" ? "text-overdue" : tone === "pending" ? "text-pending-foreground" : tone === "success" ? "text-success" : "text-foreground";
  return (
    <div className="flex flex-col">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`tabular text-lg font-semibold ${toneClass}`}>{value}</span>
    </div>
  );
}

function ListPanel({ title, seeAllHref, children }: { title: string; seeAllHref?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between border-b pb-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        {seeAllHref && (
          <Link href={seeAllHref} className="flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground">
            See all <ArrowUpRight className="h-3 w-3" />
          </Link>
        )}
      </div>
      <div className="divide-y">{children}</div>
    </div>
  );
}

function EmptyRow({ text }: { text: string }) {
  return <div className="py-4 text-sm text-muted-foreground">{text}</div>;
}
