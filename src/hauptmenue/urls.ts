import type { AppId, AuftragKontext, ShellApp } from "../config";
import { getResolvedShellConfig } from "../runtime";
import { catalog, findApp } from "./apps";
import { uiSprache } from "./konto-stand";

export type UrlConfig = {
  homepage?: string | undefined;
  apps?: ShellApp[] | undefined;
  organizerHref?: string | undefined;
  uploadHref?: string | undefined;
};

/** SM-151: Logo-Link zur Website trägt sgo_lang=<uiSprache> (wie die Kauf-Links aus SM-150), nur an HTTPS-Ziele. */
export function homepageMitSprache(href: string, lang?: string | null): string {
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

export function homepageUrl(cfg: UrlConfig = {}, lang?: string | null): string {
  if (cfg.homepage) return homepageMitSprache(cfg.homepage, lang);
  return homepageMitSprache(getResolvedShellConfig()?.urls.homepage ?? "", lang);
}

export function homepageTabName(): string {
  return getResolvedShellConfig()?.urls.homepageTab ?? "shell-homepage";
}

export function openHomepage(href: string): Window | null {
  if (typeof window === "undefined") return null;
  const tab = window.open("", homepageTabName());
  if (!tab) return null;
  try {
    if (!tab.location.href || tab.location.href === "about:blank") tab.location.href = homepageMitSprache(href);
  } catch {
    /* Existing homepage tab: focus only. */
  }
  tab.focus();
  return tab;
}

export function appDeepLink(app: AppId | ShellApp, ctx: AuftragKontext = {}, cfg: UrlConfig = {}): string {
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

/** Fahrplan-Ziel: `app` über denselben Katalog wie App-Wechsel, sonst `href`. */
export function fahrplanZielHref(
  link: { app?: string; href?: string } | null | undefined,
  ctx: AuftragKontext = {},
  cfg: UrlConfig = {},
): string {
  const appId = link?.app?.trim();
  if (appId) {
    const fromCatalog = appDeepLink(appId, ctx, cfg);
    if (fromCatalog) return fromCatalog;
  }
  return link?.href?.trim() ?? "";
}

export function organizerUploadUrl(returnHref: string, cfg: UrlConfig = {}): string {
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

export function kenntApp(id: string, apps?: ShellApp[]): boolean {
  return catalog(apps).some((a) => a.id === id);
}
