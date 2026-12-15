// @vitest-environment happy-dom
import { describe, expect, test } from "vitest";
import { homepageMitSprache, homepageUrl } from "./urls";

describe("Logo-Link behält die UI-Sprache (SM-151)", () => {
  test("sgo_lang aus Cookie wird angehängt, nur HTTPS", () => {
    document.cookie = "sgo_lang=es; path=/";
    expect(homepageMitSprache("https://example.com/")).toBe("https://example.com/?sgo_lang=es");
    expect(homepageUrl({ homepage: "https://example.com/start?x=1" })).toBe("https://example.com/start?x=1&sgo_lang=es");
    expect(homepageMitSprache("http://example.test/")).toBe("http://example.test/");
    expect(homepageMitSprache("")).toBe("");
    document.cookie = "sgo_lang=de; path=/";
    expect(homepageMitSprache("https://example.com/")).toBe("https://example.com/?sgo_lang=de");
  });
});
