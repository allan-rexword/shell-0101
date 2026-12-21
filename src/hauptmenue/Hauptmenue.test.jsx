import { expect, test, vi } from "vitest";
import { shellTexte } from "../i18n/shell-texte";
import { renderToStaticMarkup } from "react-dom/server";
import { Hauptmenue } from "./Hauptmenue";
import { kaufNavClick, TarifTank } from "./KontoMenu";
import { fmtZeichen, guthabenStandKurz } from "./konto-stand";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));

const base = {
  aktuelleApp: "analyse",
  auth: "guest",
  wordmark: "Manuskript-Analyse",
  onFahrplan: () => {},
  kontoHref: "/k",
  shopHref: "/s",
  loginHref: "/login",
  preiseHref: "https://www.example/preise",
  tarif: null,
  tankStatus: "loading",
  onLogout: () => {},
  includeBrand: false,
};

test("Fahrplan nav is omitted without an order and shown with one", () => {
  const leer = renderToStaticMarkup(<Hauptmenue {...base} />);
  expect(leer).not.toContain('data-nav-key="fahrplan"');
  const voll = renderToStaticMarkup(<Hauptmenue {...base} kontext={{ auftrag: "12" }} />);
  expect(voll).toMatch(/data-nav-key="fahrplan"/);
  expect(voll).not.toMatch(/data-nav-key="fahrplan"[^>]*disabled/);
  const hostOff = renderToStaticMarkup(
    <Hauptmenue {...base} kontext={{ auftrag: "12" }} fahrplanVerfuegbar={false} />,
  );
  expect(hostOff).not.toContain('data-nav-key="fahrplan"');
  const kontextOff = renderToStaticMarkup(
    <Hauptmenue {...base} kontext={{ auftrag: "12", fahrplan: false }} />,
  );
  expect(kontextOff).not.toContain('data-nav-key="fahrplan"');
});

test("App wechseln is omitted on Organizer without an open case", () => {
  const ohne = renderToStaticMarkup(<Hauptmenue {...base} auth="user" aktuelleApp="organizer" />);
  expect(ohne).not.toContain('data-nav-key="apps"');
  expect(ohne).not.toContain('data-app-wechseln');
  const mit = renderToStaticMarkup(
    <Hauptmenue {...base} auth="user" aktuelleApp="organizer" kontext={{ auftrag: "12" }} />,
  );
  expect(mit).toContain('data-nav-key="apps"');
  expect(mit).toContain('data-app-wechseln');
  const andere = renderToStaticMarkup(<Hauptmenue {...base} aktuelleApp="analyse" />);
  expect(andere).toContain('data-nav-key="apps"');
  const hostOff = renderToStaticMarkup(
    <Hauptmenue
      {...base}
      auth="user"
      aktuelleApp="organizer"
      kontext={{ auftrag: "12" }}
      appWechselnVerfuegbar={false}
    />,
  );
  expect(hostOff).not.toContain('data-nav-key="apps"');
});

test("guest Preise and signed-in Shop/Tarif mark checkout entries", () => {
  expect(renderToStaticMarkup(<Hauptmenue {...base} />)).toContain('data-kauf-tab="shop"');
  const menu = readFileSync(resolve(dir, "KontoMenu.tsx"), "utf8");
  expect(menu).toContain('data-kauf-tab="tarif"');
  expect(menu).toContain('data-kauf-tab="shop"');
  expect(menu).toContain("texte.kontodaten");
  expect(menu).toContain("kaufNavClick");
});

test("kaufNavClick opens only unmodified left clicks", () => {
  const open = vi.fn(() => true);
  const preventDefault = vi.fn(() => {});
  kaufNavClick({ defaultPrevented: false, button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, preventDefault }, "https://www.example/preise", open);
  expect(preventDefault).toHaveBeenCalledTimes(1);
  expect(open).toHaveBeenCalledWith("https://www.example/preise");
  open.mockClear();
  preventDefault.mockClear();
  kaufNavClick({ defaultPrevented: false, button: 1, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, preventDefault }, "/s", open);
  kaufNavClick({ defaultPrevented: false, button: 0, ctrlKey: true, metaKey: false, shiftKey: false, altKey: false, preventDefault }, "/s", open);
  expect(open).not.toHaveBeenCalled();
  expect(preventDefault).not.toHaveBeenCalled();
});

test("onPdfUpload appears as PDF-as-text next to the upload action", () => {
  const ohne = renderToStaticMarkup(
    <Hauptmenue {...base} auth="user" neuesManuskript={{ mode: "upload", onClick: () => {} }} />,
  );
  expect(ohne).toContain('data-neues-manuskript="upload"');
  expect(ohne).not.toContain("PDF als Text extrahieren");
  const src = readFileSync(resolve(dir, "Hauptmenue.tsx"), "utf8");
  expect(src).toContain("texte.pdfExtrahieren");
  expect(shellTexte("de").pdfExtrahieren).toBe("PDF als Text extrahieren");
  expect(src).toContain("data-neues-manuskript=\"pdf\"");
  expect(src).toContain("neu.onPdfUpload");
});

function desktopNav(html) {
  return html.match(/<nav[^>]*data-nav-desktop[\s\S]*?<\/nav>/)?.[0] ?? html;
}

test("signed-in bar has no top-level Guthaben entry", () => {
  const html = renderToStaticMarkup(
    <Hauptmenue
      {...base}
      auth="user"
      kontext={{ auftrag: "12" }}
      konto={{ zeichenGesamt: 6900549, paketZeichen: 6900549 }}
      tankStatus="werte"
    />,
  );
  const keys = [...desktopNav(html).matchAll(/data-nav-key="([^"]+)"/g)].map((m) => m[1]);
  expect(keys).toEqual(["organizer", "neu", "apps", "fahrplan", "konto"]);
  expect(desktopNav(html)).not.toContain('data-nav-key="guthaben"');
  expect(html).not.toContain('data-nav-key="guthaben"');
  expect(renderToStaticMarkup(<Hauptmenue {...base} auth="guest" />)).not.toContain('data-nav-key="guthaben"');
  const menu = readFileSync(resolve(dir, "KontoMenu.tsx"), "utf8");
  expect(menu).not.toContain("data-nav-guthaben");
  expect(menu).not.toMatch(/>Guthaben</);
});

test("Konto tank shows the character count small under the bar, not as a Guthaben row", () => {
  const konto = { zeichenGesamt: 6900549, paketZeichen: 6900549 };
  const tank = renderToStaticMarkup(
    <TarifTank tarif={null} konto={konto} kontoHref="/k" shopHref="/s" status="werte" sprache="de" />,
  );
  expect(tank).toContain("Kein aktiver Tarif");
  expect(tank).toContain(`data-konto-stand=""`);
  expect(tank).toContain(`${fmtZeichen(6900549, "de")} Zeichen`);
  expect(tank).not.toContain(`${fmtZeichen(6900549, "de")} Zeichen verfügbar`);
  expect(tank).not.toContain("Guthaben");
  expect(tank).not.toContain('data-hint="info"');
  expect(tank).not.toMatch(/>i</);
  const src = readFileSync(resolve(dir, "KontoMenu.tsx"), "utf8");
  expect(src).toContain("data-konto-stand");
  expect(src).not.toContain("data-nav-guthaben");
  expect(src).not.toContain("data-hint");
  expect(guthabenStandKurz(konto, "werte", "de")).toBe(`${fmtZeichen(6900549, "de")} Zeichen`);
  expect(guthabenStandKurz(konto, "werte", "de")).toMatch(/\d/);
  expect(guthabenStandKurz(konto, "werte", "de")).toMatch(/Zeichen/);
});

test("Meine Apps uses a responsive grid without a desktop inner scrollbar class", () => {
  const src = readFileSync(resolve(dir, "AppWechseln.tsx"), "utf8");
  expect(src).toContain("sm:grid-cols-2");
  expect(src).toContain("lg:grid-cols-3");
  expect(src).toContain('align="start"');
  expect(src).toContain("sm:overflow-visible");
  expect(src).toContain("sm:max-h-none");
  expect(src).toContain("min-h-11");
});


test("Konto tank shows Document-Flat aktiv on one line with the breakdown as title hint", () => {
  const konto = { zeichenGesamt: 20464177, paketZeichen: 2494579, hatDocuflat: true, docuflatZeichen: 17969598 };
  const tank = renderToStaticMarkup(
    <TarifTank tarif={null} konto={konto} kontoHref="/k" shopHref="/s" status="werte" sprache="de" />,
  );
  expect(tank).toContain("Document-Flat aktiv");
  expect(tank).not.toContain("Kein aktiver Tarif");
  expect(tank).toContain('data-docuflat="true"');
  expect(tank).toMatch(/class="truncate whitespace-nowrap font-semibold text-foreground">Document-Flat aktiv</);
  expect(tank).toContain("Document-Flat (dieser Auftrag): " + fmtZeichen(17969598, "de") + " Zeichen");
  expect(tank).toContain(fmtZeichen(2494579, "de") + " Paketzeichen (verfallen nie)");
});

test("Konto tank keeps the plan title when plan and Document-Flat are both active", () => {
  const konto = { zeichenGesamt: 17971598, hatDocuflat: true, docuflatZeichen: 17969598, tarif: { name: "Profi", gesamt: 50000, uebrig: 2000 } };
  const tank = renderToStaticMarkup(<TarifTank tarif={null} konto={konto} kontoHref="/k" status="werte" sprache="de" />);
  expect(tank).toContain(">Profi<");
  expect(tank).toContain("Document-Flat (dieser Auftrag)");
  expect(tank).not.toContain("Document-Flat aktiv");
});

test("Konto tank without plan and Document-Flat still says Kein aktiver Tarif", () => {
  const tank = renderToStaticMarkup(
    <TarifTank tarif={null} konto={{ zeichenGesamt: 40000, paketZeichen: 40000 }} kontoHref="/k" status="werte" sprache="de" />,
  );
  expect(tank).toContain("Kein aktiver Tarif");
  expect(tank).not.toContain("data-docuflat");
});

