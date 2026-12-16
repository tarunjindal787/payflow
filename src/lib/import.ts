import Papa from "papaparse";
import * as XLSX from "xlsx";
import { bracketFor, stageForOverdueDays } from "./ageing";
import type { AppSettings, Company, ImportSummary, Voucher } from "./types";

export interface RawRow {
  [key: string]: string | number | undefined;
}

export interface ParsedFile {
  fileName: string;
  fileType: "csv" | "xlsx";
  headers: string[];
  rows: RawRow[];
}

export function parseCSVFile(file: File): Promise<ParsedFile> {
  return new Promise((resolve, reject) => {
    Papa.parse<RawRow>(file, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false,
      complete: (results) => {
        resolve({
          fileName: file.name,
          fileType: "csv",
          headers: results.meta.fields ?? [],
          rows: results.data,
        });
      },
      error: (err) => reject(err),
    });
  });
}

export function parseXLSXFile(file: File): Promise<ParsedFile> {
  return file.arrayBuffer().then((buf) => {
    const wb = XLSX.read(buf, { type: "array" });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<RawRow>(sheet, { defval: "" });
    const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
    return { fileName: file.name, fileType: "xlsx" as const, headers, rows };
  });
}

export async function parseUploadedFile(file: File): Promise<ParsedFile> {
  const isCsv = file.name.toLowerCase().endsWith(".csv");
  return isCsv ? parseCSVFile(file) : parseXLSXFile(file);
}

// Streamline CRM's "On Account Receivables Detailed with Ageing" columns.
export const TARGET_FIELDS = [
  { key: "vno", label: "Voucher Number", required: true },
  { key: "date", label: "Transaction Date", required: true },
  { key: "account", label: "Company Name", required: true },
  { key: "age", label: "Age", required: false },
  { key: "debit", label: "Debit Amount", required: false },
  { key: "ageAmount", label: "Ageing Amount", required: false },
  { key: "dueDays", label: "Due Days", required: false },
  { key: "creditPeriod", label: "Credit Period", required: false },
  { key: "dueDate", label: "Due Date", required: true },
  { key: "overDueDays", label: "Overdue Days", required: false },
  { key: "overDueAmt", label: "Overdue Amount", required: false },
  { key: "executive", label: "Executive", required: false },
  { key: "unit", label: "Unit", required: false },
] as const;

export type TargetFieldKey = (typeof TARGET_FIELDS)[number]["key"];

const HEADER_ALIASES: Record<TargetFieldKey, string[]> = {
  vno: ["vno", "voucher no", "voucher number"],
  date: ["date", "transaction date", "txn date"],
  account: ["account", "company", "company name", "customer"],
  age: ["age"],
  debit: ["debit", "debit amount"],
  ageAmount: ["ageamount", "age amount", "ageing amount"],
  dueDays: ["duedays", "due days"],
  creditPeriod: ["creditperiod", "credit period"],
  dueDate: ["duedate", "due date"],
  overDueDays: ["overduedays", "over due days", "overdue days"],
  overDueAmt: ["overdueamt", "over due amt", "overdue amount", "overdueamount"],
  executive: ["executive"],
  unit: ["unit"],
};

export function suggestColumnMapping(headers: string[]): Partial<Record<TargetFieldKey, string>> {
  const mapping: Partial<Record<TargetFieldKey, string>> = {};
  const normalized = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const field of TARGET_FIELDS) {
    const aliases = HEADER_ALIASES[field.key].map(normalized);
    const match = headers.find((h) => aliases.includes(normalized(h)));
    if (match) mapping[field.key] = match;
  }
  return mapping;
}

// The outstanding-amount field is deliberately NOT auto-picked — the user
// must confirm whether Debit, AgeAmount, or OverDueAmt is authoritative.
export type OutstandingSource = "debit" | "ageAmount" | "overDueAmt";

export function parseAmount(raw: string | number | undefined): number {
  if (raw === undefined || raw === null || raw === "") return 0;
  if (typeof raw === "number") return raw;
  const cleaned = raw.toString().replace(/[₹,\s]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

export function parseDDMMYYYY(raw: string | number | undefined): string | null {
  if (!raw) return null;
  if (typeof raw === "number") {
    // Excel serial date
    const d = XLSX.SSF.parse_date_code(raw);
    if (!d) return null;
    return `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`;
  }
  const s = raw.toString().trim();
  const m = s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/) ?? s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    const [, dd, mm, yyyy] = m;
    return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  }
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return null;
}

export interface ImportResult {
  companies: Company[];
  vouchers: Voucher[];
  summary: ImportSummary;
}

export function buildImportedEntities(
  parsed: ParsedFile,
  mapping: Partial<Record<TargetFieldKey, string>>,
  outstandingSource: OutstandingSource,
  existingCompanies: Company[],
  settings: AppSettings
): ImportResult {
  const existingByName = new Map(existingCompanies.map((c) => [c.name, c]));
  const companiesByName = new Map<string, Company>();
  const vouchers: Voucher[] = [];
  const seenVoucherNos = new Set<string>();
  let missingValues = 0;
  let duplicateVouchers = 0;
  let invalidRecords = 0;
  let vidSeq = 1;

  for (const row of parsed.rows) {
    const vno = mapping.vno ? String(row[mapping.vno] ?? "").trim() : "";
    const account = mapping.account ? String(row[mapping.account] ?? "").trim() : "";
    const dueDateRaw = mapping.dueDate ? row[mapping.dueDate] : undefined;
    const dueDate = parseDDMMYYYY(dueDateRaw);
    const dateRaw = mapping.date ? row[mapping.date] : undefined;
    const transactionDate = parseDDMMYYYY(dateRaw) ?? dueDate;

    if (!vno || !account || !dueDate) {
      invalidRecords += 1;
      continue;
    }
    if (seenVoucherNos.has(vno)) duplicateVouchers += 1;
    seenVoucherNos.add(vno);

    const debit = parseAmount(mapping.debit ? row[mapping.debit] : undefined);
    const ageAmount = parseAmount(mapping.ageAmount ? row[mapping.ageAmount] : undefined);
    const overDueAmt = parseAmount(mapping.overDueAmt ? row[mapping.overDueAmt] : undefined);
    const outstandingAmount = { debit, ageAmount, overDueAmt }[outstandingSource];

    const age = Number(mapping.age ? row[mapping.age] : 0) || 0;
    const dueDays = Number(mapping.dueDays ? row[mapping.dueDays] : 0) || 0;
    const creditPeriod = Number(mapping.creditPeriod ? row[mapping.creditPeriod] : 0) || 0;
    const overDueDaysRaw = mapping.overDueDays ? row[mapping.overDueDays] : undefined;
    const overdueDays =
      overDueDaysRaw !== undefined && overDueDaysRaw !== ""
        ? Number(overDueDaysRaw) || 0
        : Math.round((new Date(settings.reportingDate).getTime() - new Date(dueDate).getTime()) / 86400000);

    if (!mapping.debit && !mapping.ageAmount && !mapping.overDueAmt) missingValues += 1;

    if (!companiesByName.has(account)) {
      const existing = existingByName.get(account);
      companiesByName.set(
        account,
        existing ?? { id: `co_${account.replace(/\W+/g, "_").toLowerCase()}`, name: account, contact: { email: null }, excluded: false }
      );
    }
    const company = companiesByName.get(account)!;

    const bracket = bracketFor(Math.max(overdueDays, 0), settings.ageing);
    const stage = stageForOverdueDays(overdueDays, settings.reminders);

    vouchers.push({
      id: `v_import_${vidSeq++}`,
      voucherNo: vno,
      companyId: company.id,
      transactionDate: transactionDate ?? dueDate,
      dueDate,
      age,
      dueDays,
      creditPeriod,
      overdueDays,
      outstandingAmount,
      debitAmount: debit,
      ageAmount,
      ledgerBalance: outstandingAmount,
      executive: mapping.executive ? String(row[mapping.executive] ?? "") : "",
      unit: mapping.unit ? String(row[mapping.unit] ?? "") : "",
      ageingBracket: bracket,
      reminderStage: stage,
      paymentStatus: "outstanding",
      lastReminderDate: null,
      lastReminderStage: "none",
    });
  }

  const companies = Array.from(companiesByName.values());
  const summary: ImportSummary = {
    fileName: parsed.fileName,
    fileType: parsed.fileType,
    totalRecords: parsed.rows.length,
    uniqueCompanies: companies.length,
    totalOutstanding: vouchers.reduce((s, v) => s + v.outstandingAmount, 0),
    missingValues,
    duplicateVouchers,
    invalidRecords,
    importedAt: settings.reportingDate,
  };

  return { companies, vouchers, summary };
}
