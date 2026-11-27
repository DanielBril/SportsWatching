import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface SupabaseRuntimeConfig {
  url: string | null;
  anonKey: string | null;
}

let activeConfig: SupabaseRuntimeConfig = {
  url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? null,
  anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? null,
};

let browserClient: SupabaseClient | null = null;

export function setSupabaseRuntimeConfig(config: SupabaseRuntimeConfig): void {
  if (config.url && config.anonKey) {
    if (
      activeConfig.url !== config.url ||
      activeConfig.anonKey !== config.anonKey
    ) {
      browserClient = null;
    }
    activeConfig = {
      url: config.url,
      anonKey: config.anonKey,
    };
  }
}

export function isSupabaseConfigured(
  override?: SupabaseRuntimeConfig
): boolean {
  const url = override?.url ?? activeConfig.url;
  const anonKey = override?.anonKey ?? activeConfig.anonKey;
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
