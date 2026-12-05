/** Return-refresh is a hint that checkout finished in the shop, never payment proof and never a start. */

import { readKontoStand, readKontoTarif } from "../hauptmenue/konto-stand";
import { readDocumentFlatGuthaben } from "./document-flat";

export type KaufStand = {
  zeichen?: number | undefined;
  tarif?: string | undefined;
  documentFlatGuthaben?: number | undefined;
  /** GET /session `paket_zeichen`; Zeichenpakete do not raise the monthly tariff rest. */
  paketZeichen?: number | undefined;
};

export const KAUF_VERBUCHUNG_INTERVAL_MS = 2_000;
export const KAUF_VERBUCHUNG_TIMEOUT_MS = 30_000;
export const KAUF_VERBUCHUNG_HINWEIS = "Kauf wird verbucht …";

export function kaufStandAusRefresh(value: unknown): KaufStand {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const r = value as Record<string, unknown>;
  const zahl = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : undefined;
  if (typeof r["zeichen"] === "number") {
    return {
      zeichen: zahl(r["zeichen"]),
      tarif: typeof r["tarif"] === "string" && r["tarif"].trim() ? r["tarif"].trim() : undefined,
      documentFlatGuthaben: zahl(r["documentFlatGuthaben"]),
      paketZeichen: zahl(r["paketZeichen"]) ?? zahl(r["paket_zeichen"]),
    };
  }
  const stand = readKontoStand(value);
  const tarifObj = r["tarif"];
  const tarifName =
    stand.tarif?.name ?? (typeof tarifObj === "string" && tarifObj.trim() ? tarifObj.trim() : undefined);
  return {
    zeichen: stand.zeichenGesamt,
    tarif: tarifName,
    documentFlatGuthaben: readDocumentFlatGuthaben(value),
    paketZeichen: stand.paketZeichen,
  };
}

/** True once session counters exist — a default `documentFlatGuthaben: 0` alone is not a loaded stand. */
export function kaufStandGeladen(stand: KaufStand): boolean {
  return typeof stand.zeichen === "number"
    || typeof stand.paketZeichen === "number"
    || !!stand.tarif;
}

export function kaufStandVergleichbar(vorher: KaufStand, nachher: KaufStand): boolean {
  if (!kaufStandGeladen(vorher) || !kaufStandGeladen(nachher)) return false;
  return (typeof vorher.zeichen === "number" && typeof nachher.zeichen === "number")
    || (typeof vorher.documentFlatGuthaben === "number" && typeof nachher.documentFlatGuthaben === "number")
    || (typeof vorher.paketZeichen === "number" && typeof nachher.paketZeichen === "number")
    || (!!vorher.tarif && !!nachher.tarif);
}

function paketGestiegen(vorher: KaufStand, nachher: KaufStand): boolean {
  if (typeof nachher.paketZeichen !== "number") return false;
  const prev = typeof vorher.paketZeichen === "number" ? vorher.paketZeichen : 0;
  return nachher.paketZeichen > prev;
}

/** Booked when remaining characters, pack chars or Document-Flat credits rise, or the tariff name changes. */
export function kaufStandGeaendert(vorher: KaufStand, nachher: KaufStand): boolean {
  if (typeof vorher.zeichen === "number" && typeof nachher.zeichen === "number" && nachher.zeichen > vorher.zeichen) return true;
  if (paketGestiegen(vorher, nachher)) return true;
  if (typeof vorher.documentFlatGuthaben === "number" && typeof nachher.documentFlatGuthaben === "number"
    && nachher.documentFlatGuthaben > vorher.documentFlatGuthaben) return true;
  return !!vorher.tarif && !!nachher.tarif && vorher.tarif !== nachher.tarif;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => { setTimeout(resolve, ms); });

export async function pollKaufVerbuchung(opts: {
  refresh: () => unknown | Promise<unknown>;
  baseline: KaufStand;
  stand?: ((value: unknown) => KaufStand) | undefined;
  now?: (() => number) | undefined;
  sleep?: ((ms: number) => Promise<void>) | undefined;
  intervalMs?: number | undefined;
  timeoutMs?: number | undefined;
  signal?: AbortSignal | undefined;
}): Promise<"booked" | "timeout" | "unknown"> {
  const stand = opts.stand ?? kaufStandAusRefresh;
  const now = opts.now ?? Date.now;
  const sleep = opts.sleep ?? defaultSleep;
  const interval = opts.intervalMs ?? KAUF_VERBUCHUNG_INTERVAL_MS;
  const timeout = opts.timeoutMs ?? KAUF_VERBUCHUNG_TIMEOUT_MS;
  const started = now();
  const read = async (): Promise<KaufStand> => {
    try { return stand(await opts.refresh()); } catch { return {}; }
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
