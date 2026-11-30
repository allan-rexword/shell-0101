import { describe, expect, it } from "vitest";
import { fahrplanPfad } from "./api";
import { parseFahrplan, statusLabel } from "./parse";

describe("fahrplan parse", () => {
  it("builds the Partner path", () => {
    expect(fahrplanPfad("a/b")).toBe("/faelle/a%2Fb/prozess");
  });

  it("reads etappen and next_step from the Partner payload", () => {
    const doc = parseFahrplan({
      order_id: "12",
      title: "Roman",
      ziel: "selbstverlag",
      current_etappe: "manuskript_pruefen",
      next_step: { id: "analyse_start", label: "Manuskript-Analyse", status: "offen", cta: "Gutachten starten" },
      etappen: [
        {
          id: "manuskript_pruefen",
          label: "Manuskript prüfen",
          status: "offen",
          progress: { done: 0, total: 2 },
          steps: [
            { id: "analyse_start", label: "Manuskript-Analyse", status: "offen", link: { type: "intern", href: "/intern?fall=12" } },
            { id: "befunde", label: "Befunde", status: "offen" },
          ],
        },
      ],
    });
    expect(doc?.order_id).toBe("12");
    expect(doc?.etappen[0]?.steps).toHaveLength(2);
    expect(doc?.next_step?.id).toBe("analyse_start");
    expect(statusLabel("laeuft")).toBe("läuft");
  });

  it("ignores empty objects", () => {
    expect(parseFahrplan(null)).toBeNull();
    expect(parseFahrplan({})).toBeNull();
  });
});
