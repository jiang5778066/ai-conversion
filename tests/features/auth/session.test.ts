import { describe, expect, it } from "vitest";

import { resolvePlanFromSubscription } from "../../../src/features/auth/session";

describe("resolvePlanFromSubscription", () => {
  it("falls back to free when there is no subscription row", () => {
    expect(resolvePlanFromSubscription(null)).toBe("free");
  });

  it("keeps free when the subscription is inactive", () => {
    expect(resolvePlanFromSubscription({ plan: "pro", status: "inactive" })).toBe("free");
  });

  it("returns pro for active paid subscriptions", () => {
    expect(resolvePlanFromSubscription({ plan: "pro", status: "active" })).toBe("pro");
  });

  it("returns free for active free subscriptions", () => {
    expect(resolvePlanFromSubscription({ plan: "free", status: "active" })).toBe("free");
  });
});
