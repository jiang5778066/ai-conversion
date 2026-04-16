import { execFile } from "node:child_process";
import { access, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, extname, join } from "node:path";
import { promisify } from "node:util";

import type { ToolExecutionArtifact } from "../tools/types";

const execFileAsync = promisify(execFile);
const MICROSOFT_WORD_BINARY = "/Applications/Microsoft Word.app/Contents/MacOS/Microsoft Word";
const SOFFICE_CANDIDATES = [
  process.env.SOFFICE_PATH,
  "/Applications/LibreOffice.app/Contents/MacOS/soffice",
  "/Applications/OpenOffice.app/Contents/MacOS/soffice",
  "/usr/local/bin/soffice",
  "/opt/homebrew/bin/soffice",
  "/usr/bin/soffice"
].filter((value): value is string => Boolean(value));
const EXEC_TIMEOUT_MS = 180_000;

export type WordToPdfStrategy =
  | { kind: "microsoft-word" }
  | { kind: "soffice"; sofficePath: string };

export function chooseWordToPdfStrategy({
  platform,
  microsoftWordAvailable,
  sofficePath
}: {
  platform: NodeJS.Platform | string;
  microsoftWordAvailable: boolean;
  sofficePath: string | null;
}): WordToPdfStrategy | null {
  if (platform === "darwin" && microsoftWordAvailable) {
    return { kind: "microsoft-word" };
  }

  if (sofficePath) {
    return {
      kind: "soffice",
      sofficePath
    };
  }

  return null;
}

export function buildMicrosoftWordAppleScriptArgs(inputPath: string, outputPath: string) {
  const quotedInputPath = JSON.stringify(inputPath);
  const quotedOutputPath = JSON.stringify(outputPath);

  return [
    "-e",
    `set inputPath to POSIX file ${quotedInputPath} as alias`,
    "-e",
    `set outputPath to ${quotedOutputPath}`,
    "-e",
    "tell application \"Microsoft Word\"",
    "-e",
    "open inputPath",
    "-e",
    "delay 1",
    "-e",
    "save as active document file name outputPath file format format PDF",
    "-e",
    "close active document saving no",
    "-e",
    "end tell"
  ];
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const output = new Uint8Array(bytes.byteLength);
  output.set(bytes);
  return output.buffer;
}

function sanitizeFileName(name: string) {
  return name.replace(/[\\/:*?"<>|]/g, "-").trim() || "document.docx";
}

function getPdfOutputName(name: string) {
  const safeName = sanitizeFileName(name);
  const extension = extname(safeName);

  return `${basename(safeName, extension)}.pdf`;
}

async function pathExists(path: string) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function findAvailableSofficePath() {
  for (const candidate of SOFFICE_CANDIDATES) {
    if (await pathExists(candidate)) {
      return candidate;
    }
  }

  return null;
}

async function resolveWordToPdfStrategy() {
  const microsoftWordAvailable = await pathExists(MICROSOFT_WORD_BINARY);
  const sofficePath = await findAvailableSofficePath();

  return chooseWordToPdfStrategy({
    platform: process.platform,
    microsoftWordAvailable,
    sofficePath
  });
}

async function convertWithMicrosoftWord(inputPath: string, outputPath: string) {
  await execFileAsync("osascript", buildMicrosoftWordAppleScriptArgs(inputPath, outputPath), {
    timeout: EXEC_TIMEOUT_MS
  });
}

async function convertWithSoffice(sofficePath: string, inputPath: string, outputDir: string) {
  await execFileAsync(
    sofficePath,
    ["--headless", "--convert-to", "pdf:writer_pdf_Export", "--outdir", outputDir, inputPath],
    {
      timeout: EXEC_TIMEOUT_MS
    }
  );
}

export async function convertWordToPdf(files: File[]): Promise<ToolExecutionArtifact> {
  const source = files[0];

  if (!source) {
    throw new Error("Please add a Word file before converting.");
  }

  const strategy = await resolveWordToPdfStrategy();

  if (!strategy) {
    throw new Error(
      "High-fidelity Word-to-PDF conversion requires Microsoft Word on macOS or LibreOffice/soffice on this machine."
    );
  }

  const workingDirectory = await mkdtemp(join(tmpdir(), "word-to-pdf-"));
  const inputName = sanitizeFileName(source.name || "document.docx");
  const outputName = getPdfOutputName(inputName);
  const inputPath = join(workingDirectory, inputName);
  const outputPath = join(workingDirectory, outputName);

  try {
    await writeFile(inputPath, new Uint8Array(await source.arrayBuffer()));

    if (strategy.kind === "microsoft-word") {
      await convertWithMicrosoftWord(inputPath, outputPath);
    } else {
      await convertWithSoffice(strategy.sofficePath, inputPath, workingDirectory);
    }

    const bytes = await readFile(outputPath);

    return {
      filename: outputName,
      mimeType: "application/pdf",
      bytes: toArrayBuffer(new Uint8Array(bytes))
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Word-to-PDF conversion failed.";
    throw new Error(`High-fidelity Word-to-PDF conversion failed: ${message}`);
  } finally {
    await rm(workingDirectory, { recursive: true, force: true });
  }
}
