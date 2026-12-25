-- Konten für doytschtv.de. Gespeichert wird nur, was hier steht: kein Name, kein Foto, keine IP-Adresse.
CREATE TABLE konto (
  id TEXT PRIMARY KEY,
  google_sub TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  erstellt TEXT NOT NULL,
  gesehen TEXT NOT NULL,               -- Tag der letzten Nutzung, für die Löschung nach 24 Monaten
  zettel TEXT NOT NULL DEFAULT '[]',   -- Themen von "Mein Zettel"
  fragen TEXT NOT NULL DEFAULT '{}',   -- Antworten bei "Stimmt das?"
  gemerkt TEXT NOT NULL DEFAULT '{}'   -- gemerkte Beiträge: Pfad -> {t: Titel, d: Tag}
);
CREATE TABLE sitzung (
  hash TEXT PRIMARY KEY,               -- SHA-256 des Cookies, nie das Cookie selbst
  konto TEXT NOT NULL REFERENCES konto(id) ON DELETE CASCADE,
  bis INTEGER NOT NULL
);
CREATE INDEX sitzung_konto ON sitzung(konto);
CREATE INDEX sitzung_bis ON sitzung(bis);
CREATE INDEX konto_gesehen ON konto(gesehen);
