import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { runLocalToolMock } = vi.hoisted(() => ({
  runLocalToolMock: vi.fn()
}));

vi.mock("../src/features/processing/client-processors", async () => {
  const actual = await vi.importActual<typeof import("../src/features/processing/client-processors")>(
    "../src/features/processing/client-processors"
  );

  return {
    ...actual,
    runLocalTool: runLocalToolMock
  };
});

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

describe("ocr tool runner", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    runLocalToolMock.mockReset();
    runLocalToolMock.mockResolvedValue({
      status: "success",
      message: "OCR PDF completed in your browser.",
      artifacts: [],
      followUpActionIds: ["clean-up-ocr"],
      warnings: [{ code: "unsupported", message: "Page 2: Recognition failed." }],
      usedServerAssist: false
    });
  });

  it("defaults OCR language by locale", () => {
    const tool = getToolBySlug("ocr-pdf");
    const { unmount } = render(
      React.createElement(ToolRunner, {
        locale: "zh",
        tool,
        plan: "pro",
        isSignedIn: true
      })
    );

    expect((screen.getByLabelText("OCR 语言") as HTMLSelectElement).value).toBe("chi_sim");

    unmount();

    render(
      React.createElement(ToolRunner, {
        locale: "en",
        tool,
        plan: "pro",
        isSignedIn: true
      })
    );

    expect((screen.getByLabelText("OCR language") as HTMLSelectElement).value).toBe("eng");
  });

  it("shows OCR warnings after a local run", async () => {
    const tool = getToolBySlug("ocr-pdf");
    render(
      React.createElement(ToolRunner, {
        locale: "en",
        tool,
        plan: "pro",
        isSignedIn: true
      })
    );

    const file = new File(["fake pdf"], "scan.pdf", { type: "application/pdf" });
    fireEvent.change(screen.getByLabelText("Select files"), {
      target: { files: [file] }
    });
    fireEvent.click(screen.getByRole("button", { name: "Run tool" }));

    await waitFor(() => {
      expect(runLocalToolMock).toHaveBeenCalled();
    });

    expect(screen.getByText("Page 2: Recognition failed.")).toBeTruthy();
  });
});
