import { expect, test } from "vitest";
import {
  PENDING_AKTION_KEY,
  clearPendingAktion,
  markPendingAktionResume,
  persistPendingAktionUrl,
  readPendingAktion,
  writePendingAktion,
} from "./pending-aktion";

function memory() {
  const data = new Map();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => { data.set(k, v); },
    removeItem: (k) => { data.delete(k); },
    data,
  };
}

test("Pending-Aktion überlebt sessionStorage und URL, startet nichts", () => {
  const session = memory();
  const local = memory();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  const hrefs = { href: "https://editor.example/editor/88781" };
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      sessionStorage: session,
      localStorage: local,
      location: hrefs,
      history: { state: { kept: 1 }, replaceState(_s, _t, url) { hrefs.href = String(url); } },
    },
  });
  try {
    writePendingAktion({ caseId: "88781", aktion: "fn-correct", label: "Rechtschreibung" });
    persistPendingAktionUrl("fn-correct");
    expect(readPendingAktion()).toMatchObject({ caseId: "88781", aktion: "fn-correct", label: "Rechtschreibung" });
    expect(hrefs.href).toContain("sgo_aktion=fn-correct");
    expect(hrefs.href).not.toContain("sgo_kauf");
    expect(JSON.parse(session.data.get(PENDING_AKTION_KEY)).aktion).toBe("fn-correct");
    expect(JSON.parse(local.data.get(PENDING_AKTION_KEY)).aktion).toBe("fn-correct");
    markPendingAktionResume("fn-correct");
    expect(readPendingAktion()?.resume).toBe(true);
    clearPendingAktion();
    expect(readPendingAktion()).toBeUndefined();
    expect(hrefs.href).not.toContain("sgo_aktion");
  } finally {
    if (previous) Object.defineProperty(globalThis, "window", previous);
    else delete globalThis.window;
  }
});

test("URL-sgo_aktion ohne Speicher reicht zum Wiederfinden", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      sessionStorage: { getItem: () => { throw new Error("blocked"); }, setItem() {}, removeItem() {} },
      localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
      location: { href: "https://editor.example/editor/1?sgo_aktion=fn-style" },
    },
  });
  try {
    expect(readPendingAktion()).toMatchObject({ aktion: "fn-style" });
  } finally {
    if (previous) Object.defineProperty(globalThis, "window", previous);
    else delete globalThis.window;
  }
});
