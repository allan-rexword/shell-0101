/**
 * Shared consent store: Complianz-compatible cookies (optional domain from host
 * config) plus localStorage. Hosts pass storage keys so existing decisions stay.
 */

import { DEFAULT_STORAGE_KEYS } from "../config";
import { cookieDomain as configuredCookieDomain, keys } from "../runtime";
import { postMessageAnVertrauensOrigins } from "./origins";

export type ConsentKategorie = "statistik" | "marketing";

export type ConsentState = {
  statistik: boolean;
  marketing: boolean;
  zeitpunkt: string;
  version: number;
};

export type Consent = "1" | "0" | null;

export const CONSENT_VERSION = 1;
export const STORAGE_KEY = DEFAULT_STORAGE_KEYS.consent;
export const CONSENT_EVENT = DEFAULT_STORAGE_KEYS.consentEvent;
export const CONSENT_OPEN_EVENT = DEFAULT_STORAGE_KEYS.consentOpenEvent;
export const MATOMO_OPTOUT_KEY = DEFAULT_STORAGE_KEYS.matomoOptout;
export const MATOMO_OPTOUT_EVENT = DEFAULT_STORAGE_KEYS.matomoOptoutEvent;
export const CONSENT_MESSAGE_TYPE = DEFAULT_STORAGE_KEYS.consentMessageType;
export const CONSENT_QUERY = DEFAULT_STORAGE_KEYS.consentQuery;
export const LEGACY_CONSENT_QUERY = "matomo_consent";
export const LEGACY_CONSENT_KEY = "matomo_consent";
export const LEGACY_CONSENT_COOKIE = "matomo_consent";
const CMPLZ_MAX_AGE = 31536000;
function k() {
  return keys();
}

export function privacySignal(): boolean {
  if (typeof navigator === "undefined") return false;
  const n = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
  return n.globalPrivacyControl === true || n.doNotTrack === "1" || n.msDoNotTrack === "1";
}

export function matomoWidersprochen(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(k().matomoOptout) === "1";
  } catch {
    return false;
  }
}

export function setzeMatomoWiderspruch(aktiv: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (aktiv) window.localStorage.setItem(k().matomoOptout, "1");
    else window.localStorage.removeItem(k().matomoOptout);
  } catch {
    /* Speicher nicht verfügbar. */
  }
  if (aktiv) loescheMatomoCookies();
  try {
    window.dispatchEvent(new Event(k().matomoOptoutEvent));
  } catch {
    /* Restricted windows (tests). */
  }
}

function leseCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const treffer = String(document.cookie || "")
    .split(";")
    .map((t) => t.trim())
    .find((t) => t.startsWith(`${name}=`));
  return treffer ? decodeURIComponent(treffer.slice(name.length + 1)) : null;
}

function cookieDomainAttribut(): string {
  const domain = configuredCookieDomain();
  if (!domain) return "";
  return `; domain=${domain}`;
}

function setzeCookie(name: string, wert: string, maxAge = CMPLZ_MAX_AGE) {
  if (typeof document === "undefined") return;
  const secure = typeof window !== "undefined" && window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${wert}; path=/; max-age=${maxAge}; SameSite=Lax${secure}${cookieDomainAttribut()}`;
}

export function loescheMatomoCookies() {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  const namen = String(document.cookie || "")
    .split(";")
    .map((t) => t.trim())
    .filter((t) => t.includes("="))
    .map((t) => t.slice(0, t.indexOf("=")))
    .filter((n) => n.startsWith("_pk_") || n.startsWith("mtm_"));
  const teile = window.location.hostname.split(".");
  const domains: string[] = [""];
  for (let i = 0; i < teile.length - 1; i++) domains.push(`.${teile.slice(i).join(".")}`);
  for (const name of namen) {
    for (const domain of domains) {
      const domainAttribut = domain ? `; domain=${domain}` : "";
      document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax; Secure${domainAttribut}`;
    }
  }
}

function setzeMigrationsMarker() {
  try {
    window.localStorage.setItem(k().consentMigrated, "1");
  } catch {
    /* ignorieren */
  }
}

export function schreibeComplianzCookies(auswahl: { statistik: boolean; marketing: boolean }) {
  if (typeof document === "undefined") return;
  setzeMigrationsMarker();
  try {
    setzeCookie("cmplz_functional", "allow");
    setzeCookie("cmplz_preferences", "allow");
    setzeCookie("cmplz_statistics", auswahl.statistik ? "allow" : "deny");
    setzeCookie("cmplz_marketing", auswahl.marketing ? "allow" : "deny");
    setzeCookie("cmplz_banner-status", "dismissed");
    setzeCookie(LEGACY_CONSENT_COOKIE, auswahl.statistik ? "1" : "0");
  } catch {
    /* ignorieren */
  }
}

function ladeLokal(): ConsentState | null {
  if (typeof window === "undefined") return null;
  try {
    const roh = window.localStorage.getItem(k().consent);
    if (!roh) return null;
    const daten = JSON.parse(roh) as Partial<ConsentState>;
    if (typeof daten !== "object" || daten === null) return null;
    if (daten.version !== CONSENT_VERSION) return null;
    return {
      statistik: Boolean(daten.statistik),
      marketing: Boolean(daten.marketing),
      zeitpunkt: typeof daten.zeitpunkt === "string" ? daten.zeitpunkt : new Date().toISOString(),
      version: CONSENT_VERSION,
    };
  } catch {
    return null;
  }
}

function ladeComplianz(): ConsentState | null {
  if (leseCookie("cmplz_banner-status") !== "dismissed") return null;
  const statistik = leseCookie("cmplz_statistics") === "allow";
  const marketing = leseCookie("cmplz_marketing") === "allow";
  setzeMigrationsMarker();
  const lokal = ladeLokal();
  if (lokal && lokal.statistik === statistik && lokal.marketing === marketing) return lokal;
  const state: ConsentState = {
    statistik,
    marketing,
    zeitpunkt: new Date().toISOString(),
    version: CONSENT_VERSION,
  };
  try {
    window.localStorage.setItem(k().consent, JSON.stringify(state));
  } catch {
    /* ignorieren */
  }
  return state;
}

function ladeLegacy(): ConsentState | null {
  const cookie = leseCookie(LEGACY_CONSENT_COOKIE);
  if (cookie === "1" || cookie === "0") {
    return {
      statistik: cookie === "1",
      marketing: false,
      zeitpunkt: new Date().toISOString(),
      version: CONSENT_VERSION,
    };
  }
  if (typeof window === "undefined") return null;
  try {
    const v = window.localStorage.getItem(LEGACY_CONSENT_KEY);
    if (v === "1" || v === "0") {
      return {
        statistik: v === "1",
        marketing: false,
        zeitpunkt: new Date().toISOString(),
        version: CONSENT_VERSION,
      };
    }
  } catch {
    /* ignorieren */
  }
  return null;
}

export function parseConsentQuery(search: string): ConsentState | null {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const raw = params.get(k().consentQuery) ?? params.get(LEGACY_CONSENT_QUERY);
  if (!raw) return null;
  if (raw === "1" || raw === "allow") {
    return { statistik: true, marketing: false, zeitpunkt: new Date().toISOString(), version: CONSENT_VERSION };
  }
  if (raw === "0" || raw === "deny") {
    return { statistik: false, marketing: false, zeitpunkt: new Date().toISOString(), version: CONSENT_VERSION };
  }
  try {
    const daten = JSON.parse(raw) as Partial<ConsentState>;
    if (typeof daten !== "object" || daten === null) return null;
    return {
      statistik: Boolean(daten.statistik),
      marketing: Boolean(daten.marketing),
      zeitpunkt: typeof daten.zeitpunkt === "string" ? daten.zeitpunkt : new Date().toISOString(),
      version: CONSENT_VERSION,
    };
  } catch {
    return null;
  }
}

export function consentQueryValue(state: ConsentState): string {
  return state.statistik ? "1" : "0";
}

export function withConsentQuery(href: string, state?: ConsentState | null): string {
  const current = state ?? (typeof window !== "undefined" ? ladeConsent() : null);
  if (!current) return href;
  try {
    const u = new URL(href, typeof window !== "undefined" ? window.location.origin : "https://example.invalid");
    u.searchParams.set(k().consentQuery, consentQueryValue(current));
    if (current.statistik) u.searchParams.set(LEGACY_CONSENT_QUERY, "1");
    return u.toString();
  } catch {
    return href;
  }
}

export function consumeConsentQuery(): ConsentState | null {
  if (typeof window === "undefined") return null;
  const found = parseConsentQuery(window.location.search);
  if (!found) return null;
  try {
    const u = new URL(window.location.href);
    u.searchParams.delete(k().consentQuery);
    u.searchParams.delete(LEGACY_CONSENT_QUERY);
    u.searchParams.delete("matomo_site");
    window.history.replaceState(window.history.state, "", `${u.pathname}${u.search}${u.hash}`);
  } catch {
    /* ignorieren */
  }
  return found;
}

function persistLocal(state: ConsentState) {
  try {
    window.localStorage.setItem(k().consent, JSON.stringify(state));
    window.localStorage.setItem(LEGACY_CONSENT_KEY, state.statistik ? "1" : "0");
  } catch {
    /* ignorieren */
  }
}

export function ladeConsent(): ConsentState | null {
  if (typeof window === "undefined") return null;
  const geteilt = ladeComplianz();
  if (geteilt) {
    if (!geteilt.statistik) loescheMatomoCookies();
    persistLocal(geteilt);
    return geteilt;
  }
  let migriert = false;
  try {
    migriert = window.localStorage.getItem(k().consentMigrated) === "1";
  } catch {
    /* ignorieren */
  }
  if (migriert) {
    try {
      window.localStorage.removeItem(k().consent);
    } catch {
      /* ignorieren */
    }
    return null;
  }
  if (leseCookie("cmplz_statistics") !== null || leseCookie("cmplz_marketing") !== null) return null;
  const lokal = ladeLokal() ?? ladeLegacy();
  if (lokal) schreibeComplianzCookies(lokal);
  return lokal;
}

export function speichereConsent(
  auswahl: { statistik: boolean; marketing?: boolean },
  trustedOrigins: readonly string[] = [],
): ConsentState {
  const state: ConsentState = {
    statistik: auswahl.statistik,
    marketing: auswahl.marketing === true,
    zeitpunkt: new Date().toISOString(),
    version: CONSENT_VERSION,
  };
  if (typeof window !== "undefined") {
    persistLocal(state);
    schreibeComplianzCookies(state);
    if (!state.statistik) loescheMatomoCookies();
    try {
      window.dispatchEvent(new Event(k().consentEvent));
    } catch {
      /* Restricted windows (tests) still persist cookies and localStorage. */
    }
    sendeConsentMessage(state, trustedOrigins);
  }
  return state;
}

/** Binary helper used by older Gutachten surfaces. */
export function readConsent(): Consent {
  if (privacySignal()) return "0";
  const state = typeof window !== "undefined" ? ladeConsent() : null;
  if (!state) return null;
  return state.statistik ? "1" : "0";
}

export function writeConsent(v: "1" | "0") {
  speichereConsent({ statistik: v === "1", marketing: false });
}

export function oeffneConsentEinstellungen() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(k().consentOpenEvent));
}

export function sendeConsentMessage(state: ConsentState, trustedOrigins: readonly string[] = []) {
  if (typeof window === "undefined") return;
  const payload = { type: k().consentMessageType, consent: state };
  const extra = trustedOrigins;
  postMessageAnVertrauensOrigins(window.parent !== window ? window.parent : null, payload, extra, "parent");
  postMessageAnVertrauensOrigins(window.opener, payload, extra, "opener");
}

export function istConsentMessage(data: unknown): data is { type: string; consent: ConsentState } {
  if (!data || typeof data !== "object") return false;
  const msg = data as { type?: unknown; consent?: Partial<ConsentState> };
  if (msg.type !== k().consentMessageType || !msg.consent || typeof msg.consent !== "object") return false;
  return typeof msg.consent.statistik === "boolean";
}

export function consentAusMessage(data: unknown): ConsentState | null {
  if (!istConsentMessage(data)) return null;
  return {
    statistik: Boolean(data.consent.statistik),
    marketing: Boolean(data.consent.marketing),
    zeitpunkt: typeof data.consent.zeitpunkt === "string" ? data.consent.zeitpunkt : new Date().toISOString(),
    version: CONSENT_VERSION,
  };
}
