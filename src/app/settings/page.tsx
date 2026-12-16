"use client";

import { useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Mail, Plus, X } from "lucide-react";
import { usePayflowStore } from "@/lib/store";
import { aggregateCompanies } from "@/lib/derived";
import { formatINR } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function SettingsPage() {
  const settings = usePayflowStore((s) => s.settings);
  const updateSettings = usePayflowStore((s) => s.updateSettings);
  const companies = usePayflowStore((s) => s.companies);
  const vouchers = usePayflowStore((s) => s.vouchers);
  const setCompanyExcluded = usePayflowStore((s) => s.setCompanyExcluded);
  const [newEmail, setNewEmail] = useState("");

  const aggregates = useMemo(() => aggregateCompanies(companies, vouchers), [companies, vouchers]);
  const disputed = useMemo(() => vouchers.filter((v) => v.paymentStatus === "disputed"), [vouchers]);
  const onHold = useMemo(() => vouchers.filter((v) => v.paymentStatus === "on_hold"), [vouchers]);

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <h1 className="text-xl font-semibold tracking-tight">Settings</h1>

      <Tabs defaultValue="general">
        <TabsList className="flex-wrap">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="ageing">Ageing</TabsTrigger>
          <TabsTrigger value="reminders">Reminders</TabsTrigger>
          <TabsTrigger value="email">Email</TabsTrigger>
          <TabsTrigger value="exclusions">Exclusions</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="flex flex-col gap-4 pt-5">
          <Field label="Application Name">
            <Input value={settings.applicationName} onChange={(e) => updateSettings({ applicationName: e.target.value })} className="max-w-xs" />
          </Field>
          <Field label="Currency">
            <Input value="INR (₹)" disabled className="max-w-xs" />
          </Field>
          <Field label="Date Format">
            <Input value="DD-MM-YYYY" disabled className="max-w-xs" />
          </Field>
          <Field label="Reporting Date" hint="Ageing and overdue days are calculated against this date.">
            <Input
              type="date"
              value={settings.reportingDate}
              onChange={(e) => updateSettings({ reportingDate: e.target.value })}
              className="max-w-xs"
            />
          </Field>
        </TabsContent>

        <TabsContent value="ageing" className="flex flex-col gap-4 pt-5">
          <p className="text-sm text-muted-foreground">
            Overdue days up to each threshold fall into that ageing bracket. Changing these recalculates every open
            voucher immediately.
          </p>
          <Field label="Under 30 Days — up to">
            <NumberInput value={settings.ageing.under30} onChange={(v) => updateSettings({ ageing: { ...settings.ageing, under30: v } })} suffix="days" />
          </Field>
          <Field label="31–45 Days — up to">
            <NumberInput value={settings.ageing.d31to45} onChange={(v) => updateSettings({ ageing: { ...settings.ageing, d31to45: v } })} suffix="days" />
          </Field>
          <Field label="46–90 Days — up to">
            <NumberInput value={settings.ageing.d46to90} onChange={(v) => updateSettings({ ageing: { ...settings.ageing, d46to90: v } })} suffix="days" />
          </Field>
          <Field label="91–360 Days — up to">
            <NumberInput value={settings.ageing.d91to360} onChange={(v) => updateSettings({ ageing: { ...settings.ageing, d91to360: v } })} suffix="days" />
          </Field>
          <Field label="Above 360 Days">
            <Input value="Everything beyond the threshold above" disabled className="max-w-xs" />
          </Field>
        </TabsContent>

        <TabsContent value="reminders" className="flex flex-col gap-4 pt-5">
          <Field label="Stage 1 — Gentle reminder from" hint="Days overdue">
            <NumberInput value={settings.reminders.stage1Days} onChange={(v) => updateSettings({ reminders: { ...settings.reminders, stage1Days: v } })} suffix="days" />
          </Field>
          <Field label="Stage 2 — Follow-up reminder from" hint="Days overdue">
            <NumberInput value={settings.reminders.stage2Days} onChange={(v) => updateSettings({ reminders: { ...settings.reminders, stage2Days: v } })} suffix="days" />
          </Field>
          <Field label="Stage 3 — Final notice from" hint="Days overdue, requires manual approval">
            <NumberInput value={settings.reminders.stage3Days} onChange={(v) => updateSettings({ reminders: { ...settings.reminders, stage3Days: v } })} suffix="days" />
          </Field>
          <Field label="Repeat Interval" hint="Minimum days before the same stage can be resent">
            <NumberInput
              value={settings.reminders.repeatIntervalDays}
              onChange={(v) => updateSettings({ reminders: { ...settings.reminders, repeatIntervalDays: v } })}
              suffix="days"
            />
          </Field>
          <Field label="High-Value Escalation Threshold" hint="Companies above this outstanding amount are flagged for escalation">
            <NumberInput
              value={settings.reminders.highValueThreshold}
              onChange={(v) => updateSettings({ reminders: { ...settings.reminders, highValueThreshold: v } })}
              suffix="₹"
            />
          </Field>
        </TabsContent>

        <TabsContent value="email" className="flex flex-col gap-4 pt-5">
          <div className="flex items-center justify-between rounded-md border p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-muted">
                <Mail className="h-4 w-4 text-muted-foreground" />
              </div>
              <div>
                <div className="text-sm font-medium">Gmail Connection</div>
                <div className="text-xs text-muted-foreground">
                  {settings.gmailConnected ? settings.gmailAccount : "Not connected — arrives with the backend phase"}
                </div>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => toast.info("Gmail OAuth connects once the backend (Phase 2) is live.")}
            >
              Connect Gmail
            </Button>
          </div>
          <Field label="Sender Name">
            <Input value={settings.senderName} onChange={(e) => updateSettings({ senderName: e.target.value })} className="max-w-sm" />
          </Field>
          <Field label="Default Signature">
            <Textarea value={settings.defaultSignature} onChange={(e) => updateSettings({ defaultSignature: e.target.value })} rows={3} className="max-w-sm" />
          </Field>
          <Field label="Default Templates" hint="Managed on the Email Templates page — one active template per stage.">
            <div className="text-sm text-muted-foreground">Gentle (Stage 1) · Follow-up (Stage 2) · Final (Stage 3)</div>
          </Field>
        </TabsContent>

        <TabsContent value="exclusions" className="flex flex-col gap-6 pt-5">
          <div>
            <h3 className="mb-2 text-sm font-semibold">Disputed Invoices</h3>
            {disputed.length === 0 ? (
              <p className="text-sm text-muted-foreground">No invoices marked disputed.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Voucher</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {disputed.map((v) => (
                    <TableRow key={v.id}>
                      <TableCell>{v.voucherNo}</TableCell>
                      <TableCell className="tabular text-right">{formatINR(v.outstandingAmount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold">On-Hold Invoices</h3>
            {onHold.length === 0 ? (
              <p className="text-sm text-muted-foreground">No invoices on hold.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Voucher</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {onHold.map((v) => (
                    <TableRow key={v.id}>
                      <TableCell>{v.voucherNo}</TableCell>
                      <TableCell className="tabular text-right">{formatINR(v.outstandingAmount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold">Excluded Companies</h3>
            <p className="mb-2 text-sm text-muted-foreground">
              Fully removed from reminders, stage counting and the overdue backlog — independent of payment status.
            </p>
            <div className="flex flex-col divide-y rounded-md border">
              {aggregates.map((a) => (
                <div key={a.company.id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm">{a.company.name}</div>
                    {a.company.excluded && <div className="text-xs text-muted-foreground">{a.company.exclusionReason}</div>}
                  </div>
                  <Switch
                    checked={a.company.excluded}
                    onCheckedChange={(checked) => setCompanyExcluded(a.company.id, checked, checked ? "Manually excluded" : undefined)}
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold">Excluded Email Addresses</h3>
            <div className="flex gap-2">
              <Input
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="name@company.com"
                className="max-w-xs"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newEmail) {
                    updateSettings({ excludedEmails: [...settings.excludedEmails, newEmail] });
                    setNewEmail("");
                  }
                }}
              />
              <Button
                variant="outline"
                size="icon"
                onClick={() => {
                  if (!newEmail) return;
                  updateSettings({ excludedEmails: [...settings.excludedEmails, newEmail] });
                  setNewEmail("");
                }}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {settings.excludedEmails.map((email) => (
                <Badge key={email} variant="secondary" className="gap-1">
                  {email}
                  <button onClick={() => updateSettings({ excludedEmails: settings.excludedEmails.filter((e) => e !== email) })}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="notifications" className="flex flex-col gap-4 pt-5">
          <ToggleRow
            label="Daily Summary"
            hint="Send a daily run report to the Financial Accounting team"
            checked={settings.notifications.dailySummary}
            onCheckedChange={(v) => updateSettings({ notifications: { ...settings.notifications, dailySummary: v } })}
          />
          <ToggleRow
            label="Failed Email Alerts"
            hint="Notify immediately if a reminder fails to send"
            checked={settings.notifications.failedEmailAlerts}
            onCheckedChange={(v) => updateSettings({ notifications: { ...settings.notifications, failedEmailAlerts: v } })}
          />
          <ToggleRow
            label="Escalation Notifications"
            hint="Alert the escalation recipient for Stage 3 and high-value cases"
            checked={settings.notifications.escalationNotifications}
            onCheckedChange={(v) => updateSettings({ notifications: { ...settings.notifications, escalationNotifications: v } })}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 border-b pb-4">
      <Label className="text-sm">{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function NumberInput({ value, onChange, suffix }: { value: number; onChange: (v: number) => void; suffix?: string }) {
  return (
    <div className="flex items-center gap-2">
      <Input
        type="number"
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="max-w-28 tabular"
      />
      {suffix && <span className="text-sm text-muted-foreground">{suffix}</span>}
    </div>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onCheckedChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between border-b pb-4">
      <div>
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-muted-foreground">{hint}</div>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
