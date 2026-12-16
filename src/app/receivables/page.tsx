"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { usePayflowStore } from "@/lib/store";
import { companyName } from "@/lib/derived";
import { formatINR, formatDateDDMMYYYY } from "@/lib/format";
import { AGEING_BRACKET_LABEL, STAGE_LABEL } from "@/lib/ageing";
import type { PaymentStatus, ReminderStage } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { StageBadge, PaymentStatusBadge } from "@/components/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const PAYMENT_STATUSES: PaymentStatus[] = ["outstanding", "paid", "disputed", "on_hold"];

export default function ReceivablesPage() {
  return (
    <Suspense fallback={null}>
      <ReceivablesPageInner />
    </Suspense>
  );
}

function ReceivablesPageInner() {
  const vouchers = usePayflowStore((s) => s.vouchers);
  const companies = usePayflowStore((s) => s.companies);
  const setVoucherStatus = usePayflowStore((s) => s.setVoucherStatus);
  const searchParams = useSearchParams();

  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<string>(searchParams.get("stage") ?? "all");
  const [statusFilter, setStatusFilter] = useState<string>(searchParams.get("status") ?? "all");
  const [bracketFilter, setBracketFilter] = useState<string>("all");

  const rows = useMemo(() => {
    return vouchers
      .filter((v) => companyName(companies, v.companyId).toLowerCase().includes(query.toLowerCase()) || v.voucherNo.toLowerCase().includes(query.toLowerCase()))
      .filter((v) => stageFilter === "all" || v.reminderStage === stageFilter)
      .filter((v) => statusFilter === "all" || v.paymentStatus === statusFilter)
      .filter((v) => bracketFilter === "all" || v.ageingBracket === bracketFilter)
      .sort((a, b) => b.overdueDays - a.overdueDays);
  }, [vouchers, companies, query, stageFilter, statusFilter, bracketFilter]);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-xl font-semibold tracking-tight">Receivables</h1>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search voucher or company…" className="pl-8" />
        </div>
        <Select value={stageFilter} onValueChange={setStageFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Stage" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All stages</SelectItem>
            {(["none", "stage1", "stage2", "stage3"] as ReminderStage[]).map((s) => (
              <SelectItem key={s} value={s}>
                {STAGE_LABEL[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Payment status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {PAYMENT_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {s.replace("_", " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={bracketFilter} onValueChange={setBracketFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Ageing" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All ageing</SelectItem>
            {Object.entries(AGEING_BRACKET_LABEL).map(([k, label]) => (
              <SelectItem key={k} value={k}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">{rows.length} vouchers</span>
      </div>

      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Voucher</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Txn Date</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead className="text-right">Age</TableHead>
              <TableHead className="text-right">Overdue</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Ageing</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead>Last Reminder</TableHead>
              <TableHead>Payment Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((v) => (
              <TableRow key={v.id} id={`voucher-${v.id}`}>
                <TableCell className="tabular">{v.voucherNo}</TableCell>
                <TableCell className="max-w-48 truncate">{companyName(companies, v.companyId)}</TableCell>
                <TableCell className="tabular text-sm text-muted-foreground">{formatDateDDMMYYYY(v.transactionDate)}</TableCell>
                <TableCell className="tabular text-sm text-muted-foreground">{formatDateDDMMYYYY(v.dueDate)}</TableCell>
                <TableCell className="tabular text-right">{v.age}</TableCell>
                <TableCell className={`tabular text-right ${v.overdueDays > 0 ? "text-overdue font-medium" : "text-muted-foreground"}`}>
                  {v.overdueDays > 0 ? `${v.overdueDays}d` : "Not due"}
                </TableCell>
                <TableCell className="tabular text-right font-medium">{formatINR(v.outstandingAmount)}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{AGEING_BRACKET_LABEL[v.ageingBracket]}</TableCell>
                <TableCell>
                  <StageBadge stage={v.reminderStage} />
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {v.lastReminderDate ? formatDateDDMMYYYY(v.lastReminderDate) : "Never"}
                </TableCell>
                <TableCell>
                  <Select value={v.paymentStatus} onValueChange={(val) => setVoucherStatus(v.id, val as PaymentStatus)}>
                    <SelectTrigger className="h-8 w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          <PaymentStatusBadge status={s} />
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
