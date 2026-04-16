import { describe, expect, it } from "vitest";

import { normalizeEmailAddress } from "../../../src/features/auth/credentials";

describe("normalizeEmailAddress", () => {
  it("removes surrounding double quotes from copied email addresses", () => {
    expect(normalizeEmailAddress('  "admin@163.com"  ')).toBe("admin@163.com");
  });

  it("removes angle bracket wrappers from copied email addresses", () => {
    expect(normalizeEmailAddress(" <admin@163.com> ")).toBe("admin@163.com");
  });

  it("lowercases the normalized email value", () => {
    expect(normalizeEmailAddress("Admin@163.COM")).toBe("admin@163.com");
  });
});
