# Enterprise-RAG für NordBrew

**Spezifikation 0.1 · 20. Dezember 2026 · Zielbild für UC-07 · Basis `dev` bei `02d29c5`**

Eine Vertriebsmitarbeiterin fragt im CRM, ob sie für zwei NB Office 50 zehn Prozent Rabatt anbieten darf. Der Assistent ermittelt aus den Positionen die gültige Rabattregel, erklärt den Freigabeweg anhand einer geprüften Richtlinie und nennt die Fundstellen. Er kann eine Begründung formulieren. Die Freigabe bleibt im Angebotsprozess.

Dieses Beispiel bestimmt den ersten Pilot. Dieselbe Leseschnittstelle soll später auch Einkauf, Service, Geschäftsführung und n8n mit den jeweils zulässigen Informationen versorgen. Retrieval-Augmented Generation (RAG) bedeutet hier, dass ein Sprachmodell ausgewählte Belege zur Formulierung erhält. Verbindliche Werte und Entscheidungen liefert die Fachlogik.

## Pilot auf diesem Branch

Der [lokale Start und die Tests](../local-demo.md#separater-wissenschat-mit-pgvector) stehen im Runbook. Die nachfolgenden zehn Kapitel beschreiben das weitergehende Zielbild. Der persönliche CRM-Chat nutzt fünf synthetisch freigegebene Leitfäden mit 18 DE/EN-Abschnitten. Er unterstützt begrenzte Leseabfragen für UC-01, UC-04, UC-05, UC-06, UC-07, UC-08 und UC-10.

- Die Beispielrechnung unterstützt den Kauf von NB Office 50 mit ausdrücklich genanntem Prozentsatz. Bei einer Angebotsnummer gilt die jüngste berechtigte Revision mit Kaufgeräten. Service wird ausgeklammert. Miete, Mischfälle mit anderen Produktgruppen und unklare Vorgänge lösen keine eigenständige Rabattentscheidung aus.
- Bei Verträgen sieht Sales eigene Vorgänge und die Teamleitung ihr Team. Die Übersicht zählt offene Entwürfe und zeigt die fünf ältesten. Die Einzelansicht nennt Status und vorhandenes Leistungspaket. Für offene Entwürfe berechnet sie die Zeit seit der CRM-Anlage und gegebenenfalls seit der Entwurfserstellung. Eine verknüpfte Angebotsrevision erscheint nur mit passendem Account, Leserecht und aktueller Freigabe.
- Die Wiedervorlage zeigt Sales für ein eigenes offenes Angebot die letzte CRM-Änderung, Gültigkeit, Kontaktpräferenz und einen vorhandenen Prüftermin. Dieser muss zur Revision, zum Versandzähler und zum Empfänger passen. Der Chat legt keine Aufgabe an. Weder die letzte CRM-Änderung noch ein Mailpit-Entwurf belegen Kundenkontakt.
- Für diese beiden Abläufe kombiniert der Provider den CRM-Beleg mit dem passenden Abschnitt des [Prozessleitfadens](../../backend/local-provider/knowledge/sales-process.md). Die Suche verwendet vorgegebene Fachbegriffe. Die Antwort entsteht aus festen Textbausteinen ohne Übergabe der Datensätze an das Sprachmodell.
- Die Aufgabenübersicht (UC-08) zeigt offene oder überfällige Fristen mit Vorgang, Zuständigkeit und Zeitpunkt. Für einen eigenen Account kann Sales „Ansprechpartner prüfen“ als Aufgabe formulieren lassen. Der Text bleibt im Chat.
- Der Posteingang (UC-01) verbindet lokale Mailpit-Testmails mit CRM-Zuordnungen und dem [Leitfaden](../../backend/local-provider/knowledge/work.md). Bei passendem Kontaktweg entstehen Antwortvorschläge für Vertrieb oder Support. Für die NB Office 50 kann der Vertrieb den Produktbeleg öffnen. Das Anlegen von Tickets und Mailpit-Antwortentwürfen bleibt Teil des weiterführenden [T-24](../tasks.md).
- Bei allgemeinen Richtlinienfragen wählt das Modell einen vollständigen Satz aus dem besten erlaubten Dokumentabschnitt. Die App akzeptiert nur wörtlich belegte Sätze. Der Chat löst keine Geschäftsaktionen aus.
- Die [Freigabeliste](../../backend/local-provider/knowledge/approvals.json) ist eine lokale Demo-Vorgabe. Fachliches Vier-Augen-Review, CMS, Verarbeitung beliebiger Dokumentformate, Produktions-SSO, die übrigen Fachadapter und die komplette Abnahme aus [Kapitel 08](08-evaluation.md) bleiben offen.

### Lokaler Prüflauf am 20. Dezember 2026

Der API-Lauf prüfte alle acht Rollen mit jeweils einer erlaubten und einer abgelehnten Frage. Für AN-0001 lieferte der Pilot drei aufrufbare Belege, die aktuelle Revision, die simulierte Freigaberolle und einen internen Textentwurf. Die Datenbanktests entzogen in einer zurückgerollten Transaktion Quellenfreigabe, Owner und Feldrechte. Chrome zeigte die hybride Antwort und die Quellenansicht bei 1366 und 390 Pixeln Breite.

Die zusätzlichen Vertrags- und Wiedervorlagefragen liefen über Website und n8n auch mit frischen Volumes. Chrome zeigte pro Antwort beide Belege bei 1366 und 390 Pixeln Breite. Die 56 importierten Verträge enthielten keinen offenen Entwurf. Die Tests für getrennte Zeitangaben, Kontaktsperren, Entzug von Rechten und fällige Erinnerungen verwendeten temporäre Daten mit Rollback.

Der [Posteingangstest](../../tests/test_rag_inbox.py) nutzte ein getrenntes Compose-Projekt mit eigenen Volumes. Acht SMTP-Zustellungen ergaben sechs Einträge. Eine Wiederholung und ein eigener Entwurf blieben außen vor. Die Prüfung deckte Vertrieb, Störung, Newsletter, Werbung, einen unbekannten Absender, manipulierten Text, einen Anhang, Kontowechsel und reine Vorschläge ohne Versand ab. Die Datenbanktests verwendeten für Aufgaben und Kontaktsperren zurückgerollte Änderungen.

Der folgende Suchvergleich bezieht sich nur auf die drei ursprünglichen Leitfäden. Die Prozessfragen für Verträge, Wiedervorlagen, Aufgaben und Posteingang verwenden eigene Suchbereiche.

| Rohe Dokumentensuche | Richtiger erster Treffer DE | Richtiger erster Treffer EN | Erwarteter Beleg unter den ersten fünf DE / EN |
| --- | --- | --- | --- |
| Volltext | 20/25 | 21/25 | 21/25 und 21/25 |
| Hybrid mit `nomic-embed-text:latest` | 21/25 | 25/25 | 24/25 und 25/25 |

Der [lokale Vergleich](../../tests/test_rag_runtime.py) verwendet 50 Fachfragen und zehn fachfremde Fragen. Bei beiden Verfahren hatte eine fachfremde Frage einen rohen Treffer. Der Test misst die Suche vor den zusätzlichen Prüfungen für eine Antwort. Die Ähnlichkeitsschwelle 0,55 wurde auf diesen Fragen ausgewählt. Für die unabhängige Abnahme sind ein getrenntes Fragenset, fachliche Bewertung und Latenzmessungen nach Kapitel 08 erforderlich.

## Bisheriger Standard und Zielbild

Der [lokale Chat](../architecture-local-demo.md) verbindet Website, n8n, Local Provider und strukturierte Daten. [UC-07](../specs.md) beschreibt den fachlichen Ausbau. Das [Decision Log](../decision-log-local-demo.md) grenzt Dokumenten-RAG ausdrücklich aus dem bisherigen MVP aus. Diese Spezifikation beschreibt den nächsten Ausbau. Sie ändert weder Installation noch Laufzeit oder Freigabestatus. Alle Beispiele sind synthetisch.

| Entscheidung | Festlegung für die Planung |
| --- | --- |
| Oberfläche | Persönlicher CRM-Chat zuerst. Öffentlicher Katalog und Gruppenchat bleiben getrennt. |
| Quellen | Fachwerte zur Anfragezeit lesen. Nur freigegebene, versionierte Markdown-Dokumente indexieren. |
| Suche | PostgreSQL-Volltext als Vergleich, Hybrid mit pgvector als Favorit. Die Messung entscheidet über den Pilotbetrieb. |
| Befugnisse | Lesen, erklären, Text vorbereiten. Keine Geschäftsaktion aus der Wissensschnittstelle. |
| Betrieb | Lokal und ohne externe Konten startbar. Vor einem Unternehmensbetrieb gelten zusätzliche Sicherheits- und Betriebsnachweise. |

## Lesepfade

| Frage | Kapitel | Ergebnis |
| --- | --- | --- |
| Was muss beim Pilot funktionieren? | [01 · Anforderungen](01-requirements.md) | Ablauf und nachprüfbare Anforderungen |
| Welche Prozesse profitieren? | [02 · Use-Case-Matrix](02-use-case-matrix.md) | UC-01 bis UC-20 mit Quellen, Feldern und Grenzen |
| Wie setzen wir die Suche auf? | [03 · Architektur](03-architecture.md) | Datenfluss und Vergleich von drei Varianten |
| Wer darf was sehen? | [04 · Sicherheit](04-security.md) | Acht Rollen, Dienstidentitäten und Bedrohungsmodell |
| Wie kommt eine Richtlinie ins System? | [05 · Wissenspflege](05-knowledge-management.md) | Freigabe, Indexierung, Entzug und Wiederherstellung |
| Wie arbeiten Chat und n8n zusammen? | [06 · Schnittstellen](06-api-contracts.md) | Verträge, Beispiele und Fehlerbehandlung |
| Was sehen Mitarbeitende? | [07 · Bedienung](07-user-experience.md) | Dialoge, Quellenansicht und Kontowechsel |
| Womit belegen wir Qualität? | [08 · Evaluation](08-evaluation.md) | Testfälle, Vergleichsverfahren und Freigabekriterien |
| Wie geht es nach den Specs weiter? | [09 · Roadmap](09-roadmap.md) | Abhängigkeiten, Schätzungen und Betrieb |

Für die Umsetzung gelten die [Projektgrundsätze](../constitutions.md). Widersprüche zwischen einer vorgesehenen Berechtigung und der tatsächlich eingerichteten Policy sperren den betreffenden Zugriff bis zur Klärung. Geplante Module bleiben inaktiv, bis ihre Datenquellen und Rechte geprüft sind.
