import { EINMAL_ANGEBOTE, TARIFE, ZEICHEN_PAKETE } from "./produkte";
import type { DocumentFlatInput } from "./document-flat";

export { readDocumentFlatGuthaben, readDocumentFlatProduktId } from "./document-flat";
export type { DocumentFlatInput } from "./document-flat";

/** Öffentliche, Organizer-unabhängige Produktdarstellung für Kaufdialog und Kasse. */
export type KaufProdukt = {
  key: string;
  name: string;
  preisEur: number;
  zeichen: number;
  wooId: number;
  wooIdStage?: number | undefined;
  art: "zeichenpaket" | "einmal" | "tarif";
};

export type KaufPosition = {
  produkt: KaufProdukt;
  menge: number;
  gesamtPreis: number;
};

export type KaufOption = {
  key: string;
  titel: string;
  positionen: KaufPosition[];
  gesamtPreis: number;
  paketAnzahl: number;
  deckung: number;
  mitGrundprodukt: boolean;
  aktivieren?: boolean;
};

export type KaufBedarf = {
  fehlbetrag: number;
  /** Name des aktuellen Tarifs aus /session; unbekannte Tarife erzeugen kein Upgrade. */
  aktuellerTarif?: string | undefined;
  /** Reiner Fallstatuseingabewert; API-Aufrufe gehören in die jeweilige App-Anbindung. */
  docFlat?: DocumentFlatInput | undefined;
  /** Optionale produkt_id aus /session; ohne sie gelten die zentralen Preismodell-IDs. */
  documentFlatProduktId?: number | undefined;
  /** @deprecated Zusammen mit documentFlatGuthaben durch docFlat ersetzt. */
  documentFlatAktiv?: boolean | undefined;
  /** @deprecated Ohne kannAktivieren wird daraus aus Sicherheitsgründen keine Aktivierung abgeleitet. */
  documentFlatGuthaben?: number | undefined;
  /** Monatstarife und Tages-Pass decken Audio nicht; Document-Flat und Pakete bleiben möglich. */
  audio?: boolean | undefined;
};

const flatIstAktiv = (bedarf: KaufBedarf): boolean => bedarf.docFlat
  ? bedarf.docFlat.aktiv === true && bedarf.docFlat.ausgeschoepft !== true
  : bedarf.documentFlatAktiv === true;

const flatGuthaben = (bedarf: KaufBedarf): number => {
  const wert = bedarf.docFlat?.guthaben ?? bedarf.documentFlatGuthaben ?? 0;
  return Number.isSafeInteger(wert) && wert > 0 ? wert : 0;
};

const flatKannAktivieren = (bedarf: KaufBedarf): boolean => !flatIstAktiv(bedarf)
  && bedarf.docFlat?.kannAktivieren === true && flatGuthaben(bedarf) > 0;

const paketProdukt = (p: (typeof ZEICHEN_PAKETE)[number]): KaufProdukt => ({
  key: `zeichen-${p.zeichen}`,
  name: `${p.zeichen.toLocaleString("de-DE")} Zeichen`,
  preisEur: p.preisEur,
  zeichen: p.zeichen,
  wooId: p.wooId,
  art: "zeichenpaket",
});

const PAKETE = ZEICHEN_PAKETE.map(paketProdukt);
const EINHEIT = Math.min(...ZEICHEN_PAKETE.map((p) => p.zeichen));

function position(produkt: KaufProdukt, menge = 1): KaufPosition {
  return { produkt, menge, gesamtPreis: produkt.preisEur * menge };
}

function paketeAusDp(dp: Array<KaufPosition[] | undefined>, index: number): KaufPosition[] {
  return (dp[index] ?? []).map((p) => ({ ...p, produkt: p.produkt }));
}

/** Günstigster Paket-Mix; Überdeckung und beliebige Stückzahlen sind erlaubt. */
export function optimaleZeichenPakete(fehlbetrag: number): KaufPosition[] {
  if (!Number.isFinite(fehlbetrag) || fehlbetrag <= 0) return [];
  const ziel = Math.ceil(fehlbetrag / EINHEIT);
  const kosten = new Array<number>(ziel + 1).fill(Number.POSITIVE_INFINITY);
  const anzahl = new Array<number>(ziel + 1).fill(Number.POSITIVE_INFINITY);
  const dp = new Array<KaufPosition[] | undefined>(ziel + 1);
  kosten[0] = 0;
  anzahl[0] = 0;
  dp[0] = [];

  for (let i = 1; i <= ziel; i += 1) {
    for (const produkt of PAKETE) {
      const schritte = produkt.zeichen / EINHEIT;
      const vorher = Math.max(0, i - schritte);
      const preis = (kosten[vorher] ?? Infinity) + produkt.preisEur;
      const menge = (anzahl[vorher] ?? Infinity) + 1;
      if (preis > (kosten[i] ?? Infinity) || (preis === kosten[i] && menge >= (anzahl[i] ?? Infinity))) continue;
      kosten[i] = preis;
      anzahl[i] = menge;
      const bisher = paketeAusDp(dp, vorher);
      const vorhanden = bisher.find((p) => p.produkt.key === produkt.key);
      if (vorhanden) {
        vorhanden.menge += 1;
        vorhanden.gesamtPreis += produkt.preisEur;
      } else bisher.push(position(produkt));
      dp[i] = bisher;
    }
  }
  return dp[ziel] ?? [];
}

function option(grundprodukt: KaufProdukt | null, rest: number, kompletterFehlbetrag: number): KaufOption {
  const pakete = optimaleZeichenPakete(rest);
  const positionen: KaufPosition[] = [];
  for (const p of [...(grundprodukt ? [position(grundprodukt)] : []), ...pakete]) {
    const existing = positionen.find((v) => v.produkt.key === p.produkt.key);
    if (existing) { existing.menge += p.menge; existing.gesamtPreis += p.gesamtPreis; }
    else positionen.push({ ...p });
  }
  positionen.sort((a, b) => a.produkt.key.localeCompare(b.produkt.key));
  const paketAnzahl = pakete.reduce((summe, p) => summe + p.menge, 0);
  const deckung = positionen.reduce((summe, p) => summe + p.produkt.zeichen * p.menge, 0);
  const grundName = grundprodukt?.name;
  const paketName = pakete.length ? `${paketAnzahl} × Zeichen-Paket${paketAnzahl === 1 ? "" : "e"}` : "";
  return {
    key: positionen.map((p) => `${p.produkt.key}:${p.menge}`).join("+"),
    titel: [grundName, paketName].filter(Boolean).join(" + ") || "Zeichen-Pakete",
    positionen,
    gesamtPreis: positionen.reduce((summe, p) => summe + p.gesamtPreis, 0),
    paketAnzahl,
    deckung: Math.max(deckung, kompletterFehlbetrag),
    mitGrundprodukt: grundprodukt !== null,
  };
}

/** Preis, dann weniger Pakete, dann Variante ohne zusätzliches Grundprodukt. */
export function vergleicheKaufOptionen(a: KaufOption, b: KaufOption): number {
  return a.gesamtPreis - b.gesamtPreis
    || a.paketAnzahl - b.paketAnzahl
    || Number(a.mitGrundprodukt) - Number(b.mitGrundprodukt);
}

function tarifIndex(name: string | undefined): number {
  if (!name) return -1;
  const gelesen = name.toLocaleLowerCase("de-DE").replace(/[^a-z]/g, "");
  const normal = gelesen.replace(/autor(?!h)/g, "author");
  return TARIFE.findIndex((t) => {
    const id = t.id.toLocaleLowerCase("de-DE");
    const bezeichnung = t.name.toLocaleLowerCase("de-DE");
    return normal === id || normal === bezeichnung || normal.includes(id) || normal.includes(bezeichnung);
  });
}

function einmalProdukt(id: "document-flat" | "tages-pass"): KaufProdukt {
  const angebot = EINMAL_ANGEBOTE.find((a) => a.id === id);
  if (!angebot) throw new Error("Einmalangebot fehlt im Preismodell.");
  return {
    key: angebot.id,
    name: angebot.title,
    preisEur: angebot.preisEur,
    zeichen: angebot.zeichen,
    wooId: angebot.wooId,
    wooIdStage: angebot.wooIdStage,
    art: "einmal",
  };
}

function tarifProdukt(index: number): KaufProdukt {
  const tarif = TARIFE[index];
  if (!tarif?.wooId) throw new Error("Tarif fehlt im Preismodell.");
  return {
    key: `tarif-${tarif.id}`,
    name: `${tarif.name} (monatlich)`,
    preisEur: tarif.monatEur,
    zeichen: tarif.zeichen ?? 0,
    wooId: tarif.wooId,
    art: "tarif",
  };
}

/** Alle zulässigen Kandidaten, beste Empfehlung zuerst. Bei Fehlbetrag 0 bleibt die Liste leer. */
export function kaufOptionen(bedarf: KaufBedarf): KaufOption[] {
  const fehlbetrag = Math.ceil(bedarf.fehlbetrag);
  if (!Number.isFinite(fehlbetrag) || fehlbetrag <= 0) return [];
  const kandidaten = [option(null, fehlbetrag, fehlbetrag)];

  if (!flatIstAktiv(bedarf)) {
    const flat = einmalProdukt("document-flat");
    const produktId = bedarf.documentFlatProduktId;
    const mitServerProdukt = Number.isSafeInteger(produktId) && (produktId ?? 0) > 0
      ? { ...flat, wooId: produktId as number, wooIdStage: produktId as number }
      : flat;
    kandidaten.push(option(mitServerProdukt, Math.max(0, fehlbetrag - flat.zeichen), fehlbetrag));
  }

  if (bedarf.audio !== true) {
    const tagesPass = einmalProdukt("tages-pass");
    kandidaten.push(option(tagesPass, Math.max(0, fehlbetrag - tagesPass.zeichen), fehlbetrag));

    const aktuell = tarifIndex(bedarf.aktuellerTarif);
    if (aktuell >= 0) {
      for (let i = aktuell + 1; i < TARIFE.length; i += 1) {
        if (!TARIFE[i]?.zeichen || !TARIFE[i]?.wooId) continue;
        const upgrade = tarifProdukt(i);
        kandidaten.push(option(upgrade, Math.max(0, fehlbetrag - upgrade.zeichen), fehlbetrag));
      }
    }
  }

  return kandidaten.sort(vergleicheKaufOptionen);
}

export function fehlendeZeichen(bedarf: number, verfuegbar: number): number {
  if (!Number.isFinite(bedarf) || !Number.isFinite(verfuegbar)) return 0;
  return Math.max(0, Math.ceil(bedarf - verfuegbar));
}

export type KaufKarte = { art: "mindestkauf" | "tarif" | "einmal" | "alternative"; option: KaufOption };

const DOCUMENT_FLAT_ZEICHEN = EINMAL_ANGEBOTE.find((a) => a.id === "document-flat")?.zeichen ?? 0;

function deckendeKarten(karten: readonly KaufKarte[], fehlbetrag: number): KaufKarte[] {
  return karten.filter((k) => k.option.deckung >= fehlbetrag);
}

/** Free Document-Flat activation (or combo) beats revenue; otherwise the most expensive covering card. */
export function empfohleneKarte(karten: readonly KaufKarte[], fehlbetrag: number): KaufKarte | undefined {
  const deckend = deckendeKarten(karten, fehlbetrag);
  const aktivierung = deckend.find((k) => k.option.aktivieren === true);
  if (aktivierung) return aktivierung;
  return deckend.reduce<KaufKarte | undefined>((best, k) => !best || k.option.gesamtPreis > best.option.gesamtPreis ? k : best, undefined);
}

export function enthalteneZeichen(option: KaufOption): Array<{ produkt: string; zeichen: number; art: KaufProdukt["art"] }> {
  const pakete = option.positionen.filter((p) => Number.isFinite(p.produkt.zeichen) && p.produkt.zeichen > 0)
    .map((p) => ({ produkt: p.produkt.key, zeichen: p.produkt.zeichen * p.menge, art: p.produkt.art }));
  if (!option.aktivieren) return pakete;
  const flat = EINMAL_ANGEBOTE.find((p) => p.id === "document-flat");
  return flat ? [{ produkt: flat.id, zeichen: flat.zeichen, art: "einmal" }, ...pakete] : pakete;
}

function aktivierungsKarte(bedarf: KaufBedarf, fehlbetrag: number): KaufOption | undefined {
  if (!flatKannAktivieren(bedarf)) return undefined;
  const flatZeichen = DOCUMENT_FLAT_ZEICHEN;
  if (fehlbetrag <= flatZeichen) {
    return {
      key: "document-flat-aktivieren",
      titel: "Document-Flat auf diesem Auftrag aktivieren",
      positionen: [],
      gesamtPreis: 0,
      paketAnzahl: 0,
      deckung: flatZeichen,
      mitGrundprodukt: true,
      aktivieren: true,
    };
  }
  const pakete = optimaleZeichenPakete(fehlbetrag - flatZeichen);
  const paketAnzahl = pakete.reduce((summe, p) => summe + p.menge, 0);
  const paketDeckung = pakete.reduce((summe, p) => summe + p.produkt.zeichen * p.menge, 0);
  const paketName = `${paketAnzahl} × Zeichen-Paket${paketAnzahl === 1 ? "" : "e"}`;
  return {
    key: `document-flat-aktivieren+${pakete.map((p) => `${p.produkt.key}:${p.menge}`).join("+")}`,
    titel: `Document-Flat aktivieren + ${paketName}`,
    positionen: pakete,
    gesamtPreis: pakete.reduce((summe, p) => summe + p.gesamtPreis, 0),
    paketAnzahl,
    deckung: flatZeichen + paketDeckung,
    mitGrundprodukt: true,
    aktivieren: true,
  };
}

/** Volles neues Tarifkontingent ergänzt die Restzeichen: fehlbetrag = Bedarf minus Rest. */
export function kaufKarten(bedarf: KaufBedarf): KaufKarte[] {
  // Unbekannter Tarifname (z. B. Woo-Abo-Bezeichnung) darf die Upgrade-Karte nie stumm entfernen.
  const kandidaten = kaufOptionen({ ...bedarf, aktuellerTarif: tarifIndex(bedarf.aktuellerTarif) >= 0 ? bedarf.aktuellerTarif : TARIFE[0].name });
  if (!kandidaten.length) return [];
  const tarifOptionen = kandidaten.filter((o) => o.positionen.some((p) => p.produkt.art === "tarif"));
  // Ein Tarif ist immer nur ein Upgrade; er wird niemals als zusätzlicher Mindestkauf verkauft.
  const einzel = kandidaten.filter((o) => !o.positionen.some((p) => p.produkt.art === "tarif"));
  const flat = einzel.find((o) => o.positionen.some((p) => p.produkt.key === "document-flat"));
  const karten: KaufKarte[] = [];
  const genutzt = new Set<string>();
  const aktivierung = aktivierungsKarte(bedarf, Math.ceil(bedarf.fehlbetrag));
  const einmal = aktivierung ?? flat;
  // Gleiche Warenkörbe werden nie in zwei Karten angeboten.
  const add = (art: KaufKarte["art"], o?: KaufOption) => {
    if (!o || genutzt.has(o.key)) return;
    genutzt.add(o.key); karten.push({ art, option: o });
  };
  // Ist die Flat wirklich am günstigsten, bleibt sie der Mindestkauf; Einmalkauf rückt nach.
  const billigste = einzel[0];
  add("mindestkauf", billigste);
  add("tarif", tarifOptionen[0]);
  if (!flatIstAktiv(bedarf)) {
    add("einmal", einmal?.key === billigste?.key ? einzel.find((o) => !genutzt.has(o.key)) : einmal);
  }
  const paketAlternativen = PAKETE.map((p) => option(p, Math.max(0, bedarf.fehlbetrag - p.zeichen), bedarf.fehlbetrag));
  for (const o of [...einzel, ...paketAlternativen].sort(vergleicheKaufOptionen)) {
    if (karten.length === 3) break;
    add("alternative", o);
  }
  return karten;
}
