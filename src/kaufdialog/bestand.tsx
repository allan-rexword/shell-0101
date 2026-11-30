import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { EINMAL_ANGEBOTE } from "./produkte";
import { documentFlatInput, type DocumentFlatInput, type DocumentFlatStatus } from "./document-flat";
import { useKaufSimulation } from "./ZeichenSimulation";

export type FallBestandEintrag = {
  id: string;
  document_flat?: boolean | undefined;
  document_flat_status?: DocumentFlatStatus | undefined;
};

type BestandKontext = {
  cases: readonly FallBestandEintrag[];
  overrides: Readonly<Record<string, DocumentFlatStatus>>;
  setStatus: (caseId: string, status: DocumentFlatStatus) => void;
  refreshCase?: ((caseId: string) => void | Promise<unknown>) | undefined;
};

const FallBestand = createContext<BestandKontext>({ cases: [], overrides: {}, setStatus: () => undefined });

/** Organizer-Anbindung injiziert Fallaktualisierung; das Modul selbst kennt keinen API-Client. */
export function KaufBestandProvider({ cases, refreshCase, children }: {
  cases: readonly FallBestandEintrag[];
  refreshCase?: ((caseId: string) => void | Promise<unknown>) | undefined;
  children: ReactNode;
}) {
  const [overrides, setOverrides] = useState<Readonly<Record<string, DocumentFlatStatus>>>({});
  const setStatus = useCallback((caseId: string, status: DocumentFlatStatus) => {
    setOverrides((current) => ({ ...current, [caseId]: status }));
  }, []);
  const value = useMemo(() => ({ cases, overrides, setStatus, refreshCase }), [cases, overrides, setStatus, refreshCase]);
  return <FallBestand.Provider value={value}>{children}</FallBestand.Provider>;
}

export function useFallDocumentFlatStatus(caseId?: string): DocumentFlatInput {
  const { cases, overrides } = useContext(FallBestand);
  const simulation = useKaufSimulation();
  const fall = cases.find((c) => c.id === caseId);
  const status = (caseId ? overrides[caseId] : undefined) ?? fall?.document_flat_status;
  const basis = documentFlatInput(status, fall?.document_flat === true);
  if (simulation.dfAktiv === undefined && simulation.dfGuthaben === undefined) return basis;

  const aktiv = simulation.dfAktiv ?? basis.aktiv;
  const guthaben = simulation.dfGuthaben ?? basis.guthaben ?? 0;
  const simFlatZeichen = EINMAL_ANGEBOTE.find((a) => a.id === "document-flat")?.zeichen;
  return {
    ...basis,
    aktiv,
    ausgeschoepft: aktiv ? basis.ausgeschoepft : false,
    zeichenUebrig: aktiv ? basis.zeichenUebrig ?? simFlatZeichen : 0,
    guthaben,
    // Nur die Vorschau darf kann_aktivieren allein aus simuliertem Guthaben ableiten.
    kannAktivieren: !aktiv && guthaben > 0,
  };
}

/** Kompatibler boolescher Zugriff für ältere Anzeigen; Karte 3 nutzt den vollständigen Status. */
export function useFallDocumentFlat(caseId?: string): boolean {
  return useFallDocumentFlatStatus(caseId).aktiv;
}

export function useKaufBestandActions() {
  const { setStatus, refreshCase } = useContext(FallBestand);
  return { setStatus, refreshCase };
}
