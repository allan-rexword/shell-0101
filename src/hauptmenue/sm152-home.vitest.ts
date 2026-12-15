import { describe, expect, it } from "vitest";
import { homepageMitSprache } from "./urls";

describe("SM-152 homepageMitSprache with explicit language", () => {
  it("uses the explicit UI language for the href", () => {
    expect(homepageMitSprache("https://example.com/", "es")).toBe("https://example.com/?sgo_lang=es");
    expect(homepageMitSprache("https://example.com/?a=1", "IT")).toBe("https://example.com/?a=1&sgo_lang=it");
  });
});
