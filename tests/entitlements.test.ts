import { describe, expect, it } from "vitest";

import {
  canUseAiAction,
  canUseTool,
  getEntitlementState,
  isUpgradeRequired
} from "../src/features/billing/entitlements";

describe("entitlement rules", () => {
  it("allows free users to access core local tools with lower limits", () => {
    const state = getEntitlementState("free");

    expect(state.plan).toBe("free");
    expect(state.maxFileSizeMb).toBe(10);
    expect(canUseTool(state, "merge-pdf")).toBe(true);
    expect(canUseTool(state, "ocr-pdf")).toBe(false);
  });

  it("unlocks ocr and ai actions for pro users", () => {
    const state = getEntitlementState("pro");

    expect(state.ocrEnabled).toBe(true);
    expect(state.aiCredits).toBeGreaterThan(0);
    expect(canUseAiAction(state, "summarize-document")).toBe(true);
    expect(canUseTool(state, "ocr-pdf")).toBe(true);
  });

  it("flags upgrade prompts for blocked tools", () => {
    const state = getEntitlementState("free");

    expect(isUpgradeRequired(state, "ocr-pdf")).toBe(true);
    expect(isUpgradeRequired(state, "merge-pdf")).toBe(false);
  });
});
