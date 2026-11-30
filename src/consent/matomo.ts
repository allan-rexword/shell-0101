import {
  consumeConsentQuery,
  consentAusMessage,
  CONSENT_MESSAGE_TYPE,
  ladeConsent,
  matomoWidersprochen,
  privacySignal,
  speichereConsent,
  type ConsentState,
} from "./storage";
import { istVertrauensOrigin } from "./origins";
import { DEFAULT_STORAGE_KEYS } from "../config";
import {
  consentEnabled,
  cookieDomains,
  keys,
  matomoSiteId,
  matomoUrl,
  skipHosts as configuredSkipHosts,
} from "../runtime";

export type MatomoConfig = {
  script_url?: string;
  tracker_url?: string;
  tracker_host?: string;
  site_id?: number | string;
  url?: string;
  cookie_domain?: string;
  domains?: string[];
  cross_domain?: boolean;
  heatmap?: boolean;
};

export type TrackingOptions = {
  matomo?: MatomoConfig | undefined;
  userId?: string | null | undefined;
  skipHosts?: ((hostname: string) => boolean) | undefined;
  trustedOrigins?: readonly string[] | undefined;
  enabled?: boolean | undefined;
};

declare global {
  interface Window {
    _paq?: unknown[][];
    shellMatomo?: {
      trackEvent: typeof trackEvent;
      trackFunnel: typeof trackFunnel;
      trackFunnelOnce: typeof trackFunnelOnce;
      trackPage: typeof trackPage;
    };
  }
}

let loaded = false;
let activeCfg: MatomoConfig | undefined;
let activeUserId: string | undefined;
let cookiesEnabled = false;

export const MATOMO_TEST_QUERY = DEFAULT_STORAGE_KEYS.matomoTestQuery;
export const MATOMO_TEST_STORAGE_KEY = DEFAULT_STORAGE_KEYS.matomoTest;

export function resetTrackingForTests() {
  loaded = false;
  activeCfg = undefined;
  activeUserId = undefined;
  cookiesEnabled = false;
  if (typeof window !== "undefined") window._paq = [];
}

function push(...args: unknown[]) {
  if (typeof window === "undefined") return;
  const paq = (window._paq = window._paq || []);
  paq.push(args as unknown[]);
}

export function defaultSkipHosts(hostname: string): boolean {
  const extra = configuredSkipHosts();
  if (extra) return extra(hostname);
  return false;
}

function searchParam(name: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return new URL(window.location.href).searchParams.get(name);
  } catch {
    try {
      return new URLSearchParams(window.location.search).get(name);
    } catch {
      return null;
    }
  }
}

export function rememberMatomoTestQuery(): void {
  if (typeof window === "undefined") return;
  if (searchParam(keys().matomoTestQuery) !== "1") return;
  try {
    window.sessionStorage?.setItem(keys().matomoTest, "1");
  } catch {
    /* ignore */
  }
}

export function isMatomoTestEnabled(): boolean {
  if (typeof window === "undefined") return false;
  if (searchParam(keys().matomoTestQuery) === "1") return true;
  try {
    if (window.sessionStorage?.getItem(keys().matomoTest) === "1") return true;
    if (window.localStorage?.getItem(keys().matomoTest) === "1") return true;
  } catch {
    /* ignore */
  }
  return false;
}

function trackingAllowed(optsEnabled?: boolean): boolean {
  if (optsEnabled === true) return true;
  if (optsEnabled === false) return false;
  if (consentEnabled()) return true;
  return isMatomoTestEnabled();
}

function cookieDomain(cfg?: MatomoConfig): string | undefined {
  if (cfg?.cookie_domain) return cfg.cookie_domain;
  const domains = cookieDomains();
  if (domains.length === 1) return domains[0];
  return undefined;
}

export function resolveMatomoEndpoints(cfg?: MatomoConfig): { script: string; tracker: string; site: string } {
  const base = cfg?.url || matomoUrl() || "";
  const script = cfg?.script_url || (base ? `${base.replace(/\/$/, "")}/matomo.js` : "");
  const tracker = cfg?.tracker_url || (base ? `${base.replace(/\/$/, "")}/matomo.php` : "");
  const site = String(cfg?.site_id ?? matomoSiteId() ?? "");
  return { script, tracker, site };
}

function applyIdentity(consent: boolean, userId?: string | null) {
  if (!consent || matomoWidersprochen() || privacySignal()) {
    push("resetUserId");
    activeUserId = undefined;
    return;
  }
  const id = userId?.trim();
  if (id) {
    push("setUserId", id);
    activeUserId = id;
  } else {
    push("resetUserId");
    activeUserId = undefined;
  }
}

function enableCookies() {
  push("setCookieConsentGiven");
  push("HeatmapSessionRecording::enable");
  push("enableCrossDomainLinking");
  cookiesEnabled = true;
}

function disableCookiesNow() {
  push("forgetCookieConsentGiven");
  push("disableCookies");
  push("HeatmapSessionRecording::disable");
  cookiesEnabled = false;
}

export function loadMatomo(cfg?: MatomoConfig, userId?: string | null, skipHosts = defaultSkipHosts, enabled?: boolean) {
  if (typeof window === "undefined") return;
  rememberMatomoTestQuery();
  if (!trackingAllowed(enabled)) return;
  if (skipHosts(window.location.hostname)) return;
  const { script, tracker, site } = resolveMatomoEndpoints(cfg);
  if (!script || !tracker || !site) return;
  const consent = ladeConsent()?.statistik === true && !privacySignal() && !matomoWidersprochen();
  if (loaded) {
    if (consent && !cookiesEnabled) enableCookies();
    if (!consent && cookiesEnabled) disableCookiesNow();
    applyIdentity(consent, userId);
    activeCfg = cfg ?? activeCfg;
    return;
  }
  loaded = true;
  activeCfg = cfg;
  const domains = cfg?.domains || [...cookieDomains()];

  push("requireCookieConsent");
  push("disableCookies");
  push("HeatmapSessionRecording::disable");
  const domain = cookieDomain(cfg);
  if (domain) push("setCookieDomain", domain);
  if (domains.length) push("setDomains", domains);
  push("addDownloadExtensions", "docx");
  push("addDownloadExtensions", "pdf");
  push("trackAllContentImpressions");
  if (consent) enableCookies();
  applyIdentity(consent, userId);
  push("setTrackerUrl", tracker);
  push("setSiteId", site);
  push("trackPageView");
  push("enableLinkTracking");
  push("alwaysUseSendBeacon");

  if (!document.querySelector(`script[src="${script}"]`)) {
    const s = document.createElement("script");
    s.async = true;
    s.src = script;
    document.head.appendChild(s);
  }

  window.shellMatomo = { trackEvent, trackFunnel, trackFunnelOnce, trackPage };
}

export function applyTrackingConsent(opts: TrackingOptions = {}) {
  const inbound = consumeConsentQuery();
  if (inbound) speichereConsent(inbound, opts.trustedOrigins ?? []);
  loadMatomo(opts.matomo, opts.userId, opts.skipHosts ?? defaultSkipHosts, opts.enabled);
}

export function trackPage(url: string, title: string) {
  if (!loaded || typeof window === "undefined" || !window._paq) return;
  push("setCustomUrl", url);
  push("setDocumentTitle", title);
  push("trackPageView");
}

export function trackEvent(category: string, action: string, name = "", value?: number) {
  if (!loaded || matomoWidersprochen()) return;
  const args: unknown[] = ["trackEvent", category || "Funnel", action, name];
  if (typeof value === "number" && Number.isFinite(value)) args.push(value);
  push(...args);
}

export function trackFunnel(action: string, name = "", value?: number) {
  trackEvent("Funnel", action, name, value);
}

export function trackFunnelOnce(action: string, name = "", value?: number) {
  if (typeof window === "undefined") return;
  const key = `${keys().matomoTestQuery}_${action}:${name}`;
  try {
    if (window.sessionStorage?.getItem(key)) return;
    window.sessionStorage?.setItem(key, "1");
  } catch {
    /* ignore */
  }
  trackFunnel(action, name, value);
}

export { activeCfg as _activeMatomoConfig, cookiesEnabled as _cookiesEnabled, activeUserId as _activeUserId };

export function onConsentMessage(event: MessageEvent, opts: TrackingOptions = {}) {
  if (!istVertrauensOrigin(event.origin, opts.trustedOrigins ?? [])) return;
  const state = consentAusMessage(event.data);
  if (!state) return;
  speichereConsent(state, opts.trustedOrigins ?? []);
  loadMatomo(opts.matomo, opts.userId, opts.skipHosts ?? defaultSkipHosts, opts.enabled);
}

export function listenConsentMessages(opts: TrackingOptions = {}): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (event: MessageEvent) => onConsentMessage(event, opts);
  window.addEventListener("message", handler);
  const onChange = () => loadMatomo(opts.matomo, opts.userId, opts.skipHosts ?? defaultSkipHosts, opts.enabled);
  window.addEventListener(keys().consentEvent, onChange);
  return () => {
    window.removeEventListener("message", handler);
    window.removeEventListener(keys().consentEvent, onChange);
  };
}

export type { ConsentState };
export { CONSENT_MESSAGE_TYPE };
