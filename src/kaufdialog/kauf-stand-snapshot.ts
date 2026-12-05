/** Pre-checkout counters in localStorage so a noopener return tab can compare. No tokens, no personal data. */

import { DEFAULT_STORAGE_KEYS } from "../config";
import { keys } from "../runtime";
import { kaufStandGeladen, type KaufStand } from "./kauf-verbuchung";

export const KAUF_STAND_SNAPSHOT_KEY = DEFAULT_STORAGE_KEYS.kaufStand;
export const KAUF_STAND_SNAPSHOT_MAX_AGE_MS = 30 * 60 * 1000;

export type KaufStandSnapshot = {
  ts: number;
  aktion?: string | undefined;
  stand: KaufStand;
};

function localStore(): Storage | undefined {
  if (typeof window === "undefined") return undefined;
  try { return window.localStorage; } catch { return undefined; }
}

function asStand(value: unknown): KaufStand {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const r = value as Record<string, unknown>;
  const zahl = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : undefined;
  return {
    zeichen: zahl(r["zeichen"]),
    tarif: typeof r["tarif"] === "string" && r["tarif"].trim() ? r["tarif"].trim() : undefined,
    documentFlatGuthaben: zahl(r["documentFlatGuthaben"]),
    paketZeichen: zahl(r["paketZeichen"]) ?? zahl(r["paket_zeichen"]),
  };
}

function parse(raw: string | null): KaufStandSnapshot | undefined {
  if (!raw) return undefined;
  try {
    const data = JSON.parse(raw) as Partial<KaufStandSnapshot>;
    if (!data || typeof data.ts !== "number") return undefined;
    if (Date.now() - data.ts > KAUF_STAND_SNAPSHOT_MAX_AGE_MS) return undefined;
    const stand = asStand(data.stand);
    const aktion = typeof data.aktion === "string" && data.aktion.trim() ? data.aktion.trim() : undefined;
    return { ts: data.ts, ...(aktion ? { aktion } : {}), stand };
  } catch {
    return undefined;
  }
}

export function kaufStandAusBestand(bestand?: {
  zeichenGesamt?: number | undefined;
  zeichenUebrig?: number | undefined;
  aktuellerTarif?: string | undefined;
  documentFlatGuthaben?: number | undefined;
  paketZeichen?: number | undefined;
} | null): KaufStand {
  if (!bestand) return {};
  return {
    zeichen: (() => {
      const g = bestand.zeichenGesamt;
      if (typeof g === "number" && Number.isFinite(g) && g >= 0) return g;
      const u = bestand.zeichenUebrig;
      if (typeof u === "number" && Number.isFinite(u) && u >= 0) return u;
      return undefined;
    })(),
    tarif: typeof bestand.aktuellerTarif === "string" && bestand.aktuellerTarif.trim() ? bestand.aktuellerTarif.trim() : undefined,
    documentFlatGuthaben: typeof bestand.documentFlatGuthaben === "number" && Number.isFinite(bestand.documentFlatGuthaben) && bestand.documentFlatGuthaben >= 0
      ? bestand.documentFlatGuthaben : undefined,
    paketZeichen: typeof bestand.paketZeichen === "number" && Number.isFinite(bestand.paketZeichen) && bestand.paketZeichen >= 0
      ? bestand.paketZeichen : undefined,
  };
}

export function writeKaufStandSnapshot(next: { aktion?: string | undefined; stand: KaufStand; ts?: number | undefined }): KaufStandSnapshot {
  const snapshot: KaufStandSnapshot = {
    ts: next.ts ?? Date.now(),
    ...(next.aktion?.trim() ? { aktion: next.aktion.trim() } : {}),
    stand: asStand(next.stand),
  };
  try { localStore()?.setItem(keys().kaufStand, JSON.stringify(snapshot)); } catch { /* Optional storage. */ }
  return snapshot;
}

export function readKaufStandSnapshot(aktion?: string): KaufStandSnapshot | undefined {
  let snapshot: KaufStandSnapshot | undefined;
  try { snapshot = parse(localStore()?.getItem(keys().kaufStand) ?? null); } catch { snapshot = undefined; }
  if (!snapshot) return undefined;
  if (aktion && snapshot.aktion && snapshot.aktion !== aktion) return undefined;
  return snapshot;
}

/** Adapter stand if it was really loaded; otherwise the matching localStorage snapshot. */
export function resolveKaufRueckkehrBaseline(adapterStand: KaufStand, aktion?: string): KaufStand {
  if (kaufStandGeladen(adapterStand)) return adapterStand;
  const snapshot = readKaufStandSnapshot(aktion);
  if (snapshot && kaufStandGeladen(snapshot.stand)) return snapshot.stand;
  return adapterStand;
}

export function clearKaufStandSnapshot(): void {
  try { localStore()?.removeItem(keys().kaufStand); } catch { /* Optional storage. */ }
}
