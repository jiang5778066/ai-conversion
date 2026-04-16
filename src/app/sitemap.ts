import type { MetadataRoute } from "next";

import { locales } from "@/features/i18n/config";
import { siteUrl } from "@/features/seo/metadata";
import { TOOL_DEFINITIONS } from "@/features/tools/catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPaths = ["", "/pricing", "/privacy", "/terms", "/help", "/contact", "/signin", "/account", "/account/billing", "/account/history"];

  const localizedPages = locales.flatMap((locale) =>
    staticPaths.map((path) => ({
      url: `${siteUrl}/${locale.code}${path}`,
      lastModified: new Date()
    }))
  );

  const toolPages = locales.flatMap((locale) =>
    TOOL_DEFINITIONS.map((tool) => ({
      url: `${siteUrl}/${locale.code}/${tool.slug}`,
      lastModified: new Date()
    }))
  );

  return [...localizedPages, ...toolPages];
}
