import { describe, expect, it } from "vitest";

import { getHeaderNavState } from "../src/features/navigation/header-nav";

describe("header nav state", () => {
  it("does not mark tools as active on pricing pages", () => {
    const state = getHeaderNavState("/zh/pricing", "zh", false);

    expect(state.tools).toBe(false);
    expect(state.pricing).toBe(true);
    expect(state.help).toBe(false);
  });

  it("marks tools as active on primary document tool pages only", () => {
    const state = getHeaderNavState("/en/pdf-to-word", "en", false);

    expect(state.tools).toBe(true);
    expect(state.pricing).toBe(false);
    expect(state.moreTools).toBe(false);
  });

  it("marks more tools on secondary utility pages", () => {
    const state = getHeaderNavState("/en/mp4-to-mp3", "en", false);

    expect(state.tools).toBe(false);
    expect(state.moreTools).toBe(true);
  });
});
