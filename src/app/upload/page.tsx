"use client";

import { useCallback, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import Link from "next/link";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, FileSpreadsheet, UploadCloud } from "lucide-react";
import {
  buildImportedEntities,
  parseUploadedFile,
  suggestColumnMapping,
  TARGET_FIELDS,
  type ImportResult,
  type OutstandingSource,
  type ParsedFile,
  type TargetFieldKey,
} from "@/lib/import";
import { usePayflowStore } from "@/lib/store";
import { formatINR } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

type Stage = "idle" | "mapping" | "review" | "done";

const SOURCE_OPTIONS: { key: OutstandingSource; label: string; field: TargetFieldKey }[] = [
  { key: "overDueAmt", label: "Overdue Amount (OverDueAmt)", field: "overDueAmt" },
  { key: "ageAmount", label: "Ageing Amount (AgeAmount)", field: "ageAmount" },
  { key: "debit", label: "Debit Amount (Debit)", field: "debit" },
];

export default function UploadPage() {
  const companies = usePayflowStore((s) => s.companies);
  const settings = usePayflowStore((s) => s.settings);
  const importData = usePayflowStore((s) => s.importData);
  const log = usePayflowStore((s) => s.log);

  const [stage, setStage] = useState<Stage>("idle");
  const [parsed, setParsed] = useState<ParsedFile | null>(null);
  const [mapping, setMapping] = useState<Partial<Record<TargetFieldKey, string>>>({});
  const [outstandingSource, setOutstandingSource] = useState<OutstandingSource>("overDueAmt");
  const [result, setResult] = useState<ImportResult | null>(null);
  const [parsing, setParsing] = useState(false);

  const onDrop = useCallback(async (accepted: File[]) => {
    const file = accepted[0];
    if (!file) return;
    setParsing(true);
    try {
      const p = await parseUploadedFile(file);
      if (p.rows.length === 0) {
        toast.error("No rows found in that file.");
        return;
      }
      setParsed(p);
      setMapping(suggestColumnMapping(p.headers));
      setStage("mapping");
    } catch {
      toast.error("Could not read that file — is it a valid CSV or Excel export?");
    } finally {
      setParsing(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      "text/csv": [".csv"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
      "application/vnd.ms-excel": [".xls"],
    },
  });

  const requiredMissing = useMemo(
    () => TARGET_FIELDS.filter((f) => f.required && !mapping[f.key]).map((f) => f.label),
    [mapping]
  );
  const amountMissing = !mapping[outstandingSource];

  function handleContinue() {
    if (!parsed) return;
    const r = buildImportedEntities(parsed, mapping, outstandingSource, companies, settings);
    setResult(r);
    setStage("review");
  }

  function handleConfirm() {
    if (!result) return;
    importData(result.companies, result.vouchers, result.summary);
    log(`Streamline export imported — ${result.summary.totalRecords} records, ${result.summary.uniqueCompanies} companies`, "upload");
    toast.success("Import complete — receivables updated.");
    setStage("done");
  }

  function reset() {
    setParsed(null);
    setMapping({});
    setResult(null);
    setStage("idle");
  }

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <h1 className="text-xl font-semibold tracking-tight">Upload Data</h1>

      {stage === "idle" && (
        <div
          {...getRootProps()}
          className={cn(
            "flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed px-6 py-16 text-center transition-colors",
            isDragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/40"
          )}
        >
          <input {...getInputProps()} />
          <UploadCloud className="h-9 w-9 text-muted-foreground" />
          <div className="text-sm font-medium">
            {parsing ? "Reading file…" : "Drag and drop your Streamline export here, or click to browse"}
          </div>
          <div className="text-xs text-muted-foreground">
            Supports CSV, XLSX and XLS — the &ldquo;On Account Receivables Detailed with Ageing&rdquo; report
          </div>
        </div>
      )}

      {stage === "mapping" && parsed && (
        <Card>
          <CardHeader>
            <CardTitle>Confirm column mapping</CardTitle>
            <p className="text-sm text-muted-foreground">
              {parsed.fileName} — {parsed.rows.length} rows detected. We&apos;ve suggested a mapping; please confirm
              before importing.
            </p>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {TARGET_FIELDS.map((field) => (
                <div key={field.key} className="flex flex-col gap-1.5">
                  <Label className="text-xs text-muted-foreground">
                    {field.label}
                    {field.required && <span className="text-overdue"> *</span>}
                  </Label>
                  <Select
                    value={mapping[field.key] ?? "__none"}
                    onValueChange={(v) => setMapping((m) => ({ ...m, [field.key]: v === "__none" ? undefined : v }))}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Not mapped" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none">Not mapped</SelectItem>
                      {parsed.headers.map((h) => (
                        <SelectItem key={h} value={h}>
                          {h}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>

            <div className="rounded-md border bg-muted/30 p-4">
              <div className="mb-2 text-sm font-medium">Which column is the authoritative outstanding amount?</div>
              <p className="mb-3 text-xs text-muted-foreground">
                Debit, AgeAmount and OverDueAmt are not interchangeable — please confirm which one PAYFLOW should
                treat as the real outstanding balance for every voucher.
              </p>
              <div className="flex flex-col gap-2">
                {SOURCE_OPTIONS.map((opt) => (
                  <label key={opt.key} className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="outstanding-source"
                      checked={outstandingSource === opt.key}
                      onChange={() => setOutstandingSource(opt.key)}
                      className="h-4 w-4 accent-primary"
                    />
                    {opt.label}
                    {!mapping[opt.field] && <span className="text-xs text-overdue">(column not mapped)</span>}
                  </label>
                ))}
              </div>
            </div>

            {(requiredMissing.length > 0 || amountMissing) && (
              <div className="flex items-start gap-2 rounded-md border border-overdue/30 bg-overdue/5 p-3 text-sm text-overdue">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {requiredMissing.length > 0 && <>Missing required columns: {requiredMissing.join(", ")}. </>}
                  {amountMissing && <>The selected outstanding-amount source isn&apos;t mapped to a column.</>}
                </span>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={reset}>
                Cancel
              </Button>
              <Button onClick={handleContinue} disabled={requiredMissing.length > 0 || amountMissing}>
                Continue
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {stage === "review" && result && (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Import summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
                <SummaryStat label="Total Records" value={String(result.summary.totalRecords)} />
                <SummaryStat label="Unique Companies" value={String(result.summary.uniqueCompanies)} />
                <SummaryStat label="Total Outstanding" value={formatINR(result.summary.totalOutstanding)} />
                <SummaryStat label="Missing Values" value={String(result.summary.missingValues)} warn={result.summary.missingValues > 0} />
                <SummaryStat
                  label="Duplicate Vouchers"
                  value={String(result.summary.duplicateVouchers)}
                  warn={result.summary.duplicateVouchers > 0}
                />
                <SummaryStat
                  label="Invalid Records"
                  value={String(result.summary.invalidRecords)}
                  warn={result.summary.invalidRecords > 0}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Data preview</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Voucher</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead className="text-right">Overdue Days</TableHead>
                    <TableHead className="text-right">Outstanding</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.vouchers.slice(0, 10).map((v) => (
                    <TableRow key={v.id}>
                      <TableCell className="tabular">{v.voucherNo}</TableCell>
                      <TableCell className="max-w-56 truncate">
                        {result.companies.find((c) => c.id === v.companyId)?.name}
                      </TableCell>
                      <TableCell className="tabular">{v.dueDate}</TableCell>
                      <TableCell className="tabular text-right">{v.overdueDays}</TableCell>
                      <TableCell className="tabular text-right">{formatINR(v.outstandingAmount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setStage("mapping")}>
              Back
            </Button>
            <Button onClick={handleConfirm}>Confirm Import</Button>
          </div>
        </div>
      )}

      {stage === "done" && result && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <CheckCircle2 className="h-10 w-10 text-success" />
            <div className="text-lg font-medium">Import complete</div>
            <p className="max-w-md text-sm text-muted-foreground">
              {result.summary.totalRecords} records across {result.summary.uniqueCompanies} companies are now live
              across Companies, Receivables and Email Campaigns.
            </p>
            <div className="mt-2 flex gap-2">
              <Button variant="outline" onClick={reset}>
                <FileSpreadsheet className="h-4 w-4" />
                Upload Another File
              </Button>
              <Button asChild>
                <Link href="/">View Dashboard</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function SummaryStat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="flex flex-col">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={cn("tabular text-xl font-semibold", warn && "text-pending-foreground")}>{value}</span>
    </div>
  );
}
