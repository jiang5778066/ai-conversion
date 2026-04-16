import { beforeEach, describe, expect, it } from "vitest";

import {
  readHistoryEntries,
  recordHistoryEntry,
  resetHistoryStore,
  subscribeToHistory,
  type HistoryEntry
} from "../src/features/tools/client-ledger";

describe("history ledger snapshots", () => {
  beforeEach(() => {
    const store = new Map<string, string>();

    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value);
        },
        removeItem: (key: string) => {
          store.delete(key);
        }
      }
    });

    resetHistoryStore();
  });

  it("returns a stable empty snapshot when no history exists", () => {
    const first = readHistoryEntries();
    const second = readHistoryEntries();

    expect(first).toBe(second);
    expect(first).toEqual([]);
  });

  it("updates the cached snapshot and notifies subscribers when history changes", () => {
    const notifications: number[] = [];
    const unsubscribe = subscribeToHistory(() => {
      notifications.push(Date.now());
    });

    const entry: HistoryEntry = {
      id: "history-1",
      toolSlug: "merge-pdf",
      timestamp: new Date().toISOString(),
      filename: "example.pdf",
      mode: "local",
      message: "done"
    };

    recordHistoryEntry(entry);

    const firstRead = readHistoryEntries();
    const secondRead = readHistoryEntries();

    unsubscribe();

    expect(notifications).toHaveLength(1);
    expect(firstRead).toBe(secondRead);
    expect(firstRead[0]).toEqual(entry);
  });
});
