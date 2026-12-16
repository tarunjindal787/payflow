import { cn } from "@/lib/utils";
import { STAGE_LABEL } from "@/lib/ageing";
import type { EmailCampaignStatus, PaymentStatus, ReminderStage } from "@/lib/types";

const TONE_CLASS: Record<string, string> = {
  neutral: "bg-muted text-muted-foreground",
  info: "bg-info/15 text-info",
  pending: "bg-pending/15 text-pending-foreground",
  overdue: "bg-overdue/15 text-overdue",
  success: "bg-success/15 text-success",
};

export function StageBadge({ stage }: { stage: ReminderStage }) {
  const tone = stage === "none" ? "neutral" : stage === "stage1" ? "info" : stage === "stage2" ? "pending" : "overdue";
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", TONE_CLASS[tone])}>
      {STAGE_LABEL[stage]}
    </span>
  );
}

const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  outstanding: "Outstanding",
  paid: "Paid",
  disputed: "Disputed",
  on_hold: "On Hold",
};
const PAYMENT_TONE: Record<PaymentStatus, string> = {
  outstanding: "neutral",
  paid: "success",
  disputed: "pending",
  on_hold: "neutral",
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", TONE_CLASS[PAYMENT_TONE[status]])}>
      {PAYMENT_LABEL[status]}
    </span>
  );
}

const CAMPAIGN_LABEL: Record<EmailCampaignStatus, string> = {
  draft: "Draft",
  approved: "Approved",
  queued: "Queued",
  sending: "Sending",
  sent: "Sent",
  failed: "Failed",
};
const CAMPAIGN_TONE: Record<EmailCampaignStatus, string> = {
  draft: "neutral",
  approved: "info",
  queued: "pending",
  sending: "pending",
  sent: "success",
  failed: "overdue",
};

export function CampaignStatusBadge({ status }: { status: EmailCampaignStatus }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", TONE_CLASS[CAMPAIGN_TONE[status]])}>
      {CAMPAIGN_LABEL[status]}
    </span>
  );
}
