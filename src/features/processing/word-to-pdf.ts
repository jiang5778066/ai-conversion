import fontkit from "@pdf-lib/fontkit";
import JSZip from "jszip";
import { access, readFile } from "node:fs/promises";
import { join } from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { XMLParser } from "fast-xml-parser";

import type { ToolExecutionArtifact } from "../tools/types";

type OrderedXmlEntry = {
  [key: string]: OrderedXmlEntry[] | string | Record<string, string> | undefined;
  "#text"?: string;
  ":@"?: Record<string, string>;
};

type ParagraphAlignment = "left" | "center" | "right" | "justify";

type ParagraphProperties = {
  align?: ParagraphAlignment;
  firstLineIndent?: number;
  fontSize?: number;
  headingLevel?: number;
  indentLeft?: number;
  lineHeight?: number;
  numId?: string;
  pageBreakBefore?: boolean;
  spacingAfter?: number;
  spacingBefore?: number;
  styleId?: string;
  ilvl?: number;
};

type RunProperties = {
  bold?: boolean;
  color?: string;
  fontFamily?: string;
  fontSize?: number;
  italic?: boolean;
  runStyleId?: string;
  underline?: boolean;
};

type ResolvedParagraphStyle = {
  paragraph: ParagraphProperties;
  run: RunProperties;
};

type StyleDefinition = {
  basedOn?: string;
  paragraph: ParagraphProperties;
  run: RunProperties;
};

type NumberingLevel = {
  format: string;
  leftIndent?: number;
  markerTemplate: string;
  start: number;
};

type NumberingDefinition = {
  levels: Map<string, NumberingLevel>;
  nums: Map<string, string>;
};

type DocumentPageSettings = {
  height: number;
  marginBottom: number;
  marginLeft: number;
  marginRight: number;
  marginTop: number;
  width: number;
};

export type WordRunModel = {
  bold: boolean;
  color: string;
  fontFamily?: string;
  fontSize: number;
  italic: boolean;
  text: string;
  underline: boolean;
};

export type WordParagraphBlock = {
  kind: "paragraph";
  list: {
    kind: "bullet" | "number";
    level: number;
    marker: string;
  } | null;
  runs: WordRunModel[];
  style: {
    align: ParagraphAlignment;
    firstLineIndent: number;
    fontSize: number;
    headingLevel?: number;
    indentLeft: number;
    lineHeight: number;
    pageBreakBefore: boolean;
    spacingAfter: number;
    spacingBefore: number;
  };
};

export type WordDocumentModel = {
  blocks: WordParagraphBlock[];
  page: DocumentPageSettings;
};

const DEFAULT_PAGE: DocumentPageSettings = {
  width: 612,
  height: 792,
  marginTop: 72,
  marginRight: 72,
  marginBottom: 72,
  marginLeft: 72
};

const DEFAULT_FONT_SIZE = 11;
const DEFAULT_TEXT_COLOR = "#111111";
const DEFAULT_LINE_HEIGHT = 16;
const LIST_GAP = 10;
const TABLE_CELL_SEPARATOR = " | ";
const DEFAULT_FONT_PROBE_SIZE = 12;
const PUBLIC_FONT_CANDIDATES = [
  join(/* turbopackIgnore: true */ process.cwd(), "public/fonts/NotoSansSC-Regular.otf"),
  join(/* turbopackIgnore: true */ process.cwd(), "public/fonts/NotoSansCJKsc-Regular.otf")
];
const UNICODE_FONT_PATH_CANDIDATES = [
  process.env.WORD_TO_PDF_UNICODE_FONT_PATH,
  ...PUBLIC_FONT_CANDIDATES,
  "/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
  "/System/Library/Fonts/Hiragino Sans GB.ttc",
  "/System/Library/Fonts/Supplemental/Songti.ttc",
  "/System/Library/Fonts/STHeiti Medium.ttc",
  "/System/Library/Fonts/STHeiti Light.ttc"
].filter((value): value is string => Boolean(value));

let cachedUnicodeFontPath: Promise<string | null> | null = null;

const objectXmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "",
  removeNSPrefix: true,
  trimValues: false
});

const orderedXmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "",
  preserveOrder: true,
  removeNSPrefix: true,
  trimValues: false
});

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const output = new Uint8Array(bytes.byteLength);
  output.set(bytes);
  return output.buffer;
}

async function resolveUnicodeFontPath() {
  if (!cachedUnicodeFontPath) {
    cachedUnicodeFontPath = (async () => {
      for (const candidate of UNICODE_FONT_PATH_CANDIDATES) {
        try {
          await access(candidate);
          return candidate;
        } catch {
          continue;
        }
      }

      return null;
    })();
  }

  return cachedUnicodeFontPath;
}

function toArray<T>(value: T | T[] | undefined | null): T[] {
  if (!value) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
}

function firstDefined<T>(...values: Array<T | undefined>): T | undefined {
  return values.find((value) => value !== undefined);
}

function getOrderedEntryName(entry: OrderedXmlEntry): string | null {
  return Object.keys(entry).find((key) => key !== "#text" && key !== ":@") ?? null;
}

function getOrderedEntryAttributes(entry: OrderedXmlEntry): Record<string, string> {
  const attributes = entry[":@"];

  return attributes && typeof attributes === "object" ? attributes : {};
}

function getOrderedChildren(entries: OrderedXmlEntry[], name: string): OrderedXmlEntry[] {
  for (const entry of entries) {
    if (name in entry) {
      const children = entry[name];

      if (Array.isArray(children)) {
        return children as OrderedXmlEntry[];
      }
    }
  }

  return [];
}

function getTextValue(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }

  if (!value || typeof value !== "object") {
    return "";
  }

  if ("#text" in value && typeof value["#text"] === "string") {
    return value["#text"];
  }

  return "";
}

function toNumber(value: string | undefined): number | undefined {
  if (!value) {
    return undefined;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function twipsToPoints(value: string | undefined): number | undefined {
  const numeric = toNumber(value);
  return numeric === undefined ? undefined : numeric / 20;
}

function halfPointsToPoints(value: string | undefined): number | undefined {
  const numeric = toNumber(value);
  return numeric === undefined ? undefined : numeric / 2;
}

function normalizeAlignment(value: string | undefined): ParagraphAlignment | undefined {
  switch (value) {
    case "center":
      return "center";
    case "right":
    case "end":
      return "right";
    case "both":
    case "distribute":
      return "justify";
    case "left":
    case "start":
    default:
      return value ? "left" : undefined;
  }
}

function normalizeColor(value: string | undefined): string | undefined {
  if (!value || value === "auto") {
    return undefined;
  }

  const cleaned = value.replace("#", "").trim();

  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return undefined;
  }

  return `#${cleaned.toUpperCase()}`;
}

function isEnabledFlag(value: unknown): boolean {
  if (value === undefined) {
    return false;
  }

  if (value === "" || value === true) {
    return true;
  }

  if (typeof value === "object" && value && "val" in value) {
    const candidate = String(value.val ?? "");
    return candidate !== "0" && candidate !== "false" && candidate !== "none";
  }

  return true;
}

function mergeParagraphProperties(
  base: ParagraphProperties,
  next: ParagraphProperties
): ParagraphProperties {
  return {
    align: firstDefined(next.align, base.align),
    firstLineIndent: firstDefined(next.firstLineIndent, base.firstLineIndent),
    fontSize: firstDefined(next.fontSize, base.fontSize),
    headingLevel: firstDefined(next.headingLevel, base.headingLevel),
    indentLeft: firstDefined(next.indentLeft, base.indentLeft),
    lineHeight: firstDefined(next.lineHeight, base.lineHeight),
    numId: firstDefined(next.numId, base.numId),
    pageBreakBefore: next.pageBreakBefore ?? base.pageBreakBefore,
    spacingAfter: firstDefined(next.spacingAfter, base.spacingAfter),
    spacingBefore: firstDefined(next.spacingBefore, base.spacingBefore),
    styleId: firstDefined(next.styleId, base.styleId),
    ilvl: firstDefined(next.ilvl, base.ilvl)
  };
}

function mergeRunProperties(base: RunProperties, next: RunProperties): RunProperties {
  return {
    bold: next.bold ?? base.bold,
    color: firstDefined(next.color, base.color),
    fontFamily: firstDefined(next.fontFamily, base.fontFamily),
    fontSize: firstDefined(next.fontSize, base.fontSize),
    italic: next.italic ?? base.italic,
    runStyleId: firstDefined(next.runStyleId, base.runStyleId),
    underline: next.underline ?? base.underline
  };
}

function createDefaultRunModel(style: ParagraphProperties): WordRunModel {
  return {
    text: "",
    bold: false,
    italic: false,
    underline: false,
    fontSize: style.fontSize ?? DEFAULT_FONT_SIZE,
    color: DEFAULT_TEXT_COLOR,
    fontFamily: undefined
  };
}

function normalizeParagraphBlock(
  paragraph: ParagraphProperties,
  runs: WordRunModel[],
  list: WordParagraphBlock["list"]
): WordParagraphBlock {
  const baseFontSize = paragraph.fontSize ?? runs[0]?.fontSize ?? DEFAULT_FONT_SIZE;

  return {
    kind: "paragraph",
    list,
    runs,
    style: {
      align: paragraph.align ?? "left",
      firstLineIndent: paragraph.firstLineIndent ?? 0,
      fontSize: baseFontSize,
      headingLevel: paragraph.headingLevel,
      indentLeft: paragraph.indentLeft ?? 0,
      lineHeight: paragraph.lineHeight ?? Math.max(baseFontSize * 1.35, DEFAULT_LINE_HEIGHT),
      pageBreakBefore: paragraph.pageBreakBefore ?? false,
      spacingAfter: paragraph.spacingAfter ?? 8,
      spacingBefore: paragraph.spacingBefore ?? 0
    }
  };
}

function parseRunPropertiesFromObject(node: unknown): RunProperties {
  if (!node || typeof node !== "object") {
    return {};
  }

  const value = node as Record<string, unknown>;

  return {
    bold: isEnabledFlag(value.b),
    color: normalizeColor(typeof value.color === "object" && value.color ? String((value.color as Record<string, unknown>).val ?? "") : undefined),
    fontFamily: typeof value.rFonts === "object" && value.rFonts
      ? String(
          (value.rFonts as Record<string, unknown>).ascii
            ?? (value.rFonts as Record<string, unknown>).hAnsi
            ?? (value.rFonts as Record<string, unknown>).cs
            ?? ""
        ) || undefined
      : undefined,
    fontSize: halfPointsToPoints(
      typeof value.sz === "object" && value.sz ? String((value.sz as Record<string, unknown>).val ?? "") : undefined
    ),
    italic: isEnabledFlag(value.i),
    runStyleId: typeof value.rStyle === "object" && value.rStyle
      ? String((value.rStyle as Record<string, unknown>).val ?? "") || undefined
      : undefined,
    underline: isEnabledFlag(value.u)
  };
}

function parseParagraphPropertiesFromObject(node: unknown): ParagraphProperties {
  if (!node || typeof node !== "object") {
    return {};
  }

  const value = node as Record<string, unknown>;
  const spacing = typeof value.spacing === "object" && value.spacing ? value.spacing as Record<string, unknown> : null;
  const indent = typeof value.ind === "object" && value.ind ? value.ind as Record<string, unknown> : null;
  const numPr = typeof value.numPr === "object" && value.numPr ? value.numPr as Record<string, unknown> : null;
  const line = spacing ? String(spacing.line ?? "") : undefined;
  const lineRule = spacing ? String(spacing.lineRule ?? "") : undefined;
  const firstLine = indent ? twipsToPoints(String(indent.firstLine ?? "")) : undefined;
  const hanging = indent ? twipsToPoints(String(indent.hanging ?? "")) : undefined;

  return {
    align: normalizeAlignment(typeof value.jc === "object" && value.jc ? String((value.jc as Record<string, unknown>).val ?? "") : undefined),
    firstLineIndent: firstDefined(firstLine, hanging !== undefined ? -hanging : undefined),
    fontSize: halfPointsToPoints(
      typeof value.rPr === "object" && value.rPr
        ? String(((value.rPr as Record<string, unknown>).sz as Record<string, unknown> | undefined)?.val ?? "")
        : undefined
    ),
    indentLeft: indent ? twipsToPoints(String(indent.left ?? "")) : undefined,
    lineHeight: line
      ? lineRule === "auto"
        ? twipsToPoints(line)
        : twipsToPoints(line)
      : undefined,
    numId: numPr && typeof numPr.numId === "object" && numPr.numId ? String((numPr.numId as Record<string, unknown>).val ?? "") || undefined : undefined,
    pageBreakBefore: isEnabledFlag(value.pageBreakBefore),
    spacingAfter: spacing ? twipsToPoints(String(spacing.after ?? "")) : undefined,
    spacingBefore: spacing ? twipsToPoints(String(spacing.before ?? "")) : undefined,
    styleId: typeof value.pStyle === "object" && value.pStyle ? String((value.pStyle as Record<string, unknown>).val ?? "") || undefined : undefined,
    ilvl: numPr && typeof numPr.ilvl === "object" && numPr.ilvl ? toNumber(String((numPr.ilvl as Record<string, unknown>).val ?? "")) : undefined
  };
}

function parseRunPropertiesFromOrdered(entries: OrderedXmlEntry[]): RunProperties {
  const properties: RunProperties = {};

  for (const entry of entries) {
    const name = getOrderedEntryName(entry);
    const attributes = getOrderedEntryAttributes(entry);

    switch (name) {
      case "b":
        properties.bold = true;
        break;
      case "color":
        properties.color = normalizeColor(attributes.val);
        break;
      case "i":
        properties.italic = true;
        break;
      case "rFonts":
        properties.fontFamily = firstDefined(attributes.ascii, attributes.hAnsi, attributes.cs);
        break;
      case "rStyle":
        properties.runStyleId = attributes.val;
        break;
      case "sz":
        properties.fontSize = halfPointsToPoints(attributes.val);
        break;
      case "u":
        properties.underline = attributes.val !== "none";
        break;
      default:
        break;
    }
  }

  return properties;
}

function parseParagraphPropertiesFromOrdered(entries: OrderedXmlEntry[]): ParagraphProperties {
  const properties: ParagraphProperties = {};

  for (const entry of entries) {
    const name = getOrderedEntryName(entry);
    const attributes = getOrderedEntryAttributes(entry);

    switch (name) {
      case "ind":
        properties.indentLeft = twipsToPoints(attributes.left);
        properties.firstLineIndent = firstDefined(
          twipsToPoints(attributes.firstLine),
          attributes.hanging ? -(twipsToPoints(attributes.hanging) ?? 0) : undefined
        );
        break;
      case "jc":
        properties.align = normalizeAlignment(attributes.val);
        break;
      case "numPr": {
        const numChildren = getOrderedChildren([entry], "numPr");

        for (const numEntry of numChildren) {
          const childName = getOrderedEntryName(numEntry);
          const childAttrs = getOrderedEntryAttributes(numEntry);

          if (childName === "ilvl") {
            properties.ilvl = toNumber(childAttrs.val);
          }

          if (childName === "numId") {
            properties.numId = childAttrs.val;
          }
        }
        break;
      }
      case "pStyle":
        properties.styleId = attributes.val;
        break;
      case "pageBreakBefore":
        properties.pageBreakBefore = true;
        break;
      case "spacing":
        properties.spacingBefore = twipsToPoints(attributes.before);
        properties.spacingAfter = twipsToPoints(attributes.after);
        properties.lineHeight = attributes.line ? twipsToPoints(attributes.line) : undefined;
        break;
      default:
        break;
    }
  }

  return properties;
}

function extractHeadingLevel(styleId: string | undefined, styleName: string | undefined): number | undefined {
  const source = `${styleId ?? ""} ${styleName ?? ""}`;
  const match = source.match(/heading\s*([1-6])/i) ?? source.match(/Heading([1-6])/);

  if (!match?.[1]) {
    return undefined;
  }

  const level = Number.parseInt(match[1], 10);
  return Number.isFinite(level) ? level : undefined;
}

function parseStyles(stylesXml: string | null) {
  const defaults: ResolvedParagraphStyle = {
    paragraph: {},
    run: {}
  };
  const styles = new Map<string, StyleDefinition>();

  if (!stylesXml) {
    return { defaults, styles };
  }

  const parsed = objectXmlParser.parse(stylesXml) as Record<string, unknown>;
  const root = parsed.styles as Record<string, unknown> | undefined;
  const docDefaults = root?.docDefaults as Record<string, unknown> | undefined;

  defaults.paragraph = parseParagraphPropertiesFromObject(
    docDefaults?.pPrDefault && typeof docDefaults.pPrDefault === "object"
      ? (docDefaults.pPrDefault as Record<string, unknown>).pPr
      : undefined
  );
  defaults.run = parseRunPropertiesFromObject(
    docDefaults?.rPrDefault && typeof docDefaults.rPrDefault === "object"
      ? (docDefaults.rPrDefault as Record<string, unknown>).rPr
      : undefined
  );

  for (const style of toArray(root?.style as Record<string, unknown> | Array<Record<string, unknown>> | undefined)) {
    const styleId = typeof style.styleId === "string" ? style.styleId : undefined;

    if (!styleId) {
      continue;
    }

    const name = typeof style.name === "object" && style.name ? String((style.name as Record<string, unknown>).val ?? "") : undefined;
    const paragraphProps = parseParagraphPropertiesFromObject(style.pPr);
    const runProps = parseRunPropertiesFromObject(style.rPr);
    const headingLevel = extractHeadingLevel(styleId, name);

    styles.set(styleId, {
      basedOn: typeof style.basedOn === "object" && style.basedOn ? String((style.basedOn as Record<string, unknown>).val ?? "") || undefined : undefined,
      paragraph: {
        ...paragraphProps,
        headingLevel,
        styleId
      },
      run: runProps
    });
  }

  return { defaults, styles };
}

function resolveStyle(
  styleId: string | undefined,
  styleMap: Map<string, StyleDefinition>,
  cache: Map<string, ResolvedParagraphStyle>,
  defaults: ResolvedParagraphStyle
): ResolvedParagraphStyle {
  if (!styleId) {
    return defaults;
  }

  const cached = cache.get(styleId);

  if (cached) {
    return cached;
  }

  const style = styleMap.get(styleId);

  if (!style) {
    return defaults;
  }

  const base = style.basedOn ? resolveStyle(style.basedOn, styleMap, cache, defaults) : defaults;
  const resolved = {
    paragraph: mergeParagraphProperties(base.paragraph, style.paragraph),
    run: mergeRunProperties(base.run, style.run)
  };

  cache.set(styleId, resolved);
  return resolved;
}

function parseNumbering(numberingXml: string | null): NumberingDefinition {
  const numbering: NumberingDefinition = {
    levels: new Map(),
    nums: new Map()
  };

  if (!numberingXml) {
    return numbering;
  }

  const parsed = objectXmlParser.parse(numberingXml) as Record<string, unknown>;
  const root = parsed.numbering as Record<string, unknown> | undefined;

  for (const abstractNum of toArray(root?.abstractNum as Record<string, unknown> | Array<Record<string, unknown>> | undefined)) {
    const abstractNumId = typeof abstractNum.abstractNumId === "string" ? abstractNum.abstractNumId : undefined;

    if (!abstractNumId) {
      continue;
    }

    for (const level of toArray(abstractNum.lvl as Record<string, unknown> | Array<Record<string, unknown>> | undefined)) {
      const ilvl = typeof level.ilvl === "string" ? level.ilvl : undefined;

      if (!ilvl) {
        continue;
      }

      const pPr = level.pPr as Record<string, unknown> | undefined;
      const ind = pPr?.ind as Record<string, unknown> | undefined;

      numbering.levels.set(`${abstractNumId}:${ilvl}`, {
        format: typeof level.numFmt === "object" && level.numFmt ? String((level.numFmt as Record<string, unknown>).val ?? "bullet") : "bullet",
        leftIndent: ind ? twipsToPoints(String(ind.left ?? "")) : undefined,
        markerTemplate: typeof level.lvlText === "object" && level.lvlText ? String((level.lvlText as Record<string, unknown>).val ?? "•") : "•",
        start: typeof level.start === "object" && level.start ? toNumber(String((level.start as Record<string, unknown>).val ?? "")) ?? 1 : 1
      });
    }
  }

  for (const num of toArray(root?.num as Record<string, unknown> | Array<Record<string, unknown>> | undefined)) {
    const numId = typeof num.numId === "string" ? num.numId : undefined;
    const abstractNumId = typeof num.abstractNumId === "object" && num.abstractNumId
      ? String((num.abstractNumId as Record<string, unknown>).val ?? "")
      : undefined;

    if (numId && abstractNumId) {
      numbering.nums.set(numId, abstractNumId);
    }
  }

  return numbering;
}

function parsePageSettings(documentXml: string): DocumentPageSettings {
  const parsed = objectXmlParser.parse(documentXml) as Record<string, unknown>;
  const sectPr = (parsed.document as Record<string, unknown> | undefined)?.body
    && typeof (parsed.document as Record<string, unknown>).body === "object"
    ? ((parsed.document as Record<string, unknown>).body as Record<string, unknown>).sectPr as Record<string, unknown> | undefined
    : undefined;
  const pageSize = sectPr?.pgSz as Record<string, unknown> | undefined;
  const pageMargin = sectPr?.pgMar as Record<string, unknown> | undefined;

  return {
    width: twipsToPoints(typeof pageSize?.w === "string" ? pageSize.w : undefined) ?? DEFAULT_PAGE.width,
    height: twipsToPoints(typeof pageSize?.h === "string" ? pageSize.h : undefined) ?? DEFAULT_PAGE.height,
    marginTop: twipsToPoints(typeof pageMargin?.top === "string" ? pageMargin.top : undefined) ?? DEFAULT_PAGE.marginTop,
    marginRight: twipsToPoints(typeof pageMargin?.right === "string" ? pageMargin.right : undefined) ?? DEFAULT_PAGE.marginRight,
    marginBottom: twipsToPoints(typeof pageMargin?.bottom === "string" ? pageMargin.bottom : undefined) ?? DEFAULT_PAGE.marginBottom,
    marginLeft: twipsToPoints(typeof pageMargin?.left === "string" ? pageMargin.left : undefined) ?? DEFAULT_PAGE.marginLeft
  };
}

function buildListInfo(
  paragraph: ParagraphProperties,
  numbering: NumberingDefinition,
  counters: Map<string, number[]>
): WordParagraphBlock["list"] {
  if (!paragraph.numId) {
    return null;
  }

  const abstractNumId = numbering.nums.get(paragraph.numId);

  if (!abstractNumId) {
    return null;
  }

  const level = paragraph.ilvl ?? 0;
  const levelDefinition = numbering.levels.get(`${abstractNumId}:${level}`);

  if (!levelDefinition) {
    return null;
  }

  if (paragraph.indentLeft === undefined && levelDefinition.leftIndent !== undefined) {
    paragraph.indentLeft = levelDefinition.leftIndent;
  }

  if (paragraph.firstLineIndent === undefined) {
    paragraph.firstLineIndent = 0;
  }

  if (levelDefinition.format === "bullet") {
    return {
      kind: "bullet",
      level,
      marker: "-"
    };
  }

  const counterList = counters.get(paragraph.numId) ?? [];
  counterList[level] = (counterList[level] ?? levelDefinition.start - 1) + 1;
  counterList.length = level + 1;
  counters.set(paragraph.numId, counterList);

  const marker = levelDefinition.markerTemplate.replace(/%(\d+)/g, (_match, value) => {
    const index = Number.parseInt(value, 10) - 1;
    return String(counterList[index] ?? 1);
  });

  return {
    kind: "number",
    level,
    marker: marker || `${counterList[level]}.`
  };
}

function extractRunsFromContainer(
  entries: OrderedXmlEntry[],
  defaults: ResolvedParagraphStyle,
  paragraphStyle: ResolvedParagraphStyle,
  styleMap: Map<string, StyleDefinition>,
  styleCache: Map<string, ResolvedParagraphStyle>
): WordRunModel[] {
  const runs: WordRunModel[] = [];

  function pushTextRun(runEntries: OrderedXmlEntry[]) {
    const directRunProps = parseRunPropertiesFromOrdered(getOrderedChildren(runEntries, "rPr"));
    const characterStyle = resolveStyle(directRunProps.runStyleId, styleMap, styleCache, defaults);
    const effectiveRunProps = mergeRunProperties(
      mergeRunProperties(paragraphStyle.run, characterStyle.run),
      directRunProps
    );
    const textParts: string[] = [];

    for (const entry of runEntries) {
      const name = getOrderedEntryName(entry);

      if (name === "t") {
        textParts.push(getTextValue(getOrderedChildren([entry], "t")[0]));
      }

      if (name === "tab") {
        textParts.push("    ");
      }

      if (name === "br" || name === "cr") {
        textParts.push("\n");
      }
    }

    const text = textParts.join("");

    if (!text) {
      return;
    }

    runs.push({
      text,
      bold: effectiveRunProps.bold ?? false,
      color: effectiveRunProps.color ?? DEFAULT_TEXT_COLOR,
      fontFamily: effectiveRunProps.fontFamily,
      fontSize: effectiveRunProps.fontSize ?? paragraphStyle.paragraph.fontSize ?? DEFAULT_FONT_SIZE,
      italic: effectiveRunProps.italic ?? false,
      underline: effectiveRunProps.underline ?? false
    });
  }

  for (const entry of entries) {
    const name = getOrderedEntryName(entry);

    if (name === "r") {
      pushTextRun(getOrderedChildren([entry], "r"));
    }

    if (name === "hyperlink") {
      for (const hyperlinkChild of getOrderedChildren([entry], "hyperlink")) {
        if (getOrderedEntryName(hyperlinkChild) === "r") {
          pushTextRun(getOrderedChildren([hyperlinkChild], "r"));
        }
      }
    }
  }

  return runs;
}

function parseParagraphEntry(
  paragraphEntries: OrderedXmlEntry[],
  defaults: ResolvedParagraphStyle,
  styleMap: Map<string, StyleDefinition>,
  numbering: NumberingDefinition,
  styleCache: Map<string, ResolvedParagraphStyle>,
  counters: Map<string, number[]>
): WordParagraphBlock | null {
  const directParagraphProps = parseParagraphPropertiesFromOrdered(getOrderedChildren(paragraphEntries, "pPr"));
  const baseStyle = resolveStyle(directParagraphProps.styleId, styleMap, styleCache, defaults);
  const paragraphProps = mergeParagraphProperties(baseStyle.paragraph, directParagraphProps);
  const runs = extractRunsFromContainer(paragraphEntries, defaults, baseStyle, styleMap, styleCache);
  const list = buildListInfo(paragraphProps, numbering, counters);

  if (runs.length === 0 && !list) {
    return null;
  }

  return normalizeParagraphBlock(paragraphProps, runs.length > 0 ? runs : [createDefaultRunModel(paragraphProps)], list);
}

function flattenTableEntry(
  tableEntries: OrderedXmlEntry[],
  defaults: ResolvedParagraphStyle,
  styleMap: Map<string, StyleDefinition>,
  numbering: NumberingDefinition,
  styleCache: Map<string, ResolvedParagraphStyle>,
  counters: Map<string, number[]>
): WordParagraphBlock[] {
  const blocks: WordParagraphBlock[] = [];

  for (const rowEntry of getOrderedChildren(tableEntries, "tr")) {
    const cellTexts: string[] = [];

    for (const cellEntry of getOrderedChildren([rowEntry], "tc")) {
      const paragraphs = getOrderedChildren(getOrderedChildren([cellEntry], "tc"), "p");
      const paragraphTexts: string[] = [];

      for (const paragraphEntry of paragraphs) {
        const block = parseParagraphEntry(
          getOrderedChildren([paragraphEntry], "p"),
          defaults,
          styleMap,
          numbering,
          styleCache,
          counters
        );

        if (block) {
          paragraphTexts.push(block.runs.map((run) => run.text).join(""));
        }
      }

      if (paragraphTexts.length > 0) {
        cellTexts.push(paragraphTexts.join(" "));
      }
    }

    if (cellTexts.length > 0) {
      blocks.push(normalizeParagraphBlock({}, [
        {
          text: cellTexts.join(TABLE_CELL_SEPARATOR),
          bold: false,
          color: DEFAULT_TEXT_COLOR,
          fontSize: DEFAULT_FONT_SIZE,
          italic: false,
          underline: false
        }
      ], null));
    }
  }

  return blocks;
}

async function loadDocxXml(file: File) {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const documentXml = await zip.file("word/document.xml")?.async("string");

  if (!documentXml) {
    throw new Error("This Word file did not contain document.xml.");
  }

  const stylesXml = await zip.file("word/styles.xml")?.async("string") ?? null;
  const numberingXml = await zip.file("word/numbering.xml")?.async("string") ?? null;

  return {
    documentXml,
    numberingXml,
    stylesXml
  };
}

export async function extractWordDocumentModel(file: File): Promise<WordDocumentModel> {
  const { documentXml, stylesXml, numberingXml } = await loadDocxXml(file);
  const ordered = orderedXmlParser.parse(documentXml) as OrderedXmlEntry[];
  const documentEntries = getOrderedChildren(ordered, "document");
  const bodyEntries = getOrderedChildren(documentEntries, "body");
  const { defaults, styles } = parseStyles(stylesXml);
  const numbering = parseNumbering(numberingXml);
  const styleCache = new Map<string, ResolvedParagraphStyle>();
  const counters = new Map<string, number[]>();
  const blocks: WordParagraphBlock[] = [];

  for (const entry of bodyEntries) {
    const name = getOrderedEntryName(entry);

    if (name === "p") {
      const block = parseParagraphEntry(
        getOrderedChildren([entry], "p"),
        defaults,
        styles,
        numbering,
        styleCache,
        counters
      );

      if (block) {
        blocks.push(block);
      }
    }

    if (name === "tbl") {
      blocks.push(
        ...flattenTableEntry(
          getOrderedChildren([entry], "tbl"),
          defaults,
          styles,
          numbering,
          styleCache,
          counters
        )
      );
    }
  }

  return {
    blocks,
    page: parsePageSettings(documentXml)
  };
}

type FontSet = {
  bold: PDFFont;
  boldItalic: PDFFont;
  italic: PDFFont;
  regular: PDFFont;
};

type StandardFontFamily = "helvetica" | "times" | "courier";

type PdfRenderContext = {
  document: PDFDocument;
  fonts: {
    helvetica: FontSet;
    times: FontSet;
    courier: FontSet;
    unicodeFallback: PDFFont | null;
  };
  page: PDFPage;
  settings: DocumentPageSettings;
  y: number;
};

type StyledToken = {
  bold: boolean;
  color: string;
  fontFamily?: string;
  fontSize: number;
  italic: boolean;
  text: string;
  underline: boolean;
};

type LineFragment = StyledToken & {
  width: number;
};

type ParagraphLine = {
  fragments: LineFragment[];
  markerWidth: number;
  marker?: StyledToken;
};

function pickFontFamily(run: StyledToken): StandardFontFamily {
  const family = run.fontFamily?.toLowerCase() ?? "";

  if (family.includes("courier") || family.includes("mono")) {
    return "courier";
  }

  if (family.includes("times") || family.includes("serif") || family.includes("georgia")) {
    return "times";
  }

  return "helvetica";
}

function getPdfFont(context: PdfRenderContext, run: StyledToken): PDFFont {
  const family = context.fonts[pickFontFamily(run)];
  const preferredFont = run.bold && run.italic
    ? family.boldItalic
    : run.bold
      ? family.bold
      : run.italic
        ? family.italic
        : family.regular;

  if (canRenderText(preferredFont, run.text, run.fontSize)) {
    return preferredFont;
  }

  if (context.fonts.unicodeFallback && canRenderText(context.fonts.unicodeFallback, run.text, run.fontSize)) {
    return context.fonts.unicodeFallback;
  }

  return preferredFont;
}

function canRenderText(font: PDFFont, text: string, size: number) {
  try {
    font.widthOfTextAtSize(text, Math.max(size, DEFAULT_FONT_PROBE_SIZE));
    return true;
  } catch {
    return false;
  }
}

function documentNeedsUnicodeFont(model: WordDocumentModel) {
  return model.blocks.some((block) =>
    block.runs.some((run) => run.text.split("").some((character) => character.charCodeAt(0) > 255))
  );
}

function normalizeRgb(hex: string) {
  const value = hex.replace("#", "").padEnd(6, "0");
  return rgb(
    Number.parseInt(value.slice(0, 2), 16) / 255,
    Number.parseInt(value.slice(2, 4), 16) / 255,
    Number.parseInt(value.slice(4, 6), 16) / 255
  );
}

function tokenizeRuns(runs: WordRunModel[]): StyledToken[] {
  const tokens: StyledToken[] = [];

  for (const run of runs) {
    const parts = run.text.replace(/\t/g, "    ").split(/(\n| +)/);

    for (const part of parts) {
      if (!part) {
        continue;
      }

      tokens.push({
        text: part,
        bold: run.bold,
        color: run.color,
        fontFamily: run.fontFamily,
        fontSize: run.fontSize,
        italic: run.italic,
        underline: run.underline
      });
    }
  }

  return tokens;
}

function splitTokenToFit(
  context: PdfRenderContext,
  token: StyledToken,
  availableWidth: number
): [StyledToken, StyledToken | null] {
  const font = getPdfFont(context, token);
  let consumed = "";
  let index = 0;

  while (index < token.text.length) {
    const next = consumed + token.text[index];
    const width = font.widthOfTextAtSize(next, token.fontSize);

    if (width > availableWidth && consumed) {
      break;
    }

    consumed = next;
    index += 1;

    if (width > availableWidth) {
      break;
    }
  }

  const head = {
    ...token,
    text: consumed || token.text[0]
  };
  const tailText = token.text.slice(head.text.length);

  return [
    head,
    tailText
      ? {
          ...token,
          text: tailText
        }
      : null
  ];
}

function buildParagraphLines(
  context: PdfRenderContext,
  block: WordParagraphBlock
): ParagraphLine[] {
  const markerText = block.list ? `${block.list.marker} ` : "";
  const markerRun: StyledToken | undefined = block.list
    ? {
        text: markerText,
        bold: block.runs[0]?.bold ?? false,
        color: block.runs[0]?.color ?? DEFAULT_TEXT_COLOR,
        fontFamily: block.runs[0]?.fontFamily,
        fontSize: block.runs[0]?.fontSize ?? block.style.fontSize,
        italic: block.runs[0]?.italic ?? false,
        underline: false
      }
    : undefined;
  const markerWidth = markerRun ? getPdfFont(context, markerRun).widthOfTextAtSize(markerRun.text, markerRun.fontSize) + LIST_GAP : 0;
  const contentTokens = tokenizeRuns(block.runs);
  const lines: ParagraphLine[] = [];
  let current: ParagraphLine = {
    fragments: [],
    marker: markerRun,
    markerWidth
  };

  function getAvailableWidth(lineIndex: number) {
    const baseX = context.settings.marginLeft + block.style.indentLeft;
    const textStartX = markerRun
      ? baseX + markerWidth
      : lineIndex === 0
        ? baseX + Math.max(0, block.style.firstLineIndent)
        : baseX;

    return context.settings.width - context.settings.marginRight - textStartX;
  }

  function pushCurrentLine() {
    if (current.fragments.length === 0 && !current.marker) {
      return;
    }

    lines.push(current);
    current = {
      fragments: [],
      markerWidth,
      marker: undefined
    };
  }

  for (let tokenIndex = 0; tokenIndex < contentTokens.length; tokenIndex += 1) {
    let token: StyledToken | null = contentTokens[tokenIndex] ?? null;

    if (!token) {
      continue;
    }

    if (token.text === "\n") {
      pushCurrentLine();
      continue;
    }

    while (token) {
      const lineIndex = lines.length;
      const font = getPdfFont(context, token);
      const width = font.widthOfTextAtSize(token.text, token.fontSize);
      const availableWidth = getAvailableWidth(lineIndex);
      const currentWidth = current.fragments.reduce((sum, fragment) => sum + fragment.width, 0);

      if (/^ +$/.test(token.text) && current.fragments.length === 0) {
        break;
      }

      if (currentWidth + width <= availableWidth || current.fragments.length === 0) {
        if (currentWidth + width <= availableWidth) {
          current.fragments.push({ ...token, width });
          break;
        }

        const [head, tail] = splitTokenToFit(context, token, availableWidth);
        current.fragments.push({
          ...head,
          width: getPdfFont(context, head).widthOfTextAtSize(head.text, head.fontSize)
        });
        pushCurrentLine();
        token = tail;
        continue;
      }

      pushCurrentLine();
    }
  }

  pushCurrentLine();
  return lines;
}

function ensurePage(context: PdfRenderContext, requiredHeight: number) {
  if (context.y - requiredHeight >= context.settings.marginBottom) {
    return;
  }

  context.page = context.document.addPage([context.settings.width, context.settings.height]);
  context.y = context.settings.height - context.settings.marginTop;
}

function drawParagraph(context: PdfRenderContext, block: WordParagraphBlock) {
  if (block.style.pageBreakBefore) {
    context.page = context.document.addPage([context.settings.width, context.settings.height]);
    context.y = context.settings.height - context.settings.marginTop;
  }

  context.y -= block.style.spacingBefore;
  const lines = buildParagraphLines(context, block);
  const baseIndent = context.settings.marginLeft + block.style.indentLeft;

  for (const [lineIndex, line] of lines.entries()) {
    const lineHeight = Math.max(
      block.style.lineHeight,
      ...line.fragments.map((fragment) => fragment.fontSize * 1.25),
      line.marker ? line.marker.fontSize * 1.25 : 0
    );
    ensurePage(context, lineHeight + block.style.spacingAfter);
    const textStartX = line.marker
      ? baseIndent + line.markerWidth
      : lineIndex === 0
        ? baseIndent + Math.max(0, block.style.firstLineIndent)
        : baseIndent;
    const contentWidth = line.fragments.reduce((sum, fragment) => sum + fragment.width, 0);
    let offsetX = 0;

    if (!line.marker) {
      const availableWidth = context.settings.width - context.settings.marginRight - textStartX;

      if (block.style.align === "center") {
        offsetX = Math.max(0, (availableWidth - contentWidth) / 2);
      }

      if (block.style.align === "right") {
        offsetX = Math.max(0, availableWidth - contentWidth);
      }
    }

    const baselineY = context.y - Math.max(...line.fragments.map((fragment) => fragment.fontSize), block.style.fontSize);

    if (line.marker) {
      const markerFont = getPdfFont(context, line.marker);
      context.page.drawText(line.marker.text, {
        x: baseIndent,
        y: baselineY,
        size: line.marker.fontSize,
        font: markerFont,
        color: normalizeRgb(line.marker.color)
      });
    }

    let currentX = textStartX + offsetX;

    for (const fragment of line.fragments) {
      const font = getPdfFont(context, fragment);

      context.page.drawText(fragment.text, {
        x: currentX,
        y: baselineY,
        size: fragment.fontSize,
        font,
        color: normalizeRgb(fragment.color)
      });

      if (fragment.underline) {
        context.page.drawLine({
          start: { x: currentX, y: baselineY - 1 },
          end: { x: currentX + fragment.width, y: baselineY - 1 },
          thickness: Math.max(0.6, fragment.fontSize / 18),
          color: normalizeRgb(fragment.color)
        });
      }

      currentX += fragment.width;
    }

    context.y -= lineHeight;
  }

  context.y -= block.style.spacingAfter;
}

async function embedFonts(document: PDFDocument): Promise<PdfRenderContext["fonts"]> {
  const unicodeFontPath = await resolveUnicodeFontPath();
  let unicodeFallback: PDFFont | null = null;

  if (unicodeFontPath) {
    document.registerFontkit(fontkit);
    unicodeFallback = await document.embedFont(new Uint8Array(await readFile(unicodeFontPath)), {
      subset: true
    });
  }

  return {
    helvetica: {
      regular: await document.embedFont(StandardFonts.Helvetica),
      bold: await document.embedFont(StandardFonts.HelveticaBold),
      italic: await document.embedFont(StandardFonts.HelveticaOblique),
      boldItalic: await document.embedFont(StandardFonts.HelveticaBoldOblique)
    },
    times: {
      regular: await document.embedFont(StandardFonts.TimesRoman),
      bold: await document.embedFont(StandardFonts.TimesRomanBold),
      italic: await document.embedFont(StandardFonts.TimesRomanItalic),
      boldItalic: await document.embedFont(StandardFonts.TimesRomanBoldItalic)
    },
    courier: {
      regular: await document.embedFont(StandardFonts.Courier),
      bold: await document.embedFont(StandardFonts.CourierBold),
      italic: await document.embedFont(StandardFonts.CourierOblique),
      boldItalic: await document.embedFont(StandardFonts.CourierBoldOblique)
    },
    unicodeFallback
  };
}

export async function convertWordToPdf(files: File[]): Promise<ToolExecutionArtifact> {
  const source = files[0];

  if (!source) {
    throw new Error("Please add a Word file before converting.");
  }

  const model = await extractWordDocumentModel(source);

  if (model.blocks.length === 0) {
    throw new Error("This Word document did not contain any extractable content.");
  }

  const document = await PDFDocument.create();
  const fonts = await embedFonts(document);

  if (!fonts.unicodeFallback && documentNeedsUnicodeFont(model)) {
    throw new Error(
      "This Word document contains characters that need a Unicode font, but no compatible fallback font was found."
    );
  }

  const page = document.addPage([model.page.width, model.page.height]);
  const context: PdfRenderContext = {
    document,
    fonts,
    page,
    settings: model.page,
    y: model.page.height - model.page.marginTop
  };

  for (const block of model.blocks) {
    drawParagraph(context, block);
  }

  const baseName = source.name.replace(/\.docx$/i, "");

  return {
    filename: `${baseName || "converted-document"}.pdf`,
    mimeType: "application/pdf",
    bytes: toArrayBuffer(await document.save({ useObjectStreams: false }))
  };
}
