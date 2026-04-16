import type { LocaleCode } from "../i18n/types";
import { buildPdfLayoutBlocks, type PositionedTextItem } from "./pdf-layout";
import { parsePdfPageSelection } from "./pdf-page-selection";
import type { ToolExecutionArtifact, ToolExecutionWarning } from "../tools/types";

export type OcrLanguageId = "eng" | "chi_sim" | "eng+chi_sim";

export type OcrProgress = {
  currentPage: number;
  message: string;
  progress: number;
  stage: "preparing" | "extracting" | "ocr" | "complete";
  totalPages: number;
};

export type OcrPageResult = {
  pageNumber: number;
  source: "pdf-text" | "ocr";
  text: string;
  warning?: string;
};

type ProcessPdfWithOcrOptions = {
  language: OcrLanguageId;
  onProgress?: (progress: OcrProgress) => void;
  pageSelection?: string;
};

type ProcessPdfWithOcrResult = {
  artifact: ToolExecutionArtifact;
  warnings: ToolExecutionWarning[];
};

const TESSERACT_VERSION = "7.0.0";
const TESSERACT_WORKER_PATH = `https://cdn.jsdelivr.net/npm/tesseract.js@v${TESSERACT_VERSION}/dist/worker.min.js`;
const TESSERACT_CORE_PATH = `https://cdn.jsdelivr.net/npm/tesseract.js-core@v${TESSERACT_VERSION}`;
const OCR_RENDER_SCALE = 2;

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const output = new Uint8Array(bytes.byteLength);
  output.set(bytes);
  return output.buffer;
}

function normalizeText(text: string): string {
  return text.replace(/\s+\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/[ \t]{2,}/g, " ").trim();
}

function hasMeaningfulText(text: string): boolean {
  return normalizeText(text).replace(/\s+/g, "").length >= 8;
}

function extractPageText(items: PositionedTextItem[]): string {
  const blocks = buildPdfLayoutBlocks(items);

  if (blocks.length === 0) {
    return "";
  }

  return normalizeText(blocks.map((block) => block.text).join("\n\n"));
}

async function loadPdfDocument(file: File) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const data = new Uint8Array(await file.arrayBuffer());

  return pdfjs.getDocument({ data }).promise;
}

async function extractPageItems(document: Awaited<ReturnType<typeof loadPdfDocument>>, pageNumber: number) {
  const page = await document.getPage(pageNumber);
  const content = await page.getTextContent();
  const items: PositionedTextItem[] = [];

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

    items.push({
      page: pageNumber,
      text,
      x: transform[4] ?? 0,
      y: transform[5] ?? 0,
      width: typeof item.width === "number" ? item.width : 0,
      height
    });
  }

  return items;
}

async function renderPdfPageToCanvas(
  pdfDocument: Awaited<ReturnType<typeof loadPdfDocument>>,
  pageNumber: number
): Promise<HTMLCanvasElement> {
  const page = await pdfDocument.getPage(pageNumber);
  const viewport = page.getViewport({ scale: OCR_RENDER_SCALE });
  const canvas = window.document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Your browser could not create a canvas context for OCR.");
  }

  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);

  await page.render({
    canvas,
    canvasContext: context,
    viewport
  }).promise;

  return canvas;
}

function reportProgress(
  onProgress: ProcessPdfWithOcrOptions["onProgress"],
  progress: OcrProgress
) {
  onProgress?.(progress);
}

export function getDefaultOcrLanguage(locale: LocaleCode): OcrLanguageId {
  return locale === "zh" ? "chi_sim" : "eng";
}

export function getOcrLanguageDisplayLabel(language: OcrLanguageId): string {
  switch (language) {
    case "chi_sim":
      return "简体中文";
    case "eng+chi_sim":
      return "English + 简体中文";
    case "eng":
    default:
      return "English";
  }
}

export function summarizeOcrWarnings(results: Array<Pick<OcrPageResult, "pageNumber" | "warning">>): ToolExecutionWarning[] {
  return results
    .filter((result): result is Pick<OcrPageResult, "pageNumber" | "warning"> & { warning: string } => Boolean(result.warning))
    .map((result) => ({
      code: "unsupported" as const,
      message: `Page ${result.pageNumber}: ${result.warning}`
    }));
}

export async function processPdfWithOcr(
  file: File,
  options: ProcessPdfWithOcrOptions
): Promise<ProcessPdfWithOcrResult> {
  const document = await loadPdfDocument(file);
  const selectedPages = parsePdfPageSelection(options.pageSelection, document.numPages);
  const totalPages = selectedPages.length;
  const pageResults: OcrPageResult[] = [];
  let worker: Awaited<ReturnType<(typeof import("tesseract.js"))["createWorker"]>> | null = null;
  let activeOcrPage = selectedPages[0] ?? 1;

  reportProgress(options.onProgress, {
    stage: "preparing",
    currentPage: 0,
    totalPages,
    progress: 0,
    message: "Preparing local OCR workflow..."
  });

  try {
    for (const [index, pageNumber] of selectedPages.entries()) {
      reportProgress(options.onProgress, {
        stage: "extracting",
        currentPage: pageNumber,
        totalPages,
        progress: index / Math.max(1, totalPages),
        message: `Checking page ${pageNumber} for embedded text...`
      });

      const pageItems = await extractPageItems(document, pageNumber);
      const extractedText = extractPageText(pageItems);

      if (hasMeaningfulText(extractedText)) {
        pageResults.push({
          pageNumber,
          source: "pdf-text",
          text: extractedText
        });
        continue;
      }

      if (!worker) {
        const { createWorker } = await import("tesseract.js");
        worker = await createWorker(options.language, 1, {
          corePath: TESSERACT_CORE_PATH,
          workerPath: TESSERACT_WORKER_PATH,
          logger(message) {
            if (message.status === "recognizing text") {
              reportProgress(options.onProgress, {
                stage: "ocr",
                currentPage: activeOcrPage,
                totalPages,
                progress: (index + message.progress) / Math.max(1, totalPages),
                message: `Running OCR on page ${activeOcrPage}...`
              });
            }
          }
        });
      }

      activeOcrPage = pageNumber;
      reportProgress(options.onProgress, {
        stage: "ocr",
        currentPage: pageNumber,
        totalPages,
        progress: index / Math.max(1, totalPages),
        message: `Running OCR on page ${pageNumber}...`
      });

      try {
        const canvas = await renderPdfPageToCanvas(document, pageNumber);
        const recognized = await worker.recognize(canvas);
        const recognizedText = normalizeText(recognized.data.text);

        if (hasMeaningfulText(recognizedText)) {
          pageResults.push({
            pageNumber,
            source: "ocr",
            text: recognizedText
          });
        } else {
          pageResults.push({
            pageNumber,
            source: "ocr",
            text: "",
            warning: "Recognition finished but no text could be recovered."
          });
        }
      } catch {
        pageResults.push({
          pageNumber,
          source: "ocr",
          text: "",
          warning: "Recognition failed."
        });
      }
    }
  } finally {
    await worker?.terminate();
  }

  const extractedPages = pageResults.filter((result) => hasMeaningfulText(result.text));

  if (extractedPages.length === 0) {
    throw new Error("No text could be extracted from the selected pages in your browser.");
  }

  const sections = selectedPages.map((pageNumber) => {
    const result = pageResults.find((entry) => entry.pageNumber === pageNumber);

    if (!result || !hasMeaningfulText(result.text)) {
      return `Page ${pageNumber}\n\n(No text could be extracted from this page.)`;
    }

    return `Page ${pageNumber}\n\n${result.text}`;
  });

  reportProgress(options.onProgress, {
    stage: "complete",
    currentPage: totalPages,
    totalPages,
    progress: 1,
    message: "OCR complete."
  });

  const baseName = file.name.replace(/\.pdf$/i, "") || "ocr-document";
  const filenameSuffix = selectedPages.length === document.numPages
    ? "extracted-text"
    : `pages-${selectedPages.join("-")}`;

  return {
    artifact: {
      filename: `${baseName}-${filenameSuffix}.txt`,
      mimeType: "text/plain",
      bytes: toArrayBuffer(new TextEncoder().encode(sections.join("\n\n---\n\n")))
    },
    warnings: summarizeOcrWarnings(pageResults)
  };
}
