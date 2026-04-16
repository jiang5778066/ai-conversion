import JSZip from "jszip";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

import { getToolBySlug } from "../tools/catalog";
import {
  createSignatureAnnotation,
  formatDateValue,
  getAnnotationDisplayText,
  mapAnnotationToPdfRect,
  type PdfAnnotation,
  type PdfFontFamily
} from "../sign-pdf/annotations";
import type { ToolExecutionArtifact, ToolExecutionResult } from "../tools/types";
import {
  processPdfWithOcr,
  type OcrLanguageId,
  type OcrProgress
} from "./browser-ocr";

export type LocalOptions = {
  annotations?: PdfAnnotation[];
  signatureImageDataUrl?: string;
  signaturePlacement?: {
    pageNumber: number;
    xRatio: number;
    yRatio: number;
    widthRatio: number;
  };
  ocrLanguage?: OcrLanguageId;
  ocrPageSelection?: string;
  onOcrProgress?: (progress: OcrProgress) => void;
};

function ensureFiles(files: File[], minCount = 1): void {
  if (files.length < minCount) {
    throw new Error(`Please add at least ${minCount} file(s) to continue.`);
  }
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const output = new Uint8Array(bytes.byteLength);
  output.set(bytes);
  return output.buffer;
}

async function fileToBytes(file: File): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer());
}

async function mergePdf(files: File[]): Promise<ToolExecutionArtifact[]> {
  ensureFiles(files, 2);
  const target = await PDFDocument.create();

  for (const file of files) {
    const source = await PDFDocument.load(await file.arrayBuffer());
    const pages = await target.copyPages(source, source.getPageIndices());
    pages.forEach((page) => target.addPage(page));
  }

  return [
    {
      filename: "merged-document.pdf",
      mimeType: "application/pdf",
      bytes: toArrayBuffer(await target.save())
    }
  ];
}

async function splitPdf(files: File[]): Promise<ToolExecutionArtifact[]> {
  ensureFiles(files, 1);
  const source = await PDFDocument.load(await files[0].arrayBuffer());
  const zip = new JSZip();

  for (const [pageIndex] of source.getPages().entries()) {
    const target = await PDFDocument.create();
    const [page] = await target.copyPages(source, [pageIndex]);
    target.addPage(page);
    zip.file(`page-${pageIndex + 1}.pdf`, await target.save());
  }

  return [
    {
      filename: "split-pages.zip",
      mimeType: "application/zip",
      bytes: toArrayBuffer(await zip.generateAsync({ type: "uint8array" }))
    }
  ];
}

async function imagesToPdf(files: File[]): Promise<ToolExecutionArtifact[]> {
  ensureFiles(files, 1);
  const document = await PDFDocument.create();

  for (const file of files) {
    const imageBytes = await file.arrayBuffer();
    const image = file.type === "image/png"
      ? await document.embedPng(imageBytes)
      : await document.embedJpg(imageBytes);
    const page = document.addPage([image.width, image.height]);
    page.drawImage(image, {
      x: 0,
      y: 0,
      width: image.width,
      height: image.height
    });
  }

  return [
    {
      filename: "images-to-pdf.pdf",
      mimeType: "application/pdf",
      bytes: toArrayBuffer(await document.save())
    }
  ];
}

function decodeDataUrl(dataUrl: string): Uint8Array {
  const matches = dataUrl.match(/^data:(.+);base64,(.+)$/);

  if (!matches?.[2]) {
    throw new Error("The signature image could not be decoded.");
  }

  const binary = atob(matches[2]);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function normalizeHexColor(value: string): [number, number, number] {
  const cleaned = value.trim().replace("#", "");
  const normalized = cleaned.length === 3
    ? cleaned.split("").map((part) => `${part}${part}`).join("")
    : cleaned;

  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return [0.1, 0.1, 0.1];
  }

  return [
    Number.parseInt(normalized.slice(0, 2), 16) / 255,
    Number.parseInt(normalized.slice(2, 4), 16) / 255,
    Number.parseInt(normalized.slice(4, 6), 16) / 255
  ];
}

function toPdfFont(fontFamily: PdfFontFamily): StandardFonts {
  switch (fontFamily) {
    case "serif":
      return StandardFonts.TimesRoman;
    case "mono":
      return StandardFonts.Courier;
    case "sans":
    default:
      return StandardFonts.Helvetica;
  }
}

async function signPdf(files: File[], annotations?: PdfAnnotation[]): Promise<ToolExecutionArtifact[]> {
  ensureFiles(files, 1);

  if (!annotations || annotations.length === 0) {
    throw new Error("Add at least one signature, text, or date before exporting.");
  }

  const document = await PDFDocument.load(await files[0].arrayBuffer());
  const embeddedFonts = new Map<PdfFontFamily, Awaited<ReturnType<typeof document.embedFont>>>();

  async function getFont(fontFamily: PdfFontFamily) {
    const cached = embeddedFonts.get(fontFamily);

    if (cached) {
      return cached;
    }

    const font = await document.embedFont(toPdfFont(fontFamily));
    embeddedFonts.set(fontFamily, font);
    return font;
  }

  for (const annotation of annotations) {
    if (annotation.pageNumber < 1 || annotation.pageNumber > document.getPageCount()) {
      continue;
    }

    const page = document.getPage(annotation.pageNumber - 1);
    const rect = mapAnnotationToPdfRect(annotation, {
      pageWidth: page.getWidth(),
      pageHeight: page.getHeight()
    });

    if (annotation.kind === "signature") {
      const image = await document.embedPng(decodeDataUrl(annotation.dataUrl));
      page.drawImage(image, rect);
      continue;
    }

    const [red, green, blue] = normalizeHexColor(annotation.color);
    const font = await getFont(annotation.fontFamily);
    const text = annotation.kind === "date"
      ? formatDateValue(annotation.dateValue, annotation.dateFormat)
      : getAnnotationDisplayText(annotation);
    const size = clamp(annotation.fontSize, 10, Math.max(12, rect.height - 4));
    const textY = rect.y + Math.max(2, rect.height - size - 2);

    page.drawText(text, {
      x: rect.x,
      y: textY,
      maxWidth: rect.width,
      size,
      font,
      color: rgb(red, green, blue)
    });
  }

  return [
    {
      filename: "signed-document.pdf",
      mimeType: "application/pdf",
      bytes: toArrayBuffer(await document.save())
    }
  ];
}

function buildCompatibilityAnnotations(options: LocalOptions): PdfAnnotation[] | undefined {
  if (options.annotations && options.annotations.length > 0) {
    return options.annotations;
  }

  if (!options.signatureImageDataUrl?.trim()) {
    return undefined;
  }

  return [
    createSignatureAnnotation({
      pageNumber: options.signaturePlacement?.pageNumber ?? 1,
      xRatio: options.signaturePlacement?.xRatio ?? 0.14,
      yRatio: options.signaturePlacement?.yRatio ?? 0.18,
      dataUrl: options.signatureImageDataUrl
    })
  ];
}

async function createLocalPreview(slug: string, files: File[]): Promise<ToolExecutionArtifact[]> {
  const encoder = new TextEncoder();
  const body = [
    `Tool: ${slug}`,
    `Files: ${files.map((file) => file.name).join(", ")}`,
    "This launch build uses a local preview artifact for this workflow."
  ].join("\n");

  return [
    {
      filename: `${slug}-preview.txt`,
      mimeType: "text/plain",
      bytes: toArrayBuffer(encoder.encode(body))
    }
  ];
}

async function ocrPdf(files: File[], options: LocalOptions): Promise<{
  artifacts: ToolExecutionArtifact[];
  warnings: ToolExecutionResult["warnings"];
}> {
  ensureFiles(files, 1);

  const file = files[0];

  if (!file) {
    throw new Error("Please add a PDF file before running OCR.");
  }

  const result = await processPdfWithOcr(file, {
    pageSelection: options.ocrPageSelection,
    language: options.ocrLanguage ?? "eng",
    onProgress: options.onOcrProgress
  });

  return {
    artifacts: [result.artifact],
    warnings: result.warnings
  };
}

export async function runLocalTool(
  toolSlug: string,
  files: File[],
  options: LocalOptions = {}
): Promise<ToolExecutionResult> {
  const tool = getToolBySlug(toolSlug);

  let artifacts: ToolExecutionArtifact[];
  let warnings: ToolExecutionResult["warnings"] = [];

  switch (toolSlug) {
    case "merge-pdf":
      artifacts = await mergePdf(files);
      break;
    case "split-pdf":
      artifacts = await splitPdf(files);
      break;
    case "jpg-to-pdf":
      artifacts = await imagesToPdf(files);
      break;
    case "sign-pdf":
      artifacts = await signPdf(files, buildCompatibilityAnnotations(options));
      break;
    case "ocr-pdf": {
      const ocrResult = await ocrPdf(files, options);
      artifacts = ocrResult.artifacts;
      warnings = ocrResult.warnings;
      break;
    }
    default:
      artifacts = await createLocalPreview(toolSlug, files);
      break;
  }

  return {
    status: "success",
    message: `${tool.copy.en.title} completed in your browser.`,
    artifacts,
    followUpActionIds: tool.aiActions,
    warnings,
    usedServerAssist: false
  };
}

export function buildServerArtifact(text: string, filename: string): ToolExecutionArtifact {
  return {
    filename,
    mimeType: "text/plain",
    bytes: toArrayBuffer(new TextEncoder().encode(text))
  };
}

export async function readFirstFileSnippet(file: File): Promise<string> {
  const bytes = await fileToBytes(file);
  const slice = bytes.slice(0, 120);
  return Array.from(slice)
    .map((value) => value.toString(16).padStart(2, "0"))
    .join(" ");
}
