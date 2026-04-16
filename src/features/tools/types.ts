import type { AIActionId } from "../ai/catalog";
import type { LocaleCode } from "../i18n/types";

export type ToolCategory = "document" | "media";
export type ProcessingMode = "local" | "hybrid" | "server";
export type PlanId = "free" | "pro";

export type ToolCopy = {
  title: string;
  eyebrow: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  heroTitle: string;
  heroBody: string;
  benefits: string[];
  faqs: Array<{ question: string; answer: string }>;
};

export type ProcessingDisclosure = {
  mode: ProcessingMode;
  uploadRequired: boolean;
  acknowledgementRequired: boolean;
  copy: Record<
    LocaleCode,
    {
      retentionSummary: string;
      privacyMessage: string;
    }
  >;
};

export type ToolDefinition = {
  id: string;
  slug: string;
  category: ToolCategory;
  isPrimary: boolean;
  supportedLocales: LocaleCode[];
  accepts: string[];
  outputs: string[];
  processing: ProcessingDisclosure;
  aiActions: AIActionId[];
  requiresPlan: PlanId;
  maxAnonymousExecutionsPerDay: number;
  relatedToolSlugs: string[];
  copy: Record<LocaleCode, ToolCopy>;
};

export type ToolExecutionWarning = {
  code:
    | "upgrade-required"
    | "disclosure-required"
    | "unsupported"
    | "validation"
    | "fidelity-fallback"
    | "ocr-applied";
  message: string;
};

export type ToolExecutionArtifact = {
  filename: string;
  mimeType: string;
  bytes: ArrayBuffer;
};

export type ToolExecutionResult = {
  status: "success" | "blocked";
  message: string;
  artifacts: ToolExecutionArtifact[];
  followUpActionIds: AIActionId[];
  warnings: ToolExecutionWarning[];
  usedServerAssist: boolean;
};
