import { PDFDocument, StandardFonts } from "pdf-lib";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { runLocalTool } from "../src/features/processing/client-processors";

const { processPdfWithOcrMock } = vi.hoisted(() => ({
  processPdfWithOcrMock: vi.fn()
}));

vi.mock("../src/features/processing/browser-ocr", () => ({
  processPdfWithOcr: processPdfWithOcrMock
}));

const signatureDataUrl =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAQAAAD8fJRsAAAADklEQVR42mNk+M/wHwAEAQH/cet6WQAAAABJRU5ErkJggg==";

async function createPdfFile(pageCount: number) {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);

  for (let index = 0; index < pageCount; index += 1) {
    const page = document.addPage([612, 792]);
    page.drawText(`Page ${index + 1}`, {
      x: 48,
      y: 720,
      size: 18,
      font
    });
  }

  const bytes = await document.save();

  return new File([bytes], "contract.pdf", { type: "application/pdf" });
}

describe("client processors", () => {
  beforeEach(() => {
    processPdfWithOcrMock.mockReset();
  });

  it("signs the selected pdf page with an image signature", async () => {
    const file = await createPdfFile(2);
    const originalDocument = await PDFDocument.load(await file.arrayBuffer());

    const result = await runLocalTool("sign-pdf", [file], {
      signatureImageDataUrl: signatureDataUrl,
      signaturePlacement: {
        pageNumber: 2,
        xRatio: 0.2,
        yRatio: 0.25,
        widthRatio: 0.24
      }
    });

    expect(result.artifacts[0]?.filename).toBe("signed-document.pdf");

    const signedDocument = await PDFDocument.load(result.artifacts[0]?.bytes);

    expect(signedDocument.getPageCount()).toBe(2);
    expect(result.artifacts[0]?.bytes.byteLength).toBeGreaterThan(
      originalDocument.context.enumerateIndirectObjects().length
    );
  });

  it("requires a signature image before signing", async () => {
    const file = await createPdfFile(1);

    await expect(
      runLocalTool("sign-pdf", [file], {
        signaturePlacement: {
          pageNumber: 1,
          xRatio: 0.15,
          yRatio: 0.2,
          widthRatio: 0.22
        }
      })
    ).rejects.toThrow(/signature/i);
  });

  it("routes ocr-pdf through the browser ocr module and preserves warnings", async () => {
    const file = await createPdfFile(2);
    const bytes = new TextEncoder().encode("Page 2\n\nRecognized text");

    processPdfWithOcrMock.mockResolvedValue({
      artifact: {
        filename: "contract-extracted-text.txt",
        mimeType: "text/plain",
        bytes: bytes.buffer
      },
      warnings: [
        {
          code: "unsupported",
          message: "Page 1 needed OCR fallback."
        }
      ]
    });

    const progress = vi.fn();
    const result = await runLocalTool("ocr-pdf", [file], {
      ocrPageSelection: "2",
      ocrLanguage: "eng+chi_sim",
      onOcrProgress: progress
    });

    expect(processPdfWithOcrMock).toHaveBeenCalledWith(file, {
      pageSelection: "2",
      language: "eng+chi_sim",
      onProgress: progress
    });
    expect(result.artifacts[0]?.filename).toBe("contract-extracted-text.txt");
    expect(result.followUpActionIds).toEqual(["clean-up-ocr", "summarize-document", "translate-document"]);
    expect(result.warnings).toHaveLength(1);
  });
});
