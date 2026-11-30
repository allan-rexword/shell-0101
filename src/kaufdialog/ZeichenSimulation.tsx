import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { keys } from "../runtime";
import { resolveZeichenSimulation, resolveKaufSimulation, previewSimulationHost, type KaufSimulation } from "./simulation";

const ZeichenSimulationContext = createContext<number | null>(null);
const KaufSimulationContext = createContext<KaufSimulation>({});
const KaufSimulationSetterContext = createContext<(next: KaufSimulation) => void>(() => undefined);
export const useKaufSimulation = () => useContext(KaufSimulationContext);
export const useKaufSimulationSetter = () => useContext(KaufSimulationSetterContext);

/** Liest URL/sessionStorage erst nach der Hydration; auf Live-Hosts bleibt der Wert immer null. */
export function ZeichenSimulationProvider({ children }: { children: ReactNode }) {
  const [wert, setWert] = useState<number | null>(null);
  const [kauf, setKauf] = useState<KaufSimulation>({});
  useEffect(() => {
    let stored: string | null = null;
    try { stored = window.sessionStorage.getItem(keys().simZeichen); } catch { /* Optionaler Speicher. */ }
    const entscheid = resolveZeichenSimulation({ hostname: window.location.hostname, search: window.location.search, stored });
    try {
      if (entscheid.loeschen) window.sessionStorage.removeItem(keys().simZeichen);
      if (entscheid.speichern !== undefined) window.sessionStorage.setItem(keys().simZeichen, String(entscheid.speichern));
    } catch { /* Die Simulation funktioniert auch ohne Speicher für diese Seite. */ }
    setWert(entscheid.wert);
    let kaufStored: string | null = null;
    try { kaufStored = window.sessionStorage.getItem(keys().simKauf); } catch { /* Optional. */ }
    const neueKaufSimulation = resolveKaufSimulation(window.location.hostname, window.location.search, kaufStored);
    if (previewSimulationHost(window.location.hostname)) {
      try {
        if (entscheid.loeschen) window.sessionStorage.removeItem(keys().simKauf);
        else window.sessionStorage.setItem(keys().simKauf, JSON.stringify(neueKaufSimulation));
      } catch { /* Optional. */ }
    }
    setKauf(neueKaufSimulation);
  }, []);
  const setKaufSimulation = useCallback((next: KaufSimulation) => {
    if (!previewSimulationHost(window.location.hostname)) return;
    setKauf(next);
    try { window.sessionStorage.setItem(keys().simKauf, JSON.stringify(next)); } catch { /* Optional. */ }
  }, []);
  return <KaufSimulationSetterContext.Provider value={setKaufSimulation}><KaufSimulationContext.Provider value={kauf}><ZeichenSimulationContext.Provider value={wert}>{children}</ZeichenSimulationContext.Provider></KaufSimulationContext.Provider></KaufSimulationSetterContext.Provider>;
}

export const useZeichenSimulation = () => useContext(ZeichenSimulationContext);

export function ZeichenSimulationHinweis() {
  const wert = useZeichenSimulation();
  const kauf = useKaufSimulation();
  if (wert === null && Object.keys(kauf).length === 0) return null;
  return <div role="status" className="border-b border-primary/40 bg-secondary px-4 py-2 text-center text-sm font-semibold text-secondary-foreground">
    Testmodus: {wert !== null ? `verfügbare Zeichen simuliert (${wert.toLocaleString("de-DE")}). ` : ""}{kauf.tarif ? `Tarif: ${kauf.tarif}. ` : ""}{kauf.dfGuthaben !== undefined ? `Document-Flat-Guthaben: ${kauf.dfGuthaben}. ` : ""}{kauf.dfAktiv !== undefined ? `Document-Flat ${kauf.dfAktiv ? "aktiv" : "inaktiv"}. ` : ""}Keine Änderung am Konto.
  </div>;
}
