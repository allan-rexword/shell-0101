import { consentOrigins } from "../runtime";

/** Extra origins come from host config (`consent.origins`). The package ships no default hosts. */
export const DEFAULT_TRUSTED_ORIGINS: readonly string[] = [];

export function originSet(extra: readonly string[] = []): Set<string> {
  const set = new Set<string>();
  for (const raw of [...DEFAULT_TRUSTED_ORIGINS, ...consentOrigins(), ...extra]) {
    try {
      set.add(new URL(raw).origin);
    } catch {
      /* skip malformed */
    }
  }
  if (typeof window !== "undefined") {
    try {
      set.add(window.location.origin);
    } catch {
      /* ignore */
    }
  }
  return set;
}

export function istVertrauensOrigin(origin: string, extra: readonly string[] = []): boolean {
  if (!origin) return false;
  return originSet(extra).has(origin);
}

/** Origin of parent/opener when readable; otherwise ancestor or referrer. Empty if unknown. */
export function empfaengerOrigin(
  target: { location?: { origin?: string } } | null | undefined,
  kind: "parent" | "opener",
): string {
  if (!target) return "";
  try {
    const origin = target.location?.origin;
    if (origin) return origin;
  } catch {
    /* Cross-origin windows throw on location. */
  }
  if (typeof window === "undefined") return "";
  if (kind === "parent") {
    try {
      const ancestor = (location.ancestorOrigins as unknown as { [index: number]: string } | undefined)?.[0];
      if (ancestor) return ancestor;
    } catch {
      /* Some browsers omit ancestorOrigins. */
    }
  }
  try {
    if (document.referrer) return new URL(document.referrer).origin;
  } catch {
    /* Invalid referrer. */
  }
  return "";
}

export function postMessageAnVertrauensOrigins(
  target: { postMessage: (data: unknown, origin: string) => void; location?: { origin?: string } } | null | undefined,
  payload: unknown,
  extra: readonly string[] = [],
  kind: "parent" | "opener" = "parent",
) {
  if (!target || typeof target.postMessage !== "function") return;
  const origin = empfaengerOrigin(target, kind);
  if (!istVertrauensOrigin(origin, extra)) return;
  try {
    target.postMessage(payload, origin);
  } catch {
    /* Cross-window may reject a mismatched origin. */
  }
}
