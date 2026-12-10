# Entscheidungslog: lokale Demo-Firma

Stand: 2026-12-09
Status: verbindlich für den lokalen Portfolio-Demo-Pfad

## Ausgangspunkt

Der ursprüngliche Stand war ein Connector-orientierter Prozessnachweis mit
Google Sheets/Drive/Gmail, Discord als erstem Chatadapter und einem optionalen
Mattermost-Pfad. Das war für Integrationsproben nützlich, aber für eine
vorführbare Portfolio-Demo zu abhängig von externen Konten, Secrets und
manuellen Importen.

## Neue Entscheidungen und Abweichungen

| Thema | Früherer Stand | Neuer Stand | Begründung / Auswirkung |
| --- | --- | --- | --- |
| Chat-Oberfläche | Discord plus Mattermost-Option | Website als primäre lokale Oberfläche; Discord optional | Eine Demo braucht einen sofort sichtbaren, reproduzierbaren Einstieg. Der Website-Burger simuliert die drei Rollen ohne externe Konten. |
| Mattermost | eigener Service, DB und Adapter | vollständig aus Compose, Backend und Tests entfernt | Kein zweiter Chatstack im Portfolio-Scope; weniger Images, Ports, Pflege und Sicherheitsfläche. |
| Orchestrierung | externe Connector-Workflows als Referenz | n8n bleibt die zentrale Workflow-/API-Grenze; lokale Workflows starten automatisch | Die Demo zeigt ausdrücklich, was n8n leistet: Webhooks, Routing, Freigaben und Workflowzustand. |
| Geschäftsdaten | Sheets-Export im lokalen Volume, teilweise manueller Import | drei synthetische Snapshots versioniert im Repo | Ein frischer Clone ist Day-One-fähig und benötigt keinen Google-Download. Produktionsdaten bleiben ausgeschlossen. |
| Wissenszugriff | Google-/Connector-Pfad als führender Nachweis | `crm.*` in lokalem PostgreSQL als führende strukturierte Quelle | Rollenprüfung und Datenmodell sind reproduzierbar testbar; `source_rows` bewahrt Herkunft. |
| Dokumente | Google Drive als Ziel | lokale HTML-/DOCX-/PDF-Dokumente im Provider-Volume | UC-04/UC-05 können ohne Drive-Credentials demonstriert werden. |
| E-Mail | Gmail-Drafts als externer Connector | Mailpit und lokale `.eml`-Drafts | Keine versehentlichen echten Sendungen; der Draft bleibt sichtbar und lokal. |
| KI | optionales Ollama-/API-Routing | deterministischer Provider als Zero-Config-Default | Die fachliche Demo hängt nicht an Modell-Download, GPU oder API-Key. LLM-Routing bleibt Erweiterung. |
| n8n-Umgebungszugriff | `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` | standardmäßig `true` | Importierter Code/Expressions dürfen keine Datenbankpasswörter oder Secrets auslesen. Lokale Workflows verwenden feste interne Service-URLs. |
| Secrets | Compose hatte Demo-Fallbackwerte | `.env` wird mit zufälligen Werten erzeugt; Compose verlangt sie | Fehlerhafte oder öffentlich bekannte Defaults werden nicht als echte Konfiguration akzeptiert. |
| Images | teils `latest` | n8n, PostgreSQL und Mailpit über Digest gepinnt | Reproduzierbarkeit und planbare Updates; Image-Updates brauchen einen neuen Audit. |
| MCP | lokal standardmäßig aktiv | standardmäßig deaktiviert | Kein zusätzlicher lokaler API-Angriffsvektor, solange MCP nicht ausdrücklich getestet wird. |
| Kundenmodell | `crm.customers` als eigene Tabelle neben `crm.accounts` | Tabelle aufgeloest; `accounts.parent_account_id` zeigt auf den Hauptstandort, beim Hauptstandort auf sich selbst | Die Tabelle trug Firma, Status und Zustaendigkeit des Hauptstandorts ein zweites Mal - bei allen 127 Kunden identisch. Die Kundennummer `customer_id` bleibt als fachliche Nummer ohne Fremdschluessel, weil `crm.orders` und `crm.tickets` nur an ihr haengen. |
| Projektsprache | Code englisch, Vertragsfelder und Knotennamen deutsch | Backend durchgaengig englisch: Vertrag als `lead-intake.v3`, Knotennamen des Workflows `lead-intake`, Spalten und Statuswerte von `intake.lead_requests`. Frontend wird mehrsprachig gebaut | Entscheidung von Ronny am 10. Dezember 2026. Ausgenommen sind die fachlichen Wertelisten der Kundendatenbank (`status`, `phase`, `product_type`, `source`), die Discord-Meldungen an den Vertrieb und der Prompt an das lokale Modell, der deutsche Websites liest. Die acht noch an Google haengenden Workflows folgen mit ihrer Umstellung. |
| Dokumentation | mehrere Readbacks/Handover mit altem Zielbild | ein kanonisches Runbook plus Decision Log | Agenten und Vorführer erhalten einen eindeutigen Installationspfad. Alte Aussagen bleiben im Archiv nachvollziehbar. |

## Bewusst nicht geändert

- Die fachlichen Use-Cases, Rollen `sales`, `teamlead_sales` und `ceo` sowie die
  lokale Rollenprüfung bleiben erhalten.
- Discord bleibt als optionaler Adapter erhalten, weil der bestehende
  Integrationsnachweis und die Commands weiter relevant sind.
- Die Google-Workflows bleiben als historische/optionale Connectorbasis im Repo;
  sie werden im lokalen Standardpfad weder aktiviert noch benötigt.
- Unstrukturierter Dokumenten-RAG bleibt außerhalb des MVP. Strukturierte
  Snapshots und lokale Dokument-Links reichen für die Demo.

## Sicherheits- und Wahrheitsgrenze

„Lokal sicher vorbereitet“ bedeutet hier: keine echten Daten/Keys im Repo,
localhost-Bindings, zufällige lokale Secrets, gepinnte Images und ein
deterministischer Start. Es bedeutet nicht, dass die Demo ein öffentliches
Produktionssystem ersetzt. Für Produktion fehlen weiterhin echte Authentifizierung,
HTTPS, externe Secret-Verwaltung, Dependency-/Image-Audits in CI und ein
abgenommenes Threat Model.

## Archivregel

Die vor dieser Entscheidung gültigen Fassungen liegen unter
`docs/archive/2026-12-09/` und werden nicht als aktuelle Installationsanweisung
verwendet. Neue Änderungen am lokalen Zielbild werden zuerst in
`docs/local-demo.md`, diesem Log und den Agent-Anweisungen dokumentiert.
