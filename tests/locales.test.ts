import { describe, expect, it } from "vitest";

import {
  defaultLocale,
  getLocaleAlternates,
  getLocaleSwitchPath,
  isSupportedLocale,
  locales,
  normalizeLocale
} from "../src/features/i18n/config";

describe("locale configuration", () => {
  it("supports the public launch locales", () => {
    expect(locales.map((locale) => locale.code)).toEqual(["en", "es", "ja", "zh"]);
    expect(defaultLocale).toBe("en");
  });

  it("normalizes unsupported locales to the default locale", () => {
    expect(isSupportedLocale("ja")).toBe(true);
    expect(isSupportedLocale("fr")).toBe(false);
    expect(normalizeLocale("fr")).toBe("en");
  });

  it("builds alternate language paths for localized SEO", () => {
    expect(getLocaleAlternates("/pricing")).toEqual({
      en: "/en/pricing",
      es: "/es/pricing",
      ja: "/ja/pricing",
      zh: "/zh/pricing",
      "x-default": "/en/pricing"
    });
  });

  it("switches locale in-place without dropping the current route", () => {
    expect(getLocaleSwitchPath("/zh/pricing", "en")).toBe("/en/pricing");
    expect(getLocaleSwitchPath("/ja/account/billing", "es")).toBe("/es/account/billing");
    expect(getLocaleSwitchPath("/en/pdf-to-word", "zh")).toBe("/zh/pdf-to-word");
  });
});
