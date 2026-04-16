import { afterEach, describe, expect, it, vi } from "vitest";

const { getDocumentMock, getPageMock } = vi.hoisted(() => ({
  getDocumentMock: vi.fn(),
  getPageMock: vi.fn()
}));

vi.mock("pdfjs-dist/webpack.mjs", () => ({
  getDocument: getDocumentMock
}));

import { loadPdfPreviewDocument } from "../src/features/sign-pdf/preview";

describe("sign pdf preview loader", () => {
  afterEach(() => {
    getDocumentMock.mockReset();
    getPageMock.mockReset();
  });

  it("loads preview pages through the webpack entry so worker setup is available", async () => {
    getPageMock.mockResolvedValue({
      getViewport: ({ scale }: { scale: number }) => ({
        width: 400 * scale,
        height: 560 * scale
      }),
      render: vi.fn(() => ({ promise: Promise.resolve() }))
    });

    getDocumentMock.mockReturnValue({
      promise: Promise.resolve({
        numPages: 1,
        getPage: getPageMock
      })
    });

    const file = new File(["%PDF"], "demo.pdf", { type: "application/pdf" });
    const preview = await loadPdfPreviewDocument(file);

    expect(getDocumentMock).toHaveBeenCalled();
    expect(preview.pages).toEqual([
      {
        pageNumber: 1,
        width: 500,
        height: 700
      }
    ]);
  });

  it("cancels an in-flight render before starting another render on the same canvas", async () => {
    let rejectFirstRender: ((error: Error) => void) | null = null;
    const firstRenderTask = {
      promise: new Promise<void>((_, reject) => {
        rejectFirstRender = reject;
      }),
      cancel: vi.fn(() => {
        rejectFirstRender?.(Object.assign(new Error("cancelled"), { name: "RenderingCancelledException" }));
      })
    };
    const secondRenderTask = {
      promise: Promise.resolve(),
      cancel: vi.fn()
    };
    const renderMock = vi.fn()
      .mockReturnValueOnce(firstRenderTask)
      .mockReturnValueOnce(secondRenderTask);

    getPageMock.mockResolvedValue({
      getViewport: ({ scale }: { scale: number }) => ({
        width: 400 * scale,
        height: 560 * scale
      }),
      render: renderMock
    });

    getDocumentMock.mockReturnValue({
      promise: Promise.resolve({
        numPages: 1,
        getPage: getPageMock
      })
    });

    const file = new File(["%PDF"], "demo.pdf", { type: "application/pdf" });
    const preview = await loadPdfPreviewDocument(file);
    const canvas = document.createElement("canvas");

    Object.defineProperty(canvas, "getContext", {
      value: vi.fn(() => ({})),
      configurable: true
    });

    const firstRender = preview.renderPage(1, canvas);
    const secondRender = preview.renderPage(1, canvas);

    await expect(secondRender).resolves.toBeUndefined();
    await expect(firstRender).resolves.toBeUndefined();
    expect(firstRenderTask.cancel).toHaveBeenCalledTimes(1);
  });
});
