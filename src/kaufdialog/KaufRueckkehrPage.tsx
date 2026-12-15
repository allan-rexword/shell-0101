import { useEffect, useState } from "react";
import { Button } from "../ui/button";
import { announceKaufRueckkehr, closeCheckoutTab } from "./kauf-sync";
import { validCaseId } from "./case-id";
import { readPendingAktion } from "./pending-aktion";

export type KaufRueckkehrPageProps = {
  /** Vom Adapter: Link zum Auftrag, wenn der Schließen-Tab fehlschlägt. */
  auftragHref?: ((caseId: string) => string | undefined) | undefined;
};

/** Auftrag der Kauf-Rückkehr: sgo_case aus der URL, sonst die Vormerkung vom Kaufstart (localStorage, auch aus anderem Tab). */
export function kaufRueckkehrFallId(): string | undefined {
  return caseIdFromUrl();
}

function caseIdFromUrl(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const params = new URL(window.location.href).searchParams;
    return validCaseId(params.get("sgo_case")) ?? validCaseId(readPendingAktion()?.caseId);
  } catch {
    return validCaseId(readPendingAktion()?.caseId);
  }
}

function aktionFromUrl(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const params = new URL(window.location.href).searchParams;
    return params.get("sgo_aktion")?.trim() || readPendingAktion()?.aktion;
  } catch {
    return readPendingAktion()?.aktion;
  }
}

/** Host-Route `/kauf-rueckkehr`: weckt die App per BroadcastChannel und schließt den Checkout-Tab. */
export function KaufRueckkehrPage({ auftragHref }: KaufRueckkehrPageProps) {
  const [tabOffen, setTabOffen] = useState(false);
  const [caseId, setCaseId] = useState<string | undefined>();
  const [zielHref, setZielHref] = useState<string | undefined>();

  useEffect(() => {
    const aktion = aktionFromUrl();
    const fall = caseIdFromUrl();
    setCaseId(fall);
    announceKaufRueckkehr(aktion);
    const closed = closeCheckoutTab();
    setTabOffen(!closed);
    if (!closed && fall && auftragHref) {
      try { setZielHref(auftragHref(fall)); } catch { /* Optional. */ }
    }
  }, [auftragHref]);

  if (!tabOffen) {
    return <p role="status" className="p-6 text-sm text-muted-foreground">Du wirst zurück zur App geleitet …</p>;
  }

  return <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 p-6 text-center">
    <p className="text-sm text-foreground">Der Kauf ist verbucht. Du kannst diesen Tab schließen oder direkt zum Auftrag zurückkehren.</p>
    {zielHref && caseId ? (
      <Button asChild className="rounded-sm">
        <a href={zielHref}>Zurück zum Auftrag</a>
      </Button>
    ) : caseId ? (
      <p className="text-xs text-muted-foreground">Auftrag {caseId} – öffne die App im anderen Tab.</p>
    ) : null}
  </div>;
}