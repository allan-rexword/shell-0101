import { describe, expect, it } from "vitest";
import { defaultPreviewHost, resolveShellEnv } from "./env";

const tight = defaultPreviewHost;

describe("resolveShellEnv", () => {
  it("treats id-preview hostnames as preview", () => {
    expect(resolveShellEnv({ hostname: "editor-preview.example.com", isPreviewHost: tight })).toBe("preview");
    expect(resolveShellEnv({ hostname: "analyse-preview.stage.example", isPreviewHost: tight })).toBe("preview");
  });

  it("treats a published slug as live", () => {
    expect(resolveShellEnv({ hostname: "editor-abc123.example.app", isPreviewHost: tight })).toBe("live");
    expect(resolveShellEnv({ hostname: "www.example.com", isPreviewHost: tight })).toBe("live");
    expect(resolveShellEnv({ hostname: "app.example", isPreviewHost: tight })).toBe("live");
  });

  it("treats localhost as preview", () => {
    expect(resolveShellEnv({ hostname: "localhost", isPreviewHost: tight })).toBe("preview");
    expect(resolveShellEnv({ hostname: "127.0.0.1", isPreviewHost: tight })).toBe("preview");
  });

  it("honors extraPreviewHosts for explicit stage slugs", () => {
    expect(
      resolveShellEnv({
        hostname: "editor-stage.example",
        isPreviewHost: tight,
        extraPreviewHosts: ["editor-stage.example", "shop-stage.example"],
      }),
    ).toBe("preview");
    expect(
      resolveShellEnv({
        hostname: "editor-stage.example",
        isPreviewHost: tight,
      }),
    ).toBe("live");
  });

  it("lets a query param override the host", () => {
    expect(
      resolveShellEnv({
        hostname: "editor-preview.example.com",
        search: "?shell_env=prod",
        isPreviewHost: tight,
      }),
    ).toBe("live");
    expect(
      resolveShellEnv({
        hostname: "www.example.com",
        search: "shell_env=preview",
        isPreviewHost: tight,
      }),
    ).toBe("preview");
    expect(
      resolveShellEnv({
        hostname: "www.example.com",
        search: "?env=preview",
        envParam: "env",
        isPreviewHost: tight,
      }),
    ).toBe("preview");
  });

  it("lets stored mode override the host when no query is set", () => {
    expect(
      resolveShellEnv({
        hostname: "www.example.com",
        storedMode: "preview",
        isPreviewHost: tight,
      }),
    ).toBe("preview");
    expect(
      resolveShellEnv({
        hostname: "localhost",
        storedMode: "prod",
        isPreviewHost: tight,
      }),
    ).toBe("live");
    expect(
      resolveShellEnv({
        hostname: "localhost",
        search: "?shell_env=preview",
        storedMode: "live",
        isPreviewHost: tight,
      }),
    ).toBe("preview");
  });

  it("defaults to live without a hostname (SSR)", () => {
    expect(resolveShellEnv({})).toBe("live");
    expect(resolveShellEnv({ search: "", storedMode: null, isPreviewHost: tight })).toBe("live");
  });
});
