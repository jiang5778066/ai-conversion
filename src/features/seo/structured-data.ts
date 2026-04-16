import type { LocaleCode } from "../i18n/types";
import type { ToolDefinition } from "../tools/types";
import { siteUrl } from "./metadata";

export function buildOrganizationStructuredData() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "AI Conversion Hub",
    url: siteUrl,
    description: "Private, browser-first document tools with AI-enhanced workflows."
  };
}

export function buildToolStructuredData(tool: ToolDefinition, locale: LocaleCode) {
  const copy = tool.copy[locale];

  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: copy.title,
    applicationCategory: tool.category === "document" ? "BusinessApplication" : "MultimediaApplication",
    operatingSystem: "Web Browser",
    offers: {
      "@type": "Offer",
      price: tool.requiresPlan === "free" ? "0" : "19",
      priceCurrency: "USD"
    },
    description: copy.description,
    url: `${siteUrl}/${locale}/${tool.slug}`
  };
}
