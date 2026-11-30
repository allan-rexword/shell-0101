import { describe, expect, it } from "vitest";
import { resolveShellConfig } from "../config";
import { setResolvedShellConfig } from "../runtime";
import { FIXTURE_APPS, testShellConfig } from "../test/fixture-apps";
import { menueApps, navOrder } from "./apps";
import { appDeepLink, fahrplanZielHref, homepageUrl, organizerUploadUrl } from "./urls";

describe("hauptmenue catalog", () => {
  it("never lists the current app", () => {
    const ids = menueApps("analyse", FIXTURE_APPS).map((a) => a.id);
    expect(ids).not.toContain("analyse");
    expect(ids).toContain("organizer");
    expect(ids).toContain("editor");
    expect(ids).toContain("audio");
  });

  it("keeps signed-in order without the current module as a bar item", () => {
    expect(navOrder(true)).toEqual(["organizer", "neu", "apps", "fahrplan", "konto"]);
    expect(navOrder(false)).toEqual(["organizer", "apps", "fahrplan", "preise", "anmelden", "registrieren"]);
  });

  it("builds deep links from host config", () => {
    setResolvedShellConfig(resolveShellConfig(testShellConfig()));
    const href = appDeepLink("editor", { auftrag: "a/b" }, { apps: FIXTURE_APPS });
    expect(href).toBe("https://editor.example/editor/a%2Fb");
    for (const app of FIXTURE_APPS) {
      const u = appDeepLink(app.id, { auftrag: "12" }, { apps: FIXTURE_APPS });
      expect(u.startsWith("https://")).toBe(true);
    }
    expect(appDeepLink("cover", { auftrag: "12" }, { apps: FIXTURE_APPS })).toContain("auftrag=12");
    expect(appDeepLink("selfpublishing", { auftrag: "12" }, { apps: FIXTURE_APPS })).toBe(
      "https://expose.example/intern/expose/12?weg=selfpublishing",
    );
    expect(appDeepLink("selfpublishing", { auftrag: "12" }, { apps: FIXTURE_APPS })).not.toMatch(/organizer\.example/);
  });

  it("uses homepage and upload URLs from config", () => {
    setResolvedShellConfig(resolveShellConfig(testShellConfig()));
    expect(homepageUrl()).toBe("https://www.example");
    expect(organizerUploadUrl("https://app.example/intern?fall=1", { apps: FIXTURE_APPS })).toContain("upload=1");
    expect(organizerUploadUrl("https://app.example/intern?fall=1", { apps: FIXTURE_APPS })).toContain("rueckkehr=");
  });

  it("builds Fahrplan and app-switch deep links from the resolved catalog", () => {
    const apps = resolveShellConfig(
      testShellConfig({
        env: "preview",
        apps: [
          {
            id: "layout",
            label: "Layout",
            previewHref: "https://layout-preview.example/buch/{id}",
            liveHref: "https://layout.example/buch/{id}",
          },
        ],
      }),
    ).apps;
    expect(appDeepLink("layout", { auftrag: "12" }, { apps })).toBe("https://layout-preview.example/buch/12");
    expect(fahrplanZielHref({ app: "layout" }, { auftrag: "12" }, { apps })).toBe(
      "https://layout-preview.example/buch/12",
    );

    const liveApps = resolveShellConfig(
      testShellConfig({
        env: "live",
        apps: [
          {
            id: "layout",
            label: "Layout",
            previewHref: "https://layout-preview.example/buch/{id}",
            liveHref: "https://layout.example/buch/{id}",
          },
        ],
      }),
    ).apps;
    expect(appDeepLink("layout", { auftrag: "12" }, { apps: liveApps })).toBe("https://layout.example/buch/12");
    expect(fahrplanZielHref({ app: "missing", href: "https://fallback.example/x" }, {}, { apps: liveApps })).toBe(
      "https://fallback.example/x",
    );
  });
});
