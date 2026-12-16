import type { AgeingBracket, AgeingThresholds, ReminderStage, ReminderThresholds } from "./types";

export function bracketFor(overdueDays: number, t: AgeingThresholds): AgeingBracket {
  if (overdueDays <= t.under30) return "under30";
  if (overdueDays <= t.d31to45) return "d31to45";
  if (overdueDays <= t.d46to90) return "d46to90";
  if (overdueDays <= t.d91to360) return "d91to360";
  return "above360";
}

export const AGEING_BRACKET_LABEL: Record<AgeingBracket, string> = {
  under30: "Under 30 Days",
  d31to45: "31–45 Days",
  d46to90: "46–90 Days",
  d91to360: "91–360 Days",
  above360: "Above 360 Days",
};

export function stageForOverdueDays(overdueDays: number, t: ReminderThresholds): ReminderStage {
  if (overdueDays < t.stage1Days) return "none";
  if (overdueDays < t.stage2Days) return "stage1";
  if (overdueDays < t.stage3Days) return "stage2";
  return "stage3";
}

export const STAGE_LABEL: Record<ReminderStage, string> = {
  none: "Not Due",
  stage1: "Stage 1",
  stage2: "Stage 2",
  stage3: "Stage 3",
};

export const STAGE_TONE: Record<ReminderStage, "neutral" | "info" | "pending" | "overdue"> = {
  none: "neutral",
  stage1: "info",
  stage2: "pending",
  stage3: "overdue",
};
