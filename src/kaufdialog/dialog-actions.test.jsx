import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot } from "react-dom/client";

const dom = new Window({ url: "http://localhost/" });
beforeAll(() => {
  for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "MouseEvent"]) Object.defineProperty(globalThis, key, { configurable: true, value: key === "window" ? dom : key === "document" ? dom.document : dom[key] });
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
});
vi.mock("../ui/dialog", () => ({ Dialog: ({ children }) => <div>{children}</div>, DialogContent: ({ children }) => <div>{children}</div>, DialogDescription: ({ children }) => <div>{children}</div>, DialogHeader: ({ children }) => <div>{children}</div>, DialogTitle: ({ children }) => <h2>{children}</h2> }));
const { success, warning } = vi.hoisted(() => ({
  success: vi.fn(() => {}),
  warning: vi.fn(() => {}),
}));
vi.mock("sonner", () => ({ toast: { success, warning } }));
const { KaufDialog } = await import("./KaufDialog");
const { PaketKaufDialog } = await import("./PaketKaufDialog");
const { KaufDialogProvider, createKaufDialogAdapter } = await import("./adapter");
const { KaufBestandProvider } = await import("./bestand");
let root, container;
afterEach(async () => { await act(async () => root.unmount()); container.remove(); success.mockClear(); });
const mount = async (props) => {
  container = dom.document.createElement("div"); dom.document.body.append(container); root = createRoot(container);
  await act(async () => root.render(<KaufDialog bedarf={2_400_000} verfuegbar={150_000} aktuellerTarif="Hobby" aktion="Stil-Lektorat" {...props} />));
};
function checkoutTab(overrides = {}) {
  return { opener: {}, closed: false, location: { href: "about:blank" }, close: vi.fn(() => {}), ...overrides };
}
test("Aktivierung schließt nach erfolgreicher Aktualisierung mit Toast, Doppelklick nur einmal", async () => {
  const tab = checkoutTab(), open = vi.fn(() => tab);
  dom.open = open;
  const close = vi.fn(() => {}), activate = vi.fn(async () => { await new Promise((r) => setTimeout(r, 20)); });
  await mount({ onClose: close, docFlat: { aktiv: false, guthaben: 1, kannAktivieren: true }, onActivateDocumentFlat: activate });
  await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent === "Aktivieren").click());
  const confirm = [...container.querySelectorAll("button")].find((b) => b.textContent === "Jetzt aktivieren");
  await act(async () => { confirm.click(); confirm.click(); await new Promise((r) => setTimeout(r, 50)); });
  expect(activate).toHaveBeenCalledTimes(1);
  expect(open).toHaveBeenCalledWith("about:blank", "_blank");
  expect(tab.close).toHaveBeenCalledTimes(1);
  expect(tab.location.href).toBe("about:blank");
  expect(close).toHaveBeenCalledTimes(1);
  expect(success).toHaveBeenCalledTimes(1);
});
test("Kombi reserviert den Blank-Tab vor dem await und setzt Location danach", async () => {
  const tab = checkoutTab();
  let release;
  const activate = vi.fn(() => new Promise((resolve) => { release = resolve; }));
  const close = vi.fn(() => {}), open = vi.fn(() => tab);
  dom.open = open;
  container = dom.document.createElement("div"); dom.document.body.append(container); root = createRoot(container);
  await act(async () => root.render(<KaufDialog bedarf={22_500_000} verfuegbar={0} aktuellerTarif="Unlimited" aktion="Stil-Lektorat" shopOrigin="https://shop-stage.example" onClose={close} docFlat={{ aktiv: false, guthaben: 1, kannAktivieren: true }} onActivateDocumentFlat={activate} />));
  expect(container.querySelector("[data-empfohlen]")?.textContent).toContain("Document-Flat aktivieren +");
  await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent === "Aktivieren").click());
  await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent === "Jetzt aktivieren").click());
  expect(activate).toHaveBeenCalledTimes(1);
  expect(open).toHaveBeenCalledTimes(1);
  expect(open).toHaveBeenCalledWith("about:blank", "_blank");
  expect(open.mock.calls[0]).toHaveLength(2);
  expect(tab.location.href).toBe("about:blank");
  expect(close).not.toHaveBeenCalled();
  await act(async () => release());
  expect(open).toHaveBeenCalledTimes(1);
  expect(tab.location.href).toContain("https://shop-stage.example/kasse/?sgo_cart=4292:1");
  expect(tab.location.href).not.toContain("8011");
  expect(close).toHaveBeenCalledTimes(1);
});
test("Kombi öffnet die Kasse nicht, wenn die Aktivierung fehlschlägt", async () => {
  const tab = checkoutTab(), close = vi.fn(() => {}), open = vi.fn(() => tab);
  dom.open = open;
  container = dom.document.createElement("div"); dom.document.body.append(container); root = createRoot(container);
  await act(async () => root.render(<KaufDialog bedarf={22_500_000} verfuegbar={0} aktuellerTarif="Unlimited" aktion="Stil-Lektorat" shopOrigin="https://shop-stage.example" onClose={close} docFlat={{ aktiv: false, guthaben: 1, kannAktivieren: true }} onActivateDocumentFlat={async () => { throw new Error("Fehler"); }} />));
  await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent === "Aktivieren").click());
  await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent === "Jetzt aktivieren").click());
  expect(open).toHaveBeenCalledWith("about:blank", "_blank");
  expect(tab.close).toHaveBeenCalledTimes(1);
  expect(tab.location.href).toBe("about:blank");
  expect(close).not.toHaveBeenCalled();
});
test("Aktivierungsfehler lässt Dialog offen", async () => {
  const close = vi.fn(() => {});
  await mount({ onClose: close, docFlat: { aktiv: false, guthaben: 1, kannAktivieren: true }, onActivateDocumentFlat: async () => { throw new Error("Fehler"); } });
  await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent === "Aktivieren").click());
  await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent === "Jetzt aktivieren").click());
  expect(close).not.toHaveBeenCalled();
  expect(success).not.toHaveBeenCalled();
});
test("Kaufen öffnet exakte gewählte Position in frischem Tab und schließt ohne Kauf", async () => {
  const tab = checkoutTab(), close = vi.fn(() => {}), open = vi.fn(() => tab);
  dom.open = open;
  await mount({ onClose: close, shopOrigin: "https://shop-stage.example" });
  const card = container.querySelector('[data-kauf-art="einmal"]');
  await act(async () => [...card.querySelectorAll("button")].find((b) => b.textContent.includes("Jetzt kaufen")).click());
  expect(open).toHaveBeenCalledWith("about:blank", "_blank");
  expect(open.mock.calls[0]).toHaveLength(2);
  expect(tab.location.href).toBe("https://shop-stage.example/kasse/?sgo_cart=8011:1&currency=EUR&sgo_lang=de");
  expect(close).toHaveBeenCalledTimes(1);
});
test("Kaufen öffnet zuerst about:blank, setzt Location, schließt dann den Dialog", async () => {
  const reihenfolge = [];
  const tab = checkoutTab({
    location: {
      _href: "about:blank",
      set href(value) { reihenfolge.push("location"); this._href = value; },
      get href() { return this._href; },
    },
  });
  const close = vi.fn(() => reihenfolge.push("close")), open = vi.fn(() => { reihenfolge.push("open"); return tab; });
  dom.open = open;
  await mount({ onClose: close, shopOrigin: "https://shop-stage.example" });
  await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent.includes("Jetzt kaufen")).click());
  expect(reihenfolge).toEqual(["open", "location", "close"]);
  expect(tab.location.href).toContain("https://shop-stage.example/kasse/?sgo_cart=");
});
test("Kaufen öffnet den Kassen-Tab auch dann, wenn das Schließen einen Fehler wirft", async () => {
  const tab = checkoutTab();
  const close = vi.fn(() => { throw new Error("Schließen fehlgeschlagen"); }), open = vi.fn(() => tab);
  dom.open = open;
  await mount({ onClose: close, shopOrigin: "https://shop-stage.example" });
  await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent.includes("Jetzt kaufen")).click());
  expect(open).toHaveBeenCalledTimes(1);
  expect(open).toHaveBeenCalledWith("about:blank", "_blank");
  expect(tab.location.href).toContain("/kasse/?sgo_cart=");
});
test("Kaufen schließt den Dialog trotz blockiertem Tab", async () => {
  const close = vi.fn(() => {}), open = vi.fn(() => null);
  dom.open = open;
  await mount({ onClose: close, shopOrigin: "https://shop-stage.example" });
  await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent.includes("Jetzt kaufen")).click());
  expect(close).toHaveBeenCalledTimes(1);
  expect(warning).toHaveBeenCalled();
});

const mountPackage = async ({ request, close, refresh, activated, purchased, available = 67_799, missing = 2_408, status }) => {
  container = dom.document.createElement("div"); dom.document.body.append(container); root = createRoot(container);
  const adapter = createKaufDialogAdapter({ request, bestand: { aktuellerTarif: "Unlimited", documentFlatGuthaben: 1 }, shopOrigin: "https://shop-stage.example", preiseUrl: "https://shop-stage.example/preise", refreshSession: refresh, onDocumentFlatActivated: activated, onPurchaseStarted: purchased });
  await act(async () => root.render(<KaufDialogProvider adapter={adapter}><KaufBestandProvider cases={[{ id: "fall-1", document_flat_status: status }]}><PaketKaufDialog caseId="fall-1" mode="comments" full_chars={70_207} available_chars={available} missing_chars={missing} aktion="Stil-Lektorat" onClose={close} /></KaufBestandProvider></KaufDialogProvider>));
};
test("Solange document-flat lädt, keine Karten und keine Empfehlung", async () => {
  let release;
  const pending = new Promise((resolve) => { release = resolve; });
  const request = vi.fn(() => pending);
  const close = vi.fn(() => {});
  await mountPackage({ request, close, refresh: async () => {}, status: { aktiv: false, ausgeschoepft: false, guthaben: 0, kann_aktivieren: false } });
  expect(container.querySelectorAll("article")).toHaveLength(0);
  expect(container.querySelector("[data-empfohlen]")).toBeNull();
  expect(container.textContent).toContain("Zeichenstand wird geprüft");
  await act(async () => {
    release({ aktiv: false, ausgeschoepft: false, guthaben: 1, kann_aktivieren: true, zeichen_gesamt: null, zeichen_verbraucht: null, zeichen_uebrig: null });
    await pending;
  });
  expect(container.querySelectorAll("article")).toHaveLength(3);
  expect(container.querySelector("[data-empfohlen]")?.textContent).toContain("Document-Flat auf diesem Auftrag aktivieren");
});
test("Kopiertes Paket aktiviert über injizierten Partner-Client, erneuert Session/Fall und schließt", async () => {
  const flat = { aktiv: false, ausgeschoepft: false, guthaben: 1, kann_aktivieren: true, zeichen_gesamt: null, zeichen_verbraucht: null, zeichen_uebrig: null };
  const request = vi.fn(async (_path, init) => init?.method === "POST" ? { ok: true, status: { ...flat, aktiv: true, kann_aktivieren: false, guthaben: 0, zeichen_uebrig: 20_000_000 } } : flat);
  const close = vi.fn(() => {}), refresh = vi.fn(async () => {}), activated = vi.fn(async () => {});
  await mountPackage({ request, close, refresh, activated, status: flat });
  expect(request).toHaveBeenCalledWith("/faelle/fall-1/document-flat");
  expect(refresh).toHaveBeenCalledTimes(1);
  await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent === "Aktivieren").click());
  await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent === "Jetzt aktivieren").click());
  expect(request.mock.calls.filter(([, init]) => init?.method === "POST")).toHaveLength(1);
  expect(activated).toHaveBeenCalledWith("fall-1");
  expect(refresh).toHaveBeenCalledTimes(2);
  expect(close).toHaveBeenCalledTimes(1);
  expect(success).toHaveBeenCalledTimes(1);
});
test("Server available_chars enthält Flat-Rest bereits; Paket zählt ihn nicht doppelt und behält 3 Karten", async () => {
  const status = { aktiv: true, ausgeschoepft: false, guthaben: 0, kann_aktivieren: false, zeichen_gesamt: 20_000_000, zeichen_uebrig: 10_000, zeichen_verbraucht: 19_990_000 };
  const close = vi.fn(() => {});
  await mountPackage({ request: async () => status, close, refresh: async () => {}, status });
  expect(close).not.toHaveBeenCalled();
  expect(container.querySelectorAll("article")).toHaveLength(3);
  expect(container.textContent).toContain("verfügbar 67.799");
  expect(container.textContent).toContain("verbraucht 70.207 Zeichen");
  expect(container.textContent).not.toContain("es fehlen");
});
test("Widersprüchliches missing_chars nullt echten Stage-Fehlbetrag nicht und verkauft keine Teilmenge", async () => {
  const close = vi.fn(() => {});
  await mountPackage({ request: async () => ({}), close, refresh: async () => {}, missing: 0 });
  expect(close).not.toHaveBeenCalled();
  expect(container.querySelectorAll("article")).toHaveLength(3);
  expect(container.textContent).toContain("verbraucht 70.207 Zeichen");
  expect(container.textContent).not.toContain("es fehlen");
});
test("Paket-Kauf ruft optionalen Adaptercallback auf, öffnet neuen Tab und schließt ohne Partner-POST", async () => {
  const tab = checkoutTab();
  const request = vi.fn(async () => ({})), close = vi.fn(() => {}), purchased = vi.fn(() => {}), open = vi.fn(() => tab);
  dom.open = open;
  await mountPackage({ request, close, refresh: async () => {}, purchased });
  await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent.includes("Jetzt kaufen")).click());
  expect(open.mock.calls[0][1]).toBe("_blank");
  expect(open.mock.calls[0][0]).toBe("about:blank");
  expect(tab.location.href).toContain("/kasse/?sgo_cart=");
  expect(purchased).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledTimes(1);
  expect(request.mock.calls.filter(([, init]) => init?.method === "POST")).toHaveLength(0);
  const snap = JSON.parse(dom.localStorage.getItem("shell:kauf-stand"));
  expect(snap.stand.tarif).toBe("Unlimited");
  expect(typeof snap.ts).toBe("number");
  expect(JSON.stringify(snap).toLowerCase()).not.toContain("token");
});
test("Zeichen aktualisieren ruft onRefresh und zeigt den Verbuchungshinweis", async () => {
  const refresh = vi.fn(async () => {});
  await mount({ onClose: vi.fn(), onRefresh: refresh, verbuchungPending: true });
  expect(container.textContent).toContain("Kauf wird verbucht …");
  expect(container.textContent).toContain("Zeichen aktualisieren");
  const before = refresh.mock.calls.length;
  await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent.includes("Zeichen aktualisieren")).click());
  expect(refresh.mock.calls.length).toBe(before + 1);
});
test("Successful package activation closes even while subsequent session refresh is pending", async () => {
  const flat = { aktiv: false, guthaben: 1, kann_aktivieren: true };
  let reads = 0, release;
  const refresh = vi.fn(() => ++reads === 1 ? Promise.resolve() : new Promise(r => { release = r; }));
  const close = vi.fn(() => {});
  await mountPackage({ request: async (_path, init) => init?.method === "POST" ? { ok: true, status: { ...flat, aktiv: true, guthaben: 0, kann_aktivieren: false } } : flat, close, refresh, status: flat });
  await act(async () => [...container.querySelectorAll("button")].find(b => b.textContent === "Aktivieren").click());
  await act(async () => [...container.querySelectorAll("button")].find(b => b.textContent === "Jetzt aktivieren").click());
  expect(close).toHaveBeenCalledTimes(1);
  expect(reads).toBe(2);
  await act(async () => release());
});
