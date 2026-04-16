export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const themeStorageKey = "aich-theme";

export function resolveThemePreference(
  preference: ThemePreference,
  systemPrefersDark: boolean
): ResolvedTheme {
  if (preference === "system") {
    return systemPrefersDark ? "dark" : "light";
  }

  return preference;
}

export function getNextThemePreference(currentResolvedTheme: ResolvedTheme): Exclude<ThemePreference, "system"> {
  return currentResolvedTheme === "dark" ? "light" : "dark";
}
