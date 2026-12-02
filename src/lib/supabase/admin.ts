import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";

let cachedAdmin: SupabaseClient<Database> | null = null;

/**
 * Server-only Supabase client using SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY.
 * NEVER import or call this from Client Components.
 */
export function getSupabaseAdmin(opts?: { optional?: boolean }): SupabaseClient<Database> | null {
  if (typeof window !== "undefined") {
    throw new Error("SECURITY VIOLATION: getSupabaseAdmin called in browser.");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceKey =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey || serviceKey.includes("•")) {
    if (opts?.optional) return null;
    throw new Error(
      "Missing or masked SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  if (!cachedAdmin) {
    cachedAdmin = createClient<Database>(url, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return cachedAdmin;
}
