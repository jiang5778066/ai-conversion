import { afterEach, describe, expect, it, vi } from "vitest";

const { getDocumentMock } = vi.hoisted(() => ({
  getDocumentMock: vi.fn()
}));

vi.mock("pdfjs-dist/legacy/build/pdf.mjs", () => ({
  getDocument: getDocumentMock
}));

vi.mock("pdfjs-dist/legacy/build/pdf.worker.mjs", () => ({
  WorkerMessageHandler: {
    setup: vi.fn()
  }
}));

import { processServerTool } from "../src/features/processing/server-processors";

describe("server pdfjs configuration", () => {
  afterEach(() => {
    getDocumentMock.mockReset();
    delete (globalThis as typeof globalThis & { pdfjsWorker?: unknown }).pdfjsWorker;
  });

  it("registers a main-thread worker handler before converting pdf-to-word on the server", async () => {
    getDocumentMock.mockReturnValue({
      promise: Promise.resolve({
        numPages: 1,
        getPage: vi.fn(async () => ({
          getViewport: vi.fn(() => ({
            width: 612,
            height: 792
          })),
          getTextContent: vi.fn(async () => ({
            items: [
              {
                str: "Server text",
                transform: [1, 0, 0, 16, 48, 720],
                width: 120,
                height: 16
              }
            ]
          })),
          getOperatorList: vi.fn(async () => ({
            fnArray: []
          }))
        }))
      })
    });

    const file = new File(["%PDF"], "server.pdf", { type: "application/pdf" });

    await processServerTool("pdf-to-word", [file], "en");

    expect((globalThis as typeof globalThis & { pdfjsWorker?: { WorkerMessageHandler?: unknown } }).pdfjsWorker)
      .toMatchObject({
        WorkerMessageHandler: expect.any(Object)
      });
    expect(getDocumentMock).toHaveBeenCalled();
  });
});
