import { describe, expect, it, vi } from "vitest";
import { resolveShellConfig } from "../config";
import { setResolvedShellConfig } from "../runtime";
import { testShellConfig } from "../test/fixture-apps";
import { DEFAULT_TRUSTED_ORIGINS, empfaengerOrigin, istVertrauensOrigin, originSet, postMessageAnVertrauensOrigins } from "./origins";

describe("consent origins", () => {
  it("trusts only configured origins, never a wildcard", () => {
    setResolvedShellConfig(
      resolveShellConfig(testShellConfig({ consent: { origins: ["https://www.example", "https://organizer.example"] } })),
    );
    expect(DEFAULT_TRUSTED_ORIGINS).toEqual([]);
    expect(istVertrauensOrigin("https://www.example")).toBe(true);
    expect(istVertrauensOrigin("https://evil.example")).toBe(false);
    expect(istVertrauensOrigin("*")).toBe(false);
    expect(originSet().has("*")).toBe(false);
    setResolvedShellConfig(null);
  });

  it("posts only to the real parent origin when that origin is trusted", () => {
    setResolvedShellConfig(resolveShellConfig(testShellConfig({ consent: { origins: ["https://organizer.example"] } })));
    const parent = { postMessage: vi.fn(), location: { origin: "https://organizer.example" } };
    postMessageAnVertrauensOrigins(parent, { type: "shell:consent" }, [], "parent");
    expect(parent.postMessage).toHaveBeenCalledTimes(1);
    expect(parent.postMessage).toHaveBeenCalledWith({ type: "shell:consent" }, "https://organizer.example");
    setResolvedShellConfig(null);
  });

  it("does not post to an untrusted embedder", () => {
    setResolvedShellConfig(resolveShellConfig(testShellConfig({ consent: { origins: ["https://organizer.example"] } })));
    vi.stubGlobal("window", { location: { origin: "https://layout.example" } });
    vi.stubGlobal("document", { referrer: "https://evil.example/" });
    vi.stubGlobal("location", { ancestorOrigins: { 0: "https://evil.example" } });
    const parent = { postMessage: vi.fn() };
    postMessageAnVertrauensOrigins(parent, { type: "shell:consent" }, [], "parent");
    expect(parent.postMessage).not.toHaveBeenCalled();
    expect(empfaengerOrigin(parent, "parent")).toBe("https://evil.example");
    vi.unstubAllGlobals();
    setResolvedShellConfig(null);
  });
});
