import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { Window } from "happy-dom";
import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { DEFAULT_STORAGE_KEYS } from "../config";
import { rueckkehrUrl } from "./rueckkehr";
import { kassenUrl } from "./kasse";
import { kaufOptionen } from "./berechnung";
import { KaufDialogProvider } from "./adapter";
const { success, loading, message, dismiss } = vi.hoisted(() => ({
  success: vi.fn(() => {}),
  loading: vi.fn(() => {}),
  message: vi.fn(() => {}),
  dismiss: vi.fn(() => {}),
}));
vi.mock("sonner", () => ({ toast: { success, loading, message, dismiss } }));
const { useKaufRueckkehr } = await import("./useKaufRueckkehr");
const { clearPendingAktion } = await import("./pending-aktion");
const { clearKaufStandSnapshot, writeKaufStandSnapshot, KAUF_STAND_SNAPSHOT_MAX_AGE_MS } = await import("./kauf-stand-snapshot");
const { KAUF_VERBUCHUNG_ABGESCHLOSSEN } = await import("./kauf-verbuchung-toast");
const { KAUF_VERBUCHUNG_INTERVAL_MS } = await import("./kauf-verbuchung");
const dom = new Window({ url: "https://organizer.example/intern" });
beforeAll(() => { Object.defineProperty(globalThis, "window", { configurable: true, value: dom }); Object.defineProperty(globalThis, "document", { configurable: true, value: dom.document }); globalThis.IS_REACT_ACT_ENVIRONMENT = true; });
let root, container;
function writeStoredNotice(ts, aktion = "style") {
  dom.localStorage.setItem(
    DEFAULT_STORAGE_KEYS.kaufStorage,
    JSON.stringify({ type: DEFAULT_STORAGE_KEYS.kaufMessageType, ts, aktion }),
  );
}
function handledTsKey() {
  return `${DEFAULT_STORAGE_KEYS.kaufStorage}:handled-ts`;
}
afterEach(async () => {
  if (root) { await act(async () => root.unmount()); root = undefined; container.remove(); }
  clearPendingAktion(); clearKaufStandSnapshot();
  dom.localStorage.clear();
  dom.sessionStorage.clear();
  success.mockClear(); loading.mockClear(); message.mockClear(); dismiss.mockClear();
});
test("return strips fragment and sensitive params, retains case and sets action", () => {
  const url = new URL(rueckkehrUrl("https://organizer.example/intern?fall=88781&sgo_kauf=0&sgo_aktion=old&token=example&access_token=example&code=example&state=example&session=example#private", "style"));
  expect(url.hash).toBe(""); expect(url.pathname).toBe("/kauf-rueckkehr"); expect([...url.searchParams.entries()]).toEqual([["sgo_kauf", "1"], ["sgo_aktion", "style"]]);
});
test("http and foreign schemes rejected", () => {
  for (const href of ["http://organizer.example", "javascript:alert(1)", "file:///tmp/a", "not-url", "https://user:pass@example.com"]) expect(rueckkehrUrl(href)).toBeUndefined();
});
test("checkout appends encoded HTTPS return after cart and currency", () => {
  const option = kaufOptionen({ fehlbetrag: 2408 })[0];
  const ret = rueckkehrUrl("https://organizer.example/intern?fall=88781#old", "correct");
  const url = kassenUrl(option, "https://shop-stage.example", "EUR", ret);
  expect(url).toMatch(`&currency=EUR&sgo_return=${encodeURIComponent(ret)}&return=${encodeURIComponent(ret)}`);
  for (const href of ["http://example.com", "javascript:bad", "not-url"]) expect(kassenUrl(option, "https://shop-stage.example", "EUR", href)).not.toContain("sgo_return");
});
async function mount(adapter, onRueckkehr) {
  container = dom.document.createElement("div"); dom.document.body.append(container); root = createRoot(container);
  function Probe() { const { aktion } = useKaufRueckkehr({ onRueckkehr }); return <output>{aktion}</output>; }
  await act(async () => root.render(<StrictMode>{adapter ? <KaufDialogProvider adapter={adapter}><Probe /></KaufDialogProvider> : <Probe />}</StrictMode>));
}
test("return refreshes once, removes markers, preserves case/history/hash, never requests start", async () => {
  dom.history.replaceState({ kept: 1 }, "", "/intern?fall=88781&sgo_kauf=1&sgo_aktion=style#kept");
  const refreshSession = vi.fn(async () => ({ zeichen: 10, tarif: "Hobby" })), request = vi.fn(() => { throw new Error("No API writes allowed"); }), onRueckkehr = vi.fn(() => {});
  await mount({ refreshSession, request }, onRueckkehr);
  await act(async () => { await Promise.resolve(); await Promise.resolve(); });
  expect(refreshSession).toHaveBeenCalledTimes(2); expect(request).not.toHaveBeenCalled(); expect(onRueckkehr).toHaveBeenCalledWith("style");
  expect(dom.location.href).toBe("https://organizer.example/intern?fall=88781#kept"); expect(dom.history.state).toEqual({ kept: 1 });
  expect(loading.mock.calls[0][0]).toBe("Kauf wird verbucht …");
  expect(success.mock.calls[0][0]).toBe(KAUF_VERBUCHUNG_ABGESCHLOSSEN);
  expect(message).not.toHaveBeenCalled();
});
test("fresh return without baseline or snapshot shows success after the session loads", async () => {
  dom.history.replaceState({ kept: 1 }, "", "/intern?fall=88781&sgo_kauf=1&sgo_aktion=style");
  const refreshSession = vi.fn(async () => ({ zeichen: 10, tarif: "Hobby", documentFlatGuthaben: 0, paketZeichen: 0 }));
  await mount({ refreshSession, request: async () => { throw new Error("No API writes allowed"); }, bestand: { documentFlatGuthaben: 0 } });
  await act(async () => { await Promise.resolve(); await Promise.resolve(); });
  expect(refreshSession).toHaveBeenCalledTimes(2);
  expect(success.mock.calls[0][0]).toBe(KAUF_VERBUCHUNG_ABGESCHLOSSEN);
  expect(message).not.toHaveBeenCalled();
});
test("fresh return without adapter baseline uses snapshot and books a pack increase", async () => {
  writeKaufStandSnapshot({ aktion: "style", stand: { zeichen: 10, tarif: "Hobby", paketZeichen: 0 } });
  dom.history.replaceState({ kept: 1 }, "", "/intern?fall=88781&sgo_kauf=1&sgo_aktion=style");
  const refreshSession = vi.fn(async () => ({ zeichen: 10, tarif: "Hobby", paketZeichen: 80_000 }));
  await mount({ refreshSession, request: async () => { throw new Error("No API writes allowed"); }, bestand: { documentFlatGuthaben: 0 } });
  await act(async () => { await Promise.resolve(); await Promise.resolve(); });
  expect(success.mock.calls[0][0]).toBe("Guthaben aktualisiert. Du kannst die Aktion jetzt starten.");
  expect(message).not.toHaveBeenCalled();
});
test("expired snapshot is ignored and still shows success after the session loads", async () => {
  writeKaufStandSnapshot({ ts: Date.now() - KAUF_STAND_SNAPSHOT_MAX_AGE_MS - 1, aktion: "style", stand: { zeichen: 10, tarif: "Hobby" } });
  dom.history.replaceState({ kept: 1 }, "", "/intern?sgo_kauf=1&sgo_aktion=style");
  const refreshSession = vi.fn(async () => ({ zeichen: 10, tarif: "Hobby" }));
  await mount({ refreshSession, request: async () => ({}), bestand: { documentFlatGuthaben: 0 } });
  await act(async () => { await Promise.resolve(); await Promise.resolve(); });
  expect(success.mock.calls[0][0]).toBe(KAUF_VERBUCHUNG_ABGESCHLOSSEN);
  expect(message).not.toHaveBeenCalled();
});
test("loaded baseline without change shows the lasting refresh hint", async () => {
  const realNow = Date.now.bind(Date);
  const realTimeout = globalThis.setTimeout;
  let t = realNow();
  Date.now = () => t;
  globalThis.setTimeout = (fn, ms, ...rest) => {
    if (typeof ms === "number" && ms > 0) t += ms;
    return realTimeout(fn, 0, ...rest);
  };
  try {
    dom.history.replaceState({ kept: 1 }, "", "/intern?sgo_kauf=1&sgo_aktion=style");
    const refreshSession = vi.fn(async () => ({ zeichen: 10, tarif: "Hobby" }));
    await mount({ refreshSession, request: async () => ({}), bestand: { aktuellerTarif: "Hobby", documentFlatGuthaben: 0, zeichenUebrig: 10 } });
    await act(async () => {
      for (let i = 0; i < 60; i++) await Promise.resolve();
      await new Promise((r) => realTimeout(r, 30));
    });
    expect(message.mock.calls.some((call) => call[1]?.duration === Infinity)).toBe(true);
    expect(success).not.toHaveBeenCalled();
  } finally {
    Date.now = realNow;
    globalThis.setTimeout = realTimeout;
  }
});
test("return treats a higher character stand as booked without starting an action", async () => {
  dom.history.replaceState({ kept: 1 }, "", "/intern?fall=88781&sgo_kauf=1&sgo_aktion=style#kept");
  const refreshSession = vi.fn(async () => ({ zeichen: 80 })), request = vi.fn(() => { throw new Error("No API writes allowed"); }), onRueckkehr = vi.fn(() => {});
  await mount({ refreshSession, request, bestand: { aktuellerTarif: "Hobby", documentFlatGuthaben: 0, zeichenUebrig: 10 } }, onRueckkehr);
  await act(async () => { await Promise.resolve(); });
  expect(refreshSession).toHaveBeenCalledTimes(2);
  expect(request).not.toHaveBeenCalled();
  expect(onRueckkehr).toHaveBeenCalledWith("style");
  expect(success).toHaveBeenCalled();
});
test("return treats higher paket_zeichen as booked while the tariff rest stays the same", async () => {
  dom.history.replaceState({ kept: 1 }, "", "/intern?fall=88781&sgo_kauf=1&sgo_aktion=fn-correct#kept");
  const refreshSession = vi.fn(async () => ({ zeichen: 10, tarif: "Hobby", paketZeichen: 80_000 })), request = vi.fn(() => { throw new Error("No API writes allowed"); }), onRueckkehr = vi.fn(() => {});
  await mount({ refreshSession, request, bestand: { aktuellerTarif: "Hobby", documentFlatGuthaben: 0, zeichenUebrig: 10, paketZeichen: 0 } }, onRueckkehr);
  await act(async () => { await Promise.resolve(); });
  expect(request).not.toHaveBeenCalled();
  expect(onRueckkehr).toHaveBeenCalledWith("fn-correct");
  expect(success).toHaveBeenCalled();
  expect(message).not.toHaveBeenCalled();
});
test("showToast false skips package toasts and still refreshes", async () => {
  dom.history.replaceState({ kept: 1 }, "", "/intern?fall=88781&sgo_kauf=1&sgo_aktion=style#kept");
  const refreshSession = vi.fn(async () => ({ zeichen: 80 }));
  container = dom.document.createElement("div"); dom.document.body.append(container); root = createRoot(container);
  function Probe() {
    const { aktion } = useKaufRueckkehr({ showToast: false, onRueckkehr: () => {} });
    return <output>{aktion}</output>;
  }
  await act(async () => root.render(<KaufDialogProvider adapter={{ refreshSession, request: async () => ({}), bestand: { aktuellerTarif: "Hobby", documentFlatGuthaben: 0, zeichenUebrig: 10 } }}><Probe /></KaufDialogProvider>));
  await act(async () => { await Promise.resolve(); });
  expect(refreshSession).toHaveBeenCalled();
  expect(success).not.toHaveBeenCalled();
  expect(loading).not.toHaveBeenCalled();
});
test("without provider invokes only return callback and no action", async () => {
  dom.history.replaceState(null, "", "/intern?sgo_kauf=1");
  const callback = vi.fn(() => {}); await mount(null, callback);
  expect(callback).toHaveBeenCalledTimes(1); expect(callback).toHaveBeenCalledWith(undefined);
  expect(dom.location.search).toBe("");
});
test("unmount aborts post-timeout refresh polling", async () => {
  const realNow = Date.now.bind(Date);
  const realTimeout = globalThis.setTimeout;
  let t = realNow();
  Date.now = () => t;
  globalThis.setTimeout = (fn, ms, ...rest) => {
    if (typeof ms === "number" && ms > 0) t += ms;
    return realTimeout(fn, 0, ...rest);
  };
  try {
    dom.history.replaceState({ kept: 1 }, "", "/intern?sgo_kauf=1&sgo_aktion=style");
    const refreshSession = vi.fn(async () => ({ zeichen: 10, tarif: "Hobby" }));
    await mount({ refreshSession, request: async () => ({}), bestand: { aktuellerTarif: "Hobby", documentFlatGuthaben: 0, zeichenUebrig: 10 } });
    await act(async () => {
      for (let i = 0; i < 80; i++) await Promise.resolve();
      await new Promise((r) => realTimeout(r, 30));
    });
    const callsAtUnmount = refreshSession.mock.calls.length;
    await act(async () => root.unmount());
    root = undefined;
    t += 60_000;
    await act(async () => {
      for (let i = 0; i < 40; i++) await Promise.resolve();
      await new Promise((r) => realTimeout(r, 30));
    });
    expect(refreshSession.mock.calls.length).toBe(callsAtUnmount);
  } finally {
    Date.now = realNow;
    globalThis.setTimeout = realTimeout;
  }
});
test("post-timeout polling stops after two minutes", async () => {
  const realNow = Date.now.bind(Date);
  const realTimeout = globalThis.setTimeout;
  let t = realNow();
  Date.now = () => t;
  globalThis.setTimeout = (fn, ms, ...rest) => {
    if (typeof ms === "number" && ms > 0) t += ms;
    return realTimeout(fn, 0, ...rest);
  };
  try {
    dom.history.replaceState({ kept: 1 }, "", "/intern?sgo_kauf=1&sgo_aktion=style");
    const refreshSession = vi.fn(async () => ({ zeichen: 10, tarif: "Hobby" }));
    await mount({ refreshSession, request: async () => ({}), bestand: { aktuellerTarif: "Hobby", documentFlatGuthaben: 0, zeichenUebrig: 10 } }, () => {});
    const beforeCap = refreshSession.mock.calls.length;
    t += 2 * 60_000 + KAUF_VERBUCHUNG_INTERVAL_MS;
    await act(async () => {
      for (let i = 0; i < 40; i++) await Promise.resolve();
      await new Promise((r) => realTimeout(r, 30));
    });
    const afterCap = refreshSession.mock.calls.length;
    t += KAUF_VERBUCHUNG_INTERVAL_MS * 5;
    await act(async () => {
      for (let i = 0; i < 20; i++) await Promise.resolve();
    });
    expect(afterCap).toBeGreaterThan(beforeCap);
    expect(refreshSession.mock.calls.length).toBe(afterCap);
  } finally {
    Date.now = realNow;
    globalThis.setTimeout = realTimeout;
  }
});
test("hiding the document does not abort post-timeout polling", async () => {
  const realNow = Date.now.bind(Date);
  const realTimeout = globalThis.setTimeout;
  const abortSpy = vi.spyOn(AbortController.prototype, "abort");
  let t = realNow();
  Date.now = () => t;
  globalThis.setTimeout = (fn, ms, ...rest) => {
    if (typeof ms === "number" && ms > 0) t += ms;
    return realTimeout(fn, 0, ...rest);
  };
  try {
    dom.history.replaceState({ kept: 1 }, "", "/intern?sgo_kauf=1&sgo_aktion=style");
    const refreshSession = vi.fn(async () => ({ zeichen: 10, tarif: "Hobby" }));
    await mount({ refreshSession, request: async () => ({}), bestand: { aktuellerTarif: "Hobby", documentFlatGuthaben: 0, zeichenUebrig: 10 } }, () => {});
    await act(async () => {
      for (let i = 0; i < 200; i++) {
        await Promise.resolve();
        if (message.mock.calls.length) break;
      }
      await new Promise((r) => realTimeout(r, 30));
    });
    expect(message).toHaveBeenCalled();
    const abortsAtHide = abortSpy.mock.calls.length;
    Object.defineProperty(dom.document, "visibilityState", { configurable: true, value: "hidden" });
    await act(async () => {
      dom.document.dispatchEvent(new Event("visibilitychange"));
      await Promise.resolve();
    });
    expect(abortSpy.mock.calls.length).toBe(abortsAtHide);
  } finally {
    abortSpy.mockRestore();
    Date.now = realNow;
    globalThis.setTimeout = realTimeout;
    Object.defineProperty(dom.document, "visibilityState", { configurable: true, value: "visible" });
  }
});
test("mount with a fresh stored notice applies once", async () => {
  dom.history.replaceState({ kept: 1 }, "", "/intern?fall=88781");
  const ts = Date.now();
  writeStoredNotice(ts, "style");
  const refreshSession = vi.fn(async () => ({ zeichen: 80, tarif: "Hobby" }));
  const onRueckkehr = vi.fn(() => {});
  await mount({ refreshSession, request: async () => ({}), bestand: { aktuellerTarif: "Hobby", documentFlatGuthaben: 0, zeichenUebrig: 10 } }, onRueckkehr);
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  expect(onRueckkehr).toHaveBeenCalledWith("style");
  const callsAfterMount = onRueckkehr.mock.calls.length;
  await act(async () => {
    dom.dispatchEvent(new Event("focus"));
    await Promise.resolve();
  });
  expect(onRueckkehr.mock.calls.length).toBe(callsAfterMount);
  expect(dom.sessionStorage.getItem(handledTsKey())).toBe(String(ts));
});
test("reload with sessionStorage handled-ts matching notice does not apply again", async () => {
  dom.history.replaceState({ kept: 1 }, "", "/intern?fall=88781");
  const ts = Date.now();
  writeStoredNotice(ts, "style");
  dom.sessionStorage.setItem(handledTsKey(), String(ts));
  const refreshSession = vi.fn(async () => ({ zeichen: 80, tarif: "Hobby" }));
  const onRueckkehr = vi.fn(() => {});
  await mount({ refreshSession, request: async () => ({}), bestand: { aktuellerTarif: "Hobby", documentFlatGuthaben: 0, zeichenUebrig: 10 } }, onRueckkehr);
  await act(async () => { await Promise.resolve(); });
  expect(onRueckkehr).not.toHaveBeenCalled();
  expect(refreshSession).not.toHaveBeenCalled();
});
test("reload with a newer stored notice applies the new action", async () => {
  dom.history.replaceState({ kept: 1 }, "", "/intern?fall=88781");
  const oldTs = Date.now() - 5_000;
  const newTs = Date.now();
  writeStoredNotice(newTs, "fn-correct");
  dom.sessionStorage.setItem(handledTsKey(), String(oldTs));
  const refreshSession = vi.fn(async () => ({ zeichen: 80, tarif: "Hobby" }));
  const onRueckkehr = vi.fn(() => {});
  await mount({ refreshSession, request: async () => ({}), bestand: { aktuellerTarif: "Hobby", documentFlatGuthaben: 0, zeichenUebrig: 10 } }, onRueckkehr);
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  expect(onRueckkehr).toHaveBeenCalledWith("fn-correct");
  expect(dom.sessionStorage.getItem(handledTsKey())).toBe(String(newTs));
});
