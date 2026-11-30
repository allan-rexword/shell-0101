/** Reine Document-Flat-Vertragstypen und toleranten Parser; keine React- oder API-Abhängigkeit. */
export type DocumentFlatStatus = {
  aktiv: boolean;
  ausgeschoepft: boolean;
  zeichen_gesamt: number | null;
  zeichen_verbraucht: number | null;
  zeichen_uebrig: number | null;
  guthaben: number;
  kann_aktivieren: boolean;
};

export type DocumentFlatInput = {
  aktiv: boolean;
  ausgeschoepft?: boolean | undefined;
  zeichenUebrig?: number | undefined;
  guthaben?: number | undefined;
  kannAktivieren?: boolean | undefined;
};

export type DocumentFlatKonto = {
  guthaben: number;
  produkt_id?: number | undefined;
  quelle?: string | undefined;
};

export const emptyDocumentFlatStatus = (): DocumentFlatStatus => ({
  aktiv: false,
  ausgeschoepft: false,
  zeichen_gesamt: null,
  zeichen_verbraucht: null,
  zeichen_uebrig: null,
  guthaben: 0,
  kann_aktivieren: false,
});

const zeichen = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : null;

/** Fehlende oder falsch typisierte Felder erzeugen niemals Guthaben oder eine aktive Flat. */
export function normalizeDocumentFlatStatus(raw: unknown): DocumentFlatStatus | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const guthaben = zeichen(r["guthaben"]);
  return {
    aktiv: r["aktiv"] === true,
    ausgeschoepft: r["ausgeschoepft"] === true,
    zeichen_gesamt: zeichen(r["zeichen_gesamt"]),
    zeichen_verbraucht: zeichen(r["zeichen_verbraucht"]),
    zeichen_uebrig: zeichen(r["zeichen_uebrig"]),
    guthaben: guthaben ?? 0,
    kann_aktivieren: r["kann_aktivieren"] === true,
  };
}

export function documentFlatInput(status?: DocumentFlatStatus | undefined, legacyAktiv = false): DocumentFlatInput {
  if (!status) return { aktiv: legacyAktiv, ausgeschoepft: false, guthaben: 0, kannAktivieren: false };
  return {
    aktiv: status.aktiv,
    ausgeschoepft: status.ausgeschoepft,
    zeichenUebrig: status.zeichen_uebrig ?? undefined,
    guthaben: status.guthaben,
    kannAktivieren: status.kann_aktivieren,
  };
}

/** Nur echte Restzeichen einer aktiven, nicht ausgeschöpften Flat; keine Schätzung. */
export function documentFlatRestZeichen(input?: DocumentFlatInput | undefined, loading = false): number {
  if (loading || !input?.aktiv || input.ausgeschoepft === true) return 0;
  return typeof input.zeichenUebrig === "number" && Number.isFinite(input.zeichenUebrig) ? Math.max(0, input.zeichenUebrig) : 0;
}

export function verfuegbarMitDocumentFlat(verfuegbar: number, input?: DocumentFlatInput | undefined, loading = false): number {
  return verfuegbar + documentFlatRestZeichen(input, loading);
}

/** /session document_flat hat Vorrang; alte optionale Felder bleiben nur als Fallback lesbar. */
export function readDocumentFlatKonto(raw: unknown): DocumentFlatKonto {
  if (!raw || typeof raw !== "object") return { guthaben: 0 };
  const r = raw as Record<string, unknown>;
  if (Object.prototype.hasOwnProperty.call(r, "document_flat")) {
    const flat = r["document_flat"];
    if (!flat || typeof flat !== "object" || Array.isArray(flat)) return { guthaben: 0 };
    const f = flat as Record<string, unknown>;
    const produkt = zeichen(f["produkt_id"]);
    return {
      guthaben: zeichen(f["guthaben"]) ?? 0,
      produkt_id: produkt && produkt > 0 ? produkt : undefined,
      quelle: typeof f["quelle"] === "string" ? f["quelle"] : undefined,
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

export const readDocumentFlatGuthaben = (raw: unknown): number => readDocumentFlatKonto(raw).guthaben;
export const readDocumentFlatProduktId = (raw: unknown): number | undefined => readDocumentFlatKonto(raw).produkt_id;

export type DocumentFlatActivation = { ok: boolean; schon_aktiv: boolean; status: DocumentFlatStatus };

/** Akzeptiert den neuen Status direkt oder unter status/document_flat_status. */
export function normalizeDocumentFlatActivation(raw: unknown): DocumentFlatActivation {
  const r = raw && typeof raw === "object" && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
  const nested = r["document_flat_status"] ?? (r["status"] && typeof r["status"] === "object" ? r["status"] : undefined);
  return {
    ok: r["ok"] === true,
    schon_aktiv: r["schon_aktiv"] === true,
    status: normalizeDocumentFlatStatus(nested ?? r) ?? emptyDocumentFlatStatus(),
  };
}
