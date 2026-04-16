"use client";

import { useEffect, useMemo, useState } from "react";
import { PDFDocument } from "pdf-lib";

import { SignPdfEditor } from "@/components/tools/sign-pdf-editor";
import type { AIActionId } from "@/features/ai/catalog";
import { getUiCopy } from "@/content/ui";
import { getEntitlementState, canUseAiAction, canUseTool } from "@/features/billing/entitlements";
import { trackEvent } from "@/features/analytics/events";
import { incrementUsageCount, getUsageCount } from "@/features/tools/client-ledger";
import type { HistoryEntry } from "@/features/history/types";
import { runLocalTool } from "@/features/processing/client-processors";
import { getDefaultOcrLanguage, type OcrLanguageId, type OcrProgress } from "@/features/processing/browser-ocr";
import type { LocaleCode } from "@/features/i18n/types";
import type { PdfAnnotation } from "@/features/sign-pdf/annotations";
import {
  persistLastUsedSignatureId,
  persistSavedSignatures,
  readLastUsedSignatureId,
  readSavedSignatures,
  type SavedSignature
} from "@/features/signatures/storage";
import type { ToolDefinition, ToolExecutionArtifact, ToolExecutionResult } from "@/features/tools/types";

type ToolRunnerProps = {
  locale: LocaleCode;
  tool: ToolDefinition;
  plan: "free" | "pro";
  isSignedIn: boolean;
};

const defaultVisibleWarningCount = 3;

function downloadArtifact(artifact: ToolExecutionArtifact) {
  const blob = new Blob([artifact.bytes], { type: artifact.mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = artifact.filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function extractArtifactText(artifact: ToolExecutionArtifact): string | null {
  if (!artifact.mimeType.startsWith("text/")) {
    return null;
  }

  return new TextDecoder().decode(artifact.bytes).trim();
}

function buildAiContext(
  tool: ToolDefinition,
  files: File[],
  result: ToolExecutionResult | null
): string {
  const lines = [
    `Tool: ${tool.slug}`,
    `Files: ${files.map((file) => file.name).join(", ") || "none"}`
  ];

  if (result) {
    lines.push(`Result: ${result.message}`);

    if (result.warnings.length > 0) {
      lines.push(`Warnings: ${result.warnings.map((warning) => warning.message).join(" | ")}`);
    }

    for (const artifact of result.artifacts) {
      const artifactText = extractArtifactText(artifact);

      if (artifactText) {
        lines.push(`Artifact (${artifact.filename}):`);
        lines.push(artifactText.slice(0, 6000));
      } else {
        lines.push(`Artifact: ${artifact.filename} (${artifact.mimeType})`);
      }
    }
  }

  return lines.join("\n");
}

function decodeBase64Artifact(base64: string, mimeType: string, filename: string): ToolExecutionArtifact {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return {
    filename,
    mimeType,
    bytes: bytes.buffer
  };
}

async function persistRemoteHistoryEntry(entry: Omit<HistoryEntry, "id" | "timestamp">) {
  const response = await fetch("/api/history", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(entry)
  });

  if (!response.ok) {
    throw new Error("Could not persist workflow history.");
  }

  window.dispatchEvent(new Event("aich-history-updated"));
}

export function ToolRunner({ locale, tool, plan, isSignedIn }: ToolRunnerProps) {
  const entitlement = useMemo(() => getEntitlementState(plan), [plan]);
  const ui = getUiCopy(locale);
  const processingCopy = tool.processing.copy[locale];
  const isSignPdfTool = tool.slug === "sign-pdf";
  const [files, setFiles] = useState<File[]>([]);
  const [pageSelection, setPageSelection] = useState("");
  const [ocrLanguage, setOcrLanguage] = useState<OcrLanguageId>(() => getDefaultOcrLanguage(locale));
  const [ocrProgress, setOcrProgress] = useState<OcrProgress | null>(null);
  const [pdfPageCount, setPdfPageCount] = useState<number | null>(null);
  const [savedSignatures, setSavedSignatures] = useState<SavedSignature[]>([]);
  const [activeSignatureId, setActiveSignatureId] = useState<string | null>(null);
  const [annotations, setAnnotations] = useState<PdfAnnotation[]>([]);
  const [disclosureAccepted, setDisclosureAccepted] = useState(false);
  const [result, setResult] = useState<ToolExecutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aiOutput, setAiOutput] = useState<Record<string, string>>({});
  const [isRunning, setIsRunning] = useState(false);
  const [isWarningsExpanded, setIsWarningsExpanded] = useState(false);

  useEffect(() => {
    if (tool.slug === "ocr-pdf") {
      setOcrLanguage(getDefaultOcrLanguage(locale));
    }
  }, [locale, tool.slug]);

  useEffect(() => {
    setIsWarningsExpanded(false);
  }, [result]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      const nextSignatures = readSavedSignatures(window.localStorage);
      const lastUsedSignatureId = readLastUsedSignatureId(window.localStorage);

      setSavedSignatures(nextSignatures);
      setActiveSignatureId(
        lastUsedSignatureId && nextSignatures.some((signature) => signature.id === lastUsedSignatureId)
          ? lastUsedSignatureId
          : nextSignatures[0]?.id ?? null
      );
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    persistLastUsedSignatureId(window.localStorage, activeSignatureId);
  }, [activeSignatureId]);

  useEffect(() => {
    let cancelled = false;

    async function loadPdfPageCount() {
      const file = files[0];

      if (!file || file.type !== "application/pdf" || tool.slug !== "ocr-pdf") {
        setPdfPageCount(null);
        return;
      }

      try {
        const document = await PDFDocument.load(await file.arrayBuffer());

        if (!cancelled) {
          setPdfPageCount(document.getPageCount());
        }
      } catch {
        if (!cancelled) {
          setPdfPageCount(null);
        }
      }
    }

    void loadPdfPageCount();

    return () => {
      cancelled = true;
    };
  }, [files, tool.slug]);

  function persistSignatures(nextSignatures: SavedSignature[]) {
    setSavedSignatures(nextSignatures);

    if (typeof window !== "undefined") {
      persistSavedSignatures(window.localStorage, nextSignatures);
    }
  }

  async function executeTool() {
    setError(null);
    setResult(null);
    setOcrProgress(null);

    if (files.length === 0) {
      setError(ui.toolRunner.noFiles);
      return;
    }

    if (tool.processing.acknowledgementRequired && !disclosureAccepted) {
      setError(ui.toolRunner.needsAcknowledgement);
      return;
    }

    if (!canUseTool(entitlement, tool.slug)) {
      setError(ui.toolRunner.needsPro);
      trackEvent("tool_limit_hit", { tool: tool.slug, plan });
      return;
    }

    if (!isSignedIn && getUsageCount(tool.slug) >= tool.maxAnonymousExecutionsPerDay) {
      setError(ui.toolRunner.anonymousLimit);
      trackEvent("tool_limit_hit", { tool: tool.slug, anonymous: true });
      return;
    }

    trackEvent("tool_start", { tool: tool.slug, locale, plan, mode: tool.processing.mode });
    setIsRunning(true);

    try {
      const nextResult =
        tool.processing.mode === "local"
          ? await runLocalTool(tool.slug, files, {
              annotations,
              ocrLanguage,
              ocrPageSelection: pageSelection,
              onOcrProgress: setOcrProgress
            })
          : await runServerAssist();

      setResult(nextResult);
      if (!isSignedIn) {
        incrementUsageCount(tool.slug);
      } else {
        await persistRemoteHistoryEntry({
          toolSlug: tool.slug,
          filename: files[0].name,
          mode: tool.processing.mode,
          message: nextResult.message
        });
      }
      trackEvent("tool_success", { tool: tool.slug, locale, plan });
    } catch (executionError) {
      setError(executionError instanceof Error ? executionError.message : ui.toolRunner.toolFailed);
    } finally {
      setIsRunning(false);
    }
  }

  async function runServerAssist(): Promise<ToolExecutionResult> {
    const formData = new FormData();
    formData.set("toolSlug", tool.slug);
    formData.set("locale", locale);
    formData.set("disclosureAccepted", String(disclosureAccepted));
    formData.set("pageSelection", pageSelection);
    files.forEach((file) => {
      formData.append("files", file);
    });
    const response = await fetch("/api/tools/assist", {
      method: "POST",
      body: formData
    });

    if (!response.ok) {
      const payload = (await response.json()) as { error?: string };
      throw new Error(payload.error ?? "Server-assisted processing failed.");
    }

    const payload = (await response.json()) as {
      message: string;
      artifactBase64: string;
      artifactFilename: string;
      artifactMimeType: string;
      followUpActionIds: string[];
      warnings?: ToolExecutionResult["warnings"];
    };

    return {
      status: "success",
      message: payload.message,
      artifacts: [
        decodeBase64Artifact(payload.artifactBase64, payload.artifactMimeType, payload.artifactFilename)
      ],
      followUpActionIds: payload.followUpActionIds as ToolExecutionResult["followUpActionIds"],
      warnings: payload.warnings ?? [],
      usedServerAssist: true
    };
  }

  async function handleAiAction(actionId: AIActionId) {
    setError(null);

    if (!canUseAiAction(entitlement, actionId)) {
      setError(ui.toolRunner.aiNeedsPro);
      return;
    }

    trackEvent("ai_action_start", { actionId, tool: tool.slug, locale, plan });
    const response = await fetch("/api/ai", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        actionId,
        toolSlug: tool.slug,
        locale,
        fileNames: files.map((file) => file.name),
        contextText: buildAiContext(tool, files, result)
      })
    });

    if (!response.ok) {
      const payload = (await response.json()) as { error?: string };
      setError(payload.error ?? ui.toolRunner.aiFailed);
      return;
    }

    const payload = (await response.json()) as { output: string };
    setAiOutput((current) => ({ ...current, [actionId]: payload.output }));
    trackEvent("ai_action_success", { actionId, tool: tool.slug, locale, plan });
  }

  return (
    <section className={isSignPdfTool ? "tool-runner tool-runner--sign-pdf" : "tool-runner"}>
      <div className={isSignPdfTool ? "tool-panel tool-panel--sign-pdf-main" : "tool-panel"}>
        <div className="panel-header">
          <h2>{ui.toolRunner.runWorkflow}</h2>
          <span className={tool.processing.mode === "local" ? "mode-badge mode-badge--local" : "mode-badge"}>
            {ui.toolRunner.modeLabels[tool.processing.mode]}
          </span>
        </div>
        <p className="subtle-copy">{processingCopy.privacyMessage}</p>
        <label className="upload-zone">
          <span>{ui.toolRunner.selectFiles}</span>
          <input
            accept={tool.accepts.join(",")}
            multiple={tool.slug !== "split-pdf" && tool.slug !== "sign-pdf" && tool.slug !== "pdf-to-word" && tool.slug !== "word-to-pdf" && tool.slug !== "ocr-pdf" && tool.slug !== "pdf-to-jpg" && tool.slug !== "mp4-to-mp3"}
            onChange={(event) => {
              setFiles(Array.from(event.target.files ?? []));
              setAnnotations([]);
              setResult(null);
              setError(null);
            }}
            type="file"
          />
        </label>
        {files.length > 0 ? (
          <ul className="selected-files">
            {files.map((file) => (
              <li key={`${file.name}-${file.lastModified}`}>{file.name}</li>
            ))}
          </ul>
        ) : null}
        {tool.slug === "ocr-pdf" ? (
          <div className="field-stack">
            <label className="field-stack">
              <span>{ui.toolRunner.pageSelectionLabel}</span>
              <input
                className="text-input"
                onChange={(event) => setPageSelection(event.target.value)}
                placeholder={ui.toolRunner.pageSelectionPlaceholder}
                value={pageSelection}
              />
              <span className="micro-copy">
                {pdfPageCount
                  ? `${ui.toolRunner.pageSelectionHint} 1-${pdfPageCount}`
                  : ui.toolRunner.pageSelectionHint}
              </span>
            </label>
            <label className="field-stack">
              <span>{ui.toolRunner.ocrLanguageLabel}</span>
              <select
                className="text-input"
                onChange={(event) => setOcrLanguage(event.target.value as OcrLanguageId)}
                value={ocrLanguage}
              >
                <option value="eng">{ui.toolRunner.ocrLanguageEnglish}</option>
                <option value="chi_sim">{ui.toolRunner.ocrLanguageChinese}</option>
                <option value="eng+chi_sim">{ui.toolRunner.ocrLanguageMixed}</option>
              </select>
            </label>
            {ocrProgress ? (
              <div className="status-card">
                <strong>{ui.toolRunner.ocrProgressLabel}</strong>
                <p>{ocrProgress.message}</p>
                <div aria-hidden="true" className="progress-track">
                  <span className="progress-track__fill" style={{ width: `${Math.round(ocrProgress.progress * 100)}%` }} />
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
        {tool.slug === "sign-pdf" ? (
          <SignPdfEditor
            activeSignatureId={activeSignatureId}
            annotations={annotations}
            file={files[0] ?? null}
            onActiveSignatureIdChange={setActiveSignatureId}
            onAnnotationsChange={setAnnotations}
            onErrorChange={setError}
            onSavedSignaturesChange={persistSignatures}
            savedSignatures={savedSignatures}
            strings={ui.toolRunner}
          />
        ) : null}
        {tool.processing.acknowledgementRequired ? (
          <label className="disclosure-box">
            <input
              checked={disclosureAccepted}
              onChange={(event) => setDisclosureAccepted(event.target.checked)}
              type="checkbox"
            />
            <span>
              {processingCopy.retentionSummary}
              {" "}
              {ui.toolRunner.acknowledgeSuffix}
            </span>
          </label>
        ) : null}
        <button
          className="primary-button"
          disabled={isRunning}
          onClick={() => void executeTool()}
          type="button"
        >
          {isRunning
            ? tool.slug === "ocr-pdf" && ocrProgress
              ? ocrProgress.message
              : ui.toolRunner.running
            : ui.toolRunner.runTool}
        </button>
        {error ? <p className="error-copy">{error}</p> : null}
      </div>

      <div className={isSignPdfTool ? "tool-panel tool-panel--sign-pdf-results" : "tool-panel"}>
        <div className="panel-header">
          <h2>{ui.toolRunner.results}</h2>
          <span className="subtle-copy">{ui.planLabels[plan]}</span>
        </div>
        {result ? (
          <div className="result-stack">
            <p>{result.message}</p>
            {result.warnings.length > 0 ? (
              <div className="warning-card">
                <div className="warning-card__header">
                  <strong>{ui.toolRunner.warningsTitle} ({result.warnings.length})</strong>
                  {result.warnings.length > defaultVisibleWarningCount ? (
                    <button
                      className="warning-toggle"
                      onClick={() => setIsWarningsExpanded((current) => !current)}
                      type="button"
                    >
                      {isWarningsExpanded ? ui.toolRunner.warningsCollapse : ui.toolRunner.warningsExpand}
                    </button>
                  ) : null}
                </div>
                <ul className="warning-list">
                  {(isWarningsExpanded
                    ? result.warnings
                    : result.warnings.slice(0, defaultVisibleWarningCount)).map((warning) => (
                    <li key={warning.message}>{warning.message}</li>
                  ))}
                </ul>
                {result.warnings.length > defaultVisibleWarningCount && !isWarningsExpanded ? (
                  <p className="micro-copy">
                    {Math.min(defaultVisibleWarningCount, result.warnings.length)} / {result.warnings.length}
                  </p>
                ) : null}
              </div>
            ) : null}
            <div className="artifact-list">
              {result.artifacts.map((artifact) => (
                <button
                  className="secondary-button"
                  key={artifact.filename}
                  onClick={() => downloadArtifact(artifact)}
                  type="button"
                >
                  {ui.toolRunner.downloadPrefix} {artifact.filename}
                </button>
              ))}
            </div>
            {result.followUpActionIds.length > 0 ? (
              <>
                <h3>{ui.toolRunner.aiNextSteps}</h3>
                <div className="ai-actions">
                  {result.followUpActionIds.map((actionId) => (
                    <button
                      className="ai-action-button"
                      key={actionId}
                      onClick={() => void handleAiAction(actionId)}
                      type="button"
                    >
                      {ui.toolRunner.aiActionLabels[actionId] ?? actionId.replaceAll("-", " ")}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        ) : (
          <p className="subtle-copy">{ui.toolRunner.emptyResult}</p>
        )}
        {Object.entries(aiOutput).map(([actionId, output]) => (
          <article className="ai-output" key={actionId}>
            <h3>{actionId.replaceAll("-", " ")}</h3>
            <p>{output}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
