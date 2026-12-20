# 05 · Von der Richtlinie zum überprüfbaren Beleg

[Übersicht](README.md) · [Architektur](03-architecture.md) · [Sicherheit](04-security.md)

## Wer verantwortet welche Quelle?

| Quelle | Fachlich verantwortlich | Art der Bereitstellung | Aktualisierung |
| --- | --- | --- | --- |
| Angebote und Verträge | Teamleitung Sales | Autorisierte Sicht auf die aktuelle Fachrevision | Bei jeder Anfrage |
| Produkt- und Rabattregeln | Teamleitung Sales, Geschäftsführung für Ausnahmen | Strukturierte Stammdaten und geprüfter Rechner | Gültigkeit und aktive Fassung je Zugriff |
| Lager, Bestellungen und Lieferanten | Einkauf | Fachabfrage für freigegebene Felder | Je Zugriff oder expliziter Berichtsstand |
| Tickets, Geräte und Einsätze | Teamleitung Kundendienst und Service | Fall- oder einsatzbezogene Projektion | Je Zugriff und Zuweisung |
| Fachrichtlinien | Zuständige Teamleitung | Kuratierte lokale Markdown-Dateien | Nach dokumentierter Freigabe |
| Unternehmensrichtlinien und Compliance | Geschäftsführung | Eigenständig klassifizierte Dokumente | Nach Freigabe und vor Ablauf prüfen |
| Betriebswissen | Administration Workflows und KI | Bereinigte Anleitungen und technische Metadaten | Bei Änderung des Betriebsverfahrens |

Das [Quellenregister](../../backend/admin/db/05-knowledge-sales.sql) kennt bisher `sheet`, `drive_doc`, `drive_folder` und `website`. Im Ziel erhält es zusätzlich `local_markdown`. Die technische Metadatentabelle bleibt frei von Dokumenttext. Versionen, berechtigte Abschnitte und Suchdaten liegen in getrennten Tabellen mit restriktiven Leserechten. Der vorhandene Startimport darf eine manuell widerrufene Quelle nicht reaktivieren. Vorhandene Connector-Einträge begründen keine Freigabe für den lokalen Pilot.

## Synthetisches Muster für den Pilot

Der folgende Entwurf illustriert eine Datei mit YAML-Kopf. Er ist selbst keine veröffentlichte Wissensquelle. Ein Text im Kopf kann keine Freigabe erteilen.

```yaml
source_id: sales_approval_guide
source_kind: local_markdown
title: Freigabe eines Angebots
version: "1.0"
language: de
department: sales
owner_role: teamlead_sales
classification: internal
allowed_roles: [sales, teamlead_sales, ceo]
valid_from: "2026-01-01"
valid_until: "2027-01-01"
```

> **Prüfung der aktuellen Revision**
>
> Prüfe vor der Weitergabe, ob die aktuelle Angebotsrevision eine Freigabe erfordert. Begründe den beantragten Nachlass für die zuständige Rolle. Eine spätere Änderung erfordert die erneute Prüfung der dann gültigen Revision.

Der Abschnitt hat im Test die stabile Kennung `revision_check`. Prozentwerte kommen aus der Rabattmatrix. Die Richtlinie beschreibt das Verfahren. Ein separater, geschützter Freigabenachweis bindet prüfende Identität, Zeitpunkt, Version, Inhaltsprüfsumme und zugelassene Sicht. Der Import akzeptiert nur registrierte Pfade im lokalen Wissensverzeichnis, keine URLs, Pfadwechsel oder Verweise außerhalb dieses Verzeichnisses.

## Lebenszyklus und Indexierung

1. **Entwurf.** Eine Fachperson erstellt eine neue unveränderliche Versionskennung und pflegt Titel, Sprache, Bereich, Schutzklasse, erlaubte Rollen und Gültigkeit. Ein fehlendes Enddatum muss als unbefristet gekennzeichnet sein. Gültig ist der Zeitraum ab Start einschließlich bis Ende ausschließlich, jeweils zum Tagesbeginn in Europe/Berlin.
2. **Prüfung.** Eine zweite berechtigte Person der zuständigen Stelle vergleicht Inhalt, Zugriffsgruppe und fachliche Gültigkeit. Im Pilot geschieht das über dokumentiertes Review einer konkreten Dateifassung. Die geschützte Freigabeliste wird getrennt von den Dokumenten gepflegt. Unbekannte Rollen, leere Freigaben und abweichende Prüfsummen sperren die Fassung.
3. **Aufbereitung.** Markdown nach Überschriften, vollständigen Absätzen und Tabellen gliedern. Lange Abschnitte zunächst bei 450 Tokens teilen, mit höchstens 50 Tokens Überlappung innerhalb derselben Überschrift. Tabellenkopf mitführen, keine Zeile trennen. Zu große unteilbare Inhalte zur Nachbearbeitung melden. Keine eingebetteten Skripte oder verlinkten Inhalte ausführen.
4. **Indexaufbau.** Je Abschnitt Quellen-ID, Fassung, Abschnitts-ID, Position, Prüfsumme, Sprache und Indexgeneration speichern. Volltext aufbauen, bei Hybrid zusätzlich Modellkennung und Dimension erfassen. Wiederholungen mit identischer Fassung und Prüfsumme erzeugen keine Duplikate. Veränderte Inhalte unter derselben Versionsnummer werden zurückgewiesen.
5. **Veröffentlichung.** Zuerst eine getrennte Generation vollständig aufbauen und Anzahl, Rechte, Belegauflösung sowie Testfragen prüfen. Das Register schaltet atomar auf die freigegebene Fassung um. Bei Fehler bleibt die alte Fassung nur gültig, solange sie aktiv, fachlich aktuell und zulässig ist.
6. **Widerruf und Archiv.** Register sofort sperren, laufende Antworten und Links erneut prüfen. Abgelaufene oder ersetzte Fassungen aus der Suche entfernen. Texte, Vektoren und Zwischenspeicher im Pilot spätestens beim nächsten täglichen Bereinigungslauf entfernen. Die fachlich erforderliche Versionshistorie getrennt und gesperrt verwahren. Für echte Löschanforderungen auch Ursprungsdatei, historische Kopien und Backups berücksichtigen.

Bei einem Indexfehler die zuletzt geprüfte Generation nur mit weiterhin gültigen Belegen einsetzen. Ein Rollback darf keinen Widerruf rückgängig machen. Nach einer Wiederherstellung zuerst Freigaben und Löschvermerke mit dem aktuellen Register abgleichen, dann Treffer freischalten.

## Späterer CRM-Arbeitsbereich

Fachpersonen sehen eigene Entwürfe, Verantwortliche, Ablaufdatum und Unterschiede zwischen Fassungen. Prüfer können eine konkrete Version freigeben, zurückweisen oder sperren. Die Administration sieht Indexzustand, Fehlertyp, Zeitpunkt und Anzahl verarbeiteter Abschnitte. Sie darf eine Neuindexierung anfordern, erhält dadurch keinen Zugriff auf geschützte Textinhalte.
