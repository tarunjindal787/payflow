"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Eye, Search, ShieldCheck, Send } from "lucide-react";
import { usePayflowStore } from "@/lib/store";
import { companyName } from "@/lib/derived";
import { formatINR } from "@/lib/format";
import { STAGE_LABEL } from "@/lib/ageing";
import type { EmailCampaign, ReminderStage } from "@/lib/types";
import { CampaignStatusBadge, StageBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function CampaignsPage() {
  return (
    <Suspense fallback={null}>
      <CampaignsPageInner />
    </Suspense>
  );
}

function CampaignsPageInner() {
  const campaigns = usePayflowStore((s) => s.campaigns);
  const companies = usePayflowStore((s) => s.companies);
  const vouchers = usePayflowStore((s) => s.vouchers);
  const updateCampaign = usePayflowStore((s) => s.updateCampaign);
  const approveCampaign = usePayflowStore((s) => s.approveCampaign);
  const sendCampaign = usePayflowStore((s) => s.sendCampaign);
  const searchParams = useSearchParams();

  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<string>(searchParams.get("stage") ?? "all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [composerId, setComposerId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      campaigns
        .filter((c) => companyName(companies, c.companyId).toLowerCase().includes(query.toLowerCase()))
        .filter((c) => stageFilter === "all" || c.reminderStage === stageFilter)
        .filter((c) => statusFilter === "all" || c.status === statusFilter)
        .sort((a, b) => b.totalOutstanding - a.totalOutstanding),
    [campaigns, companies, query, stageFilter, statusFilter]
  );

  const composer = campaigns.find((c) => c.id === composerId) ?? null;
  const confirmCampaign = campaigns.find((c) => c.id === confirmId) ?? null;

  function handleSend(id: string) {
    sendCampaign(id);
    setConfirmId(null);
    setComposerId(null);
    toast.success("Demo Sent — no real email was delivered in this phase.");
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-xl font-semibold tracking-tight">Email Campaigns</h1>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search company…" className="pl-8" />
        </div>
        <Select value={stageFilter} onValueChange={setStageFilter}>
          <SelectTrigger className="w-44">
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
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {(["draft", "approved", "sent", "failed"] as const).map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">{rows.length} campaigns</span>
      </div>

      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Company</TableHead>
              <TableHead>Recipient</TableHead>
              <TableHead className="text-right">Outstanding</TableHead>
              <TableHead className="text-right">Vouchers</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((c) => (
              <TableRow key={c.id} id={`campaign-${c.id}`}>
                <TableCell className="max-w-48 truncate font-medium">{companyName(companies, c.companyId)}</TableCell>
                <TableCell className="max-w-48 truncate text-sm text-muted-foreground">
                  {c.recipient || <span className="text-overdue">No contact email</span>}
                </TableCell>
                <TableCell className="tabular text-right font-medium">{formatINR(c.totalOutstanding)}</TableCell>
                <TableCell className="tabular text-right">{c.voucherIds.length}</TableCell>
                <TableCell>
                  <StageBadge stage={c.reminderStage} />
                </TableCell>
                <TableCell>
                  <CampaignStatusBadge status={c.status} />
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => setComposerId(c.id)}>
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </Button>
                    {c.status === "draft" && (
                      <Button size="sm" variant="outline" onClick={() => approveCampaign(c.id)}>
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Approve
                      </Button>
                    )}
                    {c.status === "approved" && (
                      <Button size="sm" onClick={() => setConfirmId(c.id)} disabled={!c.recipient}>
                        <Send className="h-3.5 w-3.5" />
                        Send
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Composer */}
      <Dialog open={!!composer} onOpenChange={(open) => !open && setComposerId(null)}>
        <DialogContent className="max-w-xl">
          {composer && (
            <ComposerBody
              campaign={composer}
              companyLabel={companyName(companies, composer.companyId)}
              voucherCount={composer.voucherIds.length}
              onSave={(patch) => updateCampaign({ ...composer, ...patch })}
              onApprove={() => approveCampaign(composer.id)}
              onSendClick={() => setConfirmId(composer.id)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Send confirmation */}
      <Dialog open={!!confirmCampaign} onOpenChange={(open) => !open && setConfirmId(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Confirm & Send</DialogTitle>
            <DialogDescription>
              This will be recorded as a <strong>Demo Sent</strong> email in this frontend-only phase — no real
              message is delivered.
            </DialogDescription>
          </DialogHeader>
          {confirmCampaign && (
            <div className="flex flex-col gap-2 rounded-md border bg-muted/30 p-3 text-sm">
              <Row label="Company" value={companyName(companies, confirmCampaign.companyId)} />
              <Row label="Recipient" value={confirmCampaign.recipient || "—"} />
              <Row label="Outstanding" value={formatINR(confirmCampaign.totalOutstanding)} />
              <Row label="Vouchers" value={confirmCampaign.voucherIds.map((id) => vouchers.find((v) => v.id === id)?.voucherNo).join(", ")} />
              <Row label="Stage" value={STAGE_LABEL[confirmCampaign.reminderStage]} />
              <Row label="Subject" value={confirmCampaign.subject} />
              <div className="mt-1 max-h-40 overflow-y-auto whitespace-pre-wrap rounded border bg-background p-2 text-xs">
                {confirmCampaign.body}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmId(null)}>
              Cancel
            </Button>
            <Button onClick={() => confirmCampaign && handleSend(confirmCampaign.id)}>Confirm & Send</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="shrink-0 text-xs text-muted-foreground">{label}</span>
      <span className="truncate text-right text-sm">{value}</span>
    </div>
  );
}

function ComposerBody({
  campaign,
  companyLabel,
  voucherCount,
  onSave,
  onApprove,
  onSendClick,
}: {
  campaign: EmailCampaign;
  companyLabel: string;
  voucherCount: number;
  onSave: (patch: Partial<EmailCampaign>) => void;
  onApprove: () => void;
  onSendClick: () => void;
}) {
  return (
    <>
      <DialogHeader>
        <DialogTitle>{companyLabel}</DialogTitle>
        <DialogDescription>
          {voucherCount} voucher(s) · {STAGE_LABEL[campaign.reminderStage]} · {formatINR(campaign.totalOutstanding)} outstanding
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <Label className="text-xs text-muted-foreground">Recipient</Label>
            <Input value={campaign.recipient} onChange={(e) => onSave({ recipient: e.target.value })} placeholder="name@company.com" />
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs text-muted-foreground">CC</Label>
            <Input value={campaign.cc} onChange={(e) => onSave({ cc: e.target.value })} placeholder="optional" />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Subject</Label>
          <Input value={campaign.subject} onChange={(e) => onSave({ subject: e.target.value })} />
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Body</Label>
          <Textarea value={campaign.body} onChange={(e) => onSave({ body: e.target.value })} rows={9} className="font-mono text-sm" />
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Signature</Label>
          <Textarea value={campaign.signature} onChange={(e) => onSave({ signature: e.target.value })} rows={3} />
        </div>
      </div>
      <DialogFooter className="flex items-center justify-between gap-2 sm:justify-between">
        <CampaignStatusBadge status={campaign.status} />
        <div className="flex gap-2">
          {campaign.status === "draft" && (
            <Button variant="outline" onClick={onApprove}>
              <ShieldCheck className="h-4 w-4" />
              Approve
            </Button>
          )}
          {campaign.status === "approved" && (
            <Button onClick={onSendClick} disabled={!campaign.recipient}>
              <Send className="h-4 w-4" />
              Send
            </Button>
          )}
        </div>
      </DialogFooter>
    </>
  );
}
