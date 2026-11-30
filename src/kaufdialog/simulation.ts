import { DEFAULT_STORAGE_KEYS } from "../config";
import { isPreviewHostname } from "../runtime";

export const ZEICHEN_SIMULATION_KEY = DEFAULT_STORAGE_KEYS.simZeichen;
export const KAUF_SIMULATION_KEY = DEFAULT_STORAGE_KEYS.simKauf;
export type KaufSimulation = { tarif?: "hobby" | "author" | "unlimited" | "none"; dfGuthaben?: number; dfAktiv?: boolean };
/** Nur echte Flat-Schalter ersetzen GET/POST; sim_zeichen oder sim_tarif allein tun das nicht. */
export const hasDocumentFlatSimulation = (simulation: KaufSimulation) => typeof simulation.dfGuthaben === "number" || typeof simulation.dfAktiv === "boolean";
export const DOC_FLAT_INSUFFICIENT_CODE = "docflat_insufficient_docu_flats";

export class SimulatedDocumentFlatError extends Error {
  readonly code = DOC_FLAT_INSUFFICIENT_CODE;
  readonly status = 402;
  constructor() { super("Kein Document-Flat-Guthaben vorhanden."); }
}

/** Reine Preview-Antwort auf die Aktivierung; niemals ein Ersatz für einen Live-POST. */
export function simulateDocumentFlatActivation(current: KaufSimulation, verfuegbaresGuthaben = current.dfGuthaben ?? 0): KaufSimulation {
  if (!Number.isSafeInteger(verfuegbaresGuthaben) || verfuegbaresGuthaben <= 0) throw new SimulatedDocumentFlatError();
  return { ...current, dfAktiv: true, dfGuthaben: verfuegbaresGuthaben - 1 };
}
export const previewSimulationHost = (hostname: string) => isPreviewHostname(hostname);

export function resolveKaufSimulation(hostname: string, search: string, stored?: string | null): KaufSimulation {
  if (!previewSimulationHost(hostname)) return {};
  const params = new URLSearchParams(search);
  if (params.get("sim_zeichen") === "off") return {};
  let previous: KaufSimulation = {};
  try { previous = JSON.parse(stored ?? "{}"); } catch { /* Optionaler Speicher. */ }
  const out: KaufSimulation = {};
  const tarif = params.get("sim_tarif") ?? previous?.tarif;
  if (tarif === "hobby" || tarif === "author" || tarif === "unlimited" || tarif === "none") out.tarif = tarif;
  for (const [param, key] of [["sim_df_guthaben", "dfGuthaben"], ["sim_df_aktiv", "dfAktiv"]] as const) {
    const value = params.get(param);
    if (key === "dfGuthaben" && value !== null && /^\d+$/.test(value) && Number.isSafeInteger(Number(value))) out.dfGuthaben = Number(value);
    else if (key === "dfAktiv" && (value === "1" || value === "0")) out.dfAktiv = value === "1";
    else if (key === "dfGuthaben" && typeof previous?.dfGuthaben === "number") out.dfGuthaben = previous.dfGuthaben;
    else if (key === "dfAktiv" && typeof previous?.dfAktiv === "boolean") out.dfAktiv = previous.dfAktiv;
  }
  return out;
}

export type SimulationsEntscheid = {
  wert: number | null;
  speichern?: number | undefined;
  loeschen?: boolean | undefined;
};

const ganzeZeichen = (raw: string | null | undefined): number | undefined => {
  if (!raw || !/^\d+$/.test(raw)) return undefined;
  const wert = Number(raw);
  return Number.isSafeInteger(wert) ? wert : undefined;
};

/** Reine Auswertung; Live-Hosts liefern immer null und verändern keinen Speicher. */
export function resolveZeichenSimulation({ hostname, search = "", stored }: { hostname: string; search?: string | undefined; stored?: string | null | undefined }): SimulationsEntscheid {
  const host = hostname.toLowerCase();
  // Nur Hosts, die der Host als Vorschau markiert (Standard: localhost/test).
  const preview = previewSimulationHost(host);
  if (!preview) return { wert: null };
  const raw = new URLSearchParams(search).get("sim_zeichen");
  if (raw === "off") return { wert: null, loeschen: true };
  const ausUrl = ganzeZeichen(raw);
  if (ausUrl !== undefined) return { wert: ausUrl, speichern: ausUrl };
  return { wert: ganzeZeichen(stored) ?? null };
}
