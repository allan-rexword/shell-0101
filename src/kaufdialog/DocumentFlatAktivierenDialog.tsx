import { useRef, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import type { DocumentFlatActivationResult } from "./KaufDialog";
import { DOC_FLAT_INSUFFICIENT_CODE } from "./simulation";
import { clearPendingDocFlat } from "./pending-aktion";

export type DocumentFlatAktivierenDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseId: string;
  mode: "nach-kauf" | "manuell";
  guthaben?: number | undefined;
  mehrereImGuthaben?: boolean | undefined;
  onActivate: () => Promise<DocumentFlatActivationResult | unknown>;
  onAfterActivate?: (() => void | Promise<unknown>) | undefined;
  onSpaeter?: (() => void) | undefined;
};

const zahl = (n: number) => Math.round(n).toLocaleString("de-DE");

function insufficient402(error: unknown): boolean {
  return !!error && typeof error === "object" && "status" in error && error.status === 402
    && "code" in error && error.code === DOC_FLAT_INSUFFICIENT_CODE;
}

/** Document-Flat einem Auftrag zuweisen – nach Kauf oder manuell im Organizer. Startet keine Aktion. */
export function DocumentFlatAktivierenDialog({
  open,
  onOpenChange,
  caseId,
  mode,
  guthaben = 0,
  mehrereImGuthaben = false,
  onActivate,
  onAfterActivate,
  onSpaeter,
}: DocumentFlatAktivierenDialogProps) {
  const busyRef = useRef(false);
  const [activating, setActivating] = useState(false);
  const [error, setError] = useState("");

  const nachKauf = mode === "nach-kauf";

  const spaeter = () => {
    clearPendingDocFlat(caseId);
    onOpenChange(false);
    onSpaeter?.();
    toast.message("Du kannst sie später im Auftrag aktivieren");
  };

  const activate = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setActivating(true);
    setError("");
    try {
      const result = await onActivate();
      const schonAktiv = result && typeof result === "object" && "schonAktiv" in result && result.schonAktiv === true;
      clearPendingDocFlat(caseId);
      onOpenChange(false);
      if (schonAktiv) {
        toast.success("Document-Flat ist auf diesem Auftrag bereits aktiv");
      } else {
        toast.success("Document-Flat wurde für diesen Auftrag aktiviert");
      }
      void onAfterActivate?.();
    } catch (err) {
      if (insufficient402(err)) {
        setError("Kein Document-Flat-Guthaben vorhanden. Die Flat bleibt unzugeordnet in deinem Guthaben, bis du sie im Auftrag aktivierst.");
      } else {
        setError(err instanceof Error && err.message
          ? err.message
          : "Document-Flat konnte nicht aktiviert werden. Bitte versuche es erneut.");
      }
    } finally {
      busyRef.current = false;
      setActivating(false);
    }
  };

  return <Dialog open={open} onOpenChange={(next) => { if (!activating) onOpenChange(next); }}>
    <DialogContent className="max-w-lg rounded-sm" data-testid="document-flat-aktivieren-dialog">
      <DialogHeader>
        <DialogTitle>Document-Flat jetzt auf diesem Auftrag aktivieren?</DialogTitle>
        <DialogDescription asChild>
          <div className="grid gap-2 text-sm text-foreground">
            {nachKauf && <p>Nach deinem Kauf kannst du eine Document-Flat aus deinem Guthaben diesem Auftrag zuweisen.</p>}
            <p>Gilt nur für genau diesen Auftrag ({caseId}). Es wird eine Document-Flat aus deinem Guthaben verbraucht – nichts wird gekauft und keine Aktion wird gestartet.</p>
            {guthaben > 0 && <p className="tabular-nums">Verfügbares Guthaben: {zahl(guthaben)} Document-Flat{guthaben === 1 ? "" : "s"}.</p>}
            {mehrereImGuthaben && nachKauf && (
              <p className="text-muted-foreground">Es wird nur eine Flat aktiviert; das restliche Guthaben kannst du später anderen Aufträgen zuweisen.</p>
            )}
          </div>
        </DialogDescription>
      </DialogHeader>
      {error && <p role="alert" className="rounded-sm border border-destructive bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" className="rounded-sm" disabled={activating} onClick={spaeter}>Später</Button>
        <Button type="button" className="rounded-sm" disabled={activating} aria-busy={activating} onClick={() => void activate()}>
          {activating && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {activating ? "Wird aktiviert …" : "Jetzt aktivieren"}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}