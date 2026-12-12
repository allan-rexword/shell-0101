import { describe, expect, it } from "vitest";
import { katalogAppIdFuerSchritt } from "./katalog";

describe("katalogAppIdFuerSchritt with product prefix", () => {
  it("maps <produkt>_feinschliff to the editor", () => {
    expect(katalogAppIdFuerSchritt("produkt_feinschliff")).toBe("editor");
    expect(katalogAppIdFuerSchritt("feinschliff")).toBe("editor");
  });
  it("keeps direct ids and explicit apps first", () => {
    expect(katalogAppIdFuerSchritt("analyse_start")).toBe("analyse");
    expect(katalogAppIdFuerSchritt("produkt_feinschliff", "gutachten")).toBe("analyse");
    expect(katalogAppIdFuerSchritt("unbekannt_xyz")).toBeUndefined();
  });
});
