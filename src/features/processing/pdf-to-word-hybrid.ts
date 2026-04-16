import { execFile } from "node:child_process";
import { access, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import {
  AlignmentType,
  Document,
  HeadingLevel,
  HorizontalPositionRelativeFrom,
  ImageRun,
  PageOrientation,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  TextWrappingType,
  VerticalPositionRelativeFrom,
  WidthType
} from "docx";

import type { LocaleCode } from "../i18n/types";
import type { ToolExecutionArtifact, ToolExecutionWarning } from "../tools/types";
import type { PositionedTextItem } from "./pdf-layout";

const execFileAsync = promisify(execFile);
const PDFTOPPM_CANDIDATES = [
  process.env.PDFTOPPM_PATH,
  process.env.PDFTOCAIRO_PATH,
  "/opt/homebrew/bin/pdftoppm",
  "/usr/local/bin/pdftoppm",
  "/usr/bin/pdftoppm"
].filter((value): value is string => Boolean(value));
const TESSERACT_CANDIDATES = [
  process.env.TESSERACT_PATH,
  "/opt/homebrew/bin/tesseract",
  "/usr/local/bin/tesseract",
  "/usr/bin/tesseract"
].filter((value): value is string => Boolean(value));
const EXEC_TIMEOUT_MS = 180_000;
const RASTER_DPI = 144;
const PDF_POINTS_TO_DXA = 20;
const PDF_POINTS_TO_PX = 96 / 72;

export type PdfToWordPageStrategy = "structured" | "fidelity-fallback";

export type PdfPageAnalysis = {
  pageNumber: number;
  width: number;
  height: number;
  textCoverage: number;
  hasMultipleColumns: boolean;
  hasRotatedText: boolean;
  imageCoverage: number;
  hasDominantVectorGraphics: boolean;
  tableComplexity: "none" | "simple" | "complex";
  textLineCount: number;
};

type HybridPdfTextBlock = {
  kind: "heading" | "paragraph";
  text: string;
  fontSize: number;
  leftIndent: number;
  topOffset: number;
};

type HybridPdfTableBlock = {
  kind: "table";
  rows: string[][];
  topOffset: number;
  leftIndent: number;
  columnAnchors: number[];
};

export type HybridPdfBlock = HybridPdfTextBlock | HybridPdfTableBlock;

export type HybridPdfToWordPage = {
  pageNumber: number;
  strategy: PdfToWordPageStrategy;
  ocrApplied: boolean;
  width: number;
  height: number;
  blocks?: HybridPdfBlock[];
  imageBytes?: Uint8Array;
  hiddenText?: string;
};

export type PdfToWordPageSummary = Pick<HybridPdfToWordPage, "pageNumber" | "strategy" | "ocrApplied">;

export type PdfToWordHybridResult = {
  artifact: ToolExecutionArtifact;
  warnings: ToolExecutionWarning[];
  pages: PdfToWordPageSummary[];
};

type PdfLine = {
  page: number;
  text: string;
  y: number;
  fontSize: number;
  leftIndent: number;
  parts: PositionedTextItem[];
};

type RuntimeDependencies = {
  pdftoppmPath: string;
  tesseractPath: string;
};

type PageInspection = PdfPageAnalysis & {
  items: PositionedTextItem[];
};

type PdfJsModule = typeof import("pdfjs-dist/legacy/build/pdf.mjs");

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const output = new Uint8Array(bytes.byteLength);
  output.set(bytes);
  return output.buffer;
}

function getStandardFontDataUrl(): string {
  return pathToFileURL(join(process.cwd(), "node_modules/pdfjs-dist/standard_fonts/")).toString();
}

function sanitizeOutputName(name: string) {
  return name.replace(/[\\/:*?"<>|]/g, "-").trim() || "converted-document.pdf";
}

function getDocxOutputName(name: string) {
  const safeName = sanitizeOutputName(name);
  const extension = extname(safeName);

  return `${basename(safeName, extension)}.docx`;
}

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

function normalizeText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function normalizeLineText(parts: PositionedTextItem[]): string {
  const sorted = [...parts].sort((left, right) => left.x - right.x);
  const tokens: string[] = [];

  for (const [index, part] of sorted.entries()) {
    const text = normalizeText(part.text);

    if (!text) {
      continue;
    }

    if (tokens.length === 0) {
      tokens.push(text);
      continue;
    }

    const previous = sorted[index - 1];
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
    .map((row) => ({
      page: row[0]!.page,
      text: normalizeLineText(row),
      y: row[0]!.y,
      fontSize: median(row.map((item) => item.height)),
      leftIndent: Math.min(...row.map((item) => item.x)),
      parts: [...row].sort((left, right) => left.x - right.x)
    }))
    .filter((line) => line.text.length > 0);
}

function clusterAnchors(xs: number[], tolerance = 16): number[] {
  const sorted = [...xs].sort((left, right) => left - right);
  const anchors: number[] = [];

  for (const x of sorted) {
    const existingIndex = anchors.findIndex((anchor) => Math.abs(anchor - x) <= tolerance);

    if (existingIndex >= 0) {
      anchors[existingIndex] = (anchors[existingIndex]! + x) / 2;
    } else {
      anchors.push(x);
    }
  }

  return anchors;
}

function detectSimpleTable(lines: PdfLine[]): HybridPdfTableBlock | null {
  const rowCandidates = lines.filter((line) => line.parts.length >= 2 && line.parts.length <= 4);

  if (rowCandidates.length < 3) {
    return null;
  }

  const anchorCandidates = rowCandidates.flatMap((line) => line.parts.map((part) => part.x));
  const anchors = clusterAnchors(anchorCandidates);

  if (anchors.length < 2 || anchors.length > 4) {
    return null;
  }

  const rows = rowCandidates.map((line) => {
    const cells = new Array(anchors.length).fill("");

    for (const part of line.parts) {
      const anchorIndex = anchors.findIndex((anchor) => Math.abs(anchor - part.x) <= 18);

      if (anchorIndex >= 0) {
        cells[anchorIndex] = cells[anchorIndex]
          ? `${cells[anchorIndex]} ${normalizeText(part.text)}`
          : normalizeText(part.text);
      }
    }

    return cells.map((cell) => cell.trim());
  });

  const filledRows = rows.filter((row) => row.filter(Boolean).length >= 2);

  if (filledRows.length < 3) {
    return null;
  }

  const consistency = filledRows.filter((row) => row.filter(Boolean).length === anchors.length).length / filledRows.length;

  if (consistency < 0.7) {
    return null;
  }

  return {
    kind: "table",
    rows: filledRows,
    topOffset: Math.max(0, 792 - rowCandidates[0]!.y),
    leftIndent: Math.min(...anchors),
    columnAnchors: anchors
  };
}

function detectTableComplexity(lines: PdfLine[]): PdfPageAnalysis["tableComplexity"] {
  const simpleTable = detectSimpleTable(lines);

  if (simpleTable) {
    return "simple";
  }

  const denseRows = lines.filter((line) => line.parts.length >= 4);

  if (denseRows.length >= 3) {
    return "complex";
  }

  return "none";
}

function detectMultipleColumns(items: PositionedTextItem[], pageWidth: number, tableComplexity: PdfPageAnalysis["tableComplexity"]) {
  if (tableComplexity !== "none" || items.length < 12) {
    return false;
  }

  const leftItems = items.filter((item) => item.x < pageWidth * 0.42);
  const rightItems = items.filter((item) => item.x > pageWidth * 0.58);

  if (leftItems.length < 4 || rightItems.length < 4) {
    return false;
  }

  const leftBands = new Set(leftItems.map((item) => Math.round(item.y / 18)));
  const rightBands = new Set(rightItems.map((item) => Math.round(item.y / 18)));
  let overlaps = 0;

  for (const band of leftBands) {
    if (rightBands.has(band)) {
      overlaps += 1;
    }
  }

  return overlaps >= 3;
}

function buildTextBlocks(items: PositionedTextItem[], pageHeight: number): HybridPdfTextBlock[] {
  const lines = buildLines(items);

  if (lines.length === 0) {
    return [];
  }

  const bodyMedian = median(lines.map((line) => line.fontSize)) || 12;
  const blocks: HybridPdfTextBlock[] = [];
  let currentBlock: HybridPdfTextBlock | null = null;
  let previousLine: PdfLine | null = null;

  for (const line of lines) {
    const isHeading =
      line.fontSize >= bodyMedian * 1.45 &&
      line.text.length <= 90 &&
      line.text.split(/\s+/).length <= 10;
    const verticalGap = previousLine ? previousLine.y - line.y : 0;
    const paragraphBreak =
      !previousLine ||
      verticalGap > Math.max(line.fontSize, previousLine.fontSize) * 1.8 ||
      isHeading ||
      (currentBlock?.kind === "heading" && !isHeading);

    if (paragraphBreak) {
      currentBlock = {
        kind: isHeading ? "heading" : "paragraph",
        text: line.text,
        fontSize: line.fontSize,
        leftIndent: line.leftIndent,
        topOffset: Math.max(0, pageHeight - line.y)
      };
      blocks.push(currentBlock);
    } else if (currentBlock) {
      currentBlock.text = `${currentBlock.text} ${line.text}`.replace(/\s+/g, " ").trim();
      currentBlock.fontSize = Math.max(currentBlock.fontSize, line.fontSize);
    }

    previousLine = line;
  }

  return blocks;
}

export function classifyPdfPage(analysis: PdfPageAnalysis): PdfToWordPageStrategy {
  const isScanned = analysis.textLineCount === 0 || (analysis.textCoverage < 0.03 && analysis.imageCoverage > 0.25);

  if (isScanned) {
    return "fidelity-fallback";
  }

  if (analysis.hasMultipleColumns || analysis.hasRotatedText) {
    return "fidelity-fallback";
  }

  if (analysis.imageCoverage >= 0.55 || analysis.hasDominantVectorGraphics) {
    return "fidelity-fallback";
  }

  if (analysis.tableComplexity === "complex") {
    return "fidelity-fallback";
  }

  return "structured";
}

async function pathExists(path: string) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function findAvailablePath(candidates: string[]) {
  for (const candidate of candidates) {
    if (await pathExists(candidate)) {
      return candidate;
    }
  }

  return null;
}

async function resolveRuntimeDependencies(): Promise<RuntimeDependencies> {
  const [pdftoppmPath, tesseractPath] = await Promise.all([
    findAvailablePath(PDFTOPPM_CANDIDATES),
    findAvailablePath(TESSERACT_CANDIDATES)
  ]);

  if (!pdftoppmPath || !tesseractPath) {
    throw new Error(
      "High-fidelity PDF-to-Word conversion requires both Poppler pdftoppm and Tesseract on this machine."
    );
  }

  return {
    pdftoppmPath,
    tesseractPath
  };
}

async function loadPdfDocument(file: File) {
  const [pdfjs, pdfjsWorker] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.mjs")
  ]);
  const data = new Uint8Array(await file.arrayBuffer());

  (
    globalThis as typeof globalThis & {
      pdfjsWorker?: {
        WorkerMessageHandler: unknown;
      };
    }
  ).pdfjsWorker = {
    WorkerMessageHandler: pdfjsWorker.WorkerMessageHandler
  };

  const document = await pdfjs.getDocument({
    data,
    standardFontDataUrl: getStandardFontDataUrl()
  }).promise;

  return { pdfjs, document };
}

async function inspectPdfPage(
  pdfjs: PdfJsModule,
  document: Awaited<ReturnType<typeof loadPdfDocument>>["document"],
  pageNumber: number
): Promise<PageInspection> {
  const page = await document.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const operatorList = await page.getOperatorList();
  const items: PositionedTextItem[] = [];
  let textArea = 0;
  let hasRotatedText = false;

  for (const item of content.items) {
    if (!("str" in item) || !("transform" in item)) {
      continue;
    }

    const text = item.str.trim();

    if (!text) {
      continue;
    }

    const transform = item.transform as number[];
    const height = typeof item.height === "number" && item.height > 0
      ? item.height
      : Math.abs(transform[3] ?? 0);
    const width = typeof item.width === "number" ? item.width : 0;
    const rotation = Math.abs(Math.round((Math.atan2(transform[1] ?? 0, transform[0] ?? 1) * 180) / Math.PI));

    if (rotation > 10 && rotation !== 180) {
      hasRotatedText = true;
    }

    textArea += Math.max(0, width * height);
    items.push({
      page: pageNumber,
      text,
      x: transform[4] ?? 0,
      y: transform[5] ?? 0,
      width,
      height
    });
  }

  const lines = buildLines(items);
  const tableComplexity = detectTableComplexity(lines);
  const imageOps = operatorList.fnArray.filter((fn) => [
    pdfjs.OPS.paintImageXObject,
    pdfjs.OPS.paintInlineImageXObject,
    pdfjs.OPS.paintXObject
  ].includes(fn)).length;
  const vectorOps = operatorList.fnArray.filter((fn) => [
    pdfjs.OPS.constructPath,
    pdfjs.OPS.stroke,
    pdfjs.OPS.closeStroke,
    pdfjs.OPS.fill,
    pdfjs.OPS.eoFill
  ].includes(fn)).length;
  const pageArea = Math.max(1, viewport.width * viewport.height);
  const textCoverage = Math.min(1, textArea / pageArea);
  const imageCoverage = imageOps === 0
    ? 0
    : Math.min(0.95, Math.max(textCoverage < 0.04 ? 0.78 : 0.18, imageOps * 0.22));

  return {
    pageNumber,
    width: viewport.width,
    height: viewport.height,
    items,
    textCoverage,
    hasMultipleColumns: detectMultipleColumns(items, viewport.width, tableComplexity),
    hasRotatedText,
    imageCoverage,
    hasDominantVectorGraphics: vectorOps >= 18 && textCoverage < 0.08,
    tableComplexity,
    textLineCount: lines.length
  };
}

function buildStructuredBlocks(inspection: PageInspection): HybridPdfBlock[] {
  const lines = buildLines(inspection.items);
  const simpleTable = detectSimpleTable(lines);

  if (simpleTable && simpleTable.rows.length >= 3) {
    return [simpleTable];
  }

  return buildTextBlocks(inspection.items, inspection.height);
}

async function rasterizePdfPage(
  runtime: RuntimeDependencies,
  inputPath: string,
  pageNumber: number,
  outputPrefix: string
) {
  await execFileAsync(
    runtime.pdftoppmPath,
    [
      "-png",
      "-r",
      String(RASTER_DPI),
      "-f",
      String(pageNumber),
      "-l",
      String(pageNumber),
      inputPath,
      outputPrefix
    ],
    {
      timeout: EXEC_TIMEOUT_MS
    }
  );

  return resolveRasterizedPagePath(outputPrefix, pageNumber);
}

export async function resolveRasterizedPagePath(outputPrefix: string, pageNumber: number) {
  const directory = dirname(outputPrefix);
  const prefixName = basename(outputPrefix);
  const entries = await readdir(directory);
  const matches = entries
    .map((entry) => {
      const match = entry.match(new RegExp(`^${prefixName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}-([0-9]+)\\.png$`));

      if (!match) {
        return null;
      }

      return {
        entry,
        numericSuffix: Number.parseInt(match[1] ?? "", 10)
      };
    })
    .filter((value): value is { entry: string; numericSuffix: number } => Boolean(value))
    .filter((value) => value.numericSuffix === pageNumber)
    .sort((left, right) => left.entry.localeCompare(right.entry));

  if (matches.length === 0) {
    throw new Error(`Poppler did not produce a rasterized image for page ${pageNumber}.`);
  }

  return join(directory, matches[0]!.entry);
}

async function runOcr(runtime: RuntimeDependencies, imagePath: string, locale: LocaleCode) {
  const language = locale === "zh" ? "chi_sim" : "eng";
  const { stdout } = await execFileAsync(
    runtime.tesseractPath,
    [imagePath, "stdout", "-l", language, "--psm", "1"],
    {
      timeout: EXEC_TIMEOUT_MS,
      maxBuffer: 10 * 1024 * 1024
    }
  );

  return stdout.replace(/\s+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function toDocxPageSize(width: number, height: number) {
  const shortEdge = Math.round(Math.min(width, height) * PDF_POINTS_TO_DXA);
  const longEdge = Math.round(Math.max(width, height) * PDF_POINTS_TO_DXA);

  return {
    width: shortEdge,
    height: longEdge,
    orientation: width > height ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT
  };
}

function buildStructuredChildren(page: HybridPdfToWordPage) {
  const blocks = page.blocks ?? [];
  const children: Array<Paragraph | Table> = [];
  let previousBottom = 0;

  for (const block of blocks) {
    if (block.kind === "table") {
      const pageWidthDxa = Math.round(page.width * PDF_POINTS_TO_DXA);
      const usableWidth = Math.max(pageWidthDxa - Math.round(block.leftIndent * PDF_POINTS_TO_DXA), 1440);
      const columnWidth = Math.max(Math.floor(usableWidth / Math.max(1, block.rows[0]?.length ?? 1)), 900);

      children.push(
        new Table({
          width: { size: usableWidth, type: WidthType.DXA },
          columnWidths: new Array(block.rows[0]?.length ?? 1).fill(columnWidth),
          rows: block.rows.map((row) => new TableRow({
            children: row.map((cell) => new TableCell({
              width: { size: columnWidth, type: WidthType.DXA },
              children: [new Paragraph({ children: [new TextRun(cell || " ")] })]
            }))
          }))
        })
      );
      previousBottom = block.topOffset + 72;
      continue;
    }

    const spacingBefore = Math.max(
      0,
      Math.round((children.length === 0 ? block.topOffset : block.topOffset - previousBottom) * PDF_POINTS_TO_DXA)
    );
    const lineSpacing = Math.max(240, Math.round(block.fontSize * 24));

    children.push(
      new Paragraph({
        heading: block.kind === "heading"
          ? (block.fontSize >= 22 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2)
          : undefined,
        alignment: AlignmentType.LEFT,
        spacing: {
          before: spacingBefore,
          after: block.kind === "heading" ? 120 : 80,
          line: lineSpacing
        },
        indent: {
          left: Math.max(0, Math.round(block.leftIndent * PDF_POINTS_TO_DXA))
        },
        children: [
          new TextRun({
            text: block.text,
            bold: block.kind === "heading",
            size: Math.max(20, Math.round(block.fontSize * 2))
          })
        ]
      })
    );
    previousBottom = block.topOffset + block.fontSize * 1.6;
  }

  return children.length > 0
    ? children
    : [new Paragraph({ children: [new TextRun(" ")] })];
}

function buildFallbackChildren(page: HybridPdfToWordPage) {
  if (!page.imageBytes) {
    throw new Error(`Fallback page ${page.pageNumber} is missing rasterized image data.`);
  }

  const imageWidth = Math.round(page.width * PDF_POINTS_TO_PX);
  const imageHeight = Math.round(page.height * PDF_POINTS_TO_PX);
  const floatingImage = new ImageRun({
    type: "png",
    data: Buffer.from(page.imageBytes),
    transformation: {
      width: imageWidth,
      height: imageHeight
    },
    floating: {
      horizontalPosition: {
        relative: HorizontalPositionRelativeFrom.PAGE,
        offset: 0
      },
      verticalPosition: {
        relative: VerticalPositionRelativeFrom.PAGE,
        offset: 0
      },
      wrap: {
        type: TextWrappingType.NONE
      }
    }
  });

  return [
    new Paragraph({
      spacing: { before: 0, after: 0, line: 1 },
      children: [floatingImage]
    }),
    new Paragraph({
      spacing: { before: 0, after: 0, line: 1 },
      children: page.hiddenText?.trim()
        ? [
            new TextRun({
              text: page.hiddenText,
              vanish: true,
              size: 2
            })
          ]
        : [new TextRun(" ")]
    })
  ];
}

export async function buildPdfToWordHybridArtifact(
  sourceName: string,
  pages: HybridPdfToWordPage[]
): Promise<ToolExecutionArtifact> {
  const document = new Document({
    sections: pages.map((page) => {
      const pageSize = toDocxPageSize(page.width, page.height);

      return {
        properties: {
          page: {
            size: pageSize,
            margin: {
              top: 0,
              right: 0,
              bottom: 0,
              left: 0
            }
          }
        },
        children: page.strategy === "structured"
          ? buildStructuredChildren(page)
          : buildFallbackChildren(page)
      };
    })
  });
  const buffer = await Packer.toBuffer(document);

  return {
    filename: getDocxOutputName(sourceName),
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    bytes: toArrayBuffer(new Uint8Array(buffer))
  };
}

export async function convertPdfToWordHybrid(files: File[], locale: LocaleCode): Promise<PdfToWordHybridResult> {
  const source = files[0];

  if (!source) {
    throw new Error("Please add a PDF file before converting.");
  }

  const { pdfjs, document } = await loadPdfDocument(source);
  const inspections: PageInspection[] = [];

  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    inspections.push(await inspectPdfPage(pdfjs, document, pageNumber));
  }

  const needsFallback = inspections.some((inspection) => classifyPdfPage(inspection) === "fidelity-fallback");
  const runtime = needsFallback ? await resolveRuntimeDependencies() : null;
  const workingDirectory = needsFallback ? await mkdtemp(join(tmpdir(), "pdf-to-word-hybrid-")) : null;
  const warnings: ToolExecutionWarning[] = [];

  try {
    const inputPath = workingDirectory
      ? join(workingDirectory, sanitizeOutputName(source.name || "document.pdf"))
      : null;

    if (inputPath) {
      await writeFile(inputPath, new Uint8Array(await source.arrayBuffer()));
    }

    const pages: HybridPdfToWordPage[] = [];

    for (const inspection of inspections) {
      const strategy = classifyPdfPage(inspection);

      if (strategy === "structured") {
        pages.push({
          pageNumber: inspection.pageNumber,
          strategy,
          ocrApplied: false,
          width: inspection.width,
          height: inspection.height,
          blocks: buildStructuredBlocks(inspection)
        });
        continue;
      }

      if (!runtime || !workingDirectory || !inputPath) {
        throw new Error("High-fidelity fallback pages require native rasterization and OCR support.");
      }

      const outputPrefix = join(workingDirectory, `page-${inspection.pageNumber}`);
      const imagePath = await rasterizePdfPage(runtime, inputPath, inspection.pageNumber, outputPrefix);
      const [imageBytes, hiddenText] = await Promise.all([
        readFile(imagePath),
        runOcr(runtime, imagePath, locale)
      ]);

      warnings.push({
        code: "fidelity-fallback",
        message: `Page ${inspection.pageNumber} was preserved as a full-page image for layout fidelity.`
      });
      warnings.push({
        code: "ocr-applied",
        message: `Page ${inspection.pageNumber} used OCR to add searchable hidden text.`
      });

      pages.push({
        pageNumber: inspection.pageNumber,
        strategy,
        ocrApplied: true,
        width: inspection.width,
        height: inspection.height,
        imageBytes: new Uint8Array(imageBytes),
        hiddenText
      });
    }

    return {
      artifact: await buildPdfToWordHybridArtifact(source.name, pages),
      warnings,
      pages: pages.map((page) => ({
        pageNumber: page.pageNumber,
        strategy: page.strategy,
        ocrApplied: page.ocrApplied
      }))
    };
  } finally {
    if (workingDirectory) {
      await rm(workingDirectory, { recursive: true, force: true });
    }
  }
}
