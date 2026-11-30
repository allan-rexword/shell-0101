import type { KaufKarte } from "./berechnung";

/** Austauschbare Textschnittstelle: Preise/Positionen bleiben ausschließlich beim Rechner. */
export function formuliereKarte(karte: KaufKarte, kontext: { aktion: string }) {
  return {
    ueberschrift: {
      mindestkauf: "Mindestkauf", tarif: "Bester Deal im Tarif", einmal: "Bester Deal als Einmalkauf", alternative: "Weitere Einmalkauf-Option",
    }[karte.art],
    begruendung: karte.option.aktivieren ? "Dein vorhandenes Guthaben für dieses Manuskript nutzen."
      : karte.art === "tarif" ? `Volle neue Tarifzeichen plus Restzeichen für dein ${kontext.aktion}.`
      : `Reicht für «${kontext.aktion}»${karte.art !== "mindestkauf" ? " – ohne Monatsabo" : " zum kleinsten Kaufpreis"}.`,
  };
}
