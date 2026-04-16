import Link from "next/link";

import { getUiCopy } from "@/content/ui";
import type { LocaleCode } from "@/features/i18n/types";
import type { ToolDefinition } from "@/features/tools/types";

type ToolCardProps = {
  locale: LocaleCode;
  tool: ToolDefinition;
};

export function ToolCard({ locale, tool }: ToolCardProps) {
  const copy = tool.copy[locale];
  const ui = getUiCopy(locale);

  return (
    <Link className="tool-card" href={`/${locale}/${tool.slug}`}>
      <div className="tool-card__eyebrow">{copy.eyebrow}</div>
      <h3>{copy.title}</h3>
      <p>{copy.description}</p>
      <ul className="tool-card__list">
        {copy.benefits.slice(0, 2).map((benefit) => (
          <li key={benefit}>{benefit}</li>
        ))}
      </ul>
      <span className={tool.category === "media" ? "tool-chip tool-chip--secondary" : "tool-chip"}>
        {tool.category === "media" ? ui.toolCard.secondaryUtility : ui.toolCard.documentWorkflow}
      </span>
    </Link>
  );
}
