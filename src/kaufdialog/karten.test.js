import { describe, expect, test } from "vitest";
import { empfohleneKarte, enthalteneZeichen, kaufKarten, readDocumentFlatGuthaben, readDocumentFlatProduktId } from "./berechnung";
import { verfuegbarMitDocumentFlat } from "./document-flat";
import { resolveKaufSimulation } from "./simulation";
import { kassenUrl } from "./kasse";

describe("Drei Angebotsarten", () => {
  test("Empfehlung ist die teuerste deckende angezeigte Option: 95 € statt 45/75 €", () => {
    const k = kaufKarten({ fehlbetrag: 2_250_000, aktuellerTarif: "Hobby" });
    expect(empfohleneKarte(k, 2_250_000).option.gesamtPreis).toBe(95);
    const teurerAberNichtDeckend = { ...k[0], option: { ...k[0].option, gesamtPreis: 999, deckung: 1 } };
    expect(empfohleneKarte([...k, teurerAberNichtDeckend], 2_250_000).option.gesamtPreis).toBe(95);
  });
  test("Jede Karte liefert echte Produktzeichen: Tagespass, Tarif und Flat", () => {
    const k = kaufKarten({ fehlbetrag: 2_250_000, aktuellerTarif: "Hobby" });
    expect(k.map((karte) => enthalteneZeichen(karte.option).map((p) => p.zeichen))).toEqual([[5_000_000], [10_000_000], [20_000_000]]);
  });
  test("Aktivierung enthält 20 Mio. aus Produktdaten, fehlende Werte werden nicht erfunden", () => {
    const k = kaufKarten({ fehlbetrag: 184088, docFlat: { aktiv: false, guthaben: 1, kannAktivieren: true } });
    expect(enthalteneZeichen(k.find((v) => v.option.aktivieren).option)[0].zeichen).toBe(20_000_000);
    expect(enthalteneZeichen({ positionen: [{ produkt: { zeichen: undefined }, menge: 1 }] })).toEqual([]);
  });
  test("Hobby: Mindestkauf 45 €, günstigstes deckendes Upgrade Unlimited 75 €, Flat 95 €", () => {
    const k = kaufKarten({ fehlbetrag: 2_400_000 - 150_000, aktuellerTarif: "Hobby" });
    expect(k.map((v) => v.art)).toEqual(["mindestkauf", "tarif", "einmal"]);
    expect(k.map((v) => v.option.gesamtPreis)).toEqual([45, 75, 95]);
    expect(k[1].option.positionen.map((p) => p.produkt.key)).toEqual(["tarif-unlimited"]);
  });
  test("Kein zweiter Tarif: nur eine Tarifkarte und nur höher als aktiver Tarif", () => {
    const k = kaufKarten({ fehlbetrag: 2_250_000, aktuellerTarif: "Author" });
    expect(k.filter((v) => v.option.positionen.some((p) => p.produkt.art === "tarif"))).toHaveLength(1);
    expect(k.find((v) => v.art === "tarif").option.positionen[0].produkt.key).toBe("tarif-unlimited");
  });
  test("Upgrade ergänzt volle 1 Mio. plus 150.000 Rest: Bedarf 1,15 Mio. ohne Pakete", () => {
    const k = kaufKarten({ fehlbetrag: 1_150_000 - 150_000, aktuellerTarif: "Hobby" });
    const t = k.find((v) => v.art === "tarif").option;
    expect(t.gesamtPreis).toBe(30);
    expect(t.positionen).toHaveLength(1);
    expect(t.deckung + 150_000).toBe(1_150_000);
  });
  test("Aktive, nicht ausgeschöpfte Fall-Flat: echte dritte Alternative, kein erneuter Verkauf", () => {
    const k = kaufKarten({ fehlbetrag: 2_250_000, aktuellerTarif: "Hobby", docFlat: { aktiv: true, ausgeschoepft: false, zeichenUebrig: 100_000, guthaben: 0, kannAktivieren: false } });
    expect(k.map((v) => v.art)).toEqual(["mindestkauf", "tarif", "alternative"]);
    expect(k.some((v) => v.option.positionen.some((p) => p.produkt.key === "document-flat"))).toBe(false);
  });
  test("kann_aktivieren und Guthaben: aktivieren, 0 €, keine Kassenposition", () => {
    const k = kaufKarten({ fehlbetrag: 2_250_000, aktuellerTarif: "Unlimited", docFlat: { aktiv: false, guthaben: 2, kannAktivieren: true } });
    expect(k).toHaveLength(3);
    const flat = k.find((v) => v.art === "einmal").option;
    expect(flat.aktivieren).toBe(true);
    expect(flat.titel).toBe("Document-Flat auf diesem Auftrag aktivieren");
    expect(flat.gesamtPreis).toBe(0);
    expect(flat.positionen).toEqual([]);
  });
  test("Kein Guthaben oder keine Aktivierungserlaubnis: Document-Flat kaufen", () => {
    for (const docFlat of [{ aktiv: false, guthaben: 0, kannAktivieren: true }, { aktiv: false, guthaben: 2, kannAktivieren: false }]) {
      const k = kaufKarten({ fehlbetrag: 2_250_000, aktuellerTarif: "Unlimited", docFlat });
      const flat = k.find((v) => v.art === "einmal").option;
      expect(flat.aktivieren).toBeUndefined();
      expect(flat.positionen[0].produkt.key).toBe("document-flat");
      expect(flat.gesamtPreis).toBe(95);
    }
  });
  test("Ausgeschöpfte aktive Flat darf mit Guthaben neu aktiviert werden", () => {
    const k = kaufKarten({ fehlbetrag: 2_250_000, aktuellerTarif: "Unlimited", docFlat: { aktiv: true, ausgeschoepft: true, zeichenUebrig: 0, guthaben: 1, kannAktivieren: true } });
    expect(k.find((v) => v.art === "einmal").option.aktivieren).toBe(true);
  });
  test("Unlimited: keine Tarifkarte", () => {
    expect(kaufKarten({ fehlbetrag: 2_250_000, aktuellerTarif: "Unlimited" }).some((v) => v.art === "tarif")).toBe(false);
  });
  test("176647 fehlend: Hobby-Upgrade Author bleibt neben Paket und Aktivierung", () => {
    const k = kaufKarten({ fehlbetrag: 176647, aktuellerTarif: "Hobby", docFlat: { aktiv: false, guthaben: 1, kannAktivieren: true } });
    expect(k.map((v) => v.art)).toEqual(["mindestkauf", "tarif", "einmal"]);
    expect(k[1].option.positionen[0].produkt.key).toBe("tarif-author");
    expect(k[1].option.deckung + 7441).toBe(1007441);
  });
  test("176647 fehlend: höchster Tarif bekommt echte dritte Option", () => {
    for (const aktuellerTarif of ["Unlimited"]) {
      const k = kaufKarten({ fehlbetrag: 176647, aktuellerTarif, docFlat: { aktiv: false, guthaben: 1, kannAktivieren: true } });
      expect(k).toHaveLength(3);
      expect(new Set(k.map((v) => v.option.key)).size).toBe(3);
      expect(k.some((v) => v.option.positionen.some((p) => p.produkt.art === "tarif"))).toBe(false);
      expect(k.find((v) => v.art === "alternative").option.positionen[0].produkt.key).toBe("tages-pass");
    }
  });
  test("22,5 Mio. ohne Tarif: Flat + 3 Mio. = 175 €, distinctes Nachrücken", () => {
    const k = kaufKarten({ fehlbetrag: 22_500_000 });
    expect(k).toHaveLength(3);
    expect(k[0].option.gesamtPreis).toBe(175);
    expect(k[0].option.positionen.map((p) => `${p.produkt.key}:${p.menge}`)).toEqual(["document-flat:1", "zeichen-3000000:1"]);
    expect(new Set(k.map((v) => v.option.key)).size).toBe(3);
    expect(k[2].option.positionen[0].produkt.key).toBe("tages-pass");
    expect(kassenUrl(k[0].option, "https://shop-stage.example")).toBe("https://shop-stage.example/kasse/?sgo_cart=8011:1,4292:1&currency=EUR&sgo_lang=de");
  });
  test("Session-produkt_id ersetzt nur die Document-Flat-ID im Warenkorb", () => {
    const k = kaufKarten({ fehlbetrag: 22_500_000, documentFlatProduktId: 4307 });
    expect(kassenUrl(k[0].option, "https://shop-stage.example")).toBe("https://shop-stage.example/kasse/?sgo_cart=4307:1,4292:1&currency=EUR&sgo_lang=de");
  });
  test("Aktive Flat-Restzeichen senken den Fehlbetrag, ausgeschöpfte nicht", () => {
    expect(verfuegbarMitDocumentFlat(150_000, { aktiv: true, ausgeschoepft: false, zeichenUebrig: 500_000 })).toBe(650_000);
    expect(verfuegbarMitDocumentFlat(150_000, { aktiv: true, ausgeschoepft: true, zeichenUebrig: 500_000 })).toBe(150_000);
    expect(verfuegbarMitDocumentFlat(150_000, { aktiv: true, zeichenUebrig: 500_000 }, true)).toBe(150_000);
  });
  test("Guthabenfeld tolerant, document_flat hat Vorrang, fehlend = 0", () => {
    expect(readDocumentFlatGuthaben({ document_flat_guthaben: 1 })).toBe(1);
    expect(readDocumentFlatGuthaben({ tarif: { document_flat_guthaben: "2" } })).toBe(2);
    expect(readDocumentFlatGuthaben({ document_flat: { guthaben: 3, produkt_id: 4307 }, document_flat_guthaben: 1 })).toBe(3);
    expect(readDocumentFlatProduktId({ document_flat: { guthaben: 3, produkt_id: 4307 } })).toBe(4307);
    expect(readDocumentFlatGuthaben({ tarif: null })).toBe(0);
    expect(readDocumentFlatGuthaben({ document_flat_guthaben: -1 })).toBe(0);
  });
});
describe("Erweiterte Testschalter", () => {
  test("Tarif und Flats werden sitzungsweise übernommen", () => {
    const sim = resolveKaufSimulation("localhost", "?sim_tarif=unlimited&sim_df_guthaben=1&sim_df_aktiv=1");
    expect(sim).toEqual({ tarif: "unlimited", dfGuthaben: 1, dfAktiv: true });
    expect(resolveKaufSimulation("localhost", "", JSON.stringify(sim))).toEqual(sim);
  });
  test("off setzt alle Schalter zurück", () => {
    expect(resolveKaufSimulation("localhost", "?sim_zeichen=off&sim_tarif=hobby", '{"dfAktiv":true}')).toEqual({});
  });
  test("live ignoriert alle Schalter", () => {
    for (const host of ["organizer.example", "studio.example"]) expect(resolveKaufSimulation(host, "?sim_tarif=hobby&sim_df_guthaben=1&sim_df_aktiv=1")).toEqual({});
  });
});
describe("Fürchte die Dunkelheit nicht: immer drei Karten", () => {
  test("176.647 fehlend, Flat aktivierbar, unbekannter Tarifname: Upgrade-Karte bleibt, genau 3 Karten", () => {
    const k = kaufKarten({ fehlbetrag: 176647, aktuellerTarif: "Zeichen-Abo", docFlat: { aktiv: false, guthaben: 1, kannAktivieren: true } });
    expect(k.length).toBe(3);
    expect(k.map((x) => x.art)).toContain("tarif");
    expect(k.map((x) => x.art)).toContain("einmal");
  });
  test("Neuberechnung bei 0 Guthaben (184.088 fehlend) behält 3 Karten", () => {
    expect(kaufKarten({ fehlbetrag: 184088, aktuellerTarif: "Hobby", docFlat: { aktiv: false, guthaben: 1, kannAktivieren: true } }).length).toBe(3);
  });
});

describe("1.0.7 Flat-Empfehlung", () => {
  const aktivierbar = { aktiv: false, guthaben: 1, kannAktivieren: true };
  test("keine Flat, kannAktivieren, Guthaben 1, Fehlbetrag ≤ Flat-Zeichen: Aktivierung empfohlen und zuerst", () => {
    const k = kaufKarten({ fehlbetrag: 2_250_000, aktuellerTarif: "Unlimited", docFlat: aktivierbar });
    const empfehlung = empfohleneKarte(k, 2_250_000);
    expect(empfehlung.option.aktivieren).toBe(true);
    expect(empfehlung.option.key).toBe("document-flat-aktivieren");
    expect(empfehlung.option.gesamtPreis).toBe(0);
    expect(k.find((v) => v.option.aktivieren).option.key).toBe(empfehlung.option.key);
  });
  test("ausgeschöpfte Flat plus Guthaben: Aktivierung empfohlen", () => {
    const k = kaufKarten({ fehlbetrag: 184088, aktuellerTarif: "Hobby", docFlat: { aktiv: true, ausgeschoepft: true, zeichenUebrig: 0, guthaben: 1, kannAktivieren: true } });
    expect(empfohleneKarte(k, 184088).option.aktivieren).toBe(true);
    expect(empfohleneKarte(k, 184088).option.gesamtPreis).toBe(0);
  });
  test("Fehlbetrag größer als Flat-Zeichen: Kombi empfohlen, Preis nur Pakete, Deckung reicht", () => {
    const fehlbetrag = 22_500_000;
    const k = kaufKarten({ fehlbetrag, aktuellerTarif: "Unlimited", docFlat: aktivierbar });
    const empfehlung = empfohleneKarte(k, fehlbetrag);
    expect(empfehlung.option.aktivieren).toBe(true);
    expect(empfehlung.option.key.startsWith("document-flat-aktivieren+")).toBe(true);
    expect(empfehlung.option.titel).toContain("Document-Flat aktivieren +");
    expect(empfehlung.option.gesamtPreis).toBe(80);
    expect(empfehlung.option.deckung).toBeGreaterThanOrEqual(fehlbetrag);
    expect(empfehlung.option.positionen.every((p) => p.produkt.art === "zeichenpaket")).toBe(true);
    expect(k.some((v) => v.option.key === "document-flat-aktivieren")).toBe(false);
    expect(enthalteneZeichen(empfehlung.option).map((p) => p.produkt)).toEqual(["document-flat", "zeichen-3000000"]);
  });
  test("aktive Flat: keine Aktivierung, teuerste deckende Karte", () => {
    const k = kaufKarten({ fehlbetrag: 2_250_000, aktuellerTarif: "Hobby", docFlat: { aktiv: true, ausgeschoepft: false, zeichenUebrig: 100_000, guthaben: 0, kannAktivieren: false } });
    expect(k.some((v) => v.option.aktivieren)).toBe(false);
    const teuerste = Math.max(...k.filter((v) => v.option.deckung >= 2_250_000).map((v) => v.option.gesamtPreis));
    expect(empfohleneKarte(k, 2_250_000).option.gesamtPreis).toBe(teuerste);
  });
  test("kannAktivieren false oder Guthaben 0: alte Revenue-Regel", () => {
    for (const docFlat of [{ aktiv: false, guthaben: 0, kannAktivieren: true }, { aktiv: false, guthaben: 2, kannAktivieren: false }]) {
      const k = kaufKarten({ fehlbetrag: 2_250_000, aktuellerTarif: "Hobby", docFlat });
      expect(k.some((v) => v.option.aktivieren)).toBe(false);
      expect(empfohleneKarte(k, 2_250_000).option.gesamtPreis).toBe(95);
    }
  });
  test("Legacy documentFlatGuthaben ohne kannAktivieren: keine Aktivierung", () => {
    const k = kaufKarten({ fehlbetrag: 2_250_000, aktuellerTarif: "Hobby", documentFlatGuthaben: 1, documentFlatAktiv: false });
    expect(k.some((v) => v.option.aktivieren)).toBe(false);
    expect(empfohleneKarte(k, 2_250_000).option.gesamtPreis).toBe(95);
  });
  test("Audio-Bedarf: Aktivierung empfohlen, ohne Tarif und Tages-Pass", () => {
    const k = kaufKarten({ fehlbetrag: 2_000_000, aktuellerTarif: "Hobby", audio: true, docFlat: aktivierbar });
    expect(k.some((v) => v.option.positionen.some((p) => p.produkt.art === "tarif" || p.produkt.key === "tages-pass"))).toBe(false);
    expect(empfohleneKarte(k, 2_000_000).option.aktivieren).toBe(true);
    const ohneFlat = kaufKarten({ fehlbetrag: 2_000_000, aktuellerTarif: "Hobby", audio: true });
    expect(ohneFlat.some((v) => v.option.positionen.some((p) => p.produkt.art === "tarif" || p.produkt.key === "tages-pass"))).toBe(false);
    expect(empfohleneKarte(ohneFlat, 2_000_000).option.aktivieren).toBeUndefined();
  });
});

describe("Tariferkennung", () => {
  test("«Unlimited-Tarif» ist der höchste: keine Upgrade-Karte, Nachrücker, 3 Karten", () => {
    const k = kaufKarten({ fehlbetrag: 184088, aktuellerTarif: "Unlimited-Tarif", docFlat: { aktiv: false, guthaben: 1, kannAktivieren: true } });
    expect(k).toHaveLength(3);
    expect(k.some((v) => v.art === "tarif")).toBe(false);
  });
  test("«Hobby-Tarif» und «Autor-Tarif» bekommen die Upgrade-Karte", () => {
    for (const t of ["Hobby-Tarif", "Autor-Tarif"]) expect(kaufKarten({ fehlbetrag: 184088, aktuellerTarif: t, docFlat: { aktiv: false, guthaben: 1, kannAktivieren: true } }).some((v) => v.art === "tarif")).toBe(true);
  });
});
