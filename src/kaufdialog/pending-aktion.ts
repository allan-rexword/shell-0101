/** Pending funnel action across checkout tab/reload; never a start. */

import { DEFAULT_STORAGE_KEYS } from "../config";
import { keys } from "../runtime";

export const PENDING_AKTION_KEY = DEFAULT_STORAGE_KEYS.pendingAktion;

export type PendingAktion = {
  ts: number;
  aktion: string;
  caseId?: string;
  label?: string;
  /** Warenkorb enthielt mindestens eine Document-Flat (Kaufstart merken). */
  docFlat?: boolean;
  /** Document-Flat-Guthaben beim Kaufstart; Guthaben darüber = gebucht, auch wenn der Kauf in einem anderen Tab/Fenster lief. */
  flatVorher?: number;
  /** Checkout return is polling; show the start dialog only after credit is booked. */
  resume?: boolean;
};

const MAX_AGE_MS = 60 * 60 * 1000;
/** Document-Flat-Kauf: das Angebot bleibt bis zur Aktivierung/„Später“ für den Auftrag vorgemerkt (Rückkehr kann Tage später sein). */
export const DOC_FLAT_PENDING_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function stores(): Storage[] {
  if (typeof window === "undefined") return [];
  const out: Storage[] = [];
  try { out.push(window.sessionStorage); } catch { /* Optional. */ }
  try { out.push(window.localStorage); } catch { /* Optional. */ }
  return out;
}

function parse(raw: string | null): PendingAktion | undefined {
  if (!raw) return undefined;
  try {
    const data = JSON.parse(raw) as Partial<PendingAktion>;
    if (!data || typeof data.ts !== "number" || typeof data.aktion !== "string" || !data.aktion.trim()) return undefined;
    if (Date.now() - data.ts > (data.docFlat === true ? DOC_FLAT_PENDING_MAX_AGE_MS : MAX_AGE_MS)) return undefined;
    return {
      ts: data.ts,
      aktion: data.aktion.trim(),
      ...(typeof data.caseId === "string" && data.caseId.trim() ? { caseId: data.caseId.trim() } : {}),
      ...(typeof data.label === "string" && data.label.trim() ? { label: data.label.trim() } : {}),
      ...(data.docFlat === true ? { docFlat: true } : {}),
      ...(data.docFlat === true && typeof data.flatVorher === "number" && Number.isFinite(data.flatVorher) && data.flatVorher >= 0 ? { flatVorher: data.flatVorher } : {}),
      ...(data.resume === true ? { resume: true } : {}),
    };
  } catch {
    return undefined;
  }
}

export function readPendingAktion(): PendingAktion | undefined {
  for (const store of stores()) {
    try {
      const pending = parse(store.getItem(keys().pendingAktion));
      if (pending) return pending;
    } catch { /* Unreadable store. */ }
  }
  if (typeof window === "undefined") return undefined;
  try {
    const aktion = new URL(window.location.href).searchParams.get("sgo_aktion")?.trim();
    if (aktion) return { ts: Date.now(), aktion };
  } catch { /* Invalid URL. */ }
  return undefined;
}

export function writePendingAktion(next: Omit<PendingAktion, "ts"> & { ts?: number }): PendingAktion {
  const pending: PendingAktion = {
    ts: next.ts ?? Date.now(),
    aktion: next.aktion,
    ...(next.caseId ? { caseId: next.caseId } : {}),
    ...(next.label ? { label: next.label } : {}),
    ...(next.docFlat ? { docFlat: true } : {}),
    ...(next.docFlat && typeof next.flatVorher === "number" && Number.isFinite(next.flatVorher) && next.flatVorher >= 0 ? { flatVorher: next.flatVorher } : {}),
    ...(next.resume ? { resume: true } : {}),
  };
  const raw = JSON.stringify(pending);
  for (const store of stores()) {
    try { store.setItem(keys().pendingAktion, raw); } catch { /* Optional storage. */ }
  }
  return pending;
}

export function markPendingAktionResume(aktion?: string): PendingAktion | undefined {
  const current = readPendingAktion();
  const id = aktion || current?.aktion;
  if (!id) return undefined;
  return writePendingAktion({ ...current, aktion: id, resume: true });
}

/** Document-Flat-Vormerkung beenden (aktiviert, „Später“ oder Auftrag schon aktiv); die übrige Kaufaktion bleibt unberührt. */
export function clearPendingDocFlat(caseId?: string): void {
  const current = readPendingAktion();
  if (!current?.docFlat) return;
  if (caseId && current.caseId && current.caseId !== caseId) return;
  const { docFlat: _docFlat, flatVorher: _flatVorher, ...rest } = current;
  writePendingAktion(rest);
}

export function clearPendingAktion(): void {
  for (const store of stores()) {
    try { store.removeItem(keys().pendingAktion); } catch { /* Optional storage. */ }
  }
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("sgo_aktion")) return;
    url.searchParams.delete("sgo_aktion");
    window.history.replaceState(window.history.state, "", url.href);
  } catch { /* History optional. */ }
}

/** Keep the action in the workspace URL so a reload can restore the start dialog without starting. */
export function persistPendingAktionUrl(aktion: string): void {
  if (typeof window === "undefined" || !aktion) return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get("sgo_aktion") === aktion) return;
    url.searchParams.set("sgo_aktion", aktion);
    window.history.replaceState(window.history.state, "", url.href);
  } catch { /* History optional. */ }
}
