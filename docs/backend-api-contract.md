# Backend-API-Vertrag für Website und Chat

Stand: 2026-12-09  
Vertrag: `website-chat-gateway.v1`

## Zweck

Die Website, Discord und spätere Chat-Adapter bedienen denselben n8n-/Governance-Kern.
Die Oberfläche entscheidet nicht über Rollen und sendet keine Google-Drive-Credentials.
Ein Adapter oder eine serverseitige Gateway-Route löst die externe Identität auf und
übergibt einen verifizierten Principal.

## Website → n8n

Die Website-Serverroute ruft `NORDBREW_CHAT_URL` auf und sendet den Umschlag aus
`backend/n8n/contracts/website-chat-gateway.v1.schema.json`.

Für die aktuelle Demo wird `account_key` serverseitig gegen
`website/data/demo-users.json` aufgelöst. Im fertigen Betrieb wird diese Auflösung
durch Session/SSO ersetzt. Der Browser darf `role_key` nicht direkt setzen.

Beispiel für die serverseitig erzeugte Anfrage:

```json
{
  "version": "1",
  "source": "website",
  "principal": {
    "provider": "website",
    "external_user_id": "user-123",
    "role_key": "sales"
  },
  "conversation": {
    "conversation_id": "website-user-123",
    "message_id": "uuid"
  },
  "request": {
    "intent": "ask",
    "text": "Welche Opportunities sind offen?",
    "query_type": "auto"
  }
}
```

## Identitätsregeln

- `external_user_id` kommt aus der authentifizierten Quelle, nicht aus einem freien
  Rollenfeld des Browsers.
- `role_key` wird serverseitig aus Session/SSO, Directory oder einer geprüften
  Adapter-Rollenabbildung abgeleitet.
- Unbekannte Identität, ungültige Rolle oder widersprüchliche Zuordnung wird
  fail-closed mit `401` bzw. `403` beendet.
- `fixture_user` und `account_key` sind ausschließlich lokale Demo-Begriffe und
  gehören nicht in den produktiven API-Vertrag.

## Antwort

Die Antwort bleibt kanalneutral und enthält mindestens:

```json
{
  "status": "answered",
  "answer": "...",
  "role_key": "sales",
  "source_evidence": {
    "source_id": "product_catalog",
    "display_name": "Produktkatalog",
    "version": "...",
    "read_at": "2026-12-09T12:00:00Z"
  }
}
```

Jede fachliche Antwort muss Quelle und Lesestand zurückgeben. Eine Ablehnung darf
keine geschützten Datensätze oder versteckte Felder enthalten.

## Übergabe an Ronny

Ronny kann die UI gegen `POST /api/chat` bauen. Für die spätere Authentifizierung
bleibt die Route bestehen; nur `findUser(account_key)` wird durch die Session-/SSO-
Auflösung ersetzt. Die n8n-URL bleibt serverseitig konfiguriert.
