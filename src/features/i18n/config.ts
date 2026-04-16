import type { LocaleCode, LocaleConfig } from "./types";

export const locales: LocaleConfig[] = [
  { code: "en", label: "English", isDefault: true, enabled: true },
  { code: "es", label: "Español", isDefault: false, enabled: true },
  { code: "ja", label: "日本語", isDefault: false, enabled: true },
  { code: "zh", label: "中文", isDefault: false, enabled: true }
];

export const defaultLocale: LocaleCode = "en";

export function isSupportedLocale(value: string): value is LocaleCode {
  return locales.some((locale) => locale.code === value);
}

export function normalizeLocale(value?: string): LocaleCode {
  if (!value) {
    return defaultLocale;
  }

  return isSupportedLocale(value) ? value : defaultLocale;
}

export function getLocaleAlternates(path: string): Record<LocaleCode | "x-default", string> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  return {
    en: `/en${normalizedPath}`,
    es: `/es${normalizedPath}`,
    ja: `/ja${normalizedPath}`,
    zh: `/zh${normalizedPath}`,
    "x-default": `/en${normalizedPath}`
  };
}

export function getLocaleSwitchPath(pathname: string, targetLocale: LocaleCode): string {
  const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const segments = normalizedPath.split("/");

  if (segments.length > 1 && isSupportedLocale(segments[1] ?? "")) {
    segments[1] = targetLocale;
    return segments.join("/") || `/${targetLocale}`;
  }

  if (normalizedPath === "/") {
    return `/${targetLocale}`;
  }

  return `/${targetLocale}${normalizedPath}`;
}

export function getLocaleConfig(locale: string): LocaleConfig {
  return locales.find((entry) => entry.code === normalizeLocale(locale)) ?? locales[0];
}
