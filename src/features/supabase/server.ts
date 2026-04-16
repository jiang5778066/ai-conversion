import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { readSupabasePublishableKey, readSupabaseUrl } from "./env";

export async function createSupabaseServerClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies();

  return createServerClient(readSupabaseUrl(), readSupabasePublishableKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll().map(({ name, value }) => ({ name, value }));
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set({
              name,
              value,
              ...options
            });
          });
        } catch {
          // Server Components cannot always write cookies; auth actions and route handlers handle persistence.
        }
      }
    }
  });
}
