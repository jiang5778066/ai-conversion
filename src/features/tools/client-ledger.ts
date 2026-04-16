type UsageEntry = {
  count: number;
  date: string;
};

const usagePrefix = "aich_usage";

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function isBrowser() {
  return typeof window !== "undefined";
}

export function getUsageCount(toolSlug: string): number {
  if (!isBrowser()) {
    return 0;
  }

  const raw = window.localStorage.getItem(`${usagePrefix}:${toolSlug}`);

  if (!raw) {
    return 0;
  }

  const parsed = JSON.parse(raw) as UsageEntry;

  return parsed.date === getTodayKey() ? parsed.count : 0;
}

export function incrementUsageCount(toolSlug: string): void {
  if (!isBrowser()) {
    return;
  }

  const next: UsageEntry = {
    count: getUsageCount(toolSlug) + 1,
    date: getTodayKey()
  };

  window.localStorage.setItem(`${usagePrefix}:${toolSlug}`, JSON.stringify(next));
}
