# shell-0101

Markenneutrales App-Shell-Paket (Menü, Fahrplan, Kaufdialog, Consent, Theme). Hosts liefern Marke, URLs, Apps und Storage-Keys per Config.

## Einbindung

```ts
import { ShellProvider, Hauptmenue, FahrplanPanel, KaufDialog, ConsentBanner } from "shell-0101";
import "shell-0101/theme.css";
```

Die Reihenfolge zu einem Host-`@import "tailwindcss"` ist egal: `theme.css` überschreibt keine Host-Utilities wie `.hidden` / `.lg:block`. Die Kopfzeile layoutet das Paket selbst (`sh-header`, Breakpoint 64rem).

Oder Tokens selbst einbinden: `import "shell-0101/tailwind-theme.css"`.

```tsx
<ShellProvider
  config={{
    brand: { name: "Demo", wordmark: "Editor", logo: "/logo.svg" },
    apps: [
      {
        id: "organizer",
        label: "Organizer",
        previewHref: "https://organizer-preview.example/intern",
        liveHref: "https://organizer.example/intern",
      },
      { id: "analyse", label: "Analyse", href: "https://app.example/intern" },
    ],
    aktuelleApp: "analyse",
    extraPreviewHosts: ["api-stage.example"],
    previewHost: (hostname) =>
      hostname === "localhost" || hostname === "127.0.0.1" || hostname.split(".")[0]?.endsWith("-preview") === true,
    urls: {
      kontoHref: { preview: "https://konto.preview.example", live: "/konto" },
      shopHref: "/shop",
      loginHref: "/login",
      preiseHref: "/preise",
      homepage: "https://www.example",
    },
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

«App wechseln» und der Fahrplan nutzen denselben Katalog (`APP_KATALOG`): Gruppen **Vorbereiten und verbessern**, **Self-Publishing**, **Verlag suchen**, **Extras**. Self-Publishing und Verlagsweg sind Alternativen, keine aufeinanderfolgenden Pflicht-Schritte. Hosts übergeben weiter `id`, hrefs und `deepLink`; Labels/Claims kommen aus dem Paket (DE/EN/FR). `id: "selfpublishing"` ist der bisherige PoD-/Self-Publishing-Weg («Veröffentlichung»), nicht die Verlagssuche.

Fahrplan in der Nav: weglassen, nicht disabled. `fahrplanVerfuegbar={false}` oder `kontext.fahrplan: false`, wenn der Fall keinen Fahrplan hat. Ohne Signal erscheint der Punkt nur bei nicht-leerem `kontext.auftrag`.

## Umgebung (Preview / Live)

Hosts führen **eine Config-Datei je App**. Das Paket kennt keine Produkt-Hosts; Adressen und die Preview-Regel kommen vom Host.

```ts
import { resolveShellEnv, defaultPreviewHost } from "shell-0101";

const env = resolveShellEnv({
  hostname: window.location.hostname,
  search: window.location.search,
  storedMode: window.localStorage.getItem("host:env"),
  isPreviewHost: (h) => defaultPreviewHost(h) || h === "editor-stage.example",
  extraPreviewHosts: ["editor-stage.example"],
  envParam: "shell_env",
});
const apiBase = env === "preview" ? "https://api.stage.example" : "https://api.example";
```

`ShellProvider` ruft dieselbe Funktion auf (`config.env` pinnt den Modus). Ohne `window`/Hostname ist das Ergebnis `live` (SSR).

| Signal | Wirkung |
| --- | --- |
| Query `?<config.envParam>` (`prod` oder `preview`, Default-Name `shell_env`) | Override |
| `localStorage[config.storageKeys.envMode]` (`preview` / `prod` / `live`) | Override, wenn kein Query |
| `isPreviewHost` + `extraPreviewHosts` | Preview, sonst live |

**Enge Preview-Regel (Host):** `{id}-preview` als erstes DNS-Label, localhost/Loopback, plus explizite Stage-Slugs in `extraPreviewHosts`. Publizierte App-Slugs und Produktions-Domains sind **live** — nicht jedes Hosting-Subdomain als Preview behandeln.

`apps[]`: `href` (1.0.x, beide Modi) oder `previewHref` / `liveHref`. Fehlt `liveHref` im Live-Modus, erscheint der Eintrag nicht. Deep-Links (`{id}` in der URL, `appDeepLink`, `fahrplanZielHref`, App-Wechsel mit `caseId`) verwenden die aufgelöste Adresse. `urls.*` analog als String oder `{ preview, live }`.

## Config-Referenz

| Feld | Zweck |
| --- | --- |
| `brand.name` / `brand.wordmark` / `brand.logo` | Wordmark, Logo (`ReactNode` oder URL) |
| `apps[]` | Navigation: `{ id, label, href?, previewHref?, liveHref?, icon?, claim?, brandLabel?, group?, deepLink? }`. `href` gilt für beide Modi; ohne `liveHref` im Live-Modus kein Eintrag. Bekannte `id`s bekommen Namen, Claims, Gruppe und Reihenfolge aus `APP_KATALOG`; `brandLabel` überschreibt den Katalognamen (Host-Marke) |
| `urls` | `kontoHref`, `shopHref`, `loginHref`, `preiseHref` als String oder `{ preview, live }`; optional `homepage`, `uploadHref`, `shopStageHostname` |
| `previewHost` / `extraPreviewHosts` / `envParam` / `env` | Preview-Regel, Stage-Slugs, Query-Name, optional gepinnter Modus |
| `storageKeys.envMode` | Gespeicherter Override (Default `shell:env`) |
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
| `envMode` | `shell:env` | Gespeicherter Preview/Live-Override |

Exportierte Konstanten (`KAUF_CHANNEL`, `STORAGE_KEY`, …) sind diese Defaults zum Vergleich; Runtime-Code nutzt `config.storageKeys`.

## Kaufdialog: Rückkehr nach Checkout (1.3.0)

Die Kasse erhält `sgo_return`/`return` mit einer festen HTTPS-Adresse auf dem **App-Origin**: `/kauf-rueckkehr?sgo_kauf=1&sgo_aktion=<aktion>&sgo_case=<caseId>` (`sgo_case` nur bei gültiger Auftrags-ID, siehe `validCaseId`).

- **`KaufRueckkehrPage`** auf `/kauf-rueckkehr`: `announceKaufRueckkehr`, Tab schließen; bleibt der Tab offen, Button «Zurück zum Auftrag» über `adapter.auftragHref(caseId)`.
- **`useKaufRueckkehr`**: Session-Refresh, Verbuchungs-Toast, `markPendingAktionResume`. Mit `adapter.flatPopup: true` (Editor-Apps, **nicht** Organizer) und Kauf mit Document-Flat: exportiertes **`flatAngebot`** für **`DocumentFlatAktivierenDialog`** (`mode: "nach-kauf"` | `"manuell"`).
- Beim Kaufstart merkt **`PaketKaufDialog`** in `pending-aktion` u. a. `docFlat` und `caseId` (60 Min. TTL). Geschlossener Checkout-Tab: **`useDocumentFlatAngebotForCase(caseId)`**.

## Update

Nach einem Git-Tag (vom Maintainer) oder Branch-Pin: Abhängigkeit stellen, z. B. `"shell-0101": "github:allan-rexword/shell-0101#t253-flat-rueckkehr"`. Dieses Repo veröffentlicht nicht nach npm; `dist/` liegt im Repo.

## Entwicklung

```
bun install
bunx vitest run
bunx tsc --noEmit
bun run build
bun run e2e
```
