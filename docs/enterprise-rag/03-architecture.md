# 03 · Datenfluss und Auswahl der Suchtechnik

[Übersicht](README.md) · [Schnittstellen](06-api-contracts.md) · [Vergleichstest](08-evaluation.md)

## Ein gemeinsamer Lesepfad

Das Knowledge Gateway ist im Pilot ein logisch getrenntes Modul im bestehenden Local Provider. So bleiben die [lokale Architektur](../architecture-local-demo.md) und die n8n-Grenze erhalten. Ein eigener Dienst wird erst bei nachgewiesenem Bedarf ausgegliedert.

```mermaid
flowchart TD
  A[Persönlicher CRM-Chat] --> B[Website mit Session]
  B --> C[n8n]
  D[Zugelassener Fachworkflow] --> C
  C --> E[Gateway prüft Identität und Zweck]
  E --> F{Anfragetyp}
  F -->|Fakten| G[Berechtigte Fachabfrage]
  F -->|Dokumente| H[Suche in erlaubten Abschnitten]
  F -->|Gemischt| G
  F -->|Gemischt| H
  G --> I[Belege und Fachregeln prüfen]
  H --> I
  I --> J[Vorlage oder lokales Sprachmodell]
  J --> K[Ausgabe und Rechte erneut prüfen]
  K --> L[Antwort mit Quellen oder sichere Ablehnung]
  M[Freigegebene Markdown-Version] --> N[Abschnitte und Suchindex aufbauen]
  N --> H
  E -.-> O[Minimiertes Audit]
  K -.-> O
```

1. Die Website bindet die Frage an die Sitzung. n8n transportiert nur die zugelassene Anfrage und eine überprüfbare Referenz auf den Aufrufer. Der Provider prüft diese selbst. Unbekannte Aufrufer werden vor jeder Suche abgewiesen.
2. Ein festes Verzeichnis erlaubter Abfragen ordnet die Frage einem Fachfall zu. Codes wie `PR-002`, Angebotsnummern und Revisionen werden exakt aufgelöst. Bei unklarer Zuordnung folgt eine Rückfrage. Ein Modell darf weder SQL erzeugen noch Rechte erweitern.
3. **Fakten** kommen aus parameterisierten Fachabfragen. Für den Pilot sind das Produktpositionen, Angebote, Freigabestatus und [`crm.discount_rules`](../../backend/admin/db/09-local-domain.sql). Vor Nutzung prüfen, ob Import, Gültigkeit und Rechner tatsächlich verfügbar sind. Der Index enthält keine Kopie dieser Werte.
4. **Dokumente** kommen aus einer vorab autorisierten Auswahl gültiger Abschnitte. Bei Mischfragen werden beide Zweige getrennt ausgewertet. Das System verknüpft die Ergebnisse über Fachreferenz, Version und Beleg-ID.
5. Die Fachlogik rendert Beträge, Status und Freigabegrenzen. Ein optionales lokales Modell formuliert ausschließlich den begründenden Text. Der Validator verwirft unbelegte Verweise, abweichende Werte und Aktionsbehauptungen. Eine geprüfte Regelantwort bleibt möglich.
6. Direkt vor der Rückgabe werden Rechte, Belegversionen und Geschäftsrevision erneut geprüft. Bei Änderung wird die alte Antwort verworfen. Ein neuer Versuch benötigt einen frischen Kontext.

## Drei Betriebsvarianten

| Kriterium | A · PostgreSQL-Volltext | B · PostgreSQL und pgvector | C · PostgreSQL und Qdrant |
| --- | --- | --- | --- |
| Suchprinzip | Sprachabhängige Wortsuche und exakte Codes | A plus Ähnlichkeit lokaler Embeddings | Eigener Suchdienst mit dichter und lexikalischer Suche |
| Nutzen und Risiko | Gut nachvollziehbar bei Fachbegriffen, schwächer bei Umschreibungen | Chance auf bessere DE/EN-Treffer, abhängig von Modell und Daten | Unabhängig skalierbar, zusätzliche Synchronisation |
| Rechte | SQL-Filter vor Ranking | Gemeinsame erlaubte Abschnittsmenge für beide Suchen | Filter vor Suche sowie verbindlicher Abgleich mit PostgreSQL vor Textabruf |
| Ressourcen und Latenz | GIN-Index, CPU und lokaler Datenbankzugriff | Zusätzlich Vektorspeicher, Embedding-Laufzeit und Arbeitsspeicher | Eigener Speicher, CPU, Netzwerkweg und Embedding-Dienst |
| Aufbau und Kosten | Bestehendes Datenbanksystem, geringster zusätzlicher Betriebsaufwand | Erweiterung, kompatibles gepinntes Image und Modellpflege | Separater Container, Dienstrechte, Überwachung und Wiederaufbau |
| Backup und Fehlerfall | Datenbank sichern, Suchindex rekonstruieren | Zusätzlich Modellkennung und Dimension sichern, Rückfall auf A | Index aus führenden Versionen wiederherstellen, bei unklarem Abgleich nur A |

**Empfehlung für die Erprobung:** A zuerst messen, B gegen dieselbe Fragenliste prüfen. C erst prototypisieren, wenn getrennte Skalierung oder Isolation erforderlich ist und sich der zusätzliche Betrieb mit Messdaten begründen lässt. Keine Variante hat bisher einen NordBrew-Benchmark bestanden.

## Suchverfahren für A und B

- Abschnittstitel, Text und Produktcodes getrennt erfassen. Sprache je Abschnitt speichern. Für deutsche und englische Texte die jeweilige Volltextkonfiguration verwenden. Codes zusätzlich unverändert vergleichen. Keine ungeprüfte Übersetzung der Frage an externe Dienste.
- Für B ein lokales mehrsprachiges Embedding-Modell für Dokument und Frage identisch versionieren. Mit exakter Ähnlichkeitssuche auf der erlaubten Teilmenge beginnen. Bei einem Modellwechsel eine neue Indexgeneration aufbauen. Vektoren verschiedener Modelle werden nie gemischt.
- Als reproduzierbarer Startwert pro Verfahren die besten 20 zulässigen Treffer holen. Ranglisten über Reciprocal Rank Fusion mit `Summe(1 / (60 + Rang))` ab Rang 1 zusammenführen. Fehlende Treffer tragen null bei. Doppelte Abschnitts-IDs entfernen, Gleichstand über die stabile Abschnitts-ID entscheiden. Höchstens fünf Abschnitte in den Kontext übernehmen. Eine Rangposition allein belegt keine Aussage.
- Bei Ausfall der Vektorsuche nur auf A mit identischen Rechten zurückfallen und den Modus kennzeichnen. Ohne gültigen Index sind belegte Fachantworten möglich. Bei ausgefallener Rechteprüfung bleibt jeder geschützte Zugriff gesperrt.

## Quellen und Migration

[PostgreSQL-Volltext](https://www.postgresql.org/docs/current/textsearch-indexes.html), [pgvector und hybride Suche](https://github.com/pgvector/pgvector#hybrid-search) und [Qdrant-Hybridabfragen](https://qdrant.tech/documentation/search/hybrid-queries/) beschreiben die technischen Möglichkeiten. Die Gewichtung und Startwerte oben sind Vorschläge für NordBrew.

Für B vor einer Änderung des [Compose-Profils](../../docker-compose.yml) die tatsächliche PostgreSQL-Hauptversion und Erweiterungsverfügbarkeit feststellen. Auf einer isolierten Datenkopie Installation, Wiederherstellung und Rückweg zu A prüfen. Den Vektoranteil separat zuschaltbar halten. Keine bestehende Datenbank durch ein neues leeres Volume ersetzen.
