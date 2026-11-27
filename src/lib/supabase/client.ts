import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeSupabaseKey, normalizeSupabaseUrl } from "@/lib/supabase/env";

export interface SupabaseRuntimeConfig {
  url: string | null;
  anonKey: string | null;
}

let activeConfig: SupabaseRuntimeConfig = {
  url: normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
  anonKey: normalizeSupabaseKey(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
};

let browserClient: SupabaseClient | null = null;

export function setSupabaseRuntimeConfig(config: SupabaseRuntimeConfig): void {
  const url = normalizeSupabaseUrl(config.url);
  const anonKey = normalizeSupabaseKey(config.anonKey);
  if (url && anonKey) {
    if (activeConfig.url !== url || activeConfig.anonKey !== anonKey) {
      browserClient = null;
    }
    activeConfig = { url, anonKey };
  }
}

export function isSupabaseConfigured(
  override?: SupabaseRuntimeConfig
): boolean {
  const url = normalizeSupabaseUrl(override?.url) ?? activeConfig.url;
  const anonKey =
    normalizeSupabaseKey(override?.anonKey) ?? activeConfig.anonKey;
  return Boolean(url && anonKey);
}

export function getSupabaseBrowserClient(
  override?: SupabaseRuntimeConfig
): SupabaseClient | null {
  if (override?.url && override?.anonKey) {
    setSupabaseRuntimeConfig(override);
  }
  if (!activeConfig.url || !activeConfig.anonKey) return null;
  if (!browserClient) {
    browserClient = createBrowserClient(activeConfig.url, activeConfig.anonKey);
  }
  return browserClient;
}
