import { afterEach, expect, test, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { useFahrplanLoad } from "./FahrplanPanel";

const payload = {
  order_id: "12",
  title: "Roman",
  etappen: [
    {
      id: "manuskript_pruefen",
      label: "Manuskript prüfen",
      status: "offen",
      steps: [{ id: "analyse_start", label: "Manuskript-Analyse", status: "offen" }],
    },
  ],
};

function Probe(props) {
  const s = useFahrplanLoad(props);
  return (
    <div>
      <a data-fahrplan-organizer="" href="/o">
        Im Organizer öffnen
      </a>
      {s.slow ? (
        <div>
          <p>Der Fahrplan braucht gerade länger.</p>
          <button type="button" data-fahrplan-reload="" onClick={s.reload}>
            Erneut laden
          </button>
        </div>
      ) : s.loading ? (
        <p>Fahrplan wird geladen …</p>
      ) : (
        <p>{s.doc?.etappen[0]?.steps[0]?.label}</p>
      )}
    </div>
  );
}

let root;
let container;
let previous = {};

function bindDom(dom) {
  previous = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: globalThis.navigator,
  };
  Object.defineProperty(globalThis, "window", { configurable: true, value: dom });
  Object.defineProperty(globalThis, "document", { configurable: true, value: dom.document });
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: dom.navigator });
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
}

async function mount(props) {
  const dom = new Window({ url: "https://app.example/intern?fall=12" });
  bindDom(dom);
  container = dom.document.createElement("div");
  dom.document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(<Probe open orderId="12" {...props} />));
  return { dom, root };
}

afterEach(async () => {
  if (root) await act(async () => root.unmount());
  container?.remove();
  if (previous.window) Object.defineProperty(globalThis, "window", { configurable: true, value: previous.window });
  if (previous.document) Object.defineProperty(globalThis, "document", { configurable: true, value: previous.document });
  if (previous.navigator) Object.defineProperty(globalThis, "navigator", { configurable: true, value: previous.navigator });
  root = null;
});

test("renders organizer jump and read-only steps without start links", () => {
  const src = readFileSync(resolve(import.meta.dirname, "FahrplanPanel.tsx"), "utf8");
  expect(src).toContain("Im Organizer öffnen");
  expect(src).toContain("data-fahrplan-organizer");
  expect(src).toContain("organizerHref");
  expect(src).toContain("[open, id, reloadKey]");
  expect(src).not.toContain("[open, id, fetchFahrplan]");
  expect(src).not.toContain("step.link");
  expect(src).not.toContain("Gutachten starten");
});

test("a new fetchFahrplan identity during an open request does not start a second fetch", async () => {
  let release;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  const first = vi.fn(() => pending);
  const second = vi.fn(() => pending);
  const { root: r } = await mount({ fetchFahrplan: first });
  expect(container.textContent).toContain("Fahrplan wird geladen");
  expect(first).toHaveBeenCalledTimes(1);
  await act(async () => r.render(<Probe open orderId="12" fetchFahrplan={second} />));
  expect(first).toHaveBeenCalledTimes(1);
  expect(second).not.toHaveBeenCalled();
  await act(async () => release(payload));
  expect(container.textContent).not.toContain("Fahrplan wird geladen");
  expect(container.textContent).toContain("Manuskript-Analyse");
});

test("a fetch that never settles shows the timeout copy and reload", async () => {
  const fetchFahrplan = vi.fn(() => new Promise(() => {}));
  await mount({ fetchFahrplan, timeoutMs: 20 });
  expect(container.textContent).toContain("Fahrplan wird geladen");
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 40));
  });
  expect(container.textContent).toContain("braucht gerade länger");
  expect(container.textContent).toContain("Erneut laden");
  expect(container.textContent).toContain("Im Organizer öffnen");
  expect(fetchFahrplan).toHaveBeenCalledTimes(1);
  await act(async () => {
    container.querySelector("[data-fahrplan-reload]")?.click();
  });
  expect(fetchFahrplan).toHaveBeenCalledTimes(2);
});
