import { describe, expect, test } from "vitest";
import { documentFlatInput, normalizeDocumentFlatActivation, normalizeDocumentFlatStatus, readDocumentFlatKonto } from "./document-flat";

describe("Document-Flat-Vertrag", () => {
  test("Session liest Guthaben und produkt_id; fehlende Felder erfinden nichts", () => {
    expect(readDocumentFlatKonto({ document_flat: { guthaben: 2, produkt_id: 4307, quelle: "woo" } })).toEqual({ guthaben: 2, produkt_id: 4307, quelle: "woo" });
    expect(readDocumentFlatKonto({ document_flat: null, document_flat_guthaben: 4 })).toEqual({ guthaben: 0 });
    expect(readDocumentFlatKonto({})).toEqual({ guthaben: 0 });
  });

  test("Fallstatus ohne Document-Flat hat null-Zeichen und keine Aktivierung", () => {
    const status = normalizeDocumentFlatStatus({ aktiv: false, ausgeschoepft: false, zeichen_gesamt: null, zeichen_verbraucht: null, zeichen_uebrig: null, guthaben: 0, kann_aktivieren: false });
    expect(status).toEqual({ aktiv: false, ausgeschoepft: false, zeichen_gesamt: null, zeichen_verbraucht: null, zeichen_uebrig: null, guthaben: 0, kann_aktivieren: false });
    expect(documentFlatInput(undefined).aktiv).toBe(false);
    expect(documentFlatInput(undefined).guthaben).toBe(0);
  });

  test("Aktivierungsantwort liest direkten oder verschachtelten neuen Status", () => {
    const status = { aktiv: true, ausgeschoepft: false, zeichen_gesamt: 20_000_000, zeichen_verbraucht: 0, zeichen_uebrig: 20_000_000, guthaben: 1, kann_aktivieren: false };
    expect(normalizeDocumentFlatActivation({ ok: true, schon_aktiv: false, ...status })).toEqual({ ok: true, schon_aktiv: false, status });
    expect(normalizeDocumentFlatActivation({ ok: true, schon_aktiv: true, document_flat_status: status }).schon_aktiv).toBe(true);
  });
});
