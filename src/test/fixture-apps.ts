import type { ShellApp, ShellConfig } from "../config";

export const FIXTURE_APPS: ShellApp[] = [
  {
    id: "analyse",
    label: "X-Ray Gutachten",
    claim: "Potenzial und Zusammenhänge im Manuskript erkennen",
    href: "https://app.example/intern",
    icon: "analyse",
    deepLink: (ctx) =>
      ctx.auftrag?.trim()
        ? `https://app.example/intern?fall=${encodeURIComponent(ctx.auftrag.trim())}`
        : "https://app.example/intern",
  },
  {
    id: "editor",
    label: "Textbuddy Editor",
    claim: "Text lesen, bearbeiten und automatisch verbessern",
    href: "https://editor.example",
    icon: "editor",
    deepLink: (ctx) =>
      ctx.auftrag?.trim()
        ? `https://editor.example/editor/${encodeURIComponent(ctx.auftrag.trim())}`
        : "https://organizer.example/intern",
  },
  {
    id: "organizer",
    label: "Organizer",
    claim: "Alle Manuskripte",
    href: "https://organizer.example/intern",
    icon: "organizer",
    deepLink: (ctx) =>
      ctx.auftrag?.trim()
        ? `https://organizer.example/intern?fall=${encodeURIComponent(ctx.auftrag.trim())}`
        : "https://organizer.example/intern",
  },
  {
    id: "layout",
    label: "Buchsatz",
    claim: "Druckfertiges PDF und E-Book erzeugen",
    href: "https://layout.example",
    icon: "layout",
    deepLink: (ctx) =>
      ctx.auftrag?.trim() ? `https://layout.example/buch/${encodeURIComponent(ctx.auftrag.trim())}` : "https://organizer.example/intern",
  },
  {
    id: "expose",
    label: "Exposé & Verlag",
    claim: "Verlagssuche und Einreichungspaket vorbereiten",
    href: "https://expose.example",
    icon: "expose",
    deepLink: (ctx) =>
      ctx.auftrag?.trim()
        ? `https://expose.example/intern/expose/${encodeURIComponent(ctx.auftrag.trim())}`
        : "https://organizer.example/intern",
  },
  {
    id: "selfpublishing",
    label: "Veröffentlichung",
    claim: "In Buchhandlungen und Online-Shops veröffentlichen",
    href: "https://www.example/self-publishing",
    icon: "selfpublishing",
    deepLink: (ctx) =>
      ctx.auftrag?.trim()
        ? `https://expose.example/intern/expose/${encodeURIComponent(ctx.auftrag.trim())}?weg=selfpublishing`
        : "https://www.example/self-publishing#upload",
  },
  {
    id: "cover",
    label: "Umschlag-Designer",
    claim: "Umschlag für Druck und E-Book gestalten",
    href: "https://cover.example",
    icon: "cover",
    deepLink: (ctx) =>
      ctx.auftrag?.trim() ? `https://cover.example/?auftrag=${encodeURIComponent(ctx.auftrag.trim())}` : "https://cover.example/",
  },
  {
    id: "mockups",
    label: "3D-Mockups",
    claim: "3D-Ansichten des Buchs generieren",
    href: "https://mockups.example/mockup",
    icon: "mockups",
    deepLink: (ctx) =>
      ctx.auftrag?.trim()
        ? `https://mockups.example/mockup?auftrag=${encodeURIComponent(ctx.auftrag.trim())}`
        : "https://mockups.example/mockup",
  },
  {
    id: "metadaten",
    label: "Metadaten",
    claim: "Buchdaten und Ausgaben erfassen",
    href: "https://meta.example",
    icon: "metadaten",
    deepLink: (ctx) =>
      ctx.auftrag?.trim()
        ? `https://meta.example/metadaten/${encodeURIComponent(ctx.auftrag.trim())}?tab=basics`
        : "https://organizer.example/intern",
  },
  {
    id: "audio",
    label: "Hörbuch",
    claim: "Dein eigenes Hörbuch produzieren",
    href: "https://audio.example",
    icon: "audio",
    optional: true,
    deepLink: (ctx) =>
      ctx.auftrag?.trim() ? `https://audio.example/hoerbuch/${encodeURIComponent(ctx.auftrag.trim())}` : "https://organizer.example/intern",
  },
];

export function testShellConfig(overrides: Partial<ShellConfig> = {}): ShellConfig {
  return {
    brand: { name: "Demo", wordmark: "Analyse" },
    apps: FIXTURE_APPS,
    aktuelleApp: "analyse",
    urls: {
      kontoHref: "/k",
      shopHref: "/s",
      loginHref: "/login",
      preiseHref: "https://www.example/preise",
      homepage: "https://www.example",
      shopStageHostname: "shop-stage.example",
    },
    api: async <T>() => ({}) as T,
    storageKeys: { lang: "shell:lang" },
    consent: { enabled: false, origins: ["https://www.example", "https://organizer.example", "https://app.example"] },
    ...overrides,
  };
}
