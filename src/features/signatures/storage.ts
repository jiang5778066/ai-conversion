export type SavedSignature = {
  id: string;
  name: string;
  dataUrl: string;
  createdAt: string;
};

export const SIGNATURE_STORAGE_KEY = "ai-conversion.saved-signatures";
export const LAST_USED_SIGNATURE_STORAGE_KEY = "ai-conversion.last-used-signature-id";

export function createSavedSignature(name: string, dataUrl: string): SavedSignature {
  return {
    id: crypto.randomUUID(),
    name: name.trim(),
    dataUrl,
    createdAt: new Date().toISOString()
  };
}

export function upsertSavedSignature(
  signatures: SavedSignature[],
  nextSignature: SavedSignature
): SavedSignature[] {
  const remaining = signatures.filter((signature) => signature.id !== nextSignature.id);
  return [nextSignature, ...remaining];
}

export function deleteSavedSignature(signatures: SavedSignature[], signatureId: string): SavedSignature[] {
  return signatures.filter((signature) => signature.id !== signatureId);
}

export function readSavedSignatures(storage: Storage | null): SavedSignature[] {
  if (!storage || typeof storage.getItem !== "function") {
    return [];
  }

  try {
    const raw = storage.getItem(SIGNATURE_STORAGE_KEY);

    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as unknown;

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(isSavedSignature);
  } catch {
    return [];
  }
}

export function persistSavedSignatures(storage: Storage | null, signatures: SavedSignature[]): void {
  if (!storage || typeof storage.setItem !== "function") {
    return;
  }

  storage.setItem(SIGNATURE_STORAGE_KEY, JSON.stringify(signatures));
}

export function readLastUsedSignatureId(storage: Storage | null): string | null {
  if (!storage || typeof storage.getItem !== "function") {
    return null;
  }

  const value = storage.getItem(LAST_USED_SIGNATURE_STORAGE_KEY);
  return value?.trim() ? value : null;
}

export function persistLastUsedSignatureId(storage: Storage | null, signatureId: string | null): void {
  if (!storage) {
    return;
  }

  if (!signatureId) {
    if (typeof storage.removeItem === "function") {
      storage.removeItem(LAST_USED_SIGNATURE_STORAGE_KEY);
    }
    return;
  }

  if (typeof storage.setItem === "function") {
    storage.setItem(LAST_USED_SIGNATURE_STORAGE_KEY, signatureId);
  }
}

function isSavedSignature(value: unknown): value is SavedSignature {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<SavedSignature>;

  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.dataUrl === "string" &&
    typeof candidate.createdAt === "string"
  );
}
