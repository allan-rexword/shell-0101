import { describe, expect, it } from "vitest";
import {
  TANK_FEHLER_HINT,
  TANK_LEER_HINT,
  fmtZeichen,
  guthabenNavHref,
  guthabenNavLabel,
  guthabenStandKurz,
  kontoKaufLabel,
  kontoTankTooltip,
  kontoTankView,
  readKontoStand,
  uiSprache,
} from "./konto-stand";

const session1724 = {
  logged_in: true,
  tarif: null,
  paket_zeichen: 10,
  basiskorrektur_verfuegbar: 50_000,
  basiskorrektur_gesamt: 50_000,
  zeichen: { gesamt: 10, tarif: 0, paket: 10, unlesbar: false },
};

const session1725 = {
  logged_in: true,
  tarif: null,
  paket_zeichen: 50_000,
  basiskorrektur_verfuegbar: 50_000,
  basiskorrektur_gesamt: 50_000,
  zeichen: { gesamt: 50_000, tarif: 0, paket: 50_000, unlesbar: false },
};

const sessionHobby = {
  logged_in: true,
  tarif: { name: "Hobby-Tarif", zeichen_gesamt: 10_000, zeichen_uebrig: 0 },
  paket_zeichen: 6_900_549,
  zeichen: { gesamt: 6_900_549, tarif: 0, paket: 6_900_549, unlesbar: false },
};

const sessionHobbyFlat = {
  logged_in: true,
  tarif: { name: "Hobby-Tarif", zeichen_gesamt: null, unbegrenzt: true },
  paket_zeichen: 6_900_549,
  zeichen: { gesamt: 6_900_549, tarif: 0, paket: 6_900_549, unlesbar: false },
};

const sessionZero = {
  logged_in: true,
  tarif: null,
  paket_zeichen: 0,
  basiskorrektur_verfuegbar: 50_000,
  basiskorrektur_gesamt: 50_000,
  zeichen: { gesamt: 0, tarif: 0, paket: 0, unlesbar: false },
};

const sessionUnlesbar = {
  zeichen: { unlesbar: true },
};

describe("konto tank without a plan", () => {
  it("shows pack characters for session 1724 (no plan, small pack)", () => {
    const stand = readKontoStand(session1724);
    const view = kontoTankView(stand, "kein_tarif");
    expect(view.title).toBe("Kein aktiver Tarif");
    expect(view.stand).toBe("10 Zeichen");
    expect(view.subtitle).toBeNull();
    expect(view.showKauf).toBe(false);
    expect(view.unavailable).toBe(false);
    expect(view.barHidden).toBe(false);
    expect(view.barPercent).toBe(100);
    expect(view.barLabel).not.toMatch(/nicht verfügbar/);
    expect(kontoTankTooltip(stand, "de")).toBe(
      `10 Paketzeichen (verfallen nie)\nBasis-Korrektur: ${fmtZeichen(50_000, "de")} von ${fmtZeichen(50_000, "de")} Zeichen in diesem Monat frei`,
    );
    expect(view.tooltip).toBe(kontoTankTooltip(stand, "de"));
  });

  it("shows pack characters for session 1725 (no plan, 50k starter pack)", () => {
    const stand = readKontoStand(session1725);
    const de = kontoTankView(stand, "kein_tarif", "de");
    expect(de.title).toBe("Kein aktiver Tarif");
    expect(de.stand).toBe(`${fmtZeichen(50_000, "de")} Zeichen`);
    expect(kontoTankTooltip(stand, "de")).toContain(`${fmtZeichen(50_000, "de")} Paketzeichen (verfallen nie)`);
    expect(kontoTankTooltip(stand, "en")).toBe(
      `${fmtZeichen(50_000, "en")} pack characters (never expire)\nBasic correction: ${fmtZeichen(50_000, "en")} of ${fmtZeichen(50_000, "en")} characters free this month`,
    );
    expect(kontoTankView(stand, "kein_tarif", "fr").title).toBe("Aucun tarif actif");
    expect(kontoTankView(stand, "kein_tarif", "fr").stand).toBe(`${fmtZeichen(50_000, "fr")} caractères`);
  });

  it("keeps available characters under the bar with an active Hobby plan", () => {
    const stand = readKontoStand(sessionHobby);
    const view = kontoTankView(stand, "werte", "de");
    expect(view.title).toBe("Hobby-Tarif");
    expect(view.stand).toBe(`${fmtZeichen(6_900_549, "de")} Zeichen`);
    expect(view.subtitle).toBeNull();
    expect(view.barHidden).toBe(true);
    expect(view.barPercent).toBeNull();
    expect(view.tooltip).toContain(`${fmtZeichen(0, "de")} von ${fmtZeichen(10_000, "de")} Zeichen übrig`);
    expect(view.tooltip).toContain(`${fmtZeichen(6_900_549, "de")} Paketzeichen (verfallen nie)`);
    expect(view.showKauf).toBe(false);
  });

  it("shows zeichen.gesamt when the API still sends unbegrenzt (ignored)", () => {
    const stand = readKontoStand(sessionHobbyFlat);
    expect(stand.tarif).toEqual({ name: "Hobby-Tarif" });
    const view = kontoTankView(stand, "werte", "de");
    expect(view.title).toBe("Hobby-Tarif");
    expect(view.stand).toBe(`${fmtZeichen(6_900_549, "de")} Zeichen`);
    expect(view.stand).not.toMatch(/unbegrenzt/i);
    expect(view.tooltip).not.toMatch(/unbegrenzt/i);
    expect(view.tooltip).toContain(`${fmtZeichen(6_900_549, "de")} Paketzeichen (verfallen nie)`);
    expect(view.showKauf).toBe(false);
  });

  it("shows zero available characters and a purchase action", () => {
    const stand = readKontoStand(sessionZero);
    const view = kontoTankView(stand, "kein_tarif", "de");
    expect(view.title).toBe("Kein aktiver Tarif");
    expect(view.stand).toBe("0 Zeichen");
    expect(view.showKauf).toBe(true);
    expect(kontoKaufLabel("de")).toBe("Zeichen kaufen");
    expect(kontoKaufLabel("en")).toBe("Buy characters");
    expect(kontoKaufLabel("fr")).toBe("Acheter des caractères");
    expect(view.tooltip).toContain("Basis-Korrektur:");
    expect(view.tooltip).not.toContain("0 Paketzeichen");
  });

  it("uses the missing-balance copy when zeichen.unlesbar is true", () => {
    const stand = readKontoStand(sessionUnlesbar);
    expect(stand.unlesbar).toBe(true);
    const view = kontoTankView(stand, "werte", "de");
    expect(view.unavailable).toBe(true);
    expect(view.title).toBe("Zeichenstand nicht verfügbar");
    expect(view.showKauf).toBe(false);
    expect(view.barHidden).toBe(true);
  });

  it("defaults labels to German when sprache is omitted", () => {
    expect(kontoTankView({}, "loading").title).toBe("Tarif & Zeichen");
    expect(kontoTankView({}, "loading").title).not.toBe("Plan & characters");
    expect(uiSprache()).toBe("de");
  });

  it("uses the missing-balance copy only when the session has no figures", () => {
    expect(readKontoStand({ tarif: null })).toEqual({});
    expect(readKontoStand({ logged_in: true })).toEqual({ loggedIn: true });
    const leer = kontoTankView({}, "kein_tarif", "de");
    expect(leer.unavailable).toBe(true);
    expect(leer.title).toBe("Tarif & Zeichen");
    expect(leer.barLabel).toBe("Zeichenstand nicht verfügbar");
    expect(leer.barPercent).toBeNull();
    expect(leer.barHidden).toBe(true);
    expect(leer.showKauf).toBe(false);
    expect(leer.tooltip).toBe("Zeichenstand nicht verfügbar");
    expect(kontoTankView({}, "loading", "de").tooltip).toBe(TANK_LEER_HINT);
    expect(kontoTankView({}, "error", "de").title).toBe("Zeichenstand nicht verfügbar");
    expect(kontoTankView({}, "error", "de").tooltip).toBe(TANK_FEHLER_HINT);
    expect(kontoTankView({}, "error", "en").tooltip).toBe("The plan could not be loaded.");
  });

  it("falls back to zeichen.paket when paket_zeichen is missing", () => {
    const stand = readKontoStand({ logged_in: true, zeichen: { gesamt: 10, tarif: 0, paket: 10, unlesbar: false } });
    expect(stand.paketZeichen).toBe(10);
    expect(stand.zeichenGesamt).toBe(10);
    expect(kontoTankView(stand).title).toBe("Kein aktiver Tarif");
    expect(kontoTankView(stand).stand).toBe("10 Zeichen");
  });

  it("puts the count in guthabenStandKurz for hosts that still read the helper", () => {
    const zehn = readKontoStand(session1724);
    expect(guthabenNavLabel(zehn, "kein_tarif")).toBe("Guthaben");
    expect(guthabenStandKurz(zehn, "kein_tarif")).toBe("10 Zeichen");
    expect(guthabenNavHref(zehn, "kein_tarif", "/k", "/s")).toBe("/k");
    const zero = readKontoStand(sessionZero);
    expect(guthabenStandKurz(zero, "kein_tarif")).toBe("0 Zeichen");
    expect(guthabenNavHref(zero, "kein_tarif", "/k", "/s")).toBe("/s");
    expect(guthabenStandKurz(readKontoStand(sessionHobbyFlat), "werte")).toBe(`${fmtZeichen(6_900_549, "de")} Zeichen`);
    expect(guthabenNavLabel(zehn, "werte", "en")).toBe("Balance");
    expect(guthabenStandKurz(zehn, "werte", "en")).toBe("10 characters");
  });

  it("shows 10 available characters without a plan under the bar", () => {
    const view = kontoTankView(readKontoStand(session1724), "kein_tarif");
    expect(view.title).toBe("Kein aktiver Tarif");
    expect(view.stand).toBe("10 Zeichen");
    expect(view.subtitle).toBeNull();
    expect(view.extra).not.toBe("unbegrenzt");
  });

  it("shows 50.000 pack characters under the bar without a plan", () => {
    const view = kontoTankView(readKontoStand(session1725), "kein_tarif");
    expect(view.title).toBe("Kein aktiver Tarif");
    expect(view.stand).toBe("50.000 Zeichen");
  });

  it("uses server gesamt on flat orders (docuflat + tarif + paket)", () => {
    const stand = readKontoStand({
      logged_in: true,
      gesamt_zeichen: 29_970_721,
      paket_zeichen: 40_000,
      monat_verfuegbar: 2_000,
      monat_gesamt: 50_000,
      basiskorrektur_verfuegbar: 10_000_000,
      basiskorrektur_gesamt: 10_000_000,
      tarif: { name: "Tarif", zeichen_gesamt: 50_000, zeichen_uebrig: 2_000 },
      zeichen: {
        gesamt: 29_970_721,
        docuflat: 29_928_721,
        tarif: 2_000,
        paket: 40_000,
        hat_docuflat: true,
        tarif_ausgeschlossen: false,
        unlesbar: false,
      },
    });
    expect(stand.zeichenGesamt).toBe(29_970_721);
    expect(kontoTankView(stand, "werte").stand).toBe(`${fmtZeichen(29_970_721, "de")} Zeichen`);
    expect(stand.basiskorrekturVerfuegbar).toBe(10_000_000);
    expect(kontoTankTooltip(stand, "de")).toContain("Basis-Korrektur");
    expect(kontoTankView(stand, "werte").stand).not.toBe(`${fmtZeichen(10_000_000, "de")} Zeichen`);
  });

  it("does not show Unbegrenzt when max_chars is <= 0 without a flat plan", () => {
    const stand = readKontoStand({
      logged_in: true,
      has_flatrate: false,
      tarif: { name: "Hobby", max_chars: 0, zeichen_gesamt: 0 },
      zeichen: { gesamt: 10, paket: 10, tarif: 0 },
    });
    const view = kontoTankView(stand, "werte");
    expect(view.title).toBe("Hobby");
    expect(view.stand).toBe("10 Zeichen");
    expect(view.title.toLowerCase()).not.toContain("unbegrenzt");
    expect(view.extra).not.toBe("unbegrenzt");
    expect(guthabenNavLabel(stand, "werte")).toBe("Guthaben");
    expect(guthabenStandKurz(stand, "werte")).toBe("10 Zeichen");
    expect(guthabenStandKurz(stand, "werte")).not.toMatch(/unbegrenzt/i);
  });
});


describe("konto tank with an active Document-Flat (order context)", () => {
  const session = {
    logged_in: true,
    tarif: null,
    paket_zeichen: 2_494_579,
    docuflat_zeichen: 17_969_598,
    gesamt_zeichen: 20_464_177,
    basiskorrektur_verfuegbar: 10_000_000,
    basiskorrektur_gesamt: 10_000_000,
    zeichen: { gesamt: 20_464_177, docuflat: 17_969_598, tarif: 0, paket: 2_494_579, hat_docuflat: true, unlesbar: false },
  };

  it("reads hat_docuflat and docuflat into the stand", () => {
    const stand = readKontoStand(session);
    expect(stand.hatDocuflat).toBe(true);
    expect(stand.docuflatZeichen).toBe(17_969_598);
  });

  it("shows a short one-line title and the breakdown in the tooltip (no plan)", () => {
    const stand = readKontoStand(session);
    const view = kontoTankView(stand, "werte", "de");
    expect(view.title).toBe("Document-Flat aktiv");
    expect(view.title.length).toBeLessThanOrEqual(22);
    expect(view.stand).toBe(fmtZeichen(20_464_177, "de") + " Zeichen");
    const lines = view.tooltip.split("\n");
    expect(lines[0]).toBe("Document-Flat (dieser Auftrag): " + fmtZeichen(17_969_598, "de") + " Zeichen");
    expect(lines[1]).toBe(fmtZeichen(2_494_579, "de") + " Paketzeichen (verfallen nie)");
    expect(view.tooltip).not.toContain("Kein aktiver Tarif");
  });

  it("omits the package line when there are no package characters", () => {
    const stand = readKontoStand({ ...session, paket_zeichen: 0, zeichen: { ...session.zeichen, paket: 0 } });
    expect(kontoTankTooltip(stand, "de")).not.toContain("Paketzeichen");
  });

  it("keeps the subscription plan title and adds the Document-Flat to the tooltip", () => {
    const stand = readKontoStand({
      ...session,
      tarif: { name: "Profi", zeichen_gesamt: 50_000, zeichen_uebrig: 2_000 },
    });
    const view = kontoTankView(stand, "werte", "de");
    expect(view.title).toBe("Profi");
    expect(view.tooltip.split("\n")[0]).toContain("Document-Flat (dieser Auftrag)");
    expect(view.tooltip).toContain("2.000 von 50.000 Zeichen übrig");
  });

  it("keeps Kein aktiver Tarif without plan and without Document-Flat", () => {
    const stand = readKontoStand({ logged_in: true, paket_zeichen: 40_000, zeichen: { gesamt: 40_000, docuflat: 0, hat_docuflat: false, paket: 40_000 } });
    expect(stand.hatDocuflat).toBeUndefined();
    expect(kontoTankView(stand, "werte", "de").title).toBe("Kein aktiver Tarif");
    expect(kontoTankTooltip(stand, "de")).not.toContain("Document-Flat");
  });

  it("has short, localized titles and tooltip lines in all 7 languages", () => {
    const stand = readKontoStand(session);
    for (const lang of ["de", "en", "fr", "es", "it", "nl", "pt"] as const) {
      const view = kontoTankView(stand, "werte", lang);
      expect(view.title).toMatch(/^Document[- ]Flat \S+$/);
      expect(view.title.length).toBeLessThanOrEqual(22);
      expect(view.tooltip.split("\n")[0]).toContain(fmtZeichen(17_969_598, lang));
    }
    expect(kontoTankView(stand, "werte", "en").title).toBe("Document Flat active");
  });
});

