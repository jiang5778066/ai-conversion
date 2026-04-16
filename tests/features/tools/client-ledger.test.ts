// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";

import {
  getUsageCount,
  incrementUsageCount
} from "../../../src/features/tools/client-ledger";

describe("client-ledger usage counters", () => {
  beforeEach(() => {
    const store = new Map<string, string>();

    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem(key: string) {
          return store.has(key) ? store.get(key) ?? null : null;
        },
        setItem(key: string, value: string) {
          store.set(key, value);
        },
        removeItem(key: string) {
          store.delete(key);
        }
      }
    });
  });

  it("starts from zero for a new tool", () => {
    expect(getUsageCount("pdf-to-word")).toBe(0);
  });

  it("increments usage for the current day", () => {
    incrementUsageCount("pdf-to-word");
    incrementUsageCount("pdf-to-word");

    expect(getUsageCount("pdf-to-word")).toBe(2);
  });
});
