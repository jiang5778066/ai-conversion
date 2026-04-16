import { describe, expect, it } from "vitest";

import { getBillingPageState } from "../src/features/billing/presentation";

describe("billing page presentation", () => {
  it("marks the current plan and opens Paddle checkout for the upgrade path", () => {
    const state = getBillingPageState("zh", "free");

    expect(state.currentPlanLabel).toBe("当前计划：免费版");
    expect(state.plans).toHaveLength(2);
    expect(state.plans[0]).toMatchObject({
      id: "free",
      action: "current",
      isCurrent: true,
      isRecommended: false,
      ctaLabel: "当前方案"
    });
    expect(state.plans[1]).toMatchObject({
      id: "pro",
      action: "checkout",
      isCurrent: false,
      isRecommended: true,
      ctaLabel: "升级到专业版"
    });
  });

  it("shows customer portal actions for the active Pro plan", () => {
    const state = getBillingPageState("en", "pro");

    expect(state.currentPlanLabel).toBe("Current plan: Pro");
    expect(state.plans[1]).toMatchObject({
      id: "pro",
      action: "portal",
      isCurrent: true,
      ctaLabel: "Manage subscription"
    });
    expect(state.plans[0]).toMatchObject({
      id: "free",
      action: "portal",
      isCurrent: false,
      ctaLabel: "Manage subscription"
    });
  });
});
