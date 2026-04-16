export function normalizeEmailAddress(value: string): string {
  const trimmed = value.trim().toLowerCase();

  return trimmed
    .replace(/^["'<\s]+/, "")
    .replace(/["'>\s]+$/, "");
}
