import type { ProcessingMode } from "../tools/types";

export type HistoryEntry = {
  id: string;
  toolSlug: string;
  timestamp: string;
  filename: string;
  mode: ProcessingMode;
  message: string;
};
