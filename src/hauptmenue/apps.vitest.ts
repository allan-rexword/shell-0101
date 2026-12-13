import { describe, expect, it } from "vitest";
import { resolveShellConfig } from "../config";
import { setResolvedShellConfig } from "../runtime";
import { FIXTURE_APPS, testShellConfig } from "../test/fixture-apps";
import { istAppWechselnVerfuegbar, istFahrplanVerfuegbar, menueApps, navOrder } from "./apps";
import { applyKatalog, menueAppGruppen } from "./katalog";
import { appDeepLink, fahrplanZielHref, homepageUrl, organizerUploadUrl } from "./urls";

describe("hauptmenue catalog", () => {
  it("never lists the current app", () => {
    const ids = menueApps("analyse", FIXTURE_APPS).map((a) => a.id);
    expect(ids).not.toContain("analyse");
    expect(ids).toContain("organizer");
    expect(ids).toContain("editor");
    expect(ids).toContain("audio");
  });

  it("maps organizer in the catalog and groups it in vorbereiten", () => {
    const raw = { id: "organizer", label: "organizer", icon: "organizer" } as const;
    const cataloged = applyKatalog({ ...raw, href: "https://organizer.example/intern" });
    expect(cataloged.label).toBe("Organizer");
    expect(cataloged.group).toBe("vorbereiten");

    const gruppen = menueAppGruppen("cover", FIXTURE_APPS);
    expect(gruppen.map((s) => s.group?.id)).toEqual(["vorbereiten", "selfpublishing", "verlag", "extras"]);
    expect(gruppen.some((s) => s.group === null)).toBe(false);
    const vorbereiten = gruppen.find((s) => s.group?.id === "vorbereiten");
    expect(vorbereiten?.apps.map((a) => a.id)).toEqual(["analyse", "editor", "organizer"]);
    expect(vorbereiten?.apps.map((a) => a.label)).toEqual(["Gutachten (X-Ray)", "Textbuddy Editor", "Organizer"]);
  });

  it("orders switcher apps by catalog groups", () => {
    expect(menueApps("organizer", FIXTURE_APPS).map((a) => a.id)).toEqual([
      "analyse",
      "editor",
      "layout",
      "cover",
      "mockups",
      "audio",
      "selfpublishing",
      "expose",
      "metadaten",
    ]);
    expect(menueAppGruppen("organizer", FIXTURE_APPS).map((s) => s.group?.id)).toEqual([
      "vorbereiten",
      "selfpublishing",
      "verlag",
      "extras",
    ]);
    const vorbereiten = menueAppGruppen("organizer", FIXTURE_APPS)[0];
    expect(vorbereiten?.apps.map((a) => a.label)).toEqual(["Gutachten (X-Ray)", "Textbuddy Editor"]);
    expect(menueApps("organizer", FIXTURE_APPS).find((a) => a.id === "editor")?.id).toBe("editor");
    expect(menueApps("organizer", FIXTURE_APPS, "en").find((a) => a.id === "editor")?.label).toBe("Textbuddy Editor");
    expect(menueApps("organizer", FIXTURE_APPS, "fr").find((a) => a.id === "editor")?.label).toBe("Éditeur Textbuddy");
    expect(menueApps("organizer", FIXTURE_APPS).find((a) => a.id === "selfpublishing")?.label).toBe("Veröffentlichung");
    expect(menueApps("organizer", FIXTURE_APPS, "en").find((a) => a.id === "expose")?.label).toBe("Proposal & publishers");
    const branded = menueApps("organizer", FIXTURE_APPS.map((a) => (a.id === "editor" ? { ...a, brandLabel: "Host-Editor" } : a)));
    expect(branded.find((a) => a.id === "editor")?.label).toBe("Host-Editor");
  });

  it("hides Fahrplan unless the host or an open case says it exists", () => {
    expect(istFahrplanVerfuegbar({})).toBe(false);
    expect(istFahrplanVerfuegbar({ auftrag: "12" })).toBe(true);
    expect(istFahrplanVerfuegbar({ auftrag: "12", fahrplan: false })).toBe(false);
    expect(istFahrplanVerfuegbar({ auftrag: "12" }, false)).toBe(false);
    expect(istFahrplanVerfuegbar({}, true)).toBe(true);
    expect(istFahrplanVerfuegbar({ auftrag: "12" }, (ctx) => ctx.auftrag === "99")).toBe(false);
  });

  it("hides App wechseln on Organizer without an open case", () => {
    expect(istAppWechselnVerfuegbar("organizer", {})).toBe(false);
    expect(istAppWechselnVerfuegbar("organizer", { auftrag: "  " })).toBe(false);
    expect(istAppWechselnVerfuegbar("organizer", { auftrag: "12" })).toBe(true);
    expect(istAppWechselnVerfuegbar("analyse", {})).toBe(true);
    expect(istAppWechselnVerfuegbar("organizer", {}, true)).toBe(true);
    expect(istAppWechselnVerfuegbar("organizer", { auftrag: "12" }, false)).toBe(false);
    expect(istAppWechselnVerfuegbar("organizer", {}, (_, app) => app === "analyse")).toBe(false);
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
    expect(homepageUrl()).toMatch(/^https:\/\/www\.example\/?(\?sgo_lang=[a-z]{2})?$/);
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
