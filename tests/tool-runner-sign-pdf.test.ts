import React from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { runLocalToolMock, previewLoadMock } = vi.hoisted(() => ({
  runLocalToolMock: vi.fn(),
  previewLoadMock: vi.fn()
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

vi.mock("../src/features/sign-pdf/preview", () => ({
  loadPdfPreviewDocument: previewLoadMock
}));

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

describe("sign pdf tool runner", () => {
  beforeEach(() => {
    previewLoadMock.mockReset();
    runLocalToolMock.mockReset();

    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: createStorageMock()
    });

    previewLoadMock.mockResolvedValue({
      pageCount: 1,
      pages: [{ pageNumber: 1, width: 800, height: 1120 }],
      renderPage: vi.fn(async () => undefined)
    });
    runLocalToolMock.mockResolvedValue({
      status: "success",
      message: "Sign PDF completed in your browser.",
      artifacts: [],
      followUpActionIds: [],
      warnings: [],
      usedServerAssist: false
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("inserts a text annotation immediately after tapping the text tool", async () => {
    const tool = getToolBySlug("sign-pdf");

    const { container } = render(
      React.createElement(ToolRunner, {
        locale: "en",
        tool,
        plan: "pro",
        isSignedIn: true
      })
    );

    expect(container.querySelector(".tool-runner--sign-pdf")).toBeTruthy();
    expect(container.querySelector(".tool-panel--sign-pdf-results")).toBeTruthy();

    const file = new File(["fake pdf"], "contract.pdf", { type: "application/pdf" });
    fireEvent.change(screen.getByLabelText("Select files"), {
      target: { files: [file] }
    });

    await screen.findByTestId("pdf-page-1");
    fireEvent.click(screen.getByRole("button", { name: "Text" }));

    expect(await screen.findByDisplayValue("Input text")).toBeTruthy();
  });

  it("inserts today's date immediately after tapping the date tool", async () => {
    const tool = getToolBySlug("sign-pdf");

    render(
      React.createElement(ToolRunner, {
        locale: "en",
        tool,
        plan: "pro",
        isSignedIn: true
      })
    );

    const file = new File(["fake pdf"], "contract.pdf", { type: "application/pdf" });
    fireEvent.change(screen.getByLabelText("Select files"), {
      target: { files: [file] }
    });

    await screen.findByTestId("pdf-page-1");
    fireEvent.click(screen.getByRole("button", { name: "Date" }));

    expect(await screen.findByText("2026-04-16")).toBeTruthy();
  });

  it("opens the signature picker before placement when no signature is active", async () => {
    const tool = getToolBySlug("sign-pdf");

    render(
      React.createElement(ToolRunner, {
        locale: "en",
        tool,
        plan: "pro",
        isSignedIn: true
      })
    );

    const file = new File(["fake pdf"], "contract.pdf", { type: "application/pdf" });
    fireEvent.change(screen.getByLabelText("Select files"), {
      target: { files: [file] }
    });

    await screen.findByTestId("pdf-page-1");
    fireEvent.click(screen.getByRole("button", { name: "Signature" }));

    expect(await screen.findByText("Create or choose a signature")).toBeTruthy();
  });

  it("runs sign-pdf with the editor annotations", async () => {
    const tool = getToolBySlug("sign-pdf");

    render(
      React.createElement(ToolRunner, {
        locale: "en",
        tool,
        plan: "pro",
        isSignedIn: true
      })
    );

    const file = new File(["fake pdf"], "contract.pdf", { type: "application/pdf" });
    fireEvent.change(screen.getByLabelText("Select files"), {
      target: { files: [file] }
    });

    await screen.findByTestId("pdf-page-1");
    fireEvent.click(screen.getByRole("button", { name: "Text" }));

    const editor = await screen.findByDisplayValue("Input text");
    fireEvent.change(editor, { target: { value: "Approved" } });

    fireEvent.click(screen.getByRole("button", { name: "Run tool" }));

    await waitFor(() => {
      expect(runLocalToolMock).toHaveBeenCalled();
    });

    const options = runLocalToolMock.mock.calls[0]?.[2];
    expect(options.annotations).toHaveLength(1);
    expect(options.annotations[0]).toMatchObject({
      kind: "text",
      text: "Approved"
    });
  });

  it("selects an inserted annotation and exposes delete action", async () => {
    const tool = getToolBySlug("sign-pdf");

    render(
      React.createElement(ToolRunner, {
        locale: "en",
        tool,
        plan: "pro",
        isSignedIn: true
      })
    );

    const file = new File(["fake pdf"], "contract.pdf", { type: "application/pdf" });
    fireEvent.change(screen.getByLabelText("Select files"), {
      target: { files: [file] }
    });

    await screen.findByTestId("pdf-page-1");
    fireEvent.click(screen.getByRole("button", { name: "Text" }));

    const annotation = await screen.findByTestId("annotation-text");
    fireEvent.click(annotation);

    const inspector = screen.getByTestId("sign-pdf-inspector");
    expect(within(inspector).getByRole("button", { name: "Delete" })).toBeTruthy();
  });
});
