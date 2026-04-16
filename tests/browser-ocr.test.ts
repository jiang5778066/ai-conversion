import { describe, expect, it } from "vitest";

import {
  getDefaultOcrLanguage,
  getOcrLanguageDisplayLabel,
  summarizeOcrWarnings
} from "../src/features/processing/browser-ocr";

describe("browser ocr helpers", () => {
  it("defaults to simplified chinese on zh pages and english elsewhere", () => {
    expect(getDefaultOcrLanguage("zh")).toBe("chi_sim");
    expect(getDefaultOcrLanguage("en")).toBe("eng");
    expect(getDefaultOcrLanguage("es")).toBe("eng");
    expect(getDefaultOcrLanguage("ja")).toBe("eng");
  });

  it("renders human-readable OCR language labels", () => {
    expect(getOcrLanguageDisplayLabel("eng")).toBe("English");
    expect(getOcrLanguageDisplayLabel("chi_sim")).toContain("简体中文");
    expect(getOcrLanguageDisplayLabel("eng+chi_sim")).toContain("English");
  });

  it("summarizes partial OCR failures into UI warnings", () => {
    expect(
      summarizeOcrWarnings([
        { pageNumber: 1, warning: "OCR fallback used." },
        { pageNumber: 3, warning: "Recognition failed." }
      ])
    ).toEqual([
      {
        code: "unsupported",
        message: "Page 1: OCR fallback used."
      },
      {
        code: "unsupported",
        message: "Page 3: Recognition failed."
      }
    ]);
  });
});
