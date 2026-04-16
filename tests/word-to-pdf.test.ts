import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { afterEach, describe, expect, it } from "vitest";

import { processServerTool } from "../src/features/processing/server-processors";
import { extractWordDocumentModel } from "../src/features/processing/word-to-pdf";

async function createWordFile() {
  const document = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: "Quarterly Plan",
            heading: HeadingLevel.HEADING_1
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "Bold text", bold: true }),
              new TextRun({ text: " italic text", italics: true }),
              new TextRun({ text: " and plain text" })
            ]
          }),
          new Paragraph({
            text: "First bullet",
            bullet: { level: 0 }
          }),
          new Paragraph({
            text: "Second bullet",
            bullet: { level: 0 }
          })
        ]
      }
    ]
  });
  const buffer = await Packer.toBuffer(document);

  return new File([buffer], "plan.docx", {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  });
}

async function createChineseWordFile() {
  const document = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: "龙与倍数"
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "第一个例子：" }),
              new TextRun({ text: "12", bold: true }),
              new TextRun({ text: " 是 3 的倍数" })
            ]
          })
        ]
      }
    ]
  });
  const buffer = await Packer.toBuffer(document);

  return new File([buffer], "chinese-plan.docx", {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  });
}

async function extractPdfText(bytes: ArrayBuffer) {
  const [pdfjs, workerModule] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.mjs")
  ]);

  (
    globalThis as typeof globalThis & {
      pdfjsWorker?: {
        WorkerMessageHandler: unknown;
      };
    }
  ).pdfjsWorker = {
    WorkerMessageHandler: workerModule.WorkerMessageHandler
  };

  const document = await pdfjs.getDocument({
    data: new Uint8Array(bytes)
  }).promise;
  const texts: string[] = [];

  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();

    for (const item of content.items) {
      if ("str" in item && item.str.trim()) {
        texts.push(item.str.trim());
      }
    }
  }

  return texts.join("\n");
}

describe("word to pdf conversion", () => {
  afterEach(() => {
    delete (globalThis as typeof globalThis & { pdfjsWorker?: unknown }).pdfjsWorker;
  });

  it("extracts headings, styled runs, and list metadata from docx", async () => {
    const file = await createWordFile();

    const model = await extractWordDocumentModel(file);

    expect(model.blocks[0]).toMatchObject({
      kind: "paragraph",
      style: expect.objectContaining({
        headingLevel: 1
      }),
      runs: [
        expect.objectContaining({
          text: "Quarterly Plan"
        })
      ]
    });

    expect(model.blocks[1]).toMatchObject({
      kind: "paragraph",
      runs: expect.arrayContaining([
        expect.objectContaining({
          text: "Bold text",
          bold: true
        }),
        expect.objectContaining({
          text: " italic text",
          italic: true
        })
      ])
    });

    expect(model.blocks[2]).toMatchObject({
      kind: "paragraph",
      list: expect.objectContaining({
        kind: "bullet",
        marker: expect.stringMatching(/[•·\-]/)
      })
    });
  });

  it("converts word-to-pdf into a real pdf artifact with extracted text", async () => {
    const file = await createWordFile();

    const result = await processServerTool("word-to-pdf", [file], "en");

    expect(result.artifact.filename.endsWith(".pdf")).toBe(true);
    expect(result.artifact.mimeType).toBe("application/pdf");

    const text = await extractPdfText(result.artifact.bytes);

    expect(text).toContain("Quarterly Plan");
    expect(text).toContain("Bold text");
    expect(text).toContain("First bullet");
    expect(text).toContain("Second bullet");
  }, 60_000);

  it("converts chinese text without WinAnsi encoding failures", async () => {
    const file = await createChineseWordFile();

    await expect(processServerTool("word-to-pdf", [file], "zh")).resolves.toMatchObject({
      artifact: {
        filename: "chinese-plan.pdf",
        mimeType: "application/pdf"
      }
    });
  }, 60_000);
});
