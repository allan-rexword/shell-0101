import { getResolvedShellConfig } from "../runtime";
import type { AppId, AuftragKontext, ResolvedShellApp, ShellApp } from "../config";
import { applyKatalogApps, menueAppGruppen } from "./katalog";
import type { KontoSprache } from "./konto-stand";

export type { AppId, AuftragKontext, ResolvedShellApp, ShellApp };
export type AppIconId = string;
export type AppKatalogEintrag = ShellApp;
export type FahrplanVerfuegbar = boolean | ((ctx: AuftragKontext) => boolean);
export type AppWechselnVerfuegbar = boolean | ((ctx: AuftragKontext, aktuelleApp: AppId) => boolean);

export type NavKey = "organizer" | "neu" | "apps" | "fahrplan" | "konto" | "preise" | "anmelden" | "registrieren";

export function catalog(apps?: ShellApp[]): ShellApp[] {
  return apps ?? getResolvedShellConfig()?.apps ?? [];
}

export function menueApps(aktuelleApp: AppId, apps?: ShellApp[], sprache: KontoSprache = "de"): ShellApp[] {
  return menueAppGruppen(aktuelleApp, apps ?? catalog(), sprache).flatMap((section) => section.apps);
}

/**
 * Fahrplan nav is omitted (not disabled) unless the host says it is available.
 * Precedence: explicit prop/config signal, then `kontext.fahrplan`, then a non-empty `auftrag`.
 */
export function istFahrplanVerfuegbar(
  kontext: AuftragKontext = {},
  signal?: FahrplanVerfuegbar | undefined,
): boolean {
  if (typeof signal === "function") return signal(kontext);
  if (typeof signal === "boolean") return signal;
  if (kontext.fahrplan === true) return true;
  if (kontext.fahrplan === false) return false;
  return Boolean(kontext.auftrag?.trim());
}

/**
 * App-wechseln nav is omitted (not disabled) on Organizer without an open case,
 * unless the host overrides availability.
 */
export function istAppWechselnVerfuegbar(
  aktuelleApp: AppId,
  kontext: AuftragKontext = {},
  signal?: AppWechselnVerfuegbar | undefined,
): boolean {
  if (typeof signal === "function") return signal(kontext, aktuelleApp);
  if (typeof signal === "boolean") return signal;
  if (aktuelleApp === "organizer") return Boolean(kontext.auftrag?.trim());
  return true;
}

export function katalogApps(apps?: ShellApp[], sprache: KontoSprache = "de"): ShellApp[] {
  return applyKatalogApps(catalog(apps), sprache);
}

export function navOrder(signedIn: boolean): NavKey[] {
  return signedIn
    ? ["organizer", "neu", "apps", "fahrplan", "konto"]
    : ["organizer", "apps", "fahrplan", "preise", "anmelden", "registrieren"];
}

export function findApp(id: AppId, apps?: ShellApp[]): ShellApp | undefined {
  return catalog(apps).find((app) => app.id === id);
}
