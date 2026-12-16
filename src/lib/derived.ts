import { AGEING_BRACKET_LABEL, STAGE_LABEL } from "./ageing";
import type { AgeingBracket, Company, EmailCampaign, ReminderStage, Voucher } from "./types";

export interface CompanyAggregate {
  company: Company;
  vouchers: Voucher[];
  openVouchers: Voucher[];
  totalOutstanding: number;
  voucherCount: number;
  oldestOutstandingDate: string | null;
  maxOverdueDays: number;
  ageingDistribution: Partial<Record<AgeingBracket, number>>;
  nextStage: ReminderStage;
  lastReminderDate: string | null;
}

export function aggregateCompanies(companies: Company[], vouchers: Voucher[]): CompanyAggregate[] {
  return companies.map((company) => {
    const companyVouchers = vouchers.filter((v) => v.companyId === company.id);
    const openVouchers = companyVouchers.filter((v) => v.paymentStatus === "outstanding");
    const totalOutstanding = openVouchers.reduce((sum, v) => sum + v.outstandingAmount, 0);
    const oldest = [...openVouchers].sort((a, b) => a.transactionDate.localeCompare(b.transactionDate))[0];
    const maxOverdueDays = openVouchers.reduce((m, v) => Math.max(m, v.overdueDays), -Infinity);
    const ageingDistribution: Partial<Record<AgeingBracket, number>> = {};
    openVouchers.forEach((v) => {
      ageingDistribution[v.ageingBracket] = (ageingDistribution[v.ageingBracket] ?? 0) + v.outstandingAmount;
    });
    const stageRank: Record<ReminderStage, number> = { none: 0, stage1: 1, stage2: 2, stage3: 3 };
    const nextStage = openVouchers.reduce<ReminderStage>(
      (best, v) => (stageRank[v.reminderStage] > stageRank[best] ? v.reminderStage : best),
      "none"
    );
    const lastReminderDate =
      openVouchers
        .map((v) => v.lastReminderDate)
        .filter((d): d is string => !!d)
        .sort()
        .reverse()[0] ?? null;

    return {
      company,
      vouchers: companyVouchers,
      openVouchers,
      totalOutstanding,
      voucherCount: openVouchers.length,
      oldestOutstandingDate: oldest?.transactionDate ?? null,
      maxOverdueDays: maxOverdueDays === -Infinity ? 0 : maxOverdueDays,
      ageingDistribution,
      nextStage,
      lastReminderDate,
    };
  });
}

export interface DashboardStats {
  totalCompanies: number;
  totalReceivables: number;
  totalOutstanding: number;
  overdueAmount: number;
  overdueCompanies: number;
  pendingApprovals: number;
  emailsSent: number;
  stageBuckets: { stage: ReminderStage; label: string; amount: number; count: number }[];
  ageingBuckets: { bracket: AgeingBracket; label: string; amount: number }[];
}

export function computeDashboardStats(
  companies: Company[],
  vouchers: Voucher[],
  campaigns: EmailCampaign[]
): DashboardStats {
  const activeCompanies = companies.filter((c) => !c.excluded);
  const open = vouchers.filter((v) => v.paymentStatus === "outstanding");
  const openForActive = open.filter((v) => activeCompanies.some((c) => c.id === v.companyId));

  const totalOutstanding = openForActive.reduce((s, v) => s + v.outstandingAmount, 0);
  const overdueVouchers = openForActive.filter((v) => v.overdueDays > 0);
  const overdueAmount = overdueVouchers.reduce((s, v) => s + v.outstandingAmount, 0);
  const overdueCompanies = new Set(overdueVouchers.map((v) => v.companyId)).size;
  const paidVouchers = vouchers.filter((v) => v.paymentStatus === "paid");

  const stages: { stage: ReminderStage; label: string }[] = [
    { stage: "none", label: "Not Due" },
    { stage: "stage1", label: "Stage 1" },
    { stage: "stage2", label: "Stage 2" },
    { stage: "stage3", label: "Stage 3" },
  ];
  const stageBuckets = stages.map(({ stage, label }) => {
    const matching = openForActive.filter((v) => v.reminderStage === stage);
    return { stage, label, amount: matching.reduce((s, v) => s + v.outstandingAmount, 0), count: matching.length };
  });
  // Add a trailing "Paid" bucket representing cleared vouchers this period.
  const paidAmount = paidVouchers.reduce((s, v) => s + v.outstandingAmount, 0);

  const brackets: AgeingBracket[] = ["under30", "d31to45", "d46to90", "d91to360", "above360"];
  const ageingBuckets = brackets.map((bracket) => ({
    bracket,
    label: AGEING_BRACKET_LABEL[bracket],
    amount: overdueVouchers.filter((v) => v.ageingBracket === bracket).reduce((s, v) => s + v.outstandingAmount, 0),
  }));

  return {
    totalCompanies: activeCompanies.length,
    totalReceivables: openForActive.length,
    totalOutstanding,
    overdueAmount,
    overdueCompanies,
    pendingApprovals: campaigns.filter((c) => c.reminderStage === "stage3" && c.status === "draft").length,
    emailsSent: campaigns.filter((c) => c.status === "sent").length,
    stageBuckets: [...stageBuckets, { stage: "none" as ReminderStage, label: "Paid", amount: paidAmount, count: paidVouchers.length }],
    ageingBuckets,
  };
}

export function companyName(companies: Company[], id: string): string {
  return companies.find((c) => c.id === id)?.name ?? id;
}

export { STAGE_LABEL };
