// @vitest-environment happy-dom
import { describe, expect, test } from "vitest";
import { homepageMitSprache, homepageUrl } from "./urls";

describe("Logo-Link behält die UI-Sprache (SM-151)", () => {
  test("sgo_lang aus Cookie wird angehängt, nur HTTPS", () => {
    document.cookie = "sgo_lang=es; path=/";
    expect(homepageMitSprache("https://scribigo.com/")).toBe("https://scribigo.com/?sgo_lang=es");
    expect(homepageUrl({ homepage: "https://scribigo.de/start?x=1" })).toBe("https://scribigo.de/start?x=1&sgo_lang=es");
    expect(homepageMitSprache("http://example.test/")).toBe("http://example.test/");
    expect(homepageMitSprache("")).toBe("");
    document.cookie = "sgo_lang=de; path=/";
    expect(homepageMitSprache("https://scribigo.com/")).toBe("https://scribigo.com/?sgo_lang=de");
  });
});
