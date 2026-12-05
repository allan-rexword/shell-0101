import { readKontoStand, readKontoTarif } from "../hauptmenue/konto-stand";
import { readDocumentFlatKonto } from "./document-flat";
import type { KaufSessionBestand } from "./adapter";

/** Maps GET /session (optionally `?auftrag=`) into adapter `bestand` fields — no client-side sums. */
export function kaufBestandFromSession(session: unknown): KaufSessionBestand {
  const stand = readKontoStand(session);
  const tarif = readKontoTarif(session);
  const flat = readDocumentFlatKonto(session);
  const gesamt = stand.zeichenGesamt;
  return {
    aktuellerTarif: tarif?.name,
    documentFlatGuthaben: flat.guthaben,
    documentFlatProduktId: flat.produkt_id,
    paketZeichen: stand.paketZeichen,
    zeichenGesamt: gesamt,
    zeichenUebrig: gesamt,
  };
}