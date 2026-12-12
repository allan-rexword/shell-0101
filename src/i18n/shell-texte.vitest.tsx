import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { shellTexte } from "./shell-texte";
import { Hauptmenue } from "../hauptmenue/Hauptmenue";
import { KontoDropdown } from "../hauptmenue/KontoMenu";
import { ConsentBanner } from "../consent/banner";

vi.mock("../ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children, ...props }) => <button {...props}>{children}</button>,
  DropdownMenuContent: ({ children }) => <div>{children}</div>,
  DropdownMenuItem: ({ children }) => <div>{children}</div>,
}));
vi.mock("../consent/matomo", () => ({ applyTrackingConsent: () => {}, listenConsentMessages: () => () => {}, loadMatomo: () => {}, trackFunnelOnce: () => {}, trackPage: () => {} }));
vi.mock("../consent/storage", () => ({ CONSENT_OPEN_EVENT: "consent-open", ladeConsent: () => null, privacySignal: () => false, speichereConsent: () => {} }));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

for (const sprache of [undefined, "en", "fr"] as const) {
  test(`header and account menu language ${sprache ?? "German default"}`, () => {
    const props = sprache ? { sprache } : {};
    const text = shellTexte(sprache);
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<Hauptmenue {...props} brandName="Scribigo" wordmark="Organizer" auth="guest" kontext={{ auftrag: "12" }} />);
    expect(host.querySelector("[data-nav-desktop]")?.getAttribute("aria-label")).toBe(text.navMain);
    expect(host.querySelector("[data-nav-key=fahrplan]")?.textContent).toBe(text.fahrplan);
    expect(host.querySelector("[data-nav-key=anmelden]")?.textContent).toBe(text.anmelden);
    expect(host.querySelector("[data-nav-key=registrieren]")?.textContent).toBe(text.registrieren);
    host.innerHTML = renderToStaticMarkup(<Hauptmenue {...props} auth="user" aktuelleApp="organizer" neuesManuskript={{ mode: "upload", onClick: () => {} }} />);
    expect(host.querySelector("[data-nav-key=neu]")?.textContent).toBe(text.neuesManuskript);
    host.innerHTML = renderToStaticMarkup(<KontoDropdown {...props} kontoHref="/konto" shopHref="/shop" tarif={null} status="kein_tarif" onLogout={() => {}} />);
    expect(host.querySelector("[data-nav-key=konto]")?.textContent).toBe(text.meinKonto);
    expect(host.textContent).toContain(text.tarifZeichen);
    expect(host.textContent).toContain(text.kontodaten);
    expect(host.textContent).toContain(text.ausloggen);
  });
  test(`consent banner language ${sprache ?? "German default"}`, async () => {
    const host = document.createElement("div"); document.body.append(host);
    const root = createRoot(host); const text = shellTexte(sprache);
    await act(async () => { root.render(<ConsentBanner {...(sprache ? { sprache } : {})} />); });
    expect(host.querySelector("[role=dialog]")?.getAttribute("aria-label")).toBe(text.consentAria);
    expect(host.querySelector("p")?.textContent).toBe(text.consentText.replace("{privacy}", text.privacy));
    expect(Array.from(host.querySelectorAll("button")).map((b) => b.textContent)).toEqual([text.ablehnen, text.akzeptieren]);
    await act(async () => root.unmount()); host.remove();
  });
}
