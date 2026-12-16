"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronDown, ChevronRight, Mail, Search, Send } from "lucide-react";
import { usePayflowStore } from "@/lib/store";
import { aggregateCompanies, type CompanyAggregate } from "@/lib/derived";
import { formatINR, formatDateDDMMYYYY } from "@/lib/format";
import { AGEING_BRACKET_LABEL } from "@/lib/ageing";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { StageBadge, PaymentStatusBadge } from "@/components/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type SortKey = "name" | "outstanding" | "overdue";

export default function CompaniesPage() {
  return (
    <Suspense fallback={null}>
      <CompaniesPageInner />
    </Suspense>
  );
}

function CompaniesPageInner() {
  const companies = usePayflowStore((s) => s.companies);
  const vouchers = usePayflowStore((s) => s.vouchers);
  const updateCompanyContact = usePayflowStore((s) => s.updateCompanyContact);
  const searchParams = useSearchParams();
  const focusId = searchParams.get("focus");

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("outstanding");
  const [expanded, setExpanded] = useState<Set<string>>(new Set(focusId ? [focusId] : []));
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editingEmail, setEditingEmail] = useState<string | null>(null);

  const aggregates = useMemo(() => aggregateCompanies(companies, vouchers), [companies, vouchers]);

  const filtered = useMemo(() => {
    let list = aggregates.filter((a) => a.company.name.toLowerCase().includes(query.toLowerCase()));
    list = [...list].sort((a, b) => {
      if (sort === "name") return a.company.name.localeCompare(b.company.name);
      if (sort === "overdue") return b.maxOverdueDays - a.maxOverdueDays;
      return b.totalOutstanding - a.totalOutstanding;
    });
    return list;
  }, [aggregates, query, sort]);

  useEffect(() => {
    if (focusId) {
      const el = document.getElementById(`company-${focusId}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [focusId]);

  function toggleExpand(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight">Companies</h1>
        {selected.size > 0 && (
          <Button size="sm" asChild>
            <a href="/campaigns">
              <Send className="h-4 w-4" />
              Prepare reminders for {selected.size} selected
            </a>
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search companies…" className="pl-8" />
        </div>
        <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="outstanding">Sort: Outstanding amount</SelectItem>
            <SelectItem value="overdue">Sort: Days overdue</SelectItem>
            <SelectItem value="name">Sort: Name (A–Z)</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">{filtered.length} companies</span>
      </div>

      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10" />
              <TableHead className="w-10" />
              <TableHead>Company</TableHead>
              <TableHead>Contact Email</TableHead>
              <TableHead className="text-right">Vouchers</TableHead>
              <TableHead className="text-right">Oldest Outstanding</TableHead>
              <TableHead className="text-right">Max Overdue</TableHead>
              <TableHead className="text-right">Outstanding</TableHead>
              <TableHead>Next Stage</TableHead>
              <TableHead>Last Reminder</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((a) => (
              <CompanyRows
                key={a.company.id}
                aggregate={a}
                expanded={expanded.has(a.company.id)}
                selected={selected.has(a.company.id)}
                editingEmail={editingEmail === a.company.id}
                onToggleExpand={() => toggleExpand(a.company.id)}
                onToggleSelect={() => toggleSelect(a.company.id)}
                onStartEditEmail={() => setEditingEmail(a.company.id)}
                onSaveEmail={(email) => {
                  updateCompanyContact(a.company.id, email);
                  setEditingEmail(null);
                }}
              />
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function CompanyRows({
  aggregate,
  expanded,
  selected,
  editingEmail,
  onToggleExpand,
  onToggleSelect,
  onStartEditEmail,
  onSaveEmail,
}: {
  aggregate: CompanyAggregate;
  expanded: boolean;
  selected: boolean;
  editingEmail: boolean;
  onToggleExpand: () => void;
  onToggleSelect: () => void;
  onStartEditEmail: () => void;
  onSaveEmail: (email: string) => void;
}) {
  const { company, openVouchers, voucherCount, oldestOutstandingDate, maxOverdueDays, totalOutstanding, nextStage, lastReminderDate } =
    aggregate;
  const [draft, setDraft] = useState(company.contact.email ?? "");

  return (
    <>
      <TableRow id={`company-${company.id}`} className={company.excluded ? "opacity-60" : undefined}>
        <TableCell>
          <Checkbox checked={selected} onCheckedChange={onToggleSelect} disabled={company.excluded} />
        </TableCell>
        <TableCell>
          <button onClick={onToggleExpand} className="text-muted-foreground hover:text-foreground">
            {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
        </TableCell>
        <TableCell className="max-w-64">
          <div className="truncate font-medium">{company.name}</div>
          {company.excluded && (
            <Badge variant="secondary" className="mt-0.5">
              Excluded — {company.exclusionReason}
            </Badge>
          )}
        </TableCell>
        <TableCell>
          {editingEmail ? (
            <Input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={() => onSaveEmail(draft)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onSaveEmail(draft);
                if (e.key === "Escape") onSaveEmail(company.contact.email ?? "");
              }}
              placeholder="name@company.com"
              className="h-8 w-48"
            />
          ) : company.contact.email ? (
            <button onClick={onStartEditEmail} className="flex items-center gap-1.5 text-sm hover:underline">
              <Mail className="h-3.5 w-3.5 text-muted-foreground" />
              {company.contact.email}
            </button>
          ) : (
            <button onClick={onStartEditEmail} className="text-sm text-muted-foreground underline decoration-dotted">
              Add email
            </button>
          )}
        </TableCell>
        <TableCell className="tabular text-right">{voucherCount}</TableCell>
        <TableCell className="tabular text-right">
          {oldestOutstandingDate ? formatDateDDMMYYYY(oldestOutstandingDate) : "—"}
        </TableCell>
        <TableCell className="tabular text-right">{maxOverdueDays > 0 ? `${maxOverdueDays}d` : "—"}</TableCell>
        <TableCell className="tabular text-right font-medium">{formatINR(totalOutstanding)}</TableCell>
        <TableCell>
          <StageBadge stage={nextStage} />
        </TableCell>
        <TableCell className="text-sm text-muted-foreground">
          {lastReminderDate ? formatDateDDMMYYYY(lastReminderDate) : "Never"}
        </TableCell>
      </TableRow>
      {expanded && (
        <TableRow>
          <TableCell colSpan={10} className="bg-muted/30 p-0">
            <div className="px-10 py-3">
              {openVouchers.length === 0 ? (
                <div className="py-2 text-sm text-muted-foreground">No open vouchers.</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Voucher</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Ageing</TableHead>
                      <TableHead className="text-right">Overdue Days</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {openVouchers.map((v) => (
                      <TableRow key={v.id}>
                        <TableCell className="tabular">{v.voucherNo}</TableCell>
                        <TableCell className="tabular">{formatDateDDMMYYYY(v.dueDate)}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{AGEING_BRACKET_LABEL[v.ageingBracket]}</TableCell>
                        <TableCell className="tabular text-right">{v.overdueDays}</TableCell>
                        <TableCell className="tabular text-right">{formatINR(v.outstandingAmount)}</TableCell>
                        <TableCell>
                          <PaymentStatusBadge status={v.paymentStatus} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}
