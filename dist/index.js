import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { createContext, useContext, useMemo, useState, useRef, useEffect, useCallback } from 'react';
import { jsxs, jsx, Fragment } from 'react/jsx-runtime';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { ChevronRight, Check, Circle, X, ChevronDown, Menu, Loader2, BadgeCheck, RefreshCw, ArrowUpRight } from 'lucide-react';
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import * as SheetPrimitive from '@radix-ui/react-dialog';
import { toast } from 'sonner';

// src/provider.tsx

// src/env.ts
var DEFAULT_ENV_PARAM = "shell_env";
function defaultPreviewHost(hostname) {
  const h = hostname.toLowerCase();
  if (h === "localhost" || h === "127.0.0.1" || h === "[::1]" || h === "::1") return true;
  if (/\.(local|localhost|test)$/.test(h)) return true;
  const label = h.split(".")[0] ?? "";
  return label.endsWith("-preview");
}
function parseShellEnvToken(raw) {
  if (raw == null) return void 0;
  const v = raw.trim().toLowerCase();
  if (v === "preview") return "preview";
  if (v === "prod" || v === "live") return "live";
  return void 0;
}
function queryToken(search, envParam) {
  if (!search) return null;
  try {
    const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
    return params.get(envParam);
  } catch {
    return null;
  }
}
function resolveShellEnv(input = {}) {
  const envParam = input.envParam ?? DEFAULT_ENV_PARAM;
  const fromQuery = parseShellEnvToken(queryToken(input.search, envParam));
  if (fromQuery) return fromQuery;
  const fromStored = parseShellEnvToken(input.storedMode);
  if (fromStored) return fromStored;
  const hostname = input.hostname?.trim();
  if (!hostname) return "live";
  const h = hostname.toLowerCase();
  if (input.extraPreviewHosts?.some((host) => host.toLowerCase() === h)) return "preview";
  const isPreview = input.isPreviewHost ?? defaultPreviewHost;
  if (isPreview(hostname) || isPreview(h)) return "preview";
  return "live";
}
function trimmed(value) {
  const v = value?.trim();
  return v ? v : void 0;
}
function resolveEnvUrl(value, env) {
  if (value == null) return void 0;
  if (typeof value === "string") return trimmed(value);
  return env === "preview" ? trimmed(value.preview) : trimmed(value.live);
}
function resolveAppHref(app, env) {
  const shared = trimmed(app.href);
  if (env === "preview") return trimmed(app.previewHref) ?? shared;
  return trimmed(app.liveHref) ?? shared;
}

// src/config.ts
var DEFAULT_STORAGE_KEYS = {
  lang: "shell:lang",
  consent: "shell:consent",
  consentEvent: "shell:consent-change",
  consentOpenEvent: "shell:consent-open",
  consentMessageType: "shell:consent",
  consentQuery: "shell_consent",
  consentMigrated: "shell:consent-cmplz-migrated",
  matomoOptout: "shell:matomo-optout",
  matomoOptoutEvent: "shell:matomo-optout-change",
  matomoTest: "shell:matomo-test",
  matomoTestQuery: "shell_matomo_test",
  kaufChannel: "shell:kauf",
  kaufStorage: "shell:kauf-rueckkehr",
  kaufMessageType: "shell:kauf-rueckkehr",
  kaufStand: "shell:kauf-stand",
  pendingAktion: "shell:pending-aktion",
  simZeichen: "shell:sim_zeichen",
  simKauf: "shell:sim_kauf",
  envMode: "shell:env"
};
var DEFAULT_ENDPOINTS = {
  session: "/session",
  uiLocale: "/ui-locale",
  fahrplan: (id) => `/faelle/${encodeURIComponent(id)}/prozess`
};
function sessionEndpointUrl(sessionPath, auftrag) {
  const id = (auftrag ?? "").trim();
  if (!id) return sessionPath;
  const sep = sessionPath.includes("?") ? "&" : "?";
  return `${sessionPath}${sep}auftrag=${encodeURIComponent(id)}`;
}
function requiredUrl(value, env) {
  return resolveEnvUrl(value, env) ?? "";
}
function optionalUrl(value, env) {
  return resolveEnvUrl(value, env);
}
function resolveApps(apps, env) {
  const out = [];
  for (const app of apps ?? []) {
    const href = resolveAppHref(app, env);
    if (!href) continue;
    out.push({ ...app, href });
  }
  return out;
}
function resolveUrls(urls, env) {
  const homepage = optionalUrl(urls.homepage, env);
  const organizerHref = optionalUrl(urls.organizerHref, env);
  const uploadHref = optionalUrl(urls.uploadHref, env);
  return {
    kontoHref: requiredUrl(urls.kontoHref, env),
    shopHref: requiredUrl(urls.shopHref, env),
    loginHref: requiredUrl(urls.loginHref, env),
    preiseHref: requiredUrl(urls.preiseHref, env),
    homepageTab: urls.homepageTab,
    shopStageHostname: urls.shopStageHostname,
    ...homepage ? { homepage } : {},
    ...organizerHref ? { organizerHref } : {},
    ...uploadHref ? { uploadHref } : {}
  };
}
function browserEnvInput(config) {
  if (typeof window === "undefined") return {};
  let storedMode;
  try {
    const key = config.storageKeys?.envMode ?? DEFAULT_STORAGE_KEYS.envMode;
    storedMode = window.localStorage?.getItem(key) ?? null;
  } catch {
    storedMode = void 0;
  }
  return {
    hostname: window.location?.hostname,
    search: window.location?.search,
    storedMode
  };
}
function resolveShellConfig(config) {
  const previewHost = config.previewHost ?? defaultPreviewHost;
  const extraPreviewHosts = config.extraPreviewHosts ?? [];
  const envParam = config.envParam ?? DEFAULT_ENV_PARAM;
  const env = config.env ?? resolveShellEnv({
    ...browserEnvInput(config),
    isPreviewHost: previewHost,
    extraPreviewHosts,
    envParam
  });
  return {
    brand: config.brand,
    apps: resolveApps(config.apps, env),
    aktuelleApp: config.aktuelleApp ?? "",
    urls: resolveUrls(config.urls, env),
    api: config.api,
    endpoints: {
      session: config.endpoints?.session ?? DEFAULT_ENDPOINTS.session,
      uiLocale: config.endpoints?.uiLocale ?? DEFAULT_ENDPOINTS.uiLocale,
      fahrplan: config.endpoints?.fahrplan ?? DEFAULT_ENDPOINTS.fahrplan
    },
    storageKeys: { ...DEFAULT_STORAGE_KEYS, ...config.storageKeys },
    consent: { enabled: false, ...config.consent },
    onLogout: config.onLogout,
    onKaufHref: config.onKaufHref,
    onFahrplan: config.onFahrplan,
    fahrplanVerfuegbar: config.fahrplanVerfuegbar,
    appWechselnVerfuegbar: config.appWechselnVerfuegbar,
    link: config.link,
    previewHost,
    extraPreviewHosts,
    envParam,
    env
  };
}

// src/runtime.ts
var current = null;
function setResolvedShellConfig(config) {
  current = config;
}
function getResolvedShellConfig() {
  return current;
}
function keys() {
  return current?.storageKeys ?? DEFAULT_STORAGE_KEYS;
}
function shopStageHostname() {
  return current?.urls.shopStageHostname;
}
function consentOrigins() {
  return current?.consent.origins ?? [];
}
function consentEnabled() {
  return current?.consent.enabled === true;
}
function matomoUrl() {
  return current?.consent.matomoUrl;
}
function matomoSiteId() {
  return current?.consent.matomoSiteId;
}
function cookieDomain() {
  return current?.consent.cookieDomain;
}
function cookieDomains() {
  return current?.consent.cookieDomains ?? [];
}
function skipHosts() {
  return current?.consent.skipHosts;
}

// src/i18n/sprachwahl.ts
var SPRACH_COOKIE = "sgo_lang";
var SPRACH_EVENT = "sgo-sprache";
var SPRACH_OPTIONEN = ["de", "en", "fr", "es", "it", "nl", "pt"];
var LOCALE = { de: "de_DE", en: "en_GB", fr: "fr_FR", es: "es_ES", it: "it_IT", nl: "nl_NL", pt: "pt_PT" };
function alsSprache(v) {
  if (typeof v !== "string") return null;
  const b = v.trim().toLowerCase().split(/[-_]/)[0] ?? "";
  return SPRACH_OPTIONEN.includes(b) ? b : null;
}
function sprachCookieDomain(hostname, domains) {
  const h = hostname.toLowerCase().replace(/\.$/, "");
  let list = domains ?? [];
  if (!domains) {
    try {
      list = [...cookieDomains(), cookieDomain() ?? ""];
    } catch {
      list = [];
    }
  }
  for (const raw of list) {
    const d = (raw || "").trim().toLowerCase().replace(/^\*?\./, "");
    if (d && d.includes(".") && (h === d || h.endsWith("." + d))) return "." + d;
  }
  return "";
}
function sprachCookieString(lang, hostname, domains) {
  const domain = sprachCookieDomain(hostname, domains);
  return `${SPRACH_COOKIE}=${lang}; Path=/; Max-Age=31536000; SameSite=Lax; Secure${domain ? `; Domain=${domain}` : ""}`;
}
function leseSprachCookie(cookie = typeof document === "undefined" ? "" : document.cookie) {
  for (const part of cookie.split(";")) {
    const [k2, ...v] = part.trim().split("=");
    if (k2 === SPRACH_COOKIE) return alsSprache(decodeURIComponent(v.join("=")));
  }
  return null;
}
function schreibeSprachCookie(lang) {
  if (typeof document === "undefined") return;
  try {
    document.cookie = sprachCookieString(lang, window.location.hostname);
  } catch {
  }
}
function uebernimmSprachParam() {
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
function browserSprache() {
  if (typeof navigator === "undefined") return null;
  const list = Array.isArray(navigator.languages) && navigator.languages.length ? navigator.languages : [navigator.language];
  for (const l of list) {
    const s = alsSprache(l);
    if (s) return s;
  }
  return null;
}
function kontoSpracheAusSession(body) {
  if (!body || typeof body !== "object") return null;
  const d = body;
  return alsSprache(d["ui_locale"]);
}
async function waehleSprache(lang, opts = {}) {
  schreibeSprachCookie(lang);
  if (typeof window !== "undefined") {
    if (opts.storageKey) {
      try {
        window.localStorage.setItem(opts.storageKey, lang);
      } catch {
      }
    }
    try {
      window.dispatchEvent(new CustomEvent(SPRACH_EVENT, { detail: lang }));
    } catch {
    }
  }
  if (opts.speichern) {
    try {
      await opts.speichern(LOCALE[lang]);
    } catch {
    }
  }
}

// src/hauptmenue/konto-stand.ts
var LOCALE2 = { de: "de-DE", en: "en-US", fr: "fr-FR", es: "es-ES", it: "it-IT", nl: "nl-NL", pt: "pt-PT" };
var TEXT = {
  de: {
    tarifZeichen: "Tarif & Zeichen",
    keinTarif: "Kein aktiver Tarif",
    verfuegbar: (n) => `${n} Zeichen verf\xFCgbar`,
    paket: (n) => `${n} Paketzeichen (verfallen nie)`,
    monat: (a, b) => `Basis-Korrektur: ${a} von ${b} Zeichen in diesem Monat frei`,
    nichtVerfuegbar: "Zeichenstand nicht verf\xFCgbar",
    kaufen: "Zeichen kaufen",
    ausgeschoepft: "Kontingent ausgesch\xF6pft",
    uebrig: (a, b) => `${a} von ${b} Zeichen \xFCbrig`,
    bonus: (n) => ` (inkl. ${n} Bonuszeichen)`,
    erneuert: (d) => `, erneuert am ${d}`,
    balkenStand: (p) => `Zeichenstand ${p} Prozent`,
    balkenMonat: (p) => `Monatskontingent ${p} Prozent`,
    docuflatAktiv: "Document-Flat aktiv",
    docuflat: (n) => `Document-Flat (dieser Auftrag): ${n} Zeichen`,
    flatrate: "Flatrate",
    guthabenNav: "Guthaben",
    guthabenStand: (n) => `${n} Zeichen`
  },
  en: {
    tarifZeichen: "Plan & characters",
    keinTarif: "No active plan",
    verfuegbar: (n) => `${n} characters available`,
    paket: (n) => `${n} pack characters (never expire)`,
    monat: (a, b) => `Basic correction: ${a} of ${b} characters free this month`,
    nichtVerfuegbar: "Character balance unavailable",
    kaufen: "Buy characters",
    ausgeschoepft: "Quota exhausted",
    uebrig: (a, b) => `${a} of ${b} characters remaining`,
    bonus: (n) => ` (incl. ${n} bonus characters)`,
    erneuert: (d) => `, renews on ${d}`,
    balkenStand: (p) => `Character balance ${p} percent`,
    balkenMonat: (p) => `Monthly allowance ${p} percent`,
    docuflatAktiv: "Document Flat active",
    docuflat: (n) => `Document Flat (this order): ${n} characters`,
    flatrate: "Flat rate",
    guthabenNav: "Balance",
    guthabenStand: (n) => `${n} characters`
  },
  fr: {
    tarifZeichen: "Tarif et caract\xE8res",
    keinTarif: "Aucun tarif actif",
    verfuegbar: (n) => `${n} caract\xE8res disponibles`,
    paket: (n) => `${n} caract\xE8res pack (n\u2019expirent jamais)`,
    monat: (a, b) => `Correction de base : ${a} sur ${b} caract\xE8res gratuits ce mois-ci`,
    nichtVerfuegbar: "Solde de caract\xE8res indisponible",
    kaufen: "Acheter des caract\xE8res",
    ausgeschoepft: "Contingent \xE9puis\xE9",
    uebrig: (a, b) => `${a} sur ${b} caract\xE8res restants`,
    bonus: (n) => ` (dont ${n} caract\xE8res bonus)`,
    erneuert: (d) => `, renouvel\xE9 le ${d}`,
    balkenStand: (p) => `Solde de caract\xE8res ${p} pour cent`,
    balkenMonat: (p) => `Quota mensuel ${p} pour cent`,
    docuflatAktiv: "Document-Flat actif",
    docuflat: (n) => `Document-Flat (cette commande) : ${n} caract\xE8res`,
    flatrate: "Forfait",
    guthabenNav: "Solde",
    guthabenStand: (n) => `${n} caract\xE8res`
  },
  es: {
    tarifZeichen: "Plan y caracteres",
    keinTarif: "Ning\xFAn plan activo",
    verfuegbar: (n) => `${n} caracteres disponibles`,
    paket: (n) => `${n} caracteres de paquete (no caducan nunca)`,
    monat: (a, b) => `Correcci\xF3n b\xE1sica: ${a} de ${b} caracteres gratuitos este mes`,
    nichtVerfuegbar: "Saldo de caracteres no disponible",
    kaufen: "Comprar caracteres",
    ausgeschoepft: "Cuota agotada",
    uebrig: (a, b) => `${a} de ${b} caracteres restantes`,
    bonus: (n) => ` (incl. ${n} caracteres bonus)`,
    erneuert: (d) => `, se renueva el ${d}`,
    balkenStand: (p) => `Saldo de caracteres ${p} por ciento`,
    balkenMonat: (p) => `Cuota mensual ${p} por ciento`,
    docuflatAktiv: "Document-Flat activo",
    docuflat: (n) => `Document-Flat (este pedido): ${n} caracteres`,
    flatrate: "Tarifa plana",
    guthabenNav: "Saldo",
    guthabenStand: (n) => `${n} caracteres`
  },
  it: {
    tarifZeichen: "Piano e caratteri",
    keinTarif: "Nessun piano attivo",
    verfuegbar: (n) => `${n} caratteri disponibili`,
    paket: (n) => `${n} caratteri pacchetto (non scadono mai)`,
    monat: (a, b) => `Correzione di base: ${a} su ${b} caratteri gratuiti questo mese`,
    nichtVerfuegbar: "Saldo caratteri non disponibile",
    kaufen: "Acquista caratteri",
    ausgeschoepft: "Quota esaurita",
    uebrig: (a, b) => `${a} su ${b} caratteri rimanenti`,
    bonus: (n) => ` (incl. ${n} caratteri bonus)`,
    erneuert: (d) => `, si rinnova il ${d}`,
    balkenStand: (p) => `Saldo caratteri ${p} per cento`,
    balkenMonat: (p) => `Quota mensile ${p} per cento`,
    docuflatAktiv: "Document-Flat attivo",
    docuflat: (n) => `Document-Flat (questo ordine): ${n} caratteri`,
    flatrate: "Tariffa flat",
    guthabenNav: "Saldo",
    guthabenStand: (n) => `${n} caratteri`
  },
  nl: {
    tarifZeichen: "Abonnement en tekens",
    keinTarif: "Geen actief abonnement",
    verfuegbar: (n) => `${n} tekens beschikbaar`,
    paket: (n) => `${n} pakkettekens (vervallen nooit)`,
    monat: (a, b) => `Basiscorrectie: ${a} van ${b} tekens kosteloos deze maand`,
    nichtVerfuegbar: "Tekensaldo niet beschikbaar",
    kaufen: "Tekens kopen",
    ausgeschoepft: "Quota verbruikt",
    uebrig: (a, b) => `${a} van ${b} tekens over`,
    bonus: (n) => ` (incl. ${n} bonustekens)`,
    erneuert: (d) => `, wordt vernieuwd op ${d}`,
    balkenStand: (p) => `Tekensaldo ${p} procent`,
    balkenMonat: (p) => `Maandbudget ${p} procent`,
    docuflatAktiv: "Document-Flat actief",
    docuflat: (n) => `Document-Flat (deze opdracht): ${n} tekens`,
    flatrate: "Vast tarief",
    guthabenNav: "Saldo",
    guthabenStand: (n) => `${n} tekens`
  },
  pt: {
    tarifZeichen: "Plano e caracteres",
    keinTarif: "Nenhum plano ativo",
    verfuegbar: (n) => `${n} caracteres dispon\xEDveis`,
    paket: (n) => `${n} caracteres de pacote (nunca expiram)`,
    monat: (a, b) => `Corre\xE7\xE3o b\xE1sica: ${a} de ${b} caracteres gratuitos este m\xEAs`,
    nichtVerfuegbar: "Saldo de caracteres n\xE3o dispon\xEDvel",
    kaufen: "Comprar caracteres",
    ausgeschoepft: "Quota esgotada",
    uebrig: (a, b) => `${a} de ${b} caracteres restantes`,
    bonus: (n) => ` (incl. ${n} caracteres de b\xF3nus)`,
    erneuert: (d) => `, renova-se em ${d}`,
    balkenStand: (p) => `Saldo de caracteres ${p} por cento`,
    balkenMonat: (p) => `Quota mensal ${p} por cento`,
    docuflatAktiv: "Document-Flat ativo",
    docuflat: (n) => `Document-Flat (este pedido): ${n} caracteres`,
    flatrate: "Tarifa plana",
    guthabenNav: "Saldo",
    guthabenStand: (n) => `${n} caracteres`
  }
};
var TANK_LEER_HINT = "Tarif und Zeichenstand sind noch nicht verf\xFCgbar.";
var TANK_KEIN_TARIF_HINT = "Kein aktiver Tarif.";
var TANK_FEHLER_HINT = "Tarif konnte nicht geladen werden.";
var HINT = {
  de: { leer: TANK_LEER_HINT, fehler: TANK_FEHLER_HINT },
  en: { leer: "Plan and character balance are not available yet.", fehler: "The plan could not be loaded." },
  fr: { leer: "Le tarif et le solde de caract\xE8res ne sont pas encore disponibles.", fehler: "Impossible de charger le tarif." },
  es: { leer: "El plan y el saldo de caracteres a\xFAn no est\xE1n disponibles.", fehler: "No se pudo cargar el plan." },
  it: { leer: "Il piano e il saldo caratteri non sono ancora disponibili.", fehler: "Impossibile caricare il piano." },
  nl: { leer: "Abonnement en tekensaldo zijn nog niet beschikbaar.", fehler: "Het abonnement kon niet worden geladen." },
  pt: { leer: "O plano e o saldo de caracteres ainda n\xE3o est\xE3o dispon\xEDveis.", fehler: "N\xE3o foi poss\xEDvel carregar o plano." }
};
var TARIF_QUELLEN = ["tarif", "plan", "kontingent"];
function fmtZeichen(n, sprache = "de") {
  return n.toLocaleString(LOCALE2[sprache]);
}
function zahl(v) {
  if (typeof v === "number" && Number.isFinite(v) && v >= 0) return v;
  if (typeof v === "string" && /^\d+$/.test(v)) return Number(v);
  return void 0;
}
function text(v) {
  return typeof v === "string" && v.trim() ? v.trim() : void 0;
}
function datum(iso, sprache) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(LOCALE2[sprache]);
}
function validSprache(v) {
  return /^(de|en|fr|es|it|nl|pt)$/i.test(v);
}
function uiSprache(storageKey = keys().lang, konto) {
  if (typeof window === "undefined") return "de";
  try {
    const param = new URLSearchParams(window.location.search).get("lang") || "";
    if (validSprache(param)) {
      const lang = param.toLowerCase();
      window.localStorage.setItem(storageKey, lang);
      return lang;
    }
  } catch {
  }
  const explizit = uebernimmSprachParam() ?? leseSprachCookie();
  if (explizit) return explizit;
  try {
    const stored = window.localStorage.getItem(storageKey) || "";
    if (validSprache(stored)) return stored.toLowerCase();
  } catch {
  }
  if (konto === void 0 || konto === null) return "de";
  return kontoSpracheAusSession(konto) ?? browserSprache() ?? "de";
}
function pick(objs, keys2) {
  for (const o of objs) for (const k2 of keys2) if (o[k2] !== void 0 && o[k2] !== null) return o[k2];
  return void 0;
}
function readKontoTarif(data) {
  if (!data || typeof data !== "object") return null;
  const d = data;
  const objs = [
    ...TARIF_QUELLEN.map((k2) => d[k2]).filter((v) => !!v && typeof v === "object"),
    d
  ];
  const name = text(pick(objs.slice(0, -1), ["name"])) ?? text(d["tarif"]) ?? text(d["plan"]) ?? text(d["tarif_name"]) ?? text(d["plan_name"]);
  const gesamt = zahl(pick(objs, ["zeichen_gesamt", "gesamt", "total_chars"]));
  const verbraucht = zahl(pick(objs, ["zeichen_verbraucht", "verbraucht", "used_chars"]));
  const uebrigDirekt = zahl(pick(objs, ["zeichen_uebrig", "uebrig", "remaining_chars"]));
  const erneuertAm = text(pick(objs, ["erneuert_am", "renews_at"]));
  const out = {};
  if (name) out.name = name;
  if (pick(objs, ["ausgeschoepft", "exhausted"]) === true) out.ausgeschoepft = true;
  const bonus = zahl(pick(objs, ["bonus_zeichen", "bonus_chars"]));
  if (bonus && bonus > 0) out.bonus = bonus;
  if (gesamt && gesamt > 0) {
    const uebrig = uebrigDirekt ?? (verbraucht !== void 0 ? Math.max(0, gesamt - verbraucht) : void 0);
    if (uebrig !== void 0) {
      out.gesamt = gesamt;
      out.uebrig = Math.min(uebrig, gesamt);
    }
  }
  if (erneuertAm) out.erneuertAm = erneuertAm;
  return out.name || out.gesamt || out.ausgeschoepft ? out : null;
}
function readKontoStand(data) {
  if (!data || typeof data !== "object") return {};
  const d = data;
  const zeichen2 = d["zeichen"] && typeof d["zeichen"] === "object" ? d["zeichen"] : void 0;
  const stand = {};
  if (d["logged_in"] === true) stand.loggedIn = true;
  if (d["logged_in"] === false) stand.loggedIn = false;
  if (zeichen2?.["unlesbar"] === true) stand.unlesbar = true;
  if (d["has_flatrate"] === true || d["hasFlatrate"] === true) stand.hasFlatrate = true;
  const paket = zahl(d["paket_zeichen"]) ?? zahl(d["paketZeichen"]) ?? zahl(zeichen2?.["paket"]);
  if (paket !== void 0) stand.paketZeichen = paket;
  const monatVerfuegbar = zahl(d["monat_verfuegbar"]) ?? zahl(d["monatVerfuegbar"]);
  const monatGesamt = zahl(d["monat_gesamt"]) ?? zahl(d["monatGesamt"]);
  if (monatVerfuegbar !== void 0) stand.monatVerfuegbar = monatVerfuegbar;
  if (monatGesamt !== void 0) stand.monatGesamt = monatGesamt;
  const basiskorrekturVerfuegbar = zahl(d["basiskorrektur_verfuegbar"]) ?? zahl(d["basiskorrekturVerfuegbar"]);
  const basiskorrekturGesamt = zahl(d["basiskorrektur_gesamt"]) ?? zahl(d["basiskorrekturGesamt"]);
  if (basiskorrekturVerfuegbar !== void 0) stand.basiskorrekturVerfuegbar = basiskorrekturVerfuegbar;
  if (basiskorrekturGesamt !== void 0) stand.basiskorrekturGesamt = basiskorrekturGesamt;
  const zeichenGesamt = zahl(zeichen2?.["gesamt"]) ?? zahl(d["gesamt_zeichen"]) ?? zahl(d["zeichen_gesamt"]) ?? zahl(d["zeichenGesamt"]);
  if (zeichenGesamt !== void 0) stand.zeichenGesamt = zeichenGesamt;
  if (zeichen2?.["hat_docuflat"] === true || d["hat_docuflat"] === true) stand.hatDocuflat = true;
  const docuflat = zahl(zeichen2?.["docuflat"]) ?? zahl(d["docuflat_zeichen"]);
  if (docuflat !== void 0) stand.docuflatZeichen = docuflat;
  const tarif = readKontoTarif(data);
  if (tarif) stand.tarif = tarif;
  return stand;
}
function hatAktivenTarif(stand) {
  const t = stand.tarif;
  return Boolean(t && (t.name || t.ausgeschoepft || t.gesamt));
}
function hatKontoZahlen(stand) {
  if (stand.unlesbar) return false;
  if (stand.zeichenGesamt !== void 0) return true;
  if (stand.paketZeichen !== void 0) return true;
  if (stand.monatGesamt !== void 0) return true;
  const t = stand.tarif;
  return Boolean(t && (t.ausgeschoepft || t.gesamt && t.uebrig !== void 0));
}
function verfuegbarZeichen(stand) {
  if (stand.unlesbar) return 0;
  return stand.zeichenGesamt ?? 0;
}
function tankPercent(t) {
  return t.ausgeschoepft ? 0 : t.gesamt ? Math.round((t.uebrig ?? 0) / t.gesamt * 100) : null;
}
function tankTooltip(t, sprache = "de") {
  const tx = TEXT[sprache];
  const erneuerung = t.erneuertAm ? tx.erneuert(datum(t.erneuertAm, sprache)) : "";
  if (t.ausgeschoepft) return `${tx.ausgeschoepft}${erneuerung}`;
  if (!t.gesamt || t.uebrig === void 0) return null;
  let s = tx.uebrig(fmtZeichen(t.uebrig, sprache), fmtZeichen(t.gesamt, sprache));
  if (t.bonus) s += tx.bonus(fmtZeichen(t.bonus, sprache));
  return s + erneuerung;
}
function hatDocuflat(stand) {
  return Boolean(stand.hatDocuflat);
}
function docuflatZeile(stand, sprache) {
  if (!hatDocuflat(stand)) return null;
  return TEXT[sprache].docuflat(fmtZeichen(stand.docuflatZeichen ?? 0, sprache));
}
function paketZeile(stand, sprache) {
  if (!stand.paketZeichen || stand.paketZeichen <= 0) return null;
  return TEXT[sprache].paket(fmtZeichen(stand.paketZeichen, sprache));
}
function basiskorrekturZeile(stand, sprache) {
  if (!stand.basiskorrekturGesamt || stand.basiskorrekturGesamt <= 0 || stand.basiskorrekturVerfuegbar === void 0) return null;
  return TEXT[sprache].monat(
    fmtZeichen(stand.basiskorrekturVerfuegbar, sprache),
    fmtZeichen(stand.basiskorrekturGesamt, sprache)
  );
}
function tarifZeile(stand, sprache) {
  if (!hatAktivenTarif(stand)) return null;
  if (stand.tarif) return tankTooltip(stand.tarif, sprache);
  if (stand.hasFlatrate) return TEXT[sprache].flatrate;
  return null;
}
function kontoTankTooltip(stand, sprache = "de") {
  const parts = [docuflatZeile(stand, sprache), tarifZeile(stand, sprache), paketZeile(stand, sprache), basiskorrekturZeile(stand, sprache)].filter(
    (x) => Boolean(x)
  );
  return parts.length ? parts.join("\n") : null;
}
function statusHinweis(status, sprache) {
  if (status === "error") return HINT[sprache].fehler;
  if (status === "loading") return HINT[sprache].leer;
  return TEXT[sprache].nichtVerfuegbar;
}
function basiskorrekturPercent(stand) {
  if (stand.basiskorrekturGesamt && stand.basiskorrekturGesamt > 0 && stand.basiskorrekturVerfuegbar !== void 0) {
    return Math.round(stand.basiskorrekturVerfuegbar / stand.basiskorrekturGesamt * 100);
  }
  return null;
}
function tarifMonatPercent(stand) {
  if (stand.monatGesamt && stand.monatGesamt > 0 && stand.monatVerfuegbar !== void 0) {
    return Math.round(stand.monatVerfuegbar / stand.monatGesamt * 100);
  }
  return null;
}
function balken(stand) {
  if (hatAktivenTarif(stand) && stand.tarif?.gesamt && stand.tarif.gesamt > 0) {
    const percent2 = tankPercent(stand.tarif);
    if (percent2 === null || percent2 <= 0) return { percent: null, hidden: true, monat: false };
    return { percent: percent2, hidden: false, monat: false };
  }
  const basisPercent = basiskorrekturPercent(stand);
  if (basisPercent !== null) return { percent: basisPercent, hidden: false, monat: true };
  const percent = tarifMonatPercent(stand);
  if (percent === null) return { percent: null, hidden: true, monat: true };
  return { percent, hidden: false, monat: true };
}
function fehlstandTitel(stand, status, sprache) {
  const tx = TEXT[sprache];
  if (status === "loading") return tx.tarifZeichen;
  if (stand.unlesbar || stand.loggedIn === false || status === "error") return tx.nichtVerfuegbar;
  return tx.tarifZeichen;
}
function kontoTankView(stand, status = "werte", sprache = "de") {
  const tx = TEXT[sprache];
  if (!hatKontoZahlen(stand)) {
    return {
      title: fehlstandTitel(stand, status, sprache),
      subtitle: null,
      extra: null,
      stand: null,
      tooltip: statusHinweis(status, sprache),
      barPercent: null,
      barHidden: true,
      barLabel: tx.nichtVerfuegbar,
      showKauf: false,
      unavailable: true
    };
  }
  const verfuegbar = verfuegbarZeichen(stand);
  const title = hatAktivenTarif(stand) ? stand.tarif?.name ?? (stand.hasFlatrate ? tx.flatrate : hatDocuflat(stand) ? tx.docuflatAktiv : tx.keinTarif) : hatDocuflat(stand) ? tx.docuflatAktiv : tx.keinTarif;
  const standKurz = tx.guthabenStand(fmtZeichen(verfuegbar, sprache));
  const gauge = balken(stand);
  const tooltip = kontoTankTooltip(stand, sprache) ?? (hatAktivenTarif(stand) || hatDocuflat(stand) ? tx.tarifZeichen : tx.keinTarif);
  return {
    title,
    subtitle: null,
    extra: null,
    stand: standKurz,
    tooltip,
    barPercent: gauge.hidden ? null : gauge.percent,
    barHidden: gauge.hidden,
    barLabel: gauge.hidden || gauge.percent === null ? hatDocuflat(stand) ? tx.docuflatAktiv : tx.keinTarif : gauge.monat ? tx.balkenMonat(gauge.percent) : tx.balkenStand(gauge.percent),
    showKauf: verfuegbar === 0,
    unavailable: false
  };
}
function kontoKaufLabel(sprache = "de") {
  return TEXT[sprache].kaufen;
}
function guthabenNavLabel(_stand, _status, sprache = "de") {
  return TEXT[sprache].guthabenNav;
}
function guthabenStandKurz(stand, status = "werte", sprache = "de") {
  return kontoTankView(stand, status, sprache).stand;
}
function guthabenNavHref(stand, status, kontoHref, shopHref) {
  return kontoTankView(stand, status).showKauf ? shopHref : kontoHref;
}
var ShellContext = createContext(null);
function useShell() {
  const value = useContext(ShellContext);
  if (!value) throw new Error("useShell must be used within ShellProvider");
  return value;
}
function useOptionalShell() {
  return useContext(ShellContext);
}
function ShellSession({ children, auftrag }) {
  const config = useOptionalShell()?.config;
  if (!config) throw new Error("ShellSession requires ShellProvider");
  const sessionUrl = sessionEndpointUrl(config.endpoints.session, auftrag);
  const query = useQuery({
    queryKey: ["shell-session", sessionUrl],
    queryFn: () => config.api(sessionUrl),
    enabled: typeof window !== "undefined",
    retry: false
  });
  const [sprachVersion, setSprachVersion] = useState(0);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onSprache = () => setSprachVersion((v) => v + 1);
    window.addEventListener(SPRACH_EVENT, onSprache);
    return () => window.removeEventListener(SPRACH_EVENT, onSprache);
  }, []);
  const konto = readKontoStand(query.data ?? {});
  const tarif = konto.tarif ?? null;
  const tankStatus = query.isLoading ? "loading" : query.isError ? "error" : hatKontoZahlen(konto) ? hatAktivenTarif(konto) ? "werte" : "kein_tarif" : "kein_tarif";
  const auth = query.isLoading ? "loading" : konto.loggedIn === false ? "guest" : konto.loggedIn === true || hatKontoZahlen(konto) || Boolean(tarif) ? "user" : "guest";
  const value = useMemo(
    () => ({
      config,
      session: query.data,
      konto,
      tarif,
      tankStatus,
      auth,
      sprache: uiSprache(config.storageKeys.lang, query.data),
      refreshSession: query.refetch
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [auth, config, konto, query.data, query.refetch, tarif, tankStatus, sprachVersion]
  );
  return /* @__PURE__ */ jsx(ShellContext.Provider, { value, children });
}
function ShellProvider({
  config,
  children,
  queryClient,
  auftrag
}) {
  const resolved = useMemo(() => resolveShellConfig(config), [config]);
  setResolvedShellConfig(resolved);
  const [owned] = useState(() => queryClient ?? new QueryClient());
  const client = queryClient ?? owned;
  const bootstrap = {
    config: resolved,
    session: void 0,
    konto: {},
    tarif: null,
    tankStatus: "loading",
    auth: "loading",
    sprache: uiSprache(resolved.storageKeys.lang),
    refreshSession: async () => void 0
  };
  return /* @__PURE__ */ jsx(QueryClientProvider, { client, children: /* @__PURE__ */ jsx(ShellContext.Provider, { value: bootstrap, children: /* @__PURE__ */ jsx(ShellSession, { auftrag, children }) }) });
}
function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// src/hauptmenue/katalog.ts
var APP_KATALOG_GRUPPEN = [
  {
    id: "vorbereiten",
    alternative: false,
    label: {
      de: "Vorbereiten und verbessern",
      en: "Prepare and improve",
      fr: "Pr\xE9parer et am\xE9liorer",
      es: "Preparar y mejorar",
      it: "Preparare e migliorare",
      nl: "Voorbereiden en verbeteren",
      pt: "Preparar e melhorar"
    }
  },
  {
    id: "selfpublishing",
    alternative: true,
    label: {
      de: "Self-Publishing",
      en: "Self-publishing",
      fr: "Auto\xE9dition",
      es: "Autoedici\xF3n",
      it: "Self-publishing",
      nl: "Selfpublishing",
      pt: "Autopublica\xE7\xE3o"
    }
  },
  {
    id: "verlag",
    alternative: true,
    label: {
      de: "Verlag suchen",
      en: "Find a publisher",
      fr: "Trouver un \xE9diteur",
      es: "Buscar una editorial",
      it: "Cercare un editore",
      nl: "Uitgeverij zoeken",
      pt: "Procurar uma editora"
    }
  },
  {
    id: "extras",
    alternative: false,
    label: {
      de: "Extras",
      en: "Extras",
      fr: "Extras",
      es: "Extras",
      it: "Extra",
      nl: "Extra's",
      pt: "Extras"
    }
  }
];
var APP_KATALOG = [
  {
    id: "analyse",
    group: "vorbereiten",
    aliases: ["gutachten", "xray", "x-ray", "xray_gutachten", "analyse_start", "manuskript-analyse", "manuskript_analyse"],
    label: { de: "Gutachten (X-Ray)", en: "Manuscript Assessment (X-Ray)", fr: "Expertise (X-Ray)", es: "Informe de manuscrito (X-Ray)", it: "Perizia (X-Ray)", nl: "Manuscriptbeoordeling (X-Ray)", pt: "Avalia\xE7\xE3o de manuscrito (X-Ray)" },
    claim: {
      de: "Potenzial und Zusammenh\xE4nge im Manuskript erkennen",
      en: "See potential and connections in the manuscript",
      fr: "Rep\xE9rer le potentiel et les liens dans le manuscrit",
      es: "Reconocer el potencial y las conexiones en el manuscrito",
      it: "Riconoscere il potenziale e i collegamenti nel manoscritto",
      nl: "Potentieel en verbanden in het manuscript herkennen",
      pt: "Reconhecer o potencial e as rela\xE7\xF5es no manuscrito"
    }
  },
  {
    id: "editor",
    group: "vorbereiten",
    aliases: ["text-editor", "lektorat", "korrektur", "feinschliff"],
    label: { de: "Textbuddy Editor", en: "Textbuddy Editor", fr: "\xC9diteur Textbuddy", es: "Textbuddy Editor", it: "Textbuddy Editor", nl: "Textbuddy Editor", pt: "Textbuddy Editor" },
    claim: {
      de: "Text lesen, bearbeiten und automatisch verbessern",
      en: "Read, edit, and improve the text automatically",
      fr: "Lire, modifier et am\xE9liorer le texte automatiquement",
      es: "Leer, editar y mejorar el texto autom\xE1ticamente",
      it: "Leggere, modificare e migliorare il testo automaticamente",
      nl: "Tekst lezen, bewerken en automatisch verbeteren",
      pt: "Ler, editar e melhorar o texto automaticamente"
    }
  },
  {
    id: "organizer",
    group: "vorbereiten",
    aliases: ["story-studio"],
    label: { de: "Organizer", en: "Organizer", fr: "Organizer", es: "Organizer", it: "Organizer", nl: "Organizer", pt: "Organizer" },
    claim: {
      de: "Alle Manuskripte und der \xDCberblick",
      en: "All manuscripts and your overview",
      fr: "Tous les manuscrits et la vue d\u2019ensemble",
      es: "Todos los manuscritos y tu visi\xF3n general",
      it: "Tutti i manoscritti e la tua visione d\u2019insieme",
      nl: "Alle manuscripten en je overzicht",
      pt: "Todos os manuscritos e a tua vis\xE3o geral"
    }
  },
  {
    id: "layout",
    group: "selfpublishing",
    aliases: ["buchsatz", "satz", "typesetting"],
    label: { de: "Buchsatz", en: "Typesetting", fr: "Mise en pages", es: "Maquetaci\xF3n", it: "Impaginazione", nl: "Boekopmaak", pt: "Pagina\xE7\xE3o" },
    claim: {
      de: "Druckfertiges PDF und E-Book erzeugen",
      en: "Create a print-ready PDF and ebook",
      fr: "Produire le PDF pr\xEAt \xE0 imprimer et l\u2019ebook",
      es: "Crear un PDF listo para imprimir y un ebook",
      it: "Creare PDF pronto per la stampa ed ebook",
      nl: "Drukklare pdf en e-book maken",
      pt: "Criar PDF pronto a imprimir e ebook"
    }
  },
  {
    id: "cover",
    group: "selfpublishing",
    aliases: ["umschlag", "umschlag-designer", "cover-designer", "cover_designer"],
    label: { de: "Umschlag-Designer", en: "Cover designer", fr: "Concepteur de couverture", es: "Dise\xF1ador de cubiertas", it: "Designer di copertine", nl: "Omslagontwerper", pt: "Designer de capas" },
    claim: {
      de: "Umschlag f\xFCr Druck und E-Book gestalten",
      en: "Design the cover for print and ebook",
      fr: "Concevoir la couverture pour l\u2019imprim\xE9 et l\u2019ebook",
      es: "Dise\xF1ar la cubierta para impresi\xF3n y ebook",
      it: "Progettare la copertina per stampa ed ebook",
      nl: "Omslag voor druk en e-book ontwerpen",
      pt: "Conceber a capa para impress\xE3o e ebook"
    }
  },
  {
    id: "mockups",
    group: "selfpublishing",
    aliases: ["mockup", "3d-mockup", "3d-mockups"],
    label: { de: "3D-Mockups", en: "3D mockups", fr: "Mockups 3D", es: "Mockups 3D", it: "Mockup 3D", nl: "3D-mock-ups", pt: "Mockups 3D" },
    claim: {
      de: "3D-Ansichten des Buchs generieren",
      en: "Generate 3D views of the book",
      fr: "G\xE9n\xE9rer des vues 3D du livre",
      es: "Generar vistas 3D del libro",
      it: "Generare viste 3D del libro",
      nl: "3D-weergaven van het boek genereren",
      pt: "Gerar vistas 3D do livro"
    }
  },
  {
    id: "audio",
    group: "selfpublishing",
    aliases: ["hoerbuch", "h\xF6rbuch", "audiobook"],
    label: { de: "H\xF6rbuch", en: "Audiobook", fr: "Livre audio", es: "Audiolibro", it: "Audiolibro", nl: "Luisterboek", pt: "Audiolivro" },
    claim: {
      de: "Dein eigenes H\xF6rbuch produzieren",
      en: "Produce your own audiobook",
      fr: "Produis ton propre livre audio",
      es: "Produce tu propio audiolibro",
      it: "Produci il tuo audiolibro",
      nl: "Produceer je eigen luisterboek",
      pt: "Produz o teu pr\xF3prio audiolivro"
    }
  },
  {
    id: "selfpublishing",
    group: "selfpublishing",
    aliases: ["veroeffentlichung", "ver\xF6ffentlichung", "pod", "selbst-veroeffentlichen", "self-publishing"],
    label: { de: "Ver\xF6ffentlichung", en: "Publishing", fr: "Publication", es: "Publicaci\xF3n", it: "Pubblicazione", nl: "Publicatie", pt: "Publica\xE7\xE3o" },
    claim: {
      de: "In Buchhandlungen und Online-Shops",
      en: "In bookstores and online shops",
      fr: "En librairie et dans les boutiques en ligne",
      es: "En librer\xEDas y tiendas online",
      it: "Nelle librerie e nei negozi online",
      nl: "In boekhandels en online winkels",
      pt: "Em livrarias e lojas online"
    }
  },
  {
    id: "expose",
    group: "verlag",
    aliases: ["expos\xE9", "verlag", "verlagssuche", "einreichung"],
    label: { de: "Expos\xE9 & Verlag", en: "Proposal & publishers", fr: "Synopsis et \xE9diteurs", es: "Propuesta y editoriales", it: "Proposta ed editori", nl: "Voorstel & uitgevers", pt: "Proposta e editoras" },
    claim: {
      de: "Verlagssuche und Einreichungspaket vorbereiten",
      en: "Prepare the publisher search and submission pack",
      fr: "Pr\xE9parer la recherche d\u2019\xE9diteur et le dossier de soumission",
      es: "Preparar la b\xFAsqueda de editorial y el paquete de env\xEDo",
      it: "Preparare la ricerca dell\u2019editore e il pacchetto di presentazione",
      nl: "Zoektocht naar een uitgever en inzendpakket voorbereiden",
      pt: "Preparar a procura de editora e o dossier de submiss\xE3o"
    }
  },
  {
    id: "metadaten",
    group: "extras",
    aliases: ["buchdaten", "metadata", "meta"],
    label: { de: "Metadaten", en: "Metadata", fr: "M\xE9tadonn\xE9es", es: "Metadatos", it: "Metadati", nl: "Metadata", pt: "Metadados" },
    claim: {
      de: "Buchdaten und Ausgaben erfassen",
      en: "Capture book data and editions",
      fr: "Saisir les donn\xE9es du livre et les \xE9ditions",
      es: "Registrar los datos del libro y las ediciones",
      it: "Registrare i dati del libro e le edizioni",
      nl: "Boekgegevens en edities vastleggen",
      pt: "Registar os dados do livro e as edi\xE7\xF5es"
    }
  }
];
var BY_ID = new Map(APP_KATALOG.map((e) => [e.id, e]));
var ALIAS_TO_ID = /* @__PURE__ */ new Map();
for (const e of APP_KATALOG) {
  ALIAS_TO_ID.set(norm(e.id), e.id);
  for (const a of e.aliases) ALIAS_TO_ID.set(norm(a), e.id);
}
var GROUP_ALIASES = {
  vorbereiten: "vorbereiten",
  manuskript_pruefen: "vorbereiten",
  manuskript_pruefen_und_verbessern: "vorbereiten",
  prepare: "vorbereiten",
  selfpublishing: "selfpublishing",
  selbstverlag: "selfpublishing",
  selbst_verlegen: "selfpublishing",
  satz: "selfpublishing",
  buchsatz: "selfpublishing",
  verlag: "verlag",
  verlag_suchen: "verlag",
  expose: "verlag",
  extras: "extras",
  metadaten: "extras"
};
function norm(v) {
  return v.trim().toLowerCase().replace(/ß/g, "ss");
}
function katalogEintrag(id) {
  if (!id?.trim()) return void 0;
  const mapped = ALIAS_TO_ID.get(norm(id));
  return mapped ? BY_ID.get(mapped) : void 0;
}
function katalogGruppe(id) {
  if (!id?.trim()) return void 0;
  const mapped = GROUP_ALIASES[norm(id).replace(/-/g, "_")];
  return APP_KATALOG_GRUPPEN.find((g) => g.id === mapped || g.id === id);
}
function katalogIndex(id) {
  const entry = katalogEintrag(id);
  if (!entry) return APP_KATALOG.length + 1;
  return APP_KATALOG.findIndex((e) => e.id === entry.id);
}
function applyKatalog(app, sprache = "de") {
  const entry = katalogEintrag(app.id);
  if (!entry) return app;
  return {
    ...app,
    label: app.brandLabel?.trim() || entry.label[sprache],
    claim: entry.claim[sprache],
    group: entry.group
  };
}
function applyKatalogApps(apps, sprache = "de") {
  return (apps ?? []).map((app) => applyKatalog(app, sprache));
}
function menueAppGruppen(aktuelleApp, apps, sprache = "de") {
  const list = applyKatalogApps(apps, sprache).filter((app) => app.id !== aktuelleApp);
  const buckets = /* @__PURE__ */ new Map();
  const rest = [];
  for (const app of list) {
    const entry = katalogEintrag(app.id);
    if (!entry) {
      rest.push(app);
      continue;
    }
    const bucket = buckets.get(entry.group) ?? [];
    bucket.push(app);
    buckets.set(entry.group, bucket);
  }
  const sections = [];
  for (const g of APP_KATALOG_GRUPPEN) {
    const items = buckets.get(g.id);
    if (!items?.length) continue;
    items.sort((a, b) => katalogIndex(a.id) - katalogIndex(b.id));
    sections.push({
      group: { id: g.id, label: g.label[sprache], alternative: g.alternative },
      apps: items
    });
  }
  if (rest.length) sections.push({ group: null, apps: rest });
  return sections;
}
function schrittOhnePraefix(id) {
  const v = id?.trim() ?? "";
  const i = v.indexOf("_");
  return i > 0 && i < v.length - 1 ? v.slice(i + 1) : void 0;
}
function katalogAppIdFuerSchritt(id, app) {
  return katalogEintrag(app)?.id ?? katalogEintrag(id)?.id ?? katalogEintrag(schrittOhnePraefix(id))?.id;
}

// src/hauptmenue/apps.ts
function catalog(apps) {
  return apps ?? getResolvedShellConfig()?.apps ?? [];
}
function menueApps(aktuelleApp, apps, sprache = "de") {
  return menueAppGruppen(aktuelleApp, apps ?? catalog(), sprache).flatMap((section) => section.apps);
}
function istFahrplanVerfuegbar(kontext = {}, signal) {
  if (typeof signal === "function") return signal(kontext);
  if (typeof signal === "boolean") return signal;
  if (kontext.fahrplan === true) return true;
  if (kontext.fahrplan === false) return false;
  return Boolean(kontext.auftrag?.trim());
}
function istAppWechselnVerfuegbar(aktuelleApp, kontext = {}, signal) {
  if (typeof signal === "function") return signal(kontext, aktuelleApp);
  if (typeof signal === "boolean") return signal;
  if (aktuelleApp === "organizer") return Boolean(kontext.auftrag?.trim());
  return true;
}
function katalogApps(apps, sprache = "de") {
  return applyKatalogApps(catalog(apps), sprache);
}
function navOrder(signedIn) {
  return signedIn ? ["organizer", "neu", "apps", "fahrplan", "konto"] : ["organizer", "apps", "fahrplan", "preise", "anmelden", "registrieren"];
}
function findApp(id, apps) {
  return catalog(apps).find((app) => app.id === id);
}
var DropdownMenu = ({ modal = false, ...props }) => /* @__PURE__ */ jsx(DropdownMenuPrimitive.Root, { modal, ...props });
var DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
var DropdownMenuSubTrigger = React.forwardRef(({ className, inset, children, ...props }, ref) => /* @__PURE__ */ jsxs(
  DropdownMenuPrimitive.SubTrigger,
  {
    ref,
    className: cn(
      "flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none focus:bg-accent data-[state=open]:bg-accent [&_svg]:pointer-events-none [&_svg:not([data-app-icon])]:size-4 [&_svg]:shrink-0",
      inset && "pl-8",
      className
    ),
    ...props,
    children: [
      children,
      /* @__PURE__ */ jsx(ChevronRight, { className: "ml-auto" })
    ]
  }
));
DropdownMenuSubTrigger.displayName = DropdownMenuPrimitive.SubTrigger.displayName;
var DropdownMenuSubContent = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  DropdownMenuPrimitive.SubContent,
  {
    ref,
    className: cn(
      "sh-dropdown-content z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-lg",
      className
    ),
    ...props
  }
));
DropdownMenuSubContent.displayName = DropdownMenuPrimitive.SubContent.displayName;
var DropdownMenuContent = React.forwardRef(({ className, sideOffset = 4, collisionPadding = 8, side = "bottom", ...props }, ref) => /* @__PURE__ */ jsx(DropdownMenuPrimitive.Portal, { children: /* @__PURE__ */ jsx(
  DropdownMenuPrimitive.Content,
  {
    ref,
    ...props,
    side,
    sideOffset,
    collisionPadding,
    className: cn(
      "sh-dropdown-content z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-[8rem] overflow-y-auto overflow-x-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md",
      className
    )
  }
) }));
DropdownMenuContent.displayName = DropdownMenuPrimitive.Content.displayName;
var DropdownMenuItem = React.forwardRef(({ className, inset, ...props }, ref) => /* @__PURE__ */ jsx(
  DropdownMenuPrimitive.Item,
  {
    ref,
    className: cn(
      "relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&>svg]:size-4 [&>svg]:shrink-0",
      inset && "pl-8",
      className
    ),
    ...props
  }
));
DropdownMenuItem.displayName = DropdownMenuPrimitive.Item.displayName;
var DropdownMenuCheckboxItem = React.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ jsxs(
  DropdownMenuPrimitive.CheckboxItem,
  {
    ref,
    className: cn(
      "relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    ),
    ...props,
    children: [
      /* @__PURE__ */ jsx("span", { className: "absolute left-2 flex h-3.5 w-3.5 items-center justify-center", children: /* @__PURE__ */ jsx(DropdownMenuPrimitive.ItemIndicator, { children: /* @__PURE__ */ jsx(Check, { className: "h-4 w-4" }) }) }),
      children
    ]
  }
));
DropdownMenuCheckboxItem.displayName = DropdownMenuPrimitive.CheckboxItem.displayName;
var DropdownMenuRadioItem = React.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ jsxs(
  DropdownMenuPrimitive.RadioItem,
  {
    ref,
    className: cn(
      "relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    ),
    ...props,
    children: [
      /* @__PURE__ */ jsx("span", { className: "absolute left-2 flex h-3.5 w-3.5 items-center justify-center", children: /* @__PURE__ */ jsx(DropdownMenuPrimitive.ItemIndicator, { children: /* @__PURE__ */ jsx(Circle, { className: "h-2 w-2 fill-current" }) }) }),
      children
    ]
  }
));
DropdownMenuRadioItem.displayName = DropdownMenuPrimitive.RadioItem.displayName;
var DropdownMenuLabel = React.forwardRef(({ className, inset, ...props }, ref) => /* @__PURE__ */ jsx(
  DropdownMenuPrimitive.Label,
  {
    ref,
    className: cn("px-2 py-1.5 text-sm font-semibold", inset && "pl-8", className),
    ...props
  }
));
DropdownMenuLabel.displayName = DropdownMenuPrimitive.Label.displayName;
var DropdownMenuSeparator = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  DropdownMenuPrimitive.Separator,
  {
    ref,
    className: cn("-mx-1 my-1 h-px bg-muted", className),
    ...props
  }
));
DropdownMenuSeparator.displayName = DropdownMenuPrimitive.Separator.displayName;
var PAPER = "#fff7ee";
var VIEW = "6 6 52 52";
function Buchstabe({ fill }) {
  return /* @__PURE__ */ jsx("text", { x: "32", y: "43", fill, fontFamily: "Outfit, ui-sans-serif, sans-serif", fontSize: "28", fontWeight: "700", textAnchor: "middle", children: "S" });
}
function glyphs(face, line, inner, outline) {
  return {
    organizer: /* @__PURE__ */ jsx(Buchstabe, { fill: face }),
    expose: /* @__PURE__ */ jsx(Buchstabe, { fill: face }),
    selfpublishing: /* @__PURE__ */ jsx(Buchstabe, { fill: face }),
    mockups: /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx("path", { d: "m16 13 28 6v34l-28-7z", fill: face }),
      /* @__PURE__ */ jsx("path", { d: "m44 19 6-4v34l-6 4z", fill: inner, stroke: outline, strokeWidth: "1.5" }),
      /* @__PURE__ */ jsx("path", { d: "m16 13 6-4 28 6-6 4z", fill: face, opacity: "0.55" }),
      /* @__PURE__ */ jsx("path", { d: "m23 25 14 3m-14 7 14 3", stroke: line, strokeWidth: "3" })
    ] }),
    cover: /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx("path", { d: "M18 12h28v40H18z", fill: face }),
      /* @__PURE__ */ jsx("path", { d: "M18 12h6v40h-6z", fill: inner, opacity: "0.7" }),
      /* @__PURE__ */ jsx("path", { d: "M28 22h12M28 30h12M28 38h8", stroke: line, strokeWidth: "2.5", strokeLinecap: "round" })
    ] }),
    layout: /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx("path", { d: "M14 15h17v36H14zm20 0h16v36H34z", fill: face }),
      /* @__PURE__ */ jsx("path", { d: "M19 24h8m-8 8h8m11-8h8m-8 8h8", stroke: line, strokeWidth: "3" })
    ] }),
    metadaten: /* @__PURE__ */ jsx("path", { d: "M14 48V16h7l11 16 11-16h7v32h-7V28l-11 15-11-15v20z", fill: face }),
    editor: /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx("rect", { x: "12", y: "14", width: "28", height: "36", rx: "3", fill: face }),
      /* @__PURE__ */ jsx("path", { d: "M19 26h14M19 34h14M19 42h9", stroke: line, strokeWidth: "2.5", strokeLinecap: "round" }),
      /* @__PURE__ */ jsx("path", { d: "M38 16l12 5-18 28-9 2 3-9z", fill: inner, stroke: outline, strokeWidth: "2", strokeLinejoin: "round" })
    ] }),
    audio: /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx("path", { d: "M16 34v-6a16 16 0 0 1 32 0v6", fill: "none", stroke: face, strokeWidth: "6", strokeLinecap: "round" }),
      /* @__PURE__ */ jsx("rect", { x: "10", y: "32", width: "12", height: "18", rx: "4", fill: face }),
      /* @__PURE__ */ jsx("rect", { x: "42", y: "32", width: "12", height: "18", rx: "4", fill: face })
    ] }),
    analyse: /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx("rect", { x: "12", y: "12", width: "28", height: "36", rx: "3", fill: face }),
      /* @__PURE__ */ jsx("path", { d: "M19 24h14M19 32h14M19 40h8", stroke: line, strokeWidth: "2.5", strokeLinecap: "round" }),
      /* @__PURE__ */ jsx("circle", { cx: "42", cy: "42", r: "9", fill: inner, stroke: outline, strokeWidth: "3" }),
      /* @__PURE__ */ jsx("path", { d: "M48.5 48.5 56 56", stroke: outline, strokeWidth: "3", strokeLinecap: "round" })
    ] })
  };
}
var SOFT = glyphs("currentColor", PAPER, PAPER, "currentColor");
function AppGlyph({ app, className = "size-9" }) {
  return /* @__PURE__ */ jsx(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      viewBox: VIEW,
      "data-app-icon": app,
      className: cn("text-primary", className),
      "aria-hidden": "true",
      focusable: "false",
      children: SOFT[app] ?? /* @__PURE__ */ jsx(Buchstabe, { fill: "currentColor" })
    }
  );
}

// src/i18n/shell-texte.ts
var SHELL_TEXTE = {
  "de": {
    "homeAria": "{brand} {wordmark} \u2013 zur Homepage",
    "menu": "Men\xFC",
    "navMain": "Hauptnavigation",
    "navMobile": "Mobilnavigation",
    "fahrplan": "Fahrplan",
    "preise": "Preise",
    "anmelden": "Anmelden",
    "registrieren": "Registrieren",
    "neuesManuskript": "Neues Manuskript",
    "meinKonto": "Mein Konto",
    "kontodaten": "Kontodaten",
    "shop": "Shop",
    "ausloggen": "Ausloggen",
    "sprache": "Sprache",
    "consentAria": "Einwilligung zur Nutzungsauswertung",
    "consentText": "Ohne Einwilligung messen wir die Nutzung anonym und cookielos. Mit deiner Zustimmung setzen wir Statistik-Cookies und k\xF6nnen die Nutzung personalisieren. Mehr unter {privacy}.",
    "privacy": "Datenschutz",
    "ablehnen": "Ablehnen",
    "akzeptieren": "Akzeptieren",
    "appWechseln": "App wechseln",
    "pdfExtrahieren": "PDF als Text extrahieren",
    "dateiHochladen": "Datei hochladen",
    "close": "Schlie\xDFen",
    "fahrplanTitel": "Fahrplan",
    "fahrplanLeer": "\xD6ffne ein Manuskript, um den Fahrplan zu sehen.",
    "auftragNr": "Auftrag {id}",
    "imOrganizer": "Im Organizer \xF6ffnen",
    "ziel": "Ziel:",
    "naechsterSchritt": "N\xE4chster Schritt:",
    "aktuell": "aktuell",
    "keinAuftrag": "Kein Auftrag ge\xF6ffnet.",
    "braehtLaenger": "Der Fahrplan braucht gerade l\xE4nger.",
    "erneutLaden": "Erneut laden",
    "wirdGeladen": "Fahrplan wird geladen \u2026",
    "nichtLesbar": "Der Fahrplan konnte nicht gelesen werden.",
    "nichtErreichbar": "Der Fahrplan ist gerade nicht erreichbar.",
    "etappe": "Etappe"
  },
  "en": {
    "homeAria": "{brand} {wordmark} \u2013 go to homepage",
    "menu": "Menu",
    "navMain": "Main navigation",
    "navMobile": "Mobile navigation",
    "fahrplan": "Roadmap",
    "preise": "Pricing",
    "anmelden": "Log in",
    "registrieren": "Sign up",
    "neuesManuskript": "New manuscript",
    "meinKonto": "My account",
    "kontodaten": "Account details",
    "shop": "Shop",
    "ausloggen": "Log out",
    "sprache": "Language",
    "consentAria": "Consent to usage analytics",
    "consentText": "Without your consent, we measure usage anonymously and without cookies. With your consent, we set statistics cookies and can personalise usage. More information: {privacy}.",
    "privacy": "Privacy policy",
    "ablehnen": "Decline",
    "akzeptieren": "Accept",
    "appWechseln": "Switch app",
    "pdfExtrahieren": "Extract PDF as text",
    "dateiHochladen": "Upload file",
    "close": "Close",
    "fahrplanTitel": "Roadmap",
    "fahrplanLeer": "Open a manuscript to see the roadmap.",
    "auftragNr": "Order {id}",
    "imOrganizer": "Open in Organizer",
    "ziel": "Goal:",
    "naechsterSchritt": "Next step:",
    "aktuell": "current",
    "keinAuftrag": "No order open.",
    "braehtLaenger": "The roadmap is taking longer than usual.",
    "erneutLaden": "Reload",
    "wirdGeladen": "Loading roadmap \u2026",
    "nichtLesbar": "The roadmap could not be read.",
    "nichtErreichbar": "The roadmap is currently unavailable.",
    "etappe": "Stage"
  },
  "fr": {
    "homeAria": "{brand} {wordmark} \u2013 vers la page d'accueil",
    "menu": "Menu",
    "navMain": "Navigation principale",
    "navMobile": "Navigation mobile",
    "fahrplan": "Feuille de route",
    "preise": "Tarifs",
    "anmelden": "Se connecter",
    "registrieren": "S'inscrire",
    "neuesManuskript": "Nouveau manuscrit",
    "meinKonto": "Mon compte",
    "kontodaten": "Donn\xE9es du compte",
    "shop": "Boutique",
    "ausloggen": "Se d\xE9connecter",
    "sprache": "Langue",
    "consentAria": "Consentement \xE0 l'analyse d'utilisation",
    "consentText": "Sans ton consentement, nous mesurons l'utilisation de mani\xE8re anonyme et sans cookies. Avec ton accord, nous d\xE9posons des cookies statistiques et pouvons personnaliser l'utilisation. Plus d'informations : {privacy}.",
    "privacy": "Politique de confidentialit\xE9",
    "ablehnen": "Refuser",
    "akzeptieren": "Accepter",
    "appWechseln": "Changer d'app",
    "pdfExtrahieren": "Extraire le PDF en texte",
    "dateiHochladen": "T\xE9l\xE9verser un fichier",
    "close": "Fermer",
    "fahrplanTitel": "Feuille de route",
    "fahrplanLeer": "Ouvre un manuscrit pour voir la feuille de route.",
    "auftragNr": "Commande {id}",
    "imOrganizer": "Ouvrir dans l'Organizer",
    "ziel": "Objectif :",
    "naechsterSchritt": "Prochaine \xE9tape :",
    "aktuell": "en cours",
    "keinAuftrag": "Aucune commande ouverte.",
    "braehtLaenger": "La feuille de route met plus de temps que pr\xE9vu.",
    "erneutLaden": "Recharger",
    "wirdGeladen": "Chargement de la feuille de route \u2026",
    "nichtLesbar": "La feuille de route n'a pas pu \xEAtre lue.",
    "nichtErreichbar": "La feuille de route est momentan\xE9ment inaccessible.",
    "etappe": "\xC9tape"
  },
  "es": {
    "homeAria": "{brand} {wordmark} \u2013 a la p\xE1gina de inicio",
    "menu": "Men\xFA",
    "navMain": "Navegaci\xF3n principal",
    "navMobile": "Navegaci\xF3n m\xF3vil",
    "fahrplan": "Hoja de ruta",
    "preise": "Precios",
    "anmelden": "Iniciar sesi\xF3n",
    "registrieren": "Registrarse",
    "neuesManuskript": "Nuevo manuscrito",
    "meinKonto": "Mi cuenta",
    "kontodaten": "Datos de la cuenta",
    "shop": "Tienda",
    "ausloggen": "Cerrar sesi\xF3n",
    "sprache": "Idioma",
    "consentAria": "Consentimiento para el an\xE1lisis de uso",
    "consentText": "Sin tu consentimiento, medimos el uso de forma an\xF3nima y sin cookies. Con tu consentimiento, utilizamos cookies estad\xEDsticas y podemos personalizar el uso. M\xE1s informaci\xF3n: {privacy}.",
    "privacy": "Pol\xEDtica de privacidad",
    "ablehnen": "Rechazar",
    "akzeptieren": "Aceptar",
    "appWechseln": "Cambiar de app",
    "pdfExtrahieren": "Extraer PDF como texto",
    "dateiHochladen": "Subir archivo",
    "close": "Cerrar",
    "fahrplanTitel": "Hoja de ruta",
    "fahrplanLeer": "Abre un manuscrito para ver la hoja de ruta.",
    "auftragNr": "Pedido {id}",
    "imOrganizer": "Abrir en Organizer",
    "ziel": "Objetivo:",
    "naechsterSchritt": "Siguiente paso:",
    "aktuell": "actual",
    "keinAuftrag": "No hay ning\xFAn pedido abierto.",
    "braehtLaenger": "La hoja de ruta est\xE1 tardando m\xE1s de lo habitual.",
    "erneutLaden": "Volver a cargar",
    "wirdGeladen": "Cargando hoja de ruta \u2026",
    "nichtLesbar": "No se pudo leer la hoja de ruta.",
    "nichtErreichbar": "La hoja de ruta no est\xE1 disponible en este momento.",
    "etappe": "Etapa"
  },
  "it": {
    "homeAria": "{brand} {wordmark} \u2013 alla pagina iniziale",
    "menu": "Menu",
    "navMain": "Navigazione principale",
    "navMobile": "Navigazione mobile",
    "fahrplan": "Tabella di marcia",
    "preise": "Prezzi",
    "anmelden": "Accedi",
    "registrieren": "Registrati",
    "neuesManuskript": "Nuovo manoscritto",
    "meinKonto": "Il mio account",
    "kontodaten": "Dati dell'account",
    "shop": "Negozio",
    "ausloggen": "Disconnettiti",
    "sprache": "Lingua",
    "consentAria": "Consenso all'analisi dell'utilizzo",
    "consentText": "Senza il tuo consenso, misuriamo l'utilizzo in modo anonimo e senza cookie. Con il tuo consenso, impostiamo cookie statistici e possiamo personalizzare l'utilizzo. Maggiori informazioni: {privacy}.",
    "privacy": "Informativa sulla privacy",
    "ablehnen": "Rifiuta",
    "akzeptieren": "Accetta",
    "appWechseln": "Cambia app",
    "pdfExtrahieren": "Estrai PDF come testo",
    "dateiHochladen": "Carica file",
    "close": "Chiudi",
    "fahrplanTitel": "Tabella di marcia",
    "fahrplanLeer": "Apri un manoscritto per vedere la tabella di marcia.",
    "auftragNr": "Ordine {id}",
    "imOrganizer": "Apri in Organizer",
    "ziel": "Obiettivo:",
    "naechsterSchritt": "Passo successivo:",
    "aktuell": "attuale",
    "keinAuftrag": "Nessun ordine aperto.",
    "braehtLaenger": "La tabella di marcia sta richiedendo pi\xF9 tempo del previsto.",
    "erneutLaden": "Ricarica",
    "wirdGeladen": "Caricamento tabella di marcia \u2026",
    "nichtLesbar": "Impossibile leggere la tabella di marcia.",
    "nichtErreichbar": "La tabella di marcia non \xE8 al momento disponibile.",
    "etappe": "Tappa"
  },
  "nl": {
    "homeAria": "{brand} {wordmark} \u2013 naar de startpagina",
    "menu": "Menu",
    "navMain": "Hoofdnavigatie",
    "navMobile": "Mobiele navigatie",
    "fahrplan": "Stappenplan",
    "preise": "Prijzen",
    "anmelden": "Inloggen",
    "registrieren": "Registreren",
    "neuesManuskript": "Nieuw manuscript",
    "meinKonto": "Mijn account",
    "kontodaten": "Accountgegevens",
    "shop": "Shop",
    "ausloggen": "Uitloggen",
    "sprache": "Taal",
    "consentAria": "Toestemming voor gebruiksstatistieken",
    "consentText": "Zonder je toestemming meten we het gebruik anoniem en zonder cookies. Met je toestemming plaatsen we statistische cookies en kunnen we het gebruik personaliseren. Meer informatie: {privacy}.",
    "privacy": "Privacybeleid",
    "ablehnen": "Weigeren",
    "akzeptieren": "Accepteren",
    "appWechseln": "App wisselen",
    "pdfExtrahieren": "Pdf als tekst extraheren",
    "dateiHochladen": "Bestand uploaden",
    "close": "Sluiten",
    "fahrplanTitel": "Stappenplan",
    "fahrplanLeer": "Open een manuscript om het stappenplan te zien.",
    "auftragNr": "Opdracht {id}",
    "imOrganizer": "Openen in Organizer",
    "ziel": "Doel:",
    "naechsterSchritt": "Volgende stap:",
    "aktuell": "actueel",
    "keinAuftrag": "Geen opdracht geopend.",
    "braehtLaenger": "Het stappenplan heeft wat meer tijd nodig.",
    "erneutLaden": "Opnieuw laden",
    "wirdGeladen": "Stappenplan wordt geladen \u2026",
    "nichtLesbar": "Het stappenplan kon niet worden gelezen.",
    "nichtErreichbar": "Het stappenplan is momenteel niet bereikbaar.",
    "etappe": "Etappe"
  },
  "pt": {
    "homeAria": "{brand} {wordmark} \u2013 para a p\xE1gina inicial",
    "menu": "Menu",
    "navMain": "Navega\xE7\xE3o principal",
    "navMobile": "Navega\xE7\xE3o m\xF3vel",
    "fahrplan": "Roteiro",
    "preise": "Pre\xE7os",
    "anmelden": "Iniciar sess\xE3o",
    "registrieren": "Registar",
    "neuesManuskript": "Novo manuscrito",
    "meinKonto": "A minha conta",
    "kontodaten": "Dados da conta",
    "shop": "Loja",
    "ausloggen": "Terminar sess\xE3o",
    "sprache": "Idioma",
    "consentAria": "Consentimento para an\xE1lise de utiliza\xE7\xE3o",
    "consentText": "Sem o teu consentimento, medimos a utiliza\xE7\xE3o de forma an\xF3nima e sem cookies. Com o teu consentimento, utilizamos cookies estat\xEDsticos e podemos personalizar a utiliza\xE7\xE3o. Mais informa\xE7\xF5es: {privacy}.",
    "privacy": "Pol\xEDtica de privacidade",
    "ablehnen": "Recusar",
    "akzeptieren": "Aceitar",
    "appWechseln": "Mudar de app",
    "pdfExtrahieren": "Extrair PDF como texto",
    "dateiHochladen": "Carregar ficheiro",
    "close": "Fechar",
    "fahrplanTitel": "Roteiro",
    "fahrplanLeer": "Abre um manuscrito para veres o roteiro.",
    "auftragNr": "Pedido {id}",
    "imOrganizer": "Abrir no Organizer",
    "ziel": "Objetivo:",
    "naechsterSchritt": "Passo seguinte:",
    "aktuell": "atual",
    "keinAuftrag": "Nenhum pedido aberto.",
    "braehtLaenger": "O roteiro est\xE1 a demorar mais do que o habitual.",
    "erneutLaden": "Recarregar",
    "wirdGeladen": "A carregar o roteiro \u2026",
    "nichtLesbar": "N\xE3o foi poss\xEDvel ler o roteiro.",
    "nichtErreichbar": "O roteiro est\xE1 atualmente indispon\xEDvel.",
    "etappe": "Etapa"
  }
};
function shellTexte(sprache = "de") {
  return { ...SHELL_TEXTE[sprache], tarifZeichen: TEXT[sprache].tarifZeichen };
}

// src/hauptmenue/urls.ts
function homepageMitSprache(href, lang) {
  if (!href) return href;
  try {
    const dest = new URL(href);
    if (dest.protocol !== "https:" || dest.username || dest.password) return href;
    dest.searchParams.set("sgo_lang", lang && /^[a-z]{2}$/i.test(lang) ? lang.toLowerCase() : uiSprache());
    return dest.href;
  } catch {
    return href;
  }
}
function homepageUrl(cfg = {}, lang) {
  if (cfg.homepage) return homepageMitSprache(cfg.homepage, lang);
  return homepageMitSprache(getResolvedShellConfig()?.urls.homepage ?? "", lang);
}
function homepageTabName() {
  return getResolvedShellConfig()?.urls.homepageTab ?? "shell-homepage";
}
function openHomepage(href) {
  if (typeof window === "undefined") return null;
  const tab = window.open("", homepageTabName());
  if (!tab) return null;
  try {
    if (!tab.location.href || tab.location.href === "about:blank") tab.location.href = homepageMitSprache(href);
  } catch {
  }
  tab.focus();
  return tab;
}
function appDeepLink(app, ctx = {}, cfg = {}) {
  const entry = typeof app === "string" ? findApp(app, cfg.apps) : app;
  if (!entry) return "";
  if (entry.deepLink) return entry.deepLink(ctx);
  const href = entry.href ?? "";
  if (!href) return "";
  const id = (ctx.auftrag ?? "").trim();
  if (href.includes("{id}")) {
    return href.replaceAll("{id}", id ? encodeURIComponent(id) : "");
  }
  return href;
}
function fahrplanZielHref(link, ctx = {}, cfg = {}) {
  const appId = link?.app?.trim();
  if (appId) {
    const fromCatalog = appDeepLink(appId, ctx, cfg);
    if (fromCatalog) return fromCatalog;
  }
  return link?.href?.trim() ?? "";
}
function organizerUploadUrl(returnHref, cfg = {}) {
  const configured = cfg.uploadHref ?? getResolvedShellConfig()?.urls.uploadHref;
  if (configured) {
    try {
      const url = new URL(configured, typeof window !== "undefined" ? window.location.origin : "https://example.invalid");
      url.searchParams.set("upload", "1");
      if (returnHref) url.searchParams.set("rueckkehr", returnHref);
      return url.toString();
    } catch {
      return configured;
    }
  }
  const organizer = findApp("organizer", cfg.apps);
  const base = (cfg.organizerHref ?? organizer?.href ?? "").replace(/\/$/, "");
  if (!base) return returnHref;
  try {
    const url = new URL(`${base}/intern`);
    url.searchParams.set("upload", "1");
    if (returnHref) url.searchParams.set("rueckkehr", returnHref);
    return url.toString();
  } catch {
    return base;
  }
}
var navCls = "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md text-sm font-semibold text-ink-foreground outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40 data-[state=open]:text-primary";
function AppWechseln({
  aktuelleApp,
  kontext,
  urls,
  link: HostLink,
  className = navCls,
  apps,
  sprache = "de"
}) {
  const sections = menueAppGruppen(aktuelleApp, apps ?? urls.apps, sprache);
  const caseId = kontext.auftrag?.trim() || "";
  const itemCls2 = "flex min-h-11 items-start gap-2.5 rounded-md px-2 py-2 hover:bg-muted focus-visible:bg-muted focus-visible:outline-none";
  return /* @__PURE__ */ jsxs(DropdownMenu, { children: [
    /* @__PURE__ */ jsxs(DropdownMenuTrigger, { className, "data-app-wechseln": "", "data-nav-key": "apps", children: [
      shellTexte(sprache).appWechseln,
      /* @__PURE__ */ jsx(ChevronDown, { className: "size-4 opacity-80", "aria-hidden": "true" })
    ] }),
    /* @__PURE__ */ jsx(
      DropdownMenuContent,
      {
        align: "start",
        className: "max-h-[min(85vh,40rem)] w-[min(22rem,calc(100vw-1.5rem))] overflow-y-auto overflow-x-hidden rounded-lg border border-ink-border bg-card p-2 text-ink shadow-lg sm:max-h-none sm:w-[min(40rem,calc(100vw-2rem))] sm:overflow-visible",
        children: /* @__PURE__ */ jsx("ul", { className: "grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3", children: sections.map((section, index) => /* @__PURE__ */ jsx(
          AppGruppe,
          {
            section,
            first: index === 0,
            kontext,
            urls,
            HostLink,
            caseId,
            itemCls: itemCls2,
            apps
          },
          section.group?.id ?? "weitere"
        )) })
      }
    )
  ] });
}
function AppGruppe({
  section,
  first,
  kontext,
  urls,
  HostLink,
  caseId,
  itemCls: itemCls2,
  apps
}) {
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    section.group ? /* @__PURE__ */ jsx("li", { className: "col-span-full", "data-app-group": section.group.id, children: /* @__PURE__ */ jsx("p", { className: cn("border-b border-border px-1 pb-1 text-xs font-semibold text-muted-foreground", first ? "mt-0" : "mt-2"), children: section.group.label }) }) : null,
    section.apps.map((app) => {
      const href = appDeepLink(app, kontext, { ...urls, apps: apps ?? urls.apps });
      const body = /* @__PURE__ */ jsxs(Fragment, { children: [
        typeof app.icon !== "string" && app.icon ? app.icon : /* @__PURE__ */ jsx(AppGlyph, { app: typeof app.icon === "string" ? app.icon : app.id, className: "mt-0.5 size-9 shrink-0" }),
        /* @__PURE__ */ jsxs("span", { className: "min-w-0", children: [
          /* @__PURE__ */ jsx("span", { className: "block truncate text-sm font-semibold", children: app.label }),
          app.claim ? /* @__PURE__ */ jsx("span", { className: "block text-xs font-normal leading-snug text-muted-foreground", children: app.claim }) : null
        ] })
      ] });
      return /* @__PURE__ */ jsx("li", { "data-app-id": app.id, children: HostLink ? /* @__PURE__ */ jsx(HostLink, { href, app: app.id, ...caseId ? { caseId } : {}, className: itemCls2, children: body }) : /* @__PURE__ */ jsx("a", { href, className: itemCls2, children: body }) }, app.id);
    })
  ] });
}
var SUPPORT_LOADER_FILE = "shell-support.js";
var SUPPORT_LOADER_VERSION = "20261225-auth2";
var SUPPORT_LOADER_ATTR = "data-shell-support-loader";
function supportLoaderUrl(doc) {
  const links = Array.from(doc.querySelectorAll('link[rel~="stylesheet"][href]'));
  for (const link of links) {
    let url;
    try {
      url = new URL(link.href, doc.baseURI);
    } catch {
      continue;
    }
    if (!/\/theme\/v1\/[^/]+$/.test(url.pathname)) continue;
    const loader = new URL(SUPPORT_LOADER_FILE, url);
    loader.searchParams.set("v", SUPPORT_LOADER_VERSION);
    return loader.href;
  }
  return null;
}
function useSupportLoader() {
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (document.querySelector(`script[${SUPPORT_LOADER_ATTR}]`)) return;
    const src = supportLoaderUrl(document);
    if (!src) return;
    const script = document.createElement("script");
    script.src = src;
    script.defer = true;
    script.setAttribute(SUPPORT_LOADER_ATTR, "");
    document.head.appendChild(script);
  }, []);
}
function SupportSlot({ platz }) {
  return /* @__PURE__ */ jsx("span", { className: "sh-support-slot", "data-shell-support-slot": platz, "data-sh-support": "" });
}
var buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium cursor-pointer transition-transform duration-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg:not([data-app-icon])]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow hover:scale-[1.03]",
        destructive: "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline: "border border-input bg-background shadow-sm hover:border-primary/60",
        secondary: "bg-secondary text-secondary-foreground shadow-sm",
        ghost: "hover:bg-secondary",
        link: "text-primary underline-offset-4 hover:underline"
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);
var Button = React.forwardRef(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return /* @__PURE__ */ jsx(Comp, { className: cn(buttonVariants({ variant, size, className })), ref, ...props });
  }
);
Button.displayName = "Button";
var Sheet = SheetPrimitive.Root;
var SheetTrigger = SheetPrimitive.Trigger;
var SheetPortal = SheetPrimitive.Portal;
var SheetOverlay = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SheetPrimitive.Overlay,
  {
    className: cn(
      "fixed inset-0 z-50 bg-black/80  data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    ),
    ...props,
    ref
  }
));
SheetOverlay.displayName = SheetPrimitive.Overlay.displayName;
var sheetVariants = cva(
  "fixed z-50 gap-4 bg-background p-6 shadow-lg transition ease-in-out data-[state=closed]:duration-300 data-[state=open]:duration-500 data-[state=open]:animate-in data-[state=closed]:animate-out",
  {
    variants: {
      side: {
        top: "inset-x-0 top-0 border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top",
        bottom: "inset-x-0 bottom-0 border-t data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
        left: "inset-y-0 left-0 h-full w-3/4 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:max-w-sm",
        right: "inset-y-0 right-0 h-full w-3/4 border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-sm"
      }
    },
    defaultVariants: {
      side: "right"
    }
  }
);
var SheetContent = React.forwardRef(({ side = "right", className, children, closeLabel, ...props }, ref) => {
  const shellLang = useOptionalShell()?.sprache ?? "de";
  return /* @__PURE__ */ jsxs(SheetPortal, { children: [
    /* @__PURE__ */ jsx(SheetOverlay, {}),
    /* @__PURE__ */ jsxs(SheetPrimitive.Content, { ref, className: cn(sheetVariants({ side }), className), ...props, children: [
      /* @__PURE__ */ jsxs(SheetPrimitive.Close, { className: "absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background cursor-pointer transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-secondary", children: [
        /* @__PURE__ */ jsx(X, { className: "h-4 w-4" }),
        /* @__PURE__ */ jsx("span", { className: "sr-only", children: closeLabel ?? shellTexte(shellLang).close })
      ] }),
      children
    ] })
  ] });
});
SheetContent.displayName = SheetPrimitive.Content.displayName;
var SheetHeader = ({ className, ...props }) => /* @__PURE__ */ jsx("div", { className: cn("flex flex-col space-y-2 text-center sm:text-left", className), ...props });
SheetHeader.displayName = "SheetHeader";
var SheetTitle = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SheetPrimitive.Title,
  {
    ref,
    className: cn("text-lg font-semibold text-foreground", className),
    ...props
  }
));
SheetTitle.displayName = SheetPrimitive.Title.displayName;
var SheetDescription = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SheetPrimitive.Description,
  {
    ref,
    className: cn("text-sm text-muted-foreground", className),
    ...props
  }
));
SheetDescription.displayName = SheetPrimitive.Description.displayName;
function kaufNavClick(event, href, open) {
  if (!open) return;
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  open(href);
}
function TarifTank({
  tarif,
  konto,
  kontoHref = "#",
  shopHref,
  status = "loading",
  sprache = "de",
  onKaufHref
}) {
  const view = kontoTankView({ ...konto, tarif: konto?.tarif ?? tarif }, status, sprache);
  const kaufHref = shopHref || kontoHref;
  return /* @__PURE__ */ jsx("div", { "data-testid": "tarif-tank", className: "border-b border-border px-3 py-2.5", children: /* @__PURE__ */ jsxs("div", { className: "flex min-w-0 flex-col gap-1.5", children: [
    /* @__PURE__ */ jsxs(
      "a",
      {
        href: kontoHref,
        "data-kauf-tab": "tarif",
        onClick: (event) => kaufNavClick(event, kontoHref, onKaufHref),
        title: view.unavailable ? void 0 : view.tooltip,
        "data-docuflat": konto?.hatDocuflat ? "true" : void 0,
        className: "flex min-w-0 flex-col gap-1.5 rounded-sm text-xs outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40",
        children: [
          /* @__PURE__ */ jsxs("span", { className: "flex min-w-0 items-baseline gap-1.5", children: [
            /* @__PURE__ */ jsx("span", { className: "truncate whitespace-nowrap font-semibold text-foreground", children: view.title }),
            view.extra ? /* @__PURE__ */ jsx("span", { className: "shrink-0 font-normal text-muted-foreground", children: view.extra }) : null
          ] }),
          view.subtitle ? /* @__PURE__ */ jsx("span", { className: "truncate text-muted-foreground", children: view.subtitle }) : null,
          view.barHidden ? null : /* @__PURE__ */ jsx(
            "span",
            {
              role: "img",
              "aria-label": view.barLabel,
              "data-empty": view.barPercent === null ? "true" : void 0,
              className: "relative h-1.5 w-full overflow-hidden rounded-full bg-muted",
              children: view.barPercent !== null ? /* @__PURE__ */ jsx("span", { className: "absolute inset-y-0 left-0 rounded-full bg-primary", style: { width: `${view.barPercent}%` } }) : null
            }
          ),
          view.stand ? /* @__PURE__ */ jsx("span", { "data-konto-stand": "", className: "text-xs font-normal text-muted-foreground", children: view.stand }) : null
        ]
      }
    ),
    view.showKauf ? /* @__PURE__ */ jsx(
      "a",
      {
        href: kaufHref,
        "data-kauf-tab": "shop",
        "data-testid": "konto-tank-kaufen",
        onClick: (event) => kaufNavClick(event, kaufHref, onKaufHref),
        className: "rounded-sm text-xs font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary/40",
        children: kontoKaufLabel(sprache)
      }
    ) : null
  ] }) });
}
var itemCls = "cursor-pointer rounded-sm px-3 py-2 text-sm font-semibold focus:bg-muted";
function SprachUmschalter({ sprache = "de", onWahl }) {
  const shell = useOptionalShell();
  const texte = shellTexte(sprache);
  const waehle = (lang) => {
    if (onWahl) {
      onWahl(lang);
      return;
    }
    const cfg = shell?.config;
    void waehleSprache(lang, {
      storageKey: cfg?.storageKeys.lang,
      speichern: cfg && shell?.auth === "user" ? (locale) => cfg.api(cfg.endpoints.uiLocale, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locale }) }) : void 0
    });
  };
  return /* @__PURE__ */ jsxs("div", { role: "group", "aria-label": texte.sprache, "data-testid": "sprach-umschalter", className: "flex flex-wrap items-center gap-1 border-t border-border px-3 py-2", children: [
    /* @__PURE__ */ jsx("span", { className: "mr-1 text-xs text-muted-foreground", children: texte.sprache }),
    SPRACH_OPTIONEN.map((lang) => /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        "data-sprache": lang,
        "aria-pressed": lang === sprache,
        onClick: (e) => {
          e.preventDefault();
          e.stopPropagation();
          waehle(lang);
        },
        className: "rounded-sm px-2 py-1 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary/40 " + (lang === sprache ? "bg-primary text-primary-foreground" : "text-foreground hover:text-primary"),
        children: lang.toUpperCase()
      },
      lang
    ))
  ] });
}
function KontoDropdown({
  kontoHref,
  shopHref,
  tarif,
  konto,
  status,
  sprache,
  sprachwahl = true,
  onLogout,
  onKaufHref
}) {
  const texte = shellTexte(sprache);
  const kaufHref = shopHref || kontoHref;
  const view = kontoTankView({ ...konto, tarif: konto?.tarif ?? tarif }, status, sprache ?? "de");
  return /* @__PURE__ */ jsxs(DropdownMenu, { children: [
    /* @__PURE__ */ jsxs(DropdownMenuTrigger, { "data-nav-key": "konto", className: "inline-flex shrink-0 items-center gap-1 rounded-md text-sm font-semibold text-ink-foreground/90 outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40 data-[state=open]:text-primary", children: [
      texte.meinKonto,
      /* @__PURE__ */ jsx(ChevronDown, { className: "size-4 opacity-80", "aria-hidden": "true" })
    ] }),
    /* @__PURE__ */ jsxs(DropdownMenuContent, { align: "end", className: "min-w-56 rounded-md border border-ink-border bg-card p-1 text-ink shadow-lg", children: [
      /* @__PURE__ */ jsx(TarifTank, { tarif, konto, kontoHref, shopHref, status, sprache, onKaufHref }),
      view.showKauf ? /* @__PURE__ */ jsx(DropdownMenuItem, { asChild: true, className: itemCls, children: /* @__PURE__ */ jsx("a", { href: kaufHref, "data-kauf-tab": "shop", onClick: (event) => kaufNavClick(event, kaufHref, onKaufHref), children: kontoKaufLabel(sprache ?? "de") }) }) : null,
      /* @__PURE__ */ jsx(DropdownMenuItem, { asChild: true, className: itemCls, children: /* @__PURE__ */ jsx("a", { href: kontoHref, "data-kauf-tab": "tarif", onClick: (event) => kaufNavClick(event, kontoHref, onKaufHref), children: texte.tarifZeichen }) }),
      /* @__PURE__ */ jsx(DropdownMenuItem, { asChild: true, className: itemCls, children: /* @__PURE__ */ jsx("a", { href: kontoHref, children: texte.kontodaten }) }),
      /* @__PURE__ */ jsx(DropdownMenuItem, { asChild: true, className: itemCls, children: /* @__PURE__ */ jsx("a", { href: shopHref, "data-kauf-tab": "shop", onClick: (event) => kaufNavClick(event, shopHref, onKaufHref), children: texte.shop }) }),
      sprachwahl ? /* @__PURE__ */ jsx(SprachUmschalter, { sprache }) : null,
      /* @__PURE__ */ jsx(
        DropdownMenuItem,
        {
          className: itemCls,
          onSelect: (e) => {
            e.preventDefault();
            onLogout();
          },
          children: texte.ausloggen
        }
      )
    ] })
  ] });
}
var navCls2 = "shrink-0 whitespace-nowrap text-sm font-semibold text-ink-foreground transition-colors duration-200 hover:text-primary";
function Hauptmenue(props = {}) {
  const shell = useOptionalShell();
  const cfg = shell?.config;
  const aktuelleApp = props.aktuelleApp ?? cfg?.aktuelleApp ?? "";
  const auth = props.auth ?? shell?.auth ?? "guest";
  const kontext = props.kontext ?? {};
  const urls = props.urls ?? {};
  const wordmark = props.wordmark ?? cfg?.brand.wordmark ?? "";
  const brandName = props.brandName ?? cfg?.brand.name ?? wordmark;
  const logo = props.logo ?? cfg?.brand.logo;
  const logoSrc = props.logoSrc ?? (typeof logo === "string" ? logo : void 0);
  const hostLink = props.link ?? cfg?.link;
  const Link = hostLink ?? (({ app: _app, caseId: _caseId, ...linkProps }) => /* @__PURE__ */ jsx("a", { ...linkProps }));
  const onFahrplan = props.onFahrplan ?? cfg?.onFahrplan ?? (() => {
  });
  const fahrplanVerfuegbar = props.fahrplanVerfuegbar ?? cfg?.fahrplanVerfuegbar;
  const fahrplanSichtbar = istFahrplanVerfuegbar(kontext, fahrplanVerfuegbar);
  const appWechselnVerfuegbar = props.appWechselnVerfuegbar ?? cfg?.appWechselnVerfuegbar;
  const appWechselnSichtbar = istAppWechselnVerfuegbar(aktuelleApp, kontext, appWechselnVerfuegbar);
  const kontoHref = props.kontoHref ?? cfg?.urls.kontoHref ?? "#";
  const shopHref = props.shopHref ?? cfg?.urls.shopHref ?? "#";
  const loginHref = props.loginHref ?? cfg?.urls.loginHref ?? "#";
  const preiseHref = props.preiseHref ?? cfg?.urls.preiseHref ?? "#";
  const tarif = props.tarif !== void 0 ? props.tarif : shell?.tarif ?? null;
  const konto = props.konto ?? shell?.konto;
  const tankStatus = props.tankStatus ?? shell?.tankStatus ?? "loading";
  const sprache = props.sprache ?? shell?.sprache;
  const texte = shellTexte(sprache);
  const onLogout = props.onLogout ?? cfg?.onLogout ?? (() => {
  });
  const onKaufHref = props.onKaufHref ?? cfg?.onKaufHref;
  const includeBrand = props.includeBrand ?? true;
  const apps = props.apps ?? cfg?.apps;
  const neuesManuskript = props.neuesManuskript ?? { mode: "organizer", returnHref: "" };
  useSupportLoader();
  const spracheHome = typeof sprache === "string" ? sprache : void 0;
  const home = homepageUrl({ ...urls, homepage: urls.homepage ?? cfg?.urls.homepage }, spracheHome);
  const frischHome = (el) => {
    const aktuell = homepageUrl({ ...urls, homepage: urls.homepage ?? cfg?.urls.homepage }, spracheHome);
    if (aktuell && el.getAttribute("href") !== aktuell) el.setAttribute("href", aktuell);
  };
  const organizerHref = appDeepLink("organizer", kontext, { ...urls, apps });
  return /* @__PURE__ */ jsxs("div", { className: cn("sh-header", props.className), "data-shell-header": "", children: [
    includeBrand ? /* @__PURE__ */ jsxs(
      "a",
      {
        href: home,
        className: "sh-brand",
        onMouseDown: (e) => frischHome(e.currentTarget),
        onFocus: (e) => frischHome(e.currentTarget),
        onContextMenu: (e) => frischHome(e.currentTarget),
        "aria-label": texte.homeAria.replace("{brand}", brandName).replace("{wordmark}", wordmark).trim(),
        onClick: (e) => {
          if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
          if (openHomepage(home)) e.preventDefault();
        },
        children: [
          typeof logo !== "string" && logo ? logo : logoSrc ? /* @__PURE__ */ jsx("img", { src: logoSrc, alt: brandName, className: "h-6 w-auto lg:h-7" }) : /* @__PURE__ */ jsx("span", { className: "font-display text-sm font-semibold", children: brandName }),
          wordmark ? /* @__PURE__ */ jsx("span", { className: "border-l border-ink-border pl-3 font-display text-sm text-ink-muted", children: wordmark }) : null
        ]
      }
    ) : null,
    /* @__PURE__ */ jsx("nav", { "aria-label": texte.navMain, "data-nav-desktop": "", className: "sh-nav-desktop", children: /* @__PURE__ */ jsxs("div", { "data-sh-own": "", style: { display: "contents" }, children: [
      /* @__PURE__ */ jsx(
        NavEintraege,
        {
          aktuelleApp,
          auth,
          kontext,
          urls: { ...urls, apps },
          Link,
          hostLink,
          neuesManuskript,
          onFahrplan,
          fahrplanSichtbar,
          appWechselnSichtbar,
          organizerHref,
          kontoHref,
          shopHref,
          loginHref,
          preiseHref,
          tarif,
          konto,
          tankStatus,
          sprache,
          sprachwahl: props.sprachwahl,
          onLogout,
          onKaufHref,
          apps
        }
      ),
      /* @__PURE__ */ jsx(SupportSlot, { platz: "desktop" })
    ] }) }),
    /* @__PURE__ */ jsx(SupportSlot, { platz: "mobile" }),
    /* @__PURE__ */ jsxs(Sheet, { children: [
      /* @__PURE__ */ jsx(SheetTrigger, { className: "sh-nav-toggle", "aria-label": texte.menu, "data-nav-toggle": "", children: /* @__PURE__ */ jsx(Menu, { className: "size-5", "aria-hidden": "true" }) }),
      /* @__PURE__ */ jsx(SheetContent, { side: "right", closeLabel: texte.close, className: "sh-nav-sheet flex flex-col gap-4 overflow-y-auto", "data-nav-sheet": "", children: /* @__PURE__ */ jsx("nav", { "aria-label": texte.navMobile, className: "flex flex-col items-stretch gap-3 pt-8", children: /* @__PURE__ */ jsx(
        NavEintraege,
        {
          aktuelleApp,
          auth,
          kontext,
          urls: { ...urls, apps },
          Link,
          hostLink,
          neuesManuskript,
          onFahrplan,
          fahrplanSichtbar,
          appWechselnSichtbar,
          organizerHref,
          kontoHref,
          shopHref,
          loginHref,
          preiseHref,
          tarif,
          konto,
          tankStatus,
          sprache,
          sprachwahl: props.sprachwahl,
          onLogout,
          onKaufHref,
          apps
        }
      ) }) })
    ] })
  ] });
}
function NavEintraege({
  aktuelleApp,
  auth,
  kontext,
  urls,
  Link,
  hostLink,
  neuesManuskript,
  onFahrplan,
  fahrplanSichtbar,
  appWechselnSichtbar,
  organizerHref,
  kontoHref,
  shopHref,
  loginHref,
  preiseHref,
  tarif,
  konto,
  tankStatus,
  sprache,
  sprachwahl = true,
  onLogout,
  onKaufHref,
  apps
}) {
  if (auth === "loading") {
    return /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: "h-9 w-40 animate-pulse rounded-md bg-ink-foreground/10" });
  }
  const texte = shellTexte(sprache);
  return navOrder(auth === "user").map((key) => {
    switch (key) {
      case "organizer":
        return aktuelleApp === "organizer" ? null : /* @__PURE__ */ jsx(Link, { href: organizerHref, app: "organizer", className: navCls2, "data-nav-key": "organizer", children: "Organizer" }, key);
      case "neu":
        return /* @__PURE__ */ jsx(NeuesManuskriptKnopf, { neu: neuesManuskript, urls, sprache, className: navCls2 }, key);
      case "apps":
        if (!appWechselnSichtbar) return null;
        return /* @__PURE__ */ jsx(
          AppWechseln,
          {
            aktuelleApp,
            kontext,
            urls,
            link: hostLink,
            apps,
            sprache
          },
          key
        );
      case "fahrplan":
        if (!fahrplanSichtbar) return null;
        return /* @__PURE__ */ jsx("button", { type: "button", className: navCls2, "data-nav-key": "fahrplan", title: texte.fahrplan, onClick: () => onFahrplan(), children: texte.fahrplan }, key);
      case "konto":
        return /* @__PURE__ */ jsx(
          KontoDropdown,
          {
            kontoHref,
            shopHref,
            tarif,
            konto,
            status: tankStatus,
            sprache,
            sprachwahl,
            onLogout,
            onKaufHref
          },
          key
        );
      case "preise":
        return /* @__PURE__ */ jsx("a", { href: preiseHref, className: navCls2, "data-nav-key": "preise", "data-kauf-tab": "shop", onClick: (event) => kaufNavClick(event, preiseHref, onKaufHref), children: texte.preise }, key);
      case "anmelden":
        return /* @__PURE__ */ jsx("a", { href: loginHref, className: navCls2, "data-nav-key": "anmelden", children: texte.anmelden }, key);
      case "registrieren":
        return /* @__PURE__ */ jsx(Button, { asChild: true, className: "shrink-0 rounded-full px-5 py-2.5", children: /* @__PURE__ */ jsx("a", { href: loginHref, "data-nav-key": "registrieren", children: texte.registrieren }) }, key);
    }
  });
}
function NeuesManuskriptKnopf({
  neu,
  urls,
  className,
  sprache
}) {
  const texte = shellTexte(sprache);
  const pdf = neu.onPdfUpload ? /* @__PURE__ */ jsx(
    DropdownMenuItem,
    {
      className: "cursor-pointer",
      onSelect: () => neu.onPdfUpload?.(),
      "data-neues-manuskript": "pdf",
      children: texte.pdfExtrahieren
    }
  ) : null;
  if (neu.mode === "upload") {
    if (!pdf) {
      return /* @__PURE__ */ jsx("button", { type: "button", className, onClick: neu.onClick, "data-neues-manuskript": "upload", "data-nav-key": "neu", children: texte.neuesManuskript });
    }
    return /* @__PURE__ */ jsxs(DropdownMenu, { children: [
      /* @__PURE__ */ jsx(DropdownMenuTrigger, { asChild: true, children: /* @__PURE__ */ jsx("button", { type: "button", className, "data-neues-manuskript": "upload", "data-nav-key": "neu", children: texte.neuesManuskript }) }),
      /* @__PURE__ */ jsxs(DropdownMenuContent, { align: "end", children: [
        /* @__PURE__ */ jsx(DropdownMenuItem, { className: "cursor-pointer", onSelect: () => neu.onClick(), "data-neues-manuskript": "upload-file", children: texte.dateiHochladen }),
        pdf
      ] })
    ] });
  }
  const href = organizerUploadUrl(neu.returnHref ?? "", urls);
  if (!pdf) {
    return /* @__PURE__ */ jsx("a", { href, className, "data-neues-manuskript": "organizer", "data-nav-key": "neu", children: texte.neuesManuskript });
  }
  return /* @__PURE__ */ jsxs(DropdownMenu, { children: [
    /* @__PURE__ */ jsx(DropdownMenuTrigger, { asChild: true, children: /* @__PURE__ */ jsx("button", { type: "button", className, "data-neues-manuskript": "organizer", "data-nav-key": "neu", children: texte.neuesManuskript }) }),
    /* @__PURE__ */ jsxs(DropdownMenuContent, { align: "end", children: [
      /* @__PURE__ */ jsx(DropdownMenuItem, { asChild: true, children: /* @__PURE__ */ jsx("a", { href, "data-neues-manuskript": "organizer-file", children: texte.dateiHochladen }) }),
      pdf
    ] })
  ] });
}

// src/fahrplan/api.ts
function fahrplanPfad(orderId) {
  return `/faelle/${encodeURIComponent(orderId)}/prozess`;
}

// src/fahrplan/texte.ts
var FAHRPLAN_SCHRITT_TEXTE = {
  befunde: { de: "Befunde verbessern", en: "Fix findings", fr: "Am\xE9liorer les observations", es: "Corregir hallazgos", it: "Migliorare i riscontri", nl: "Bevindingen verbeteren", pt: "Melhorar as observa\xE7\xF5es" },
  stil_lektorat: { de: "Stil-Lektorat", en: "Style editing", fr: "R\xE9vision de style", es: "Correcci\xF3n de estilo", it: "Editing stilistico", nl: "Stijlredactie", pt: "Revis\xE3o de estilo" },
  stilverbesserung: { de: "Punktuelle Stilverbesserung", en: "Targeted style improvement", fr: "Am\xE9lioration ponctuelle du style", es: "Mejora puntual del estilo", it: "Miglioramento mirato dello stile", nl: "Gerichte stijlverbetering", pt: "Melhoria pontual do estilo" },
  korrektorat: { de: "Finales Korrektorat", en: "Final proofreading", fr: "Correction finale", es: "Correcci\xF3n final", it: "Correzione finale", nl: "Eindcorrectie", pt: "Corre\xE7\xE3o final" },
  ziel_waehlen: { de: "Verlag oder Selbstverlag", en: "Publisher or self-publishing", fr: "Maison d\u2019\xE9dition ou auto\xE9dition", es: "Editorial o autoedici\xF3n", it: "Casa editrice o autopubblicazione", nl: "Uitgeverij of selfpublishing", pt: "Editora ou autopublica\xE7\xE3o" },
  verlagsexpose: { de: "Verlagsexpos\xE9", en: "Synopsis for publishers", fr: "Synopsis pour les maisons d\u2019\xE9dition", es: "Sinopsis para editoriales", it: "Sinossi per le case editrici", nl: "Synopsis voor uitgeverijen", pt: "Sinopse para editoras" },
  leseprobe_export: { de: "Leseprobe exportieren", en: "Export sample chapter", fr: "Exporter un extrait", es: "Exportar fragmento de muestra", it: "Esportare un estratto", nl: "Leesfragment exporteren", pt: "Exportar excerto" },
  verlage_anschreiben: { de: "Agenturen und Verlage anschreiben", en: "Contact agencies and publishers", fr: "Contacter agences et maisons d\u2019\xE9dition", es: "Contactar con agencias y editoriales", it: "Contattare agenzie e case editrici", nl: "Contact opnemen met agentschappen en uitgeverijen", pt: "Contactar ag\xEAncias e editoras" },
  mockup3d: { de: "3D-Mockup (kostenlos)", en: "3D mockup (free)", fr: "Mockup 3D (gratuit)", es: "Mockup 3D (gratuito)", it: "Mockup 3D (gratuito)", nl: "3D-mockup (kosteloos)", pt: "Mockup 3D (gratuito)" },
  einreichen_print: { de: "Zur Print-Ver\xF6ffentlichung einreichen", en: "Submit for print publication", fr: "Soumettre pour la publication imprim\xE9e", es: "Enviar para publicaci\xF3n impresa", it: "Inviare per la pubblicazione cartacea", nl: "Indienen voor printpublicatie", pt: "Submeter para publica\xE7\xE3o impressa" },
  einreichen_hoerbuch: { de: "H\xF6rbuch einreichen", en: "Submit audiobook", fr: "Soumettre le livre audio", es: "Enviar audiolibro", it: "Inviare audiolibro", nl: "Audioboek indienen", pt: "Submeter audiolivro" }
};
var FAHRPLAN_ETAPPE_TEXTE = {
  text_ueberarbeiten: { de: "Text \xFCberarbeiten", en: "Revise text", fr: "Remanier le texte", es: "Revisar texto", it: "Rivedere il testo", nl: "Tekst herzien", pt: "Rever texto" },
  ziel_waehlen: { de: "Ziel w\xE4hlen", en: "Select goal", fr: "Choisir un objectif", es: "Elegir objetivo", it: "Scegliere un obiettivo", nl: "Doel kiezen", pt: "Escolher objetivo" },
  anderes: { de: "Buchdaten & Buchsatz", en: "Book details & typesetting", fr: "Donn\xE9es du livre et mise en pages", es: "Datos del libro y maquetaci\xF3n", it: "Dati del libro e impaginazione", nl: "Boekgegevens & opmaak", pt: "Dados do livro e pagina\xE7\xE3o" }
};
var FAHRPLAN_ZIEL_TEXTE = {
  verlag: { de: "Verlag", en: "Publisher", fr: "Maison d\u2019\xE9dition", es: "Editorial", it: "Casa editrice", nl: "Uitgeverij", pt: "Editora" },
  selbstverlag: { de: "Selbstverlag", en: "Self-publishing", fr: "Auto\xE9dition", es: "Autoedici\xF3n", it: "Autopubblicazione", nl: "Selfpublishing", pt: "Autopublica\xE7\xE3o" },
  anderes: { de: "Anderes Ziel", en: "Other goal", fr: "Autre objectif", es: "Otro objetivo", it: "Altro obiettivo", nl: "Ander doel", pt: "Outro objetivo" }
};
var STATISCHE_HINWEISE = {
  "Umschlag mit R\xFCcken passend zum Buchsatz gestalten.": {
    de: "Umschlag mit R\xFCcken passend zum Buchsatz gestalten.",
    en: "Design the cover with spine to match the typesetting.",
    fr: "Con\xE7ois la couverture avec le dos, assortie \xE0 ta mise en pages.",
    es: "Dise\xF1a la cubierta con lomo a juego con la maquetaci\xF3n.",
    it: "Progetta la copertina con dorso adatta all\u2019impaginazione.",
    nl: "Ontwerp het omslag met rug passend bij de opmaak.",
    pt: "Desenha a capa com lombada a condizer com a pagina\xE7\xE3o."
  },
  "Kostenlos: Aus dem Umschlag entsteht ein 3D-Buchbild in vier Perspektiven.": {
    de: "Kostenlos: Aus dem Umschlag entsteht ein 3D-Buchbild in vier Perspektiven.",
    en: "Free: your cover becomes a 3D image of the book from four perspectives.",
    fr: "Gratuit : ta couverture devient une image 3D du livre sous quatre angles.",
    es: "Gratuito: tu cubierta se convierte en una imagen 3D del libro desde cuatro perspectivas.",
    it: "Gratuito: la tua copertina diventa un\u2019immagine 3D del libro da quattro prospettive.",
    nl: "Kosteloos: je omslag wordt een 3D-boekafbeelding vanuit vier perspectieven.",
    pt: "Gratuito: a tua capa transforma-se numa imagem 3D do livro a partir de quatro perspetivas."
  }
};
var LOCALE3 = { de: "de-DE", en: "en-GB", fr: "fr-FR", es: "es-ES", it: "it-IT", nl: "nl-NL", pt: "pt-PT" };
function zahl2(n, sprache) {
  try {
    return n.toLocaleString(LOCALE3[sprache] ?? "de-DE");
  } catch {
    return String(n);
  }
}
function deZahl(raw) {
  if (!raw) return 0;
  const n = Number(raw.replace(/[.\s\u202f\u00a0]/g, ""));
  return Number.isFinite(n) ? n : 0;
}
function gutachtenZuKurzText(minWords, words, sprache = "de") {
  const min = zahl2(minWords > 0 ? minWords : 2e3, sprache);
  if (words > 0) {
    const n = zahl2(words, sprache);
    if (sprache === "en") return `We don\u2019t offer a Manuscript Assessment (X-Ray) for texts under ${min} words (this text: ${n} words).`;
    if (sprache === "fr") return `Nous ne proposons pas d\u2019Expertise (X-Ray) pour les textes de moins de ${min} mots (ton texte : ${n} mots).`;
    if (sprache === "es") return `No ofrecemos un Informe de manuscrito (X-Ray) para textos de menos de ${min} palabras (tu texto: ${n} palabras).`;
    if (sprache === "it") return `Non offriamo una Perizia (X-Ray) per testi con meno di ${min} parole (il tuo testo: ${n} parole).`;
    if (sprache === "nl") return `Voor teksten van minder dan ${min} woorden bieden we geen Manuscriptbeoordeling (X-Ray) aan (je tekst: ${n} woorden).`;
    if (sprache === "pt") return `N\xE3o disponibilizamos uma Avalia\xE7\xE3o de manuscrito (X-Ray) para textos com menos de ${min} palavras (o teu texto: ${n} palavras).`;
    return `F\xFCr Texte unter ${min} W\xF6rtern bieten wir kein Gutachten (X-Ray) an (dieser Text: ${n} W\xF6rter).`;
  }
  if (sprache === "en") return `The manuscript is shorter than ${min} words. A Manuscript Assessment (X-Ray) can\u2019t be started yet.`;
  if (sprache === "fr") return `Ton manuscrit compte moins de ${min} mots. L\u2019Expertise (X-Ray) ne peut pas encore \xEAtre lanc\xE9e.`;
  if (sprache === "es") return `Tu manuscrito tiene menos de ${min} palabras. A\xFAn no se puede iniciar un Informe de manuscrito (X-Ray).`;
  if (sprache === "it") return `Il tuo manoscritto ha meno di ${min} parole. Non \xE8 ancora possibile avviare una Perizia (X-Ray).`;
  if (sprache === "nl") return `Je manuscript telt minder dan ${min} woorden. Een Manuscriptbeoordeling (X-Ray) kan nog niet worden gestart.`;
  if (sprache === "pt") return `O teu manuscrito tem menos de ${min} palavras. Ainda n\xE3o \xE9 poss\xEDvel iniciar uma Avalia\xE7\xE3o de manuscrito (X-Ray).`;
  return `Das Manuskript ist k\xFCrzer als ${min} W\xF6rter. Ein Gutachten (X-Ray) kann noch nicht gestartet werden.`;
}
var ZU_KURZ_RE = /^Für Texte unter ([\d.\s]+) Wörtern bieten wir kein .*?an(?: \(dieser Text: ([\d.\s]+) Wörter\))?\.?$/;
var KUERZER_RE = /^Das Manuskript ist kürzer als ([\d.\s]+) Wörter\./;
function fahrplanHinweis(step, sprache = "de") {
  const params = step.hint_params ?? {};
  if (step.hint_code === "gutachten_too_short") {
    return gutachtenZuKurzText(Number(params["min_words"]) || 2e3, Number(params["words"]) || 0, sprache);
  }
  const raw = step.hint?.trim();
  if (!raw) return void 0;
  const statisch = STATISCHE_HINWEISE[raw];
  if (statisch) return statisch[sprache] ?? raw;
  const m = ZU_KURZ_RE.exec(raw);
  if (m) return gutachtenZuKurzText(deZahl(m[1]), deZahl(m[2]), sprache);
  const k2 = KUERZER_RE.exec(raw);
  if (k2) return gutachtenZuKurzText(deZahl(k2[1]), 0, sprache);
  return raw;
}
function fahrplanSchrittName(id, sprache = "de") {
  return FAHRPLAN_SCHRITT_TEXTE[id]?.[sprache];
}
function fahrplanEtappeName(id, sprache = "de") {
  return FAHRPLAN_ETAPPE_TEXTE[id]?.[sprache];
}
function fahrplanZielName(ziel, sprache = "de") {
  if (!ziel) return void 0;
  return FAHRPLAN_ZIEL_TEXTE[ziel]?.[sprache] ?? ziel;
}

// src/fahrplan/katalog.ts
function schrittAppId(step) {
  const app = typeof step.link?.app === "string" ? step.link.app : void 0;
  return katalogAppIdFuerSchritt(step.id, app);
}
function etappeGruppeId(etappe2) {
  const fromId = katalogGruppe(etappe2.id)?.id;
  if (fromId) return fromId;
  const apps = etappe2.steps.map(schrittAppId).filter((id) => Boolean(id));
  if (!apps.length) return void 0;
  const groups = new Set(apps.map((id) => katalogEintrag(id)?.group).filter(Boolean));
  return groups.size === 1 ? [...groups][0] : void 0;
}
function brandLabel(appId, apps) {
  const raw = apps?.find((a) => a.id === appId)?.brandLabel?.trim();
  return raw || void 0;
}
function applySchritt(step, sprache, apps) {
  const appId = schrittAppId(step);
  const entry = appId ? katalogEintrag(appId) : void 0;
  const localHint = fahrplanHinweis(step, sprache);
  if (!entry) {
    const label = fahrplanSchrittName(step.id, sprache) ?? step.label;
    const out = { ...step, label };
    if (localHint) out.hint = localHint;
    return out;
  }
  const hint = localHint ?? entry.claim[sprache];
  return { ...step, label: brandLabel(entry.id, apps) ?? entry.label[sprache], hint };
}
function applyEtappe(etappe2, sprache, apps) {
  const direct = katalogGruppe(etappe2.id);
  const group = direct ?? katalogGruppe(etappeGruppeId(etappe2) ?? etappe2.id);
  const eigen = direct ? void 0 : fahrplanEtappeName(etappe2.id, sprache);
  const steps = etappe2.steps.map((step) => applySchritt(step, sprache, apps)).slice().sort((a, b) => {
    const ia = katalogIndex(schrittAppId(a) ?? a.id);
    const ib = katalogIndex(schrittAppId(b) ?? b.id);
    return ia - ib;
  });
  return {
    ...etappe2,
    label: eigen ?? group?.label[sprache] ?? etappe2.label,
    steps
  };
}
var ETAPPE_RANG = { text_ueberarbeiten: 0.1, ziel_waehlen: 0.2 };
function gruppeRang(etappe2) {
  const fest = ETAPPE_RANG[etappe2.id];
  if (fest !== void 0) return fest;
  const id = etappeGruppeId(etappe2);
  const idx = APP_KATALOG_GRUPPEN.findIndex((g) => g.id === id);
  return idx === -1 ? APP_KATALOG_GRUPPEN.length + 1 : idx;
}
function applyKatalogToFahrplan(doc, sprache = "de", apps) {
  const etappen = doc.etappen.map((etappe2) => applyEtappe(etappe2, sprache, apps)).sort((a, b) => gruppeRang(a) - gruppeRang(b));
  const next = doc.next_step ? applySchritt(doc.next_step, sprache, apps) : doc.next_step;
  return { ...doc, etappen, ...next ? { next_step: next } : {} };
}

// src/fahrplan/parse.ts
var str = (v) => typeof v === "string" && v.trim() ? v.trim() : "";
var num = (v) => typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && /^\d+$/.test(v) ? Number(v) : 0;
function rec(v) {
  return v && typeof v === "object" ? v : null;
}
function schritt(raw) {
  const s = rec(raw);
  if (!s) return null;
  const id = str(s["id"]);
  const label = str(s["label"]);
  if (!id || !label) return null;
  const linkRaw = rec(s["link"]);
  const etappe2 = str(s["etappe"]) || str(s["phase"]);
  const cta = str(s["cta"]);
  const hint = str(s["hint"]);
  const out = {
    id,
    label,
    status: str(s["status"]) || "offen",
    optional: s["optional"] === true,
    coming_soon: s["coming_soon"] === true
  };
  if (etappe2) out.etappe = etappe2;
  if (cta) out.cta = cta;
  if (hint) out.hint = hint;
  const hintCode = str(s["hint_code"]);
  if (hintCode) out.hint_code = hintCode;
  const hintParams = rec(s["hint_params"]);
  if (hintCode && hintParams) out.hint_params = hintParams;
  if (linkRaw) out.link = linkRaw;
  return out;
}
function etappe(raw) {
  const e = rec(raw);
  if (!e) return null;
  const id = str(e["id"]);
  const label = str(e["label"]);
  const steps = Array.isArray(e["steps"]) ? e["steps"].map(schritt).filter((s) => !!s) : [];
  if (!id && !steps.length) return null;
  const progressRaw = rec(e["progress"]);
  const out = {
    id: id || "etappe",
    label: label || id || "Etappe",
    status: str(e["status"]) || "offen",
    steps
  };
  if (progressRaw) out.progress = { done: num(progressRaw["done"]), total: num(progressRaw["total"]) };
  return out;
}
function parseFahrplan(raw, fallbackOrderId = "") {
  const d = rec(raw);
  if (!d) return null;
  const nested = rec(d["prozess"]) ?? d;
  const order_id = str(nested["order_id"]) || str(d["order_id"]) || fallbackOrderId;
  const etappenRaw = nested["etappen"] ?? nested["phases"];
  const etappen = Array.isArray(etappenRaw) ? etappenRaw.map(etappe).filter((e) => !!e) : [];
  if (!order_id && !etappen.length) return null;
  const next_step = schritt(nested["next_step"] ?? nested["next"]);
  const title = str(nested["title"]);
  const ziel = str(nested["ziel"]);
  const current2 = str(nested["current_etappe"]) || str(nested["current_phase"]);
  const out = { order_id, etappen };
  if (title) out.title = title;
  if (ziel) out.ziel = ziel;
  else out.ziel = null;
  if (current2) out.current_etappe = current2;
  if (next_step) out.next_step = next_step;
  return out;
}
var STATUS_TEXT = {
  de: { erledigt: "erledigt", laeuft: "l\xE4uft", uebersprungen: "\xFCbersprungen", veraltet: "veraltet", demnaechst: "demn\xE4chst", nicht_verfuegbar: "nicht verf\xFCgbar", optional: "optional", offen: "offen" },
  en: { erledigt: "done", laeuft: "in progress", uebersprungen: "skipped", veraltet: "outdated", demnaechst: "coming soon", nicht_verfuegbar: "not available", optional: "optional", offen: "open" },
  fr: { erledigt: "termin\xE9", laeuft: "en cours", uebersprungen: "ignor\xE9", veraltet: "obsol\xE8te", demnaechst: "bient\xF4t", nicht_verfuegbar: "indisponible", optional: "facultatif", offen: "ouvert" },
  es: { erledigt: "completado", laeuft: "en curso", uebersprungen: "omitido", veraltet: "obsoleto", demnaechst: "pr\xF3ximamente", nicht_verfuegbar: "no disponible", optional: "opcional", offen: "abierto" },
  it: { erledigt: "completato", laeuft: "in corso", uebersprungen: "saltato", veraltet: "obsoleto", demnaechst: "prossimamente", nicht_verfuegbar: "non disponibile", optional: "facoltativo", offen: "aperto" },
  nl: { erledigt: "voltooid", laeuft: "bezig", uebersprungen: "overgeslagen", veraltet: "verouderd", demnaechst: "binnenkort", nicht_verfuegbar: "niet beschikbaar", optional: "optioneel", offen: "open" },
  pt: { erledigt: "conclu\xEDdo", laeuft: "em curso", uebersprungen: "ignorado", veraltet: "obsoleto", demnaechst: "em breve", nicht_verfuegbar: "indispon\xEDvel", optional: "opcional", offen: "aberto" }
};
function statusLabel(status, sprache = "de") {
  const table = STATUS_TEXT[sprache] ?? STATUS_TEXT.de;
  return table[status] ?? table["offen"] ?? "offen";
}
var FAHRPLAN_TIMEOUT_MS = 2e4;
function useFahrplanLoad({
  open,
  orderId,
  fetchFahrplan,
  timeoutMs = FAHRPLAN_TIMEOUT_MS,
  sprache = "de"
}) {
  const texteRef = useRef(shellTexte(sprache));
  texteRef.current = shellTexte(sprache);
  const id = orderId?.trim() || "";
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const fetchRef = useRef(fetchFahrplan);
  fetchRef.current = fetchFahrplan;
  const timeoutRef = useRef(timeoutMs);
  timeoutRef.current = timeoutMs;
  useEffect(() => {
    if (!open) return;
    if (!id) {
      setDoc(null);
      setError(null);
      setLoading(false);
      setSlow(false);
      return;
    }
    const ac = new AbortController();
    let settled = false;
    setLoading(true);
    setError(null);
    setSlow(false);
    const wait = globalThis.setTimeout(() => {
      if (!ac.signal.aborted && !settled) setSlow(true);
    }, timeoutRef.current);
    void fetchRef.current(id, ac.signal).then((raw) => {
      if (ac.signal.aborted) return;
      const parsed = parseFahrplan(raw, id);
      setDoc(parsed);
      if (!parsed) setError(texteRef.current.nichtLesbar);
    }).catch((e) => {
      if (ac.signal.aborted) return;
      setDoc(null);
      setError(e instanceof Error ? e.message : texteRef.current.nichtErreichbar);
    }).finally(() => {
      settled = true;
      globalThis.clearTimeout(wait);
      if (ac.signal.aborted) return;
      setLoading(false);
      setSlow(false);
    });
    return () => {
      ac.abort();
      settled = true;
      globalThis.clearTimeout(wait);
      setLoading(false);
      setSlow(false);
    };
  }, [open, id, reloadKey]);
  return { id, doc, error, loading, slow, reload: () => setReloadKey((n) => n + 1) };
}
function FahrplanPanel({
  open,
  onOpenChange,
  orderId,
  fetchFahrplan,
  link: Link = (props) => /* @__PURE__ */ jsx("a", { ...props }),
  organizerHref,
  className,
  timeoutMs = FAHRPLAN_TIMEOUT_MS,
  sprache
}) {
  const shell = useOptionalShell();
  const lang = sprache ?? shell?.sprache ?? "de";
  const loaded2 = useFahrplanLoad({ open, orderId, fetchFahrplan, timeoutMs, sprache: lang });
  const texte = shellTexte(lang);
  const { id, error, loading, slow, reload } = loaded2;
  const doc = loaded2.doc ? applyKatalogToFahrplan(loaded2.doc, lang, shell?.config.apps) : loaded2.doc;
  if (!open) return null;
  const jumpHref = organizerHref?.trim() || "";
  return /* @__PURE__ */ jsx(Sheet, { open, onOpenChange, children: /* @__PURE__ */ jsxs(SheetContent, { side: "right", closeLabel: texte.close, className: cn("flex w-full flex-col overflow-y-auto sm:max-w-md", className), "data-fahrplan-panel": "", children: [
    /* @__PURE__ */ jsxs(SheetHeader, { children: [
      /* @__PURE__ */ jsx(SheetTitle, { className: "font-display text-2xl", children: texte.fahrplanTitel }),
      /* @__PURE__ */ jsx(SheetDescription, { children: id ? doc?.title || texte.auftragNr.replace("{id}", id) : texte.fahrplanLeer })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "mt-6 space-y-6", children: [
      id && jumpHref ? /* @__PURE__ */ jsx(
        Link,
        {
          href: jumpHref,
          app: "organizer",
          caseId: id,
          className: "inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground",
          "data-fahrplan-organizer": "",
          children: texte.imOrganizer
        }
      ) : null,
      doc?.ziel ? /* @__PURE__ */ jsxs("p", { className: "text-sm text-muted-foreground", children: [
        texte.ziel,
        " ",
        fahrplanZielName(doc.ziel, lang)
      ] }) : null,
      doc?.next_step ? /* @__PURE__ */ jsxs("p", { className: "rounded-md border border-border bg-secondary/40 px-3 py-2 text-sm", children: [
        texte.naechsterSchritt,
        " ",
        /* @__PURE__ */ jsx("span", { className: "font-semibold", children: doc.next_step.label }),
        " ",
        /* @__PURE__ */ jsx("span", { className: "ml-1 text-xs text-muted-foreground", children: statusLabel(doc.next_step.status, lang) })
      ] }) : null,
      !id ? /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground", children: texte.keinAuftrag }) : slow ? /* @__PURE__ */ jsxs("div", { className: "space-y-3", "data-fahrplan-timeout": "", children: [
        /* @__PURE__ */ jsx("p", { role: "status", className: "text-sm text-muted-foreground", children: texte.braehtLaenger }),
        /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            className: "inline-flex min-h-11 items-center justify-center rounded-md border border-border px-4 py-2.5 text-sm font-semibold",
            "data-fahrplan-reload": "",
            onClick: reload,
            children: texte.erneutLaden
          }
        )
      ] }) : loading ? /* @__PURE__ */ jsx("p", { role: "status", className: "text-sm text-muted-foreground", children: texte.wirdGeladen }) : error ? /* @__PURE__ */ jsx("p", { role: "alert", className: "text-sm text-muted-foreground", children: error }) : doc?.etappen.map((etappe2) => /* @__PURE__ */ jsx(EtappeBlock, { etappe: etappe2, current: doc.current_etappe === etappe2.id, sprache: lang }, etappe2.id))
    ] })
  ] }) });
}
function EtappeBlock({ etappe: etappe2, current: current2, sprache }) {
  const texte = shellTexte(sprache);
  return /* @__PURE__ */ jsxs("section", { className: cn("space-y-2 rounded-md border border-border p-3", current2 && "border-primary/50 bg-secondary/30"), children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-baseline justify-between gap-3 border-b border-border pb-1", children: [
      /* @__PURE__ */ jsxs("h3", { className: "text-sm font-semibold", children: [
        etappe2.label,
        current2 ? /* @__PURE__ */ jsxs(Fragment, { children: [
          " ",
          /* @__PURE__ */ jsx("span", { className: "ml-1 text-xs font-normal text-primary", children: texte.aktuell })
        ] }) : null
      ] }),
      etappe2.progress ? /* @__PURE__ */ jsxs("span", { className: "text-xs text-muted-foreground", children: [
        etappe2.progress.done,
        "/",
        etappe2.progress.total
      ] }) : /* @__PURE__ */ jsx("span", { className: "text-xs text-muted-foreground", children: statusLabel(etappe2.status, sprache) })
    ] }),
    /* @__PURE__ */ jsx("ol", { className: "space-y-2", children: etappe2.steps.map((step) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(Schrittzeile, { step, sprache }) }, step.id)) })
  ] });
}
function statusDot(status) {
  switch (status) {
    case "erledigt":
      return "bg-primary";
    case "laeuft":
      return "bg-gold";
    case "veraltet":
      return "bg-destructive/70";
    default:
      return "bg-muted-foreground/40";
  }
}
function Schrittzeile({ step, sprache }) {
  return /* @__PURE__ */ jsxs("div", { className: "flex gap-3 rounded-md border border-border/70 bg-card px-3 py-2 text-sm", "data-fahrplan-step": step.id, children: [
    /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn("mt-1.5 size-2 shrink-0 rounded-full", statusDot(step.status)) }),
    /* @__PURE__ */ jsxs("span", { className: "flex min-w-0 flex-col gap-0.5", children: [
      /* @__PURE__ */ jsx("span", { className: "font-medium text-foreground", children: step.label }),
      " ",
      /* @__PURE__ */ jsx("span", { className: "text-xs text-muted-foreground", children: statusLabel(step.status, sprache) }),
      step.hint ? /* @__PURE__ */ jsxs(Fragment, { children: [
        " ",
        /* @__PURE__ */ jsx("span", { className: "text-xs text-muted-foreground", children: step.hint })
      ] }) : null
    ] })
  ] });
}
var Dialog = SheetPrimitive.Root;
var DialogPortal = SheetPrimitive.Portal;
var DialogOverlay = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SheetPrimitive.Overlay,
  {
    ref,
    className: cn(
      "fixed inset-0 z-50 bg-black/80  data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    ),
    ...props
  }
));
DialogOverlay.displayName = SheetPrimitive.Overlay.displayName;
var DialogContent = React.forwardRef(({ className, children, closeLabel, ...props }, ref) => {
  const shellLang = useOptionalShell()?.sprache ?? "de";
  return /* @__PURE__ */ jsxs(DialogPortal, { children: [
    /* @__PURE__ */ jsx(DialogOverlay, {}),
    /* @__PURE__ */ jsxs(
      SheetPrimitive.Content,
      {
        ref,
        className: cn(
          "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 sm:rounded-lg",
          className
        ),
        ...props,
        children: [
          children,
          /* @__PURE__ */ jsxs(SheetPrimitive.Close, { className: "absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background cursor-pointer transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground", children: [
            /* @__PURE__ */ jsx(X, { className: "h-4 w-4" }),
            /* @__PURE__ */ jsx("span", { className: "sr-only", children: closeLabel ?? shellTexte(shellLang).close })
          ] })
        ]
      }
    )
  ] });
});
DialogContent.displayName = SheetPrimitive.Content.displayName;
var DialogHeader = ({ className, ...props }) => /* @__PURE__ */ jsx("div", { className: cn("flex flex-col space-y-1.5 text-center sm:text-left", className), ...props });
DialogHeader.displayName = "DialogHeader";
var DialogFooter = ({ className, ...props }) => /* @__PURE__ */ jsx(
  "div",
  {
    className: cn("flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2", className),
    ...props
  }
);
DialogFooter.displayName = "DialogFooter";
var DialogTitle = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SheetPrimitive.Title,
  {
    ref,
    className: cn("text-lg font-semibold leading-none tracking-tight", className),
    ...props
  }
));
DialogTitle.displayName = SheetPrimitive.Title.displayName;
var DialogDescription = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SheetPrimitive.Description,
  {
    ref,
    className: cn("text-sm text-muted-foreground", className),
    ...props
  }
));
DialogDescription.displayName = SheetPrimitive.Description.displayName;

// src/kaufdialog/produkte.ts
var EINMAL_ANGEBOTE = [
  {
    id: "document-flat",
    title: "Document-Flat",
    preisEur: 95,
    zeichen: 2e7,
    wooId: 4307,
    wooIdStage: 8011,
    einheit: "einmalig, pro Manuskript",
    empfohlen: true,
    punkte: [
      "Manuskript-Analyse automatisch (\xD74 inkl. Aktualisierung)",
      "Korrektur und Stil, beliebig viele L\xE4ufe im Kontingent",
      "Analysen, Lektoratskommentare, Editor",
      "Buchsatz Print + E-Book (\xD72 je Format)",
      "3D-Cover-Mockups inklusive",
      "Audio \xD720"
    ],
    nichtEnthalten: []
  },
  {
    id: "tages-pass",
    title: "Tages-Pass",
    preisEur: 45,
    zeichen: 5e6,
    wooId: 4707,
    einheit: "einmalig, 24 Stunden",
    punkte: [
      "Alle Text-Module, Manuskript-Analyse aus dem Kontingent",
      "Buchsatz Print + E-Book inklusive",
      "3D-Cover-Mockups inklusive"
    ],
    nichtEnthalten: ["Audiobuch separat", "Keine Verl\xE4ngerung"]
  }
];
var ZEICHEN_PAKETE = [
  { zeichen: 5e5, preisEur: 20, wooId: 4286 },
  { zeichen: 15e5, preisEur: 50, wooId: 4289 },
  { zeichen: 3e6, preisEur: 80, wooId: 4292 }
];
var TARIFE = [
  { id: "gratis", name: "Kostenlos", monatEur: 0, zeichen: null, zeichenLabel: "zum Kennenlernen", buchsatzEur: 29 },
  { id: "hobby", name: "Hobby", monatEur: 15, zeichen: 3e5, zeichenLabel: "300.000 Zeichen", buchsatzEur: 29, wooId: 6426 },
  { id: "author", name: "Author", monatEur: 30, zeichen: 1e6, zeichenLabel: "1 Mio. Zeichen", buchsatzEur: null, wooId: 7218 },
  { id: "unlimited", name: "Unlimited", monatEur: 75, zeichen: 1e7, zeichenLabel: "10 Mio. Zeichen", buchsatzEur: null, wooId: 7220 }
];

// src/kaufdialog/document-flat.ts
var emptyDocumentFlatStatus = () => ({
  aktiv: false,
  ausgeschoepft: false,
  zeichen_gesamt: null,
  zeichen_verbraucht: null,
  zeichen_uebrig: null,
  guthaben: 0,
  kann_aktivieren: false
});
var zeichen = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : null;
function normalizeDocumentFlatStatus(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return void 0;
  const r = raw;
  const guthaben = zeichen(r["guthaben"]);
  return {
    aktiv: r["aktiv"] === true,
    ausgeschoepft: r["ausgeschoepft"] === true,
    zeichen_gesamt: zeichen(r["zeichen_gesamt"]),
    zeichen_verbraucht: zeichen(r["zeichen_verbraucht"]),
    zeichen_uebrig: zeichen(r["zeichen_uebrig"]),
    guthaben: guthaben ?? 0,
    kann_aktivieren: r["kann_aktivieren"] === true
  };
}
function documentFlatInput(status, legacyAktiv = false) {
  if (!status) return { aktiv: legacyAktiv, ausgeschoepft: false, guthaben: 0, kannAktivieren: false };
  return {
    aktiv: status.aktiv,
    ausgeschoepft: status.ausgeschoepft,
    zeichenUebrig: status.zeichen_uebrig ?? void 0,
    guthaben: status.guthaben,
    kannAktivieren: status.kann_aktivieren
  };
}
function documentFlatRestZeichen(input, loading = false) {
  if (loading || !input?.aktiv || input.ausgeschoepft === true) return 0;
  return typeof input.zeichenUebrig === "number" && Number.isFinite(input.zeichenUebrig) ? Math.max(0, input.zeichenUebrig) : 0;
}
function verfuegbarMitDocumentFlat(verfuegbar, input, loading = false) {
  return verfuegbar + documentFlatRestZeichen(input, loading);
}
function readDocumentFlatKonto(raw) {
  if (!raw || typeof raw !== "object") return { guthaben: 0 };
  const r = raw;
  if (Object.prototype.hasOwnProperty.call(r, "document_flat")) {
    const flat = r["document_flat"];
    if (!flat || typeof flat !== "object" || Array.isArray(flat)) return { guthaben: 0 };
    const f = flat;
    const produkt = zeichen(f["produkt_id"]);
    return {
      guthaben: zeichen(f["guthaben"]) ?? 0,
      produkt_id: produkt && produkt > 0 ? produkt : void 0,
      quelle: typeof f["quelle"] === "string" ? f["quelle"] : void 0
    };
  }
  for (const key of ["document_flat_guthaben", "documentFlatGuthaben", "document_flat_balance"]) {
    const value = r[key];
    if ((typeof value === "number" || typeof value === "string") && String(value).trim() && Number.isFinite(Number(value)) && Number(value) >= 0) {
      return { guthaben: Math.round(Number(value)) };
    }
  }
  return r["tarif"] && typeof r["tarif"] === "object" ? readDocumentFlatKonto(r["tarif"]) : { guthaben: 0 };
}
var readDocumentFlatGuthaben = (raw) => readDocumentFlatKonto(raw).guthaben;
function normalizeDocumentFlatActivation(raw) {
  const r = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const nested = r["document_flat_status"] ?? (r["status"] && typeof r["status"] === "object" ? r["status"] : void 0);
  return {
    ok: r["ok"] === true,
    schon_aktiv: r["schon_aktiv"] === true,
    status: normalizeDocumentFlatStatus(nested ?? r) ?? emptyDocumentFlatStatus()
  };
}

// src/kaufdialog/berechnung.ts
var flatIstAktiv = (bedarf) => bedarf.docFlat ? bedarf.docFlat.aktiv === true && bedarf.docFlat.ausgeschoepft !== true : bedarf.documentFlatAktiv === true;
var flatGuthaben = (bedarf) => {
  const wert = bedarf.docFlat?.guthaben ?? bedarf.documentFlatGuthaben ?? 0;
  return Number.isSafeInteger(wert) && wert > 0 ? wert : 0;
};
var flatKannAktivieren = (bedarf) => !flatIstAktiv(bedarf) && bedarf.docFlat?.kannAktivieren === true && flatGuthaben(bedarf) > 0;
var paketProdukt = (p) => ({
  key: `zeichen-${p.zeichen}`,
  name: `${p.zeichen.toLocaleString("de-DE")} Zeichen`,
  preisEur: p.preisEur,
  zeichen: p.zeichen,
  wooId: p.wooId,
  art: "zeichenpaket"
});
var PAKETE = ZEICHEN_PAKETE.map(paketProdukt);
var EINHEIT = Math.min(...ZEICHEN_PAKETE.map((p) => p.zeichen));
function position(produkt, menge = 1) {
  return { produkt, menge, gesamtPreis: produkt.preisEur * menge };
}
function paketeAusDp(dp, index) {
  return (dp[index] ?? []).map((p) => ({ ...p, produkt: p.produkt }));
}
function optimaleZeichenPakete(fehlbetrag) {
  if (!Number.isFinite(fehlbetrag) || fehlbetrag <= 0) return [];
  const ziel = Math.ceil(fehlbetrag / EINHEIT);
  const kosten = new Array(ziel + 1).fill(Number.POSITIVE_INFINITY);
  const anzahl = new Array(ziel + 1).fill(Number.POSITIVE_INFINITY);
  const dp = new Array(ziel + 1);
  kosten[0] = 0;
  anzahl[0] = 0;
  dp[0] = [];
  for (let i = 1; i <= ziel; i += 1) {
    for (const produkt of PAKETE) {
      const schritte = produkt.zeichen / EINHEIT;
      const vorher = Math.max(0, i - schritte);
      const preis = (kosten[vorher] ?? Infinity) + produkt.preisEur;
      const menge = (anzahl[vorher] ?? Infinity) + 1;
      if (preis > (kosten[i] ?? Infinity) || preis === kosten[i] && menge >= (anzahl[i] ?? Infinity)) continue;
      kosten[i] = preis;
      anzahl[i] = menge;
      const bisher = paketeAusDp(dp, vorher);
      const vorhanden = bisher.find((p) => p.produkt.key === produkt.key);
      if (vorhanden) {
        vorhanden.menge += 1;
        vorhanden.gesamtPreis += produkt.preisEur;
      } else bisher.push(position(produkt));
      dp[i] = bisher;
    }
  }
  return dp[ziel] ?? [];
}
function option(grundprodukt, rest, kompletterFehlbetrag) {
  const pakete = optimaleZeichenPakete(rest);
  const positionen = [];
  for (const p of [...grundprodukt ? [position(grundprodukt)] : [], ...pakete]) {
    const existing = positionen.find((v) => v.produkt.key === p.produkt.key);
    if (existing) {
      existing.menge += p.menge;
      existing.gesamtPreis += p.gesamtPreis;
    } else positionen.push({ ...p });
  }
  positionen.sort((a, b) => a.produkt.key.localeCompare(b.produkt.key));
  const paketAnzahl = pakete.reduce((summe, p) => summe + p.menge, 0);
  const deckung = positionen.reduce((summe, p) => summe + p.produkt.zeichen * p.menge, 0);
  const grundName = grundprodukt?.name;
  const paketName = pakete.length ? `${paketAnzahl} \xD7 Zeichen-Paket${paketAnzahl === 1 ? "" : "e"}` : "";
  return {
    key: positionen.map((p) => `${p.produkt.key}:${p.menge}`).join("+"),
    titel: [grundName, paketName].filter(Boolean).join(" + ") || "Zeichen-Pakete",
    positionen,
    gesamtPreis: positionen.reduce((summe, p) => summe + p.gesamtPreis, 0),
    paketAnzahl,
    deckung: Math.max(deckung, kompletterFehlbetrag),
    mitGrundprodukt: grundprodukt !== null
  };
}
function vergleicheKaufOptionen(a, b) {
  return a.gesamtPreis - b.gesamtPreis || a.paketAnzahl - b.paketAnzahl || Number(a.mitGrundprodukt) - Number(b.mitGrundprodukt);
}
function tarifIndex(name) {
  if (!name) return -1;
  const gelesen = name.toLocaleLowerCase("de-DE").replace(/[^a-z]/g, "");
  const normal = gelesen.replace(/autor(?!h)/g, "author");
  return TARIFE.findIndex((t) => {
    const id = t.id.toLocaleLowerCase("de-DE");
    const bezeichnung = t.name.toLocaleLowerCase("de-DE");
    return normal === id || normal === bezeichnung || normal.includes(id) || normal.includes(bezeichnung);
  });
}
function einmalProdukt(id) {
  const angebot = EINMAL_ANGEBOTE.find((a) => a.id === id);
  if (!angebot) throw new Error("Einmalangebot fehlt im Preismodell.");
  return {
    key: angebot.id,
    name: angebot.title,
    preisEur: angebot.preisEur,
    zeichen: angebot.zeichen,
    wooId: angebot.wooId,
    wooIdStage: angebot.wooIdStage,
    art: "einmal"
  };
}
function tarifProdukt(index) {
  const tarif = TARIFE[index];
  if (!tarif?.wooId) throw new Error("Tarif fehlt im Preismodell.");
  return {
    key: `tarif-${tarif.id}`,
    name: `${tarif.name} (monatlich)`,
    preisEur: tarif.monatEur,
    zeichen: tarif.zeichen ?? 0,
    wooId: tarif.wooId,
    art: "tarif"
  };
}
function kaufOptionen(bedarf) {
  const fehlbetrag = Math.ceil(bedarf.fehlbetrag);
  if (!Number.isFinite(fehlbetrag) || fehlbetrag <= 0) return [];
  const kandidaten = [option(null, fehlbetrag, fehlbetrag)];
  if (!flatIstAktiv(bedarf)) {
    const flat = einmalProdukt("document-flat");
    const produktId = bedarf.documentFlatProduktId;
    const mitServerProdukt = Number.isSafeInteger(produktId) && (produktId ?? 0) > 0 ? { ...flat, wooId: produktId, wooIdStage: produktId } : flat;
    kandidaten.push(option(mitServerProdukt, Math.max(0, fehlbetrag - flat.zeichen), fehlbetrag));
  }
  if (bedarf.audio !== true) {
    const tagesPass = einmalProdukt("tages-pass");
    kandidaten.push(option(tagesPass, Math.max(0, fehlbetrag - tagesPass.zeichen), fehlbetrag));
    const aktuell = tarifIndex(bedarf.aktuellerTarif);
    if (aktuell >= 0) {
      for (let i = aktuell + 1; i < TARIFE.length; i += 1) {
        if (!TARIFE[i]?.zeichen || !TARIFE[i]?.wooId) continue;
        const upgrade = tarifProdukt(i);
        kandidaten.push(option(upgrade, Math.max(0, fehlbetrag - upgrade.zeichen), fehlbetrag));
      }
    }
  }
  return kandidaten.sort(vergleicheKaufOptionen);
}
function fehlendeZeichen(bedarf, verfuegbar) {
  if (!Number.isFinite(bedarf) || !Number.isFinite(verfuegbar)) return 0;
  return Math.max(0, Math.ceil(bedarf - verfuegbar));
}
var DOCUMENT_FLAT_ZEICHEN = EINMAL_ANGEBOTE.find((a) => a.id === "document-flat")?.zeichen ?? 0;
function deckendeKarten(karten, fehlbetrag) {
  return karten.filter((k2) => k2.option.deckung >= fehlbetrag);
}
function empfohleneKarte(karten, fehlbetrag) {
  const deckend = deckendeKarten(karten, fehlbetrag);
  const aktivierung = deckend.find((k2) => k2.option.aktivieren === true);
  if (aktivierung) return aktivierung;
  return deckend.reduce((best, k2) => !best || k2.option.gesamtPreis > best.option.gesamtPreis ? k2 : best, void 0);
}
function enthalteneZeichen(option2) {
  const pakete = option2.positionen.filter((p) => Number.isFinite(p.produkt.zeichen) && p.produkt.zeichen > 0).map((p) => ({ produkt: p.produkt.key, zeichen: p.produkt.zeichen * p.menge, art: p.produkt.art }));
  if (!option2.aktivieren) return pakete;
  const flat = EINMAL_ANGEBOTE.find((p) => p.id === "document-flat");
  return flat ? [{ produkt: flat.id, zeichen: flat.zeichen, art: "einmal" }, ...pakete] : pakete;
}
function aktivierungsKarte(bedarf, fehlbetrag) {
  if (!flatKannAktivieren(bedarf)) return void 0;
  const flatZeichen = DOCUMENT_FLAT_ZEICHEN;
  if (fehlbetrag <= flatZeichen) {
    return {
      key: "document-flat-aktivieren",
      titel: "Document-Flat auf diesem Auftrag aktivieren",
      positionen: [],
      gesamtPreis: 0,
      paketAnzahl: 0,
      deckung: flatZeichen,
      mitGrundprodukt: true,
      aktivieren: true
    };
  }
  const pakete = optimaleZeichenPakete(fehlbetrag - flatZeichen);
  const paketAnzahl = pakete.reduce((summe, p) => summe + p.menge, 0);
  const paketDeckung = pakete.reduce((summe, p) => summe + p.produkt.zeichen * p.menge, 0);
  const paketName = `${paketAnzahl} \xD7 Zeichen-Paket${paketAnzahl === 1 ? "" : "e"}`;
  return {
    key: `document-flat-aktivieren+${pakete.map((p) => `${p.produkt.key}:${p.menge}`).join("+")}`,
    titel: `Document-Flat aktivieren + ${paketName}`,
    positionen: pakete,
    gesamtPreis: pakete.reduce((summe, p) => summe + p.gesamtPreis, 0),
    paketAnzahl,
    deckung: flatZeichen + paketDeckung,
    mitGrundprodukt: true,
    aktivieren: true
  };
}
function kaufKarten(bedarf) {
  const kandidaten = kaufOptionen({ ...bedarf, aktuellerTarif: tarifIndex(bedarf.aktuellerTarif) >= 0 ? bedarf.aktuellerTarif : TARIFE[0].name });
  if (!kandidaten.length) return [];
  const tarifOptionen = kandidaten.filter((o) => o.positionen.some((p) => p.produkt.art === "tarif"));
  const einzel = kandidaten.filter((o) => !o.positionen.some((p) => p.produkt.art === "tarif"));
  const flat = einzel.find((o) => o.positionen.some((p) => p.produkt.key === "document-flat"));
  const karten = [];
  const genutzt = /* @__PURE__ */ new Set();
  const aktivierung = aktivierungsKarte(bedarf, Math.ceil(bedarf.fehlbetrag));
  const einmal = aktivierung ?? flat;
  const add = (art, o) => {
    if (!o || genutzt.has(o.key)) return;
    genutzt.add(o.key);
    karten.push({ art, option: o });
  };
  const billigste = einzel[0];
  add("mindestkauf", billigste);
  add("tarif", tarifOptionen[0]);
  if (!flatIstAktiv(bedarf)) {
    add("einmal", einmal?.key === billigste?.key ? einzel.find((o) => !genutzt.has(o.key)) : einmal);
  }
  const paketAlternativen = PAKETE.map((p) => option(p, Math.max(0, bedarf.fehlbetrag - p.zeichen), bedarf.fehlbetrag));
  for (const o of [...einzel, ...paketAlternativen].sort(vergleicheKaufOptionen)) {
    if (karten.length === 3) break;
    add("alternative", o);
  }
  return karten;
}

// src/kaufdialog/texte.ts
function formuliereKarte(karte, kontext) {
  return {
    ueberschrift: {
      mindestkauf: "Mindestkauf",
      tarif: "Bester Deal im Tarif",
      einmal: "Bester Deal als Einmalkauf",
      alternative: "Weitere Einmalkauf-Option"
    }[karte.art],
    begruendung: karte.option.aktivieren ? "Dein vorhandenes Guthaben f\xFCr dieses Manuskript nutzen." : karte.art === "tarif" ? `Volle neue Tarifzeichen plus Restzeichen f\xFCr dein ${kontext.aktion}.` : `Reicht f\xFCr \xAB${kontext.aktion}\xBB${karte.art !== "mindestkauf" ? " \u2013 ohne Monatsabo" : " zum kleinsten Kaufpreis"}.`
  };
}

// src/kaufdialog/case-id.ts
var CASE_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
function validCaseId(caseId) {
  const trimmed2 = typeof caseId === "string" ? caseId.trim() : "";
  if (!trimmed2 || !CASE_ID_PATTERN.test(trimmed2)) return void 0;
  return trimmed2;
}

// src/kaufdialog/kauf-sync.ts
var KAUF_CHANNEL = DEFAULT_STORAGE_KEYS.kaufChannel;
var KAUF_STORAGE_KEY = DEFAULT_STORAGE_KEYS.kaufStorage;
var KAUF_MESSAGE_TYPE = DEFAULT_STORAGE_KEYS.kaufMessageType;
function kaufRueckkehrHref(origin, aktion, caseId) {
  try {
    const url = new URL("/kauf-rueckkehr", origin);
    if (url.protocol !== "https:" || url.username || url.password) return void 0;
    url.searchParams.set("sgo_kauf", "1");
    if (aktion) url.searchParams.set("sgo_aktion", aktion);
    const sichererFall = validCaseId(caseId);
    if (sichererFall) url.searchParams.set("sgo_case", sichererFall);
    return url.href;
  } catch {
    return void 0;
  }
}
function trustedMessageOrigins() {
  const out = /* @__PURE__ */ new Set();
  try {
    if (typeof window !== "undefined") out.add(window.location.origin);
  } catch {
  }
  return [...out];
}
function kaufMessageTrusted(origin, selfOrigin = typeof window === "undefined" ? "" : window.location.origin) {
  return !!origin && origin === selfOrigin;
}
function parseKaufRueckkehrNotice(data) {
  if (!data || typeof data !== "object") return null;
  const notice = data;
  if (notice.type !== keys().kaufMessageType || typeof notice.ts !== "number") return null;
  return notice;
}
function kaufNoticeFromMessage(origin, data, selfOrigin) {
  if (!kaufMessageTrusted(origin, (typeof window === "undefined" ? "" : window.location.origin))) return null;
  return parseKaufRueckkehrNotice(data);
}
function announceKaufRueckkehr(aktion) {
  const notice = { ts: Date.now(), type: keys().kaufMessageType, ...aktion ? { aktion } : {} };
  try {
    const channel = new BroadcastChannel(keys().kaufChannel);
    channel.postMessage(notice);
    channel.close();
  } catch {
  }
  try {
    window.localStorage.setItem(keys().kaufStorage, JSON.stringify(notice));
  } catch {
  }
  const opener = typeof window !== "undefined" ? window.opener : null;
  if (opener) {
    for (const origin of trustedMessageOrigins()) {
      try {
        opener.postMessage(notice, origin);
      } catch {
      }
    }
  }
  return notice;
}
function subscribeKaufRueckkehr(onNotice) {
  let channel;
  try {
    channel = new BroadcastChannel(keys().kaufChannel);
    channel.onmessage = (event) => {
      const notice = parseKaufRueckkehrNotice(event.data);
      if (notice) onNotice(notice);
    };
  } catch {
    channel = void 0;
  }
  const storage = (event) => {
    if (event.key !== keys().kaufStorage || !event.newValue) return;
    try {
      const notice = parseKaufRueckkehrNotice(JSON.parse(event.newValue));
      if (notice) onNotice(notice);
    } catch {
    }
  };
  const message = (event) => {
    const notice = kaufNoticeFromMessage(event.origin, event.data);
    if (notice) onNotice(notice);
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", storage);
    window.addEventListener("message", message);
  }
  return () => {
    try {
      channel?.close();
    } catch {
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", storage);
      window.removeEventListener("message", message);
    }
  };
}
function closeCheckoutTab() {
  try {
    window.opener?.focus();
  } catch {
  }
  try {
    window.close();
  } catch {
  }
  return typeof window.closed === "boolean" ? window.closed : false;
}

// src/kaufdialog/rueckkehr.ts
function rueckkehrUrl(href = typeof window === "undefined" ? "" : window.location.href, aktion, caseId) {
  try {
    const source = new URL(href);
    if (source.username || source.password) return void 0;
    const fall = validCaseId(caseId) ?? validCaseId(source.searchParams.get("sgo_case"));
    return kaufRueckkehrHref(source.origin, aktion, fall);
  } catch {
    return void 0;
  }
}

// src/kaufdialog/kasse.ts
function sichereRueckkehr(rueckkehr) {
  try {
    if (!rueckkehr) return void 0;
    const parsed = new URL(rueckkehr);
    return rueckkehrUrl(
      rueckkehr,
      parsed.searchParams.get("sgo_aktion") || void 0,
      parsed.searchParams.get("sgo_case") || void 0
    );
  } catch {
    return void 0;
  }
}
function mitSgoReturn(href, rueckkehr) {
  const sicher = sichereRueckkehr(rueckkehr);
  try {
    const dest = new URL(href);
    if (dest.protocol !== "https:" || dest.username || dest.password) return href;
    if (sicher) {
      dest.searchParams.set("sgo_return", sicher);
      dest.searchParams.set("return", sicher);
    }
    dest.searchParams.set("sgo_lang", uiSprache());
    return dest.href;
  } catch {
    return href;
  }
}
function kassenUrl(option2, shopOrigin, waehrung = "EUR", rueckkehr) {
  const origin = new URL(shopOrigin);
  if (origin.protocol !== "https:") throw new Error("Die Kasse ben\xF6tigt eine HTTPS-Adresse.");
  const stageHost = shopStageHostname();
  const stage = Boolean(stageHost && origin.hostname === stageHost) || origin.hostname === "shop-stage.example";
  const cart = option2.positionen.map((p) => {
    const id = stage ? p.produkt.wooIdStage ?? p.produkt.wooId : p.produkt.wooId;
    return `${id}:${p.menge}`;
  }).join(",");
  const sicher = sichereRueckkehr(rueckkehr);
  const encoded = sicher ? encodeURIComponent(sicher) : "";
  return `${origin.origin}/kasse/?sgo_cart=${cart}&currency=${encodeURIComponent(waehrung)}${encoded ? `&sgo_return=${encoded}&return=${encoded}` : ""}&sgo_lang=${uiSprache()}`;
}
function produktDetailsUrl(produkt, preiseUrl) {
  return `${preiseUrl}#${produkt.key}`;
}
var KASSEN_BLOCKIERT = "Der Browser hat den neuen Tab blockiert.";
function oeffneBlockiertenLink(url) {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.referrerPolicy = "no-referrer";
  document.body.append(link);
  link.click();
  link.remove();
}
function hinweisKasseBlockiert(url) {
  try {
    toast.warning(KASSEN_BLOCKIERT, {
      description: "\xD6ffne Kasse oder Shop \xFCber den Link.",
      action: { label: "Link \xF6ffnen", onClick: () => oeffneBlockiertenLink(url) }
    });
  } catch {
  }
}
function reserviereCheckoutTab() {
  let tab = null;
  try {
    tab = window.open("about:blank", "_blank");
  } catch {
    return null;
  }
  if (!tab || tab.closed) return null;
  try {
    tab.opener = null;
  } catch {
  }
  return tab;
}
function schliesseReserviertenTab(tab) {
  if (!tab) return;
  try {
    if (!tab.closed) tab.close();
  } catch {
  }
}
function setzeCheckoutLocation(tab, url) {
  try {
    tab.location.href = url;
    return !tab.closed;
  } catch {
    return false;
  }
}
function oeffneCheckoutTab(url, reserviert) {
  const tab = reserviert !== void 0 ? reserviert : reserviereCheckoutTab();
  if (!tab || tab.closed || !setzeCheckoutLocation(tab, url)) {
    hinweisKasseBlockiert(url);
    return false;
  }
  return true;
}
function oeffneKasse(option2, shopOrigin, waehrung, onClose, onPurchaseStarted, rueckkehr, reserviert) {
  const url = kassenUrl(option2, shopOrigin, waehrung, rueckkehr);
  const opened = reserviert !== void 0 ? oeffneCheckoutTab(url, reserviert) : oeffneCheckoutTab(url);
  try {
    onClose();
  } catch {
  }
  try {
    onPurchaseStarted?.(url, option2);
  } catch {
  }
  return opened;
}
var zahl3 = (n) => Math.round(n).toLocaleString("de-DE");
var geld = (n, waehrung) => n.toLocaleString("de-DE", { style: "currency", currency: waehrung, maximumFractionDigits: 2 });
function Positionsliste({ option: option2, waehrung }) {
  return /* @__PURE__ */ jsxs("ul", { className: "grid gap-1.5 text-sm", children: [
    option2.positionen.map((p) => /* @__PURE__ */ jsxs("li", { className: "flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-1", children: [
      /* @__PURE__ */ jsxs("span", { className: "min-w-0 [overflow-wrap:anywhere]", children: [
        p.menge,
        " \xD7 ",
        p.produkt.name
      ] }),
      /* @__PURE__ */ jsx("span", { className: "shrink-0 font-medium tabular-nums", children: geld(p.gesamtPreis, waehrung) })
    ] }, p.produkt.key)),
    /* @__PURE__ */ jsxs("li", { className: "mt-1 flex items-center justify-between gap-4 border-t border-border pt-2 font-semibold", children: [
      /* @__PURE__ */ jsx("span", { children: "Gesamt" }),
      /* @__PURE__ */ jsx("span", { className: "tabular-nums", children: geld(option2.gesamtPreis, waehrung) })
    ] })
  ] });
}
function KaufenUndDetails({ option: option2, waehrung, shopOrigin, empfohlen, onClose, preiseUrl, onPurchaseStarted, rueckkehr }) {
  return /* @__PURE__ */ jsxs("div", { className: "grid gap-3", children: [
    /* @__PURE__ */ jsxs(Button, { variant: empfohlen ? "default" : "outline", className: "w-full rounded-sm", onClick: () => oeffneKasse(option2, shopOrigin, waehrung, onClose, onPurchaseStarted, rueckkehr), children: [
      "Jetzt kaufen",
      /* @__PURE__ */ jsx(ArrowUpRight, { "aria-hidden": "true" })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-x-4 gap-y-1", children: option2.positionen.map((p) => /* @__PURE__ */ jsxs("a", { href: produktDetailsUrl(p.produkt, preiseUrl), target: "_blank", rel: "noopener noreferrer", className: "text-xs text-muted-foreground underline underline-offset-4", children: [
      "Details zum Produkt: ",
      p.produkt.name
    ] }, p.produkt.key)) })
  ] });
}
function KaufDialog({
  bedarf,
  geschaetzt = false,
  verfuegbar,
  aktion,
  waehrung = "EUR",
  aktuellerTarif,
  docFlat,
  documentFlatProduktId,
  documentFlatAktiv = false,
  documentFlatGuthaben = 0,
  documentFlatLoading = false,
  documentFlatError,
  onRetryDocumentFlat,
  onActivateDocumentFlat,
  shopOrigin = "https://shop.example",
  preiseUrl = "https://www.example/preise",
  onClose,
  returnFocus,
  onRefresh,
  availableIncludesDocumentFlat = true,
  missingChars,
  onPurchaseStarted,
  rueckkehr,
  verbuchungPending = false
}) {
  const fallbackFocus = useRef(null);
  const refreshRef = useRef(onRefresh);
  refreshRef.current = onRefresh;
  const openedRefreshRef = useRef(false);
  const activationRef = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const [activating, setActivating] = useState(false);
  const [activationError, setActivationError] = useState("");
  const [activationFallback, setActivationFallback] = useState(false);
  const eingang = docFlat ?? { aktiv: documentFlatAktiv, guthaben: documentFlatGuthaben, kannAktivieren: false };
  const wirksameFlat = activationFallback ? { ...eingang, guthaben: 0, kannAktivieren: false } : eingang;
  const flatRest = documentFlatRestZeichen(wirksameFlat, documentFlatLoading);
  const verfuegbarGesamt = availableIncludesDocumentFlat ? verfuegbar : verfuegbarMitDocumentFlat(verfuegbar, wirksameFlat, documentFlatLoading);
  const fehlbetrag = Math.max(
    fehlendeZeichen(bedarf, verfuegbarGesamt),
    typeof missingChars === "number" && Number.isFinite(missingChars) ? Math.max(0, Math.ceil(missingChars)) : 0
  );
  if (fehlbetrag > 0 && fallbackFocus.current === null && typeof document !== "undefined") fallbackFocus.current = document.activeElement;
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") void refreshRef.current?.();
    };
    if (!openedRefreshRef.current) {
      openedRefreshRef.current = true;
      refresh();
    }
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  useEffect(() => {
    if (fehlbetrag <= 0) onClose();
  }, [fehlbetrag, onClose]);
  if (fehlbetrag <= 0) return null;
  const daten = typeof aktion === "string" ? { name: aktion } : aktion;
  const optionen = documentFlatLoading ? [] : kaufKarten({ fehlbetrag, aktuellerTarif, docFlat: wirksameFlat, documentFlatProduktId, audio: daten.audio });
  const empfehlung = documentFlatLoading ? void 0 : empfohleneKarte(optionen, fehlbetrag);
  if (!documentFlatLoading && !empfehlung) return null;
  const ca = geschaetzt ? "ca. " : "";
  const rechnung = daten.zeichen !== void 0 && daten.faktor !== void 0 && !geschaetzt ? `${daten.name}: ${zahl3(daten.zeichen)} Zeichen \xD7 ${daten.faktor} = ${zahl3(bedarf)} Zeichen` : `${daten.name}: ${ca}${zahl3(bedarf)} Zeichen${geschaetzt ? " (Sch\xE4tzung f\xFCr das ganze Manuskript)" : ""}`;
  const activate = async (option2) => {
    if (activationRef.current || !onActivateDocumentFlat) return;
    activationRef.current = true;
    setActivating(true);
    setActivationError("");
    const tab = reserviereCheckoutTab();
    try {
      await onActivateDocumentFlat();
      setConfirming(false);
      toast.success("Document-Flat wurde f\xFCr diesen Auftrag aktiviert");
      if (option2.positionen.length > 0) {
        oeffneKasse(option2, shopOrigin, waehrung, onClose, onPurchaseStarted, rueckkehr, tab);
        return;
      }
      schliesseReserviertenTab(tab);
      onClose();
    } catch (error) {
      schliesseReserviertenTab(tab);
      setConfirming(false);
      setActivationFallback(true);
      setActivationError(error instanceof Error && error.message ? error.message : "Document-Flat konnte nicht aktiviert werden. Du kannst sie stattdessen kaufen.");
    } finally {
      activationRef.current = false;
      setActivating(false);
    }
  };
  return /* @__PURE__ */ jsx(Dialog, { open: true, onOpenChange: (offen) => {
    if (!offen) onClose();
  }, children: /* @__PURE__ */ jsxs(DialogContent, { className: "max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] sm:max-w-6xl overflow-y-auto rounded-sm p-4 sm:p-6", "data-testid": "kauf-dialog", onCloseAutoFocus: (event) => {
    event.preventDefault();
    const target = returnFocus?.() ?? fallbackFocus.current;
    if (target) requestAnimationFrame(() => target.focus());
  }, children: [
    /* @__PURE__ */ jsxs(DialogHeader, { className: "pr-8 text-left", children: [
      /* @__PURE__ */ jsx(DialogTitle, { className: "font-display text-2xl text-foreground", children: "Zeichen f\xFCr diese Aktion kaufen" }),
      /* @__PURE__ */ jsxs(DialogDescription, { className: "grid gap-1 text-sm text-foreground", children: [
        /* @__PURE__ */ jsx("span", { className: "[overflow-wrap:anywhere]", children: rechnung }),
        /* @__PURE__ */ jsxs("span", { className: "tabular-nums", children: [
          "verbraucht ",
          ca,
          zahl3(bedarf),
          " Zeichen \xB7 verf\xFCgbar ",
          zahl3(verfuegbarGesamt),
          flatRest > 0 ? ` (davon Document-Flat ${zahl3(flatRest)})` : ""
        ] })
      ] })
    ] }),
    activationError && /* @__PURE__ */ jsx("p", { role: "alert", className: "rounded-sm border border-destructive bg-destructive/10 p-3 text-sm text-destructive", children: activationError }),
    documentFlatError && /* @__PURE__ */ jsxs("div", { role: "alert", className: "flex flex-wrap items-center gap-3 rounded-sm border border-border bg-muted p-3 text-sm text-foreground", children: [
      /* @__PURE__ */ jsx("span", { children: documentFlatError }),
      onRetryDocumentFlat && /* @__PURE__ */ jsx(Button, { type: "button", variant: "outline", size: "sm", className: "rounded-sm", onClick: onRetryDocumentFlat, children: "Erneut pr\xFCfen" })
    ] }),
    documentFlatLoading ? /* @__PURE__ */ jsxs("div", { role: "status", className: "flex items-center justify-center gap-2 rounded-sm border border-border bg-card p-8 text-sm text-muted-foreground", children: [
      /* @__PURE__ */ jsx(Loader2, { className: "size-4 animate-spin", "aria-hidden": "true" }),
      "Dein Zeichenstand wird gepr\xFCft \u2026"
    ] }) : /* @__PURE__ */ jsxs("div", { "aria-label": "Kaufoptionen", className: "grid items-stretch gap-4 md:grid-cols-3", children: [
      !optionen.some((k2) => k2.art === "tarif") && /* @__PURE__ */ jsxs("p", { "data-kauf-hinweis": "tarif", className: "text-xs text-muted-foreground sm:col-span-full", children: [
        "Ein Tarif-Upgrade gibt es hier nicht: ",
        aktuellerTarif ? `\xAB${aktuellerTarif}\xBB ist bereits der h\xF6chste passende Tarif.` : "Dein aktueller Tarif ist nicht bekannt.",
        " Daher eine weitere Einmalkauf-Option."
      ] }),
      optionen.map((karte) => {
        const text2 = formuliereKarte(karte, { aktion: daten.name });
        const option2 = karte.option;
        const empfohlen = option2.key === empfehlung?.option.key;
        const zeichen2 = enthalteneZeichen(option2);
        return /* @__PURE__ */ jsxs("article", { "data-kauf-art": karte.art, "data-empfohlen": empfohlen || void 0, className: `relative flex min-w-0 flex-col gap-5 rounded-md bg-card p-5 ${empfohlen ? "order-first border-2 border-primary bg-primary/5 shadow-soft md:order-none md:col-start-2 md:row-start-2" : "border border-border md:row-start-2"}`, children: [
          /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
            empfohlen && /* @__PURE__ */ jsxs("p", { className: "inline-flex items-center gap-1.5 rounded-sm bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground", children: [
              /* @__PURE__ */ jsx(BadgeCheck, { className: "size-4", "aria-hidden": "true" }),
              "Empfohlen"
            ] }),
            /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold text-muted-foreground", children: text2.ueberschrift }),
            /* @__PURE__ */ jsx("h3", { className: "text-lg font-semibold text-foreground", children: option2.titel }),
            /* @__PURE__ */ jsx("p", { className: "font-display text-4xl font-semibold tabular-nums text-foreground", children: geld(option2.gesamtPreis, waehrung) }),
            /* @__PURE__ */ jsx("ul", { className: "grid gap-1 text-sm font-semibold text-foreground", children: zeichen2.map((z) => /* @__PURE__ */ jsx("li", { className: "[overflow-wrap:anywhere] tabular-nums", children: z.produkt === "document-flat" ? `deckt dieses Manuskript vollst\xE4ndig ab \xB7 ${zahl3(z.zeichen)} Zeichen` : z.art === "tarif" ? `+${zahl3(z.zeichen)} Zeichen/Monat` : `enth\xE4lt ${zahl3(z.zeichen)} Zeichen` }, z.produkt)) }),
            /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground", children: text2.begruendung }),
            karte.art === "tarif" && /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: "Tarifpreis monatlich, erg\xE4nzende Pakete einmalig. Ersetzt deinen bisherigen Tarif." })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "mt-auto grid gap-4", children: option2.aktivieren ? /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsxs("p", { className: "text-sm text-muted-foreground", children: [
              "verbraucht 1 von ",
              zahl3(wirksameFlat.guthaben ?? 0),
              " Document-Flat-Guthaben"
            ] }),
            option2.positionen.length > 0 && /* @__PURE__ */ jsxs("p", { className: "text-sm text-muted-foreground", children: [
              "Danach die Zeichen-Pakete f\xFCr ",
              geld(option2.gesamtPreis, waehrung),
              " an der Kasse."
            ] }),
            !confirming ? /* @__PURE__ */ jsx(Button, { type: "button", variant: empfohlen ? "default" : "outline", className: "w-full rounded-sm", disabled: !onActivateDocumentFlat || activating, onClick: () => {
              setActivationError("");
              setConfirming(true);
            }, children: "Aktivieren" }) : /* @__PURE__ */ jsxs("div", { className: "grid gap-3 rounded-sm border border-primary bg-primary/5 p-3", "data-testid": "document-flat-bestaetigung", children: [
              /* @__PURE__ */ jsx("p", { className: "text-sm text-foreground", children: option2.positionen.length > 0 ? "Zuerst 1 Document-Flat-Guthaben diesem Auftrag zuweisen, danach die Pakete an der Kasse. Kein automatischer Start." : "1 Document-Flat-Guthaben wird diesem Auftrag zugewiesen. Kein Kauf, kein automatischer Start." }),
              /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap gap-2", children: [
                /* @__PURE__ */ jsxs(Button, { type: "button", className: "rounded-sm", disabled: activating, "aria-busy": activating, onClick: () => void activate(option2), children: [
                  activating && /* @__PURE__ */ jsx(Loader2, { className: "animate-spin", "aria-hidden": "true" }),
                  activating ? "Wird aktiviert \u2026" : "Jetzt aktivieren"
                ] }),
                /* @__PURE__ */ jsx(Button, { type: "button", variant: "outline", className: "rounded-sm", disabled: activating, onClick: () => setConfirming(false), children: "Abbrechen" })
              ] })
            ] }),
            option2.positionen.length > 0 && /* @__PURE__ */ jsxs("details", { children: [
              /* @__PURE__ */ jsx("summary", { className: "cursor-pointer text-sm text-muted-foreground underline underline-offset-4", children: "Preisdetails" }),
              /* @__PURE__ */ jsx("div", { className: "mt-3", children: /* @__PURE__ */ jsx(Positionsliste, { option: option2, waehrung }) })
            ] })
          ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx(KaufenUndDetails, { option: option2, waehrung, shopOrigin, empfohlen, onClose, preiseUrl, onPurchaseStarted, rueckkehr }),
            /* @__PURE__ */ jsxs("details", { children: [
              /* @__PURE__ */ jsx("summary", { className: "cursor-pointer text-sm text-muted-foreground underline underline-offset-4", children: "Preisdetails" }),
              /* @__PURE__ */ jsx("div", { className: "mt-3", children: /* @__PURE__ */ jsx(Positionsliste, { option: option2, waehrung }) })
            ] })
          ] }) })
        ] }, option2.key);
      })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between", children: [
      /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground", role: verbuchungPending ? "status" : void 0, children: verbuchungPending ? "Kauf wird verbucht \u2026" : "Bei deiner R\xFCckkehr wird der Zeichenstand aktualisiert. Die Aktion startet nicht automatisch." }),
      onRefresh && /* @__PURE__ */ jsxs(Button, { type: "button", variant: "outline", size: "sm", className: "w-full rounded-sm sm:w-auto", onClick: () => void onRefresh(), children: [
        verbuchungPending ? /* @__PURE__ */ jsx(Loader2, { className: "animate-spin", "aria-hidden": "true" }) : /* @__PURE__ */ jsx(RefreshCw, { "aria-hidden": "true" }),
        "Zeichen aktualisieren"
      ] })
    ] })
  ] }) });
}

// src/kaufdialog/simulation.ts
DEFAULT_STORAGE_KEYS.simZeichen;
DEFAULT_STORAGE_KEYS.simKauf;
/* @__PURE__ */ new Set([...TARIFE.map((t) => t.id), "none"]);
var hasDocumentFlatSimulation = (simulation) => typeof simulation.dfGuthaben === "number" || typeof simulation.dfAktiv === "boolean";
var DOC_FLAT_INSUFFICIENT_CODE = "docflat_insufficient_docu_flats";
var SimulatedDocumentFlatError = class extends Error {
  code = DOC_FLAT_INSUFFICIENT_CODE;
  status = 402;
  constructor() {
    super("Kein Document-Flat-Guthaben vorhanden.");
  }
};
function simulateDocumentFlatActivation(current2, verfuegbaresGuthaben = current2.dfGuthaben ?? 0) {
  if (!Number.isSafeInteger(verfuegbaresGuthaben) || verfuegbaresGuthaben <= 0) throw new SimulatedDocumentFlatError();
  return { ...current2, dfAktiv: true, dfGuthaben: verfuegbaresGuthaben - 1 };
}
createContext(null);
var KaufSimulationContext = createContext({});
var KaufSimulationSetterContext = createContext(() => void 0);
var useKaufSimulation = () => useContext(KaufSimulationContext);
var useKaufSimulationSetter = () => useContext(KaufSimulationSetterContext);
var FallBestand = createContext({ cases: [], overrides: {}, setStatus: () => void 0 });
function KaufBestandProvider({ cases, refreshCase, children }) {
  const [overrides, setOverrides] = useState({});
  const setStatus = useCallback((caseId, status) => {
    setOverrides((current2) => ({ ...current2, [caseId]: status }));
  }, []);
  const value = useMemo(() => ({ cases, overrides, setStatus, refreshCase }), [cases, overrides, setStatus, refreshCase]);
  return /* @__PURE__ */ jsx(FallBestand.Provider, { value, children });
}
function useFallDocumentFlatStatus(caseId) {
  const { cases, overrides } = useContext(FallBestand);
  const simulation = useKaufSimulation();
  const fall = cases.find((c) => c.id === caseId);
  const status = (caseId ? overrides[caseId] : void 0) ?? fall?.document_flat_status;
  const basis = documentFlatInput(status, fall?.document_flat === true);
  if (simulation.dfAktiv === void 0 && simulation.dfGuthaben === void 0) return basis;
  const aktiv = simulation.dfAktiv ?? basis.aktiv;
  const guthaben = simulation.dfGuthaben ?? basis.guthaben ?? 0;
  const simFlatZeichen = EINMAL_ANGEBOTE.find((a) => a.id === "document-flat")?.zeichen;
  return {
    ...basis,
    aktiv,
    ausgeschoepft: aktiv ? basis.ausgeschoepft : false,
    zeichenUebrig: aktiv ? basis.zeichenUebrig ?? simFlatZeichen : 0,
    guthaben,
    // Nur die Vorschau darf kann_aktivieren allein aus simuliertem Guthaben ableiten.
    kannAktivieren: !aktiv && guthaben > 0
  };
}
function useFallDocumentFlat(caseId) {
  return useFallDocumentFlatStatus(caseId).aktiv;
}
function useKaufBestandActions() {
  const { setStatus, refreshCase } = useContext(FallBestand);
  return { setStatus, refreshCase };
}

// src/kaufdialog/kauf-verbuchung.ts
var KAUF_VERBUCHUNG_INTERVAL_MS = 2e3;
var KAUF_VERBUCHUNG_TIMEOUT_MS = 3e4;
var KAUF_VERBUCHUNG_HINWEIS = "Kauf wird verbucht \u2026";
function kaufStandAusRefresh(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const r = value;
  const zahl5 = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : void 0;
  if (typeof r["zeichen"] === "number") {
    return {
      zeichen: zahl5(r["zeichen"]),
      tarif: typeof r["tarif"] === "string" && r["tarif"].trim() ? r["tarif"].trim() : void 0,
      documentFlatGuthaben: zahl5(r["documentFlatGuthaben"]),
      paketZeichen: zahl5(r["paketZeichen"]) ?? zahl5(r["paket_zeichen"])
    };
  }
  const stand = readKontoStand(value);
  const tarifObj = r["tarif"];
  const tarifName = stand.tarif?.name ?? (typeof tarifObj === "string" && tarifObj.trim() ? tarifObj.trim() : void 0);
  return {
    zeichen: stand.zeichenGesamt,
    tarif: tarifName,
    documentFlatGuthaben: readDocumentFlatGuthaben(value),
    paketZeichen: stand.paketZeichen
  };
}
function kaufStandGeladen(stand) {
  return typeof stand.zeichen === "number" || typeof stand.paketZeichen === "number" || !!stand.tarif;
}
function kaufStandVergleichbar(vorher, nachher) {
  if (!kaufStandGeladen(vorher) || !kaufStandGeladen(nachher)) return false;
  return typeof vorher.zeichen === "number" && typeof nachher.zeichen === "number" || typeof vorher.documentFlatGuthaben === "number" && typeof nachher.documentFlatGuthaben === "number" || typeof vorher.paketZeichen === "number" && typeof nachher.paketZeichen === "number" || !!vorher.tarif && !!nachher.tarif;
}
function paketGestiegen(vorher, nachher) {
  if (typeof nachher.paketZeichen !== "number") return false;
  const prev = typeof vorher.paketZeichen === "number" ? vorher.paketZeichen : 0;
  return nachher.paketZeichen > prev;
}
function kaufStandGeaendert(vorher, nachher) {
  if (typeof vorher.zeichen === "number" && typeof nachher.zeichen === "number" && nachher.zeichen > vorher.zeichen) return true;
  if (paketGestiegen(vorher, nachher)) return true;
  if (typeof vorher.documentFlatGuthaben === "number" && typeof nachher.documentFlatGuthaben === "number" && nachher.documentFlatGuthaben > vorher.documentFlatGuthaben) return true;
  return !!vorher.tarif && !!nachher.tarif && vorher.tarif !== nachher.tarif;
}
var defaultSleep = (ms) => new Promise((resolve) => {
  setTimeout(resolve, ms);
});
async function pollKaufVerbuchung(opts) {
  const stand = opts.stand ?? kaufStandAusRefresh;
  const now = opts.now ?? Date.now;
  const sleep = opts.sleep ?? defaultSleep;
  const interval = opts.intervalMs ?? KAUF_VERBUCHUNG_INTERVAL_MS;
  const timeout = opts.timeoutMs ?? KAUF_VERBUCHUNG_TIMEOUT_MS;
  const started = now();
  const read = async () => {
    try {
      return stand(await opts.refresh());
    } catch {
      return {};
    }
  };
  const first = await read();
  if (kaufStandGeaendert(opts.baseline, first)) return "booked";
  if (!kaufStandVergleichbar(opts.baseline, first)) return "unknown";
  while (now() - started < timeout) {
    if (opts.signal?.aborted) return "timeout";
    await sleep(interval);
    if (opts.signal?.aborted) return "timeout";
    if (kaufStandGeaendert(opts.baseline, await read())) return "booked";
  }
  return "timeout";
}

// src/kaufdialog/kauf-stand-snapshot.ts
DEFAULT_STORAGE_KEYS.kaufStand;
var KAUF_STAND_SNAPSHOT_MAX_AGE_MS = 30 * 60 * 1e3;
function localStore() {
  if (typeof window === "undefined") return void 0;
  try {
    return window.localStorage;
  } catch {
    return void 0;
  }
}
function asStand(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const r = value;
  const zahl5 = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : void 0;
  return {
    zeichen: zahl5(r["zeichen"]),
    tarif: typeof r["tarif"] === "string" && r["tarif"].trim() ? r["tarif"].trim() : void 0,
    documentFlatGuthaben: zahl5(r["documentFlatGuthaben"]),
    paketZeichen: zahl5(r["paketZeichen"]) ?? zahl5(r["paket_zeichen"])
  };
}
function parse(raw) {
  if (!raw) return void 0;
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data.ts !== "number") return void 0;
    if (Date.now() - data.ts > KAUF_STAND_SNAPSHOT_MAX_AGE_MS) return void 0;
    const stand = asStand(data.stand);
    const aktion = typeof data.aktion === "string" && data.aktion.trim() ? data.aktion.trim() : void 0;
    return { ts: data.ts, ...aktion ? { aktion } : {}, stand };
  } catch {
    return void 0;
  }
}
function kaufStandAusBestand(bestand) {
  if (!bestand) return {};
  return {
    zeichen: (() => {
      const g = bestand.zeichenGesamt;
      if (typeof g === "number" && Number.isFinite(g) && g >= 0) return g;
      const u = bestand.zeichenUebrig;
      if (typeof u === "number" && Number.isFinite(u) && u >= 0) return u;
      return void 0;
    })(),
    tarif: typeof bestand.aktuellerTarif === "string" && bestand.aktuellerTarif.trim() ? bestand.aktuellerTarif.trim() : void 0,
    documentFlatGuthaben: typeof bestand.documentFlatGuthaben === "number" && Number.isFinite(bestand.documentFlatGuthaben) && bestand.documentFlatGuthaben >= 0 ? bestand.documentFlatGuthaben : void 0,
    paketZeichen: typeof bestand.paketZeichen === "number" && Number.isFinite(bestand.paketZeichen) && bestand.paketZeichen >= 0 ? bestand.paketZeichen : void 0
  };
}
function writeKaufStandSnapshot(next) {
  const snapshot = {
    ts: next.ts ?? Date.now(),
    ...next.aktion?.trim() ? { aktion: next.aktion.trim() } : {},
    stand: asStand(next.stand)
  };
  try {
    localStore()?.setItem(keys().kaufStand, JSON.stringify(snapshot));
  } catch {
  }
  return snapshot;
}
function readKaufStandSnapshot(aktion) {
  let snapshot;
  try {
    snapshot = parse(localStore()?.getItem(keys().kaufStand) ?? null);
  } catch {
    snapshot = void 0;
  }
  if (!snapshot) return void 0;
  if (aktion && snapshot.aktion && snapshot.aktion !== aktion) return void 0;
  return snapshot;
}
function resolveKaufRueckkehrBaseline(adapterStand, aktion) {
  if (kaufStandGeladen(adapterStand)) return adapterStand;
  const snapshot = readKaufStandSnapshot(aktion);
  if (snapshot && kaufStandGeladen(snapshot.stand)) return snapshot.stand;
  return adapterStand;
}
function clearKaufStandSnapshot() {
  try {
    localStore()?.removeItem(keys().kaufStand);
  } catch {
  }
}

// src/kaufdialog/pending-aktion.ts
DEFAULT_STORAGE_KEYS.pendingAktion;
var MAX_AGE_MS = 60 * 60 * 1e3;
var DOC_FLAT_PENDING_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1e3;
function stores() {
  if (typeof window === "undefined") return [];
  const out = [];
  try {
    out.push(window.sessionStorage);
  } catch {
  }
  try {
    out.push(window.localStorage);
  } catch {
  }
  return out;
}
function parse2(raw) {
  if (!raw) return void 0;
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data.ts !== "number" || typeof data.aktion !== "string" || !data.aktion.trim()) return void 0;
    if (Date.now() - data.ts > (data.docFlat === true ? DOC_FLAT_PENDING_MAX_AGE_MS : MAX_AGE_MS)) return void 0;
    return {
      ts: data.ts,
      aktion: data.aktion.trim(),
      ...typeof data.caseId === "string" && data.caseId.trim() ? { caseId: data.caseId.trim() } : {},
      ...typeof data.label === "string" && data.label.trim() ? { label: data.label.trim() } : {},
      ...data.docFlat === true ? { docFlat: true } : {},
      ...data.docFlat === true && typeof data.flatVorher === "number" && Number.isFinite(data.flatVorher) && data.flatVorher >= 0 ? { flatVorher: data.flatVorher } : {},
      ...data.resume === true ? { resume: true } : {}
    };
  } catch {
    return void 0;
  }
}
function readPendingAktion() {
  for (const store of stores()) {
    try {
      const pending = parse2(store.getItem(keys().pendingAktion));
      if (pending) return pending;
    } catch {
    }
  }
  if (typeof window === "undefined") return void 0;
  try {
    const aktion = new URL(window.location.href).searchParams.get("sgo_aktion")?.trim();
    if (aktion) return { ts: Date.now(), aktion };
  } catch {
  }
  return void 0;
}
function writePendingAktion(next) {
  const pending = {
    ts: next.ts ?? Date.now(),
    aktion: next.aktion,
    ...next.caseId ? { caseId: next.caseId } : {},
    ...next.label ? { label: next.label } : {},
    ...next.docFlat ? { docFlat: true } : {},
    ...next.docFlat && typeof next.flatVorher === "number" && Number.isFinite(next.flatVorher) && next.flatVorher >= 0 ? { flatVorher: next.flatVorher } : {},
    ...next.resume ? { resume: true } : {}
  };
  const raw = JSON.stringify(pending);
  for (const store of stores()) {
    try {
      store.setItem(keys().pendingAktion, raw);
    } catch {
    }
  }
  return pending;
}
function markPendingAktionResume(aktion) {
  const current2 = readPendingAktion();
  const id = aktion || current2?.aktion;
  if (!id) return void 0;
  return writePendingAktion({ ...current2, aktion: id, resume: true });
}
function clearPendingDocFlat(caseId) {
  const current2 = readPendingAktion();
  if (!current2?.docFlat) return;
  if (caseId && current2.caseId && current2.caseId !== caseId) return;
  const { docFlat: _docFlat, flatVorher: _flatVorher, ...rest } = current2;
  writePendingAktion(rest);
}
var createKaufDialogAdapter = (adapter) => adapter;
var AdapterContext = createContext(null);
function KaufDialogProvider({ adapter, children }) {
  const value = {
    ...adapter,
    onPurchaseStarted: (url, option2) => {
      writeKaufStandSnapshot({
        aktion: readPendingAktion()?.aktion,
        stand: kaufStandAusBestand(adapter.bestand)
      });
      adapter.onPurchaseStarted?.(url, option2);
    }
  };
  return /* @__PURE__ */ jsx(AdapterContext.Provider, { value, children });
}
function useKaufDialogAdapter() {
  const adapter = useOptionalKaufDialogAdapter();
  if (!adapter) throw new Error("KaufDialogProvider fehlt.");
  return adapter;
}
function useOptionalKaufDialogAdapter() {
  return useContext(AdapterContext);
}

// src/kaufdialog/kauf-session.ts
function kaufBestandFromSession(session) {
  const stand = readKontoStand(session);
  const tarif = readKontoTarif(session);
  const flat = readDocumentFlatKonto(session);
  const gesamt = stand.zeichenGesamt;
  return {
    aktuellerTarif: tarif?.name,
    documentFlatGuthaben: flat.guthaben,
    documentFlatProduktId: flat.produkt_id,
    paketZeichen: stand.paketZeichen,
    zeichenGesamt: gesamt,
    zeichenUebrig: gesamt
  };
}

// src/kaufdialog/partner.ts
async function requestDocumentFlatStatus(request, orderId) {
  const raw = await request(`/faelle/${encodeURIComponent(orderId)}/document-flat`);
  const nested = raw && typeof raw === "object" && !Array.isArray(raw) ? raw["document_flat_status"] : void 0;
  return normalizeDocumentFlatStatus(nested ?? raw) ?? emptyDocumentFlatStatus();
}
async function requestDocumentFlatActivation(request, orderId) {
  const raw = await request(`/faelle/${encodeURIComponent(orderId)}/document-flat`, { method: "POST" });
  return normalizeDocumentFlatActivation(raw);
}

// src/kaufdialog/flat-angebot.ts
function optionEnthaeltDocumentFlat(option2) {
  return option2.positionen.some((p) => p.produkt.key === "document-flat");
}
function documentFlatGuthabenGestiegen(vorher, nachher) {
  if (typeof nachher?.documentFlatGuthaben !== "number") return false;
  if (typeof vorher?.documentFlatGuthaben !== "number") return nachher.documentFlatGuthaben > 0;
  return nachher.documentFlatGuthaben > vorher.documentFlatGuthaben;
}
function pruefeDocumentFlatAngebot(input) {
  if (!input.verbuchungBooked) return null;
  if (input.flatPopup !== true) return null;
  const pending = input.pending;
  if (!pending?.docFlat) return null;
  const caseId = validCaseId(pending.caseId);
  if (!caseId) return null;
  const noticeTs = input.noticeTs;
  if (noticeTs !== void 0) {
    const offered = input.bereitsAngebotenTs ?? 0;
    if (noticeTs <= offered) return null;
  }
  const guthaben = input.guthabenNachKauf;
  if (!Number.isFinite(guthaben) || guthaben <= 0) return null;
  if (typeof pending.flatVorher === "number") {
    if (!(guthaben > pending.flatVorher)) return null;
  } else if (typeof input.baseline?.documentFlatGuthaben === "number" && !documentFlatGuthabenGestiegen(input.baseline, { documentFlatGuthaben: guthaben })) {
    return null;
  }
  const status = input.caseStatus;
  if (!status) return null;
  if (status.aktiv) return null;
  if (!status.kann_aktivieren) return null;
  return {
    caseId,
    guthaben,
    noticeTs: noticeTs ?? pending.ts,
    mehrereImGuthaben: guthaben > 1
  };
}
function flatAngebotSessionKey(storageKey) {
  return `${storageKey}:flat-angebot-ts`;
}
function readFlatAngebotHandledTs(storageKey) {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.sessionStorage.getItem(flatAngebotSessionKey(storageKey));
    if (!raw) return 0;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}
function persistFlatAngebotHandledTs(storageKey, ts) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(flatAngebotSessionKey(storageKey), String(ts));
  } catch {
  }
}
var insufficient = (error) => !!error && typeof error === "object" && "status" in error && error.status === 402 && "code" in error && error.code === DOC_FLAT_INSUFFICIENT_CODE;
function flatVorherFelder(guthaben) {
  return typeof guthaben === "number" && Number.isFinite(guthaben) && guthaben >= 0 ? { flatVorher: guthaben } : {};
}
function PaketKaufDialog({ caseId, full_chars, available_chars, missing_chars, availableIncludesDocumentFlat = true, onRefresh, onClose, verbuchungPending, ...props }) {
  const adapter = useKaufDialogAdapter();
  const simulation = useKaufSimulation();
  const setSimulation = useKaufSimulationSetter();
  const cached = useFallDocumentFlatStatus(caseId);
  const { setStatus, refreshCase } = useKaufBestandActions();
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(!!caseId);
  const [loadError, setLoadError] = useState("");
  const testModus = adapter.bestand.simuliert || Object.keys(simulation).length > 0;
  const simulatedFlat = hasDocumentFlatSimulation(simulation);
  const request = adapter.request;
  useEffect(() => {
    if (!caseId || simulatedFlat) {
      setLoading(false);
      setLoadError("");
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");
    requestDocumentFlatStatus(request, caseId).then((status) => {
      if (!controller.signal.aborted) setStatus(caseId, status);
    }).catch(() => {
      if (!controller.signal.aborted) setLoadError("Dein aktueller Zeichenstand konnte nicht geladen werden. Vorl\xE4ufig wird der Listenstand verwendet.");
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [caseId, retry, setStatus, simulatedFlat, request]);
  const docFlat = caseId ? cached : {
    aktiv: false,
    ausgeschoepft: false,
    guthaben: adapter.bestand.documentFlatGuthaben,
    kannAktivieren: false
  };
  const refresh = async () => {
    await adapter.refreshSession();
    await onRefresh?.();
  };
  const refreshAfterActivation = async () => {
    await Promise.allSettled([
      Promise.resolve().then(refresh),
      Promise.resolve().then(() => caseId ? refreshCase?.(caseId) : void 0),
      Promise.resolve().then(() => caseId ? adapter.onDocumentFlatActivated?.(caseId) : void 0)
    ]);
  };
  const activate = async () => {
    if (!caseId) throw new Error("Document-Flat konnte nicht aktiviert werden. Du kannst sie stattdessen kaufen.");
    try {
      let schonAktiv = false;
      if (testModus) {
        const next = simulateDocumentFlatActivation(simulation, docFlat.guthaben ?? 0);
        const zeichen2 = EINMAL_ANGEBOTE.find((a) => a.id === "document-flat")?.zeichen ?? 0;
        setSimulation(next);
        setStatus(caseId, { aktiv: true, ausgeschoepft: false, zeichen_gesamt: zeichen2, zeichen_verbraucht: 0, zeichen_uebrig: zeichen2, guthaben: next.dfGuthaben ?? 0, kann_aktivieren: false });
      } else {
        const result = await requestDocumentFlatActivation(request, caseId);
        setStatus(caseId, result.status);
        schonAktiv = result.schon_aktiv;
      }
      clearPendingDocFlat(caseId);
      void refreshAfterActivation();
      try {
        adapter.tracking?.("document_flat_activated", { caseId });
      } catch {
      }
      return { schonAktiv };
    } catch (error) {
      if (insufficient(error)) throw new Error("Kein Document-Flat-Guthaben vorhanden. Du kannst die Document-Flat stattdessen kaufen.");
      throw new Error("Document-Flat konnte nicht aktiviert werden. Bitte versuche es erneut oder kaufe die Document-Flat.");
    }
  };
  return /* @__PURE__ */ jsx(
    KaufDialog,
    {
      ...props,
      bedarf: full_chars,
      verfuegbar: available_chars,
      missingChars: missing_chars,
      rueckkehr: (adapter.rueckkehrUrl ?? ((aktion) => rueckkehrUrl(void 0, aktion, caseId)))(props.mode || (typeof props.aktion === "string" ? props.aktion : props.aktion.name)),
      availableIncludesDocumentFlat,
      aktuellerTarif: adapter.bestand.aktuellerTarif,
      docFlat,
      documentFlatProduktId: adapter.bestand.documentFlatProduktId,
      documentFlatLoading: loading,
      documentFlatError: loadError || void 0,
      onRetryDocumentFlat: () => setRetry((v) => v + 1),
      onActivateDocumentFlat: caseId ? activate : void 0,
      shopOrigin: adapter.shopOrigin,
      preiseUrl: adapter.preiseUrl,
      onRefresh: refresh,
      verbuchungPending,
      onPurchaseStarted: (url, option2) => {
        try {
          const aktionId = readPendingAktion()?.aktion || (typeof props.mode === "string" ? props.mode : void 0);
          if (aktionId) {
            writePendingAktion({
              ...readPendingAktion(),
              aktion: aktionId,
              ...caseId ? { caseId } : {},
              ...optionEnthaeltDocumentFlat(option2) ? { docFlat: true, ...flatVorherFelder(docFlat.guthaben ?? adapter.bestand.documentFlatGuthaben) } : {}
            });
          }
          adapter.onPurchaseStarted?.(url, option2);
          writeKaufStandSnapshot({
            aktion: aktionId,
            stand: kaufStandAusBestand(adapter.bestand)
          });
          adapter.tracking?.("purchase_started", { caseId });
        } catch {
        }
      },
      onClose: () => {
        try {
          adapter.onClose?.();
        } finally {
          onClose();
        }
      }
    }
  );
}
var KAUF_VERBUCHUNG_TOAST_ID = "kauf-verbuchung";
var KAUF_VERBUCHUNG_TIMEOUT_HINT = "Falls der Kauf noch nicht sichtbar ist, tippe auf \xABZeichen aktualisieren\xBB.";
var KAUF_VERBUCHUNG_ABGESCHLOSSEN = "Kauf abgeschlossen. Dein Guthaben ist aktualisiert.";
function registerKaufVerbuchungQuoteResolved(handler) {
}
function showKaufVerbuchungLoading() {
  toast.loading(KAUF_VERBUCHUNG_HINWEIS, { id: KAUF_VERBUCHUNG_TOAST_ID });
}
function showKaufVerbuchungBooked() {
  toast.success("Guthaben aktualisiert. Du kannst die Aktion jetzt starten.", { id: KAUF_VERBUCHUNG_TOAST_ID });
}
function showKaufVerbuchungAbgeschlossen() {
  toast.success(KAUF_VERBUCHUNG_ABGESCHLOSSEN, { id: KAUF_VERBUCHUNG_TOAST_ID });
}
function showKaufVerbuchungTimeoutHint() {
  toast.dismiss(KAUF_VERBUCHUNG_TOAST_ID);
  toast.message(KAUF_VERBUCHUNG_TIMEOUT_HINT, { id: KAUF_VERBUCHUNG_TOAST_ID, duration: Infinity });
}
async function evaluateDocumentFlatAngebot(opts) {
  const pending = readPendingAktion();
  const storageKey = keys().kaufStorage;
  const bereitsAngebotenTs = readFlatAngebotHandledTs(storageKey);
  let stand;
  try {
    stand = kaufStandAusRefresh(await opts.adapter.refreshSession());
  } catch {
    stand = kaufStandAusBestand(opts.adapter.bestand);
  }
  const guthaben = stand.documentFlatGuthaben ?? opts.adapter.bestand.documentFlatGuthaben ?? 0;
  const caseId = validCaseId(pending?.caseId);
  if (!caseId) return null;
  let caseStatus;
  try {
    caseStatus = await requestDocumentFlatStatus(opts.adapter.request, caseId);
  } catch {
    return null;
  }
  if (caseStatus.aktiv) {
    clearPendingDocFlat(caseId);
    if (opts.showAlreadyActiveToast !== false) {
      try {
        toast.success("Document-Flat ist auf diesem Auftrag bereits aktiv");
      } catch {
      }
    }
    if (opts.noticeTs !== void 0) persistFlatAngebotHandledTs(storageKey, opts.noticeTs);
    return null;
  }
  const angebot = pruefeDocumentFlatAngebot({
    verbuchungBooked: true,
    flatPopup: opts.adapter.flatPopup,
    pending,
    caseStatus,
    guthabenNachKauf: guthaben,
    baseline: opts.baseline,
    noticeTs: opts.noticeTs,
    bereitsAngebotenTs
  });
  if (angebot) persistFlatAngebotHandledTs(storageKey, angebot.noticeTs);
  return angebot;
}

// src/kaufdialog/useKaufRueckkehr.ts
var KAUF_RUECKKEHR_NOTICE_MAX_AGE_MS = 10 * 60 * 1e3;
var KAUF_VERBUCHUNG_POST_TIMEOUT_MS = 2 * 60 * 1e3;
var FLAT_ANGEBOT_POLL_MAX_MS = 3 * 60 * 1e3;
var FLAT_FALL_POLL_MAX_MS = 60 * 1e3;
function handledNoticeTsKey() {
  return `${keys().kaufStorage}:handled-ts`;
}
function readHandledNoticeTs() {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.sessionStorage.getItem(handledNoticeTsKey());
    if (!raw) return 0;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}
function persistHandledNoticeTs(ts) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(handledNoticeTsKey(), String(ts));
  } catch {
  }
}
function baselineFromAdapter(adapter) {
  return kaufStandAusBestand(adapter?.bestand);
}
function useKaufRueckkehr(opts) {
  const adapter = useOptionalKaufDialogAdapter();
  const adapterRef = useRef(adapter);
  adapterRef.current = adapter;
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const urlReturnAktion = useRef(void 0);
  const needsUrlResume = useRef(false);
  const lastNoticeTs = useRef(readHandledNoticeTs());
  const pendingNoticeTs = useRef(void 0);
  const pollRef = useRef(null);
  const [aktion, setAktion] = useState(() => readPendingAktion()?.aktion);
  const [verbuchung, setVerbuchung] = useState("idle");
  const [flatAngebot, setFlatAngebot] = useState(null);
  useEffect(() => {
    return () => registerKaufVerbuchungQuoteResolved();
  }, []);
  useEffect(() => {
    const toastOn = () => optsRef.current?.showToast !== false;
    const clearUrlResume = () => {
      needsUrlResume.current = false;
      urlReturnAktion.current = void 0;
    };
    const markNoticeHandled = () => {
      const ts = pendingNoticeTs.current;
      if (ts === void 0) return;
      lastNoticeTs.current = ts;
      persistHandledNoticeTs(ts);
      pendingNoticeTs.current = void 0;
    };
    const nachgebuchtFlatAngebot = (baseline, noticeTs) => {
      const adapterNow = adapterRef.current;
      if (!adapterNow?.flatPopup) return;
      void evaluateDocumentFlatAngebot({ adapter: adapterNow, baseline, noticeTs }).then((angebot) => {
        if (angebot) setFlatAngebot(angebot);
      }).catch(() => {
      });
    };
    const booked = (action, ctx) => {
      clearUrlResume();
      markNoticeHandled();
      setVerbuchung("booked");
      markPendingAktionResume(action);
      clearKaufStandSnapshot();
      if (toastOn()) showKaufVerbuchungBooked();
      if (ctx) nachgebuchtFlatAngebot(ctx.baseline, ctx.noticeTs ?? pendingNoticeTs.current);
    };
    const bookedNeutral = (action, ctx) => {
      clearUrlResume();
      markNoticeHandled();
      setVerbuchung("booked");
      markPendingAktionResume(action);
      clearKaufStandSnapshot();
      if (toastOn()) showKaufVerbuchungAbgeschlossen();
      if (ctx) nachgebuchtFlatAngebot(ctx.baseline, ctx.noticeTs ?? pendingNoticeTs.current);
    };
    const pollFlatAngebot = (controller, baseline, noticeTs) => {
      const adapterNow = adapterRef.current;
      if (!adapterNow?.flatPopup || !readPendingAktion()?.docFlat) return;
      void (async () => {
        const started = Date.now();
        while (!controller.signal.aborted && Date.now() - started < FLAT_ANGEBOT_POLL_MAX_MS) {
          const current2 = adapterRef.current;
          if (!current2 || !readPendingAktion()?.docFlat) return;
          try {
            const angebot = await evaluateDocumentFlatAngebot({ adapter: current2, baseline, noticeTs, showAlreadyActiveToast: false });
            if (controller.signal.aborted) return;
            if (angebot) {
              setFlatAngebot(angebot);
              return;
            }
          } catch {
          }
          await new Promise((resolve) => {
            const timer = window.setTimeout(resolve, KAUF_VERBUCHUNG_INTERVAL_MS);
            controller.signal.addEventListener("abort", () => {
              window.clearTimeout(timer);
              resolve();
            }, { once: true });
          });
        }
      })();
    };
    const apply = (action, noticeTs) => {
      if (noticeTs !== void 0) {
        if (noticeTs <= lastNoticeTs.current) return;
        if (noticeTs === pendingNoticeTs.current) return;
        pendingNoticeTs.current = noticeTs;
      }
      setAktion(action || readPendingAktion()?.aktion);
      optsRef.current?.onRueckkehr?.(action);
      pollRef.current?.abort();
      const controller = new AbortController();
      pollRef.current = controller;
      const baseline = resolveKaufRueckkehrBaseline(baselineFromAdapter(adapterRef.current), action);
      const bookedCtx = () => ({ baseline, noticeTs: pendingNoticeTs.current });
      pollFlatAngebot(controller, baseline, noticeTs ?? pendingNoticeTs.current);
      setVerbuchung("pending");
      if (toastOn()) showKaufVerbuchungLoading();
      const refresh = () => adapterRef.current?.refreshSession();
      const sleep = (ms) => new Promise((resolve) => {
        const timer = window.setTimeout(resolve, ms);
        controller.signal.addEventListener("abort", () => {
          window.clearTimeout(timer);
          resolve();
        }, { once: true });
      });
      const readStand = async () => {
        try {
          return kaufStandAusRefresh(await refresh());
        } catch {
          return {};
        }
      };
      if (!kaufStandGeladen(baseline)) {
        void (async () => {
          if (!adapterRef.current?.refreshSession) {
            bookedNeutral(action, bookedCtx());
            return;
          }
          const started = Date.now();
          let stand = await readStand();
          while (!kaufStandGeladen(stand) && !controller.signal.aborted && Date.now() - started < KAUF_VERBUCHUNG_TIMEOUT_MS) {
            await sleep(KAUF_VERBUCHUNG_INTERVAL_MS);
            if (controller.signal.aborted) return;
            stand = await readStand();
          }
          if (controller.signal.aborted) return;
          bookedNeutral(action, bookedCtx());
        })();
        return;
      }
      void pollKaufVerbuchung({
        refresh,
        baseline,
        signal: controller.signal
      }).then(async (result) => {
        if (controller.signal.aborted) return;
        if (result === "booked") {
          booked(action, bookedCtx());
          return;
        }
        if (result === "unknown") {
          bookedNeutral(action, bookedCtx());
          return;
        }
        setVerbuchung("timeout");
        if (toastOn()) showKaufVerbuchungTimeoutHint();
        markNoticeHandled();
        const postTimeoutStarted = Date.now();
        while (!controller.signal.aborted && Date.now() - postTimeoutStarted < KAUF_VERBUCHUNG_POST_TIMEOUT_MS) {
          await sleep(KAUF_VERBUCHUNG_INTERVAL_MS);
          if (controller.signal.aborted) return;
          if (kaufStandGeaendert(baseline, await readStand())) {
            booked(action, bookedCtx());
            return;
          }
        }
      }).catch(() => {
        if (controller.signal.aborted) return;
        bookedNeutral(action, bookedCtx());
      });
    };
    const url = new URL(window.location.href);
    if (url.searchParams.get("sgo_kauf") === "1" && url.pathname !== "/kauf-rueckkehr") {
      const action = url.searchParams.get("sgo_aktion") || readPendingAktion()?.aktion;
      url.searchParams.delete("sgo_kauf");
      url.searchParams.delete("sgo_aktion");
      window.history.replaceState(window.history.state, "", url.href);
      urlReturnAktion.current = action;
      needsUrlResume.current = true;
      apply(action);
    } else if (needsUrlResume.current && urlReturnAktion.current) {
      needsUrlResume.current = false;
      apply(urlReturnAktion.current);
    }
    const onNotice = (notice) => apply(notice.aktion || readPendingAktion()?.aktion, notice.ts);
    const tryStoredNotice = () => {
      try {
        const raw = window.localStorage.getItem(keys().kaufStorage);
        if (!raw) return;
        const notice = parseKaufRueckkehrNotice(JSON.parse(raw));
        if (!notice) return;
        const age = Date.now() - notice.ts;
        if (age < 0 || age > KAUF_RUECKKEHR_NOTICE_MAX_AGE_MS) return;
        if (notice.ts <= lastNoticeTs.current) return;
        if (notice.ts === pendingNoticeTs.current) return;
        apply(notice.aktion || readPendingAktion()?.aktion, notice.ts);
      } catch {
      }
    };
    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      tryStoredNotice();
    };
    const onFocus = () => tryStoredNotice();
    window.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onFocus);
    const unsubscribe = subscribeKaufRueckkehr(onNotice);
    tryStoredNotice();
    return () => {
      pollRef.current?.abort();
      pendingNoticeTs.current = void 0;
      unsubscribe();
      window.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onFocus);
    };
  }, []);
  return { aktion, verbuchung, flatAngebot, dismissFlatAngebot: () => setFlatAngebot(null) };
}
function useDocumentFlatAngebotForCase(caseId) {
  const adapter = useOptionalKaufDialogAdapter();
  const adapterRef = useRef(adapter);
  adapterRef.current = adapter;
  const [flatAngebot, setFlatAngebot] = useState(null);
  const bereit = Boolean(adapter?.flatPopup);
  useEffect(() => {
    if (!caseId || !bereit) return;
    const pending = readPendingAktion();
    if (!pending?.docFlat) return;
    if (validCaseId(pending.caseId) !== validCaseId(caseId)) return;
    const controller = new AbortController();
    void (async () => {
      const started = Date.now();
      while (!controller.signal.aborted && Date.now() - started < FLAT_FALL_POLL_MAX_MS) {
        const current2 = adapterRef.current;
        if (!current2 || !readPendingAktion()?.docFlat) return;
        try {
          const angebot = await evaluateDocumentFlatAngebot({
            adapter: current2,
            baseline: kaufStandAusBestand(current2.bestand),
            noticeTs: pending.ts,
            showAlreadyActiveToast: false
          });
          if (controller.signal.aborted) return;
          if (angebot) {
            setFlatAngebot(angebot);
            return;
          }
        } catch {
        }
        await new Promise((resolve) => {
          const timer = window.setTimeout(resolve, KAUF_VERBUCHUNG_INTERVAL_MS);
          controller.signal.addEventListener("abort", () => {
            window.clearTimeout(timer);
            resolve();
          }, { once: true });
        });
      }
    })();
    return () => controller.abort();
  }, [bereit, caseId]);
  return { flatAngebot, dismissFlatAngebot: () => setFlatAngebot(null) };
}
var zahl4 = (n) => Math.round(n).toLocaleString("de-DE");
function insufficient402(error) {
  return !!error && typeof error === "object" && "status" in error && error.status === 402 && "code" in error && error.code === DOC_FLAT_INSUFFICIENT_CODE;
}
function DocumentFlatAktivierenDialog({
  open,
  onOpenChange,
  caseId,
  mode,
  guthaben = 0,
  mehrereImGuthaben = false,
  onActivate,
  onAfterActivate,
  onSpaeter
}) {
  const busyRef = useRef(false);
  const [activating, setActivating] = useState(false);
  const [error, setError] = useState("");
  const nachKauf = mode === "nach-kauf";
  const spaeter = () => {
    clearPendingDocFlat(caseId);
    onOpenChange(false);
    onSpaeter?.();
    toast.message("Du kannst sie sp\xE4ter im Auftrag aktivieren");
  };
  const activate = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setActivating(true);
    setError("");
    try {
      const result = await onActivate();
      const schonAktiv = result && typeof result === "object" && "schonAktiv" in result && result.schonAktiv === true;
      clearPendingDocFlat(caseId);
      onOpenChange(false);
      if (schonAktiv) {
        toast.success("Document-Flat ist auf diesem Auftrag bereits aktiv");
      } else {
        toast.success("Document-Flat wurde f\xFCr diesen Auftrag aktiviert");
      }
      void onAfterActivate?.();
    } catch (err) {
      if (insufficient402(err)) {
        setError("Kein Document-Flat-Guthaben vorhanden. Die Flat bleibt unzugeordnet in deinem Guthaben, bis du sie im Auftrag aktivierst.");
      } else {
        setError(err instanceof Error && err.message ? err.message : "Document-Flat konnte nicht aktiviert werden. Bitte versuche es erneut.");
      }
    } finally {
      busyRef.current = false;
      setActivating(false);
    }
  };
  return /* @__PURE__ */ jsx(Dialog, { open, onOpenChange: (next) => {
    if (!activating) onOpenChange(next);
  }, children: /* @__PURE__ */ jsxs(DialogContent, { className: "max-w-lg rounded-sm", "data-testid": "document-flat-aktivieren-dialog", children: [
    /* @__PURE__ */ jsxs(DialogHeader, { children: [
      /* @__PURE__ */ jsx(DialogTitle, { children: "Document-Flat jetzt auf diesem Auftrag aktivieren?" }),
      /* @__PURE__ */ jsx(DialogDescription, { asChild: true, children: /* @__PURE__ */ jsxs("div", { className: "grid gap-2 text-sm text-foreground", children: [
        nachKauf && /* @__PURE__ */ jsx("p", { children: "Nach deinem Kauf kannst du eine Document-Flat aus deinem Guthaben diesem Auftrag zuweisen." }),
        /* @__PURE__ */ jsxs("p", { children: [
          "Gilt nur f\xFCr genau diesen Auftrag (",
          caseId,
          "). Es wird eine Document-Flat aus deinem Guthaben verbraucht \u2013 nichts wird gekauft und keine Aktion wird gestartet."
        ] }),
        guthaben > 0 && /* @__PURE__ */ jsxs("p", { className: "tabular-nums", children: [
          "Verf\xFCgbares Guthaben: ",
          zahl4(guthaben),
          " Document-Flat",
          guthaben === 1 ? "" : "s",
          "."
        ] }),
        mehrereImGuthaben && nachKauf && /* @__PURE__ */ jsx("p", { className: "text-muted-foreground", children: "Es wird nur eine Flat aktiviert; das restliche Guthaben kannst du sp\xE4ter anderen Auftr\xE4gen zuweisen." })
      ] }) })
    ] }),
    error && /* @__PURE__ */ jsx("p", { role: "alert", className: "rounded-sm border border-destructive bg-destructive/10 p-3 text-sm text-destructive", children: error }),
    /* @__PURE__ */ jsxs(DialogFooter, { className: "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", children: [
      /* @__PURE__ */ jsx(Button, { type: "button", variant: "outline", className: "rounded-sm", disabled: activating, onClick: spaeter, children: "Sp\xE4ter" }),
      /* @__PURE__ */ jsxs(Button, { type: "button", className: "rounded-sm", disabled: activating, "aria-busy": activating, onClick: () => void activate(), children: [
        activating && /* @__PURE__ */ jsx(Loader2, { className: "size-4 animate-spin", "aria-hidden": "true" }),
        activating ? "Wird aktiviert \u2026" : "Jetzt aktivieren"
      ] })
    ] })
  ] }) });
}
function kaufRueckkehrFallId() {
  return caseIdFromUrl();
}
function caseIdFromUrl() {
  if (typeof window === "undefined") return void 0;
  try {
    const params = new URL(window.location.href).searchParams;
    return validCaseId(params.get("sgo_case")) ?? validCaseId(readPendingAktion()?.caseId);
  } catch {
    return validCaseId(readPendingAktion()?.caseId);
  }
}
function aktionFromUrl() {
  if (typeof window === "undefined") return void 0;
  try {
    const params = new URL(window.location.href).searchParams;
    return params.get("sgo_aktion")?.trim() || readPendingAktion()?.aktion;
  } catch {
    return readPendingAktion()?.aktion;
  }
}
function KaufRueckkehrPage({ auftragHref }) {
  const [tabOffen, setTabOffen] = useState(false);
  const [caseId, setCaseId] = useState();
  const [zielHref, setZielHref] = useState();
  useEffect(() => {
    const aktion = aktionFromUrl();
    const fall = caseIdFromUrl();
    setCaseId(fall);
    announceKaufRueckkehr(aktion);
    const closed = closeCheckoutTab();
    setTabOffen(!closed);
    if (!closed && fall && auftragHref) {
      try {
        setZielHref(auftragHref(fall));
      } catch {
      }
    }
  }, [auftragHref]);
  if (!tabOffen) {
    return /* @__PURE__ */ jsx("p", { role: "status", className: "p-6 text-sm text-muted-foreground", children: "Du wirst zur\xFCck zur App geleitet \u2026" });
  }
  return /* @__PURE__ */ jsxs("div", { className: "flex min-h-[40vh] flex-col items-center justify-center gap-4 p-6 text-center", children: [
    /* @__PURE__ */ jsx("p", { className: "text-sm text-foreground", children: "Der Kauf ist verbucht. Du kannst diesen Tab schlie\xDFen oder direkt zum Auftrag zur\xFCckkehren." }),
    zielHref && caseId ? /* @__PURE__ */ jsx(Button, { asChild: true, className: "rounded-sm", children: /* @__PURE__ */ jsx("a", { href: zielHref, children: "Zur\xFCck zum Auftrag" }) }) : caseId ? /* @__PURE__ */ jsxs("p", { className: "text-xs text-muted-foreground", children: [
      "Auftrag ",
      caseId,
      " \u2013 \xF6ffne die App im anderen Tab."
    ] }) : null
  ] });
}

// src/consent/origins.ts
var DEFAULT_TRUSTED_ORIGINS = [];
function originSet(extra = []) {
  const set = /* @__PURE__ */ new Set();
  for (const raw of [...DEFAULT_TRUSTED_ORIGINS, ...consentOrigins(), ...extra]) {
    try {
      set.add(new URL(raw).origin);
    } catch {
    }
  }
  if (typeof window !== "undefined") {
    try {
      set.add(window.location.origin);
    } catch {
    }
  }
  return set;
}
function istVertrauensOrigin(origin, extra = []) {
  if (!origin) return false;
  return originSet(extra).has(origin);
}
function empfaengerOrigin(target, kind) {
  if (!target) return "";
  try {
    const origin = target.location?.origin;
    if (origin) return origin;
  } catch {
  }
  if (typeof window === "undefined") return "";
  if (kind === "parent") {
    try {
      const ancestor = location.ancestorOrigins?.[0];
      if (ancestor) return ancestor;
    } catch {
    }
  }
  try {
    if (document.referrer) return new URL(document.referrer).origin;
  } catch {
  }
  return "";
}
function postMessageAnVertrauensOrigins(target, payload, extra = [], kind = "parent") {
  if (!target || typeof target.postMessage !== "function") return;
  const origin = empfaengerOrigin(target, kind);
  if (!istVertrauensOrigin(origin, extra)) return;
  try {
    target.postMessage(payload, origin);
  } catch {
  }
}

// src/consent/storage.ts
var CONSENT_VERSION = 1;
var STORAGE_KEY = DEFAULT_STORAGE_KEYS.consent;
var CONSENT_EVENT = DEFAULT_STORAGE_KEYS.consentEvent;
var CONSENT_OPEN_EVENT = DEFAULT_STORAGE_KEYS.consentOpenEvent;
DEFAULT_STORAGE_KEYS.matomoOptout;
DEFAULT_STORAGE_KEYS.matomoOptoutEvent;
DEFAULT_STORAGE_KEYS.consentMessageType;
DEFAULT_STORAGE_KEYS.consentQuery;
var LEGACY_CONSENT_QUERY = "matomo_consent";
var LEGACY_CONSENT_KEY = "matomo_consent";
var LEGACY_CONSENT_COOKIE = "matomo_consent";
var CMPLZ_MAX_AGE = 31536e3;
function k() {
  return keys();
}
function privacySignal() {
  if (typeof navigator === "undefined") return false;
  const n = navigator;
  return n.globalPrivacyControl === true || n.doNotTrack === "1" || n.msDoNotTrack === "1";
}
function matomoWidersprochen() {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(k().matomoOptout) === "1";
  } catch {
    return false;
  }
}
function leseCookie(name) {
  if (typeof document === "undefined") return null;
  const treffer = String(document.cookie || "").split(";").map((t) => t.trim()).find((t) => t.startsWith(`${name}=`));
  return treffer ? decodeURIComponent(treffer.slice(name.length + 1)) : null;
}
function cookieDomainAttribut() {
  const domain = cookieDomain();
  if (!domain) return "";
  return `; domain=${domain}`;
}
function setzeCookie(name, wert, maxAge = CMPLZ_MAX_AGE) {
  if (typeof document === "undefined") return;
  const secure = typeof window !== "undefined" && window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${wert}; path=/; max-age=${maxAge}; SameSite=Lax${secure}${cookieDomainAttribut()}`;
}
function loescheMatomoCookies() {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  const namen = String(document.cookie || "").split(";").map((t) => t.trim()).filter((t) => t.includes("=")).map((t) => t.slice(0, t.indexOf("="))).filter((n) => n.startsWith("_pk_") || n.startsWith("mtm_"));
  const teile = window.location.hostname.split(".");
  const domains = [""];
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
  }
}
function schreibeComplianzCookies(auswahl) {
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
  }
}
function ladeLokal() {
  if (typeof window === "undefined") return null;
  try {
    const roh = window.localStorage.getItem(k().consent);
    if (!roh) return null;
    const daten = JSON.parse(roh);
    if (typeof daten !== "object" || daten === null) return null;
    if (daten.version !== CONSENT_VERSION) return null;
    return {
      statistik: Boolean(daten.statistik),
      marketing: Boolean(daten.marketing),
      zeitpunkt: typeof daten.zeitpunkt === "string" ? daten.zeitpunkt : (/* @__PURE__ */ new Date()).toISOString(),
      version: CONSENT_VERSION
    };
  } catch {
    return null;
  }
}
function ladeComplianz() {
  if (leseCookie("cmplz_banner-status") !== "dismissed") return null;
  const statistik = leseCookie("cmplz_statistics") === "allow";
  const marketing = leseCookie("cmplz_marketing") === "allow";
  setzeMigrationsMarker();
  const lokal = ladeLokal();
  if (lokal && lokal.statistik === statistik && lokal.marketing === marketing) return lokal;
  const state = {
    statistik,
    marketing,
    zeitpunkt: (/* @__PURE__ */ new Date()).toISOString(),
    version: CONSENT_VERSION
  };
  try {
    window.localStorage.setItem(k().consent, JSON.stringify(state));
  } catch {
  }
  return state;
}
function ladeLegacy() {
  const cookie = leseCookie(LEGACY_CONSENT_COOKIE);
  if (cookie === "1" || cookie === "0") {
    return {
      statistik: cookie === "1",
      marketing: false,
      zeitpunkt: (/* @__PURE__ */ new Date()).toISOString(),
      version: CONSENT_VERSION
    };
  }
  if (typeof window === "undefined") return null;
  try {
    const v = window.localStorage.getItem(LEGACY_CONSENT_KEY);
    if (v === "1" || v === "0") {
      return {
        statistik: v === "1",
        marketing: false,
        zeitpunkt: (/* @__PURE__ */ new Date()).toISOString(),
        version: CONSENT_VERSION
      };
    }
  } catch {
  }
  return null;
}
function parseConsentQuery(search) {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const raw = params.get(k().consentQuery) ?? params.get(LEGACY_CONSENT_QUERY);
  if (!raw) return null;
  if (raw === "1" || raw === "allow") {
    return { statistik: true, marketing: false, zeitpunkt: (/* @__PURE__ */ new Date()).toISOString(), version: CONSENT_VERSION };
  }
  if (raw === "0" || raw === "deny") {
    return { statistik: false, marketing: false, zeitpunkt: (/* @__PURE__ */ new Date()).toISOString(), version: CONSENT_VERSION };
  }
  try {
    const daten = JSON.parse(raw);
    if (typeof daten !== "object" || daten === null) return null;
    return {
      statistik: Boolean(daten.statistik),
      marketing: Boolean(daten.marketing),
      zeitpunkt: typeof daten.zeitpunkt === "string" ? daten.zeitpunkt : (/* @__PURE__ */ new Date()).toISOString(),
      version: CONSENT_VERSION
    };
  } catch {
    return null;
  }
}
function consentQueryValue(state) {
  return state.statistik ? "1" : "0";
}
function withConsentQuery(href, state) {
  const current2 = state ?? (typeof window !== "undefined" ? ladeConsent() : null);
  if (!current2) return href;
  try {
    const u = new URL(href, typeof window !== "undefined" ? window.location.origin : "https://example.invalid");
    u.searchParams.set(k().consentQuery, consentQueryValue(current2));
    if (current2.statistik) u.searchParams.set(LEGACY_CONSENT_QUERY, "1");
    return u.toString();
  } catch {
    return href;
  }
}
function consumeConsentQuery() {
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
  }
  return found;
}
function persistLocal(state) {
  try {
    window.localStorage.setItem(k().consent, JSON.stringify(state));
    window.localStorage.setItem(LEGACY_CONSENT_KEY, state.statistik ? "1" : "0");
  } catch {
  }
}
function ladeConsent() {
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
  }
  if (migriert) {
    try {
      window.localStorage.removeItem(k().consent);
    } catch {
    }
    return null;
  }
  if (leseCookie("cmplz_statistics") !== null || leseCookie("cmplz_marketing") !== null) return null;
  const lokal = ladeLokal() ?? ladeLegacy();
  if (lokal) schreibeComplianzCookies(lokal);
  return lokal;
}
function speichereConsent(auswahl, trustedOrigins = []) {
  const state = {
    statistik: auswahl.statistik,
    marketing: auswahl.marketing === true,
    zeitpunkt: (/* @__PURE__ */ new Date()).toISOString(),
    version: CONSENT_VERSION
  };
  if (typeof window !== "undefined") {
    persistLocal(state);
    schreibeComplianzCookies(state);
    if (!state.statistik) loescheMatomoCookies();
    try {
      window.dispatchEvent(new Event(k().consentEvent));
    } catch {
    }
    sendeConsentMessage(state, trustedOrigins);
  }
  return state;
}
function readConsent() {
  if (privacySignal()) return "0";
  const state = typeof window !== "undefined" ? ladeConsent() : null;
  if (!state) return null;
  return state.statistik ? "1" : "0";
}
function writeConsent(v) {
  speichereConsent({ statistik: v === "1", marketing: false });
}
function sendeConsentMessage(state, trustedOrigins = []) {
  if (typeof window === "undefined") return;
  const payload = { type: k().consentMessageType, consent: state };
  const extra = trustedOrigins;
  postMessageAnVertrauensOrigins(window.parent !== window ? window.parent : null, payload, extra, "parent");
  postMessageAnVertrauensOrigins(window.opener, payload, extra, "opener");
}
function istConsentMessage(data) {
  if (!data || typeof data !== "object") return false;
  const msg = data;
  if (msg.type !== k().consentMessageType || !msg.consent || typeof msg.consent !== "object") return false;
  return typeof msg.consent.statistik === "boolean";
}
function consentAusMessage(data) {
  if (!istConsentMessage(data)) return null;
  return {
    statistik: Boolean(data.consent.statistik),
    marketing: Boolean(data.consent.marketing),
    zeitpunkt: typeof data.consent.zeitpunkt === "string" ? data.consent.zeitpunkt : (/* @__PURE__ */ new Date()).toISOString(),
    version: CONSENT_VERSION
  };
}

// src/consent/matomo.ts
var loaded = false;
var cookiesEnabled = false;
DEFAULT_STORAGE_KEYS.matomoTestQuery;
DEFAULT_STORAGE_KEYS.matomoTest;
function push(...args) {
  if (typeof window === "undefined") return;
  const paq = window._paq = window._paq || [];
  paq.push(args);
}
function defaultSkipHosts(hostname) {
  const extra = skipHosts();
  if (extra) return extra(hostname);
  return false;
}
function searchParam(name) {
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
function rememberMatomoTestQuery() {
  if (typeof window === "undefined") return;
  if (searchParam(keys().matomoTestQuery) !== "1") return;
  try {
    window.sessionStorage?.setItem(keys().matomoTest, "1");
  } catch {
  }
}
function isMatomoTestEnabled() {
  if (typeof window === "undefined") return false;
  if (searchParam(keys().matomoTestQuery) === "1") return true;
  try {
    if (window.sessionStorage?.getItem(keys().matomoTest) === "1") return true;
    if (window.localStorage?.getItem(keys().matomoTest) === "1") return true;
  } catch {
  }
  return false;
}
function trackingAllowed(optsEnabled) {
  if (optsEnabled === true) return true;
  if (optsEnabled === false) return false;
  if (consentEnabled()) return true;
  return isMatomoTestEnabled();
}
function cookieDomain2(cfg) {
  if (cfg?.cookie_domain) return cfg.cookie_domain;
  const domains = cookieDomains();
  if (domains.length === 1) return domains[0];
  return void 0;
}
function resolveMatomoEndpoints(cfg) {
  const base = cfg?.url || matomoUrl() || "";
  const script = cfg?.script_url || (base ? `${base.replace(/\/$/, "")}/matomo.js` : "");
  const tracker = cfg?.tracker_url || (base ? `${base.replace(/\/$/, "")}/matomo.php` : "");
  const site = String(cfg?.site_id ?? matomoSiteId() ?? "");
  return { script, tracker, site };
}
function applyIdentity(consent, userId) {
  if (!consent || matomoWidersprochen() || privacySignal()) {
    push("resetUserId");
    return;
  }
  const id = userId?.trim();
  if (id) {
    push("setUserId", id);
  } else {
    push("resetUserId");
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
function loadMatomo(cfg, userId, skipHosts2 = defaultSkipHosts, enabled) {
  if (typeof window === "undefined") return;
  rememberMatomoTestQuery();
  if (!trackingAllowed(enabled)) return;
  if (skipHosts2(window.location.hostname)) return;
  const { script, tracker, site } = resolveMatomoEndpoints(cfg);
  if (!script || !tracker || !site) return;
  const consent = ladeConsent()?.statistik === true && !privacySignal() && !matomoWidersprochen();
  if (loaded) {
    if (consent && !cookiesEnabled) enableCookies();
    if (!consent && cookiesEnabled) disableCookiesNow();
    applyIdentity(consent, userId);
    return;
  }
  loaded = true;
  const domains = cfg?.domains || [...cookieDomains()];
  push("requireCookieConsent");
  push("disableCookies");
  push("HeatmapSessionRecording::disable");
  const domain = cookieDomain2(cfg);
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
function applyTrackingConsent(opts = {}) {
  const inbound = consumeConsentQuery();
  if (inbound) speichereConsent(inbound, opts.trustedOrigins ?? []);
  loadMatomo(opts.matomo, opts.userId, opts.skipHosts ?? defaultSkipHosts, opts.enabled);
}
function trackPage(url, title) {
  if (!loaded || typeof window === "undefined" || !window._paq) return;
  push("setCustomUrl", url);
  push("setDocumentTitle", title);
  push("trackPageView");
}
function trackEvent(category, action, name = "", value) {
  if (!loaded || matomoWidersprochen()) return;
  const args = ["trackEvent", category || "Funnel", action, name];
  if (typeof value === "number" && Number.isFinite(value)) args.push(value);
  push(...args);
}
function trackFunnel(action, name = "", value) {
  trackEvent("Funnel", action, name, value);
}
function trackFunnelOnce(action, name = "", value) {
  if (typeof window === "undefined") return;
  const key = `${keys().matomoTestQuery}_${action}:${name}`;
  try {
    if (window.sessionStorage?.getItem(key)) return;
    window.sessionStorage?.setItem(key, "1");
  } catch {
  }
  trackFunnel(action, name, value);
}
function onConsentMessage(event, opts = {}) {
  if (!istVertrauensOrigin(event.origin, opts.trustedOrigins ?? [])) return;
  const state = consentAusMessage(event.data);
  if (!state) return;
  speichereConsent(state, opts.trustedOrigins ?? []);
  loadMatomo(opts.matomo, opts.userId, opts.skipHosts ?? defaultSkipHosts, opts.enabled);
}
function listenConsentMessages(opts = {}) {
  if (typeof window === "undefined") return () => {
  };
  const handler = (event) => onConsentMessage(event, opts);
  window.addEventListener("message", handler);
  const onChange = () => loadMatomo(opts.matomo, opts.userId, opts.skipHosts ?? defaultSkipHosts, opts.enabled);
  window.addEventListener(keys().consentEvent, onChange);
  return () => {
    window.removeEventListener("message", handler);
    window.removeEventListener(keys().consentEvent, onChange);
  };
}
var CONSENT_DISMISS_HOLD_MS = 450;
var CONSENT_BANNER_CLASS = "no-print pointer-events-auto fixed inset-x-3 bottom-3 z-[1000001] md:inset-x-auto md:left-5 md:bottom-5 md:max-w-md";
function ConsentBanner({
  matomo,
  userId,
  skipHosts: skipHosts2,
  trustedOrigins,
  privacyHref = "/datenschutz",
  PrivacyLink,
  onPageHref,
  sprache = "de"
}) {
  const texte = shellTexte(sprache);
  const [beforePrivacy, afterPrivacy] = texte.consentText.split("{privacy}");
  const [show, setShow] = useState(false);
  const first = useRef(true);
  const decided = useRef(false);
  const opts = {};
  if (matomo) opts.matomo = matomo;
  if (userId != null) opts.userId = userId;
  if (skipHosts2) opts.skipHosts = skipHosts2;
  if (trustedOrigins) opts.trustedOrigins = trustedOrigins;
  useEffect(() => {
    applyTrackingConsent(opts);
    return listenConsentMessages(opts);
  }, [matomo, userId, skipHosts2, trustedOrigins]);
  useEffect(() => {
    if (privacySignal()) {
      setShow(false);
      return;
    }
    setShow(ladeConsent() === null);
  }, []);
  useEffect(() => {
    const open = () => {
      decided.current = false;
      setShow(true);
    };
    window.addEventListener(keys().consentOpenEvent, open);
    return () => window.removeEventListener(keys().consentOpenEvent, open);
  }, []);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (typeof window !== "undefined") trackPage(window.location.href, document.title);
  }, [onPageHref]);
  if (!show) return null;
  const decide = (statistik) => {
    if (decided.current) return;
    decided.current = true;
    speichereConsent({ statistik, marketing: false }, trustedOrigins ?? []);
    loadMatomo(matomo, userId, skipHosts2);
    window.setTimeout(() => setShow(false), CONSENT_DISMISS_HOLD_MS);
  };
  const privacy = PrivacyLink ? /* @__PURE__ */ jsx(PrivacyLink, { href: privacyHref, children: texte.privacy }) : /* @__PURE__ */ jsx("a", { href: privacyHref, className: "text-primary-text underline underline-offset-2", children: texte.privacy });
  return /* @__PURE__ */ jsx(
    "div",
    {
      role: "dialog",
      "aria-label": texte.consentAria,
      className: CONSENT_BANNER_CLASS,
      onPointerDown: (event) => event.stopPropagation(),
      children: /* @__PURE__ */ jsxs("div", { className: "rounded-lg border border-border bg-card p-5 shadow-editorial", children: [
        /* @__PURE__ */ jsxs("p", { className: "text-sm text-muted-foreground", children: [
          beforePrivacy,
          privacy,
          afterPrivacy
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "mt-4 flex flex-wrap justify-end gap-2", children: [
          /* @__PURE__ */ jsx(
            Button,
            {
              type: "button",
              variant: "outline",
              className: "relative z-10 rounded-md",
              onClick: (event) => {
                event.preventDefault();
                event.stopPropagation();
                decide(false);
              },
              children: texte.ablehnen
            }
          ),
          /* @__PURE__ */ jsx(
            Button,
            {
              type: "button",
              className: "relative z-10 rounded-md",
              onClick: (event) => {
                event.preventDefault();
                event.stopPropagation();
                decide(true);
              },
              children: texte.akzeptieren
            }
          )
        ] })
      ] })
    }
  );
}
function trackProdukteOnce(pathname) {
  if (pathname.startsWith("/produkte")) trackFunnelOnce("view_produkte", pathname);
}

export { APP_KATALOG, APP_KATALOG_GRUPPEN, AppGlyph, AppWechseln, CONSENT_BANNER_CLASS, CONSENT_DISMISS_HOLD_MS, CONSENT_EVENT, CONSENT_OPEN_EVENT, ConsentBanner, DEFAULT_ENDPOINTS, DEFAULT_ENV_PARAM, DEFAULT_STORAGE_KEYS, DocumentFlatAktivierenDialog, FAHRPLAN_TIMEOUT_MS, FahrplanPanel, Hauptmenue, KAUF_CHANNEL, KAUF_MESSAGE_TYPE, KAUF_STORAGE_KEY, KaufBestandProvider, KaufDialog, KaufDialogProvider, KaufRueckkehrPage, KontoDropdown, LEGACY_CONSENT_COOKIE, LEGACY_CONSENT_KEY, PaketKaufDialog, SPRACH_COOKIE, SPRACH_EVENT, SPRACH_OPTIONEN, STORAGE_KEY, ShellProvider, SprachUmschalter, TANK_FEHLER_HINT, TANK_KEIN_TARIF_HINT, TANK_LEER_HINT, TarifTank, alsSprache, announceKaufRueckkehr, appDeepLink, applyKatalog, applyKatalogApps, applyKatalogToFahrplan, applyTrackingConsent, browserSprache, catalog, closeCheckoutTab, cn, createKaufDialogAdapter, defaultPreviewHost, documentFlatInput, evaluateDocumentFlatAngebot, fahrplanEtappeName, fahrplanHinweis, fahrplanPfad, fahrplanSchrittName, fahrplanZielHref, fahrplanZielName, findApp, fmtZeichen, gutachtenZuKurzText, guthabenNavHref, guthabenNavLabel, guthabenStandKurz, hatAktivenTarif, hatKontoZahlen, homepageMitSprache, homepageUrl, istAppWechselnVerfuegbar, istFahrplanVerfuegbar, kassenUrl, katalogApps, katalogEintrag, kaufBestandFromSession, kaufNavClick, kaufRueckkehrFallId, kaufRueckkehrHref, kontoKaufLabel, kontoSpracheAusSession, kontoTankTooltip, kontoTankView, ladeConsent, leseSprachCookie, loadMatomo, menueAppGruppen, menueApps, mitSgoReturn, navOrder, normalizeDocumentFlatStatus, oeffneCheckoutTab, oeffneKasse, openHomepage, optionEnthaeltDocumentFlat, organizerUploadUrl, parseFahrplan, privacySignal, pruefeDocumentFlatAngebot, readConsent, readDocumentFlatKonto, readKontoStand, readKontoTarif, resolveAppHref, resolveApps, resolveEnvUrl, resolveShellConfig, resolveShellEnv, rueckkehrUrl, schreibeSprachCookie, sessionEndpointUrl, speichereConsent, sprachCookieDomain, sprachCookieString, statusLabel, subscribeKaufRueckkehr, tankPercent, tankTooltip, trackEvent, trackFunnel, trackFunnelOnce, trackPage, trackProdukteOnce, uebernimmSprachParam, uiSprache, useDocumentFlatAngebotForCase, useFallDocumentFlat, useFallDocumentFlatStatus, useKaufBestandActions, useKaufDialogAdapter, useKaufRueckkehr, useOptionalShell, useShell, validCaseId, waehleSprache, withConsentQuery, writeConsent };
//# sourceMappingURL=index.js.map
//# sourceMappingURL=index.js.map