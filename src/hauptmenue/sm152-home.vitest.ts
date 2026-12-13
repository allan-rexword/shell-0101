import { describe, expect, it } from "vitest";
import { homepageMitSprache } from "./urls";

describe("SM-152 homepageMitSprache with explicit language", () => {
  it("uses the explicit UI language for the href", () => {
    expect(homepageMitSprache("https://scribigo.de/", "es")).toBe("https://scribigo.de/?sgo_lang=es");
    expect(homepageMitSprache("https://scribigo.de/?a=1", "IT")).toBe("https://scribigo.de/?a=1&sgo_lang=it");
  });
});
