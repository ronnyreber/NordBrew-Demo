# Enterprise-RAG für NordBrew

**Spezifikation 0.1 · 20. Dezember 2026 · Zielbild für UC-07 · Basis `dev` bei `02d29c5`**

Eine Vertriebsmitarbeiterin fragt im CRM, ob sie für zwei NB Office 50 zehn Prozent Rabatt anbieten darf. Der Assistent ermittelt aus den Positionen die gültige Rabattregel, erklärt den Freigabeweg anhand einer geprüften Richtlinie und nennt die Fundstellen. Er kann eine Begründung formulieren. Die Freigabe bleibt im Angebotsprozess.

Dieses Beispiel bestimmt den ersten Pilot. Dieselbe Leseschnittstelle soll später auch Einkauf, Service, Geschäftsführung und n8n mit den jeweils zulässigen Informationen versorgen. Retrieval-Augmented Generation (RAG) bedeutet hier, dass ein Sprachmodell ausgewählte Belege zur Formulierung erhält. Verbindliche Werte und Entscheidungen liefert die Fachlogik.

## Was heute gilt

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
