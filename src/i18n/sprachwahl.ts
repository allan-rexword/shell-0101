import type { KontoSprache } from "../hauptmenue/konto-stand";
import { cookieDomain, cookieDomains } from "../runtime";

/** SM-138: one language choice across the website, the hub app and all apps (cookie shared on the host's cookie domain). */
export const SPRACH_COOKIE = "sgo_lang";
export const SPRACH_EVENT = "sgo-sprache";
export const SPRACH_OPTIONEN: readonly KontoSprache[] = ["de", "en", "fr", "es", "it", "nl", "pt"];
const LOCALE: Record<KontoSprache, string> = { de: "de_DE", en: "en_GB", fr: "fr_FR", es: "es_ES", it: "it_IT", nl: "nl_NL", pt: "pt_PT" };

export function alsSprache(v: unknown): KontoSprache | null {
  if (typeof v !== "string") return null;
  const b = v.trim().toLowerCase().split(/[-_]/)[0] ?? "";
  return (SPRACH_OPTIONEN as readonly string[]).includes(b) ? (b as KontoSprache) : null;
}

/**
 * Cookie domain: the host's consent cookie domain(s) from ShellConfig (`consent.cookieDomain(s)`, e.g. ".example.com"
 * or "*.example.com") when the current host belongs to it, otherwise host-only (previews, other domains).
 */
export function sprachCookieDomain(hostname: string, domains?: readonly string[]): string {
  const h = hostname.toLowerCase().replace(/\.$/, "");
  let list: readonly string[] = domains ?? [];
  if (!domains) {
    try { list = [...cookieDomains(), cookieDomain() ?? ""]; } catch { list = []; }
  }
  for (const raw of list) {
    const d = (raw || "").trim().toLowerCase().replace(/^\*?\./, "");
    if (d && d.includes(".") && (h === d || h.endsWith("." + d))) return "." + d;
  }
  return "";
}

export function sprachCookieString(lang: KontoSprache, hostname: string, domains?: readonly string[]): string {
  const domain = sprachCookieDomain(hostname, domains);
  return `${SPRACH_COOKIE}=${lang}; Path=/; Max-Age=31536000; SameSite=Lax; Secure${domain ? `; Domain=${domain}` : ""}`;
}

export function leseSprachCookie(cookie: string = typeof document === "undefined" ? "" : document.cookie): KontoSprache | null {
  for (const part of cookie.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === SPRACH_COOKIE) return alsSprache(decodeURIComponent(v.join("=")));
  }
  return null;
}

export function schreibeSprachCookie(lang: KontoSprache): void {
  if (typeof document === "undefined") return;
  try { document.cookie = sprachCookieString(lang, window.location.hostname); } catch { /* optional */ }
}

/** ?sgo_lang=xx on any host: adopt it into the cookie and drop only that param from the address bar. */
export function uebernimmSprachParam(): KontoSprache | null {
  if (typeof window === "undefined") return null;
  try {
    const url = new URL(window.location.href);
    const lang = alsSprache(url.searchParams.get(SPRACH_COOKIE));
    if (!lang) return null;
    schreibeSprachCookie(lang);
    url.searchParams.delete(SPRACH_COOKIE);
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    return lang;
  } catch {
    return null;
  }
}

export function browserSprache(): KontoSprache | null {
  if (typeof navigator === "undefined") return null;
  const list = Array.isArray(navigator.languages) && navigator.languages.length ? navigator.languages : [navigator.language];
  for (const l of list) { const s = alsSprache(l); if (s) return s; }
  return null;
}

/** Account language from a /session body: `ui_locale` (resolved account language from the host backend). */
export function kontoSpracheAusSession(body: unknown): KontoSprache | null {
  if (!body || typeof body !== "object") return null;
  const d = body as Record<string, unknown>;
  return alsSprache(d["ui_locale"]);
}

/**
 * Header switch: writes the cookie (and the host storage key), tells the host app via window event "sgo-sprache"
 * and, when logged in, saves the account language (POST ui-locale). Errors never block the UI.
 */
export async function waehleSprache(
  lang: KontoSprache,
  opts: { storageKey?: string; speichern?: ((locale: string) => Promise<unknown>) | undefined } = {},
): Promise<void> {
  schreibeSprachCookie(lang);
  if (typeof window !== "undefined") {
    if (opts.storageKey) { try { window.localStorage.setItem(opts.storageKey, lang); } catch { /* optional */ } }
    try { window.dispatchEvent(new CustomEvent(SPRACH_EVENT, { detail: lang })); } catch { /* old env */ }
  }
  if (opts.speichern) { try { await opts.speichern(LOCALE[lang]); } catch { /* ignore */ } }
}
