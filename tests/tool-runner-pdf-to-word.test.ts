import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/features/tools/client-ledger", () => ({
  recordHistoryEntry: vi.fn(),
  incrementUsageCount: vi.fn(),
  getUsageCount: vi.fn(() => 0)
}));

vi.mock("../src/features/analytics/events", () => ({
  trackEvent: vi.fn()
}));

import { ToolRunner } from "../src/components/tools/tool-runner";
import { getToolBySlug } from "../src/features/tools/catalog";

describe("pdf-to-word tool runner", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        message: "PDF to Word completed.",
        artifactBase64: Buffer.from("docx").toString("base64"),
        artifactFilename: "contract.docx",
        artifactMimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        followUpActionIds: ["summarize-document"],
        warnings: [
          {
            code: "ocr-applied",
            message: "Page 2 used OCR to add searchable hidden text."
          }
        ]
      })
    } as Response);
  });

  afterEach(() => {
    cleanup();
  });

  it("shows server warnings after a high-fidelity hybrid conversion", async () => {
    const tool = getToolBySlug("pdf-to-word");

    render(
      React.createElement(ToolRunner, {
        locale: "en",
        tool,
        plan: "free",
        isSignedIn: true
      })
    );

    fireEvent.change(screen.getByLabelText("Select files"), {
      target: {
        files: [new File(["%PDF"], "contract.pdf", { type: "application/pdf" })]
      }
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Run tool" }));

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalled();
    });

    expect(await screen.findByText("Warnings")).toBeTruthy();
    expect(screen.getByText("Page 2 used OCR to add searchable hidden text.")).toBeTruthy();
  });
});
