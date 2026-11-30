# Changelog

## 1.0.1

- Öffentliche Paket-API: alle Host-Pilot-Exporte (Kaufdialog-Adapter/Bestand/Sync, Consent-Tracking-Helfer, Storage-Key-Konstanten) inkl. Typen aus dem Paket-Einstieg/`dist`.
- Alle Module lesen Storage-Keys, Event-Namen und Query-Parameter zur Laufzeit aus `config.storageKeys` (Default weiter `shell:*`). Exportierte Konstanten bleiben die Defaults.
- Tests für Host-Overrides und die neuen Entry-Exporte.

## 1.0.0

- Erstes öffentliches Paket: Hauptmenü (Konto-Zahlen, Guthaben-Nav, `uiSprache`), Fahrplan 1.0.3 (Ref, Cleanup, «Erneut laden» nach Timeout), Kaufdialog, Consent (Basis GT 1.0.3 plus gezieltes postMessage nur an die echte Parent-/Opener-Origin).
- Marke, Origins, Storage-Keys und Matomo liegen in der Host-Config. Keine eingebauten Produkt-Hosts.
- Theme als `theme.css` (Tailwind v4, vorkompiliert) und `tailwind-theme.css` (`@theme`).
