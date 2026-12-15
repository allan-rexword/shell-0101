export { KaufDialog, type KaufAktion, type KaufDialogProps, type DocumentFlatActivationResult } from "./KaufDialog";
export { fehlendeZeichen, kaufOptionen, optimaleZeichenPakete, type KaufBedarf, type KaufOption, type KaufPosition, type KaufProdukt } from "./berechnung";
export { kassenUrl, produktDetailsUrl, oeffneKasse, oeffneCheckoutTab, reserviereCheckoutTab, schliesseReserviertenTab, mitSgoReturn } from "./kasse";
export { ZeichenSimulationHinweis, ZeichenSimulationProvider, useZeichenSimulation } from "./ZeichenSimulation";
export { resolveZeichenSimulation, ZEICHEN_SIMULATION_KEY } from "./simulation";
export { kaufKarten, readDocumentFlatGuthaben, readDocumentFlatProduktId, type KaufKarte } from "./berechnung";
export { formuliereKarte } from "./texte";
export { KaufBestandProvider, useFallDocumentFlat, useFallDocumentFlatStatus, useKaufBestandActions } from "./bestand";
export { documentFlatInput, documentFlatRestZeichen, normalizeDocumentFlatActivation, normalizeDocumentFlatStatus, readDocumentFlatKonto, verfuegbarMitDocumentFlat, type DocumentFlatInput, type DocumentFlatKonto, type DocumentFlatStatus } from "./document-flat";

export { KaufDialogProvider, createKaufDialogAdapter, useKaufDialogAdapter, type KaufDialogAdapter, type KaufSessionBestand } from "./adapter";
export { kaufBestandFromSession } from "./kauf-session";
export { PaketKaufDialog, type PaketKaufDialogProps } from "./PaketKaufDialog";
export { requestDocumentFlatActivation, requestDocumentFlatStatus, type DocumentFlatRequest } from "./partner";
export { EINMAL_ANGEBOTE, TARIFE, ZEICHEN_PAKETE } from "./produkte";
export { rueckkehrUrl } from "./rueckkehr";
export { useKaufRueckkehr, useDocumentFlatAngebotForCase, type KaufVerbuchung } from "./useKaufRueckkehr";
export { DocumentFlatAktivierenDialog, type DocumentFlatAktivierenDialogProps } from "./DocumentFlatAktivierenDialog";
export { KaufRueckkehrPage, kaufRueckkehrFallId, type KaufRueckkehrPageProps } from "./KaufRueckkehrPage";
export { validCaseId, CASE_ID_PATTERN } from "./case-id";
export {
  optionEnthaeltDocumentFlat,
  pruefeDocumentFlatAngebot,
  documentFlatGuthabenGestiegen,
  readFlatAngebotHandledTs,
  persistFlatAngebotHandledTs,
  type DocumentFlatAngebot,
} from "./flat-angebot";
export { evaluateDocumentFlatAngebot } from "./flat-angebot-eval";
export {
  clearPendingAktion, clearPendingDocFlat, markPendingAktionResume, persistPendingAktionUrl, readPendingAktion, writePendingAktion,
  PENDING_AKTION_KEY, type PendingAktion,
} from "./pending-aktion";
export {
  kaufStandAusRefresh, kaufStandGeaendert, kaufStandGeladen, kaufStandVergleichbar, pollKaufVerbuchung,
  KAUF_VERBUCHUNG_HINWEIS, KAUF_VERBUCHUNG_INTERVAL_MS, KAUF_VERBUCHUNG_TIMEOUT_MS,
  type KaufStand,
} from "./kauf-verbuchung";
export {
  dismissKaufVerbuchungToast,
  reconcileKaufVerbuchungToast,
  KAUF_VERBUCHUNG_ABGESCHLOSSEN,
  KAUF_VERBUCHUNG_REFRESHED,
  KAUF_VERBUCHUNG_TIMEOUT_HINT,
  KAUF_VERBUCHUNG_TOAST_ID,
} from "./kauf-verbuchung-toast";
export {
  clearKaufStandSnapshot, kaufStandAusBestand, readKaufStandSnapshot, resolveKaufRueckkehrBaseline, writeKaufStandSnapshot,
  KAUF_STAND_SNAPSHOT_KEY, KAUF_STAND_SNAPSHOT_MAX_AGE_MS, type KaufStandSnapshot,
} from "./kauf-stand-snapshot";
export {
  announceKaufRueckkehr, closeCheckoutTab, kaufRueckkehrHref, subscribeKaufRueckkehr,
  parseKaufRueckkehrNotice, kaufNoticeFromMessage, KAUF_CHANNEL, KAUF_STORAGE_KEY, KAUF_MESSAGE_TYPE,
} from "./kauf-sync";
