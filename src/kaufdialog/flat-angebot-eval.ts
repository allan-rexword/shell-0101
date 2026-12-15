import { toast } from "sonner";
import { keys } from "../runtime";
import type { KaufDialogAdapter } from "./adapter";
import { validCaseId } from "./case-id";
import {
  persistFlatAngebotHandledTs,
  pruefeDocumentFlatAngebot,
  readFlatAngebotHandledTs,
  type DocumentFlatAngebot,
} from "./flat-angebot";
import { clearPendingDocFlat, readPendingAktion } from "./pending-aktion";
import { requestDocumentFlatStatus } from "./partner";
import { kaufStandAusBestand } from "./kauf-stand-snapshot";
import { kaufStandAusRefresh, type KaufStand } from "./kauf-verbuchung";

export async function evaluateDocumentFlatAngebot(opts: {
  adapter: KaufDialogAdapter;
  baseline: KaufStand;
  noticeTs?: number | undefined;
  showAlreadyActiveToast?: boolean | undefined;
}): Promise<DocumentFlatAngebot | null> {
  const pending = readPendingAktion();
  const storageKey = keys().kaufStorage;
  const bereitsAngebotenTs = readFlatAngebotHandledTs(storageKey);
  let stand: KaufStand;
  try {
    stand = kaufStandAusRefresh(await opts.adapter.refreshSession());
  } catch {
    stand = kaufStandAusBestand(opts.adapter.bestand);
  }
  const guthaben = stand.documentFlatGuthaben ?? opts.adapter.bestand.documentFlatGuthaben ?? 0;
  const caseId = validCaseId(pending?.caseId);
  if (!caseId) return null;
  let caseStatus;
  try {
    caseStatus = await requestDocumentFlatStatus(opts.adapter.request, caseId);
  } catch {
    return null;
  }
  if (caseStatus.aktiv) {
    clearPendingDocFlat(caseId);
    if (opts.showAlreadyActiveToast !== false) {
      try { toast.success("Document-Flat ist auf diesem Auftrag bereits aktiv"); } catch { /* Optional. */ }
    }
    if (opts.noticeTs !== undefined) persistFlatAngebotHandledTs(storageKey, opts.noticeTs);
    return null;
  }
  const angebot = pruefeDocumentFlatAngebot({
    verbuchungBooked: true,
    flatPopup: opts.adapter.flatPopup,
    pending,
    caseStatus,
    guthabenNachKauf: guthaben,
    baseline: opts.baseline,
    noticeTs: opts.noticeTs,
    bereitsAngebotenTs,
  });
  if (angebot) persistFlatAngebotHandledTs(storageKey, angebot.noticeTs);
  return angebot;
}