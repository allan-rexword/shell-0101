import type { DocumentFlatStatus } from "./document-flat";
import { validCaseId } from "./case-id";
import type { PendingAktion } from "./pending-aktion";
import type { KaufStand } from "./kauf-verbuchung";

export type DocumentFlatAngebot = {
  caseId: string;
  /** Verfügbares Document-Flat-Guthaben nach dem Kauf. */
  guthaben: number;
  noticeTs: number;
  /** Mehr als eine Flat im Guthaben – Hinweis auf Rest nach Aktivierung. */
  mehrereImGuthaben: boolean;
};

export type FlatAngebotPruefung = {
  verbuchungBooked: boolean;
  flatPopup?: boolean | undefined;
  pending?: PendingAktion | undefined;
  caseStatus?: DocumentFlatStatus | undefined;
  guthabenNachKauf: number;
  baseline?: KaufStand | undefined;
  noticeTs?: number | undefined;
  bereitsAngebotenTs?: number | undefined;
};

export function optionEnthaeltDocumentFlat(option: { positionen: { produkt: { key: string } }[] }): boolean {
  return option.positionen.some((p) => p.produkt.key === "document-flat");
}

export function documentFlatGuthabenGestiegen(vorher?: KaufStand, nachher?: KaufStand): boolean {
  if (typeof nachher?.documentFlatGuthaben !== "number") return false;
  if (typeof vorher?.documentFlatGuthaben !== "number") return nachher.documentFlatGuthaben > 0;
  return nachher.documentFlatGuthaben > vorher.documentFlatGuthaben;
}

/** Reine Entscheidungslogik für das Nach-Kauf-Popup; kein Auto-Start, kein API-Zugriff. */
export function pruefeDocumentFlatAngebot(input: FlatAngebotPruefung): DocumentFlatAngebot | null {
  if (!input.verbuchungBooked) return null;
  if (input.flatPopup !== true) return null;
  const pending = input.pending;
  if (!pending?.docFlat) return null;
  const caseId = validCaseId(pending.caseId);
  if (!caseId) return null;
  const noticeTs = input.noticeTs;
  if (noticeTs !== undefined) {
    const offered = input.bereitsAngebotenTs ?? 0;
    if (noticeTs <= offered) return null;
  }
  const guthaben = input.guthabenNachKauf;
  if (!Number.isFinite(guthaben) || guthaben <= 0) return null;
  // Maßgeblich ist das Guthaben beim Kaufstart (im Pending gespeichert): es überlebt neuen Tab, Reload und späteren Besuch.
  // Ohne gespeicherten Wert gilt wie bisher der Stand vor der Rückkehr.
  if (typeof pending.flatVorher === "number") {
    if (!(guthaben > pending.flatVorher)) return null;
  } else if (typeof input.baseline?.documentFlatGuthaben === "number"
    && !documentFlatGuthabenGestiegen(input.baseline, { documentFlatGuthaben: guthaben })) {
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
    mehrereImGuthaben: guthaben > 1,
  };
}

export function flatAngebotSessionKey(storageKey: string): string {
  return `${storageKey}:flat-angebot-ts`;
}

export function readFlatAngebotHandledTs(storageKey: string): number {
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

export function persistFlatAngebotHandledTs(storageKey: string, ts: number): void {
  if (typeof window === "undefined") return;
  try { window.sessionStorage.setItem(flatAngebotSessionKey(storageKey), String(ts)); } catch { /* Optional. */ }
}