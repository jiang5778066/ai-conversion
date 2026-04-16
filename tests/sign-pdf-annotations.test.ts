import { describe, expect, it } from "vitest";

import {
  clampAnnotationPosition,
  createDateAnnotation,
  createTextAnnotation,
  formatDateValue,
  mapAnnotationToPdfRect,
  resizeAnnotation
} from "../src/features/sign-pdf/annotations";

describe("sign pdf annotations", () => {
  it("creates text annotations with sane defaults", () => {
    const annotation = createTextAnnotation({
      pageNumber: 2,
      xRatio: 0.2,
      yRatio: 0.3
    });

    expect(annotation).toMatchObject({
      kind: "text",
      pageNumber: 2,
      xRatio: 0.2,
      yRatio: 0.3,
      widthRatio: 0.22,
      heightRatio: 0.06,
      text: "Input text",
      fontFamily: "sans",
      fontSize: 18,
      color: "#1a1a1a"
    });
  });

  it("creates date annotations with today's date and a default format", () => {
    const annotation = createDateAnnotation({
      pageNumber: 1,
      xRatio: 0.12,
      yRatio: 0.18,
      dateValue: "2026-04-16"
    });

    expect(annotation).toMatchObject({
      kind: "date",
      pageNumber: 1,
      dateValue: "2026-04-16",
      dateFormat: "yyyy-mm-dd"
    });
    expect(formatDateValue(annotation.dateValue, annotation.dateFormat)).toBe("2026-04-16");
  });

  it("clamps moved annotations within a page", () => {
    const annotation = clampAnnotationPosition(
      createTextAnnotation({
        pageNumber: 1,
        xRatio: 0.4,
        yRatio: 0.4
      }),
      { xRatio: 0.95, yRatio: 0.98 }
    );

    expect(annotation.xRatio).toBe(0.78);
    expect(annotation.yRatio).toBe(0.94);
  });

  it("clamps resized annotations within bounds", () => {
    const annotation = resizeAnnotation(
      createTextAnnotation({
        pageNumber: 1,
        xRatio: 0.1,
        yRatio: 0.1
      }),
      { widthRatio: 0.95, heightRatio: 0.96 }
    );

    expect(annotation.widthRatio).toBe(0.9);
    expect(annotation.heightRatio).toBe(0.9);
  });

  it("formats supported date presets consistently", () => {
    expect(formatDateValue("2026-04-16", "yyyy/mm/dd")).toBe("2026/04/16");
    expect(formatDateValue("2026-04-16", "long-en")).toBe("April 16, 2026");
    expect(formatDateValue("2026-04-16", "zh")).toBe("2026年4月16日");
  });

  it("maps normalized annotation coordinates into pdf coordinates", () => {
    const rect = mapAnnotationToPdfRect(
      createTextAnnotation({
        pageNumber: 1,
        xRatio: 0.25,
        yRatio: 0.1
      }),
      { pageWidth: 600, pageHeight: 800 }
    );

    expect(rect).toEqual({
      x: 150,
      y: 672,
      width: 132,
      height: 48
    });
  });
});
