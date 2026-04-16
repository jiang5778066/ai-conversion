import { describe, expect, it } from "vitest";

import { getToolBySlug, TOOL_DEFINITIONS } from "../src/features/tools/catalog";

describe("tool catalog", () => {
  it("ships the expected launch tools", () => {
    expect(TOOL_DEFINITIONS).toHaveLength(10);
    expect(TOOL_DEFINITIONS.map((tool) => tool.slug)).toEqual([
      "pdf-to-word",
      "word-to-pdf",
      "merge-pdf",
      "split-pdf",
      "compress-pdf",
      "sign-pdf",
      "ocr-pdf",
      "jpg-to-pdf",
      "pdf-to-jpg",
      "mp4-to-mp3"
    ]);
  });

  it("keeps media tools secondary to document tools", () => {
    const mediaTool = getToolBySlug("mp4-to-mp3");
    const documentTool = getToolBySlug("pdf-to-word");

    expect(mediaTool.category).toBe("media");
    expect(mediaTool.isPrimary).toBe(false);
    expect(documentTool.category).toBe("document");
    expect(documentTool.isPrimary).toBe(true);
  });

  it("attaches ai follow-up actions and processing modes to tools", () => {
    const ocrTool = getToolBySlug("ocr-pdf");
    const mergeTool = getToolBySlug("merge-pdf");

    expect(ocrTool.processing.mode).toBe("local");
    expect(ocrTool.processing.acknowledgementRequired).toBe(false);
    expect(ocrTool.aiActions).toEqual(["clean-up-ocr", "summarize-document", "translate-document"]);
    expect(mergeTool.processing.mode).toBe("local");
    expect(mergeTool.aiActions).toContain("suggest-next-step");
  });

  it("includes file extensions in accept rules so native pickers can select supported files reliably", () => {
    const pdfTool = getToolBySlug("pdf-to-word");
    const wordTool = getToolBySlug("word-to-pdf");
    const imageTool = getToolBySlug("jpg-to-pdf");

    expect(pdfTool.accepts).toContain(".pdf");
    expect(wordTool.accepts).toContain(".docx");
    expect(imageTool.accepts).toContain(".jpg");
    expect(imageTool.accepts).toContain(".png");
  });

  it("ships localized processing copy for zh tool pages instead of falling back to English", () => {
    const mediaTool = getToolBySlug("mp4-to-mp3");
    const pdfTool = getToolBySlug("pdf-to-word");

    expect(mediaTool.processing.copy.zh.privacyMessage).toContain("服务端");
    expect(mediaTool.processing.copy.zh.retentionSummary).toContain("服务端");
    expect(pdfTool.processing.copy.zh.privacyMessage).toContain("服务端");
  });
});
