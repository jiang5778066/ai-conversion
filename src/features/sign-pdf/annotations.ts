export type PdfAnnotationKind = "signature" | "text" | "date";
export type PdfFontFamily = "sans" | "serif" | "mono";
export type PdfDateFormat = "yyyy-mm-dd" | "yyyy/mm/dd" | "long-en" | "zh";
export type ActiveInsertMode = PdfAnnotationKind | null;
export type SelectedAnnotationId = string | null;

export type PdfAnnotationBase = {
  id: string;
  kind: PdfAnnotationKind;
  pageNumber: number;
  xRatio: number;
  yRatio: number;
  widthRatio: number;
  heightRatio: number;
};

export type SignatureAnnotation = PdfAnnotationBase & {
  kind: "signature";
  dataUrl: string;
  signatureId?: string;
};

export type TextAnnotation = PdfAnnotationBase & {
  kind: "text";
  text: string;
  fontSize: number;
  color: string;
  fontFamily: PdfFontFamily;
};

export type DateAnnotation = PdfAnnotationBase & {
  kind: "date";
  dateValue: string;
  dateFormat: PdfDateFormat;
  fontSize: number;
  color: string;
  fontFamily: PdfFontFamily;
};

export type PdfAnnotation = SignatureAnnotation | TextAnnotation | DateAnnotation;

const SIGNATURE_CANVAS_ASPECT_RATIO = 220 / 640;
const PDF_PAGE_ASPECT_RATIO = 1.414;
const DEFAULT_TEXT_WIDTH_RATIO = 0.22;
const DEFAULT_TEXT_HEIGHT_RATIO = 0.06;
const DEFAULT_DATE_WIDTH_RATIO = 0.2;
const DEFAULT_DATE_HEIGHT_RATIO = 0.055;
const DEFAULT_SIGNATURE_WIDTH_RATIO = 0.24;
const DEFAULT_SIGNATURE_HEIGHT_RATIO = DEFAULT_SIGNATURE_WIDTH_RATIO * SIGNATURE_CANVAS_ASPECT_RATIO / PDF_PAGE_ASPECT_RATIO;
const MIN_ANNOTATION_RATIO = 0.05;
const MAX_ANNOTATION_RATIO = 0.9;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function clampPlacement(
  xRatio: number,
  yRatio: number,
  widthRatio: number,
  heightRatio: number
) {
  return {
    xRatio: clamp(xRatio, 0, Math.max(0, 1 - widthRatio)),
    yRatio: clamp(yRatio, 0, Math.max(0, 1 - heightRatio))
  };
}

function buildId(): string {
  return crypto.randomUUID();
}

export function getTodayDateValue(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function createSignatureAnnotation(input: {
  pageNumber: number;
  xRatio: number;
  yRatio: number;
  dataUrl: string;
  signatureId?: string;
}): SignatureAnnotation {
  const placement = clampPlacement(
    input.xRatio,
    input.yRatio,
    DEFAULT_SIGNATURE_WIDTH_RATIO,
    DEFAULT_SIGNATURE_HEIGHT_RATIO
  );

  return {
    id: buildId(),
    kind: "signature",
    pageNumber: input.pageNumber,
    widthRatio: DEFAULT_SIGNATURE_WIDTH_RATIO,
    heightRatio: DEFAULT_SIGNATURE_HEIGHT_RATIO,
    xRatio: placement.xRatio,
    yRatio: placement.yRatio,
    dataUrl: input.dataUrl,
    signatureId: input.signatureId
  };
}

export function createTextAnnotation(input: {
  pageNumber: number;
  xRatio: number;
  yRatio: number;
  text?: string;
}): TextAnnotation {
  const placement = clampPlacement(
    input.xRatio,
    input.yRatio,
    DEFAULT_TEXT_WIDTH_RATIO,
    DEFAULT_TEXT_HEIGHT_RATIO
  );

  return {
    id: buildId(),
    kind: "text",
    pageNumber: input.pageNumber,
    widthRatio: DEFAULT_TEXT_WIDTH_RATIO,
    heightRatio: DEFAULT_TEXT_HEIGHT_RATIO,
    xRatio: placement.xRatio,
    yRatio: placement.yRatio,
    text: input.text ?? "Input text",
    fontSize: 18,
    color: "#1a1a1a",
    fontFamily: "sans"
  };
}

export function createDateAnnotation(input: {
  pageNumber: number;
  xRatio: number;
  yRatio: number;
  dateValue?: string;
}): DateAnnotation {
  const placement = clampPlacement(
    input.xRatio,
    input.yRatio,
    DEFAULT_DATE_WIDTH_RATIO,
    DEFAULT_DATE_HEIGHT_RATIO
  );

  return {
    id: buildId(),
    kind: "date",
    pageNumber: input.pageNumber,
    widthRatio: DEFAULT_DATE_WIDTH_RATIO,
    heightRatio: DEFAULT_DATE_HEIGHT_RATIO,
    xRatio: placement.xRatio,
    yRatio: placement.yRatio,
    dateValue: input.dateValue ?? getTodayDateValue(),
    dateFormat: "yyyy-mm-dd",
    fontSize: 16,
    color: "#1a1a1a",
    fontFamily: "sans"
  };
}

export function clampAnnotationPosition(
  annotation: PdfAnnotation,
  next: { xRatio: number; yRatio: number }
): PdfAnnotation {
  const placement = clampPlacement(
    next.xRatio,
    next.yRatio,
    annotation.widthRatio,
    annotation.heightRatio
  );

  return {
    ...annotation,
    xRatio: placement.xRatio,
    yRatio: placement.yRatio
  };
}

export function resizeAnnotation(
  annotation: PdfAnnotation,
  next: { widthRatio: number; heightRatio: number }
): PdfAnnotation {
  const widthRatio = clamp(next.widthRatio, MIN_ANNOTATION_RATIO, MAX_ANNOTATION_RATIO);
  const heightRatio = clamp(next.heightRatio, MIN_ANNOTATION_RATIO, MAX_ANNOTATION_RATIO);
  const placement = clampPlacement(annotation.xRatio, annotation.yRatio, widthRatio, heightRatio);

  return {
    ...annotation,
    widthRatio,
    heightRatio,
    xRatio: placement.xRatio,
    yRatio: placement.yRatio
  };
}

export function formatDateValue(value: string, format: PdfDateFormat): string {
  const [yearText, monthText, dayText] = value.split("-");
  const year = Number.parseInt(yearText ?? "", 10);
  const month = Number.parseInt(monthText ?? "", 10);
  const day = Number.parseInt(dayText ?? "", 10);

  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return value;
  }

  switch (format) {
    case "yyyy/mm/dd":
      return `${year}/${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}`;
    case "long-en": {
      const monthNames = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December"
      ];
      return `${monthNames[month - 1] ?? month} ${day}, ${year}`;
    }
    case "zh":
      return `${year}年${month}月${day}日`;
    case "yyyy-mm-dd":
    default:
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }
}

export function getAnnotationDisplayText(annotation: TextAnnotation | DateAnnotation): string {
  if (annotation.kind === "date") {
    return formatDateValue(annotation.dateValue, annotation.dateFormat);
  }

  return annotation.text;
}

export function mapAnnotationToPdfRect(
  annotation: PdfAnnotation,
  dimensions: { pageWidth: number; pageHeight: number }
) {
  const width = Math.round(annotation.widthRatio * dimensions.pageWidth);
  const height = Math.round(annotation.heightRatio * dimensions.pageHeight);
  const x = Math.round(annotation.xRatio * dimensions.pageWidth);
  const top = Math.round(annotation.yRatio * dimensions.pageHeight);
  const y = Math.round(dimensions.pageHeight - top - height);

  return {
    x,
    y,
    width,
    height
  };
}
