import { QueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { FahrplanPanel, Hauptmenue, ShellProvider } from "../../src/index.ts";
import { testShellConfig } from "../../src/test/fixture-apps.ts";

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const params = new URLSearchParams(window.location.search);
const stand = params.get("stand");
const fahrplan = params.get("fahrplan");
const panel = params.get("panel");

const konto =
  stand === "kein-tarif"
    ? { zeichenGesamt: 50_000, paketZeichen: 50_000, monatVerfuegbar: 50_000, monatGesamt: 50_000 }
    : { zeichenGesamt: 6_900_549, paketZeichen: 6_900_549 };
const tarif = stand === "kein-tarif" ? null : { name: "Hobby", gesamt: 10_000, uebrig: 4_000 };
const kontext = fahrplan === "0" ? {} : { auftrag: "12" as const, ...(fahrplan === "off" ? { fahrplan: false as const } : {}) };

const fahrplanPayload = {
  order_id: "12",
  title: "Roman",
  etappen: [
    {
      id: "vorbereiten",
      label: "Manuskript prüfen",
      status: "offen",
      steps: [
        { id: "analyse", label: "Gutachten", status: "offen", link: { app: "analyse" } },
        { id: "editor", label: "Editor", status: "offen", link: { app: "editor" } },
      ],
    },
    {
      id: "selfpublishing",
      label: "SelfPublishing",
      status: "offen",
      steps: [
        { id: "layout", label: "Buchsatz", status: "offen", link: { app: "layout" } },
        { id: "cover", label: "Cover", status: "offen", link: { app: "cover" } },
        { id: "mockups", label: "Mockups", status: "offen", link: { app: "mockups" } },
        { id: "audio", label: "Hörbuch", status: "offen", link: { app: "audio" } },
        { id: "selfpublishing", label: "SelfPublishing", status: "offen", link: { app: "selfpublishing" } },
      ],
    },
    {
      id: "verlag",
      label: "Verlag",
      status: "offen",
      steps: [{ id: "expose", label: "Exposé", status: "offen", link: { app: "expose" } }],
    },
    {
      id: "extras",
      label: "Extras",
      status: "offen",
      steps: [{ id: "metadaten", label: "Buchdaten", status: "offen", link: { app: "metadaten" } }],
    },
  ],
};

function Host() {
  const [fahrplanOpen, setFahrplanOpen] = useState(panel === "fahrplan");
  return (
    <ShellProvider config={testShellConfig({ aktuelleApp: "organizer" })} queryClient={queryClient}>
      <Hauptmenue
        aktuelleApp="organizer"
        auth="user"
        kontext={kontext}
        konto={konto}
        tankStatus="werte"
        tarif={tarif}
        onFahrplan={() => setFahrplanOpen(true)}
      />
      <FahrplanPanel
        open={fahrplanOpen}
        onOpenChange={setFahrplanOpen}
        orderId="12"
        fetchFahrplan={async () => fahrplanPayload}
      />
    </ShellProvider>
  );
}

createRoot(document.getElementById("root")!).render(<Host />);
