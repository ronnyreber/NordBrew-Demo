# Session 07C — lokaler Template-Editor

Ziel: Lokale Angebots- und Vertragsvorlagen sichtbar und bearbeitbar machen.

Umsetzen:

- `crm.templates.content_html` als versionierten Inhaltsstand ergänzen;
- 3:2-Oberfläche mit HTML-Editor rechts und Vorschau links;
- Templates nach Rolle und `kind` filtern;
- lokale HTML-/DOCX-/PDF-Erzeugung aus dem gespeicherten Inhalt verwenden;
- Version, Änderungszeit und Audit-Ereignis speichern.

Nicht enthalten: Google-Drive-Schreibzugriff oder ein öffentlicher HTML-Editor.

Abnahme: Ein berechtigter Nutzer kann eine Demo-Vorlage öffnen und speichern;
ein nicht berechtigter Nutzer erhält 403; die gespeicherte Version wird für
ein lokales Dokument reproduzierbar verwendet.

Erlaubte Dateien: `backend/admin/db/*.sql`, `backend/local-provider/app.py`,
`website/app/(crm)/**`, `website/components/**`, `website/lib/**` und Tests.
