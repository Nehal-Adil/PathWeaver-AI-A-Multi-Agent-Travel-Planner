/**
 * Resolve a friendly display name and a "show-ableness" flag for an email.
 *
 * Apple's "Hide My Email" produces aliases like
 *   74dj6tww6k@privaterelay.appleid.com
 * which are useless as a name AND useless as a contact line.
 * Google sometimes also omits full_name in the token.
 */

const PRIVATERELAY_RE = /@privaterelay\.appleid\.com$/i;

export function isPrivateRelayEmail(email?: string | null): boolean {
  return !!email && PRIVATERELAY_RE.test(email);
}

/** Friendly fallback when no real name and no usable email local-part. */
export const FALLBACK_NAME = "Traveler";

/**
 * Pick the best display name from auth metadata / profile / email.
 * Mirrors the SQL trigger logic so server and client agree.
 */
export function resolveDisplayName(opts: {
  displayName?: string | null;
  email?: string | null;
  metadata?: Record<string, unknown> | null;
}): string {
  const meta = opts.metadata ?? {};
  const fromMeta =
    (meta.full_name as string | undefined) ||
    (meta.name as string | undefined) ||
    [meta.given_name as string | undefined, meta.family_name as string | undefined]
      .filter(Boolean)
      .join(" ")
      .trim() ||
    null;

  if (fromMeta) return fromMeta;

  // Treat display_name == email as "no real name set" (trigger fallback).
  const dn = opts.displayName?.trim();
  if (dn && dn !== opts.email) return dn;

  if (opts.email && !isPrivateRelayEmail(opts.email)) {
    const local = opts.email.split("@")[0];
    if (local) return local;
  }

  return FALLBACK_NAME;
}

export function resolveInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const second = parts[1]?.[0] ?? "";
  return (first + second).toUpperCase() || (name[0] ?? "U").toUpperCase();
}

/** Email worth rendering as a secondary line under the display name. */
export function displayableEmail(email?: string | null): string {
  if (!email || isPrivateRelayEmail(email)) return "";
  return email;
}