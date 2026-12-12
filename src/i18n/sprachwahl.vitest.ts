import { describe, expect, test, beforeEach } from "vitest";
import { alsSprache, kontoSpracheAusSession, leseSprachCookie, sprachCookieDomain, sprachCookieString } from "./sprachwahl";
import { uiSprache } from "../hauptmenue/konto-stand";

describe("sprachwahl (SM-138)", () => {
  beforeEach(() => {
    document.cookie = "sgo_lang=; Max-Age=0; Path=/";
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
  });
  test("alsSprache", () => {
    expect(alsSprache("fr_FR")).toBe("fr");
    expect(alsSprache("en-GB")).toBe("en");
    expect(alsSprache("xx")).toBeNull();
  });
  test("cookie domain from configured cookie domains, else host-only", () => {
    const doms = ["*.example.de"];
    expect(sprachCookieDomain("app.example.de", doms)).toBe(".example.de");
    expect(sprachCookieDomain("example.de", [".example.de"])).toBe(".example.de");
    expect(sprachCookieDomain("id-preview-1--x.lovable.app", doms)).toBe("");
    expect(sprachCookieDomain("app.example.com", doms)).toBe("");
    expect(sprachCookieString("en", "a.example.de", doms)).toContain("Domain=.example.de");
    expect(sprachCookieString("en", "localhost", doms)).not.toContain("Domain=");
  });
  test("cookie parse", () => {
    expect(leseSprachCookie("a=1; sgo_lang=fr; b=2")).toBe("fr");
    expect(leseSprachCookie("a=1")).toBeNull();
  });
  test("session: scribigo_ui_locale before ui_locale", () => {
    expect(kontoSpracheAusSession({ scribigo_ui_locale: "fr_FR", ui_locale: "en_GB" })).toBe("fr");
    expect(kontoSpracheAusSession({ scribigo_ui_locale: "", ui_locale: "en_GB" })).toBe("en");
    expect(kontoSpracheAusSession({})).toBeNull();
  });
  test("precedence: ?sgo_lang > cookie > account > browser > de", () => {
    window.history.replaceState(null, "", "/x?sgo_lang=fr&a=1");
    expect(uiSprache("k", { scribigo_ui_locale: "en_GB" })).toBe("fr");
    expect(window.location.search).toBe("?a=1");
    expect(leseSprachCookie()).toBe("fr");
    expect(uiSprache("k", { scribigo_ui_locale: "en_GB" })).toBe("fr");
    document.cookie = "sgo_lang=; Max-Age=0; Path=/";
    expect(uiSprache("k", { scribigo_ui_locale: "en_GB" })).toBe("en");
  });
});
