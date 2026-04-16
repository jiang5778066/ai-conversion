import { describe, expect, it } from "vitest";

import {
  createSavedSignature,
  deleteSavedSignature,
  persistLastUsedSignatureId,
  readLastUsedSignatureId,
  upsertSavedSignature
} from "../src/features/signatures/storage";

function createStorageMock(): Storage {
  const values = new Map<string, string>();

  return {
    get length() {
      return values.size;
    },
    clear() {
      values.clear();
    },
    getItem(key: string) {
      return values.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(values.keys())[index] ?? null;
    },
    removeItem(key: string) {
      values.delete(key);
    },
    setItem(key: string, value: string) {
      values.set(key, value);
    }
  };
}

describe("signature storage helpers", () => {
  it("adds new signatures and keeps the newest one first", () => {
    const first = createSavedSignature("Alice", "data:image/png;base64,aaa");
    const second = createSavedSignature("Bob", "data:image/png;base64,bbb");

    const signatures = upsertSavedSignature([first], second);

    expect(signatures.map((signature) => signature.name)).toEqual(["Bob", "Alice"]);
  });

  it("updates an existing signature without duplicating it", () => {
    const existing = createSavedSignature("Alice", "data:image/png;base64,aaa");

    const signatures = upsertSavedSignature([existing], {
      ...existing,
      name: "Alice Updated",
      dataUrl: "data:image/png;base64,ccc"
    });

    expect(signatures).toHaveLength(1);
    expect(signatures[0]?.name).toBe("Alice Updated");
    expect(signatures[0]?.dataUrl).toContain("ccc");
  });

  it("deletes a saved signature by id", () => {
    const first = createSavedSignature("Alice", "data:image/png;base64,aaa");
    const second = createSavedSignature("Bob", "data:image/png;base64,bbb");

    const signatures = deleteSavedSignature([first, second], first.id);

    expect(signatures).toEqual([second]);
  });

  it("persists the last used signature id independently from the saved library", () => {
    const storage = createStorageMock();

    persistLastUsedSignatureId(storage, "sig_123");

    expect(readLastUsedSignatureId(storage)).toBe("sig_123");
  });
});
