import { describe, expect, it } from "vitest";
import { resolveApps, resolveEnvUrl, resolveShellConfig, sessionEndpointUrl } from "./config";
import { testShellConfig } from "./test/fixture-apps";

const dualApps = [
  {
    id: "organizer",
    label: "Organizer",
    previewHref: "https://organizer-preview.example/intern",
    liveHref: "https://organizer.example/intern",
  },
  {
    id: "layout",
    label: "Layout",
    previewHref: "https://layout-preview.example/buch/{id}",
  },
  {
    id: "editor",
    label: "Editor",
    href: "https://editor.example/editor/{id}",
  },
];

describe("resolveApps / urls by env", () => {
  it("uses previewHref in preview mode and liveHref in live mode", () => {
    const preview = resolveApps(dualApps, "preview");
    expect(preview.map((a) => a.id)).toEqual(["organizer", "layout", "editor"]);
    expect(preview.find((a) => a.id === "organizer")?.href).toBe("https://organizer-preview.example/intern");
    expect(preview.find((a) => a.id === "layout")?.href).toBe("https://layout-preview.example/buch/{id}");

    const live = resolveApps(dualApps, "live");
    expect(live.map((a) => a.id)).toEqual(["organizer", "editor"]);
    expect(live.find((a) => a.id === "organizer")?.href).toBe("https://organizer.example/intern");
    expect(live.find((a) => a.id === "layout")).toBeUndefined();
  });

  it("keeps 1.0.x href for both modes", () => {
    const apps = [{ id: "analyse", label: "Analyse", href: "https://app.example/intern" }];
    expect(resolveApps(apps, "preview")[0]?.href).toBe("https://app.example/intern");
    expect(resolveApps(apps, "live")[0]?.href).toBe("https://app.example/intern");
  });

  it("does not fall back from previewHref in live mode", () => {
    expect(resolveApps([{ id: "layout", label: "Layout", previewHref: "https://layout-preview.example" }], "live")).toEqual([]);
  });

  it("resolves url objects without crossing modes", () => {
    const bound = { preview: "https://konto.preview.example", live: "https://konto.example" };
    expect(resolveEnvUrl(bound, "preview")).toBe("https://konto.preview.example");
    expect(resolveEnvUrl(bound, "live")).toBe("https://konto.example");
    expect(resolveEnvUrl({ preview: "https://only.preview.example" }, "live")).toBeUndefined();
    expect(resolveEnvUrl("/konto", "live")).toBe("/konto");
  });

  it("pins env on resolveShellConfig and filters apps", () => {
    const live = resolveShellConfig(
      testShellConfig({
        env: "live",
        apps: dualApps,
        urls: {
          kontoHref: { preview: "/k-preview", live: "/k" },
          shopHref: "/s",
          loginHref: "/login",
          preiseHref: "https://www.example/preise",
          homepage: { preview: "https://preview.www.example", live: "https://www.example" },
        },
      }),
    );
    expect(live.env).toBe("live");
    expect(live.apps.map((a) => a.id)).toEqual(["organizer", "editor"]);
    expect(live.urls.kontoHref).toBe("/k");
    expect(live.urls.homepage).toBe("https://www.example");

    const preview = resolveShellConfig(testShellConfig({ env: "preview", apps: dualApps }));
    expect(preview.env).toBe("preview");
    expect(preview.apps.find((a) => a.id === "layout")?.href).toContain("layout-preview.example");
  });
});

describe("sessionEndpointUrl", () => {
  it("leaves the path unchanged without order context", () => {
    expect(sessionEndpointUrl("/wp-json/scribigo-partner/v1/session")).toBe("/wp-json/scribigo-partner/v1/session");
    expect(sessionEndpointUrl("/session", null)).toBe("/session");
    expect(sessionEndpointUrl("/session", "  ")).toBe("/session");
  });

  it("appends auftrag for order-scoped session reads", () => {
    expect(sessionEndpointUrl("/wp-json/scribigo-partner/v1/session", "auftrag-1")).toBe(
      "/wp-json/scribigo-partner/v1/session?auftrag=auftrag-1",
    );
    expect(sessionEndpointUrl("/session?foo=1", "a/b")).toBe("/session?foo=1&auftrag=a%2Fb");
  });
});