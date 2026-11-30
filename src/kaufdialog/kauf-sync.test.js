import { expect, test } from "vitest";
import { announceKaufRueckkehr, closeCheckoutTab, kaufNoticeFromMessage, kaufRueckkehrHref, KAUF_CHANNEL, KAUF_MESSAGE_TYPE, KAUF_STORAGE_KEY, parseKaufRueckkehrNotice } from "./kauf-sync";

test("return URL is this origin closer page, never the manuscript", () => {
  expect(kaufRueckkehrHref("https://editor.example", "fn-correct")).toBe("https://editor.example/kauf-rueckkehr?sgo_kauf=1&sgo_aktion=fn-correct");
  expect(kaufRueckkehrHref("http://localhost", "x")).toBeUndefined();
});

test("postMessage notices only from the same origin", () => {
  const self = "https://editor.example";
  const ok = { type: KAUF_MESSAGE_TYPE, ts: 2, aktion: "xray" };
  expect(kaufNoticeFromMessage("https://evil.example", ok, self)).toBeNull();
  expect(kaufNoticeFromMessage(self, { type: KAUF_MESSAGE_TYPE, ts: "no" }, self)).toBeNull();
  expect(kaufNoticeFromMessage(self, ok, self)).toEqual(ok);
});

test("broadcast and storage payloads need shell:kauf-rueckkehr type", () => {
  const full = { type: KAUF_MESSAGE_TYPE, ts: 3, aktion: "xray" };
  expect(parseKaufRueckkehrNotice(full)).toEqual(full);
  expect(parseKaufRueckkehrNotice({ ts: 3, aktion: "xray" })).toBeNull();
  expect(parseKaufRueckkehrNotice({ type: KAUF_MESSAGE_TYPE, ts: "x" })).toBeNull();
});

test("announce writes a typed localStorage marker other tabs can read", () => {
  const store = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", { configurable: true, value: { opener: null, location: { origin: "https://editor.example" }, localStorage: { setItem: (k, v) => store.set(k, v), getItem: (k) => store.get(k) ?? null } } });
  class FakeChannel {
    static last;
    constructor(name) { this.name = name; FakeChannel.last = this; }
    postMessage(data) { this.data = data; }
    close() {}
  }
  globalThis.BroadcastChannel = FakeChannel;
  try {
    const notice = announceKaufRueckkehr("agent");
    expect(notice.aktion).toBe("agent");
    expect(notice.type).toBe(KAUF_MESSAGE_TYPE);
    expect(JSON.parse(store.get(KAUF_STORAGE_KEY))).toEqual(notice);
    expect(FakeChannel.last.name).toBe(KAUF_CHANNEL);
    expect(FakeChannel.last.data).toEqual(notice);
  } finally {
    if (previous) Object.defineProperty(globalThis, "window", previous);
    else delete globalThis.window;
    delete globalThis.BroadcastChannel;
  }
});

test("closeCheckoutTab focuses opener then closes", () => {
  let focused = false, closed = false;
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", { configurable: true, value: { opener: { focus: () => { focused = true; } }, close: () => { closed = true; }, closed: false } });
  try {
    expect(closeCheckoutTab()).toBe(false);
    expect(focused).toBe(true);
    expect(closed).toBe(true);
  } finally {
    if (previous) Object.defineProperty(globalThis, "window", previous);
    else delete globalThis.window;
  }
});
