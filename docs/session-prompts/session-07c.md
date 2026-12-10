# Session 07C — lokaler Template-Editor

Ziel: Lokale Angebots- und Vertragsvorlagen sichtbar und bearbeitbar machen.

Umsetzen:

- `crm.templates.content_html` als versionierten Inhaltsstand ergänzen;
- 3:2-Oberfläche mit HTML-Editor rechts und Vorschau links;
- Templates nach Rolle und `kind` filtern;
- lokale HTML-/DOCX-/PDF-Erzeugung aus dem gespeicherten Inhalt verwenden;
- Version, Änderungszeit und Audit-Ereignis speichern;
- `sales` darf lesen und verwenden; `teamlead_sales`, `ceo` und `admin_ai_ops`
  dürfen neue Versionen anlegen, bearbeiten und aktivieren;
- Versionen unveränderlich speichern: Rollback erzeugt eine neue Version mit
  `source_version`, Grund, Actor, Zeitstempel und Audit-Ereignis; kein Löschen.

Nicht enthalten: Google-Drive-Schreibzugriff oder ein öffentlicher HTML-Editor.

Abnahme: Sales kann eine Demo-Vorlage öffnen und verwenden; ein Nutzer ohne
Schreibrecht erhält beim Ändern 403; ein berechtigter Nutzer kann eine neue
Version speichern und auf eine alte Version zurückrollen. Die gespeicherte
aktive Version wird für ein lokales Dokument reproduzierbar verwendet.

Erlaubte Dateien: `backend/admin/db/*.sql`, `backend/local-provider/app.py`,
`website/app/(crm)/**`, `website/components/**`, `website/lib/**` und Tests.
