import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot } from "react-dom/client";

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

const { useDocumentFlatAngebotForCase } = await import("./useKaufRueckkehr");
const { KaufDialogProvider } = await import("./adapter");
const { writePendingAktion, readPendingAktion, clearPendingAktion, clearPendingDocFlat, DOC_FLAT_PENDING_MAX_AGE_MS } = await import("./pending-aktion");
const { DEFAULT_STORAGE_KEYS } = await import("../config");

let root, container;
afterEach(async () => {
  if (root) { await act(async () => root.unmount()); root = undefined; container?.remove(); }
  clearPendingAktion();
  dom.localStorage.clear();
  dom.sessionStorage.clear();
});

async function besuche(caseId, { guthaben, aktiv = false, kann = true }) {
  const refreshSession = vi.fn(async () => ({ zeichen: 80, tarif: "Hobby", documentFlatGuthaben: guthaben }));
  const request = vi.fn(async (path) => {
    if (path.includes("document-flat")) {
      return { aktiv, guthaben, kann_aktivieren: kann, ausgeschoepft: false, zeichen_gesamt: null, zeichen_verbraucht: null, zeichen_uebrig: null };
    }
    throw new Error("unexpected");
  });
  container = dom.document.createElement("div");
  dom.document.body.append(container);
  root = createRoot(container);
  let seen;
  function Probe() {
    const hook = useDocumentFlatAngebotForCase(caseId);
    seen = hook;
    return <output>{hook.flatAngebot ? hook.flatAngebot.caseId : "none"}</output>;
  }
  await act(async () => root.render(
    <KaufDialogProvider adapter={{ request, refreshSession, flatPopup: true, shopOrigin: "https://shop.example", preiseUrl: "https://shop.example/preise", bestand: { documentFlatGuthaben: guthaben, zeichenUebrig: 10 } }}>
      <Probe />
    </KaufDialogProvider>,
  ));
  await act(async () => { for (let i = 0; i < 25; i++) await Promise.resolve(); });
  return { seen, request };
}

test("späterer Auftragsbesuch in neuem Tab: Pending nur im localStorage, Rückkehr-Seite nie erreicht, Guthaben gestiegen -> Popup", async () => {
  // Kaufstart (Tab A) schreibt Pending in sessionStorage UND localStorage; Tab B kennt nur den localStorage.
  dom.localStorage.setItem(DEFAULT_STORAGE_KEYS.pendingAktion, JSON.stringify({ ts: Date.now() - 20 * 60 * 1000, aktion: "style", caseId: "88781", docFlat: true, flatVorher: 0 }));
  const { seen, request } = await besuche("88781", { guthaben: 1 });
  expect(seen.flatAngebot).toMatchObject({ caseId: "88781", guthaben: 1 });
  expect(request).toHaveBeenCalledWith("/faelle/88781/document-flat");
});

test("Kauf abgebrochen: Guthaben unverändert gegenüber Kaufstart -> kein Popup", async () => {
  writePendingAktion({ aktion: "style", caseId: "88781", docFlat: true, flatVorher: 1 });
  const { seen } = await besuche("88781", { guthaben: 1 });
  expect(seen.flatAngebot).toBeNull();
});

test("anderer Auftrag oder ohne Document-Flat-Kauf -> kein Popup", async () => {
  writePendingAktion({ aktion: "style", caseId: "88781", docFlat: true, flatVorher: 0 });
  expect((await besuche("11111", { guthaben: 1 })).seen.flatAngebot).toBeNull();
  await act(async () => root.unmount()); root = undefined; container.remove();
  clearPendingAktion();
  writePendingAktion({ aktion: "style", caseId: "88781" });
  expect((await besuche("88781", { guthaben: 1 })).seen.flatAngebot).toBeNull();
});

test("Auftrag schon aktiv: kein Popup und Vormerkung wird beendet", async () => {
  writePendingAktion({ aktion: "style", caseId: "88781", docFlat: true, flatVorher: 0 });
  const { seen } = await besuche("88781", { guthaben: 1, aktiv: true, kann: false });
  expect(seen.flatAngebot).toBeNull();
  expect(readPendingAktion()?.docFlat).toBeUndefined();
});

test("Document-Flat-Vormerkung gilt bis zu 7 Tage, normale Pending-Aktion nur 60 Minuten", () => {
  const key = DEFAULT_STORAGE_KEYS.pendingAktion;
  const drei = Date.now() - 3 * 24 * 60 * 60 * 1000;
  dom.localStorage.setItem(key, JSON.stringify({ ts: drei, aktion: "style", caseId: "88781", docFlat: true, flatVorher: 0 }));
  expect(readPendingAktion()).toMatchObject({ caseId: "88781", docFlat: true, flatVorher: 0 });
  dom.localStorage.setItem(key, JSON.stringify({ ts: drei, aktion: "style", caseId: "88781" }));
  expect(readPendingAktion()).toBeUndefined();
  dom.localStorage.setItem(key, JSON.stringify({ ts: Date.now() - DOC_FLAT_PENDING_MAX_AGE_MS - 1000, aktion: "style", caseId: "88781", docFlat: true }));
  expect(readPendingAktion()).toBeUndefined();
});

test("clearPendingDocFlat beendet nur die Vormerkung des passenden Auftrags", () => {
  writePendingAktion({ aktion: "style", caseId: "88781", docFlat: true, flatVorher: 0 });
  clearPendingDocFlat("99999");
  expect(readPendingAktion()?.docFlat).toBe(true);
  clearPendingDocFlat("88781");
  expect(readPendingAktion()).toMatchObject({ aktion: "style", caseId: "88781" });
  expect(readPendingAktion()?.docFlat).toBeUndefined();
});
