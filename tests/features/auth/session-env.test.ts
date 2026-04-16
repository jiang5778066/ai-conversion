import { beforeEach, describe, expect, it, vi } from "vitest";

const { createSupabaseServerClientMock } = vi.hoisted(() => ({
  createSupabaseServerClientMock: vi.fn()
}));

vi.mock("../../../src/features/supabase/server", () => ({
  createSupabaseServerClient: createSupabaseServerClientMock
}));

import { readAppSession } from "../../../src/features/auth/session";

describe("readAppSession", () => {
  beforeEach(() => {
    createSupabaseServerClientMock.mockReset();
  });

  it("falls back to an anonymous session when Supabase env is missing", async () => {
    createSupabaseServerClientMock.mockRejectedValue(
      new Error("Missing NEXT_PUBLIC_SUPABASE_URL. Add it to the environment before using Supabase features.")
    );

    await expect(readAppSession()).resolves.toEqual({
      email: null,
      isAuthenticated: false,
      plan: "free",
      subscriptionStatus: "inactive",
      user: null,
      userId: null
    });
  });
});
