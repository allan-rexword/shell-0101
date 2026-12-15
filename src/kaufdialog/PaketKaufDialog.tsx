import { useEffect, useState } from "react";
import { KaufDialog, type DocumentFlatActivationResult, type KaufDialogProps } from "./KaufDialog";
import { useKaufDialogAdapter } from "./adapter";
import { useFallDocumentFlatStatus, useKaufBestandActions } from "./bestand";
import { useKaufSimulation, useKaufSimulationSetter } from "./ZeichenSimulation";
import { requestDocumentFlatActivation, requestDocumentFlatStatus } from "./partner";
import { EINMAL_ANGEBOTE } from "./produkte";
import { DOC_FLAT_INSUFFICIENT_CODE, hasDocumentFlatSimulation, simulateDocumentFlatActivation } from "./simulation";
import type { DocumentFlatInput } from "./document-flat";
import { rueckkehrUrl } from "./rueckkehr";
import { kaufStandAusBestand, writeKaufStandSnapshot } from "./kauf-stand-snapshot";
import { clearPendingDocFlat, readPendingAktion, writePendingAktion } from "./pending-aktion";
import { optionEnthaeltDocumentFlat } from "./flat-angebot";

export type PaketKaufDialogProps = Pick<KaufDialogProps, "aktion" | "geschaetzt" | "waehrung" | "returnFocus" | "onClose"> & {
  caseId?: string | undefined;
  /** Identifies the caller; the package never starts this action (including xray). */
  mode?: "comments" | "style" | "correct" | "xray" | string | undefined;
  full_chars: number;
  /** Server total includes Document-Flat: do not add its rest a second time. */
  available_chars: number;
  missing_chars?: number | undefined;
  /** Legacy callers may supply tariff rest only; new integrations use the server total. */
  availableIncludesDocumentFlat?: boolean | undefined;
  onRefresh?: (() => void | Promise<unknown>) | undefined;
  verbuchungPending?: boolean | undefined;
};

const insufficient = (error: unknown) => !!error && typeof error === "object"
  && "status" in error && error.status === 402 && "code" in error && error.code === DOC_FLAT_INSUFFICIENT_CODE;

/** Complete reusable orchestration. Apps supply only their existing session client and callbacks. */
function flatVorherFelder(guthaben: unknown): { flatVorher?: number } {
  return typeof guthaben === "number" && Number.isFinite(guthaben) && guthaben >= 0 ? { flatVorher: guthaben } : {};
}

export function PaketKaufDialog({ caseId, full_chars, available_chars, missing_chars, availableIncludesDocumentFlat = true, onRefresh, onClose, verbuchungPending, ...props }: PaketKaufDialogProps) {
  const adapter = useKaufDialogAdapter();
  const simulation = useKaufSimulation();
  const setSimulation = useKaufSimulationSetter();
  const cached = useFallDocumentFlatStatus(caseId);
  const { setStatus, refreshCase } = useKaufBestandActions();
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(!!caseId);
  const [loadError, setLoadError] = useState("");
  const testModus = adapter.bestand.simuliert || Object.keys(simulation).length > 0;
  const simulatedFlat = hasDocumentFlatSimulation(simulation);
  const request = adapter.request;

  useEffect(() => {
    if (!caseId || simulatedFlat) { setLoading(false); setLoadError(""); return; }
    const controller = new AbortController();
    setLoading(true); setLoadError("");
    requestDocumentFlatStatus(request, caseId).then((status) => {
      if (!controller.signal.aborted) setStatus(caseId, status);
    }).catch(() => {
      if (!controller.signal.aborted) setLoadError("Dein aktueller Zeichenstand konnte nicht geladen werden. Vorläufig wird der Listenstand verwendet.");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [caseId, retry, setStatus, simulatedFlat, request]);

  const docFlat: DocumentFlatInput = caseId ? cached : {
    aktiv: false, ausgeschoepft: false, guthaben: adapter.bestand.documentFlatGuthaben, kannAktivieren: false,
  };
  const refresh = async () => {
    await adapter.refreshSession();
    await onRefresh?.();
  };
  const refreshAfterActivation = async () => {
    // A completed activation must not become a failure because a later read failed.
    await Promise.allSettled([
      Promise.resolve().then(refresh),
      Promise.resolve().then(() => caseId ? refreshCase?.(caseId) : undefined),
      Promise.resolve().then(() => caseId ? adapter.onDocumentFlatActivated?.(caseId) : undefined),
    ]);
  };
  const activate = async (): Promise<DocumentFlatActivationResult> => {
    if (!caseId) throw new Error("Document-Flat konnte nicht aktiviert werden. Du kannst sie stattdessen kaufen.");
    try {
      let schonAktiv = false;
      if (testModus) {
        const next = simulateDocumentFlatActivation(simulation, docFlat.guthaben ?? 0);
        const zeichen = EINMAL_ANGEBOTE.find((a) => a.id === "document-flat")?.zeichen ?? 0;
        setSimulation(next);
        setStatus(caseId, { aktiv: true, ausgeschoepft: false, zeichen_gesamt: zeichen, zeichen_verbraucht: 0, zeichen_uebrig: zeichen, guthaben: next.dfGuthaben ?? 0, kann_aktivieren: false });
      } else {
        const result = await requestDocumentFlatActivation(request, caseId);
        setStatus(caseId, result.status);
        schonAktiv = result.schon_aktiv;
      }
      clearPendingDocFlat(caseId);
      // Refresh in the background: a successful POST must close immediately, even if reads hang.
      void refreshAfterActivation();
      try { adapter.tracking?.("document_flat_activated", { caseId }); } catch { /* Optional analytics never changes success. */ }
      return { schonAktiv };
    } catch (error) {
      if (insufficient(error)) throw new Error("Kein Document-Flat-Guthaben vorhanden. Du kannst die Document-Flat stattdessen kaufen.");
      throw new Error("Document-Flat konnte nicht aktiviert werden. Bitte versuche es erneut oder kaufe die Document-Flat.");
    }
  };
  return <KaufDialog {...props} bedarf={full_chars} verfuegbar={available_chars} missingChars={missing_chars}
    rueckkehr={(adapter.rueckkehrUrl ?? ((aktion) => rueckkehrUrl(undefined, aktion, caseId)))(props.mode || (typeof props.aktion === "string" ? props.aktion : props.aktion.name))}
    availableIncludesDocumentFlat={availableIncludesDocumentFlat} aktuellerTarif={adapter.bestand.aktuellerTarif}
    docFlat={docFlat} documentFlatProduktId={adapter.bestand.documentFlatProduktId}
    documentFlatLoading={loading} documentFlatError={loadError || undefined}
    onRetryDocumentFlat={() => setRetry((v) => v + 1)} onActivateDocumentFlat={caseId ? activate : undefined}
    shopOrigin={adapter.shopOrigin} preiseUrl={adapter.preiseUrl} onRefresh={refresh} verbuchungPending={verbuchungPending}
    onPurchaseStarted={(url, option) => {
      try {
        const aktionId = readPendingAktion()?.aktion || (typeof props.mode === "string" ? props.mode : undefined);
        if (aktionId) {
          writePendingAktion({
            ...readPendingAktion(),
            aktion: aktionId,
            ...(caseId ? { caseId } : {}),
            ...(optionEnthaeltDocumentFlat(option) ? { docFlat: true, ...flatVorherFelder(docFlat.guthaben ?? adapter.bestand.documentFlatGuthaben) } : {}),
          });
        }
        adapter.onPurchaseStarted?.(url, option);
        writeKaufStandSnapshot({
          aktion: aktionId,
          stand: kaufStandAusBestand(adapter.bestand),
        });
        adapter.tracking?.("purchase_started", { caseId });
      } catch { /* Optional callbacks never block close. */ }
    }}
    onClose={() => { try { adapter.onClose?.(); } finally { onClose(); } }} />;
}
