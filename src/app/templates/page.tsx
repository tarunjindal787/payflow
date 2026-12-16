"use client";

import { useRef, useState } from "react";
import { Copy, Eye, FileText, Plus, Trash2 } from "lucide-react";
import { usePayflowStore } from "@/lib/store";
import type { EmailTemplate, ReminderStage } from "@/lib/types";
import { STAGE_LABEL } from "@/lib/ageing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const VARIABLES = [
  "{{company_name}}",
  "{{contact_name}}",
  "{{voucher_number}}",
  "{{invoice_number}}",
  "{{amount}}",
  "{{total_outstanding}}",
  "{{due_date}}",
  "{{days_overdue}}",
  "{{reminder_stage}}",
];

const SAMPLE = {
  "{{company_name}}": "98 Latro Irrigation Systems",
  "{{contact_name}}": "Latro Irrigation Systems Accounts Team",
  "{{voucher_number}}": "V10234 — Due 02-12-2026 — ₹2,60,780",
  "{{invoice_number}}": "V10234 — Due 02-12-2026 — ₹2,60,780",
  "{{amount}}": "₹2,60,780",
  "{{total_outstanding}}": "₹2,60,780",
  "{{due_date}}": "02-12-2026",
  "{{days_overdue}}": "14",
  "{{reminder_stage}}": "Stage 2",
};

function renderPreview(text: string) {
  let out = text;
  for (const [k, v] of Object.entries(SAMPLE)) out = out.split(k).join(v);
  return out;
}

export default function TemplatesPage() {
  const templates = usePayflowStore((s) => s.templates);
  const updateTemplate = usePayflowStore((s) => s.updateTemplate);
  const addTemplate = usePayflowStore((s) => s.addTemplate);
  const duplicateTemplate = usePayflowStore((s) => s.duplicateTemplate);
  const deleteTemplate = usePayflowStore((s) => s.deleteTemplate);

  const [selectedId, setSelectedId] = useState<string | null>(templates[0]?.id ?? null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const subjectRef = useRef<HTMLInputElement>(null);
  const [lastFocused, setLastFocused] = useState<"subject" | "body">("body");

  const selected = templates.find((t) => t.id === selectedId) ?? null;
  const previewTemplate = templates.find((t) => t.id === previewId) ?? null;

  function insertVariable(variable: string) {
    if (!selected) return;
    if (lastFocused === "subject") {
      const el = subjectRef.current;
      const pos = el?.selectionStart ?? selected.subject.length;
      const next = selected.subject.slice(0, pos) + variable + selected.subject.slice(pos);
      updateTemplate({ ...selected, subject: next });
    } else {
      const el = bodyRef.current;
      const pos = el?.selectionStart ?? selected.body.length;
      const next = selected.body.slice(0, pos) + variable + selected.body.slice(pos);
      updateTemplate({ ...selected, body: next });
    }
  }

  function handleNew() {
    const t: EmailTemplate = {
      id: `tpl_${Date.now()}`,
      name: "Untitled Template",
      subject: "Subject for {{company_name}}",
      body: "Dear {{contact_name}},\n\n",
      signature: "Regards,\nFinancial Accounting Team",
      reminderStage: "stage1",
      status: "active",
      isPreloaded: false,
    };
    addTemplate(t);
    setSelectedId(t.id);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">Email Templates</h1>
        <Button size="sm" onClick={handleNew}>
          <Plus className="h-4 w-4" />
          New Template
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div className="flex flex-col gap-1">
          {templates.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelectedId(t.id)}
              className={cn(
                "flex flex-col gap-1 rounded-md border px-3 py-2.5 text-left transition-colors",
                selectedId === t.id ? "border-primary/40 bg-primary/5" : "border-transparent hover:bg-muted/50"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium">{t.name}</span>
                {t.status === "inactive" && (
                  <Badge variant="secondary" className="shrink-0">
                    Inactive
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline">{STAGE_LABEL[t.reminderStage]}</Badge>
                {t.isPreloaded && <span className="text-xs text-muted-foreground">Preloaded</span>}
              </div>
            </button>
          ))}
        </div>

        {selected ? (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Input
                value={selected.name}
                onChange={(e) => updateTemplate({ ...selected, name: e.target.value })}
                className="max-w-sm text-base font-medium"
              />
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setPreviewId(selected.id)}>
                  <Eye className="h-4 w-4" />
                  Preview
                </Button>
                <Button variant="outline" size="sm" onClick={() => duplicateTemplate(selected.id)}>
                  <Copy className="h-4 w-4" />
                  Duplicate
                </Button>
                {!selected.isPreloaded && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      deleteTemplate(selected.id);
                      setSelectedId(templates.find((t) => t.id !== selected.id)?.id ?? null);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </Button>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">Reminder Stage</Label>
                <Select
                  value={selected.reminderStage}
                  onValueChange={(v) => updateTemplate({ ...selected, reminderStage: v as ReminderStage })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(["stage1", "stage2", "stage3"] as ReminderStage[]).map((s) => (
                      <SelectItem key={s} value={s}>
                        {STAGE_LABEL[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">Status</Label>
                <Select
                  value={selected.status}
                  onValueChange={(v) => updateTemplate({ ...selected, status: v as "active" | "inactive" })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Label className="text-xs text-muted-foreground">Insert a variable into the focused field</Label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <FileText className="h-4 w-4" />
                    Insert Variable
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {VARIABLES.map((v) => (
                    <DropdownMenuItem key={v} onClick={() => insertVariable(v)} className="font-mono text-xs">
                      {v}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-muted-foreground">Subject</Label>
              <Input
                ref={subjectRef}
                value={selected.subject}
                onFocus={() => setLastFocused("subject")}
                onChange={(e) => updateTemplate({ ...selected, subject: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-muted-foreground">Email Body</Label>
              <Textarea
                ref={bodyRef}
                value={selected.body}
                onFocus={() => setLastFocused("body")}
                onChange={(e) => updateTemplate({ ...selected, body: e.target.value })}
                rows={10}
                className="font-mono text-sm"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-muted-foreground">Signature</Label>
              <Textarea
                value={selected.signature}
                onChange={(e) => updateTemplate({ ...selected, signature: e.target.value })}
                rows={3}
              />
            </div>
          </div>
        ) : (
          <div className="py-12 text-center text-sm text-muted-foreground">No templates yet.</div>
        )}
      </div>

      <Dialog open={!!previewTemplate} onOpenChange={(open) => !open && setPreviewId(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{previewTemplate?.name}</DialogTitle>
            <DialogDescription>Preview with sample data</DialogDescription>
          </DialogHeader>
          {previewTemplate && (
            <div className="flex flex-col gap-3 text-sm">
              <div>
                <div className="text-xs text-muted-foreground">Subject</div>
                <div className="font-medium">{renderPreview(previewTemplate.subject)}</div>
              </div>
              <div className="whitespace-pre-wrap rounded-md border bg-muted/30 p-3">
                {renderPreview(previewTemplate.body)}
                {"\n\n"}
                {previewTemplate.signature}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
