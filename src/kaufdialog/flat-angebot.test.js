import { expect, test } from "vitest";
import { kaufOptionen } from "./berechnung";
import {
  documentFlatGuthabenGestiegen,
  optionEnthaeltDocumentFlat,
  pruefeDocumentFlatAngebot,
} from "./flat-angebot";

const pendingFlat = { ts: 100, aktion: "style", caseId: "88781", docFlat: true };
const statusOffen = { aktiv: false, ausgeschoepft: false, zeichen_gesamt: null, zeichen_verbraucht: null, zeichen_uebrig: null, guthaben: 1, kann_aktivieren: true };

test("optionEnthaeltDocumentFlat erkennt document-flat in Positionen", () => {
  const mit = kaufOptionen({ fehlbetrag: 22_500_000, docFlat: { aktiv: false, guthaben: 0, kannAktivieren: false } }).find((o) => o.positionen.some((p) => p.produkt.key === "document-flat"));
  expect(optionEnthaeltDocumentFlat(mit)).toBe(true);
  const nurPaket = kaufOptionen({ fehlbetrag: 2408 })[0];
  expect(optionEnthaeltDocumentFlat(nurPaket)).toBe(false);
});

test("Popup-Bedingungen: gebucht, docFlat, Guthaben, kann aktivieren, flatPopup", () => {
  const base = { verbuchungBooked: true, flatPopup: true, pending: pendingFlat, caseStatus: statusOffen, guthabenNachKauf: 2, baseline: { documentFlatGuthaben: 0 }, noticeTs: 200, bereitsAngebotenTs: 0 };
  const angebot = pruefeDocumentFlatAngebot(base);
  expect(angebot).toMatchObject({ caseId: "88781", guthaben: 2, mehrereImGuthaben: true });
});

test("Randfälle: kein Popup ohne flatPopup, docFlat, caseId, Guthaben oder Verbuchung", () => {
  const ok = { verbuchungBooked: true, flatPopup: true, pending: pendingFlat, caseStatus: statusOffen, guthabenNachKauf: 1, baseline: { documentFlatGuthaben: 0 }, noticeTs: 1 };
  expect(pruefeDocumentFlatAngebot({ ...ok, flatPopup: false })).toBeNull();
  expect(pruefeDocumentFlatAngebot({ ...ok, pending: { ...pendingFlat, docFlat: false } })).toBeNull();
  expect(pruefeDocumentFlatAngebot({ ...ok, pending: { ts: 1, aktion: "x", docFlat: true } })).toBeNull();
  expect(pruefeDocumentFlatAngebot({ ...ok, guthabenNachKauf: 0 })).toBeNull();
  expect(pruefeDocumentFlatAngebot({ ...ok, verbuchungBooked: false })).toBeNull();
  expect(pruefeDocumentFlatAngebot({ ...ok, caseStatus: { ...statusOffen, aktiv: true } })).toBeNull();
  expect(pruefeDocumentFlatAngebot({ ...ok, caseStatus: { ...statusOffen, kann_aktivieren: false } })).toBeNull();
});

test("Abgebrochener Kauf: Guthaben unverändert erzeugt kein Popup", () => {
  expect(pruefeDocumentFlatAngebot({
    verbuchungBooked: true,
    flatPopup: true,
    pending: pendingFlat,
    caseStatus: statusOffen,
    guthabenNachKauf: 1,
    baseline: { documentFlatGuthaben: 1 },
    noticeTs: 5,
  })).toBeNull();
  expect(documentFlatGuthabenGestiegen({ documentFlatGuthaben: 1 }, { documentFlatGuthaben: 1 })).toBe(false);
});

test("Bereits angebotene Notice-ts wird nicht wiederholt", () => {
  expect(pruefeDocumentFlatAngebot({
    verbuchungBooked: true,
    flatPopup: true,
    pending: pendingFlat,
    caseStatus: statusOffen,
    guthabenNachKauf: 2,
    baseline: { documentFlatGuthaben: 0 },
    noticeTs: 50,
    bereitsAngebotenTs: 50,
  })).toBeNull();
});