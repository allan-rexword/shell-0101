import { getResolvedShellConfig } from "../runtime";
import type { AppId, AuftragKontext, ShellApp } from "../config";

export type { AppId, AuftragKontext, ShellApp };
export type AppIconId = string;
export type AppKatalogEintrag = ShellApp;

export type NavKey = "organizer" | "neu" | "apps" | "fahrplan" | "guthaben" | "konto" | "preise" | "anmelden" | "registrieren";

export function catalog(apps?: ShellApp[]): ShellApp[] {
  return apps ?? getResolvedShellConfig()?.apps ?? [];
}

export function menueApps(aktuelleApp: AppId, apps?: ShellApp[]): ShellApp[] {
  return catalog(apps).filter((app) => app.id !== aktuelleApp);
}

export function navOrder(signedIn: boolean): NavKey[] {
  return signedIn
    ? ["organizer", "neu", "apps", "fahrplan", "guthaben", "konto"]
    : ["organizer", "apps", "fahrplan", "preise", "anmelden", "registrieren"];
}

export function findApp(id: AppId, apps?: ShellApp[]): ShellApp | undefined {
  return catalog(apps).find((app) => app.id === id);
}
