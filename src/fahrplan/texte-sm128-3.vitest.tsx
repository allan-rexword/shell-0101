import { afterEach, describe, expect, it } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { applyKatalogToFahrplan } from "./katalog";
import { parseFahrplan } from "./parse";
import { FahrplanPanel } from "./FahrplanPanel";
import { fahrplanHinweis, gutachtenZuKurzText, FAHRPLAN_SCHRITT_TEXTE, FAHRPLAN_ETAPPE_TEXTE, FAHRPLAN_ZIEL_TEXTE } from "./texte";

/** Shape of the Stage /faelle/{id}/prozess answer for a 176-word text (upl-20261212-96779). */
const stage = (withCode = true) => ({
  order_id: "upl-20261212-96779",
  ziel: "selbstverlag",
  current_etappe: "manuskript_pruefen",
  next_step: { id: "befunde", label: "Befunde verbessern", status: "offen", etappe: "manuskript_pruefen", link: { app: "findings" } },
  etappen: [
    {
      id: "manuskript_pruefen", label: "Manuskript prüfen", status: "offen", progress: { done: 0, total: 2 },
      steps: [
        {
          id: "xray_gutachten", label: "X-Ray Gutachten", status: "nicht_verfuegbar", etappe: "manuskript_pruefen",
          hint: "Für Texte unter 2.000 Wörtern bieten wir kein X-Ray Gutachten an (dieser Text: 176 Wörter).",
          ...(withCode ? { hint_code: "gutachten_too_short", hint_params: { min_words: 2000, words: 176 } } : {}),
        },
        { id: "befunde", label: "Befunde verbessern", status: "offen", link: { app: "findings" } },
      ],
    },
    {
      id: "text_ueberarbeiten", label: "Text überarbeiten", status: "offen", progress: { done: 0, total: 4 },
      steps: [
        { id: "stil_lektorat", label: "Stil-Lektorat", status: "offen", link: { type: "mode", mode: "comments" } },
        { id: "produkt_feinschliff", label: "Prüfung und Feinschliff", status: "offen", link: { type: "app", app: "preview" } },
        { id: "stilverbesserung", label: "Punktuelle Stilverbesserung", status: "offen" },
        { id: "korrektorat", label: "Finales Korrektorat", status: "offen" },
      ],
    },
    {
      id: "ziel_waehlen", label: "Ziel wählen", status: "erledigt", progress: { done: 1, total: 1 },
      steps: [{ id: "ziel_waehlen", label: "Verlag oder Selbstverlag", status: "erledigt" }],
    },
    {
      id: "selbstverlag", label: "Selbstverlag", status: "offen", progress: { done: 0, total: 3 },
      steps: [
        { id: "cover_designer", label: "Cover-Designer", status: "offen", link: { app: "cover_designer" }, hint: "Umschlag mit Rücken passend zum Buchsatz gestalten." },
        { id: "mockup3d", label: "3D-Mockup (kostenlos)", status: "optional", link: { app: "mockup3d" }, hint: "Kostenlos: Aus dem Umschlag entsteht ein 3D-Buchbild in vier Perspektiven." },
        { id: "einreichen_print", label: "Zur Print-Veröffentlichung einreichen", status: "demnaechst" },
      ],
    },
  ],
});

const GERMAN = /Befunde|überarbeiten|Ziel wählen|Gutachten|Stil-Lektorat|Feinschliff|Stilverbesserung|Korrektorat|Verlag oder|Wörter|Umschlag|Kostenlos|einreichen|Selbstverlag/;

function texts(doc) {
  const out = [];
  for (const e of doc.etappen) {
    out.push(e.label);
    for (const s of e.steps) out.push(s.label, s.hint ?? "");
  }
  out.push(doc.next_step?.label ?? "");
  return out.join(" | ");
}

describe("SM-128 r3 Fahrplan step names and hints", () => {
  it("parses hint_code and hint_params", () => {
    const doc = parseFahrplan(stage());
    const x = doc.etappen[0].steps.find((s) => s.id === "xray_gutachten");
    expect(x.hint_code).toBe("gutachten_too_short");
    expect(x.hint_params).toEqual({ min_words: 2000, words: 176 });
  });

  for (const withCode of [true, false]) {
    it(`FR has no German left (${withCode ? "hint_code" : "German hint only"})`, () => {
      const doc = applyKatalogToFahrplan(parseFahrplan(stage(withCode)), "fr");
      const all = texts(doc);
      expect(all).not.toMatch(GERMAN);
      expect(all).toContain("Expertise (X-Ray)");
      expect(all).toContain("Améliorer les observations");
      expect(all).toContain("Remanier le texte");
      expect(all).toContain("Choisir un objectif");
      expect(all).toContain("Maison d’édition ou autoédition");
      expect(doc.next_step.label).toBe("Améliorer les observations");
      const x = doc.etappen.flatMap((e) => e.steps).find((s) => s.id === "xray_gutachten");
      expect(x.hint).toBe("Nous ne proposons pas d’Expertise (X-Ray) pour les textes de moins de 2\u202f000 mots (ton texte : 176 mots).");
    });

    it(`EN uses Manuscript Assessment (X-Ray) (${withCode ? "hint_code" : "German hint only"})`, () => {
      const doc = applyKatalogToFahrplan(parseFahrplan(stage(withCode)), "en");
      const all = texts(doc);
      expect(all).not.toMatch(GERMAN);
      expect(all).toContain("Manuscript Assessment (X-Ray)");
      expect(all).toContain("Fix findings");
      const x = doc.etappen.flatMap((e) => e.steps).find((s) => s.id === "xray_gutachten");
      expect(x.hint).toBe("We don’t offer a Manuscript Assessment (X-Ray) for texts under 2,000 words (this text: 176 words).");
    });
  }

  it("DE keeps German and fixes the product name", () => {
    const doc = applyKatalogToFahrplan(parseFahrplan(stage(false)), "de");
    const x = doc.etappen.flatMap((e) => e.steps).find((s) => s.id === "xray_gutachten");
    expect(x.label).toBe("Gutachten (X-Ray)");
    expect(x.hint).toBe("Für Texte unter 2.000 Wörtern bieten wir kein Gutachten (X-Ray) an (dieser Text: 176 Wörter).");
    expect(doc.etappen.map((e) => e.label)).toEqual(["Vorbereiten und verbessern", "Text überarbeiten", "Ziel wählen", "Self-Publishing"]);
  });

  it("recognizes the no-word-count variant and leaves unknown hints alone", () => {
    expect(fahrplanHinweis({ hint: "Das Manuskript ist kürzer als 2.000 Wörter. Ein X-Ray-Gutachten kann noch nicht gestartet werden." }, "fr")).toBe(
      "Ton manuscrit compte moins de 2\u202f000 mots. L’Expertise (X-Ray) ne peut pas encore être lancée.",
    );
    expect(fahrplanHinweis({ hint: "Etwas anderes" }, "fr")).toBe("Etwas anderes");
    expect(fahrplanHinweis({}, "fr")).toBeUndefined();
  });

  it("all tables are complete, use (X-Ray) names, tu in FR, kostenlos never gratis", () => {
    const tables = [FAHRPLAN_SCHRITT_TEXTE, FAHRPLAN_ETAPPE_TEXTE, FAHRPLAN_ZIEL_TEXTE];
    const all = [];
    for (const t of tables) for (const v of Object.values(t)) {
      expect(Object.keys(v).sort()).toEqual(["de", "en", "es", "fr", "it", "nl", "pt"]);
      all.push(v);
    }
    for (const l of ["de", "en", "fr", "es", "it", "nl", "pt"]) {
      all.push({ [l]: gutachtenZuKurzText(2000, 176, l) }, { [l]: gutachtenZuKurzText(2000, 0, l) });
    }
    for (const v of all) {
      for (const [l, s] of Object.entries(v)) {
        expect(s.replace(/\(X-Ray\)/g, "")).not.toMatch(/X-Ray/);
        if (l === "fr") expect(s).not.toMatch(/\b(vous|votre|vos)\b/i);
        if (l === "de") expect(s.toLowerCase()).not.toContain("gratis");
        // EU wave 1: informal address, no "gratis"
        if (["es", "it", "nl", "pt"].includes(l)) expect(s.toLowerCase()).not.toMatch(/\bgratis\b/);
        if (l === "es") expect(s).not.toMatch(/\busted(es)?\b/i);
        if (l === "nl") expect(s).not.toMatch(/\b(u|uw)\b/);
        if (l === "pt") expect(s).not.toMatch(/\bvocê\b/i);
        if (l !== "de") expect(s).not.toMatch(/[äöüß]/);
      }
    }
  });
});

describe("SM-128 r3 panel spacing", () => {
  let root;
  let host;
  afterEach(async () => {
    if (root) await act(async () => root.unmount());
    host?.remove();
    root = null;
  });

  it("separates labels from status words in the text/accessible name (FR)", async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    await act(async () => {
      root.render(<FahrplanPanel open onOpenChange={() => {}} orderId="upl-20261212-96779" sprache="fr" fetchFahrplan={async () => stage(true)} />);
    });
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    const text = document.body.textContent.replace(/\s+/g, " ");
    expect(text).toContain("Améliorer les observations ouvert");
    expect(text).toContain("Préparer et améliorer en cours");
    expect(text).toContain("Objectif : Autoédition");
    expect(text).not.toMatch(/observationsouvert|améliareren|amélioreren/);
    expect(text).not.toMatch(GERMAN);
  });
});
