import { createContext, useContext, type ReactNode } from "react";
import type { DocumentFlatRequest } from "./partner";
import type { KaufOption } from "./berechnung";
import { kaufStandAusBestand, writeKaufStandSnapshot } from "./kauf-stand-snapshot";
import { readPendingAktion } from "./pending-aktion";

export type KaufSessionBestand = {
  aktuellerTarif?: string | undefined;
  documentFlatGuthaben: number;
  documentFlatProduktId?: number | undefined;
  simuliert?: boolean | undefined;
  /** Server `zeichen.gesamt` / `gesamt_zeichen` (with `?auftrag=` on orders). */
  zeichenGesamt?: number | undefined;
  /** @deprecated Alias for `zeichenGesamt`; not tariff-only `tarif.zeichen_uebrig`. */
  zeichenUebrig?: number | undefined;
  /** Pack characters from GET /session `paket_zeichen`. */
  paketZeichen?: number | undefined;
};

/** The existing app client retains session, credentials, environment and error handling. */
export type KaufDialogAdapter = {
  request: DocumentFlatRequest;
  bestand: KaufSessionBestand;
  shopOrigin: string;
  preiseUrl: string;
  refreshSession: () => void | Promise<unknown>;
  rueckkehrUrl?: ((aktion?: string) => string | undefined) | undefined;
  /** `true`: Nach-Kauf-Popup für Document-Flat auf dem Auftrag (Organizer lässt weg). */
  flatPopup?: boolean | undefined;
  /** Link zurück zum Auftrag von `/kauf-rueckkehr`, wenn der Tab offen bleibt. */
  auftragHref?: ((caseId: string) => string | undefined) | undefined;
  onDocumentFlatActivated?: ((caseId: string) => void | Promise<unknown>) | undefined;
  onPurchaseStarted?: ((url: string, option: KaufOption) => void) | undefined;
  onClose?: (() => void) | undefined;
  tracking?: ((event: "purchase_started" | "document_flat_activated", data: { caseId?: string | undefined }) => void) | undefined;
};

export const createKaufDialogAdapter = (adapter: KaufDialogAdapter): KaufDialogAdapter => adapter;
const AdapterContext = createContext<KaufDialogAdapter | null>(null);
export function KaufDialogProvider({ adapter, children }: { adapter: KaufDialogAdapter; children: ReactNode }) {
  const value: KaufDialogAdapter = {
    ...adapter,
    onPurchaseStarted: (url, option) => {
      writeKaufStandSnapshot({
        aktion: readPendingAktion()?.aktion,
        stand: kaufStandAusBestand(adapter.bestand),
      });
      adapter.onPurchaseStarted?.(url, option);
    },
  };
  return <AdapterContext.Provider value={value}>{children}</AdapterContext.Provider>;
}
export function useKaufDialogAdapter(): KaufDialogAdapter {
  const adapter = useOptionalKaufDialogAdapter();
  if (!adapter) throw new Error("KaufDialogProvider fehlt.");
  return adapter;
}
export function useOptionalKaufDialogAdapter(): KaufDialogAdapter | null {
  return useContext(AdapterContext);
}
