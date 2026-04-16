import { getToolBySlug } from "../tools/catalog";
import type { LocaleCode } from "../i18n/types";
import type { ToolExecutionArtifact, ToolExecutionWarning } from "../tools/types";
import { convertPdfToWordHybrid, type PdfToWordPageSummary } from "./pdf-to-word-hybrid";
import { convertWordToPdf } from "./word-to-pdf-fidelity";

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const output = new Uint8Array(bytes.byteLength);
  output.set(bytes);
  return output.buffer;
}

export type ServerToolExecutionResult = {
  artifact: ToolExecutionArtifact;
  warnings: ToolExecutionWarning[];
  pages: PdfToWordPageSummary[];
};

function createServerPreview(toolSlug: string, locale: LocaleCode, fileNames: string[]): ServerToolExecutionResult {
  const encoder = new TextEncoder();
  const tool = getToolBySlug(toolSlug);
  const body = [
    `Tool: ${tool.slug}`,
    `Locale: ${locale}`,
    `Files: ${fileNames.join(", ")}`,
    `Preview: ${tool.copy[locale].title} still uses the launch preview pipeline for this server-assisted workflow.`
  ].join("\n");

  return {
    artifact: {
      filename: `${tool.slug}-server-preview.txt`,
      mimeType: "text/plain",
      bytes: toArrayBuffer(encoder.encode(body))
    },
    warnings: [],
    pages: []
  };
}

export async function processServerTool(
  toolSlug: string,
  files: File[],
  locale: LocaleCode,
  options: {
    pageSelection?: string;
  } = {}
): Promise<ServerToolExecutionResult> {
  if (toolSlug === "pdf-to-word") {
    return convertPdfToWordHybrid(files, locale);
  }

  if (toolSlug === "word-to-pdf") {
    return {
      artifact: await convertWordToPdf(files),
      warnings: [],
      pages: []
    };
  }

  return createServerPreview(toolSlug, locale, files.map((file) => file.name));
}
