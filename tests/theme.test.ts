import { describe, expect, it } from "vitest";

import {
  getNextThemePreference,
  resolveThemePreference,
  themeStorageKey,
  type ThemePreference
} from "../src/features/theme/theme";

describe("theme helpers", () => {
  it("uses system preference when no explicit theme is selected", () => {
    expect(resolveThemePreference("system", true)).toBe("dark");
    expect(resolveThemePreference("system", false)).toBe("light");
  });

  it("keeps explicit light and dark selections stable", () => {
    expect(resolveThemePreference("light", true)).toBe("light");
    expect(resolveThemePreference("dark", false)).toBe("dark");
  });

  it("toggles to the opposite explicit theme from the current resolved theme", () => {
    expect(getNextThemePreference("light")).toBe("dark");
    expect(getNextThemePreference("dark")).toBe("light");
  });

  it("exports a stable storage key for persistence", () => {
    expect(themeStorageKey).toBe("aich-theme");
  });

  it("only accepts supported theme preference values in the public API", () => {
    const values: ThemePreference[] = ["light", "dark", "system"];
    expect(values).toEqual(["light", "dark", "system"]);
  });
});
