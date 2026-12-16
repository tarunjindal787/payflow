// Core domain types for PAYFLOW. Phase 1 is frontend-only: these shapes are
// deliberately close to what a FastAPI/Postgres backend would serialize, so
// wiring a real API in later phases is a swap, not a rewrite.

export type ReminderStage = "none" | "stage1" | "stage2" | "stage3";

export type AgeingBracket = "under30" | "d31to45" | "d46to90" | "d91to360" | "above360";

export type PaymentStatus = "outstanding" | "paid" | "disputed" | "on_hold";

export type EmailCampaignStatus =
  | "draft"
  | "approved"
  | "queued"
  | "sending"
  | "sent"
  | "failed";

export interface Voucher {
  id: string;
  voucherNo: string;
  companyId: string;
  transactionDate: string; // ISO date
  dueDate: string; // ISO date
  age: number; // Streamline "Age" — original age at export time, preserved
  dueDays: number; // Streamline "DueDays"
  creditPeriod: number;
  overdueDays: number; // Streamline "OverDueDays" — negative = not yet due
  outstandingAmount: number; // confirmed authoritative amount (from mapped column)
  debitAmount: number;
  ageAmount: number;
  ledgerBalance: number;
  executive: string;
  unit: string;
  ageingBracket: AgeingBracket;
  reminderStage: ReminderStage;
  paymentStatus: PaymentStatus;
  lastReminderDate: string | null;
  lastReminderStage: ReminderStage | "none";
}

export interface CompanyContact {
  email: string | null;
  phone?: string;
  contactName?: string;
}

export interface Company {
  id: string;
  name: string; // Streamline "Account" text, e.g. "98 Latro Irrigation Systems"
  contact: CompanyContact;
  excluded: boolean;
  exclusionReason?: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  signature: string;
  reminderStage: ReminderStage;
  status: "active" | "inactive";
  isPreloaded: boolean;
}

export interface EmailCampaign {
  id: string;
  companyId: string;
  voucherIds: string[];
  reminderStage: ReminderStage;
  templateId: string;
  recipient: string;
  cc: string;
  subject: string;
  body: string;
  signature: string;
  status: EmailCampaignStatus;
  totalOutstanding: number;
  createdAt: string;
  approvedAt: string | null;
  sentAt: string | null;
}

export interface FollowUpLogEntry {
  id: string;
  companyId: string;
  campaignId: string;
  recipient: string;
  voucherNos: string[];
  totalOutstanding: number;
  reminderStage: ReminderStage;
  subject: string;
  body: string;
  dateSent: string;
  status: EmailCampaignStatus;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  message: string;
  kind: "upload" | "campaign" | "approval" | "send" | "status_change" | "settings";
}

export interface AgeingThresholds {
  under30: number;
  d31to45: number;
  d46to90: number;
  d91to360: number;
}

export interface ReminderThresholds {
  stage1Days: number;
  stage2Days: number;
  stage3Days: number;
  repeatIntervalDays: number;
  highValueThreshold: number;
}

export interface AppSettings {
  applicationName: string;
  currency: "INR";
  dateFormat: "DD-MM-YYYY";
  reportingDate: string; // ISO date, defaults to "today" for ageing calc
  ageing: AgeingThresholds;
  reminders: ReminderThresholds;
  senderName: string;
  defaultSignature: string;
  gmailConnected: boolean;
  gmailAccount: string | null;
  excludedEmails: string[];
  notifications: {
    dailySummary: boolean;
    failedEmailAlerts: boolean;
    escalationNotifications: boolean;
  };
}

export interface ImportSummary {
  fileName: string;
  fileType: "csv" | "xlsx";
  totalRecords: number;
  uniqueCompanies: number;
  totalOutstanding: number;
  missingValues: number;
  duplicateVouchers: number;
  invalidRecords: number;
  importedAt: string;
}
