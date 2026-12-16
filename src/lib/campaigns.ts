import type { Company, EmailCampaign, EmailTemplate, ReminderStage, Voucher } from "./types";

function companyOpenEligibleVouchers(companyId: string, vouchers: Voucher[]) {
  return vouchers.filter(
    (v) => v.companyId === companyId && v.paymentStatus === "outstanding" && v.reminderStage !== "none"
  );
}

function fillTemplate(text: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce((out, [key, value]) => out.split(`{{${key}}}`).join(value), text);
}

/**
 * Generates fresh draft campaigns for every currently-eligible, non-excluded
 * company — used right after a real data import, where nothing has been
 * sent yet for this data (unlike the seed demo data, which pre-populates a
 * mix of statuses purely to showcase the UI).
 */
export function generateDraftCampaigns(
  companies: Company[],
  vouchers: Voucher[],
  templates: EmailTemplate[],
  reportingDate: string
): EmailCampaign[] {
  const campaigns: EmailCampaign[] = [];
  let seq = 1;

  for (const company of companies) {
    if (company.excluded) continue;
    const open = companyOpenEligibleVouchers(company.id, vouchers);
    if (open.length === 0) continue;

    const stage: ReminderStage = open.some((v) => v.reminderStage === "stage3")
      ? "stage3"
      : open.some((v) => v.reminderStage === "stage2")
      ? "stage2"
      : "stage1";
    const template = templates.find((t) => t.reminderStage === stage && t.status === "active") ?? templates[0];
    if (!template) continue;

    const total = open.reduce((sum, v) => sum + v.outstandingAmount, 0);
    const voucherLines = open
      .map((v) => `${v.voucherNo} — Due ${v.dueDate} — ₹${v.outstandingAmount.toLocaleString("en-IN")}`)
      .join("\n");
    const maxOverdue = Math.max(...open.map((v) => v.overdueDays));
    const contactName = company.contact.email ? `${company.name.replace(/^\d+\s*/, "")} Accounts Team` : "Accounts Team";
    const vars = {
      company_name: company.name,
      contact_name: contactName,
      voucher_number: voucherLines,
      invoice_number: voucherLines,
      amount: `₹${total.toLocaleString("en-IN")}`,
      total_outstanding: `₹${total.toLocaleString("en-IN")}`,
      days_overdue: String(maxOverdue),
      reminder_stage: stage,
    };

    campaigns.push({
      id: `camp_import_${seq}`,
      companyId: company.id,
      voucherIds: open.map((v) => v.id),
      reminderStage: stage,
      templateId: template.id,
      recipient: company.contact.email ?? "",
      cc: "",
      subject: fillTemplate(template.subject, vars),
      body: fillTemplate(template.body, vars),
      signature: template.signature,
      status: "draft",
      totalOutstanding: total,
      createdAt: reportingDate,
      approvedAt: null,
      sentAt: null,
    });
    seq += 1;
  }

  return campaigns;
}
