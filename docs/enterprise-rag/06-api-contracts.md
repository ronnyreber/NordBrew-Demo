# 06 · Vertrag zwischen CRM, n8n und Wissensdienst

[Übersicht](README.md) · [Rechte](04-security.md) · [Darstellung](07-user-experience.md)

Alle Beispiele sind synthetische Soll-Nachrichten. Die zusätzlichen Antwortfelder, Quellenansicht und Identitätsprüfung müssen erst implementiert werden.

## Bestehende Grenzen und Migration

| Übergang | Heute | Ziel für den Pilot |
| --- | --- | --- |
| Browser → [`POST /api/chat`](../../website/app/api/chat/route.ts) | `question` mit 2 bis 1.000 Zeichen, optional `account_key` und `preview` | Eingabe beibehalten. Konto nur mit Sitzung abgleichen. Geschütztes Wissen ausschließlich im regulären CRM. |
| Website → [n8n](../../backend/n8n/workflows/company-chat-local.json) | Website-Umschlag mit `intent=ask` | Bestehende v1-Felder verwenden und Aufrufer außerhalb des JSON über authentifizierten Transport binden. |
| n8n → [`POST /v1/knowledge/query`](../../backend/local-provider/app.py) | Lokaler Adapter vereinfacht auf `question`, `source_ids`, `principal` und `source` | Für den geschützten Pfad auf `knowledge-query.v1` normalisieren. Alte Eingabe nur im bisherigen Umfang weiterverarbeiten. |
| Antwort → Widget | Einzelnes Objekt `source_evidence` mit Abrufzeit | Objekt erhalten, optional nummerierte `citations`, `outcome`, `retrieval_mode` und `correlation_id` ergänzen. |
| [`POST /api/knowledge`](../../website/app/api/knowledge/route.ts) | Öffentliche Katalogprojektion | Getrennt halten. Weder interne Belege noch interne Ersatzsuche. |

**Konkrete Kompatibilitätslücke:** Die aktuelle Website sendet zusätzlich `principal.fixture_user`. Das geschlossene [Website-Schema](../../backend/n8n/contracts/website-chat-gateway.v1.schema.json) erlaubt dieses Feld nicht. Der neue Sender verwendet `external_user_id`. Der Adapter unterstützt bei der Umstellung die alte Zuordnung nur, falls sie mit der serverseitig bestätigten Identität übereinstimmt. Widersprüche ablehnen. Das [Knowledge-Schema](../../backend/n8n/contracts/knowledge-query.v1.schema.json) erlaubt `query.record`, der heutige lokale Normalisierungsschritt reicht es nicht durch. Der neue Adapter muss diese Referenz erhalten und erneut autorisieren.

## Anfrage aus dem CRM

Die Website erzeugt nach der Sitzungsprüfung folgenden Umschlag. Der Browser kann keine Rolle setzen.

```json
{
  "version": "1",
  "source": "website",
  "principal": {
    "provider": "website",
    "external_user_id": "sales-01",
    "role_key": "sales"
  },
  "conversation": {
    "conversation_id": "website-sales-01",
    "message_id": "demo-rag-001"
  },
  "request": {
    "intent": "ask",
    "text": "Darf ich für Angebot AN-TEST-01 zehn Prozent Rabatt anbieten?",
    "query_type": "auto"
  }
}
```

n8n übernimmt die Nachrichten-ID als Korrelations-ID für diesen Test. Es setzt die Frage in diesen internen v1-Vertrag um. Eine erkannte Referenz ist ein Suchkriterium. Sie beweist keinen Zugriff.

```json
{
  "version": "1",
  "principal": {
    "provider": "website",
    "external_user_id": "sales-01",
    "role_key": "sales"
  },
  "query": {
    "query_type": "auto",
    "text": "Darf ich für Angebot AN-TEST-01 zehn Prozent Rabatt anbieten?",
    "record": "AN-TEST-01"
  }
}
```

Zweck, aufrufender Dienst, Korrelations-ID und kurzlebige Delegation werden im geschützten Transportkontext geführt. Das Gateway prüft Empfänger, Ablauf, Aufrufer und Bindung an die konkrete Anfrage. Der signierte oder serverseitig referenzierte Kontext darf nicht aus Browser-Headern übernommen werden. Fehlt er, gibt es keinen geschützten Zugriff. Ein technischer Aufruf ohne Nutzer verwendet die registrierte Dienstidentität und deren feste Prozessrechte. `source_ids` kann die erlaubte Auswahl nur einschränken.

## Erfolgsantwort am Widget

```json
{
  "ok": true,
  "status": "answered",
  "outcome": "complete",
  "answer": "Für die zwei Geräte in Revision 1 [1] sind 10 % innerhalb der Regel RM-02. Ab 5 % muss die Teamleitung Sales zustimmen [2]. Begründe den Nachlass für diese Revision [3].",
  "response_mode": "local_rule",
  "retrieval_mode": "hybrid",
  "correlation_id": "demo-rag-001",
  "source_evidence": {
    "source_id": "customer_database_sales",
    "display_name": "Angebot AN-TEST-01",
    "version": "1",
    "read_at": "2026-12-20T09:00:00Z"
  },
  "citations": [
    {
      "id": 1, "kind": "record", "source_id": "customer_database_sales",
      "display_name": "Angebot AN-TEST-01", "version": "1",
      "locator": "positions", "read_at": "2026-12-20T09:00:00Z",
      "ref": "demo-rag-001-1"
    },
    {
      "id": 2, "kind": "rule", "source_id": "discount_rules",
      "display_name": "Rabattmatrix RM-02", "version": "2026-01-01",
      "locator": "RM-02", "read_at": "2026-12-20T09:00:00Z",
      "ref": "demo-rag-001-2"
    },
    {
      "id": 3, "kind": "document", "source_id": "sales_approval_guide",
      "display_name": "Freigabe eines Angebots", "version": "1.0",
      "locator": "revision_check", "read_at": "2026-12-20T09:00:00Z",
      "ref": "demo-rag-001-3"
    }
  ]
}
```

Jede Markierung verweist auf genau eine ID. Der Server erzeugt die Liste aus geprüften Treffern. Das Modell darf keine zusätzlichen Quellen oder Links einsetzen. `source_evidence` spiegelt die gemeinsamen Felder des ersten Belegs. Bei älteren Antworten ohne Liste rendert das Widget weiterhin die Einzelquelle. `discount_rules` und `sales_approval_guide` sind für den Pilot neu zu registrierende Quellen. Eine Regelfassung benötigt bei Änderungen am gleichen Gültigkeitstag eine eindeutige zusätzliche Revision.

`response_mode` beschreibt die Formulierung durch `local_rule`, `local_llm` mit `llm_model` oder `deterministic_fallback`. `retrieval_mode` beschreibt unabhängig davon `structured`, `full_text` oder `hybrid`. Bei Mischfragen bezeichnet es die Dokumentensuche. Ein Entwurf wird optional als separates Textfeld `draft_text` nur mit zulässigen Inhalten geliefert. Keine ausführbaren Aktionen, Rohdatensätze oder frei wählbaren URLs im RAG-Ergebnis.

## Fehler und Nachfragen

| Situation | HTTP am CRM | `status` / `outcome` | Verhalten |
| --- | --- | --- | --- |
| Vollständige oder begrenzt belegte Auskunft | 200 | `answered` / `complete` oder `partial` | Nur belegte Teile ausgeben, Lücke nennen |
| Mehrdeutiges Anliegen | 200 | `answered` / `clarification` | Gezielte Rückfrage ohne fremde Treffer |
| Kein tragfähiger Beleg oder Konflikt | 200 | `answered` / `insufficient_evidence` oder `conflict` | Neutrale Erklärung, keine fachliche Empfehlung |
| Fremder oder unbekannter konkreter Vorgang | 200 | `denied` / `restricted` | Identischer neutraler Text, keine Belege |
| Sitzung fehlt oder ungültig | 401 | `denied` / `restricted` | Erneute Anmeldung, kein interner Abruf |
| Eingabe unlesbar oder außerhalb der Grenzen | 400 oder 422 | Bestehendes `ok=false` und `error` | Eingabe korrigieren |
| Ungültige Dienstantwort oder kein sicherer Abruf | 502 | `ok=false` und `error` | Keine internen Details, Korrelations-ID für den Support |

`status=answered` kennzeichnet im Altvertrag eine anzeigbare Antwort. Automatisierte Verbraucher dürfen nur `outcome=complete` mit validierten Belegen für einen fachlichen Textvorschlag weiterverwenden. Bei fehlendem `outcome`, Ablehnung, Konflikt oder Teilantwort wird an einen Menschen verwiesen.

```json
{
  "ok": true,
  "status": "denied",
  "outcome": "restricted",
  "answer": "Zu dieser Anfrage kann ich keine freigegebenen Informationen anzeigen.",
  "source_evidence": null,
  "citations": [],
  "correlation_id": "demo-rag-002"
}
```

## Quellenansicht und Einführung

Geplant ist `GET /api/chat/sources/{ref}` mit aktiver Sitzung und `Cache-Control: no-store`. Die Referenz ist eine kurzlebige, sitzungsgebundene Zuordnung zu Beleg, Version und Fundstelle. Sie ist kein Zugriffsrecht. Bei Erfolg liefert die Route Titel, Fassung, Abrufzeit und nur die freigegebene Projektion oder den Abschnitt. Bei fehlender Sitzungsbindung, Entzug, Versionswechsel oder unbekannter Referenz folgt einheitlich 404 ohne Metadaten. Bei fehlender Sitzung folgt 401.

Zuerst den kompatiblen Leser und die Autorisierung einführen, danach Adapter und Sender umstellen. Den neuen Pfad erst nach bestandenen Vertrags- und Rollentests aktivieren. Bei Rücknahme die geschützte Suche deaktivieren und bestehende Belegreferenzen entwerten.
