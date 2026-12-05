import { expect, test } from "vitest";
import { kaufBestandFromSession } from "./kauf-session";
import { kaufStandAusRefresh } from "./kauf-verbuchung";

const sessionFlat = {
  tarif: { name: "Tarif", zeichen_gesamt: 50_000, zeichen_uebrig: 2_000 },
  paket_zeichen: 40_000,
  gesamt_zeichen: 29_970_721,
  document_flat: { guthaben: 0, produkt_id: 4307, quelle: "mycred_docu_flats" },
  zeichen: {
    gesamt: 29_970_721,
    docuflat: 29_928_721,
    tarif: 2_000,
    paket: 40_000,
    tarif_ausgeschlossen: false,
    unlesbar: false,
  },
};

test("kaufBestandFromSession uses gesamt, not tariff-only rest", () => {
  expect(kaufBestandFromSession(sessionFlat)).toEqual({
    aktuellerTarif: "Tarif",
    documentFlatGuthaben: 0,
    documentFlatProduktId: 4307,
    paketZeichen: 40_000,
    zeichenGesamt: 29_970_721,
    zeichenUebrig: 29_970_721,
  });
});

test("kaufStandAusRefresh maps full session payloads", () => {
  expect(kaufStandAusRefresh(sessionFlat)).toEqual({
    zeichen: 29_970_721,
    tarif: "Tarif",
    documentFlatGuthaben: 0,
    paketZeichen: 40_000,
  });
  expect(kaufStandAusRefresh({ zeichen: 42_000, tarif: "Hobby", paket_zeichen: 40_000 })).toEqual({
    zeichen: 42_000,
    tarif: "Hobby",
    documentFlatGuthaben: undefined,
    paketZeichen: 40_000,
  });
});