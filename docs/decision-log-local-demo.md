# Entscheidungslog: lokale Demo-Firma

Stand: 2026-12-20
Status: verbindlich für den lokalen Portfolio-Demo-Pfad

## 20. Dezember 2026 · Aufgaben und E-Mail-Triage im RAG-Pilot

UC-08 nutzt offene Einträge aus `governance.due_items`. Der Empfänger ist das aktive Konto, der aktuell zuständige Accountverantwortliche oder bei Freigaben die zuständige Leitungsrolle. Beim Öffnen des Belegs werden Erledigung und Zuständigkeit erneut geprüft. Es gibt keine zweite Aufgabenablage.

Für UC-01 ruft ein nur im Pilot aktivierter n8n-Zeitplan den internen Posteingangsdienst auf. Er ordnet eingehende Testmails regelbasiert ein. Aus dem Inhalt stammen nur Kategorie und gegebenenfalls die bekannte Produktkennung. `intake.email_triage` enthält zusätzlich Nachrichtenkennung, Absenderadresse, Zuordnung und Bearbeitungsstatus. Die Eindeutigkeit der Nachrichtenkennung schützt vor mehrfacher Verarbeitung. Der Zeitplan erhält nur Ergebniszähler. Die Absenderadresse ist im isolierten Demo-Postfach ein Zuordnungshinweis und kein Identitätsnachweis.

Die Wissensabfrage liefert Entwürfe aus festen Textbausteinen. Sie schreibt weder Tickets noch E-Mail-Entwürfe in externe Systeme. Die vollständige Umsetzung von T-24, fachliche Qualitätsbewertung und produktiver Postfachbetrieb bleiben offen. Die neue Compose-Konfiguration hat keine weiteren Paketabhängigkeiten. Beim erneuten Audit meldeten npm und pip-audit keine bekannten Schwachstellen. Die unten genannte Trivy-Regel für AWS-EC2 wurde erneut übersprungen.

## 20. Dezember 2026 · Vertragsauskunft und Wiedervorlage im Pilot

UC-05 und UC-06 lesen zweckgebundene CRM-Felder. Die Teamleitung sieht Vertragsinformationen ihres Teams. Die Wiedervorlage bleibt beim zuständigen Sales-Konto. Die neueste Angebotsrevision wird vor der Zuständigkeitsprüfung bestimmt. Ein fehlender oder unbekannter Kontaktweg führt zum Hinweis, keinen Kontakt aufzunehmen. Der Chat bereitet keine Nachricht an den Kunden vor.

Ein Entwurf gilt nur mit passendem Status ohne Versand- und Unterschriftszeit als offen. Für die Liegedauer gilt der Zeitpunkt der CRM-Anlage. Die Quellenansicht berechnet den damaligen Stand mit demselben Bezugszeitpunkt und prüft Daten und Berechtigungen erneut. Vorgangsdaten gehen weder in den Vektorindex noch an das Sprachmodell.

Der Test mit eigenen frischen Volumes bestätigte die Indexierung von 14 Abschnitten und die positiven und negativen Chatfälle. npm und pip-audit meldeten keine bekannten Schwachstellen. Beim Trivy-Dateisystemscan ließ sich eine AWS-EC2-Prüfregel zu AMI-Eigentümern nicht laden. Der bekannte Image-Befund bleibt offen.

## 20. Dezember 2026 · Getrennter RAG-Pilot

Der bisherige Standardstart bleibt ohne Dokumentenindex. Im [optionalen Pilot](local-demo.md#separater-wissenschat-mit-pgvector) werden autorisierte Abschnitte lokal über PostgreSQL-Volltext und exakte pgvector-Ähnlichkeit gesucht. Beide Ranglisten nutzen dieselbe zuvor eingeschränkte Dokumentmenge. Das Modell wählt einen belegten Satz, die Anwendung prüft ihn gegen den Originaltext. Nur der Fachcode berechnet die Rabattsimulation. Der allgemeine Leitfaden zu Quellen wird unmittelbar wiedergegeben.

Das CRM signiert kurzlebige Abfragen mit Sitzungsbindung. n8n transportiert die Delegation und speichert für diesen Workflow weder erfolgreiche noch fehlgeschlagene Ausführungsdaten regulär. Die Quellenroute prüft die Sitzung und ruft den Provider erneut auf. Datenbank, Rollenprojektion, Register, zuständiges Konto, aktuelle Fassung und Beleginhalt sind für die Ausgabe maßgeblich. Eine Referenz gilt höchstens zehn Minuten. Abgelaufene Referenzen werden beim nächsten Abruf bereinigt.

Diese Entscheidung gilt für die lokale Demo mit synthetischen Identitäten. Sie erteilt keine Betriebsfreigabe. Der bisherige lokale Chatvertrag für andere Anfragen bleibt bestehen. Für externe Bereitstellung fehlen insbesondere produktive Identitätsprüfung und Diensttrennung, getrennte Datenbankzugänge, geregelte Freigabeprozesse und ein unabhängiger Qualitätstest.

Der lokale Trivy-Scan des pgvector-Images am 20. Dezember meldete CVE-2025-68121 in der eingebetteten Go-Bibliothek von `gosu`. PostgreSQL startet im Pilot direkt als Benutzer `postgres` mit `no-new-privileges`. Der Einstieg als root mit anschließendem `gosu`-Aufruf entfällt. Der Befund im Image bleibt bestehen und ist vor einer Produktionsfreigabe mit einem aktualisierten Image erneut zu prüfen.

## 14. Dezember 2026 – Abnahme der lokalen Demo

Der Installationsablauf prüft zuerst die auf dem Host vorhandenen
Chatmodelle. Bei fehlendem Modell nennt der Agent einen passenden
Installationsvorschlag. Die Demo muss eine echte Modellantwort zeigen.
Ein erreichbarer Dienst allein genügt dafür nicht.

Revisionen verwenden eine stabile Preisbasis. Vertragsentwürfe weisen
fehlende Vereinbarungen offen aus. Die Demo setzt weder Zahlungsfristen noch
Vertragsdaten ohne Datenquelle ein. Als erfolgreicher Abschluss zählt die
Unterschrift. Die Testfälle stehen im [Abnahmeplan](plan-demo-fixes.md).

## Aktuelle Fortschreibung: Session-Planung

Der lokale Zielpfad ist mit `demo-v1.0.0` veröffentlicht. Neue Arbeit wird
gegen die aktuelle Architektur und die Release-Checkliste bewertet; externe
Connectoren und der Department-Gruppenchat sind Anschlussarbeiten, keine
verdeckten Release-Blocker.

Diese Entscheidungen vom 10. Dezember 2026 ergänzen ältere Einträge und
überschreiben sie dort, wo sie dem aktuellen Integrationsbranch widersprechen.

| Thema | Verbindliche Entscheidung | Folge für die Sessions |
| --- | --- | --- |
| Begrifflichkeit | UI- und Business-Texte verwenden `Account/Accounts`; technische Felder wie `customer_id` bleiben unverändert. | Terminologie wird in Session 04 und der Sprachschicht geprüft. |
| Mailpit | Eigene read-only CRM-Ansicht mit Draft-Liste und Nachrichtenpreview. Kein Senden, Löschen oder Antworten. Sichtbarkeit wird nach Rolle gefiltert; `admin_ai_ops` darf im lokalen Demo-/Diagnosekontext vollständige Inhalte und Anhänge sehen. | Session 06B statt bloßem Link. Für Produktion wäre eine separate Datenschutz- und Notfallzugriffsentscheidung nötig. |
| Rollen-Dashboards | Rollen-Kernset: Sales eigene Vorgänge/Fristen, Teamleitung Team-Pipeline/Freigaben/Eskalationen, Geschäftsführung Gesamtpipeline/Werte/Eskalationen, Admin Runs/Fehler/Audit/Due Items. | Session 07A. |
| Chat | Persönliches Chat-Widget bleibt eigenständig; Department-Gruppenchat mit gemeinsamer Historie wird separat geplant. | Session 03b abgeschlossen, Session 07D später. |
| Templates | Lokaler `content_html`-Inhalt mit 3:2-Editor, Vorschau links und HTML rechts. Sales darf lesen/verwenden; Teamleitung Sales, Geschäftsführung und Admin dürfen neue Versionen anlegen. Versionen sind unveränderlich; Rollback erzeugt eine neue Version mit Grund und Audit. | Session 07C. Kein Löschen und kein öffentlicher HTML-Editor. |
| Grafikreferenzen | Vier PNGs für Angebot, Vertrag, Katalog und Freigabe liegen unter `docs/design-references/2026-12-10/`. | Die Bilder dienen als UI-Referenz. |
| Session-Quelle | `docs/roadmap-sessions.md` ist die kanonische Reihenfolge; `docs/tasks.md` enthält Status und historische Nachweise. | Vor jedem Code-Claim zuerst Dokumente aktualisieren. |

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
| Chatoberflaeche (Fortschreibung) | Website primaer, Discord optional | Website bleibt die lokale Hauptoberfläche; Discord bleibt als optionaler Adapter und Command-Pfad im Repo; Department-Gruppenchat wird separat geplant | Diese aktuelle Fassung ersetzt die zwischenzeitliche Planung eines vollständigen Discord-Abbaus. Der lokale Standardpfad benötigt weiterhin keinen Discord-Token. |
| Externe Rollenabbildung | `governance.external_role_mappings` mit `provider = discord` und echter Guild-ID | `provider = company-chat`, Guild- und Rollen-IDs werden zu Abteilungs- und Rollenschluesseln | Entscheidung von Ronny am 10. Dezember 2026. Die Schicht ist der Nachweis, dass eine externe Rolle auf eine interne abgebildet wird, bevor etwas passiert; sie faellt deshalb nicht mit Discord weg. Die acht Zeilen tragen heute den privaten Identifier `DISCORD_ID_1`. `tests/test_role_matrix.py` wird mit der Umstellung gruen. |
| Benachrichtigungen | je Funktion gedacht, Discord als Senke | eine Schleife fuer alles: `governance.notifications` mit einer Zeile je Empfaenger, `governance.due_items` fuer Fristen, Reminder und Eskalation | Entscheidung von Ronny am 10. Dezember 2026. Je Empfaenger statt je Ereignis, damit der Indicator ein `count` bleibt und keine Zuordnungstabelle und kein Join noetig werden. Nach der letzten Eskalationsstufe wird nicht weiter gemeldet; die Frist bleibt offen und erscheint als ueberfaellig. Kein Workflow entscheidet von selbst ueber ein Kundenangebot. |
| Rollensichten | acht Fixture-Rollen ohne eigene Sichten | vier Dashboard-Zuschnitte (Sales, Teamleitung Sales, Geschaeftsfuehrung, Admin); die vier Rollen ausserhalb des Sales-Flows behalten die Listen-Startseite | Entscheidung von Ronny am 10. Dezember 2026. Audit-Log und Workflow-Laeufe bleiben bei Admin und Geschaeftsfuehrung; die Teamleitung sieht die Vorgaenge, Angebote und Freigaben ihres Teams, nicht die Audit-Events. Das erspart eine Filterung der Audit-Events nach Owner, die es noch nicht gibt. |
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
