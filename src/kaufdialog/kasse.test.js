import { beforeAll, expect, test, vi } from "vitest";
import { Window } from "happy-dom";

const { warning } = vi.hoisted(() => ({ warning: vi.fn(() => {}) }));
vi.mock("sonner", () => ({ toast: { success: () => {}, warning } }));
const { mitSgoReturn, oeffneCheckoutTab, oeffneKasse, kassenUrl, reserviereCheckoutTab } = await import("./kasse.ts");
const { rueckkehrUrl } = await import("./rueckkehr.ts");
const { kaufOptionen } = await import("./berechnung.ts");

const dom = new Window({ url: "https://organizer.example/intern?fall=12" });
beforeAll(() => {
  Object.defineProperty(globalThis, "window", { configurable: true, value: dom });
  Object.defineProperty(globalThis, "document", { configurable: true, value: dom.document });
});

function checkoutTab(overrides = {}) {
  return { opener: {}, closed: false, location: { href: "about:blank" }, close: vi.fn(() => {}), ...overrides };
}

test("mitSgoReturn hangs encoded closer URL on Shop and Konto HTTPS pages", () => {
  const ret = rueckkehrUrl("https://organizer.example/intern?fall=12", "xray");
  const preise = mitSgoReturn("https://example.com/preise", ret);
  expect(preise).toContain("sgo_return=");
  expect(preise).toContain(encodeURIComponent(ret));
  const konto = mitSgoReturn("https://example.com/mein-konto?extra_flag=1", ret);
  expect(konto).toContain("extra_flag=1");
  expect(konto).toContain(`sgo_return=${encodeURIComponent(ret)}`);
  expect(konto).toContain(`return=${encodeURIComponent(ret)}`);
});

test("mitSgoReturn omits http and junk return targets", () => {
  expect(mitSgoReturn("https://example.com/preise", "http://organizer.example/intern")).toBe("https://example.com/preise?sgo_lang=de");
  expect(mitSgoReturn("javascript:alert(1)", rueckkehrUrl("https://organizer.example"))).toBe("javascript:alert(1)");
});

test("kassenUrl still appends sgo_return after cart and currency", () => {
  const option = kaufOptionen({ fehlbetrag: 2408 })[0];
  const ret = rueckkehrUrl("https://organizer.example/intern?fall=12", "xray");
  expect(kassenUrl(option, "https://shop-stage.example", "EUR", ret)).toMatch(`&currency=EUR&sgo_return=${encodeURIComponent(ret)}&return=${encodeURIComponent(ret)}`);
});

test("SM-150: purchase links carry sgo_lang from the UI language", () => {
  document.cookie = "sgo_lang=es; Path=/";
  const ret = rueckkehrUrl("https://organizer.example/intern?fall=12", "xray");
  expect(mitSgoReturn("https://example.com/warenkorb/?sgo_cart=1", ret)).toContain("sgo_lang=es");
  const option = kaufOptionen({ fehlbetrag: 2408 })[0];
  expect(kassenUrl(option, "https://shop-stage.example", "EUR", ret)).toMatch(/&sgo_lang=es$/);
  document.cookie = "sgo_lang=; Path=/; Max-Age=0";
});

test("kassenUrl stays HTTPS with Stage Woo IDs", () => {
  const option = kaufOptionen({ fehlbetrag: 2408 })[0];
  const url = kassenUrl(option, "https://shop-stage.example", "EUR");
  expect(url.startsWith("https://shop-stage.example/kasse/?sgo_cart=")).toBe(true);
  expect(url).toContain("currency=EUR");
  expect(url).not.toContain("http://");
});

test("oeffneCheckoutTab opens about:blank first then sets kassen location", () => {
  const url = "https://shop-stage.example/kasse/?sgo_cart=1:1&currency=EUR";
  const tab = checkoutTab();
  dom.open = vi.fn(() => tab);
  expect(oeffneCheckoutTab(url)).toBe(true);
  expect(tab.opener).toBeNull();
  expect(dom.open).toHaveBeenCalledTimes(1);
  expect(dom.open).toHaveBeenCalledWith("about:blank", "_blank");
  expect(dom.open.mock.calls[0]).toHaveLength(2);
  expect(tab.location.href).toBe(url);
});

test("oeffneCheckoutTab never passes a feature string or named target", () => {
  const tab = checkoutTab();
  dom.open = vi.fn(() => tab);
  oeffneCheckoutTab("https://shop-stage.example/kasse/?sgo_cart=8011:1&currency=EUR");
  expect(dom.open.mock.calls[0][1]).toBe("_blank");
  expect(dom.open.mock.calls[0][2]).toBeUndefined();
  expect(JSON.stringify(dom.open.mock.calls[0])).not.toContain("noopener");
});

test("blocked window.open shows a hint with a manual open action", () => {
  warning.mockClear();
  dom.open = vi.fn(() => null);
  expect(oeffneCheckoutTab("https://example.com/preise")).toBe(false);
  expect(warning).toHaveBeenCalledTimes(1);
  expect(warning.mock.calls[0][0]).toContain("blockiert");
  expect(warning.mock.calls[0][1].action.label).toBe("Link öffnen");
});

test("already closed window.open is treated as blocked", () => {
  warning.mockClear();
  dom.open = vi.fn(() => checkoutTab({ closed: true }));
  expect(oeffneCheckoutTab("https://shop-stage.example/kasse/?sgo_cart=1:1&currency=EUR")).toBe(false);
  expect(warning).toHaveBeenCalledTimes(1);
});

test("thrown window.open is treated as blocked", () => {
  warning.mockClear();
  dom.open = vi.fn(() => { throw new Error("blocked"); });
  expect(oeffneCheckoutTab("https://shop-stage.example/kasse/?sgo_cart=1:1&currency=EUR")).toBe(false);
  expect(warning).toHaveBeenCalledTimes(1);
});

test("thrown location assignment is treated as blocked", () => {
  warning.mockClear();
  const tab = checkoutTab({
    location: { set href(_value) { throw new Error("cross-origin"); }, get href() { return "about:blank"; } },
  });
  dom.open = vi.fn(() => tab);
  expect(oeffneCheckoutTab("https://shop-stage.example/kasse/?sgo_cart=1:1&currency=EUR")).toBe(false);
  expect(warning).toHaveBeenCalledTimes(1);
});

test("oeffneCheckoutTab with reserved tab does not call window.open again", () => {
  const url = "https://shop-stage.example/kasse/?sgo_cart=4292:1&currency=EUR";
  const tab = checkoutTab();
  dom.open = vi.fn(() => tab);
  const reserved = reserviereCheckoutTab();
  expect(dom.open).toHaveBeenCalledTimes(1);
  expect(oeffneCheckoutTab(url, reserved)).toBe(true);
  expect(dom.open).toHaveBeenCalledTimes(1);
  expect(tab.location.href).toBe(url);
});

test("oeffneKasse opens blank tab, sets location, then closes the dialog", () => {
  const option = kaufOptionen({ fehlbetrag: 2408 })[0];
  const url = kassenUrl(option, "https://shop-stage.example", "EUR");
  const reihenfolge = [];
  const tab = checkoutTab({
    location: {
      _href: "about:blank",
      set href(value) { reihenfolge.push("location"); this._href = value; },
      get href() { return this._href; },
    },
  });
  dom.open = vi.fn(() => { reihenfolge.push("open"); return tab; });
  const onClose = vi.fn(() => reihenfolge.push("close"));
  expect(oeffneKasse(option, "https://shop-stage.example", "EUR", onClose)).toBe(true);
  expect(reihenfolge).toEqual(["open", "location", "close"]);
  expect(tab.location.href).toBe(url);
  expect(dom.open).toHaveBeenCalledWith("about:blank", "_blank");
});

test("oeffneKasse still closes the dialog when the tab is blocked", () => {
  warning.mockClear();
  const option = kaufOptionen({ fehlbetrag: 2408 })[0];
  const onClose = vi.fn(() => {});
  dom.open = vi.fn(() => null);
  expect(oeffneKasse(option, "https://shop-stage.example", "EUR", onClose)).toBe(false);
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(warning).toHaveBeenCalledTimes(1);
});
