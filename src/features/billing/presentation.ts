import { getSiteCopy } from "../../content/site";
import { getUiCopy } from "../../content/ui";
import type { LocaleCode } from "../i18n/types";
import type { PlanId } from "../tools/types";

import { getEntitlementState } from "./entitlements";

export type BillingPlanCard = {
  action: "checkout" | "current" | "portal";
  id: PlanId;
  label: string;
  summary: string;
  features: string[];
  metrics: string[];
  ctaLabel: string;
  isCurrent: boolean;
  isRecommended: boolean;
};

export type BillingPageState = {
  eyebrow: string;
  title: string;
  body: string;
  currentPlanLabel: string;
  currentBadge: string;
  recommendedBadge: string;
  availableNowTitle: string;
  demoTitle: string;
  demoBody: string;
  futureTitle: string;
  futureBody: string;
  plans: BillingPlanCard[];
};

function formatIncluded(included: boolean, includedLabel: string, notIncludedLabel: string) {
  return included ? includedLabel : notIncludedLabel;
}

export function getBillingPageState(
  locale: LocaleCode,
  currentPlan: PlanId
): BillingPageState {
  const site = getSiteCopy(locale);
  const ui = getUiCopy(locale);
  const freeEntitlement = getEntitlementState("free");
  const proEntitlement = getEntitlementState("pro");

  const plans: BillingPlanCard[] = [
    {
      id: "free",
      label: ui.planLabels.free,
      summary: ui.billing.freeSummary,
      features: site.pricing.freeFeatures,
      metrics: [
        `${ui.history.maxFileSize}: ${freeEntitlement.maxFileSizeMb}MB`,
        `${ui.history.historyRetention}: ${freeEntitlement.historyRetentionDays}${ui.billing.daysSuffix}`,
        `${ui.history.ocrEnabled}: ${formatIncluded(
          freeEntitlement.ocrEnabled,
          ui.billing.includedLabel,
          ui.billing.notIncludedLabel
        )}`,
        `${ui.billing.aiCreditsLabel}: ${freeEntitlement.aiCredits}`,
        `${ui.billing.batchLabel}: ${formatIncluded(
          freeEntitlement.batchEnabled,
          ui.billing.includedLabel,
          ui.billing.notIncludedLabel
        )}`
      ],
      ctaLabel:
        currentPlan === "free"
          ? ui.billing.currentPlanCta
          : ui.billing.manageSubscriptionCta,
      action: currentPlan === "free" ? "current" : "portal",
      isCurrent: currentPlan === "free",
      isRecommended: false
    },
    {
      id: "pro",
      label: ui.planLabels.pro,
      summary: ui.billing.proSummary,
      features: site.pricing.proFeatures,
      metrics: [
        `${ui.history.maxFileSize}: ${proEntitlement.maxFileSizeMb}MB`,
        `${ui.history.historyRetention}: ${proEntitlement.historyRetentionDays}${ui.billing.daysSuffix}`,
        `${ui.history.ocrEnabled}: ${formatIncluded(
          proEntitlement.ocrEnabled,
          ui.billing.includedLabel,
          ui.billing.notIncludedLabel
        )}`,
        `${ui.billing.aiCreditsLabel}: ${proEntitlement.aiCredits}`,
        `${ui.billing.batchLabel}: ${formatIncluded(
          proEntitlement.batchEnabled,
          ui.billing.includedLabel,
          ui.billing.notIncludedLabel
        )}`
      ],
      ctaLabel:
        currentPlan === "pro"
          ? ui.billing.manageSubscriptionCta
          : ui.billing.upgradeCta,
      action: currentPlan === "pro" ? "portal" : "checkout",
      isCurrent: currentPlan === "pro",
      isRecommended: true
    }
  ];

  return {
    eyebrow: ui.billing.eyebrow,
    title: ui.billing.title,
    body: ui.billing.body,
    currentPlanLabel: `${ui.history.currentPlan}${ui.billing.valueSeparator}${ui.planLabels[currentPlan]}`,
    currentBadge: ui.billing.currentBadge,
    recommendedBadge: ui.billing.recommendedBadge,
    availableNowTitle: ui.billing.availableNowTitle,
    demoTitle: ui.billing.demoTitle,
    demoBody: ui.billing.demoBody,
    futureTitle: ui.billing.futureTitle,
    futureBody: ui.billing.futureBody,
    plans
  };
}
