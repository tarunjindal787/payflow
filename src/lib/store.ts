"use client";

import { create } from "zustand";
import { bracketFor, stageForOverdueDays } from "./ageing";
import { generateDraftCampaigns } from "./campaigns";
import { buildMockData, DEFAULT_SETTINGS } from "./mock-data";
import type {
  ActivityLogEntry,
  AppSettings,
  Company,
  EmailCampaign,
  EmailTemplate,
  FollowUpLogEntry,
  ImportSummary,
  PaymentStatus,
  Voucher,
} from "./types";

const seed = buildMockData();

interface PayflowState {
  companies: Company[];
  vouchers: Voucher[];
  templates: EmailTemplate[];
  campaigns: EmailCampaign[];
  history: FollowUpLogEntry[];
  activity: ActivityLogEntry[];
  settings: AppSettings;
  lastImport: ImportSummary | null;

  log: (message: string, kind: ActivityLogEntry["kind"]) => void;

  updateCompanyContact: (companyId: string, email: string) => void;
  setCompanyExcluded: (companyId: string, excluded: boolean, reason?: string) => void;

  setVoucherStatus: (voucherId: string, status: PaymentStatus) => void;
  recalculateStages: () => void;

  addTemplate: (t: EmailTemplate) => void;
  updateTemplate: (t: EmailTemplate) => void;
  duplicateTemplate: (id: string) => void;
  deleteTemplate: (id: string) => void;

  updateCampaign: (c: EmailCampaign) => void;
  approveCampaign: (id: string) => void;
  sendCampaign: (id: string) => void;
  sendBulk: (ids: string[]) => void;

  updateSettings: (s: Partial<AppSettings>) => void;

  importData: (
    companies: Company[],
    vouchers: Voucher[],
    summary: ImportSummary
  ) => void;
}

export const usePayflowStore = create<PayflowState>((set, get) => ({
  companies: seed.companies,
  vouchers: seed.vouchers,
  templates: seed.templates,
  campaigns: seed.campaigns,
  history: seed.history,
  activity: seed.activity,
  settings: DEFAULT_SETTINGS,
  lastImport: null,

  log: (message, kind) =>
    set((s) => ({
      activity: [
        { id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, timestamp: s.settings.reportingDate, message, kind },
        ...s.activity,
      ],
    })),

  updateCompanyContact: (companyId, email) =>
    set((s) => ({
      companies: s.companies.map((c) => (c.id === companyId ? { ...c, contact: { ...c.contact, email } } : c)),
    })),

  setCompanyExcluded: (companyId, excluded, reason) =>
    set((s) => ({
      companies: s.companies.map((c) =>
        c.id === companyId ? { ...c, excluded, exclusionReason: excluded ? reason ?? "Manually excluded" : undefined } : c
      ),
    })),

  setVoucherStatus: (voucherId, status) => {
    set((s) => ({
      vouchers: s.vouchers.map((v) =>
        v.id === voucherId
          ? { ...v, paymentStatus: status, reminderStage: status === "outstanding" ? v.reminderStage : "none" }
          : v
      ),
    }));
    const v = get().vouchers.find((x) => x.id === voucherId);
    if (v) get().log(`${v.voucherNo} marked ${status.replace("_", " ")}`, "status_change");
  },

  recalculateStages: () =>
    set((s) => ({
      vouchers: s.vouchers.map((v) => ({
        ...v,
        ageingBracket: bracketFor(Math.max(v.overdueDays, 0), s.settings.ageing),
        reminderStage:
          v.paymentStatus === "outstanding" ? stageForOverdueDays(v.overdueDays, s.settings.reminders) : "none",
      })),
    })),

  addTemplate: (t) => set((s) => ({ templates: [...s.templates, t] })),
  updateTemplate: (t) => set((s) => ({ templates: s.templates.map((x) => (x.id === t.id ? t : x)) })),
  duplicateTemplate: (id) =>
    set((s) => {
      const src = s.templates.find((t) => t.id === id);
      if (!src) return s;
      const copy: EmailTemplate = {
        ...src,
        id: `tpl_${Date.now()}`,
        name: `${src.name} (Copy)`,
        isPreloaded: false,
      };
      return { templates: [...s.templates, copy] };
    }),
  deleteTemplate: (id) => set((s) => ({ templates: s.templates.filter((t) => t.id !== id) })),

  updateCampaign: (c) => set((s) => ({ campaigns: s.campaigns.map((x) => (x.id === c.id ? c : x)) })),

  approveCampaign: (id) => {
    set((s) => ({
      campaigns: s.campaigns.map((c) =>
        c.id === id ? { ...c, status: "approved", approvedAt: s.settings.reportingDate } : c
      ),
    }));
    get().log("Final notice approved for sending", "approval");
  },

  sendCampaign: (id) => {
    const state = get();
    const campaign = state.campaigns.find((c) => c.id === id);
    if (!campaign) return;
    set((s) => ({
      campaigns: s.campaigns.map((c) =>
        c.id === id ? { ...c, status: "sent", sentAt: s.settings.reportingDate } : c
      ),
      history: [
        {
          id: `log_${Date.now()}`,
          companyId: campaign.companyId,
          campaignId: campaign.id,
          recipient: campaign.recipient,
          voucherNos: campaign.voucherIds.map((vid) => s.vouchers.find((v) => v.id === vid)?.voucherNo ?? vid),
          totalOutstanding: campaign.totalOutstanding,
          reminderStage: campaign.reminderStage,
          subject: campaign.subject,
          body: campaign.body,
          dateSent: s.settings.reportingDate,
          status: "sent",
        },
        ...s.history,
      ],
      vouchers: s.vouchers.map((v) =>
        campaign.voucherIds.includes(v.id)
          ? { ...v, lastReminderDate: s.settings.reportingDate, lastReminderStage: campaign.reminderStage }
          : v
      ),
    }));
    get().log(`Demo Sent — reminder to ${campaign.recipient || "(no contact email)"}`, "send");
  },

  sendBulk: (ids) => ids.forEach((id) => get().sendCampaign(id)),

  updateSettings: (patch) => {
    set((s) => ({ settings: { ...s.settings, ...patch } }));
    get().recalculateStages();
  },

  importData: (companies, vouchers, summary) =>
    set((s) => ({
      companies,
      vouchers,
      lastImport: summary,
      // Fresh data means nothing has been sent yet for it — the old seed
      // demo's campaigns/history belong to companies that may no longer
      // exist, so they're replaced rather than left stale and orphaned.
      campaigns: generateDraftCampaigns(companies, vouchers, s.templates, s.settings.reportingDate),
      history: [],
    })),
}));
