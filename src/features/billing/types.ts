import type { PlanId } from "../tools/types";

export type SubscriptionStatus =
  | "inactive"
  | "active"
  | "trialing"
  | "past_due"
  | "canceled";

export type EntitlementState = {
  plan: PlanId;
  status: SubscriptionStatus;
  maxFileSizeMb: number;
  aiCredits: number;
  ocrEnabled: boolean;
  historyRetentionDays: number;
  batchEnabled: boolean;
};

export type SubscriptionState = {
  customerId: string;
  plan: PlanId;
  status: SubscriptionStatus;
  processedEventIds: string[];
};
