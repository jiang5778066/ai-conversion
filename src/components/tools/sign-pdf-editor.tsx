"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent
} from "react";

import { getUiCopy } from "@/content/ui";
import { SignaturePad } from "@/components/tools/signature-pad";
import {
  clampAnnotationPosition,
  createDateAnnotation,
  createSignatureAnnotation,
  createTextAnnotation,
  formatDateValue,
  getAnnotationDisplayText,
  resizeAnnotation,
  type PdfAnnotation,
  type ActiveInsertMode,
  type DateAnnotation,
  type PdfFontFamily
} from "@/features/sign-pdf/annotations";
import { loadPdfPreviewDocument, type PdfPreviewDocument, type PdfPreviewPage } from "@/features/sign-pdf/preview";
import {
  createSavedSignature,
  deleteSavedSignature,
  upsertSavedSignature,
  type SavedSignature
} from "@/features/signatures/storage";

type ToolRunnerCopy = ReturnType<typeof getUiCopy>["toolRunner"];

type SignPdfEditorProps = {
  activeSignatureId: string | null;
  annotations: PdfAnnotation[];
  file: File | null;
  onActiveSignatureIdChange: (signatureId: string | null) => void;
  onAnnotationsChange: (annotations: PdfAnnotation[]) => void;
  onErrorChange: (message: string | null) => void;
  onSavedSignaturesChange: (signatures: SavedSignature[]) => void;
  savedSignatures: SavedSignature[];
  strings: ToolRunnerCopy;
};

type DragState = {
  annotationId: string;
  mode: "move" | "resize";
  pageNumber: number;
  pointerX: number;
  pointerY: number;
  startAnnotation: PdfAnnotation;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function getPageClientSize(pageElement: HTMLDivElement | null, page: PdfPreviewPage) {
  const rect = pageElement?.getBoundingClientRect();

  return {
    left: rect?.left ?? 0,
    top: rect?.top ?? 0,
    width: rect?.width || page.width,
    height: rect?.height || page.height
  };
}

function fontFamilyToCss(fontFamily: PdfFontFamily): string {
  switch (fontFamily) {
    case "serif":
      return "\"Iowan Old Style\", Georgia, serif";
    case "mono":
      return "\"SFMono-Regular\", \"IBM Plex Mono\", monospace";
    case "sans":
    default:
      return "\"Nunito Sans\", \"Avenir Next\", sans-serif";
  }
}

function PageCanvas({
  page,
  previewDocument
}: {
  page: PdfPreviewPage;
  previewDocument: PdfPreviewDocument;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function renderPage() {
      const canvas = canvasRef.current;

      if (!canvas) {
        return;
      }

      await previewDocument.renderPage(page.pageNumber, canvas);

      if (cancelled) {
        canvas.width = canvas.width;
      }
    }

    void renderPage();

    return () => {
      cancelled = true;
    };
  }, [page.pageNumber, previewDocument]);

  return <canvas className="pdf-page__canvas" ref={canvasRef} />;
}

export function SignPdfEditor({
  activeSignatureId,
  annotations,
  file,
  onActiveSignatureIdChange,
  onAnnotationsChange,
  onErrorChange,
  onSavedSignaturesChange,
  savedSignatures,
  strings
}: SignPdfEditorProps) {
  const [previewDocument, setPreviewDocument] = useState<PdfPreviewDocument | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [insertMode, setInsertMode] = useState<ActiveInsertMode>(null);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [editingAnnotationId, setEditingAnnotationId] = useState<string | null>(null);
  const [signaturePickerOpen, setSignaturePickerOpen] = useState(false);
  const [signaturePickerTargetId, setSignaturePickerTargetId] = useState<string | null>(null);
  const [draftSignatureDataUrl, setDraftSignatureDataUrl] = useState<string | null>(null);
  const [draftSignatureName, setDraftSignatureName] = useState("");
  const [dragState, setDragState] = useState<DragState | null>(null);
  const pageRefs = useRef(new Map<number, HTMLDivElement>());
  const previewScrollRef = useRef<HTMLDivElement | null>(null);
  const activeSignature = useMemo(
    () => savedSignatures.find((signature) => signature.id === activeSignatureId) ?? null,
    [activeSignatureId, savedSignatures]
  );
  const selectedAnnotation = useMemo(
    () => annotations.find((annotation) => annotation.id === selectedAnnotationId) ?? null,
    [annotations, selectedAnnotationId]
  );

  useEffect(() => {
    let cancelled = false;

    async function loadPreview() {
      if (!file) {
        setPreviewDocument(null);
        setPreviewError(null);
        return;
      }

      setIsPreviewLoading(true);
      setPreviewError(null);

      try {
        const nextDocument = await loadPdfPreviewDocument(file);

        if (!cancelled) {
          setPreviewDocument(nextDocument);
        }
      } catch (error) {
        if (!cancelled) {
          setPreviewDocument(null);
          setPreviewError(
            error instanceof Error
              ? error.message
              : strings.signatureEditorPreviewFailed
          );
        }
      } finally {
        if (!cancelled) {
          setIsPreviewLoading(false);
        }
      }
    }

    void loadPreview();

    return () => {
      cancelled = true;
    };
  }, [file, strings.signatureEditorPreviewFailed]);

  useEffect(() => {
    if (!selectedAnnotationId) {
      return;
    }

    const stillExists = annotations.some((annotation) => annotation.id === selectedAnnotationId);

    if (!stillExists) {
      setSelectedAnnotationId(null);
      setEditingAnnotationId(null);
    }
  }, [annotations, selectedAnnotationId]);

  useEffect(() => {
    function handlePointerMove(event: PointerEvent) {
      if (!dragState || !previewDocument) {
        return;
      }

      const page = previewDocument.pages.find((candidate) => candidate.pageNumber === dragState.pageNumber);
      const pageElement = pageRefs.current.get(dragState.pageNumber) ?? null;

      if (!page || !pageElement) {
        return;
      }

      const { width, height } = getPageClientSize(pageElement, page);
      const deltaXRatio = (event.clientX - dragState.pointerX) / width;
      const deltaYRatio = (event.clientY - dragState.pointerY) / height;

      onAnnotationsChange(
        annotations.map((annotation) => {
          if (annotation.id !== dragState.annotationId) {
            return annotation;
          }

          if (dragState.mode === "move") {
            return clampAnnotationPosition(dragState.startAnnotation, {
              xRatio: dragState.startAnnotation.xRatio + deltaXRatio,
              yRatio: dragState.startAnnotation.yRatio + deltaYRatio
            });
          }

          return resizeAnnotation(dragState.startAnnotation, {
            widthRatio: dragState.startAnnotation.widthRatio + deltaXRatio,
            heightRatio: dragState.startAnnotation.heightRatio + deltaYRatio
          });
        })
      );
    }

    function handlePointerUp() {
      setDragState(null);
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [annotations, dragState, onAnnotationsChange, previewDocument]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!selectedAnnotationId || (event.key !== "Delete" && event.key !== "Backspace")) {
        return;
      }

      const target = event.target;

      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLElement && target.isContentEditable)
      ) {
        return;
      }

      event.preventDefault();
      deleteSelectedAnnotation();
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  });

  function setPageRef(pageNumber: number, node: HTMLDivElement | null) {
    if (!node) {
      pageRefs.current.delete(pageNumber);
      return;
    }

    pageRefs.current.set(pageNumber, node);
  }

  function updateAnnotation(nextAnnotation: PdfAnnotation) {
    onAnnotationsChange(
      annotations.map((annotation) => annotation.id === nextAnnotation.id ? nextAnnotation : annotation)
    );
  }

  function getToolbarInsertionTarget() {
    if (!previewDocument || previewDocument.pages.length === 0) {
      return null;
    }

    const fallbackPage = previewDocument.pages[0];
    const previewElement = previewScrollRef.current;

    if (!previewElement) {
      return {
        page: fallbackPage,
        xRatio: 0.5,
        yRatio: 0.2
      };
    }

    const previewRect = previewElement.getBoundingClientRect();
    const previewCenterY = previewRect.top + previewRect.height / 2;
    let bestPage = fallbackPage;
    let bestVisibleArea = -1;
    let bestCenterDistance = Number.POSITIVE_INFINITY;

    for (const page of previewDocument.pages) {
      const pageElement = pageRefs.current.get(page.pageNumber);

      if (!pageElement) {
        continue;
      }

      const pageRect = pageElement.getBoundingClientRect();
      const visibleHeight = Math.max(0, Math.min(pageRect.bottom, previewRect.bottom) - Math.max(pageRect.top, previewRect.top));
      const visibleWidth = Math.max(0, Math.min(pageRect.right, previewRect.right) - Math.max(pageRect.left, previewRect.left));
      const visibleArea = visibleHeight * visibleWidth;
      const centerDistance = Math.abs((pageRect.top + pageRect.bottom) / 2 - previewCenterY);

      if (
        visibleArea > bestVisibleArea ||
        (visibleArea === bestVisibleArea && centerDistance < bestCenterDistance)
      ) {
        bestPage = page;
        bestVisibleArea = visibleArea;
        bestCenterDistance = centerDistance;
      }
    }

    const activePageElement = pageRefs.current.get(bestPage.pageNumber);
    const activePageRect = activePageElement?.getBoundingClientRect();
    const yRatio =
      activePageRect && activePageRect.height > 0 && previewRect.height > 0
        ? clamp((previewCenterY - activePageRect.top) / activePageRect.height, 0.15, 0.85)
        : 0.2;

    return {
      page: bestPage,
      xRatio: 0.5,
      yRatio
    };
  }

  function insertAnnotationFromToolbar(nextMode: ActiveInsertMode, signatureOverride?: SavedSignature | null) {
    if (!nextMode) {
      return;
    }

    const target = getToolbarInsertionTarget();

    if (!target) {
      return;
    }

    let nextAnnotation: PdfAnnotation | null = null;

    if (nextMode === "signature") {
      const signature = signatureOverride ?? activeSignature;

      if (!signature) {
        openSignaturePicker(null);
        return;
      }

      nextAnnotation = createSignatureAnnotation({
        pageNumber: target.page.pageNumber,
        xRatio: 0,
        yRatio: 0,
        dataUrl: signature.dataUrl,
        signatureId: signature.id
      });
    }

    if (nextMode === "text") {
      nextAnnotation = createTextAnnotation({
        pageNumber: target.page.pageNumber,
        xRatio: 0,
        yRatio: 0
      });
    }

    if (nextMode === "date") {
      nextAnnotation = createDateAnnotation({
        pageNumber: target.page.pageNumber,
        xRatio: 0,
        yRatio: 0
      });
    }

    if (!nextAnnotation) {
      return;
    }

    const positionedAnnotation = clampAnnotationPosition(nextAnnotation, {
      xRatio: target.xRatio - nextAnnotation.widthRatio / 2,
      yRatio: target.yRatio - nextAnnotation.heightRatio / 2
    });

    onAnnotationsChange([...annotations, positionedAnnotation]);
    setSelectedAnnotationId(positionedAnnotation.id);
    setEditingAnnotationId(positionedAnnotation.kind === "text" ? positionedAnnotation.id : null);
    setInsertMode(null);
    onErrorChange(null);
  }

  function deleteSelectedAnnotation() {
    if (!selectedAnnotationId) {
      return;
    }

    onAnnotationsChange(annotations.filter((annotation) => annotation.id !== selectedAnnotationId));
    setSelectedAnnotationId(null);
    setEditingAnnotationId(null);
  }

  function openSignaturePicker(targetAnnotationId: string | null) {
    setSignaturePickerTargetId(targetAnnotationId);
    setSignaturePickerOpen(true);
    setInsertMode(targetAnnotationId ? null : "signature");
    onErrorChange(null);
  }

  function closeSignaturePicker(resetInsertMode = true) {
    setSignaturePickerOpen(false);
    setSignaturePickerTargetId(null);
    setDraftSignatureDataUrl(null);
    setDraftSignatureName("");

    if (resetInsertMode) {
      setInsertMode(null);
    }
  }

  function applyChosenSignature(signature: SavedSignature) {
    onActiveSignatureIdChange(signature.id);

    if (signaturePickerTargetId) {
      const target = annotations.find((annotation) => annotation.id === signaturePickerTargetId);

      if (target?.kind === "signature") {
        updateAnnotation({
          ...target,
          dataUrl: signature.dataUrl,
          signatureId: signature.id
        });
      }
      setSelectedAnnotationId(signaturePickerTargetId);
      setInsertMode(null);
    } else {
      insertAnnotationFromToolbar("signature", signature);
    }

    closeSignaturePicker(false);
    onErrorChange(null);
  }

  function saveDraftSignature() {
    if (!draftSignatureDataUrl) {
      onErrorChange(strings.noSignatureToSave);
      return;
    }

    const nextSignature = createSavedSignature(
      draftSignatureName.trim() || `${strings.signatureDefaultName} ${savedSignatures.length + 1}`,
      draftSignatureDataUrl
    );
    const nextSignatures = upsertSavedSignature(savedSignatures, nextSignature);

    onSavedSignaturesChange(nextSignatures);
    applyChosenSignature(nextSignature);
  }

  function handleToolbarInsertMode(nextMode: ActiveInsertMode) {
    if (nextMode === "signature" && !activeSignature) {
      openSignaturePicker(null);
      return;
    }

    insertAnnotationFromToolbar(nextMode);
  }

  function handlePageInsert(
    page: PdfPreviewPage,
    event: ReactMouseEvent<HTMLDivElement> | ReactPointerEvent<HTMLDivElement>
  ) {
    if (!insertMode) {
      return;
    }

    const pageElement = pageRefs.current.get(page.pageNumber) ?? null;
    const size = getPageClientSize(pageElement, page);
    const xRatio = clamp((event.clientX - size.left) / size.width, 0, 1);
    const yRatio = clamp((event.clientY - size.top) / size.height, 0, 1);

    let nextAnnotation: PdfAnnotation | null = null;

    if (insertMode === "signature") {
      if (!activeSignature) {
        openSignaturePicker(null);
        return;
      }

      nextAnnotation = createSignatureAnnotation({
        pageNumber: page.pageNumber,
        xRatio,
        yRatio,
        dataUrl: activeSignature.dataUrl,
        signatureId: activeSignature.id
      });
    }

    if (insertMode === "text") {
      nextAnnotation = createTextAnnotation({
        pageNumber: page.pageNumber,
        xRatio,
        yRatio
      });
    }

    if (insertMode === "date") {
      nextAnnotation = createDateAnnotation({
        pageNumber: page.pageNumber,
        xRatio,
        yRatio
      });
    }

    if (!nextAnnotation) {
      return;
    }

    onAnnotationsChange([...annotations, nextAnnotation]);
    setSelectedAnnotationId(nextAnnotation.id);
    setEditingAnnotationId(nextAnnotation.kind === "text" ? nextAnnotation.id : null);
    setInsertMode(null);
    onErrorChange(null);
  }

  function handleAnnotationPointerDown(
    annotation: PdfAnnotation,
    mode: DragState["mode"],
    event: ReactPointerEvent<HTMLElement>
  ) {
    event.stopPropagation();
    setSelectedAnnotationId(annotation.id);
    setEditingAnnotationId(null);
    setDragState({
      annotationId: annotation.id,
      mode,
      pageNumber: annotation.pageNumber,
      pointerX: event.clientX,
      pointerY: event.clientY,
      startAnnotation: annotation
    });
  }

  function renderAnnotation(annotation: PdfAnnotation) {
    const isSelected = annotation.id === selectedAnnotationId;
    const commonStyle = {
      left: `${annotation.xRatio * 100}%`,
      top: `${annotation.yRatio * 100}%`,
      width: `${annotation.widthRatio * 100}%`,
      height: `${annotation.heightRatio * 100}%`
    };

    return (
      <div
        className={isSelected ? "pdf-annotation pdf-annotation--selected" : "pdf-annotation"}
        data-testid={`annotation-${annotation.kind}`}
        key={annotation.id}
        onClick={(event) => {
          event.stopPropagation();
          setSelectedAnnotationId(annotation.id);
        }}
        onDoubleClick={() => {
          if (annotation.kind === "text") {
            setEditingAnnotationId(annotation.id);
          }
        }}
        onPointerDown={(event) => handleAnnotationPointerDown(annotation, "move", event)}
        style={commonStyle}
      >
        {annotation.kind === "signature" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt="" className="pdf-annotation__signature" draggable={false} src={annotation.dataUrl} />
        ) : annotation.kind === "text" && editingAnnotationId === annotation.id ? (
          <input
            aria-label={strings.signatureEditorTextValueLabel}
            autoFocus
            className="pdf-annotation__input"
            onChange={(event) => updateAnnotation({ ...annotation, text: event.target.value })}
            onPointerDown={(event) => event.stopPropagation()}
            onBlur={() => setEditingAnnotationId(null)}
            value={annotation.text}
          />
        ) : (
          <span
            className="pdf-annotation__text"
            style={{
              color: annotation.color,
              fontFamily: fontFamilyToCss(annotation.fontFamily),
              fontSize: `${annotation.fontSize}px`
            }}
          >
            {annotation.kind === "date"
              ? formatDateValue(annotation.dateValue, annotation.dateFormat)
              : getAnnotationDisplayText(annotation)}
          </span>
        )}
        {isSelected ? (
          <button
            aria-label={strings.signatureEditorResizeLabel}
            className="pdf-annotation__resize"
            onPointerDown={(event) => handleAnnotationPointerDown(annotation, "resize", event)}
            type="button"
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="sign-pdf-editor">
      <div className="sign-pdf-editor__toolbar">
        <button
          className={insertMode === "signature" ? "secondary-button is-active" : "secondary-button"}
          onClick={() => handleToolbarInsertMode("signature")}
          type="button"
        >
          {strings.signatureEditorSignatureTool}
        </button>
        <button
          className={insertMode === "text" ? "secondary-button is-active" : "secondary-button"}
          onClick={() => handleToolbarInsertMode("text")}
          type="button"
        >
          {strings.signatureEditorTextTool}
        </button>
        <button
          className={insertMode === "date" ? "secondary-button is-active" : "secondary-button"}
          onClick={() => handleToolbarInsertMode("date")}
          type="button"
        >
          {strings.signatureEditorDateTool}
        </button>
        <button
          className="secondary-button"
          onClick={() => openSignaturePicker(selectedAnnotation?.kind === "signature" ? selectedAnnotation.id : null)}
          type="button"
        >
          {strings.signatureEditorManageSignatures}
        </button>
        <button
          className="secondary-button"
          disabled={!selectedAnnotation}
          onClick={deleteSelectedAnnotation}
          type="button"
        >
          {strings.deleteSignature}
        </button>
      </div>

      <div className="sign-pdf-editor__layout">
        <div className="sign-pdf-editor__workspace">
          {file ? (
            <>
              {isPreviewLoading ? <p className="micro-copy">{strings.signatureEditorLoadingPreview}</p> : null}
              {previewError ? <p className="error-copy">{previewError}</p> : null}
              {!isPreviewLoading && !previewError && previewDocument ? (
                <div className="pdf-preview" ref={previewScrollRef}>
                  {previewDocument.pages.map((page) => (
                    <div
                      className="pdf-page"
                      data-testid={`pdf-page-${page.pageNumber}`}
                      key={page.pageNumber}
                      onClick={(event) => handlePageInsert(page, event)}
                      ref={(node) => setPageRef(page.pageNumber, node)}
                    >
                      <div className="pdf-page__chrome">
                        <span>{strings.signatureEditorPageLabel} {page.pageNumber}</span>
                      </div>
                      <PageCanvas page={page} previewDocument={previewDocument} />
                      <div className="pdf-page__overlay">
                        {annotations
                          .filter((annotation) => annotation.pageNumber === page.pageNumber)
                          .map((annotation) => renderAnnotation(annotation))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </>
          ) : (
            <p className="micro-copy">{strings.signatureEditorUploadHint}</p>
          )}
        </div>

        <aside className="sign-pdf-editor__inspector" data-testid="sign-pdf-inspector">
          <div className="panel-header">
            <h3>{strings.signatureEditorInspectorTitle}</h3>
            <span className="subtle-copy">
              {annotations.length} {strings.signatureEditorElementCount}
            </span>
          </div>
          {!selectedAnnotation ? (
            <div className="sign-pdf-editor__empty-state">
              <p>{strings.signatureEditorInspectorEmpty}</p>
              <p className="micro-copy">
                {activeSignature
                  ? `${strings.signatureEditorActiveSignatureLabel} ${activeSignature.name}`
                  : strings.signatureEditorNoActiveSignature}
              </p>
            </div>
          ) : null}
          {selectedAnnotation?.kind === "signature" ? (
            <div className="field-stack">
              <button className="secondary-button" onClick={deleteSelectedAnnotation} type="button">
                {strings.deleteSignature}
              </button>
              <label className="field-stack">
                <span>{strings.signatureSizeLabel}</span>
                <input
                  max={0.6}
                  min={0.1}
                  onChange={(event) =>
                    updateAnnotation(
                      resizeAnnotation(selectedAnnotation, {
                        widthRatio: Number.parseFloat(event.target.value),
                        heightRatio: selectedAnnotation.heightRatio
                      })
                    )
                  }
                  step={0.01}
                  type="range"
                  value={selectedAnnotation.widthRatio}
                />
              </label>
              <button className="secondary-button" onClick={() => openSignaturePicker(selectedAnnotation.id)} type="button">
                {strings.signatureEditorSwapSignature}
              </button>
            </div>
          ) : null}
          {selectedAnnotation?.kind === "text" ? (
            <div className="field-stack">
              <button className="secondary-button" onClick={deleteSelectedAnnotation} type="button">
                {strings.deleteSignature}
              </button>
              <label className="field-stack">
                <span>{strings.signatureEditorTextValueLabel}</span>
                {editingAnnotationId === selectedAnnotation.id ? (
                  <p className="micro-copy">{strings.signatureEditorTextEditInlineHint}</p>
                ) : (
                  <input
                    className="text-input"
                    onChange={(event) => updateAnnotation({ ...selectedAnnotation, text: event.target.value })}
                    value={selectedAnnotation.text}
                  />
                )}
              </label>
              <label className="field-stack">
                <span>{strings.signatureEditorFontLabel}</span>
                <select
                  className="text-input"
                  onChange={(event) =>
                    updateAnnotation({ ...selectedAnnotation, fontFamily: event.target.value as PdfFontFamily })
                  }
                  value={selectedAnnotation.fontFamily}
                >
                  <option value="sans">{strings.signatureEditorFontSans}</option>
                  <option value="serif">{strings.signatureEditorFontSerif}</option>
                  <option value="mono">{strings.signatureEditorFontMono}</option>
                </select>
              </label>
              <label className="field-stack">
                <span>{strings.signatureEditorFontSizeLabel}</span>
                <input
                  className="text-input"
                  max={40}
                  min={10}
                  onChange={(event) =>
                    updateAnnotation({ ...selectedAnnotation, fontSize: Number.parseInt(event.target.value || "16", 10) })
                  }
                  type="number"
                  value={selectedAnnotation.fontSize}
                />
              </label>
              <label className="field-stack">
                <span>{strings.signatureEditorColorLabel}</span>
                <input
                  className="sign-pdf-editor__color-input"
                  onChange={(event) => updateAnnotation({ ...selectedAnnotation, color: event.target.value })}
                  type="color"
                  value={selectedAnnotation.color}
                />
              </label>
            </div>
          ) : null}
          {selectedAnnotation?.kind === "date" ? (
            <div className="field-stack">
              <button className="secondary-button" onClick={deleteSelectedAnnotation} type="button">
                {strings.deleteSignature}
              </button>
              <label className="field-stack">
                <span>{strings.signatureEditorDateValueLabel}</span>
                <input
                  className="text-input"
                  onChange={(event) => updateAnnotation({ ...selectedAnnotation, dateValue: event.target.value })}
                  type="date"
                  value={selectedAnnotation.dateValue}
                />
              </label>
              <label className="field-stack">
                <span>{strings.signatureEditorDateFormatLabel}</span>
                <select
                  className="text-input"
                  onChange={(event) =>
                    updateAnnotation({
                      ...selectedAnnotation,
                      dateFormat: event.target.value as DateAnnotation["dateFormat"]
                    })
                  }
                  value={selectedAnnotation.dateFormat}
                >
                  <option value="yyyy-mm-dd">YYYY-MM-DD</option>
                  <option value="yyyy/mm/dd">YYYY/MM/DD</option>
                  <option value="long-en">English long date</option>
                  <option value="zh">中文日期</option>
                </select>
              </label>
              <label className="field-stack">
                <span>{strings.signatureEditorFontLabel}</span>
                <select
                  className="text-input"
                  onChange={(event) =>
                    updateAnnotation({ ...selectedAnnotation, fontFamily: event.target.value as PdfFontFamily })
                  }
                  value={selectedAnnotation.fontFamily}
                >
                  <option value="sans">{strings.signatureEditorFontSans}</option>
                  <option value="serif">{strings.signatureEditorFontSerif}</option>
                  <option value="mono">{strings.signatureEditorFontMono}</option>
                </select>
              </label>
              <label className="field-stack">
                <span>{strings.signatureEditorFontSizeLabel}</span>
                <input
                  className="text-input"
                  max={40}
                  min={10}
                  onChange={(event) =>
                    updateAnnotation({ ...selectedAnnotation, fontSize: Number.parseInt(event.target.value || "16", 10) })
                  }
                  type="number"
                  value={selectedAnnotation.fontSize}
                />
              </label>
              <label className="field-stack">
                <span>{strings.signatureEditorColorLabel}</span>
                <input
                  className="sign-pdf-editor__color-input"
                  onChange={(event) => updateAnnotation({ ...selectedAnnotation, color: event.target.value })}
                  type="color"
                  value={selectedAnnotation.color}
                />
              </label>
            </div>
          ) : null}
        </aside>
      </div>

      {signaturePickerOpen ? (
        <div className="signature-picker" role="dialog" aria-modal="true">
          <div className="signature-picker__surface">
            <div className="panel-header">
              <h3>{strings.signatureEditorSignatureDialogTitle}</h3>
              <button className="secondary-button" onClick={() => closeSignaturePicker()} type="button">
                {strings.signatureEditorCloseDialog}
              </button>
            </div>
            <div className="field-stack">
              <span>{strings.signatureDrawLabel}</span>
              <SignaturePad
                clearLabel={strings.clearSignature}
                hint={strings.signatureDrawHint}
                onChange={setDraftSignatureDataUrl}
              />
            </div>
            <div className="field-grid">
              <label className="field-stack">
                <span>{strings.signatureNameLabel}</span>
                <input
                  className="text-input"
                  onChange={(event) => setDraftSignatureName(event.target.value)}
                  placeholder={strings.signaturePlaceholder}
                  value={draftSignatureName}
                />
              </label>
              <button className="secondary-button signature-save-button" onClick={saveDraftSignature} type="button">
                {strings.saveSignature}
              </button>
            </div>
            <div className="field-stack">
              <div className="panel-header">
                <span>{strings.savedSignaturesTitle}</span>
                <span className="subtle-copy">{savedSignatures.length}</span>
              </div>
              {savedSignatures.length > 0 ? (
                <div className="signature-library">
                  {savedSignatures.map((signature) => (
                    <article
                      className={signature.id === activeSignatureId ? "signature-card signature-card--active" : "signature-card"}
                      key={signature.id}
                    >
                      <button className="signature-card__preview" onClick={() => applyChosenSignature(signature)} type="button">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img alt={signature.name} src={signature.dataUrl} />
                      </button>
                      <div className="signature-card__meta">
                        <strong>{signature.name}</strong>
                        <div className="signature-card__actions">
                          <button className="secondary-button" onClick={() => applyChosenSignature(signature)} type="button">
                            {strings.useSavedSignature}
                          </button>
                          <button
                            className="secondary-button"
                            onClick={() => {
                              const nextSignatures = deleteSavedSignature(savedSignatures, signature.id);
                              onSavedSignaturesChange(nextSignatures);
                              if (signature.id === activeSignatureId) {
                                onActiveSignatureIdChange(null);
                              }
                            }}
                            type="button"
                          >
                            {strings.deleteSignature}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="micro-copy">{strings.noSavedSignatures}</p>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
