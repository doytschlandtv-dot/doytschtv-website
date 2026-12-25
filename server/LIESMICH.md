# Anmeldung (Testfassung)
Worker `doytschtv-konto-test` mit eigener Datenbank, getrennt von doytschtv.de. Anleitung: Projekt, `redaktion/design/anmelden-einrichten-2026-12-25.md`.
- `konto.js` Server, `migrations/` Tabellen, `../konto.js` und `../konto.html` die Seite dazu.
- Lokal: `.dev.vars` mit GOOGLE_CLIENT_ID und GOOGLE_CLIENT_SECRET (nicht einchecken), dann `npx wrangler d1 migrations apply DB --local && npx wrangler dev`. TEST_AUTH und TEST_TOKEN ersetzen Google nur für lokale Tests, im Dashboard nie setzen.
- Vor dem echten Start: neue Datenbank mit Datenstandort EU anlegen (nur beim Anlegen wählbar), dann erst mit doytschtv.de verbinden.
