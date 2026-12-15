import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot } from "react-dom/client";

const dom = new Window({ url: "https://editor.example/" });
beforeAll(() => {
  for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "MouseEvent"]) {
    Object.defineProperty(globalThis, key, { configurable: true, value: key === "window" ? dom : key === "document" ? dom.document : dom[key] });
  }
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
});
vi.mock("../ui/dialog", () => ({
  Dialog: ({ children, open }) => (open ? <div>{children}</div> : null),
  DialogContent: ({ children }) => <div>{children}</div>,
  DialogDescription: ({ children }) => <div>{children}</div>,
  DialogHeader: ({ children }) => <div>{children}</div>,
  DialogTitle: ({ children }) => <h2>{children}</h2>,
  DialogFooter: ({ children }) => <div>{children}</div>,
}));
const { success, message } = vi.hoisted(() => ({ success: vi.fn(() => {}), message: vi.fn(() => {}) }));
vi.mock("sonner", () => ({ toast: { success, message } }));

const { DocumentFlatAktivierenDialog } = await import("./DocumentFlatAktivierenDialog");
const { DOC_FLAT_INSUFFICIENT_CODE } = await import("./simulation");

let root, container;
afterEach(async () => {
  if (root) { await act(async () => root.unmount()); container.remove(); }
  success.mockClear(); message.mockClear();
});

async function mount(props) {
  container = dom.document.createElement("div");
  dom.document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(<DocumentFlatAktivierenDialog open caseId="88781" mode="nach-kauf" onOpenChange={() => {}} {...props} />));
}

test("Aktivieren: Erfolg-Toast, kein Doppelklick", async () => {
  const activate = vi.fn(async () => { await new Promise((r) => setTimeout(r, 10)); });
  const onOpenChange = vi.fn(() => {});
  await mount({ onActivate: activate, onOpenChange });
  const btn = [...container.querySelectorAll("button")].find((b) => b.textContent.includes("Jetzt aktivieren"));
  await act(async () => { btn.click(); btn.click(); await new Promise((r) => setTimeout(r, 30)); });
  expect(activate).toHaveBeenCalledTimes(1);
  expect(success).toHaveBeenCalledWith("Document-Flat wurde für diesen Auftrag aktiviert");
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

test("Später schließt und zeigt Hinweis", async () => {
  await mount({ onActivate: async () => {}, onOpenChange: vi.fn(() => {}) });
  await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent === "Später").click());
  expect(message).toHaveBeenCalledWith("Du kannst sie später im Auftrag aktivieren");
});

test("402 bleibt im Dialog mit Meldung", async () => {
  const err = Object.assign(new Error("x"), { status: 402, code: DOC_FLAT_INSUFFICIENT_CODE });
  await mount({ onActivate: async () => { throw err; }, onOpenChange: vi.fn(() => {}) });
  await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent.includes("Jetzt aktivieren")).click());
  expect(container.textContent).toContain("Kein Document-Flat-Guthaben");
  expect(success).not.toHaveBeenCalled();
});

test("manuell-Modus ohne Nach-Kauf-Hinweis", async () => {
  await mount({ mode: "manuell", onActivate: async () => {}, onOpenChange: vi.fn(() => {}) });
  expect(container.textContent).not.toContain("Nach deinem Kauf");
});