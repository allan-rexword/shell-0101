import { keys } from "../runtime";

export type KontoSprache = "de" | "en" | "fr";

export type Tarif = {
  name?: string;
  gesamt?: number;
  uebrig?: number;
  erneuertAm?: string;
  unbegrenzt?: boolean;
  ausgeschoepft?: boolean;
  bonus?: number;
};

export type TankStatus = "loading" | "error" | "kein_tarif" | "werte";

export type KontoStand = {
  tarif?: Tarif | null;
  hasFlatrate?: boolean;
  paketZeichen?: number;
  /** Tarif rest (konto-wide); not LanguageTool / Basis-Korrektur. */
  monatVerfuegbar?: number;
  /** Tarif maximum per period. */
  monatGesamt?: number;
  /** Free basic spell-check quota; never treat as purchasable character balance. */
  basiskorrekturVerfuegbar?: number;
  basiskorrekturGesamt?: number;
  /** Server total: docuflat + tarif + paket (with `?auftrag=` when on an order). */
  zeichenGesamt?: number;
  unlesbar?: boolean;
  loggedIn?: boolean;
};

export type KontoTankView = {
  title: string;
  subtitle: string | null;
  extra: string | null;
  /** Compact count under the tariff bar; not repeated as the title. */
  stand: string | null;
  tooltip: string;
  barPercent: number | null;
  barHidden: boolean;
  barLabel: string;
  showKauf: boolean;
  unavailable: boolean;
};

const LOCALE: Record<KontoSprache, string> = { de: "de-DE", en: "en-US", fr: "fr-FR" };

const TEXT = {
  de: {
    tarifZeichen: "Tarif & Zeichen",
    keinTarif: "Kein aktiver Tarif",
    verfuegbar: (n: string) => `${n} Zeichen verfügbar`,
    paket: (n: string) => `${n} Paketzeichen (verfallen nie)`,
    monat: (a: string, b: string) => `Basis-Korrektur: ${a} von ${b} Zeichen in diesem Monat frei`,
    nichtVerfuegbar: "Zeichenstand nicht verfügbar",
    kaufen: "Zeichen kaufen",
    unbegrenzt: "unbegrenzt",
    unbegrenztTip: "Unbegrenzte Zeichen",
    ausgeschoepft: "Kontingent ausgeschöpft",
    uebrig: (a: string, b: string) => `${a} von ${b} Zeichen übrig`,
    bonus: (n: string) => ` (inkl. ${n} Bonuszeichen)`,
    erneuert: (d: string) => `, erneuert am ${d}`,
    balkenStand: (p: number) => `Zeichenstand ${p} Prozent`,
    balkenMonat: (p: number) => `Monatskontingent ${p} Prozent`,
    balkenUnbegrenzt: "Unbegrenzte Zeichen",
    flatrate: "Flatrate",
    guthabenNav: "Guthaben",
    guthabenStand: (n: string) => `${n} Zeichen`,
  },
  en: {
    tarifZeichen: "Plan & characters",
    keinTarif: "No active plan",
    verfuegbar: (n: string) => `${n} characters available`,
    paket: (n: string) => `${n} pack characters (never expire)`,
    monat: (a: string, b: string) => `Basic correction: ${a} of ${b} characters free this month`,
    nichtVerfuegbar: "Character balance unavailable",
    kaufen: "Buy characters",
    unbegrenzt: "unlimited",
    unbegrenztTip: "Unlimited characters",
    ausgeschoepft: "Quota exhausted",
    uebrig: (a: string, b: string) => `${a} of ${b} characters remaining`,
    bonus: (n: string) => ` (incl. ${n} bonus characters)`,
    erneuert: (d: string) => `, renews on ${d}`,
    balkenStand: (p: number) => `Character balance ${p} percent`,
    balkenMonat: (p: number) => `Monthly allowance ${p} percent`,
    balkenUnbegrenzt: "Unlimited characters",
    flatrate: "Flat rate",
    guthabenNav: "Balance",
    guthabenStand: (n: string) => `${n} characters`,
  },
  fr: {
    tarifZeichen: "Tarif et caractères",
    keinTarif: "Aucun tarif actif",
    verfuegbar: (n: string) => `${n} caractères disponibles`,
    paket: (n: string) => `${n} caractères pack (n’expirent jamais)`,
    monat: (a: string, b: string) => `Correction de base : ${a} sur ${b} caractères gratuits ce mois-ci`,
    nichtVerfuegbar: "Solde de caractères indisponible",
    kaufen: "Acheter des caractères",
    unbegrenzt: "illimité",
    unbegrenztTip: "Caractères illimités",
    ausgeschoepft: "Contingent épuisé",
    uebrig: (a: string, b: string) => `${a} sur ${b} caractères restants`,
    bonus: (n: string) => ` (dont ${n} caractères bonus)`,
    erneuert: (d: string) => `, renouvelé le ${d}`,
    balkenStand: (p: number) => `Solde de caractères ${p} pour cent`,
    balkenMonat: (p: number) => `Quota mensuel ${p} pour cent`,
    balkenUnbegrenzt: "Caractères illimités",
    flatrate: "Forfait",
    guthabenNav: "Solde",
    guthabenStand: (n: string) => `${n} caractères`,
  },
} as const;

export const TANK_LEER_HINT = "Tarif und Zeichenstand sind noch nicht verfügbar.";
export const TANK_KEIN_TARIF_HINT = "Kein aktiver Tarif.";
export const TANK_FEHLER_HINT = "Tarif konnte nicht geladen werden.";

const HINT: Record<KontoSprache, { leer: string; fehler: string }> = {
  de: { leer: TANK_LEER_HINT, fehler: TANK_FEHLER_HINT },
  en: { leer: "Plan and character balance are not available yet.", fehler: "The plan could not be loaded." },
  fr: { leer: "Le tarif et le solde de caractères ne sont pas encore disponibles.", fehler: "Impossible de charger le tarif." },
};

const TARIF_QUELLEN = ["tarif", "plan", "kontingent"] as const;

export function fmtZeichen(n: number, sprache: KontoSprache = "de"): string {
  return n.toLocaleString(LOCALE[sprache]);
}

function zahl(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isFinite(v) && v >= 0) return v;
  if (typeof v === "string" && /^\d+$/.test(v)) return Number(v);
  return undefined;
}

function text(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

function datum(iso: string, sprache: KontoSprache): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(LOCALE[sprache]);
}

function validSprache(v: string): v is KontoSprache {
  return /^(de|en|fr)$/i.test(v);
}

/** UI language: `?lang=`, then stored explicit choice (`storageKeys.lang`), otherwise `"de"`. Never `navigator.languages`. */
export function uiSprache(storageKey: string = keys().lang): KontoSprache {
  if (typeof window === "undefined") return "de";
  try {
    const param = new URLSearchParams(window.location.search).get("lang") || "";
    if (validSprache(param)) {
      const lang = param.toLowerCase() as KontoSprache;
      window.localStorage.setItem(storageKey, lang);
      return lang;
    }
  } catch {
    /* stored choice next */
  }
  try {
    const stored = window.localStorage.getItem(storageKey) || "";
    if (validSprache(stored)) return stored.toLowerCase() as KontoSprache;
  } catch {
    /* default de */
  }
  return "de";
}

function pick(objs: Record<string, unknown>[], keys: string[]): unknown {
  for (const o of objs) for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k];
  return undefined;
}

/** Same field map as host `readTarif` (app-shell), so session `tarif` can live on the stand. */
export function readKontoTarif(data: unknown): Tarif | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  const objs = [
    ...TARIF_QUELLEN.map((k) => d[k]).filter((v): v is Record<string, unknown> => !!v && typeof v === "object"),
    d,
  ];
  const name =
    text(pick(objs.slice(0, -1), ["name"])) ?? text(d["tarif"]) ?? text(d["plan"]) ?? text(d["tarif_name"]) ?? text(d["plan_name"]);
  const gesamt = zahl(pick(objs, ["zeichen_gesamt", "gesamt", "total_chars"]));
  const verbraucht = zahl(pick(objs, ["zeichen_verbraucht", "verbraucht", "used_chars"]));
  const uebrigDirekt = zahl(pick(objs, ["zeichen_uebrig", "uebrig", "remaining_chars"]));
  const erneuertAm = text(pick(objs, ["erneuert_am", "renews_at"]));
  const out: Tarif = {};
  if (name) out.name = name;
  if (pick(objs, ["unbegrenzt", "unlimited"]) === true) out.unbegrenzt = true;
  if (pick(objs, ["ausgeschoepft", "exhausted"]) === true) out.ausgeschoepft = true;
  const bonus = zahl(pick(objs, ["bonus_zeichen", "bonus_chars"]));
  if (bonus && bonus > 0) out.bonus = bonus;
  if (gesamt && gesamt > 0) {
    const uebrig = uebrigDirekt ?? (verbraucht !== undefined ? Math.max(0, gesamt - verbraucht) : undefined);
    if (uebrig !== undefined) {
      out.gesamt = gesamt;
      out.uebrig = Math.min(uebrig, gesamt);
    }
  }
  if (erneuertAm) out.erneuertAm = erneuertAm;
  return out.name || out.gesamt || out.unbegrenzt || out.ausgeschoepft ? out : null;
}

export function readKontoStand(data: unknown): KontoStand {
  if (!data || typeof data !== "object") return {};
  const d = data as Record<string, unknown>;
  const zeichen = d["zeichen"] && typeof d["zeichen"] === "object" ? (d["zeichen"] as Record<string, unknown>) : undefined;
  const stand: KontoStand = {};
  if (d["logged_in"] === true) stand.loggedIn = true;
  if (d["logged_in"] === false) stand.loggedIn = false;
  if (zeichen?.["unlesbar"] === true) stand.unlesbar = true;
  if (d["has_flatrate"] === true || d["hasFlatrate"] === true) stand.hasFlatrate = true;
  const paket = zahl(d["paket_zeichen"]) ?? zahl(d["paketZeichen"]) ?? zahl(zeichen?.["paket"]);
  if (paket !== undefined) stand.paketZeichen = paket;
  const monatVerfuegbar = zahl(d["monat_verfuegbar"]) ?? zahl(d["monatVerfuegbar"]);
  const monatGesamt = zahl(d["monat_gesamt"]) ?? zahl(d["monatGesamt"]);
  if (monatVerfuegbar !== undefined) stand.monatVerfuegbar = monatVerfuegbar;
  if (monatGesamt !== undefined) stand.monatGesamt = monatGesamt;
  const basiskorrekturVerfuegbar =
    zahl(d["basiskorrektur_verfuegbar"]) ?? zahl(d["basiskorrekturVerfuegbar"]);
  const basiskorrekturGesamt = zahl(d["basiskorrektur_gesamt"]) ?? zahl(d["basiskorrekturGesamt"]);
  if (basiskorrekturVerfuegbar !== undefined) stand.basiskorrekturVerfuegbar = basiskorrekturVerfuegbar;
  if (basiskorrekturGesamt !== undefined) stand.basiskorrekturGesamt = basiskorrekturGesamt;
  const zeichenGesamt = zahl(zeichen?.["gesamt"]) ?? zahl(d["gesamt_zeichen"]) ?? zahl(d["zeichen_gesamt"]) ?? zahl(d["zeichenGesamt"]);
  if (zeichenGesamt !== undefined) stand.zeichenGesamt = zeichenGesamt;
  const tarif = readKontoTarif(data);
  if (tarif) stand.tarif = tarif;
  return stand;
}

export function hatAktivenTarif(stand: KontoStand): boolean {
  if (stand.hasFlatrate) return true;
  const t = stand.tarif;
  return Boolean(t && (t.name || t.unbegrenzt || t.ausgeschoepft || t.gesamt));
}

export function hatKontoZahlen(stand: KontoStand): boolean {
  if (stand.unlesbar) return false;
  if (stand.zeichenGesamt !== undefined) return true;
  if (stand.paketZeichen !== undefined) return true;
  if (stand.monatGesamt !== undefined) return true;
  const t = stand.tarif;
  return Boolean(t && (t.unbegrenzt || t.ausgeschoepft || (t.gesamt && t.uebrig !== undefined)));
}

export function istUnbegrenzt(stand: KontoStand): boolean {
  const t = stand.tarif;
  return Boolean(t?.unbegrenzt || (stand.hasFlatrate && !(t?.gesamt && t.gesamt > 0)));
}

export function verfuegbarZeichen(stand: KontoStand): number {
  if (stand.unlesbar) return 0;
  return stand.zeichenGesamt ?? 0;
}

export function tankPercent(t: Tarif): number | null {
  return t.unbegrenzt ? 100 : t.ausgeschoepft ? 0 : t.gesamt ? Math.round(((t.uebrig ?? 0) / t.gesamt) * 100) : null;
}

export function tankTooltip(t: Tarif, sprache: KontoSprache = "de"): string | null {
  const tx = TEXT[sprache];
  const erneuerung = t.erneuertAm ? tx.erneuert(datum(t.erneuertAm, sprache)) : "";
  if (t.unbegrenzt) return `${tx.unbegrenztTip}${erneuerung}`;
  if (t.ausgeschoepft) return `${tx.ausgeschoepft}${erneuerung}`;
  if (!t.gesamt || t.uebrig === undefined) return null;
  let s = tx.uebrig(fmtZeichen(t.uebrig, sprache), fmtZeichen(t.gesamt, sprache));
  if (t.bonus) s += tx.bonus(fmtZeichen(t.bonus, sprache));
  return s + erneuerung;
}

function paketZeile(stand: KontoStand, sprache: KontoSprache): string | null {
  if (!stand.paketZeichen || stand.paketZeichen <= 0) return null;
  return TEXT[sprache].paket(fmtZeichen(stand.paketZeichen, sprache));
}

function basiskorrekturZeile(stand: KontoStand, sprache: KontoSprache): string | null {
  if (!stand.basiskorrekturGesamt || stand.basiskorrekturGesamt <= 0 || stand.basiskorrekturVerfuegbar === undefined) return null;
  return TEXT[sprache].monat(
    fmtZeichen(stand.basiskorrekturVerfuegbar, sprache),
    fmtZeichen(stand.basiskorrekturGesamt, sprache),
  );
}

function tarifZeile(stand: KontoStand, sprache: KontoSprache): string | null {
  if (!hatAktivenTarif(stand)) return null;
  if (stand.tarif) return tankTooltip(stand.tarif, sprache);
  if (stand.hasFlatrate) return TEXT[sprache].unbegrenztTip;
  return null;
}

export function kontoTankTooltip(stand: KontoStand, sprache: KontoSprache = "de"): string | null {
  const parts = [tarifZeile(stand, sprache), paketZeile(stand, sprache), basiskorrekturZeile(stand, sprache)].filter(
    (x): x is string => Boolean(x),
  );
  return parts.length ? parts.join("\n") : null;
}

function statusHinweis(status: TankStatus, sprache: KontoSprache): string {
  if (status === "error") return HINT[sprache].fehler;
  if (status === "loading") return HINT[sprache].leer;
  return TEXT[sprache].nichtVerfuegbar;
}

function basiskorrekturPercent(stand: KontoStand): number | null {
  if (stand.basiskorrekturGesamt && stand.basiskorrekturGesamt > 0 && stand.basiskorrekturVerfuegbar !== undefined) {
    return Math.round((stand.basiskorrekturVerfuegbar / stand.basiskorrekturGesamt) * 100);
  }
  return null;
}

function tarifMonatPercent(stand: KontoStand): number | null {
  if (stand.monatGesamt && stand.monatGesamt > 0 && stand.monatVerfuegbar !== undefined) {
    return Math.round((stand.monatVerfuegbar / stand.monatGesamt) * 100);
  }
  return null;
}

function balken(stand: KontoStand, unbegrenzt: boolean): { percent: number | null; hidden: boolean; monat: boolean } {
  if (unbegrenzt) return { percent: null, hidden: true, monat: false };
  if (hatAktivenTarif(stand) && stand.tarif?.gesamt && stand.tarif.gesamt > 0) {
    const percent = tankPercent(stand.tarif);
    if (percent === null || percent <= 0) return { percent: null, hidden: true, monat: false };
    return { percent, hidden: false, monat: false };
  }
  const basisPercent = basiskorrekturPercent(stand);
  if (basisPercent !== null) return { percent: basisPercent, hidden: false, monat: true };
  const percent = tarifMonatPercent(stand);
  if (percent === null) return { percent: null, hidden: true, monat: true };
  return { percent, hidden: false, monat: true };
}

function fehlstandTitel(stand: KontoStand, status: TankStatus, sprache: KontoSprache): string {
  const tx = TEXT[sprache];
  if (status === "loading") return tx.tarifZeichen;
  if (stand.unlesbar || stand.loggedIn === false || status === "error") return tx.nichtVerfuegbar;
  return tx.tarifZeichen;
}

export function kontoTankView(stand: KontoStand, status: TankStatus = "werte", sprache: KontoSprache = "de"): KontoTankView {
  const tx = TEXT[sprache];
  if (!hatKontoZahlen(stand)) {
    return {
      title: fehlstandTitel(stand, status, sprache),
      subtitle: null,
      extra: null,
      stand: null,
      tooltip: statusHinweis(status, sprache),
      barPercent: null,
      barHidden: true,
      barLabel: tx.nichtVerfuegbar,
      showKauf: false,
      unavailable: true,
    };
  }

  const unbegrenzt = istUnbegrenzt(stand);
  const verfuegbar = verfuegbarZeichen(stand);
  const title = hatAktivenTarif(stand)
    ? stand.tarif?.name ?? (stand.hasFlatrate ? tx.flatrate : tx.keinTarif)
    : tx.keinTarif;
  const standKurz = unbegrenzt ? tx.unbegrenzt : tx.guthabenStand(fmtZeichen(verfuegbar, sprache));
  const gauge = balken(stand, unbegrenzt);
  const tooltip =
    kontoTankTooltip(stand, sprache) ?? (unbegrenzt ? tx.unbegrenztTip : hatAktivenTarif(stand) ? tx.tarifZeichen : tx.keinTarif);

  return {
    title,
    subtitle: null,
    extra: null,
    stand: standKurz,
    tooltip,
    barPercent: gauge.hidden ? null : gauge.percent,
    barHidden: gauge.hidden,
    barLabel: unbegrenzt
      ? tx.balkenUnbegrenzt
      : gauge.hidden || gauge.percent === null
        ? tx.keinTarif
        : gauge.monat
          ? tx.balkenMonat(gauge.percent)
          : tx.balkenStand(gauge.percent),
    showKauf: !unbegrenzt && verfuegbar === 0,
    unavailable: false,
  };
}

export function kontoKaufLabel(sprache: KontoSprache = "de"): string {
  return TEXT[sprache].kaufen;
}

export function guthabenNavLabel(_stand?: KontoStand, _status?: TankStatus, sprache: KontoSprache = "de"): string {
  return TEXT[sprache].guthabenNav;
}

/** Compact count for the account submenu; not used as a top-level nav label. */
export function guthabenStandKurz(stand: KontoStand, status: TankStatus = "werte", sprache: KontoSprache = "de"): string | null {
  return kontoTankView(stand, status, sprache).stand;
}

export function guthabenNavHref(stand: KontoStand, status: TankStatus, kontoHref: string, shopHref: string): string {
  return kontoTankView(stand, status).showKauf ? shopHref : kontoHref;
}
