import { QueryClient } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import { Hauptmenue, ShellProvider } from "../../src/index.ts";
import { testShellConfig } from "../../src/test/fixture-apps.ts";

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const params = new URLSearchParams(window.location.search);
const stand = params.get("stand");
const fahrplan = params.get("fahrplan");

const konto =
  stand === "kein-tarif"
    ? { zeichenGesamt: 50_000, paketZeichen: 50_000, monatVerfuegbar: 50_000, monatGesamt: 50_000 }
    : { zeichenGesamt: 6_900_549, paketZeichen: 6_900_549 };
const tarif = stand === "kein-tarif" ? null : { name: "Hobby", gesamt: 10_000, uebrig: 4_000 };
const kontext = fahrplan === "0" ? {} : { auftrag: "12" as const, ...(fahrplan === "off" ? { fahrplan: false as const } : {}) };

createRoot(document.getElementById("root")!).render(
  <ShellProvider config={testShellConfig({ aktuelleApp: "organizer" })} queryClient={queryClient}>
    <Hauptmenue
      aktuelleApp="organizer"
      auth="user"
      kontext={kontext}
      konto={konto}
      tankStatus="werte"
      tarif={tarif}
    />
  </ShellProvider>,
);
