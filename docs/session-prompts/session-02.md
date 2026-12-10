# Session 02 — Datenqualität und Owner

Ziel: Schließe Basti-Stufe 2 ab.

Umsetzen:

- `expected_value` ausschließlich aus `opportunity_positions.net_total`
  berechnen
- bestehende leere Werte migrieren
- Opportunity-Wert bei Positionsänderungen aktualisieren
- manuelle `expected_value`-Schreibpfade entfernen
- Accounts ohne Owner deterministisch verteilen
- `NORDBREW_OWNER_MAX_ACCOUNTS` mit Default 50 einführen
- bei voller Owner-Kapazität nicht still zuweisen, sondern auditieren

Teste Mehrfachpositionen, mehrere Standorte, leere Accounts, Lastgrenze und
parallele Ausführung. Committe, pushe und übergib den Teststatus.
