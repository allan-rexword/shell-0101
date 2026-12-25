# Changelog

## 1.3.4

- Support-Loader wird mit `?v=20261225-auth2` geladen, damit Browser und CDN nicht die ein Jahr gecachte alte `shell-support.js` weiterverwenden.

## 1.3.3

- Hauptmenü: Mount-Points für den Support-Button (`[data-shell-support-slot="desktop"]` am Ende der Desktop-Navigation, `[data-shell-support-slot="mobile"]` in der mobilen Kopfzeile links neben dem Hamburger). Das Paket lädt `shell-support.js` aus dem Verzeichnis des bereits eingebundenen gemeinsamen `/theme/v1/`-Stylesheets; ohne dieses Stylesheet bleiben die Mount-Points leer und unsichtbar. Keine Host-Änderung nötig.

## 1.3.2

- Konto-Menü: aktive Document-Flat des offenen Auftrags (`zeichen.hat_docuflat`, `zeichen.docuflat` aus `/session?auftrag=`) wird erkannt. Titel ohne Abo-Tarif kurz und einzeilig „Document-Flat aktiv“ (7 Sprachen) statt „Kein aktiver Tarif“.
- Hinweis (title-Tooltip am Tank) schlüsselt auf: „Document-Flat (dieser Auftrag): … Zeichen“, Tarif, Paketzeichen, Basis-Korrektur. Mit Abo-Tarif bleibt dessen Name der Titel.

## 1.3.1

- Document-Flat-Popup nach Kauf in neuem Tab: Kaufstart merkt das Flat-Guthaben (`flatVorher`) in der Vormerkung (localStorage, 7 Tage). Angeboten wird, sobald das Guthaben darüber liegt - unabhängig vom Adapter-Stand beim Rückkehr-Hinweis.
- `useDocumentFlatAngebotForCase`: braucht kein `resume` mehr, prüft beim Öffnen des Auftrags bis zu 60 s auf die Gutschrift. `useKaufRueckkehr` prüft nach der Rückkehr bis zu 3 min auf die Gutschrift.
- Vormerkung endet bei "Später", Aktivierung und bereits aktivem Auftrag (`clearPendingDocFlat`).
- Popup-Titel einheitlich "Document-Flat jetzt auf diesem Auftrag aktivieren?".
- Neu exportiert: `kaufRueckkehrFallId`, `clearPendingDocFlat`.

## 1.3.0

- Kauf-Rückkehr-URL um optionales `sgo_case` (validierte Auftrags-ID).
- Nach Kauf mit Document-Flat: `flatAngebot` in `useKaufRueckkehr`, `DocumentFlatAktivierenDialog`, `useDocumentFlatAngebotForCase`, `KaufRueckkehrPage`.
- Adapter: `flatPopup`, `auftragHref`; `pending-aktion.docFlat` beim Kaufstart.

## 1.2.8-sm143
- SM-143: Mobiles Hauptmenü (Sheet) hat jetzt den dunklen Header-Hintergrund (ink). Vorher waren die Einträge (text-ink-foreground) hell auf hellem Grund unsichtbar; sichtbar war nur das X bzw. "Registrieren".

## 1.2.7-sm152
- SM-152: Logo-Link href traegt die aktuelle UI-Sprache (Mittelklick/neuer Tab), nicht nur window.open.

## 1.2.6-sm150.1

- SM-150: Kauf-Links (mitSgoReturn, kassenUrl) tragen sgo_lang=<uiSprache>, damit Warenkorb und Kasse in der App-Sprache öffnen (WordPress setzt daraus das Cookie sgo_lang).

## 1.2.6-sm139.1

- SM-139: Hauptmenü wieder genau Organizer | Neues Manuskript | App wechseln | Fahrplan | Mein Konto (wie vor SM-128, nur übersetzt). Sprachwahl DE/EN/FR nur noch als Eintrag im Mein-Konto-Dropdown (sgo_lang / /sprache), in allen Apps; nie in der Header-Leiste. Vom Host in die Header-Navigation portierte Elemente (z. B. Angebots-Link, Sprachschalter) werden ausgeblendet. Cookie sgo_lang und uiSprache unverändert.

## 1.2.6-sm138.1

- SM-138: Sprachwahl DE | EN | FR im Konto-Menü (SprachUmschalter). Schreibt Cookie sgo_lang (Domain aus consent.cookieDomain(s), sonst host-only), Event "sgo-sprache", speichert eingeloggt die Kontosprache (POST endpoints.uiLocale, Standard /ui-locale).
- uiSprache: ?lang (Test) > ?sgo_lang (wird ins Cookie übernommen, aus der URL entfernt) > Cookie sgo_lang > gespeicherte Wahl > Kontosprache aus /session (ui_locale) > Browsersprache (erst nach /session) > de.

# Changelog

## 1.2.6-sm150.2

- SM-151: Logo-Link zur Website (homepageUrl, openHomepage) trägt sgo_lang=<uiSprache> wie die Kauf-Links; neu exportiert: homepageMitSprache(href).

## 1.2.6-sm128.4

- Kaufdialog: Tarif «Gratis» heißt jetzt «Kostenlos» (Anzeige; id bleibt gratis, alte Servernamen werden weiter erkannt). Fallback für unbekannte Tarifnamen nutzt den ersten Tarif.
- Fahrplan: Schritt-IDs mit Produktpräfix (<produkt>_feinschliff) werden über den Teil nach dem ersten _ zugeordnet (markenneutral statt festem Alias).
- CI: brand-neutral wieder grün.

## 1.2.6-sm128.3

- SM-128: UI-Sprache DE/EN/FR im Paket (neuer Ordner `src/i18n`). App wechseln, Fahrplan (Schrittnamen, Gruppentitel, Hinweis «Für Texte unter 2.000 Wörtern…»), Konto-Menü und Consent-Banner sind übersetzt; Deutsch bleibt Standard.
- Basis: upstream 1f87159 (1.2.6). dist/index.js SHA-256 e73f37ec33b325d0afae0c082f86620bbd15047f51b3e05470e364961ceefa02.
- In den Apps Editor, Organizer und Gutachten am 12.12.2026 als vendored Kopie (`file:./vendor/shell-0101`) veröffentlicht; dieser Stand ist der Rücklauf nach GitHub.

## 1.2.0

- Konto-Menü: Punkt «Guthaben» entfällt. Die verfügbaren Zeichen stehen klein unter dem Tarif-Balken (auch ohne Abo, z. B. «Kein aktiver Tarif» plus «50.000 Zeichen»). Die große Zeile «… Zeichen verfügbar» als Titel entfällt.
- Fahrplan-Nav: der Punkt wird ausgeblendet, nicht disabled, wenn kein Fahrplan da ist. Hosts setzen `fahrplanVerfuegbar` (boolean oder Callback) oder `kontext.fahrplan`; ohne Signal gilt ein nicht-leeres `kontext.auftrag`.
- App-Katalog: gleiche Gruppen, Namen, Reihenfolge und Claims in «App wechseln» und im Fahrplan (`APP_KATALOG`, `applyKatalogToFahrplan`). Self-Publishing und Verlagsweg sind Alternativen. `id` `editor` heißt «Textbuddy Editor» (EN gleich, FR «Éditeur Textbuddy»), Key bleibt `editor`. `id` `selfpublishing` ist «Veröffentlichung» (bisheriger PoD-/SP-Weg), Claim ohne schließendes «veröffentlichen»: «In Buchhandlungen und Online-Shops».

## 1.1.0

- `resolveShellEnv({ hostname, search, storedMode, isPreviewHost, extraPreviewHosts? })` → `"preview" | "live"`. SSR ohne Hostname ist `live`. Query `?<envParam>=prod|preview` (Default-Param `shell_env`) und gespeicherter Modus (`storageKeys.envMode`, Default `shell:env`) überschreiben die Host-Regel.
- Eine App-Tabelle: `apps[]` mit `href` (1.0.x, beide Modi) oder `previewHref` / `liveHref`. Auflösung im Paket. Fehlt `liveHref` im Live-Modus, fällt der Eintrag weg (kein Fallback auf Preview). `urls.*` analog als String oder `{ preview, live }`.
- Deep-Links (`appDeepLink`, `fahrplanZielHref`, App-Wechsel mit `caseId`) nutzen die aufgelösten `href`s. Hosts: eine Config-Datei je App, enge Preview-Regel (`{id}-preview`, localhost, `extraPreviewHosts` für Stage-Slugs). Publizierte Slugs und Prod-Domains sind live.

## 1.0.4

- Playwright-Screenshots nur nach `E2E_SCREENSHOT_DIR` (Default `test-results`).
- `AppWechseln` reicht `caseId` nur an eine Host-`link`-Komponente durch, nicht an ein natives `<a>`.

## 1.0.3

- Kopfzeile: Layout über `sh-header` / `sh-brand` / `sh-nav-*` in `@layer shell-chrome` (nach Host-Utilities), eine Zeile ab 64rem, darunter genau ein Hamburger.
- Dropdowns: keine `transform: none` auf Popper-Content; Radix-Wrapper behält die Position. «App wechseln» mit `align="start"` und `collisionPadding`.
- Playwright (Chromium) gegen einen Tailwind-v4-Host mit `theme.css` danach, Viewports 1920 / 1280 / 375.

## 1.0.2

- `theme.css` liefert generische Utilities in `@layer components`, damit Host-Utilities/`lg:` gewinnen — unabhängig von der Import-Reihenfolge. Nav-Breakpoint (64rem) und Dropdown-Fade liegen in `shell-chrome.css` (`sh-nav-*`, `sh-dropdown-content` ohne transform).
- Top-Level-Nav-Eintrag «Guthaben» entfällt; Zeichenstand erscheint klein im Konto-Submenü am Guthaben-Eintrag. Das «i»-Hinweis-Icon entfällt.

## 1.0.1

- Öffentliche Paket-API: alle Host-Pilot-Exporte (Kaufdialog-Adapter/Bestand/Sync, Consent-Tracking-Helfer, Storage-Key-Konstanten) inkl. Typen aus dem Paket-Einstieg/`dist`.
- Alle Module lesen Storage-Keys, Event-Namen und Query-Parameter zur Laufzeit aus `config.storageKeys` (Default weiter `shell:*`). Exportierte Konstanten bleiben die Defaults.
- Tests für Host-Overrides und die neuen Entry-Exporte.

## 1.0.0

- Erstes öffentliches Paket: Hauptmenü (Konto-Zahlen, Guthaben-Nav, `uiSprache`), Fahrplan 1.0.3 (Ref, Cleanup, «Erneut laden» nach Timeout), Kaufdialog, Consent (Basis GT 1.0.3 plus gezieltes postMessage nur an die echte Parent-/Opener-Origin).
- Marke, Origins, Storage-Keys und Matomo liegen in der Host-Config. Keine eingebauten Produkt-Hosts.
- Theme als `theme.css` (Tailwind v4, vorkompiliert) und `tailwind-theme.css` (`@theme`).
