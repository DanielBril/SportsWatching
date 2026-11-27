/**
 * Username + Password authentication helpers.
 *
 * Maps a clean username to a synthetic email (`<username>@fitness.local`)
 * so standard Supabase Auth + RLS + long-lived mobile sessions work seamlessly
 * without requiring email verification or OAuth.
 */

const SYNTHETIC_DOMAIN = "fitness.local";

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ".")
    .replace(/[^a-z0-9._-]/g, "");
}

export function usernameToSyntheticEmail(username: string): string {
  const normalized = normalizeUsername(username);
  return `${normalized}@${SYNTHETIC_DOMAIN}`;
}

export function extractDisplayUsername(
  email?: string | null,
  metadataUsername?: string | null
): string {
  if (metadataUsername && metadataUsername.trim()) {
    return metadataUsername.trim();
  }
  if (!email) return "Athlete";
  const localPart = email.split("@")[0];
  return localPart || "Athlete";
}

export function validateCredentials(
  username: string,
  password: string
): string | null {
  const normalized = normalizeUsername(username);
  if (normalized.length < 2) {
    return "Username must be at least 2 characters (letters, numbers, ., _, -).";
  }
  if (password.length < 6) {
    return "Password must be at least 6 characters.";
  }
  return null;
}
