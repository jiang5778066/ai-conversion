"use client";

import { useMemo, useSyncExternalStore } from "react";

import { getUiCopy } from "@/content/ui";
import type { LocaleCode } from "@/features/i18n/types";
import {
  getNextThemePreference,
  resolveThemePreference,
  themeStorageKey,
  type ResolvedTheme,
  type ThemePreference
} from "@/features/theme/theme";

function readStoredThemePreference(): ThemePreference {
  if (typeof window === "undefined") {
    return "system";
  }

  const raw = window.localStorage.getItem(themeStorageKey);

  if (raw === "light" || raw === "dark" || raw === "system") {
    return raw;
  }

  return "system";
}

function getResolvedTheme(preference: ThemePreference): ResolvedTheme {
  if (typeof window === "undefined") {
    return "light";
  }

  return resolveThemePreference(
    preference,
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

function applyTheme(theme: ResolvedTheme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

const themeListeners = new Set<() => void>();

function notifyThemeListeners() {
  themeListeners.forEach((listener) => {
    listener();
  });
}

function getThemeSnapshot(): ResolvedTheme {
  if (typeof document !== "undefined") {
    const currentTheme = document.documentElement.dataset.theme;

    if (currentTheme === "light" || currentTheme === "dark") {
      return currentTheme;
    }
  }

  return getResolvedTheme(readStoredThemePreference());
}

function subscribeToTheme(callback: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  themeListeners.add(callback);

  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const handleSystemThemeChange = () => {
    if (readStoredThemePreference() !== "system") {
      return;
    }

    applyTheme(getResolvedTheme("system"));
    notifyThemeListeners();
  };
  const handleStorageChange = (event: StorageEvent) => {
    if (event.key !== null && event.key !== themeStorageKey) {
      return;
    }

    applyTheme(getThemeSnapshot());
    notifyThemeListeners();
  };

  media.addEventListener("change", handleSystemThemeChange);
  window.addEventListener("storage", handleStorageChange);

  return () => {
    themeListeners.delete(callback);
    media.removeEventListener("change", handleSystemThemeChange);
    window.removeEventListener("storage", handleStorageChange);
  };
}

function SunIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
      <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 2.5v2.2M12 19.3v2.2M21.5 12h-2.2M4.7 12H2.5M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6M18.7 18.7l-1.6-1.6M6.9 6.9 5.3 5.3" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
      <path d="M20 14.2a8.5 8.5 0 1 1-9.9-10 7.2 7.2 0 0 0 9.9 10Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

export function ThemeToggle({ locale }: { locale: LocaleCode }) {
  const ui = getUiCopy(locale);
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    (): ResolvedTheme => "light"
  );
  const label = useMemo(
    () => (theme === "dark" ? ui.theme.switchToLight : ui.theme.switchToDark),
    [theme, ui.theme.switchToDark, ui.theme.switchToLight]
  );

  function toggleTheme() {
    const nextPreference = getNextThemePreference(theme);
    window.localStorage.setItem(themeStorageKey, nextPreference);
    applyTheme(nextPreference);
    notifyThemeListeners();
  }

  return (
    <button
      aria-label={label}
      className="theme-toggle"
      onClick={toggleTheme}
      title={label}
      type="button"
    >
      <span className="theme-toggle__icon" aria-hidden="true">
        {theme === "dark" ? <SunIcon /> : <MoonIcon />}
      </span>
    </button>
  );
}
