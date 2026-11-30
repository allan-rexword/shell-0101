import { kaufRueckkehrHref } from "./kauf-sync";

/** Checkout returns to a closer page on this origin, never a second editor tab. */
export function rueckkehrUrl(href = typeof window === "undefined" ? "" : window.location.href, aktion?: string): string | undefined {
  try {
    const source = new URL(href);
    if (source.username || source.password) return undefined;
    return kaufRueckkehrHref(source.origin, aktion);
  } catch { return undefined; }
}
