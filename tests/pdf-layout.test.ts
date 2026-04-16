import { describe, expect, it } from "vitest";

import { buildPdfLayoutBlocks } from "../src/features/processing/pdf-layout";

describe("pdf layout reconstruction", () => {
  it("groups positioned text into headings and paragraphs while keeping page boundaries", () => {
    const blocks = buildPdfLayoutBlocks([
      { page: 1, text: "Quarterly Report", x: 72, y: 720, width: 220, height: 24 },
      { page: 1, text: "Revenue", x: 72, y: 670, width: 60, height: 12 },
      { page: 1, text: "grew", x: 140, y: 670, width: 36, height: 12 },
      { page: 1, text: "42%", x: 184, y: 670, width: 30, height: 12 },
      { page: 1, text: "year", x: 72, y: 652, width: 26, height: 12 },
      { page: 1, text: "over", x: 106, y: 652, width: 28, height: 12 },
      { page: 1, text: "year.", x: 142, y: 652, width: 34, height: 12 },
      { page: 2, text: "Next page starts here.", x: 72, y: 720, width: 160, height: 12 }
    ]);

    expect(blocks).toHaveLength(3);
    expect(blocks[0]).toMatchObject({
      page: 1,
      kind: "heading",
      text: "Quarterly Report"
    });
    expect(blocks[1]).toMatchObject({
      page: 1,
      kind: "paragraph",
      text: "Revenue grew 42% year over year."
    });
    expect(blocks[2]).toMatchObject({
      page: 2,
      kind: "paragraph",
      text: "Next page starts here."
    });
  });
});
