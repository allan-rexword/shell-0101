# shell-0101 – Agent-Hinweise

Markenneutrales NPM/Git-Paket (Hauptmenü, Fahrplan, Kaufdialog, Consent). Host-Apps liefern Config, API-Client und Routes.

## Build & Qualität

```bash
bun install
bun run typecheck
bun run test
bun run build
```

`dist/` wird mit eingecheckt; nach API-Änderungen immer `bun run build` ausführen.

## Kaufdialog & Rückkehr (t253)

- Checkout-Rückkehr: `rueckkehrUrl` / `kaufRueckkehrHref` → `/kauf-rueckkehr?sgo_kauf=1&sgo_aktion=…&sgo_case=…` (nur gültige `sgo_case`, siehe `validCaseId`).
- Host-Route `/kauf-rueckkehr`: `KaufRueckkehrPage` mit `auftragHref` aus dem Adapter.
- Nach Kauf: `useKaufRueckkehr` (Verbuchungs-Poll) + optional `flatAngebot`, wenn Adapter `flatPopup: true` (nicht im Organizer).
- Document-Flat-Zuweisung nach Kauf: `DocumentFlatAktivierenDialog`; manuell im Organizer `mode="manuell"`.
- Tab zu lange geschlossen: `useDocumentFlatAngebotForCase(caseId)` bei `pending-aktion` mit `resume` + `docFlat`.

Apps binden Vorschau per Git-Dependency auf Branch/Tag:

```json
"shell-0101": "github:allan-rexword/shell-0101#t253-flat-rueckkehr"
```

## Scope

Keine Secrets, keine echten Käufe, kein PROD in Agent-Runs. Minimale Diffs, bestehende Tests erweitern.