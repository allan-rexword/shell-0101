# shell-0101

Markenneutrales App-Shell-Paket (Menü, Fahrplan, Kaufdialog, Consent, Theme). Hosts liefern Marke, URLs, Apps und Storage-Keys per Config.

## Einbindung

```ts
import { ShellProvider, Hauptmenue, FahrplanPanel, KaufDialog, ConsentBanner } from "shell-0101";
import "shell-0101/theme.css";
```

Oder Tokens selbst einbinden: `import "shell-0101/tailwind-theme.css"`.

```tsx
<ShellProvider
  config={{
    brand: { name: "Demo", wordmark: "Editor", logo: "/logo.svg" },
    apps: [
      { id: "organizer", label: "Organizer", href: "https://organizer.example/intern" },
      { id: "analyse", label: "Analyse", href: "https://app.example/intern" },
    ],
    aktuelleApp: "analyse",
    urls: { kontoHref: "/konto", shopHref: "/shop", loginHref: "/login", preiseHref: "/preise", homepage: "https://www.example" },
    api: async (path, init) => {
      const res = await fetch(path, { credentials: "include", ...init });
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    },
    endpoints: { session: "/session", fahrplan: (id) => `/faelle/${encodeURIComponent(id)}/prozess` },
    storageKeys: { lang: "host:lang" },
    consent: { enabled: false, matomoSiteId: "4", matomoUrl: "https://stats.example", origins: ["https://www.example"] },
  }}
>
  <Hauptmenue />
  <ConsentBanner />
</ShellProvider>
```

`Hauptmenue` braucht keine Pflicht-Props: Session, Tarif, Sprache und URLs kommen vom Provider. Alte Props bleiben optionale Overrides.

## Config-Referenz

| Feld | Zweck |
| --- | --- |
| `brand.name` / `brand.wordmark` / `brand.logo` | Wordmark, Logo (`ReactNode` oder URL) |
| `apps[]` | Navigation: `{ id, label, href, icon?, claim?, deepLink? }` inkl. Exposé/Self-Publishing-Varianten |
| `urls` | `kontoHref`, `shopHref`, `loginHref`, `preiseHref`, optional `homepage`, `uploadHref`, `shopStageHostname` |
| `api(path, init)` | Host-Wrapper; bringt Bearer/Cookie mit. Das Paket kennt keine Tokens. |
| `endpoints.session` | Default `"/session"` |
| `endpoints.fahrplan` | Default `(id) => "/faelle/{id}/prozess"` |
| `storageKeys.lang` | Hosts übergeben denselben Key wie bisher, damit die UI-Sprache erhalten bleibt |
| `consent.enabled` | Matomo nur wenn der Host es aktiviert (Stage aus) |
| `consent.matomoUrl` / `matomoSiteId` / `origins` | Tracker und postMessage-Allowlist |

CSS: Defaults über `--background`, `--primary`, … sowie Alias `--sh-*`. Hosts überschreiben die Variablen.

## Update

Nach einem Git-Tag `v1.0.0` (vom Maintainer): Abhängigkeit auf den Tag oder den Commit stellen. Dieses Repo veröffentlicht nicht nach npm.

## Entwicklung

```
bun install
bunx vitest run
bunx tsc --noEmit
bun run build
```
