import { describe, expect, it, vi } from "vitest";

const {
  redirectMock,
  createSupabaseAdminClientMock,
  createSupabaseServerClientMock,
  hasSupabaseAdminEnvMock,
  hasSupabasePublicEnvMock,
  shouldUseDevAutoConfirmSignupMock
} = vi.hoisted(() => ({
  redirectMock: vi.fn((location: string) => {
    throw new Error(`REDIRECT:${location}`);
  }),
  createSupabaseAdminClientMock: vi.fn(),
  createSupabaseServerClientMock: vi.fn(),
  hasSupabaseAdminEnvMock: vi.fn(),
  hasSupabasePublicEnvMock: vi.fn(),
  shouldUseDevAutoConfirmSignupMock: vi.fn()
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock
}));

vi.mock("../../../src/features/supabase/admin", () => ({
  createSupabaseAdminClient: createSupabaseAdminClientMock
}));

vi.mock("../../../src/features/supabase/server", () => ({
  createSupabaseServerClient: createSupabaseServerClientMock
}));

vi.mock("../../../src/features/supabase/env", () => ({
  hasSupabaseAdminEnv: hasSupabaseAdminEnvMock,
  hasSupabasePublicEnv: hasSupabasePublicEnvMock,
  shouldUseDevAutoConfirmSignup: shouldUseDevAutoConfirmSignupMock
}));

import { submitAuthAction } from "../../../src/features/auth/actions";

describe("submitAuthAction", () => {
  it("uses admin confirmed sign-up flow in development and signs the user in", async () => {
    hasSupabasePublicEnvMock.mockReturnValue(true);
    hasSupabaseAdminEnvMock.mockReturnValue(true);
    shouldUseDevAutoConfirmSignupMock.mockReturnValue(true);

    const signInWithPassword = vi.fn().mockResolvedValue({ error: null });

    createSupabaseServerClientMock.mockResolvedValue({
      auth: {
        signInWithPassword
      }
    });

    createSupabaseAdminClientMock.mockReturnValue({
      auth: {
        admin: {
          createUser: vi.fn().mockResolvedValue({
            data: {
              user: {
                id: "user-1"
              }
            },
            error: null
          })
        }
      }
    });

    const formData = new FormData();
    formData.set("email", "Admin@163.com");
    formData.set("password", "password123");
    formData.set("intent", "sign-up");

    await expect(submitAuthAction("zh", formData)).rejects.toThrow("REDIRECT:/zh/account");

    expect(createSupabaseAdminClientMock).toHaveBeenCalledTimes(1);
    expect(signInWithPassword).toHaveBeenCalledWith({
      email: "admin@163.com",
      password: "password123"
    });
  });
});
