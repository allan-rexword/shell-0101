import { QueryClient } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import { Hauptmenue, ShellProvider } from "../../src/index.ts";
import { testShellConfig } from "../../src/test/fixture-apps.ts";

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

createRoot(document.getElementById("root")!).render(
  <ShellProvider config={testShellConfig()} queryClient={queryClient}>
    <Hauptmenue
      auth="user"
      kontext={{ auftrag: "12" }}
      konto={{ zeichenGesamt: 6900549, paketZeichen: 6900549 }}
      tankStatus="werte"
      tarif={{ name: "Hobby", gesamt: 10000, uebrig: 0 }}
    />
  </ShellProvider>,
);
