import JSZip from "jszip";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";

import { processServerTool } from "../src/features/processing/server-processors";

async function createPdfFile(text: string) {
  const document = await PDFDocument.create();
  const page = document.addPage([612, 792]);
  const font = await document.embedFont(StandardFonts.Helvetica);

  page.drawText(text, {
    x: 48,
    y: 720,
    size: 18,
    font
  });

  const bytes = await document.save();

  return new File([bytes], "sample.pdf", { type: "application/pdf" });
}

describe("server processors", () => {
  it("converts pdf-to-word into a real docx artifact", async () => {
    const file = await createPdfFile("Hello PDF to Word");

    const result = await processServerTool("pdf-to-word", [file], "en");

    expect(result.artifact.filename.endsWith(".docx")).toBe(true);
    expect(result.artifact.mimeType).toBe("application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    expect(result.pages).toEqual([
      {
        pageNumber: 1,
        strategy: "structured",
        ocrApplied: false
      }
    ]);

    const zip = await JSZip.loadAsync(result.artifact.bytes);
    const documentXml = await zip.file("word/document.xml")?.async("string");

    expect(documentXml).toContain("Hello PDF to Word");
  });
});
