import JSZip from "jszip";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  buildPdfToWordHybridArtifact,
  classifyPdfPage,
  resolveRasterizedPagePath,
  type HybridPdfToWordPage,
  type PdfPageAnalysis
} from "../src/features/processing/pdf-to-word-hybrid";

const pagePngBytes = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO8N4n8AAAAASUVORK5CYII=",
    "base64"
  )
);

function createAnalysis(overrides: Partial<PdfPageAnalysis> = {}): PdfPageAnalysis {
  return {
    pageNumber: 1,
    width: 612,
    height: 792,
    textCoverage: 0.42,
    hasMultipleColumns: false,
    hasRotatedText: false,
    imageCoverage: 0.04,
    hasDominantVectorGraphics: false,
    tableComplexity: "none",
    textLineCount: 18,
    ...overrides
  };
}

describe("pdf to word hybrid classification", () => {
  it("keeps clean single-column text pages structured", () => {
    expect(classifyPdfPage(createAnalysis())).toBe("structured");
  });

  it("falls back when a page has multiple text columns", () => {
    expect(
      classifyPdfPage(
        createAnalysis({
          hasMultipleColumns: true
        })
      )
    ).toBe("fidelity-fallback");
  });

  it("falls back when a page contains rotated text", () => {
    expect(
      classifyPdfPage(
        createAnalysis({
          hasRotatedText: true
        })
      )
    ).toBe("fidelity-fallback");
  });

  it("falls back when image coverage dominates the page", () => {
    expect(
      classifyPdfPage(
        createAnalysis({
          textCoverage: 0.02,
          imageCoverage: 0.86
        })
      )
    ).toBe("fidelity-fallback");
  });

  it("falls back for complex table layouts and scanned pages", () => {
    expect(
      classifyPdfPage(
        createAnalysis({
          tableComplexity: "complex"
        })
      )
    ).toBe("fidelity-fallback");

    expect(
      classifyPdfPage(
        createAnalysis({
          textCoverage: 0.01,
          textLineCount: 0,
          imageCoverage: 0.74
        })
      )
    ).toBe("fidelity-fallback");
  });
});

describe("pdf to word hybrid artifact assembly", () => {
  it("preserves sections, page sizes, and hidden OCR text for fallback pages", async () => {
    const pages: HybridPdfToWordPage[] = [
      {
        pageNumber: 1,
        strategy: "structured",
        ocrApplied: false,
        width: 612,
        height: 792,
        blocks: [
          {
            kind: "heading",
            text: "Quarterly Report",
            fontSize: 22,
            leftIndent: 48,
            topOffset: 48
          },
          {
            kind: "paragraph",
            text: "Revenue grew 42% year over year.",
            fontSize: 12,
            leftIndent: 48,
            topOffset: 110
          }
        ]
      },
      {
        pageNumber: 2,
        strategy: "fidelity-fallback",
        ocrApplied: true,
        width: 792,
        height: 612,
        imageBytes: pagePngBytes,
        hiddenText: "Scanned page recognized text"
      }
    ];

    const artifact = await buildPdfToWordHybridArtifact("sample.pdf", pages);
    const zip = await JSZip.loadAsync(artifact.bytes);
    const documentXml = await zip.file("word/document.xml")?.async("string");

    expect(artifact.filename).toBe("sample.docx");
    expect(documentXml).toContain("Quarterly Report");
    expect(documentXml).toContain("Revenue grew 42% year over year.");
    expect(documentXml).toContain("Scanned page recognized text");
    expect(documentXml).toContain("w:vanish");
    expect(documentXml?.match(/<w:sectPr>/g)).toHaveLength(2);
    expect(documentXml).toContain('w:w="12240"');
    expect(documentXml).toContain('w:h="15840"');
    expect(documentXml).toContain('w:w="15840"');
    expect(documentXml).toContain('w:h="12240"');
    expect(documentXml).toContain('w:orient="landscape"');
  });
});

describe("pdf raster fallback path resolution", () => {
  it("finds a Poppler output file even when the page number is zero-padded", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pdf-to-word-hybrid-path-"));
    const outputPrefix = join(directory, "page-5");
    const paddedOutput = `${outputPrefix}-005.png`;

    await writeFile(paddedOutput, pagePngBytes);

    await expect(resolveRasterizedPagePath(outputPrefix, 5)).resolves.toBe(paddedOutput);
  });
});
