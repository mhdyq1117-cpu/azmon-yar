"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/config";

let browserClient: SupabaseClient | null = null;

/**
 * کلاینت سمت مرورگر (Publishable Key) — نشست‌ها در کوکی ذخیره می‌شوند
 * تا میدل‌ور و اجزای سرور هم به آن دسترسی داشته باشند.
 */
export function getSupabaseBrowserClient(): SupabaseClient {
  if (!browserClient) {
    browserClient = createBrowserClient(
      SUPABASE_URL,
      SUPABASE_ANON_KEY
    );
  }
  return browserClient;
}
