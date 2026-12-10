# Session 04 — CRM-Daten und Navigation

Ziel: Vervollständige die CRM-Oberfläche für Accounts, Kontakte, Positionen,
Angebote und Freigaben. Diese Session ändert keine Workflowlogik.

Umsetzen:

- Positionen auf der Pipeline-Detailseite hinzufügen, ändern und entfernen;
- `expected_value` ausschließlich lesend anzeigen;
- Haupt- und Nebenstandorte über `parent_account_id` verlinken;
- Kontakte, Angebote und Freigaben rollenabhängig listen;
- Angebotsdetailseite mit Status, Revision, PDF-/Dokument-Link und Feedback-
  Bereich vorbereiten;
- UI- und Business-Texte auf Account/Accounts vereinheitlichen; technische
  Felder wie `customer_id` unverändert lassen.

Nicht umsetzen: neue n8n-/Provider-Workflows, direkte Drive-/Gmail-Anbindung
oder Freigabeentscheidungen ohne serverseitige Prüfung.

Abnahme:

- Sales sieht nur erlaubte eigene Datensätze;
- Teamleitung und Geschäftsführung sehen ihren definierten Bereich;
- Related-Table-Links zwischen Account, Opportunity, Positionen, Angeboten und
  Freigaben funktionieren;
- Schreib-Whitelist blockiert nicht freigegebene Felder;
- kleine Bildschirmbreite und leere Datenzustände sind geprüft.

Erlaubte Dateien: `website/app/(crm)/**`, `website/components/**`,
`website/lib/entities.ts`, `website/lib/record.ts` und die zugehörigen
Website-Contract-Tests. Gemeinsame Dateien einzeln claimen.
