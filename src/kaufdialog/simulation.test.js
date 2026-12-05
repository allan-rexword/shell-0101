import { describe, expect, test } from "vitest";
import { DOC_FLAT_INSUFFICIENT_CODE, hasDocumentFlatSimulation, resolveKaufSimulation, resolveZeichenSimulation, simulateDocumentFlatActivation } from "./simulation";
import { TARIFE } from "./produkte";

describe("Zeichen-Simulation nur in der Vorschau", () => {
  test("URL-Wert wird übernommen und für die Sitzung gespeichert", () => {
    expect(resolveZeichenSimulation({ hostname: "localhost", search: "?sim_zeichen=150000" })).toEqual({ wert: 150_000, speichern: 150_000 });
    expect(resolveZeichenSimulation({ hostname: "localhost", stored: "150000" })).toEqual({ wert: 150_000 });
  });

  test("off löscht den gespeicherten Wert und stellt den echten Stand wieder her", () => {
    expect(resolveZeichenSimulation({ hostname: "localhost", search: "?sim_zeichen=off", stored: "150000" })).toEqual({ wert: null, loeschen: true });
  });

  test("Live ignoriert URL und gespeicherten Wert vollständig", () => {
    for (const hostname of ["organizer.example", "studio.example", "studio.example.evil.test"]) {
      expect(resolveZeichenSimulation({ hostname, search: "?sim_zeichen=150000", stored: "150000" })).toEqual({ wert: null });
    }
  });

  test("ungültige Werte erzeugen keine Simulation", () => {
    expect(resolveZeichenSimulation({ hostname: "localhost", search: "?sim_zeichen=-1" })).toEqual({ wert: null });
    expect(resolveZeichenSimulation({ hostname: "localhost", search: "?sim_zeichen=abc" })).toEqual({ wert: null });
  });
});

describe("sim_tarif", () => {
  test("jeder Katalog-Tarif und none sind gültig; unbekannte Werte nicht", () => {
    for (const t of TARIFE) {
      expect(resolveKaufSimulation("localhost", `?sim_tarif=${t.id}`)).toEqual({ tarif: t.id });
    }
    expect(resolveKaufSimulation("localhost", "?sim_tarif=none")).toEqual({ tarif: "none" });
    expect(resolveKaufSimulation("localhost", "?sim_tarif=legacy-special")).toEqual({});
  });
});

describe("Simulierte Document-Flat-Aktivierung", () => {
  test("Nur df-Schalter ersetzen den frischen GET; undefined und Zeichen-/Tarifsimulation nicht", () => {
    expect(hasDocumentFlatSimulation({})).toBe(false);
    expect(hasDocumentFlatSimulation({ tarif: "hobby" })).toBe(false);
    expect(hasDocumentFlatSimulation({ dfGuthaben: 0 })).toBe(true);
    expect(hasDocumentFlatSimulation({ dfAktiv: false })).toBe(true);
  });
  test("Guthaben 1 wird ohne API zu aktiv und Guthaben 0", () => {
    expect(simulateDocumentFlatActivation({ dfGuthaben: 1, dfAktiv: false })).toEqual({ dfGuthaben: 0, dfAktiv: true });
  });
  test("sim_df_guthaben=0 bildet den 402-Pfad mit festem Code ab", () => {
    try {
      simulateDocumentFlatActivation({ dfGuthaben: 0, dfAktiv: false });
      throw new Error("Kein Fehler ausgelöst");
    } catch (error) {
      expect(error.status).toBe(402);
      expect(error.code).toBe(DOC_FLAT_INSUFFICIENT_CODE);
      expect(error.message).toBe("Kein Document-Flat-Guthaben vorhanden.");
    }
  });
});
