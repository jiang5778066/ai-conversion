import { AI_ACTIONS, type AIActionId } from "../ai/catalog";
import { getToolBySlug } from "../tools/catalog";
import type { PlanId } from "../tools/types";
import type { EntitlementState } from "./types";

const PLAN_CONFIG: Record<PlanId, EntitlementState> = {
  free: {
    plan: "free",
    status: "active",
    maxFileSizeMb: 10,
    aiCredits: 0,
    ocrEnabled: false,
    historyRetentionDays: 1,
    batchEnabled: false
  },
  pro: {
    plan: "pro",
    status: "active",
    maxFileSizeMb: 250,
    aiCredits: 100,
    ocrEnabled: true,
    historyRetentionDays: 90,
    batchEnabled: true
  }
};

export function getEntitlementState(plan: PlanId = "free"): EntitlementState {
  return PLAN_CONFIG[plan];
}

export function canUseTool(state: EntitlementState, toolSlug: string): boolean {
  const tool = getToolBySlug(toolSlug);

  if (tool.id === "ocr-pdf") {
    return state.ocrEnabled;
  }

  return tool.requiresPlan === "free" || state.plan === "pro";
}

export function canUseAiAction(state: EntitlementState, actionId: AIActionId): boolean {
  const action = AI_ACTIONS[actionId];

  if (action.requiredPlan === "free") {
    return true;
  }

  return state.plan === "pro" && state.aiCredits > 0;
}

export function isUpgradeRequired(state: EntitlementState, toolSlug: string): boolean {
  return !canUseTool(state, toolSlug);
}
