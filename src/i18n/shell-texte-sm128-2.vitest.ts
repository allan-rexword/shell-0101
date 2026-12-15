import { describe, expect, it } from "vitest";
import { SHELL_TEXTE } from "./shell-texte";
import { statusLabel } from "../fahrplan/parse";

describe("shell texts, SM-128 round 2", () => {
  it("has the same keys in de, en and fr", () => {
    const keys = Object.keys(SHELL_TEXTE.de).sort();
    expect(Object.keys(SHELL_TEXTE.en).sort()).toEqual(keys);
    expect(Object.keys(SHELL_TEXTE.fr).sort()).toEqual(keys);
  });
  it("has the translated menu, upload and close labels", () => {
    expect(SHELL_TEXTE.de.appWechseln).toBe("App wechseln");
    expect(SHELL_TEXTE.fr.close).toBe("Fermer");
    expect(SHELL_TEXTE.en.close).toBe("Close");
    expect(SHELL_TEXTE.de.close).toBe("Schließen");
    expect(SHELL_TEXTE.fr.keinAuftrag).toBe("Aucune commande ouverte.");
  });
  it("has no German umlauts or vous-forms in en/fr texts", () => {
    for (const lang of ["en", "fr"] as const) {
      for (const v of Object.values(SHELL_TEXTE[lang])) {
        expect(v).not.toMatch(/[äöüß]/);
        expect(v).not.toMatch(/\b(vous|votre|vos)\b/i);
      }
    }
  });
  it("translates fahrplan status labels", () => {
    expect(statusLabel("laeuft")).toBe("läuft");
    expect(statusLabel("laeuft", "en")).toBe("in progress");
    expect(statusLabel("erledigt", "fr")).toBe("terminé");
    expect(statusLabel("unbekannt" as never, "fr")).toBe("ouvert");
  });
});
