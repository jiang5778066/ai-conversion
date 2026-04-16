function readOptionalEnv(name: string): string | null {
  const value = process.env[name]?.trim();

  return value ? value : null;
}

function readRequiredEnv(name: string): string {
  const value = readOptionalEnv(name);

  if (!value) {
    throw new Error(`Missing ${name}. Add it to the environment before using Supabase features.`);
  }

  return value;
}

export function readSupabaseUrl(): string {
  return readRequiredEnv("NEXT_PUBLIC_SUPABASE_URL");
}

export function readSupabasePublishableKey(): string {
  return readRequiredEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
}

export function readSupabaseSecretKey(): string {
  return readRequiredEnv("SUPABASE_SECRET_KEY");
}

export function hasSupabasePublicEnv(): boolean {
  return Boolean(readOptionalEnv("NEXT_PUBLIC_SUPABASE_URL") && readOptionalEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"));
}

export function hasSupabaseAdminEnv(): boolean {
  return Boolean(hasSupabasePublicEnv() && readOptionalEnv("SUPABASE_SECRET_KEY"));
}

export function shouldUseDevAutoConfirmSignup(): boolean {
  return process.env.NODE_ENV !== "production" && readOptionalEnv("SUPABASE_AUTH_DEV_AUTO_CONFIRM") === "true";
}

export function isMissingSupabaseEnvError(error: unknown): boolean {
  return error instanceof Error && error.message.startsWith("Missing ") && error.message.includes("Supabase features");
}
