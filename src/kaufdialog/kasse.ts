import { toast } from "sonner";
import { shopStageHostname } from "../runtime";
import type { KaufOption, KaufProdukt } from "./berechnung";
import { rueckkehrUrl } from "./rueckkehr";
import { uiSprache } from "../hauptmenue/konto-stand";

function sichereRueckkehr(rueckkehr?: string): string | undefined {
  try {
    if (!rueckkehr) return undefined;
    const parsed = new URL(rueckkehr);
    return rueckkehrUrl(
      rueckkehr,
      parsed.searchParams.get("sgo_aktion") || undefined,
      parsed.searchParams.get("sgo_case") || undefined,
    );
  } catch {
    return undefined;
  }
}

/** Hängt sgo_return nur an HTTPS-Ziele; ungültige Rückkehr-Adressen bleiben weg. SM-150: sgo_lang=<uiSprache> geht immer mit, damit Warenkorb/Kasse in der App-Sprache öffnen. */
export function mitSgoReturn(href: string, rueckkehr?: string): string {
  const sicher = sichereRueckkehr(rueckkehr);
  try {
    const dest = new URL(href);
    if (dest.protocol !== "https:" || dest.username || dest.password) return href;
    if (sicher) {
      dest.searchParams.set("sgo_return", sicher);
      dest.searchParams.set("return", sicher);
    }
    dest.searchParams.set("sgo_lang", uiSprache());
    return dest.href;
  } catch {
    return href;
  }
}

/** Direkter Woo-Kassenhandoff: sgo_cart verlangt serverseitigen Warenkorbersatz; Shopausführung nicht garantiert. */
export function kassenUrl(option: KaufOption, shopOrigin: string, waehrung = "EUR", rueckkehr?: string): string {
  const origin = new URL(shopOrigin);
  if (origin.protocol !== "https:") throw new Error("Die Kasse benötigt eine HTTPS-Adresse.");
  const stageHost = shopStageHostname();
  const stage = Boolean(stageHost && origin.hostname === stageHost) || origin.hostname === "shop-stage.example";
  const cart = option.positionen.map((p) => {
    const id = stage ? p.produkt.wooIdStage ?? p.produkt.wooId : p.produkt.wooId;
    return `${id}:${p.menge}`;
  }).join(",");
  const sicher = sichereRueckkehr(rueckkehr);
  const encoded = sicher ? encodeURIComponent(sicher) : "";
  return `${origin.origin}/kasse/?sgo_cart=${cart}&currency=${encodeURIComponent(waehrung)}${encoded ? `&sgo_return=${encoded}&return=${encoded}` : ""}&sgo_lang=${uiSprache()}`;
}

/** Dezenter Deep-Link auf die zentrale Produktübersicht; keine zweite Preisquelle. */
export function produktDetailsUrl(produkt: KaufProdukt, preiseUrl: string): string {
  return `${preiseUrl}#${produkt.key}`;
}

const KASSEN_BLOCKIERT = "Der Browser hat den neuen Tab blockiert.";

function oeffneBlockiertenLink(url: string): void {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.referrerPolicy = "no-referrer";
  document.body.append(link);
  link.click();
  link.remove();
}

function hinweisKasseBlockiert(url: string): void {
  try {
    toast.warning(KASSEN_BLOCKIERT, {
      description: "Öffne Kasse oder Shop über den Link.",
      action: { label: "Link öffnen", onClick: () => oeffneBlockiertenLink(url) },
    });
  } catch {
    /* Optionaler Hinweis. */
  }
}

/**
 * Reserviert synchron einen neuen Tab unter der User-Geste.
 * Kein Feature-String `noopener`/`noreferrer` (liefert immer null) und kein benanntes Target.
 */
export function reserviereCheckoutTab(): Window | null {
  let tab: Window | null = null;
  try {
    tab = window.open("about:blank", "_blank");
  } catch {
    return null;
  }
  if (!tab || tab.closed) return null;
  try { tab.opener = null; } catch { /* Reverse-Tabnabbing-Schutz; Cross-Origin darf scheitern. */ }
  return tab;
}

export function schliesseReserviertenTab(tab: Window | null | undefined): void {
  if (!tab) return;
  try {
    if (!tab.closed) tab.close();
  } catch {
    /* Platzhalter-Tab; Schließen ist best effort. */
  }
}

function setzeCheckoutLocation(tab: Window, url: string): boolean {
  try {
    tab.location.href = url;
    return !tab.closed;
  } catch {
    return false;
  }
}

/**
 * Neuer Tab mit noopener-Sicherheit. `window.open(..., "noopener")` liefert immer null,
 * deshalb zuerst about:blank ohne Feature-String, opener kappen, dann Location setzen.
 * Opener-postMessage entfällt dann; BroadcastChannel/localStorage bleiben der Kanal.
 * `reserviert` überspringt window.open — für Aktivierung nach await, ohne neue Geste.
 */
export function oeffneCheckoutTab(url: string, reserviert?: Window | null): boolean {
  const tab = reserviert !== undefined ? reserviert : reserviereCheckoutTab();
  if (!tab || tab.closed || !setzeCheckoutLocation(tab, url)) {
    hinweisKasseBlockiert(url);
    return false;
  }
  return true;
}

/** Checkout always navigates a fresh tab, never reuses a stale named cart or this window. */
export function oeffneKasse(option: KaufOption, shopOrigin: string, waehrung: string, onClose: () => void, onPurchaseStarted?: (url: string, option: KaufOption) => void, rueckkehr?: string, reserviert?: Window | null): boolean {
  const url = kassenUrl(option, shopOrigin, waehrung, rueckkehr);
  const opened = reserviert !== undefined ? oeffneCheckoutTab(url, reserviert) : oeffneCheckoutTab(url);
  try { onClose(); } catch { /* Schließen darf den Kassen-Tab nicht verhindern. */ }
  try { onPurchaseStarted?.(url, option); } catch { /* Optionaler Callback darf den geöffneten Tab nicht rückgängig machen. */ }
  return opened;
}
