import { expect, test, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Hauptmenue } from "./Hauptmenue";
import { kaufNavClick } from "./KontoMenu";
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

test("Fahrplan is disabled without an order and enabled with one", () => {
  const leer = renderToStaticMarkup(<Hauptmenue {...base} />);
  expect(leer).toMatch(/data-nav-key="fahrplan"[^>]*disabled/);
  const voll = renderToStaticMarkup(<Hauptmenue {...base} kontext={{ auftrag: "12" }} />);
  expect(voll).toMatch(/data-nav-key="fahrplan"/);
  expect(voll).not.toMatch(/data-nav-key="fahrplan"[^>]*disabled/);
});

test("guest Preise and signed-in Shop/Tarif mark checkout entries", () => {
  expect(renderToStaticMarkup(<Hauptmenue {...base} />)).toContain('data-kauf-tab="shop"');
  const menu = readFileSync(resolve(dir, "KontoMenu.tsx"), "utf8");
  expect(menu).toContain('data-kauf-tab="tarif"');
  expect(menu).toContain('data-kauf-tab="shop"');
  expect(menu).toContain("Kontodaten");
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
  expect(src).toContain("PDF als Text extrahieren");
  expect(src).toContain("data-neues-manuskript=\"pdf\"");
  expect(src).toContain("neu.onPdfUpload");
});

test("Guthaben sits between Fahrplan and Konto for signed-in users", () => {
  const html = renderToStaticMarkup(
    <Hauptmenue {...base} auth="user" konto={{ zeichenGesamt: 10, paketZeichen: 10 }} tankStatus="kein_tarif" />,
  );
  const keys = [...html.matchAll(/data-nav-key="([^"]+)"/g)].map((m) => m[1]);
  expect(keys).toEqual(["organizer", "neu", "apps", "fahrplan", "guthaben", "konto"]);
  expect(html).toMatch(/data-nav-key="guthaben"[^>]*data-kauf-tab="tarif"/);
  expect(html).toContain("Guthaben: 10 Zeichen");
  expect(html).toMatch(/href="\/k"[^>]*data-nav-key="guthaben"/);
  const zero = renderToStaticMarkup(
    <Hauptmenue {...base} auth="user" konto={{ zeichenGesamt: 0, paketZeichen: 0 }} tankStatus="kein_tarif" />,
  );
  expect(zero).toMatch(/href="\/s"[^>]*data-nav-key="guthaben"/);
  expect(zero).toContain("Guthaben: 0 Zeichen");
  expect(renderToStaticMarkup(<Hauptmenue {...base} auth="guest" />)).not.toContain('data-nav-key="guthaben"');
  const menu = readFileSync(resolve(dir, "KontoMenu.tsx"), "utf8");
  expect(menu).toContain(">Guthaben<");
});

test("Meine Apps uses a responsive grid without a desktop inner scrollbar class", () => {
  const src = readFileSync(resolve(dir, "AppWechseln.tsx"), "utf8");
  expect(src).toContain("sm:grid-cols-2");
  expect(src).toContain("lg:grid-cols-3");
  expect(src).toContain("sm:overflow-visible");
  expect(src).toContain("sm:max-h-none");
  expect(src).toContain("min-h-12");
});
