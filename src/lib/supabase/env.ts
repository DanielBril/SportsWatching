/**
 * Normalize a Supabase Project URL so accidental path suffixes (like `/rest/v1`
 * copied from the Data API panel) or whitespace never break Auth/PostgREST paths
 * with PGRST125 ("Invalid path specified in request URL").
 */
export function normalizeSupabaseUrl(
  raw: string | null | undefined
): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/^["']|["']$/g, "");
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    // Supabase Cloud project URLs always use the bare origin (https://<ref>.supabase.co)
    if (parsed.hostname.endsWith(".supabase.co")) {
      return parsed.origin;
    }
    const cleanedPath = parsed.pathname
      .replace(/\/(rest|auth|storage|realtime|functions)\/v1.*$/i, "")
      .replace(/\/+$/, "");
    return `${parsed.origin}${cleanedPath}`;
  } catch {
    return trimmed
      .replace(/\/(rest|auth|storage|realtime|functions)\/v1.*$/i, "")
      .replace(/\/+$/, "");
  }
}

export function normalizeSupabaseKey(
  raw: string | null | undefined
): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/^["']|["']$/g, "");
  return trimmed || null;
}
