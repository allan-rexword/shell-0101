import type { KontoSprache } from "../hauptmenue/konto-stand";
import type { FahrplanSchritt } from "./types";

type T3 = Record<KontoSprache, string>;

/**
 * SM-128 r3: DE/EN/FR names for Partner-Fahrplan steps that have no app catalog entry.
 * Wording follows the Organizer (step.* / prozess.* keys). Catalog names win where a step maps to an app.
 */
export const FAHRPLAN_SCHRITT_TEXTE: Readonly<Record<string, T3>> = {
  befunde: { de: "Befunde verbessern", en: "Fix findings", fr: "Améliorer les observations" },
  stil_lektorat: { de: "Stil-Lektorat", en: "Style editing", fr: "Révision de style" },
  stilverbesserung: { de: "Punktuelle Stilverbesserung", en: "Targeted style improvement", fr: "Amélioration ponctuelle du style" },
  korrektorat: { de: "Finales Korrektorat", en: "Final proofreading", fr: "Correction finale" },
  ziel_waehlen: { de: "Verlag oder Selbstverlag", en: "Publisher or self-publishing", fr: "Maison d’édition ou autoédition" },
  verlagsexpose: { de: "Verlagsexposé", en: "Synopsis for publishers", fr: "Synopsis pour les maisons d’édition" },
  leseprobe_export: { de: "Leseprobe exportieren", en: "Export sample chapter", fr: "Exporter un extrait" },
  verlage_anschreiben: { de: "Agenturen und Verlage anschreiben", en: "Contact agencies and publishers", fr: "Contacter agences et maisons d’édition" },
  mockup3d: { de: "3D-Mockup (kostenlos)", en: "3D mockup (free)", fr: "Mockup 3D (gratuit)" },
  einreichen_print: { de: "Zur Print-Veröffentlichung einreichen", en: "Submit for print publication", fr: "Soumettre pour la publication imprimée" },
  einreichen_hoerbuch: { de: "Hörbuch einreichen", en: "Submit audiobook", fr: "Soumettre le livre audio" },
};

/** Etappen without an app catalog group (manuskript_pruefen, verlag, selbstverlag map to catalog groups). */
export const FAHRPLAN_ETAPPE_TEXTE: Readonly<Record<string, T3>> = {
  text_ueberarbeiten: { de: "Text überarbeiten", en: "Revise text", fr: "Remanier le texte" },
  ziel_waehlen: { de: "Ziel wählen", en: "Select goal", fr: "Choisir un objectif" },
  anderes: { de: "Buchdaten & Buchsatz", en: "Book details & typesetting", fr: "Données du livre et mise en pages" },
};

export const FAHRPLAN_ZIEL_TEXTE: Readonly<Record<string, T3>> = {
  verlag: { de: "Verlag", en: "Publisher", fr: "Maison d’édition" },
  selbstverlag: { de: "Selbstverlag", en: "Self-publishing", fr: "Autoédition" },
  anderes: { de: "Anderes Ziel", en: "Other goal", fr: "Autre objectif" },
};

/** Static German backend hints, keyed by the exact German source. */
const STATISCHE_HINWEISE: Readonly<Record<string, T3>> = {
  "Umschlag mit Rücken passend zum Buchsatz gestalten.": {
    de: "Umschlag mit Rücken passend zum Buchsatz gestalten.",
    en: "Design the cover with spine to match the typesetting.",
    fr: "Conçois la couverture avec le dos, assortie à ta mise en pages.",
  },
  "Kostenlos: Aus dem Umschlag entsteht ein 3D-Buchbild in vier Perspektiven.": {
    de: "Kostenlos: Aus dem Umschlag entsteht ein 3D-Buchbild in vier Perspektiven.",
    en: "Free: your cover becomes a 3D image of the book from four perspectives.",
    fr: "Gratuit : ta couverture devient une image 3D du livre sous quatre angles.",
  },
};

const LOCALE: Record<KontoSprache, string> = { de: "de-DE", en: "en-GB", fr: "fr-FR" };

function zahl(n: number, sprache: KontoSprache): string {
  try {
    return n.toLocaleString(LOCALE[sprache] ?? "de-DE");
  } catch {
    return String(n);
  }
}

function deZahl(raw: string | undefined): number {
  if (!raw) return 0;
  const n = Number(raw.replace(/[.\s\u202f\u00a0]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

/** «Too short for a Gutachten (X-Ray)» in DE/EN/FR. FR uses tu. */
export function gutachtenZuKurzText(minWords: number, words: number, sprache: KontoSprache = "de"): string {
  const min = zahl(minWords > 0 ? minWords : 2000, sprache);
  if (words > 0) {
    const n = zahl(words, sprache);
    if (sprache === "en") return `We don’t offer a Manuscript Assessment (X-Ray) for texts under ${min} words (this text: ${n} words).`;
    if (sprache === "fr") return `Nous ne proposons pas d’Expertise (X-Ray) pour les textes de moins de ${min} mots (ton texte : ${n} mots).`;
    return `Für Texte unter ${min} Wörtern bieten wir kein Gutachten (X-Ray) an (dieser Text: ${n} Wörter).`;
  }
  if (sprache === "en") return `The manuscript is shorter than ${min} words. A Manuscript Assessment (X-Ray) can’t be started yet.`;
  if (sprache === "fr") return `Ton manuscrit compte moins de ${min} mots. L’Expertise (X-Ray) ne peut pas encore être lancée.`;
  return `Das Manuskript ist kürzer als ${min} Wörter. Ein Gutachten (X-Ray) kann noch nicht gestartet werden.`;
}

const ZU_KURZ_RE = /^Für Texte unter ([\d.\s]+) Wörtern bieten wir kein .*?an(?: \(dieser Text: ([\d.\s]+) Wörter\))?\.?$/;
const KUERZER_RE = /^Das Manuskript ist kürzer als ([\d.\s]+) Wörter\./;

/**
 * Localized step hint. Prefers the backend reason code (hint_code), then recognizes the known
 * German backend sentences (older backends without hint_code), else returns the hint unchanged.
 */
export function fahrplanHinweis(step: Pick<FahrplanSchritt, "hint" | "hint_code" | "hint_params">, sprache: KontoSprache = "de"): string | undefined {
  const params = step.hint_params ?? {};
  if (step.hint_code === "gutachten_too_short") {
    return gutachtenZuKurzText(Number(params["min_words"]) || 2000, Number(params["words"]) || 0, sprache);
  }
  const raw = step.hint?.trim();
  if (!raw) return undefined;
  const statisch = STATISCHE_HINWEISE[raw];
  if (statisch) return statisch[sprache] ?? raw;
  const m = ZU_KURZ_RE.exec(raw);
  if (m) return gutachtenZuKurzText(deZahl(m[1]), deZahl(m[2]), sprache);
  const k = KUERZER_RE.exec(raw);
  if (k) return gutachtenZuKurzText(deZahl(k[1]), 0, sprache);
  return raw;
}

export function fahrplanSchrittName(id: string, sprache: KontoSprache = "de"): string | undefined {
  return FAHRPLAN_SCHRITT_TEXTE[id]?.[sprache];
}

export function fahrplanEtappeName(id: string, sprache: KontoSprache = "de"): string | undefined {
  return FAHRPLAN_ETAPPE_TEXTE[id]?.[sprache];
}

export function fahrplanZielName(ziel: string | null | undefined, sprache: KontoSprache = "de"): string | undefined {
  if (!ziel) return undefined;
  return FAHRPLAN_ZIEL_TEXTE[ziel]?.[sprache] ?? ziel;
}
