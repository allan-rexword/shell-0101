# shell-0101

Markenneutrales App-Shell-Paket (Menü, Fahrplan, Kaufdialog, Consent, Theme). Hosts liefern Marke, URLs, Apps und Storage-Keys per Config.

## Einbindung

```ts
import { ShellProvider, Hauptmenue, FahrplanPanel, KaufDialog, ConsentBanner } from "shell-0101";
import "shell-0101/theme.css";
```

Die Reihenfolge zu einem Host-`@import "tailwindcss"` ist egal: `theme.css` überschreibt keine Host-Utilities wie `.hidden` / `.lg:block`. Nav-Sichtbarkeit steuert das Paket über `sh-nav-desktop` / `sh-nav-toggle` (Breakpoint 64rem).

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
| `storageKeys.*` | Alle Persistenz- und Event-Namen. Pflicht ist nur `lang`; der Rest fällt auf `shell:*` zurück. Hosts mit bestehenden Keys müssen sie hier übergeben — Module lesen **nicht** die exportierten Default-Konstanten zur Laufzeit. |
| `consent.enabled` | Matomo nur wenn der Host es aktiviert (Stage aus) |
| `consent.matomoUrl` / `matomoSiteId` / `origins` | Tracker und postMessage-Allowlist |

CSS: Defaults über `--background`, `--primary`, … sowie Alias `--sh-*`. Hosts überschreiben die Variablen.

### `storageKeys`

| Feld | Default | Verwendung |
| --- | --- | --- |
| `lang` | `shell:lang` | UI-Sprache (`uiSprache`) |
| `consent` | `shell:consent` | Consent-JSON in localStorage |
| `consentEvent` | `shell:consent-change` | `window`-Event nach Speichern |
| `consentOpenEvent` | `shell:consent-open` | Banner erneut öffnen |
| `consentMessageType` | `shell:consent` | postMessage-Typ |
| `consentQuery` | `shell_consent` | Query-Parameter für Consent-Handoff |
| `consentMigrated` | `shell:consent-cmplz-migrated` | Migrationsmarker |
| `matomoOptout` | `shell:matomo-optout` | Opt-out in localStorage |
| `matomoOptoutEvent` | `shell:matomo-optout-change` | Opt-out-Event |
| `matomoTest` | `shell:matomo-test` | Testmodus-Marker |
| `matomoTestQuery` | `shell_matomo_test` | Testmodus-Query |
| `kaufChannel` | `shell:kauf` | `BroadcastChannel` nach Checkout |
| `kaufStorage` | `shell:kauf-rueckkehr` | localStorage-Marker für andere Tabs |
| `kaufMessageType` | `shell:kauf-rueckkehr` | Payload-`type` |
| `kaufStand` | `shell:kauf-stand` | Snapshot vor Checkout |
| `pendingAktion` | `shell:pending-aktion` | Pending-Funnel-Aktion |
| `simZeichen` | `shell:sim_zeichen` | Preview-Zeichensimulation |
| `simKauf` | `shell:sim_kauf` | Preview-Kaufsimulation |

Exportierte Konstanten (`KAUF_CHANNEL`, `STORAGE_KEY`, …) sind diese Defaults zum Vergleich; Runtime-Code nutzt `config.storageKeys`.

## Update

Nach einem Git-Tag `v1.0.2` (vom Maintainer): Abhängigkeit auf den Tag oder den Commit stellen. Dieses Repo veröffentlicht nicht nach npm.

## Entwicklung

```
bun install
bunx vitest run
bunx tsc --noEmit
bun run build
```
