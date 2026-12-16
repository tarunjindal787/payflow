import { bracketFor, stageForOverdueDays } from "./ageing";
import type {
  ActivityLogEntry,
  AppSettings,
  Company,
  EmailCampaign,
  EmailTemplate,
  FollowUpLogEntry,
  PaymentStatus,
  Voucher,
} from "./types";

// Deterministic PRNG so server render and client hydration agree, and so the
// "sample data" is reproducible across sessions rather than reshuffling.
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(42);
function pick<T>(arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}
function int(min: number, max: number): number {
  return Math.floor(min + rand() * (max - min + 1));
}
function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export const ANCHOR_DATE = "2026-12-16";

export const DEFAULT_SETTINGS: AppSettings = {
  applicationName: "PAYFLOW",
  currency: "INR",
  dateFormat: "DD-MM-YYYY",
  reportingDate: ANCHOR_DATE,
  ageing: { under30: 30, d31to45: 45, d46to90: 90, d91to360: 360 },
  reminders: {
    stage1Days: 1,
    stage2Days: 4,
    stage3Days: 15,
    repeatIntervalDays: 7,
    highValueThreshold: 200000,
  },
  senderName: "Accounts Receivable, Blendgroup",
  defaultSignature: "Regards,\nFinancial Accounting Team\nBlendgroup",
  gmailConnected: false,
  gmailAccount: null,
  excludedEmails: [],
  notifications: {
    dailySummary: true,
    failedEmailAlerts: true,
    escalationNotifications: true,
  },
};

const COMPANY_SEEDS: { code: number; name: string; email: string | null; unit: string; executive: string }[] = [
  { code: 98, name: "Latro Irrigation Systems", email: "accounts@latroirrigation.in", unit: "North", executive: "R. Mehta" },
  { code: 112, name: "Sunrise Agro Industries", email: "finance@sunriseagro.co.in", unit: "West", executive: "S. Kulkarni" },
  { code: 57, name: "Green Valley Farms Pvt Ltd", email: "payables@greenvalleyfarms.in", unit: "North", executive: "R. Mehta" },
  { code: 203, name: "Prakash Textiles Mills", email: null, unit: "South", executive: "A. Iyer" },
  { code: 145, name: "Komal Electricals & Switchgear", email: "ap@komalelectricals.com", unit: "West", executive: "S. Kulkarni" },
  { code: 76, name: "Vishal Hardware Traders", email: "vishal.traders@gmail.com", unit: "North", executive: "R. Mehta" },
  { code: 189, name: "Nandini Foods & Beverages", email: "finance@nandinifoods.in", unit: "South", executive: "A. Iyer" },
  { code: 34, name: "Om Shanti Chemicals Ltd", email: "accounts@omshantichem.com", unit: "West", executive: "S. Kulkarni" },
  { code: 221, name: "Krishna Pipes & Fittings", email: "krishnapipes@yahoo.in", unit: "North", executive: "R. Mehta" },
  { code: 167, name: "Everest Logistics Pvt Ltd", email: "billing@everestlogistics.in", unit: "South", executive: "A. Iyer" },
  { code: 90, name: "Shree Balaji Steel Corp", email: null, unit: "West", executive: "S. Kulkarni" },
  { code: 12, name: "Anmol Dairy Products", email: "anmol.dairy@outlook.com", unit: "North", executive: "R. Mehta" },
  { code: 134, name: "Rajlaxmi Spinning Mills", email: "accounts@rajlaxmispin.in", unit: "South", executive: "A. Iyer" },
  { code: 201, name: "Deccan Auto Components", email: "payments@deccanauto.co.in", unit: "South", executive: "A. Iyer" },
  { code: 65, name: "Himgiri Cold Storage", email: "finance@himgiricold.in", unit: "North", executive: "R. Mehta" },
  { code: 178, name: "Suryoday Plastics Industries", email: "ap@suryodayplastics.com", unit: "West", executive: "S. Kulkarni" },
  { code: 209, name: "Meenakshi Pharma Distributors", email: "accounts@meenakshipharma.in", unit: "South", executive: "A. Iyer" },
  { code: 41, name: "Garuda Packaging Solutions", email: "garuda.packaging@gmail.com", unit: "West", executive: "S. Kulkarni" },
  { code: 156, name: "Vasant Rice & Grain Mills", email: null, unit: "North", executive: "R. Mehta" },
  { code: 83, name: "Shivalik Tools & Forgings", email: "finance@shivaliktools.in", unit: "North", executive: "R. Mehta" },
  { code: 230, name: "Coastal Marine Exports", email: "exports@coastalmarine.in", unit: "South", executive: "A. Iyer" },
  { code: 19, name: "Parth Cables & Conductors", email: "accounts@parthcables.com", unit: "West", executive: "S. Kulkarni" },
];

function buildCompanies(): Company[] {
  return COMPANY_SEEDS.map((c, i) => {
    const excluded = i === 20; // Coastal Marine Exports — under legal review, excluded
    return {
      id: `co_${c.code}`,
      name: `${c.code} ${c.name}`,
      contact: { email: c.email },
      excluded,
      exclusionReason: excluded ? "Under legal review" : undefined,
    };
  });
}

function buildVouchers(companies: Company[], settings: AppSettings): Voucher[] {
  const vouchers: Voucher[] = [];
  let vno = 10234;
  // Scripted overdue-day distribution so every state (not due, stage1-3,
  // every ageing bracket, paid, disputed, on_hold) is represented at least
  // once, with the rest filled in pseudo-randomly.
  const scriptedOverdue = [-12, 2, 3, 8, 12, 20, 35, 60, 120, 400, 0, 5];
  let scriptIdx = 0;

  companies.forEach((company, ci) => {
    const voucherCount = int(1, 4);
    for (let v = 0; v < voucherCount; v++) {
      const overdueDays =
        scriptIdx < scriptedOverdue.length && ci < scriptedOverdue.length
          ? scriptedOverdue[scriptIdx++]
          : int(-20, 420);
      const dueDate = addDays(settings.reportingDate, -overdueDays);
      const creditPeriod = pick([15, 30, 45, 60]);
      const transactionDate = addDays(dueDate, -creditPeriod);
      const dueDays = creditPeriod;
      const age = Math.max(overdueDays, 0) + int(0, 3);
      const outstandingAmount = int(8000, 650000);

      let paymentStatus: PaymentStatus = "outstanding";
      if (ci === 3) paymentStatus = "disputed"; // Prakash Textiles
      else if (ci === 10) paymentStatus = "on_hold"; // Shree Balaji Steel
      else if (ci === 5 && v === 0) paymentStatus = "paid"; // Vishal Hardware, one settled voucher
      else if (ci === 16 && v === 0) paymentStatus = "paid"; // Meenakshi Pharma

      const bracket = bracketFor(Math.max(overdueDays, 0), settings.ageing);
      const stage =
        paymentStatus === "outstanding"
          ? stageForOverdueDays(overdueDays, settings.reminders)
          : "none";

      vouchers.push({
        id: `v_${vno}`,
        voucherNo: `V${vno}`,
        companyId: company.id,
        transactionDate,
        dueDate,
        age,
        dueDays,
        creditPeriod,
        overdueDays,
        outstandingAmount,
        debitAmount: outstandingAmount,
        ageAmount: outstandingAmount,
        ledgerBalance: outstandingAmount,
        executive: COMPANY_SEEDS[ci].executive,
        unit: COMPANY_SEEDS[ci].unit,
        ageingBracket: bracket,
        reminderStage: stage,
        paymentStatus,
        lastReminderDate:
          stage === "stage2" || stage === "stage3" ? addDays(settings.reportingDate, -int(4, 10)) : null,
        lastReminderStage: stage === "stage3" ? "stage2" : stage === "stage2" ? "stage1" : "none",
      });
      vno += 1;
    }
  });
  return vouchers;
}

export const DEFAULT_TEMPLATES: EmailTemplate[] = [
  {
    id: "tpl_gentle",
    name: "Gentle Payment Reminder",
    subject: "Friendly reminder: Invoice(s) pending for {{company_name}}",
    body:
      "Dear {{contact_name}},\n\n" +
      "This is a gentle reminder that the following invoice(s) from {{company_name}} are now due:\n\n" +
      "{{voucher_number}} — Due {{due_date}} — {{amount}}\n\n" +
      "Total outstanding: {{total_outstanding}}\n\n" +
      "If payment has already been made, please disregard this message. Otherwise, we would appreciate it if the outstanding amount could be settled at your earliest convenience.\n\n" +
      "Thank you for your continued business.",
    signature: "Regards,\nFinancial Accounting Team\nBlendgroup",
    reminderStage: "stage1",
    status: "active",
    isPreloaded: true,
  },
  {
    id: "tpl_followup",
    name: "Follow-up Payment Reminder",
    subject: "Follow-up: Overdue payment for {{company_name}} — {{days_overdue}} days",
    body:
      "Dear {{contact_name}},\n\n" +
      "We previously reached out regarding the outstanding invoice(s) below, which remain unpaid as of today ({{days_overdue}} days overdue):\n\n" +
      "{{invoice_number}} — {{amount}}\n\n" +
      "Total outstanding across all open invoices: {{total_outstanding}}\n\n" +
      "Could you please confirm the expected payment date, or let us know if there is any issue we can help resolve?\n\n" +
      "We look forward to your prompt response.",
    signature: "Regards,\nFinancial Accounting Team\nBlendgroup",
    reminderStage: "stage2",
    status: "active",
    isPreloaded: true,
  },
  {
    id: "tpl_final",
    name: "Final Payment Reminder",
    subject: "Final notice: Immediate action required — {{company_name}}",
    body:
      "Dear {{contact_name}},\n\n" +
      "Despite previous reminders, the following invoice(s) remain significantly overdue ({{days_overdue}} days):\n\n" +
      "{{invoice_number}} — {{amount}}\n\n" +
      "Total outstanding: {{total_outstanding}}\n\n" +
      "This is a final notice. Please arrange payment within 7 days to avoid further escalation. If this has already been settled, kindly share the payment confirmation.\n\n" +
      "We value our business relationship and hope to resolve this promptly.",
    signature: "Regards,\nFinancial Accounting Team\nBlendgroup",
    reminderStage: "stage3",
    status: "active",
    isPreloaded: true,
  },
];

function companyOpenVouchers(companyId: string, vouchers: Voucher[]) {
  return vouchers.filter((v) => v.companyId === companyId && v.paymentStatus === "outstanding");
}

function buildCampaigns(companies: Company[], vouchers: Voucher[], settings: AppSettings): EmailCampaign[] {
  const campaigns: EmailCampaign[] = [];
  let seq = 1;
  companies.forEach((company) => {
    if (company.excluded) return;
    const open = companyOpenVouchers(company.id, vouchers).filter((v) => v.reminderStage !== "none");
    if (open.length === 0) return;
    const stage = open.some((v) => v.reminderStage === "stage3")
      ? "stage3"
      : open.some((v) => v.reminderStage === "stage2")
      ? "stage2"
      : "stage1";
    const template = DEFAULT_TEMPLATES.find((t) => t.reminderStage === stage)!;
    const total = open.reduce((sum, v) => sum + v.outstandingAmount, 0);
    const voucherLines = open
      .map((v) => `${v.voucherNo} — Due ${v.dueDate} — ₹${v.outstandingAmount.toLocaleString("en-IN")}`)
      .join("\n");
    const contactName = company.contact.email ? company.name.replace(/^\d+\s*/, "") + " Accounts Team" : "Accounts Team";

    let status: EmailCampaign["status"] = "draft";
    if (seq % 5 === 0) status = "sent";
    else if (seq % 4 === 0) status = "approved";
    if (stage === "stage3") status = seq % 2 === 0 ? "sent" : "draft"; // stage3 always needs manual approval first

    campaigns.push({
      id: `camp_${seq}`,
      companyId: company.id,
      voucherIds: open.map((v) => v.id),
      reminderStage: stage,
      templateId: template.id,
      recipient: company.contact.email ?? "",
      cc: "",
      subject: template.subject
        .replace("{{company_name}}", company.name)
        .replace("{{days_overdue}}", String(Math.max(...open.map((v) => v.overdueDays)))),
      body: template.body
        .replace("{{contact_name}}", contactName)
        .replace("{{company_name}}", company.name)
        .replace("{{voucher_number}}", voucherLines)
        .replace("{{invoice_number}}", voucherLines)
        .replace("{{amount}}", `₹${total.toLocaleString("en-IN")}`)
        .replace("{{total_outstanding}}", `₹${total.toLocaleString("en-IN")}`)
        .replace("{{days_overdue}}", String(Math.max(...open.map((v) => v.overdueDays)))),
      signature: template.signature,
      status,
      totalOutstanding: total,
      createdAt: addDays(settings.reportingDate, -int(0, 3)),
      approvedAt: status === "approved" || status === "sent" ? addDays(settings.reportingDate, -int(0, 2)) : null,
      sentAt: status === "sent" ? addDays(settings.reportingDate, -int(0, 2)) : null,
    });
    seq += 1;
  });
  return campaigns;
}

function buildHistory(campaigns: EmailCampaign[], companies: Company[]): FollowUpLogEntry[] {
  const byId = new Map(companies.map((c) => [c.id, c]));
  return campaigns
    .filter((c) => c.status === "sent")
    .map((c, i) => ({
      id: `log_${i + 1}`,
      companyId: c.companyId,
      campaignId: c.id,
      recipient: c.recipient,
      voucherNos: c.voucherIds,
      totalOutstanding: c.totalOutstanding,
      reminderStage: c.reminderStage,
      subject: c.subject,
      body: c.body,
      dateSent: c.sentAt!,
      status: "sent" as const,
    }))
    .concat(
      // A few older historical entries so the page doesn't look brand new.
      [0, 1, 2, 3].map((i) => {
        const company = companies[i + 4];
        return {
          id: `log_hist_${i}`,
          companyId: company.id,
          campaignId: `camp_hist_${i}`,
          recipient: company.contact.email ?? "",
          voucherNos: [`V1020${i}`],
          totalOutstanding: int(20000, 150000),
          reminderStage: "stage1" as const,
          subject: `Friendly reminder: Invoice(s) pending for ${company.name}`,
          body: "Historical reminder sent prior to this reporting period.",
          dateSent: addDays(ANCHOR_DATE, -int(10, 30)),
          status: "sent" as const,
        };
      })
    )
    .filter((e) => byId.has(e.companyId));
}

function buildActivity(campaigns: EmailCampaign[]): ActivityLogEntry[] {
  const entries: ActivityLogEntry[] = [
    {
      id: "act_1",
      timestamp: ANCHOR_DATE,
      message: "Streamline export imported — 48 records, 22 companies",
      kind: "upload",
    },
  ];
  campaigns
    .filter((c) => c.status === "sent")
    .slice(0, 6)
    .forEach((c, i) => {
      entries.push({
        id: `act_sent_${i}`,
        timestamp: c.sentAt ?? ANCHOR_DATE,
        message: `Reminder sent to ${c.recipient || "(no contact email)"}`,
        kind: "send",
      });
    });
  campaigns
    .filter((c) => c.reminderStage === "stage3" && c.status !== "sent")
    .forEach((c, i) => {
      entries.push({
        id: `act_pending_${i}`,
        timestamp: ANCHOR_DATE,
        message: `Final notice queued for approval — ${c.totalOutstanding.toLocaleString("en-IN")}`,
        kind: "approval",
      });
    });
  return entries;
}

export function buildMockData() {
  const companies = buildCompanies();
  const vouchers = buildVouchers(companies, DEFAULT_SETTINGS);
  const campaigns = buildCampaigns(companies, vouchers, DEFAULT_SETTINGS);
  const history = buildHistory(campaigns, companies);
  const activity = buildActivity(campaigns);
  return { companies, vouchers, templates: DEFAULT_TEMPLATES, campaigns, history, activity };
}
