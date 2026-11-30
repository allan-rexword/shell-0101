import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { ArrowUpRight, BadgeCheck, Loader2, RefreshCw } from "lucide-react";
import { empfohleneKarte, enthalteneZeichen, fehlendeZeichen, kaufKarten, type KaufOption } from "./berechnung";
import { documentFlatRestZeichen, verfuegbarMitDocumentFlat, type DocumentFlatInput } from "./document-flat";
import { formuliereKarte } from "./texte";
import { oeffneKasse, produktDetailsUrl, reserviereCheckoutTab, schliesseReserviertenTab } from "./kasse";

export type KaufAktion = {
  name: string;
  /** Echte Server-Zeichen vor dem Faktor; niemals aus Wörtern schätzen. */
  zeichen?: number | undefined;
  faktor?: number | undefined;
  audio?: boolean | undefined;
};

export type DocumentFlatActivationResult = { schonAktiv?: boolean | undefined };

export type KaufDialogProps = {
  bedarf: number;
  /** Bedarf ist aus Serverwerten hochgerechnet: Bedarf und Fehlbetrag als «ca.» kennzeichnen. */
  geschaetzt?: boolean | undefined;
  verfuegbar: number;
  aktion: KaufAktion | string;
  waehrung?: string | undefined;
  aktuellerTarif?: string | undefined;
  /** Reiner Eingabewert; Laden und Aktivieren bleiben in der App-Anbindung. */
  docFlat?: DocumentFlatInput | undefined;
  documentFlatProduktId?: number | undefined;
  /** @deprecated Durch docFlat ersetzt. */
  documentFlatAktiv?: boolean | undefined;
  /** @deprecated Ohne docFlat.kannAktivieren wird keine Aktivierung angeboten. */
  documentFlatGuthaben?: number | undefined;
  documentFlatLoading?: boolean | undefined;
  documentFlatError?: string | undefined;
  onRetryDocumentFlat?: (() => void) | undefined;
  /** Muss nach erfolgreicher Aktivierung Sitzung/Fall aktualisieren; startet niemals eine Aktion. */
  onActivateDocumentFlat?: (() => Promise<DocumentFlatActivationResult | unknown>) | undefined;
  shopOrigin?: string | undefined;
  rueckkehr?: string | undefined;
  preiseUrl?: string | undefined;
  missingChars?: number | undefined;
  availableIncludesDocumentFlat?: boolean | undefined;
  onPurchaseStarted?: ((url: string, option: KaufOption) => void) | undefined;
  onClose: () => void;
  /** Auslösender Knopf für zuverlässige Fokus-Rückgabe nach Escape/Schließen. */
  returnFocus?: (() => HTMLElement | null) | undefined;
  onRefresh?: (() => void | Promise<unknown>) | undefined;
  /** Checkout return is polling GET /session; never a start. */
  verbuchungPending?: boolean | undefined;
};

const zahl = (n: number) => Math.round(n).toLocaleString("de-DE");
const geld = (n: number, waehrung: string) => n.toLocaleString("de-DE", { style: "currency", currency: waehrung, maximumFractionDigits: 2 });

function Positionsliste({ option, waehrung }: { option: KaufOption; waehrung: string }) {
  return <ul className="grid gap-1.5 text-sm">
    {option.positionen.map((p) => <li key={p.produkt.key} className="flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-1">
      <span className="min-w-0 [overflow-wrap:anywhere]">{p.menge} × {p.produkt.name}</span>
      <span className="shrink-0 font-medium tabular-nums">{geld(p.gesamtPreis, waehrung)}</span>
    </li>)}
    <li className="mt-1 flex items-center justify-between gap-4 border-t border-border pt-2 font-semibold">
      <span>Gesamt</span><span className="tabular-nums">{geld(option.gesamtPreis, waehrung)}</span>
    </li>
  </ul>;
}

function KaufenUndDetails({ option, waehrung, shopOrigin, empfohlen, onClose, preiseUrl, onPurchaseStarted, rueckkehr }: { option: KaufOption; waehrung: string; shopOrigin: string; empfohlen: boolean; onClose: () => void; preiseUrl: string; rueckkehr?: string | undefined; onPurchaseStarted?: ((url: string, option: KaufOption) => void) | undefined }) {
  return <div className="grid gap-3">
    <Button variant={empfohlen ? "default" : "outline"} className="w-full rounded-sm" onClick={() => oeffneKasse(option, shopOrigin, waehrung, onClose, onPurchaseStarted, rueckkehr)}>
      Jetzt kaufen<ArrowUpRight aria-hidden="true" />
    </Button>
    <div className="flex flex-wrap gap-x-4 gap-y-1">
      {option.positionen.map((p) => <a key={p.produkt.key} href={produktDetailsUrl(p.produkt, preiseUrl)} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground underline underline-offset-4">
        Details zum Produkt: {p.produkt.name}
      </a>)}
    </div>
  </div>;
}

/** Reine Dialog-UI; Optimierung, Document-Flat-Eingaben und Kassen-URLs liegen in separaten Modulen. */
export function KaufDialog({
  bedarf, geschaetzt = false, verfuegbar, aktion, waehrung = "EUR", aktuellerTarif,
  docFlat, documentFlatProduktId, documentFlatAktiv = false, documentFlatGuthaben = 0,
  documentFlatLoading = false, documentFlatError, onRetryDocumentFlat, onActivateDocumentFlat,
  shopOrigin = "https://shop.example", preiseUrl = "https://www.example/preise", onClose, returnFocus, onRefresh,
  availableIncludesDocumentFlat = false, missingChars, onPurchaseStarted, rueckkehr, verbuchungPending = false,
}: KaufDialogProps) {
  const fallbackFocus = useRef<HTMLElement | null>(null);
  const refreshRef = useRef(onRefresh);
  refreshRef.current = onRefresh;
  const openedRefreshRef = useRef(false);
  const activationRef = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const [activating, setActivating] = useState(false);
  const [activationError, setActivationError] = useState("");
  const [activationFallback, setActivationFallback] = useState(false);

  const eingang: DocumentFlatInput = docFlat ?? { aktiv: documentFlatAktiv, guthaben: documentFlatGuthaben, kannAktivieren: false };
  const wirksameFlat: DocumentFlatInput = activationFallback ? { ...eingang, guthaben: 0, kannAktivieren: false } : eingang;
  const flatRest = documentFlatRestZeichen(wirksameFlat, documentFlatLoading);
  const verfuegbarGesamt = availableIncludesDocumentFlat ? verfuegbar : verfuegbarMitDocumentFlat(verfuegbar, wirksameFlat, documentFlatLoading);
  // A stale zero must never close a real shortage; never offer less than the full uncovered need.
  const fehlbetrag = Math.max(fehlendeZeichen(bedarf, verfuegbarGesamt),
    typeof missingChars === "number" && Number.isFinite(missingChars) ? Math.max(0, Math.ceil(missingChars)) : 0);
  if (fehlbetrag > 0 && fallbackFocus.current === null && typeof document !== "undefined") fallbackFocus.current = document.activeElement as HTMLElement | null;

  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible") void refreshRef.current?.(); };
    if (!openedRefreshRef.current) { openedRefreshRef.current = true; refresh(); } // Auch unter StrictMode nur einmal.
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, []);
  useEffect(() => { if (fehlbetrag <= 0) onClose(); }, [fehlbetrag, onClose]);
  if (fehlbetrag <= 0) return null;

  const daten = typeof aktion === "string" ? { name: aktion } : aktion;
  const optionen = documentFlatLoading ? [] : kaufKarten({ fehlbetrag, aktuellerTarif, docFlat: wirksameFlat, documentFlatProduktId, audio: daten.audio });
  const empfehlung = documentFlatLoading ? undefined : empfohleneKarte(optionen, fehlbetrag);
  if (!documentFlatLoading && !empfehlung) return null;
  const ca = geschaetzt ? "ca. " : "";
  const rechnung = daten.zeichen !== undefined && daten.faktor !== undefined && !geschaetzt
    ? `${daten.name}: ${zahl(daten.zeichen)} Zeichen × ${daten.faktor} = ${zahl(bedarf)} Zeichen`
    : `${daten.name}: ${ca}${zahl(bedarf)} Zeichen${geschaetzt ? " (Schätzung für das ganze Manuskript)" : ""}`;

  const activate = async (option: KaufOption) => {
    if (activationRef.current || !onActivateDocumentFlat) return;
    activationRef.current = true;
    setActivating(true);
    setActivationError("");
    const tab = reserviereCheckoutTab();
    try {
      await onActivateDocumentFlat();
      setConfirming(false);
      toast.success("Document-Flat wurde für diesen Auftrag aktiviert");
      if (option.positionen.length > 0) {
        oeffneKasse(option, shopOrigin, waehrung, onClose, onPurchaseStarted, rueckkehr, tab);
        return;
      }
      schliesseReserviertenTab(tab);
      onClose();
    } catch (error) {
      schliesseReserviertenTab(tab);
      setConfirming(false);
      setActivationFallback(true);
      setActivationError(error instanceof Error && error.message
        ? error.message
        : "Document-Flat konnte nicht aktiviert werden. Du kannst sie stattdessen kaufen.");
    } finally {
      activationRef.current = false;
      setActivating(false);
    }
  };

  return <Dialog open onOpenChange={(offen) => { if (!offen) onClose(); }}>
    <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] sm:max-w-6xl overflow-y-auto rounded-sm p-4 sm:p-6" data-testid="kauf-dialog" onCloseAutoFocus={(event) => { event.preventDefault(); const target = returnFocus?.() ?? fallbackFocus.current; if (target) requestAnimationFrame(() => target.focus()); }}>
      <DialogHeader className="pr-8 text-left">
        <DialogTitle className="font-display text-2xl text-foreground">Zeichen für diese Aktion kaufen</DialogTitle>
        <DialogDescription className="grid gap-1 text-sm text-foreground">
          <span className="[overflow-wrap:anywhere]">{rechnung}</span>
          <span className="tabular-nums">verbraucht {ca}{zahl(bedarf)} Zeichen · verfügbar {zahl(verfuegbarGesamt)}{flatRest > 0 ? ` (davon Document-Flat ${zahl(flatRest)})` : ""}</span>
        </DialogDescription>
      </DialogHeader>

      {activationError && <p role="alert" className="rounded-sm border border-destructive bg-destructive/10 p-3 text-sm text-destructive">{activationError}</p>}
      {documentFlatError && <div role="alert" className="flex flex-wrap items-center gap-3 rounded-sm border border-border bg-muted p-3 text-sm text-foreground">
        <span>{documentFlatError}</span>
        {onRetryDocumentFlat && <Button type="button" variant="outline" size="sm" className="rounded-sm" onClick={onRetryDocumentFlat}>Erneut prüfen</Button>}
      </div>}

      {documentFlatLoading ? <div role="status" className="flex items-center justify-center gap-2 rounded-sm border border-border bg-card p-8 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden="true" />Dein Zeichenstand wird geprüft …</div> : <div aria-label="Kaufoptionen" className="grid items-stretch gap-4 md:grid-cols-3">
        {!optionen.some((k) => k.art === "tarif") && <p data-kauf-hinweis="tarif" className="text-xs text-muted-foreground sm:col-span-full">Ein Tarif-Upgrade gibt es hier nicht: {aktuellerTarif ? `«${aktuellerTarif}» ist bereits der höchste passende Tarif.` : "Dein aktueller Tarif ist nicht bekannt."} Daher eine weitere Einmalkauf-Option.</p>}
        {optionen.map((karte) => {
          const text = formuliereKarte(karte, { aktion: daten.name });
          const option = karte.option;
          const empfohlen = option.key === empfehlung?.option.key;
          const zeichen = enthalteneZeichen(option);
          return <article key={option.key} data-kauf-art={karte.art} data-empfohlen={empfohlen || undefined} className={`relative flex min-w-0 flex-col gap-5 rounded-md bg-card p-5 ${empfohlen ? "order-first border-2 border-primary bg-primary/5 shadow-soft md:order-none md:col-start-2 md:row-start-2" : "border border-border md:row-start-2"}`}>
            <div className="space-y-2">
              {empfohlen && <p className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground"><BadgeCheck className="size-4" aria-hidden="true" />Empfohlen</p>}
              <p className="text-xs font-semibold text-muted-foreground">{text.ueberschrift}</p>
              <h3 className="text-lg font-semibold text-foreground">{option.titel}</h3>
              <p className="font-display text-4xl font-semibold tabular-nums text-foreground">{geld(option.gesamtPreis, waehrung)}</p>
              <ul className="grid gap-1 text-sm font-semibold text-foreground">{zeichen.map((z) => <li key={z.produkt} className="[overflow-wrap:anywhere] tabular-nums">{z.produkt === "document-flat" ? `deckt dieses Manuskript vollständig ab · ${zahl(z.zeichen)} Zeichen` : z.art === "tarif" ? `+${zahl(z.zeichen)} Zeichen/Monat` : `enthält ${zahl(z.zeichen)} Zeichen`}</li>)}</ul>
              <p className="text-sm text-muted-foreground">{text.begruendung}</p>
              {karte.art === "tarif" && <p className="text-xs text-muted-foreground">Tarifpreis monatlich, ergänzende Pakete einmalig. Ersetzt deinen bisherigen Tarif.</p>}
            </div>
            <div className="mt-auto grid gap-4">
              {option.aktivieren ? <>
                <p className="text-sm text-muted-foreground">verbraucht 1 von {zahl(wirksameFlat.guthaben ?? 0)} Document-Flat-Guthaben</p>
                {option.positionen.length > 0 && <p className="text-sm text-muted-foreground">Danach die Zeichen-Pakete für {geld(option.gesamtPreis, waehrung)} an der Kasse.</p>}
                {!confirming ? <Button type="button" variant={empfohlen ? "default" : "outline"} className="w-full rounded-sm" disabled={!onActivateDocumentFlat || activating} onClick={() => { setActivationError(""); setConfirming(true); }}>Aktivieren</Button> : <div className="grid gap-3 rounded-sm border border-primary bg-primary/5 p-3" data-testid="document-flat-bestaetigung">
                  <p className="text-sm text-foreground">{option.positionen.length > 0
                    ? "Zuerst 1 Document-Flat-Guthaben diesem Auftrag zuweisen, danach die Pakete an der Kasse. Kein automatischer Start."
                    : "1 Document-Flat-Guthaben wird diesem Auftrag zugewiesen. Kein Kauf, kein automatischer Start."}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" className="rounded-sm" disabled={activating} aria-busy={activating} onClick={() => void activate(option)}>{activating && <Loader2 className="animate-spin" aria-hidden="true" />}{activating ? "Wird aktiviert …" : "Jetzt aktivieren"}</Button>
                    <Button type="button" variant="outline" className="rounded-sm" disabled={activating} onClick={() => setConfirming(false)}>Abbrechen</Button>
                  </div>
                </div>}
                {option.positionen.length > 0 && <details><summary className="cursor-pointer text-sm text-muted-foreground underline underline-offset-4">Preisdetails</summary><div className="mt-3"><Positionsliste option={option} waehrung={waehrung} /></div></details>}
              </> : <>
                <KaufenUndDetails option={option} waehrung={waehrung} shopOrigin={shopOrigin} empfohlen={empfohlen} onClose={onClose} preiseUrl={preiseUrl} onPurchaseStarted={onPurchaseStarted} rueckkehr={rueckkehr} />
                <details><summary className="cursor-pointer text-sm text-muted-foreground underline underline-offset-4">Preisdetails</summary><div className="mt-3"><Positionsliste option={option} waehrung={waehrung} /></div></details>
              </>}
            </div>
          </article>;
        })}
      </div>}

      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground" role={verbuchungPending ? "status" : undefined}>
          {verbuchungPending ? "Kauf wird verbucht …" : "Bei deiner Rückkehr wird der Zeichenstand aktualisiert. Die Aktion startet nicht automatisch."}
        </p>
        {onRefresh && <Button type="button" variant="outline" size="sm" className="w-full rounded-sm sm:w-auto" onClick={() => void onRefresh()}>
          {verbuchungPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RefreshCw aria-hidden="true" />}
          Zeichen aktualisieren
        </Button>}
      </div>
    </DialogContent>
  </Dialog>;
}
