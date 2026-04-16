import { describe, expect, it } from "vitest";

import { buildLocalizedMetadata } from "../src/features/seo/metadata";

describe("localized metadata", () => {
  it("creates canonical and alternate links for localized tool pages", () => {
    const metadata = buildLocalizedMetadata({
      locale: "es",
      path: "/pdf-to-word",
      title: "PDF a Word privado",
      description: "Convierte PDF a Word con flujos privados y mejorados con IA."
    });

    expect(metadata.alternates?.canonical).toBe("https://aiconversionhub.com/es/pdf-to-word");
    expect(metadata.alternates?.languages).toEqual({
      en: "https://aiconversionhub.com/en/pdf-to-word",
      es: "https://aiconversionhub.com/es/pdf-to-word",
      ja: "https://aiconversionhub.com/ja/pdf-to-word",
      zh: "https://aiconversionhub.com/zh/pdf-to-word",
      "x-default": "https://aiconversionhub.com/en/pdf-to-word"
    });
  });
});
