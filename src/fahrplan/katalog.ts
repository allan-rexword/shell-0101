import type { ShellApp } from "../config";
import type { KontoSprache } from "../hauptmenue/konto-stand";
import {
  APP_KATALOG,
  APP_KATALOG_GRUPPEN,
  katalogAppIdFuerSchritt,
  katalogEintrag,
  katalogGruppe,
  katalogIndex,
} from "../hauptmenue/katalog";
import type { FahrplanDokument, FahrplanEtappe, FahrplanSchritt } from "./types";

function schrittAppId(step: FahrplanSchritt): string | undefined {
  const app = typeof step.link?.app === "string" ? step.link.app : undefined;
  return katalogAppIdFuerSchritt(step.id, app);
}

function etappeGruppeId(etappe: FahrplanEtappe): string | undefined {
  const fromId = katalogGruppe(etappe.id)?.id;
  if (fromId) return fromId;
  const apps = etappe.steps.map(schrittAppId).filter((id): id is string => Boolean(id));
  if (!apps.length) return undefined;
  const groups = new Set(apps.map((id) => katalogEintrag(id)?.group).filter(Boolean));
  return groups.size === 1 ? [...groups][0] : undefined;
}

function brandLabel(appId: string, apps: readonly ShellApp[] | undefined): string | undefined {
  const raw = apps?.find((a) => a.id === appId)?.brandLabel?.trim();
  return raw || undefined;
}

function applySchritt(step: FahrplanSchritt, sprache: KontoSprache, apps?: readonly ShellApp[]): FahrplanSchritt {
  const appId = schrittAppId(step);
  const entry = appId ? katalogEintrag(appId) : undefined;
  if (!entry) return step;
  const hint = step.hint?.trim() ? step.hint : entry.claim[sprache];
  return { ...step, label: brandLabel(entry.id, apps) ?? entry.label[sprache], hint };
}

function applyEtappe(etappe: FahrplanEtappe, sprache: KontoSprache, apps?: readonly ShellApp[]): FahrplanEtappe {
  const group = katalogGruppe(etappeGruppeId(etappe) ?? etappe.id);
  const steps = etappe.steps
    .map((step) => applySchritt(step, sprache, apps))
    .slice()
    .sort((a, b) => {
      const ia = katalogIndex(schrittAppId(a) ?? a.id);
      const ib = katalogIndex(schrittAppId(b) ?? b.id);
      return ia - ib;
    });
  return {
    ...etappe,
    label: group?.label[sprache] ?? etappe.label,
    steps,
  };
}

function gruppeRang(etappe: FahrplanEtappe): number {
  const id = etappeGruppeId(etappe);
  const idx = APP_KATALOG_GRUPPEN.findIndex((g) => g.id === id);
  return idx === -1 ? APP_KATALOG_GRUPPEN.length + 1 : idx;
}

/** Overlay catalog names/order onto a Partner Fahrplan without dropping unknown steps. */
export function applyKatalogToFahrplan(
  doc: FahrplanDokument,
  sprache: KontoSprache = "de",
  apps?: readonly ShellApp[],
): FahrplanDokument {
  const etappen = doc.etappen.map((etappe) => applyEtappe(etappe, sprache, apps)).sort((a, b) => gruppeRang(a) - gruppeRang(b));
  const next = doc.next_step ? applySchritt(doc.next_step, sprache, apps) : doc.next_step;
  return { ...doc, etappen, ...(next ? { next_step: next } : {}) };
}

export function katalogSchrittIds(): string[] {
  return APP_KATALOG.map((e) => e.id);
}
