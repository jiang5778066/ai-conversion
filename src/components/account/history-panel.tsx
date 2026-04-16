"use client";

import { useEffect, useState } from "react";

import { getUiCopy } from "@/content/ui";
import type { LocaleCode } from "@/features/i18n/types";
import type { HistoryEntry } from "@/features/history/types";

export function HistoryPanel({ locale = "en" }: { locale?: LocaleCode }) {
  const ui = getUiCopy(locale);
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      try {
        const response = await fetch("/api/history", {
          cache: "no-store"
        });

        if (!response.ok) {
          throw new Error("History request failed.");
        }

        const payload = (await response.json()) as { entries?: HistoryEntry[] };

        if (active) {
          setEntries(payload.entries ?? []);
        }
      } catch {
        if (active) {
          setEntries([]);
        }
      } finally {
        if (active) {
          setHasLoaded(true);
        }
      }
    }

    function handleRefresh() {
      void loadHistory();
    }

    void loadHistory();
    window.addEventListener("aich-history-updated", handleRefresh);

    return () => {
      active = false;
      window.removeEventListener("aich-history-updated", handleRefresh);
    };
  }, []);

  if (hasLoaded && entries.length === 0) {
    return <p className="subtle-copy">{ui.history.empty}</p>;
  }

  if (!hasLoaded) {
    return null;
  }

  return (
    <div className="history-stack">
      {entries.map((entry) => (
        <article className="history-item" key={entry.id}>
          <div>
            <strong>{entry.toolSlug}</strong>
            <p>{entry.filename}</p>
          </div>
          <div>
            <span>{entry.mode}</span>
            <time dateTime={entry.timestamp}>{new Date(entry.timestamp).toLocaleString()}</time>
          </div>
        </article>
      ))}
    </div>
  );
}
