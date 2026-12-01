import { describe, expect, it } from "vitest";
import { APP_KATALOG } from "../hauptmenue/katalog";
import { applyKatalogToFahrplan } from "./katalog";
import { parseFahrplan } from "./parse";

describe("fahrplan catalog overlay", () => {
  it("relabels known steps and etappen without dropping unknown ones", () => {
    const parsed = parseFahrplan({
      order_id: "12",
      etappen: [
        {
          id: "manuskript_pruefen",
          label: "Manuskript prüfen",
          status: "offen",
          steps: [
            { id: "analyse_start", label: "Manuskript-Analyse", status: "offen", link: { app: "analyse" } },
            { id: "befunde", label: "Befunde", status: "offen" },
          ],
        },
        {
          id: "verlag",
          label: "Verlag",
          status: "offen",
          steps: [{ id: "expose", label: "Exposé", status: "offen", link: { app: "expose" } }],
        },
        {
          id: "selfpublishing",
          label: "SelfPublishing",
          status: "offen",
          steps: [
            { id: "layout", label: "Buchsatz alt", status: "offen", link: { app: "layout" } },
            { id: "selfpublishing", label: "SelfPublishing", status: "offen", link: { app: "selfpublishing" } },
          ],
        },
      ],
    });
    const doc = applyKatalogToFahrplan(parsed!);
    expect(doc.etappen.map((e) => e.label)).toEqual(["Vorbereiten und verbessern", "Self-Publishing", "Verlag suchen"]);
    expect(doc.etappen[0]?.steps.map((s) => s.label)).toEqual(["X-Ray Gutachten", "Befunde"]);
    expect(doc.etappen[1]?.steps.map((s) => s.label)).toEqual(["Buchsatz", "Veröffentlichung"]);
    expect(doc.etappen[2]?.steps[0]?.label).toBe("Exposé & Verlag");
    expect(doc.etappen[1]?.steps.find((s) => s.id === "selfpublishing")?.hint).toContain("Buchhandlungen");
  });

  it("ships EN/FR labels for every catalog app", () => {
    for (const e of APP_KATALOG) {
      expect(e.label.en.length).toBeGreaterThan(2);
      expect(e.label.fr.length).toBeGreaterThan(2);
      expect(e.claim.en.length).toBeGreaterThan(8);
      expect(e.claim.fr.length).toBeGreaterThan(8);
    }
  });
});
