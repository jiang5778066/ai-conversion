import type { Metadata } from "next";

import { getLocaleAlternates, normalizeLocale } from "../i18n/config";

export const siteUrl = "https://aiconversionhub.com";

type MetadataInput = {
  locale: string;
  path: string;
  title: string;
  description: string;
};

export function buildLocalizedMetadata(input: MetadataInput): Metadata {
  const locale = normalizeLocale(input.locale);
  const normalizedPath = input.path.startsWith("/") ? input.path : `/${input.path}`;
  const alternatePaths = getLocaleAlternates(normalizedPath);

  return {
    title: input.title,
    description: input.description,
    alternates: {
      canonical: `${siteUrl}/${locale}${normalizedPath}`,
      languages: {
        en: `${siteUrl}${alternatePaths.en}`,
        es: `${siteUrl}${alternatePaths.es}`,
        ja: `${siteUrl}${alternatePaths.ja}`,
        zh: `${siteUrl}${alternatePaths.zh}`,
        "x-default": `${siteUrl}${alternatePaths["x-default"]}`
      }
    },
    openGraph: {
      title: input.title,
      description: input.description,
      url: `${siteUrl}/${locale}${normalizedPath}`,
      siteName: "AI Conversion Hub",
      locale
    }
  };
}
