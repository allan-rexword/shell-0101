import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { Window } from "happy-dom";
import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { DEFAULT_STORAGE_KEYS } from "../config";

const { success, loading, message } = vi.hoisted(() => ({
  success: vi.fn(() => {}),
  loading: vi.fn(() => {}),
  message: vi.fn(() => {}),
}));
vi.mock("sonner", () => ({ toast: { success, loading, message } }));

const dom = new Window({ url: "https://editor.example/intern?fall=88781" });
beforeAll(() => {
  Object.defineProperty(globalThis, "window", { configurable: true, value: dom });
  Object.defineProperty(globalThis, "document", { configurable: true, value: dom.document });
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
});

const { useKaufRueckkehr } = await import("./useKaufRueckkehr");
const { KaufDialogProvider } = await import("./adapter");
const { writePendingAktion, clearPendingAktion } = await import("./pending-aktion");
const { clearKaufStandSnapshot } = await import("./kauf-stand-snapshot");

let root, container;
afterEach(async () => {
  if (root) { await act(async () => root.unmount()); root = undefined; container?.remove(); }
  clearPendingAktion(); clearKaufStandSnapshot();
  dom.localStorage.clear();
  dom.sessionStorage.clear();
  success.mockClear(); loading.mockClear(); message.mockClear();
});

test("nach gebuchter Rückkehr mit docFlat entsteht flatAngebot einmalig", async () => {
  writePendingAktion({ aktion: "style", caseId: "88781", docFlat: true });
  const ts = Date.now();
  dom.localStorage.setItem(
    DEFAULT_STORAGE_KEYS.kaufStorage,
    JSON.stringify({ type: DEFAULT_STORAGE_KEYS.kaufMessageType, ts, aktion: "style" }),
  );
  const refreshSession = vi.fn(async () => ({ zeichen: 80, tarif: "Hobby", documentFlatGuthaben: 1 }));
  const request = vi.fn(async (path) => {
    if (path.includes("document-flat")) {
      return { aktiv: false, guthaben: 1, kann_aktivieren: true, ausgeschoepft: false, zeichen_gesamt: null, zeichen_verbraucht: null, zeichen_uebrig: null };
    }
    throw new Error("unexpected");
  });
  container = dom.document.createElement("div");
  dom.document.body.append(container);
  root = createRoot(container);
  let seen;
  function Probe() {
    const hook = useKaufRueckkehr();
    seen = hook;
    return <output>{hook.flatAngebot ? hook.flatAngebot.caseId : "none"}</output>;
  }
  await act(async () => root.render(
    <StrictMode>
      <KaufDialogProvider adapter={{ request, refreshSession, flatPopup: true, shopOrigin: "https://shop.example", preiseUrl: "https://shop.example/preise", bestand: { documentFlatGuthaben: 0, zeichenUebrig: 10 } }}>
        <Probe />
      </KaufDialogProvider>
    </StrictMode>,
  ));
  await act(async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); });
  expect(seen.flatAngebot).toMatchObject({ caseId: "88781" });
  expect(request).toHaveBeenCalledWith("/faelle/88781/document-flat");
  const first = seen.flatAngebot;
  await act(async () => { dom.dispatchEvent(new Event("focus")); await Promise.resolve(); });
  expect(seen.flatAngebot).toEqual(first);
});

test("ohne flatPopup kein flatAngebot", async () => {
  writePendingAktion({ aktion: "style", caseId: "88781", docFlat: true });
  dom.history.replaceState(null, "", "/intern?sgo_kauf=1&sgo_aktion=style");
  const refreshSession = vi.fn(async () => ({ zeichen: 80, documentFlatGuthaben: 2 }));
  const request = vi.fn(async () => ({ aktiv: false, kann_aktivieren: true, guthaben: 2 }));
  container = dom.document.createElement("div");
  dom.document.body.append(container);
  root = createRoot(container);
  let seen;
  function Probe() { seen = useKaufRueckkehr(); return null; }
  await act(async () => root.render(
    <KaufDialogProvider adapter={{ request, refreshSession, shopOrigin: "https://shop.example", preiseUrl: "https://shop.example/preise", bestand: { documentFlatGuthaben: 0 } }}>
      <Probe />
    </KaufDialogProvider>,
  ));
  await act(async () => { for (let i = 0; i < 15; i++) await Promise.resolve(); });
  expect(seen.flatAngebot).toBeNull();
});
test("Rückkehr: Guthaben war beim Hinweis schon aktualisiert (Fokus-Refetch) -> Popup trotzdem, Vergleich gegen Kaufstart", async () => {
  writePendingAktion({ aktion: "style", caseId: "88781", docFlat: true, flatVorher: 0 });
  const ts = Date.now();
  dom.localStorage.setItem(
    DEFAULT_STORAGE_KEYS.kaufStorage,
    JSON.stringify({ type: DEFAULT_STORAGE_KEYS.kaufMessageType, ts, aktion: "style" }),
  );
  const refreshSession = vi.fn(async () => ({ zeichen: 80, tarif: "Hobby", documentFlatGuthaben: 1 }));
  const request = vi.fn(async (path) => {
    if (path.includes("document-flat")) {
      return { aktiv: false, guthaben: 1, kann_aktivieren: true, ausgeschoepft: false, zeichen_gesamt: null, zeichen_verbraucht: null, zeichen_uebrig: null };
    }
    throw new Error("unexpected");
  });
  container = dom.document.createElement("div");
  dom.document.body.append(container);
  root = createRoot(container);
  let seen;
  function Probe() {
    const hook = useKaufRueckkehr();
    seen = hook;
    return <output>{hook.flatAngebot ? hook.flatAngebot.caseId : "none"}</output>;
  }
  await act(async () => root.render(
    <KaufDialogProvider adapter={{ request, refreshSession, flatPopup: true, shopOrigin: "https://shop.example", preiseUrl: "https://shop.example/preise", bestand: { documentFlatGuthaben: 1, zeichenUebrig: 80, aktuellerTarif: "Hobby" } }}>
      <Probe />
    </KaufDialogProvider>,
  ));
  await act(async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); });
  expect(seen.flatAngebot).toMatchObject({ caseId: "88781", guthaben: 1 });
});
