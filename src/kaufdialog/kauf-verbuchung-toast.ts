import { toast } from "sonner";
import { KAUF_VERBUCHUNG_HINWEIS } from "./kauf-verbuchung";

export const KAUF_VERBUCHUNG_TOAST_ID = "kauf-verbuchung";
export const KAUF_VERBUCHUNG_TIMEOUT_HINT =
  "Falls der Kauf noch nicht sichtbar ist, tippe auf «Zeichen aktualisieren».";
export const KAUF_VERBUCHUNG_REFRESHED = "Zeichen aktualisiert";
export const KAUF_VERBUCHUNG_ABGESCHLOSSEN = "Kauf abgeschlossen. Dein Guthaben ist aktualisiert.";

type ToastPhase = "idle" | "loading" | "hint";

let phase: ToastPhase = "idle";
let onQuoteResolved: (() => void) | undefined;

export function kaufVerbuchungToastPhase(): ToastPhase {
  return phase;
}

export function registerKaufVerbuchungQuoteResolved(handler: (() => void) | undefined): void {
  onQuoteResolved = handler;
}

function notifyQuoteResolved(): void {
  try {
    onQuoteResolved?.();
  } catch {
    /* Optional hook must not break toast updates. */
  }
}

export function resetKaufVerbuchungToastForTests(): void {
  phase = "idle";
  onQuoteResolved = undefined;
  toast.dismiss(KAUF_VERBUCHUNG_TOAST_ID);
}

export function showKaufVerbuchungLoading(): void {
  phase = "loading";
  toast.loading(KAUF_VERBUCHUNG_HINWEIS, { id: KAUF_VERBUCHUNG_TOAST_ID });
}

export function showKaufVerbuchungBooked(): void {
  phase = "idle";
  toast.success("Guthaben aktualisiert. Du kannst die Aktion jetzt starten.", { id: KAUF_VERBUCHUNG_TOAST_ID });
}

/** Fresh return without a loaded baseline: credit is assumed current after the first session read. */
export function showKaufVerbuchungAbgeschlossen(): void {
  phase = "idle";
  toast.success(KAUF_VERBUCHUNG_ABGESCHLOSSEN, { id: KAUF_VERBUCHUNG_TOAST_ID });
}

/** Non-loading hint after session poll ends without a rising balance. */
export function showKaufVerbuchungTimeoutHint(): void {
  phase = "hint";
  toast.dismiss(KAUF_VERBUCHUNG_TOAST_ID);
  toast.message(KAUF_VERBUCHUNG_TIMEOUT_HINT, { id: KAUF_VERBUCHUNG_TOAST_ID, duration: Infinity });
}

export function dismissKaufVerbuchungToast(): void {
  phase = "idle";
  toast.dismiss(KAUF_VERBUCHUNG_TOAST_ID);
}

/**
 * After a quote refresh: dismiss on sufficient balance, or replace a loading toast with a static hint.
 * Resolving sufficient balance also stops background session polling.
 */
export function reconcileKaufVerbuchungToast(shortfall: boolean): void {
  if (phase === "idle") return;
  if (!shortfall) {
    phase = "idle";
    toast.success(KAUF_VERBUCHUNG_REFRESHED, { id: KAUF_VERBUCHUNG_TOAST_ID, duration: 4000 });
    notifyQuoteResolved();
    return;
  }
  if (phase === "loading") {
    phase = "hint";
    toast.dismiss(KAUF_VERBUCHUNG_TOAST_ID);
    toast.message(KAUF_VERBUCHUNG_TIMEOUT_HINT, { id: KAUF_VERBUCHUNG_TOAST_ID, duration: Infinity });
    notifyQuoteResolved();
  }
}