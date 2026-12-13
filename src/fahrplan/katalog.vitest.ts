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
            { id: "editor", label: "Editor", status: "offen", link: { app: "editor" } },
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
    expect(doc.etappen[0]?.steps.map((s) => s.label)).toEqual(["Gutachten (X-Ray)", "Textbuddy Editor", "Befunde verbessern"]);
    expect(doc.etappen[1]?.steps.map((s) => s.label)).toEqual(["Buchsatz", "Veröffentlichung"]);
    expect(doc.etappen[2]?.steps[0]?.label).toBe("Exposé & Verlag");
    expect(doc.etappen[1]?.steps.find((s) => s.id === "selfpublishing")?.hint).toBe("In Buchhandlungen und Online-Shops");
  });

  it("ships EN/FR labels for every catalog app", () => {
    const editor = APP_KATALOG.find((e) => e.id === "editor");
    expect(editor?.label).toEqual({ de: "Textbuddy Editor", en: "Textbuddy Editor", fr: "Éditeur Textbuddy", es: "Textbuddy Editor", it: "Textbuddy Editor", nl: "Textbuddy Editor", pt: "Textbuddy Editor" });
    expect(editor?.claim.de).toBe("Text lesen, bearbeiten und automatisch verbessern");
    const pub = APP_KATALOG.find((e) => e.id === "selfpublishing");
    expect(pub?.label.de).toBe("Veröffentlichung");
    expect(pub?.claim).toMatchObject({
      de: "In Buchhandlungen und Online-Shops",
      en: "In bookstores and online shops",
      fr: "En librairie et dans les boutiques en ligne",
    });
    expect(pub?.claim.de.toLowerCase()).not.toContain("veröffentlichen");
    expect(pub?.claim.en.toLowerCase()).not.toContain("publish");
    expect(pub?.claim.fr.toLowerCase()).not.toContain("publier");
    for (const e of APP_KATALOG) {
      expect(e.label.en.length).toBeGreaterThan(2);
      expect(e.label.fr.length).toBeGreaterThan(2);
      expect(e.claim.en.length).toBeGreaterThan(8);
      expect(e.claim.fr.length).toBeGreaterThan(8);
    }
  });
});
