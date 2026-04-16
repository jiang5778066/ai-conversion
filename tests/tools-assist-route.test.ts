import { describe, expect, it, vi } from "vitest";

const { processServerToolMock, readAppSessionMock } = vi.hoisted(() => ({
  processServerToolMock: vi.fn(),
  readAppSessionMock: vi.fn()
}));

vi.mock("../src/features/processing/server-processors", () => ({
  processServerTool: processServerToolMock
}));

vi.mock("../src/features/auth/session", () => ({
  readAppSession: readAppSessionMock
}));

import { POST } from "../src/app/api/tools/assist/route";

describe("tools assist route", () => {
  it("returns server warnings from pdf-to-word conversions", async () => {
    readAppSessionMock.mockResolvedValue({
      email: "user@example.com",
      isAuthenticated: true,
      plan: "free",
      subscriptionStatus: "inactive",
      user: null,
      userId: "user-1"
    });
    processServerToolMock.mockResolvedValue({
      artifact: {
        filename: "contract.docx",
        mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        bytes: new TextEncoder().encode("docx-bytes").buffer
      },
      warnings: [
        {
          code: "fidelity-fallback",
          message: "Page 2 was preserved as a full-page image."
        }
      ],
      pages: [
        {
          pageNumber: 1,
          strategy: "structured",
          ocrApplied: false
        },
        {
          pageNumber: 2,
          strategy: "fidelity-fallback",
          ocrApplied: true
        }
      ]
    });

    const formData = new FormData();
    formData.set("toolSlug", "pdf-to-word");
    formData.set("locale", "en");
    formData.set("disclosureAccepted", "true");
    formData.append("files", new Blob(["%PDF"], { type: "application/pdf" }), "contract.pdf");

    const request = {
      formData: async () => formData
    } as Request;

    const response = await POST(request);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.warnings).toEqual([
      {
        code: "fidelity-fallback",
        message: "Page 2 was preserved as a full-page image."
      }
    ]);
  });
});
