import { afterEach, expect, test } from "vitest";
import {
  KAUF_STAND_SNAPSHOT_KEY,
  KAUF_STAND_SNAPSHOT_MAX_AGE_MS,
  clearKaufStandSnapshot,
  kaufStandAusBestand,
  readKaufStandSnapshot,
  resolveKaufRueckkehrBaseline,
  writeKaufStandSnapshot,
} from "./kauf-stand-snapshot";

const store = new Map();
const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
function installWindow() {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem: (k) => store.get(k) ?? null,
        setItem: (k, v) => { store.set(k, v); },
        removeItem: (k) => { store.delete(k); },
      },
      sessionStorage: {
        getItem: () => { throw new Error("sessionStorage must not be used"); },
        setItem: () => { throw new Error("sessionStorage must not be used"); },
        removeItem: () => { throw new Error("sessionStorage must not be used"); },
      },
    },
  });
}
afterEach(() => {
  store.clear();
  if (previous) Object.defineProperty(globalThis, "window", previous);
  else delete globalThis.window;
});

test("schreibt nur Zähler nach localStorage, ohne Tokens", () => {
  installWindow();
  const snap = writeKaufStandSnapshot({
    aktion: "fn-correct",
    stand: { zeichen: 10, tarif: "Hobby", documentFlatGuthaben: 0, paketZeichen: 4 },
  });
  expect(snap.aktion).toBe("fn-correct");
  const raw = store.get(KAUF_STAND_SNAPSHOT_KEY);
  expect(raw).toContain("zeichen");
  expect(raw.toLowerCase()).not.toContain("token");
  expect(readKaufStandSnapshot("fn-correct")?.stand).toEqual({ zeichen: 10, tarif: "Hobby", documentFlatGuthaben: 0, paketZeichen: 4 });
});

test("abgelaufener Snapshot gilt nicht", () => {
  installWindow();
  writeKaufStandSnapshot({
    ts: Date.now() - KAUF_STAND_SNAPSHOT_MAX_AGE_MS - 1,
    aktion: "style",
    stand: { zeichen: 10, tarif: "Hobby" },
  });
  expect(readKaufStandSnapshot("style")).toBeUndefined();
});

test("fremde Aktion wird ignoriert", () => {
  installWindow();
  writeKaufStandSnapshot({ aktion: "style", stand: { zeichen: 3 } });
  expect(readKaufStandSnapshot("xray")).toBeUndefined();
  expect(readKaufStandSnapshot("style")?.stand.zeichen).toBe(3);
});

test("unvollständiger Adapterstand nimmt den Snapshot", () => {
  installWindow();
  writeKaufStandSnapshot({ aktion: "style", stand: { zeichen: 10, tarif: "Hobby", paketZeichen: 0 } });
  expect(resolveKaufRueckkehrBaseline({ documentFlatGuthaben: 0 }, "style")).toEqual({
    zeichen: 10, tarif: "Hobby", paketZeichen: 0, documentFlatGuthaben: undefined,
  });
});

test("geladener Adapterstand hat Vorrang vor dem Snapshot", () => {
  installWindow();
  writeKaufStandSnapshot({ aktion: "style", stand: { zeichen: 1, tarif: "Hobby" } });
  expect(resolveKaufRueckkehrBaseline({ zeichen: 20, tarif: "Autor", documentFlatGuthaben: 0 }, "style")).toEqual({
    zeichen: 20, tarif: "Autor", documentFlatGuthaben: 0, paketZeichen: undefined,
  });
});

test("kaufStandAusBestand übernimmt nur sichere Zähler", () => {
  expect(kaufStandAusBestand({ zeichenUebrig: 5, aktuellerTarif: "Hobby", documentFlatGuthaben: 0, paketZeichen: 8 })).toEqual({
    zeichen: 5, tarif: "Hobby", documentFlatGuthaben: 0, paketZeichen: 8,
  });
  expect(kaufStandAusBestand({ documentFlatGuthaben: 0 })).toEqual({
    zeichen: undefined, tarif: undefined, documentFlatGuthaben: 0, paketZeichen: undefined,
  });
});

test("clear entfernt den Snapshot", () => {
  installWindow();
  writeKaufStandSnapshot({ stand: { zeichen: 1 } });
  clearKaufStandSnapshot();
  expect(store.has(KAUF_STAND_SNAPSHOT_KEY)).toBe(false);
});
