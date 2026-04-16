export type AIActionId =
  | "summarize-document"
  | "translate-document"
  | "clean-up-ocr"
  | "suggest-next-step";

export type AIActionDefinition = {
  id: AIActionId;
  label: string;
  description: string;
  requiredPlan: "free" | "pro";
};

export const AI_ACTIONS: Record<AIActionId, AIActionDefinition> = {
  "summarize-document": {
    id: "summarize-document",
    label: "Summarize",
    description: "Create a concise summary after conversion or OCR.",
    requiredPlan: "pro"
  },
  "translate-document": {
    id: "translate-document",
    label: "Translate",
    description: "Prepare translated output after extraction.",
    requiredPlan: "pro"
  },
  "clean-up-ocr": {
    id: "clean-up-ocr",
    label: "Clean up OCR",
    description: "Improve OCR readability before export.",
    requiredPlan: "pro"
  },
  "suggest-next-step": {
    id: "suggest-next-step",
    label: "Suggest next step",
    description: "Recommend the most useful follow-up workflow.",
    requiredPlan: "free"
  }
};
