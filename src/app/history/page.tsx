"use client";

import { useMemo, useState } from "react";
import { Eye, Search } from "lucide-react";
import { usePayflowStore } from "@/lib/store";
import { companyName } from "@/lib/derived";
import { formatINR, formatDateDDMMYYYY } from "@/lib/format";
import { STAGE_LABEL } from "@/lib/ageing";
import type { ReminderStage } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { CampaignStatusBadge, StageBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function HistoryPage() {
  const history = usePayflowStore((s) => s.history);
  const companies = usePayflowStore((s) => s.companies);

  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [viewId, setViewId] = useState<string | null>(null);

  const sorted = useMemo(() => [...history].sort((a, b) => b.dateSent.localeCompare(a.dateSent)), [history]);

  const repeatIds = useMemo(() => {
    const seen = new Set<string>();
    const repeats = new Set<string>();
    [...sorted].reverse().forEach((entry) => {
      const key = `${entry.companyId}:${entry.reminderStage}`;
      if (seen.has(key)) repeats.add(entry.id);
      seen.add(key);
    });
    return repeats;
  }, [sorted]);

  const rows = useMemo(
    () =>
      sorted
        .filter(
          (e) =>
            companyName(companies, e.companyId).toLowerCase().includes(query.toLowerCase()) ||
            e.recipient.toLowerCase().includes(query.toLowerCase())
        )
        .filter((e) => stageFilter === "all" || e.reminderStage === stageFilter)
        .filter((e) => !dateFrom || e.dateSent >= dateFrom)
        .filter((e) => !dateTo || e.dateSent <= dateTo),
    [sorted, companies, query, stageFilter, dateFrom, dateTo]
  );

  const viewing = history.find((e) => e.id === viewId) ?? null;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-xl font-semibold tracking-tight">Follow-up History</h1>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative max-w-xs flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search company or email…" className="pl-8" />
        </div>
        <Select value={stageFilter} onValueChange={setStageFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Stage" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All stages</SelectItem>
            {(["stage1", "stage2", "stage3"] as ReminderStage[]).map((s) => (
              <SelectItem key={s} value={s}>
                {STAGE_LABEL[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-40" />
        <span className="text-xs text-muted-foreground">to</span>
        <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-40" />
        <span className="text-sm text-muted-foreground">{rows.length} sent</span>
      </div>

      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Company</TableHead>
              <TableHead>Recipient</TableHead>
              <TableHead>Vouchers</TableHead>
              <TableHead className="text-right">Outstanding</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead>Date Sent</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="max-w-44 truncate font-medium">{companyName(companies, e.companyId)}</TableCell>
                <TableCell className="max-w-44 truncate text-sm text-muted-foreground">{e.recipient}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{e.voucherNos.join(", ")}</TableCell>
                <TableCell className="tabular text-right font-medium">{formatINR(e.totalOutstanding)}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    <StageBadge stage={e.reminderStage} />
                    {repeatIds.has(e.id) && (
                      <Badge variant="secondary" className="text-[10px]">
                        Repeat
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="max-w-56 truncate text-sm">{e.subject}</TableCell>
                <TableCell className="tabular text-sm text-muted-foreground">{formatDateDDMMYYYY(e.dateSent)}</TableCell>
                <TableCell>
                  <CampaignStatusBadge status={e.status} />
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="outline" size="sm" onClick={() => setViewId(e.id)}>
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="py-8 text-center text-sm text-muted-foreground">
                  No follow-ups match these filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!viewing} onOpenChange={(open) => !open && setViewId(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{viewing && companyName(companies, viewing.companyId)}</DialogTitle>
            <DialogDescription>{viewing?.subject}</DialogDescription>
          </DialogHeader>
          {viewing && <div className="whitespace-pre-wrap rounded-md border bg-muted/30 p-3 text-sm">{viewing.body}</div>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
