export type PositionedTextItem = {
  page: number;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type PdfLayoutBlock = {
  page: number;
  kind: "heading" | "paragraph";
  text: string;
  fontSize: number;
  leftIndent: number;
};

type PdfLine = {
  fontSize: number;
  leftIndent: number;
  page: number;
  text: string;
  y: number;
};

function median(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  const sorted = [...values].sort((left, right) => left - right);
  const mid = Math.floor(sorted.length / 2);

  return sorted.length % 2 === 0
    ? (sorted[mid - 1]! + sorted[mid]!) / 2
    : sorted[mid]!;
}

function normalizeLineText(parts: PositionedTextItem[]): string {
  const sorted = [...parts].sort((left, right) => left.x - right.x);
  const tokens: string[] = [];

  for (const part of sorted) {
    const text = part.text.replace(/\s+/g, " ").trim();

    if (!text) {
      continue;
    }

    if (tokens.length === 0) {
      tokens.push(text);
      continue;
    }

    const previous = sorted[sorted.indexOf(part) - 1];
    const previousToken = tokens[tokens.length - 1] ?? "";
    const gap = previous ? part.x - (previous.x + previous.width) : 0;
    const attachPunctuation = /^[,.;:!?)]/.test(text);
    const previousEndsWithJoiner = /[-/]$/.test(previousToken);

    if (attachPunctuation || previousEndsWithJoiner || gap < Math.max(2, part.height * 0.18)) {
      tokens[tokens.length - 1] = `${previousToken}${text}`;
    } else {
      tokens.push(text);
    }
  }

  return tokens.join(" ").replace(/\s+([,.;:!?])/g, "$1").trim();
}

function buildLines(items: PositionedTextItem[]): PdfLine[] {
  const sorted = [...items]
    .filter((item) => item.text.trim().length > 0)
    .sort((left, right) => {
      if (left.page !== right.page) {
        return left.page - right.page;
      }

      if (Math.abs(left.y - right.y) > 2) {
        return right.y - left.y;
      }

      return left.x - right.x;
    });

  const rows: PositionedTextItem[][] = [];

  for (const item of sorted) {
    const currentRow = rows[rows.length - 1];
    const previousItem = currentRow?.[0];

    if (
      !currentRow ||
      !previousItem ||
      previousItem.page !== item.page ||
      Math.abs(previousItem.y - item.y) > Math.max(3, Math.min(previousItem.height, item.height) * 0.55)
    ) {
      rows.push([item]);
      continue;
    }

    currentRow.push(item);
  }

  return rows
    .map((row) => {
      const fontSize = median(row.map((item) => item.height));
      const leftIndent = Math.min(...row.map((item) => item.x));
      const text = normalizeLineText(row);

      return {
        page: row[0]!.page,
        text,
        y: row[0]!.y,
        fontSize,
        leftIndent
      };
    })
    .filter((line) => line.text.length > 0);
}

export function buildPdfLayoutBlocks(items: PositionedTextItem[]): PdfLayoutBlock[] {
  const lines = buildLines(items);

  if (lines.length === 0) {
    return [];
  }

  const bodyMedian = median(lines.map((line) => line.fontSize)) || 12;
  const blocks: PdfLayoutBlock[] = [];
  let currentBlock: PdfLayoutBlock | null = null;
  let previousLine: PdfLine | null = null;

  for (const line of lines) {
    const isHeading =
      line.fontSize >= bodyMedian * 1.45 &&
      line.text.length <= 90 &&
      line.text.split(/\s+/).length <= 10;
    const startsNewPage = previousLine !== null && previousLine.page !== line.page;
    const verticalGap = previousLine ? previousLine.y - line.y : 0;
    const paragraphBreak =
      !previousLine ||
      startsNewPage ||
      verticalGap > Math.max(line.fontSize, previousLine.fontSize) * 1.8 ||
      isHeading ||
      (currentBlock?.kind === "heading" && !isHeading);

    if (paragraphBreak) {
      currentBlock = {
        page: line.page,
        kind: isHeading ? "heading" : "paragraph",
        text: line.text,
        fontSize: line.fontSize,
        leftIndent: line.leftIndent
      };
      blocks.push(currentBlock);
    } else if (currentBlock) {
      currentBlock.text = `${currentBlock.text} ${line.text}`.replace(/\s+/g, " ").trim();
      currentBlock.fontSize = Math.max(currentBlock.fontSize, line.fontSize);
      currentBlock.leftIndent = Math.min(currentBlock.leftIndent, line.leftIndent);
    }

    previousLine = line;
  }

  return blocks;
}
