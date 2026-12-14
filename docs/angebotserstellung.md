# Angebotserstellung (UC-04)

> Historische Connector-Dokumentation. Mailadressen und externe IDs sind durch Beispiele ersetzt. Für die lokale Demo gelten die [aktuellen Startanweisungen](local-demo.md).

> **Dokumentstatus:** Connector-Referenz für den ursprünglichen Google-
> Sheets/Drive/Discord-Pfad. Der aktuelle lokale UC-04-Pfad läuft ohne diese
> Credentials über PostgreSQL, den Local Provider, n8n und Mailpit. Für den
> Release-Stand gelten [`architecture-local-demo.md`](architecture-local-demo.md),
> [`local-demo.md`](local-demo.md) und [`demo-release-checklist.md`](demo-release-checklist.md).

Ziel: Stellt ein Vertriebsmitarbeitender die Phase einer Opportunity auf `Angebot angefordert`, entsteht aus den Pipelinepositionen ein Angebot aus der Angebotsvorlage — als Google Doc und als PDF im Ordner `Sales/Angebote`, erfasst in `Angebote` und `Angebotspositionen`, gemeldet im Discord-Kanal `sales`.

Stand vom 8. Dezember 2026: Der Workflow `NordBrew · Angebot erstellen v1` (`FjZv2RL8T2iS9sTm`) steht mit 28 Knoten und **läuft vollständig durch** — nachgewiesen mit Lauf 94 über den inzwischen entfernten Probelauf-Zweig und mit Lauf 98 über einen echten Statuswechsel im Blatt.

## Ablauf

```
Pipeline, Spalte phase geändert
  → Angebot angefordert?            (alles andere endet hier)
      → Opportunity lesen           (die Zeile wird neu aus dem Blatt gelesen)
      → Positionen, Account, Hauptkontakt, bestehende Angebote und Angebotspositionen lesen
      → Produkte lesen             (Steuersatz je Produkt aus dem Produktkatalog)
      → Rabatte lesen              (Rabattmatrix aus dem Produktkatalog)
      → Angebot vorbereiten         (Nummer, Revision, Summen, Platzhalterwerte)
      → Vorlage kopieren → Positionstabelle bauen → Platzhalter füllen → auf Reste prüfen
      → PDF erzeugen und ablegen
      → Angebote und Angebotspositionen erfassen
      → Phase auf Angebot erstellt, wert_netto nachziehen
      → governance.audit_events
      → Discord-Kanal sales oder management, je nach Freigaberolle
```

Die Benutzergeschichte dazu, von Ronny am 7. Dezember 2026: *Als Sales-Mitarbeiter möchte ich, wenn ich den Opportunity-Status auf „Angebot angefordert" stelle, dass aus den vorhandenen Opportunity- und Positionsinformationen ein Angebot anhand der bestehenden Angebotsvorlage erstellt wird.*

## Festlegungen

- **Nur der Status löst aus.** Der Google-Sheets-Trigger beobachtet allein die Spalte `phase` (`options.columnsToWatch`). Eine Änderung an einer Position, am Auftragswert oder an der Notiz löst nichts aus. Entscheidung von Ronny am 7. Dezember 2026 gegen die Zeitplan-Abfrage, die specs.md ursprünglich vorsah.
- **Der Workflow liest die Zeile selbst.** Nach dem Filter holt `Opportunity lesen` die Zeile erneut aus dem Blatt, statt der Trigger-Nutzlast zu vertrauen. Das kostet einen Lesezugriff, hält den Ablauf aber unabhängig vom Format der Trigger-Nutzlast. Solange der Probelauf-Zweig bestand, war das außerdem die Voraussetzung dafür, den Workflow ohne Statuswechsel anstoßen zu können.
- **Das Umsetzen der Phase ist die Idempotenzsicherung.** Am Ende steht `Angebot erstellt`; ein zweiter Lauf findet den Vorgang nicht mehr. Bleibt die Phase stehen, ist das Angebot nicht fertig geworden. Weil der Workflow selbst in die beobachtete Spalte schreibt, löst er den Trigger erneut aus — der Filter auf `Angebot angefordert` fängt das ab.
- **Eine Zeile je Revision.** Entscheidung von Ronny am 7. Dezember 2026: Setzt der Vertrieb die Phase nach Änderungen erneut auf `Angebot angefordert`, bleibt die `angebot_id` und `revision_id` zählt um eins hoch; `Angebote` bekommt eine weitere Zeile. Damit ist `angebot_id` kein eindeutiger Schlüssel mehr, deshalb trägt `Angebotspositionen` seit demselben Tag die Spalte `revision_id`. Die Historie bleibt lesbar, auch die der alten Dokumente und PDFs.
- **Mengen und Produkte kommen aus den Positionen.** Die Ableitung aus der Mitarbeiterzahl, die specs.md für UC-04 beschrieb, ist mit den Pipelinepositionen vom 7. Dezember 2026 Sache des Lead-Eingangs. Der Angebotsworkflow rechnet nichts aus, er überträgt: `produkt_id`, `produkt`, `menge`, `einheit`, `einzelpreis_netto`, `preis_gueltig_ab`, `position_netto`, `art` und `laufzeit_monate`.
- **Das Begleitschreiben ist zunächst ein fester Text.** Entscheidung von Ronny am 7. Dezember 2026: Der Platzhalter wird deterministisch aus Gültigkeit und Zuständigem gefüllt. specs.md sieht dort Modelltext vor; der kommt als eigener Schritt, damit der Workflow nicht am lokalen Modell hängt.
- **Die Governance-Prüfung bleibt zunächst draußen.** Entscheidung von Ronny am 7. Dezember 2026: `sales` hat auf `offers` noch kein Recht (T-18 bei Basti). Der Workflow schreibt sein Ereignis nach `governance.audit_events`, ruft `governance-check` aber nicht auf. Fail-closed hieße sonst: kein Angebot.
- **Der Rabatt kommt aus der Pipeline.** Seit dem 8. Dezember 2026 trägt das Blatt `Pipeline` die Spalte `rabatt_prozent` als Zahl; der Workflow rechnet mit ihr, leer bedeutet kein Rabatt. Davor stand im Entwurf immer 0. Den Wert setzt der Vertriebsmitarbeitende selbst, nachdem er den Rabattwunsch des Kunden geklärt hat — der Workflow leitet nichts aus Freitext ab. Ein Rabattwunsch aus `notiz` wandert weiterhin wörtlich als `kundenwunsch` in das Angebot **und** in die Discord-Meldung (Entscheidung von Ronny am 7. Dezember 2026), damit der Zuständige ihn sieht, ohne das Dokument zu öffnen. Keine Logik wertet den Text aus.
- **Bohnen werden mit 7 Prozent versteuert.** Festlegung von Ronny am 8. Dezember 2026: Der Steuersatz steht je Produkt im Produktkatalog in der neuen Spalte `steuersatz_prozent` — 7 bei der Kategorie `Bohnen`, 19 sonst. Der Workflow liest das Blatt `Produkte` dafür mit und teilt das Auftragsvolumen in einen 7- und einen 19-Prozent-Anteil. Fehlt der Eintrag zu einer `produkt_id`, gelten 19 Prozent. Der Rabatt verteilt sich anteilig auf beide Anteile. Das Dokument weist beide Zeilen immer aus, auch mit 0,00 € — entschieden gegen das Entfernen der leeren Zeile, weil das Dokument damit immer gleich aufgebaut ist.
- **Zwei Google-Konten und zwei Arten von Zugang.** Der Lead-Eingang arbeitet mit `NordBrew Google Dienstkonto` (Projekt `demo-lead-projekt`), dort sind Drive und Docs nicht freigegeben. Entscheidung von Ronny am 7. Dezember 2026: Der Angebotsworkflow nutzt das Projekt `nordbrew`, wo beide APIs offen sind — passend zur Benutzergeschichte, die ausdrücklich das Vertriebs-Dienstkonto nennt. Die Tabellenknoten und der Trigger laufen über das Dienstkonto `NordBrew Vertrieb Service Account`, weil sie in eine bestehende Datei schreiben. Der Dokumentteil braucht dagegen eine OAuth2-Credential, die als Mensch handelt: `Google Vertrieb Drive Account` für das Konto vertrieb@nordbrew.example. Grund ist das fehlende Speicherkontingent der Dienstkonten, siehe [Das Dokument](#das-dokument).
- **Dokument und PDF heißen gleich.** Festlegung von Ronny am 7. Dezember 2026: `JJJJ-MM-TT_[Angebotsnummer]-[Revision] Angebot [Firma] [Kundennummer]`, zum Beispiel `2026-12-07_AN-0002-3 Angebot BarnimPartner GmbH KD-0041`. Der Name entsteht im Knoten `Angebot vorbereiten` als `dokument_name` und wird von `Vorlage kopieren`, `PDF erzeugen` und `PDF ablegen` gemeinsam verwendet. Die Kundennummer ist die `customer_id` aus `Accounts`; fehlt sie, bleibt der Name ohne sie.
- **Kundentext trägt echte Umlaute.** Rückmeldung von Ronny am 7. Dezember 2026: Begleitschreiben, Statushinweis und Discord-Meldung schrieben `ae`, `ue` und `oe` und sahen im Schriftverkehr unnatürlich aus. Alles, was im Dokument oder in der Meldung landet, steht seitdem mit Umlauten im Code; Bezeichner und Kommentare bleiben umlautfrei.
- **Die Vorlage hat keinen Versionsmarker mehr.** Ronny hat die Fußzeile am 7. Dezember 2026 als unnötig entfernt. Die Platzhalterprüfung liest die Version weiter aus einer Fußzeile, wenn es eine gibt, und schreibt sonst `unbekannt` ins Audit-Ereignis. Aus welcher Vorlagenfassung ein Angebot stammt, ist damit nicht mehr ablesbar.
- **Der Absender ist der Lead-Bot.** Wie bei der Fehlermeldung nach `ci`: eine Credential, zwei Kanäle. Der Kanal `sales` hat die Kennung `DISCORD_ID_3`.

## Das Dokument

Die Positionstabelle der Vorlage hat eine Vorlagenzeile mit `{{pos_…}}`-Platzhaltern. Eine Zeile je Position lässt sich damit nicht über `replaceAllText` füllen, weil die Ersetzung alle Vorkommen trifft. Der Workflow geht deshalb in zwei Schritten über die Docs-API:

1. **Zeilen anlegen.** So viele leere Zeilen einfügen, wie das Angebot Positionen hat, und die Vorlagenzeile löschen. Danach sind alle Positionszellen leer und gleich behandelbar.
2. **Felder füllen.** Das Dokument erneut lesen, die Zellenindizes bestimmen und die Werte einfügen — **absteigend nach Index**, damit kein Index durch eine vorherige Einfügung veraltet. Die übrigen Platzhalter folgen als `replaceAllText` am Ende des Stapels, weil sie ohne Index arbeiten.

Danach wird das Dokument ein drittes Mal gelesen: Steht noch ein `{{…}}` darin, bricht der Lauf ab und es entsteht keine PDF — so verlangt es specs.md. Derselbe Schritt liest die Vorlagenversion aus der Fußzeile und schreibt sie ins Audit-Ereignis.

Die Docs-Aufrufe laufen über HTTP-Request-Knoten, weil der Google-Docs-Knoten nur eine feste Zahl von Aktionen je Knoten erlaubt; die Zahl der Positionen steht erst zur Laufzeit fest.

Alle acht Knoten des Dokumentteils arbeiten mit der OAuth2-Credential `Google Vertrieb Drive Account`. Ein Dienstkonto hat kein Speicherkontingent in Drive: `files.copy` antwortet mit „Service Accounts do not have storage quota", und eine geteilte Ablage gibt es nur mit Google Workspace. Eine zweite Credential für Docs ist nicht nötig, weil der Scope `drive` auch die Docs-API abdeckt — die HTTP-Knoten nutzen denselben `googleDriveOAuth2Api`-Typ.

## Summen

| Wert | Bedeutung |
| --- | --- |
| `auftragsvolumen_netto` | Summe der Positionen **ohne** Miet- und Serviceanteil. So steht es auch in AN-0001 und entspricht der `SUMIFS`-Formel des Blattes. |
| `wert_netto` der Pipeline | Summe über alle Positionen, monatliche Zeilen mit ihrer `laufzeit_monate` multipliziert. |
| `summe_netto` | `auftragsvolumen_netto` minus Rabattbetrag. |
| `netto_7`, `netto_19` | Der rabattierte Nettoanteil je Steuersatz. Bohnen zählen zu `netto_7`, alles andere zu `netto_19`. |
| `mwst_7_betrag`, `mwst_19_betrag`, `summe_brutto` | 7 beziehungsweise 19 Prozent auf den jeweiligen Anteil; brutto ist die Summe aus beiden und `summe_netto`. |

Beträge werden als deutsche Texte geschrieben (`26.700,00 €`), wie der Bestand der Tabelle. Der Workflow liest sie mit einer eigenen kleinen Umrechnung zurück in Zahlen.

## Nachgewiesen

Am 7. Dezember 2026 mit einem Probelauf über OP-0002 (BarnimPartner GmbH, drei NB Pro 100 mit Wartungsvertrag):

| Geprüft | Ergebnis |
| --- | --- |
| Opportunity und Positionen lesen | Zeile und zwei Positionen gefunden |
| Angebotsnummer und Revision | `AN-0002`, `revision_id` 1 (kein bestehendes Angebot zu OP-0002) |
| Positionskennungen | `AP-0003` und `AP-0004`, fortlaufend zum Bestand |
| Summen | Auftragsvolumen 26.700,00 €, Mehrwertsteuer 5.073,00 €, brutto 31.773,00 €, Pipelinewert 30.912,00 € |
| Hauptkontakt und Zuständiger | KT-0105 Lukas Hartmann, Kai Dohm |
| Laufzeit im Dokument | „36 Monate" bei der Serviceposition, leer beim Kauf |
| Dokument kopieren und füllen | Lauf 94: Kopie angelegt, Positionstabelle gebaut, kein `{{…}}` übrig, Vorlagenversion `v1.0` aus der Fußzeile gelesen |
| PDF | im Ordner `Sales/Angebote` abgelegt, Link im Blatt |
| Erfassung | `Angebote` AN-0002 Revision 1 mit Dokument- und PDF-Link, `Angebotspositionen` AP-0003 und AP-0004 |
| Phase | OP-0002 auf `Angebot erstellt`, `wert_netto` 30.912,00 € |
| Audit | ein Ereignis in `governance.audit_events` mit Dokument-, PDF- und Vorlagenversion |

Am 7. Dezember 2026 kam der zweite Nachweis dazu, diesmal über den echten Weg: die Phase von OP-0002 im Blatt auf `Angebot angefordert` gesetzt, ohne weiteres Zutun.

| Geprüft | Ergebnis |
| --- | --- |
| Auslösung | Lauf 98 startete rund eine Minute nach der Änderung, Dauer 25 Sekunden |
| Revision | zweite Zeile zu AN-0002 mit `revision_id` 2, eigenes Dokument und eigene PDF |
| Positionen | AP-0005 und AP-0006 mit `revision_id` 2; die Zeilen der Revision 1 bleiben unberührt |
| Rückschlag des Triggers | Lauf 99, vom Filter in 0,03 Sekunden beendet — das Zurückschreiben der Phase löst den Trigger erneut aus, erzeugt aber kein zweites Angebot |
| Audit | zweites Ereignis mit Revision 2 und Vorlagenversion `v1.0` |

Damit ist auch die Idempotenzsicherung belegt: Der Workflow schreibt in die Spalte, die er beobachtet, und fängt sich selbst ab.

Lauf 101 am selben Tag prüfte Umlaute und Dateinamen: Revision 3 entstand als `2026-12-07_AN-0002-3 Angebot BarnimPartner GmbH KD-0041` — Doc und PDF gleich benannt —, und im Dokument stehen „für", „Rückfragen", „Gültig bis" und „Entwurf – nicht für den Versand" mit Umlauten.

Am 8. Dezember 2026 kam der Nachweis für Rabatt und die beiden Steuersätze dazu. Dafür bekam OP-0002 die Position PP-0065 (20 Packungen NordBrew Espresso Blend, 438,00 €) und `rabatt_prozent` 10; Lauf 117 brauchte 29,5 Sekunden.

| Geprüft | Ergebnis |
| --- | --- |
| Produktkatalog lesen | 12 Produkte mit `steuersatz_prozent`, gelesen mit dem Dienstkonto `NordBrew Vertrieb Service Account` |
| Rabatt | 10,0 % auf 27.138,00 € Auftragsvolumen, Rabattbetrag 2.713,80 €, Summe netto 24.424,20 € |
| Aufteilung | 394,20 € mit 7 % (die Bohnenposition, rabattiert), 24.030,00 € mit 19 % |
| Mehrwertsteuer | 27,59 € und 4.565,70 €, brutto 29.017,49 € |
| Dokument | Revision 4, beide Steuerzeilen ausgewiesen, kein `{{…}}` übrig |
| Blätter | `Angebote` AN-0002 Revision 4 mit `rabatt_prozent` 10,0%, Pipeline auf `Angebot erstellt` und `wert_netto` 31.350,00 € |

Am 8. Dezember 2026 kam der Nachweis für Freigabestatus und Kanalwahl dazu, über drei Läufe auf OP-0002.

| Lauf | Rabatt | Regel und Höchstrabatt | `freigabe_status` | Rolle | Kanal |
| --- | --- | --- | --- | --- | --- |
| 132 (Revision 5) | 12,0 % | RM-03, 15,0 % | `ausstehend` | Geschäftsführung | `management` |
| 135 (Revision 6) | 4,0 % | RM-03, 15,0 % | `nicht erforderlich` | leer | `sales` |
| 138 (Revision 7) | 12,0 % | RM-03, 15,0 % | `ausstehend` | Geschäftsführung | `management` |
| 143 (Revision 8) | 12,0 %, unverändert | RM-03, 15,0 % | `ausstehend` | Geschäftsführung | `management` |

Die Läufe 135, 138 und 143 lösten `/nb-revise` aus: Lauf 135 nach `discount:4`, Lauf 138 nach `discount:12` und Lauf 143 nach einem `/nb-revise` **ohne** `discount` — dort blieb der Rabatt bei 12,0 Prozent und die Revision entstand trotzdem. Lauf 138 brauchte 30,6 Sekunden; die Meldung landete nachweislich in `DISCORD_ID_2` (`#management`) mit leerem `mention_roles` und dem Text:

```
**Freigabe erforderlich: Angebot AN-0002 Revision 7**
Kunde: BarnimPartner GmbH (AC-0060)
Vorgang: OP-0002 · 3 Positionen · Auftragsvolumen 27.138,00 €
Rabatt: 12,0% · Regel: RM-03 (Automaten oder gemischte Bestellung, max. 15,0%)
Gültig bis 07.01.2027 · Zuständig: Kai Dohm
Freigabe durch: Geschäftsführung
Freigeben mit `/nb-approve kind:offer reference:AN-0002 revision:7`, ablehnen mit `/nb-reject`, ändern mit `/nb-revise`.
```

Lauf 132 zeigte zugleich einen Fehler, der behoben ist: Als Prozent formatierte Zellen kommen über den Google-Sheets-Knoten als Anteil zwischen 0 und 1 zurück, `max_rabatt` stand deshalb als `0,2%` im Blatt. Der Knoten `Rabatte lesen` liest seitdem mit `FORMATTED_VALUE`, dann greift dieselbe Zahlenerkennung wie bei den Währungsspalten.

Ein zweiter Fehler aus denselben Läufen: Ohne `executeOnce` lief `Rabatte lesen` einmal je Produktzeile und brachte die Sheets-API mit „The service is receiving too many requests from you" zum Abbruch (Läufe 122, 124, 128). Beide Katalogknoten haben jetzt `executeOnce` und drei Wiederholungen mit fünf Sekunden Abstand.

Der erste Probelauf lief über einen zweiten Zweig (`Probelauf` → `Vorgang vorgeben`), der die Opportunity fest vorgab und am selben `Opportunity lesen` hing. Entscheidung von Ronny am 7. Dezember 2026: Der Zweig ist entfernt, der Workflow hat jetzt 26 Knoten und einen einzigen Einstieg über den Statuswechsel. Ein erneuter Test heißt damit: im Blatt `Pipeline` die Phase auf `Angebot angefordert` setzen und eine Minute warten. Das legt eine weitere Revision an.

## Offene Punkte

- **Die Dokumentknoten tragen eine ungenutzte Credential mit.** Neben der OAuth2-Credential hängt an den acht Knoten noch die alte Dienstkonto-Credential. n8n wertet nur die zum Anmeldeweg passende aus, der Lauf ist davon unberührt — aber im Export steht beides. Der MCP-Zugang kennt keine Operation, die eine Credential entfernt; das geht nur in der n8n-Oberfläche.
- **Ein Spaltenschema ist Pflicht.** Bei `mappingMode: defineBelow` verlangt der Google-Sheets-Knoten ein `columns.schema` mit allen Spalten des Blattes. Fehlt es, bricht der Knoten ab, ohne dass die Werte falsch wären. Wächst ein Blatt um eine Spalte, gehört sie auch in dieses Schema.
- **Die Freigaben stehen.** Kundendatenbank und Ordner `Sales/Angebote` sind für beide Dienstkonten und für vertrieb@nordbrew.example als Bearbeiter freigegeben, geprüft am 7. Dezember 2026.
- **Die Discord-Meldung ist nicht gegengeprüft.** Der Knoten lief im Lauf 94 ohne Fehler; ob die Nachricht im Kanal `sales` lesbar ankommt, hat noch niemand im Kanal nachgesehen.
- **Es gibt kein Blatt Mitarbeitende.** Name, Rolle, E-Mail und Telefon der fünf Kürzel stehen im Knoten `Angebot vorbereiten`. Das gehört in die Kundendatenbank, sobald jemand die Liste braucht.
- **Kontakte haben keine Anrede.** Das Blatt kennt kein Geschlecht und keine Anredeform. Die Anschrift trägt deshalb `z. Hd.`, die Anrede lautet „Guten Tag Vorname Nachname".
- **Die Rabattmatrix entscheidet über die Freigabe.** Seit dem 8. Dezember 2026 liest der Workflow das Blatt `Rabatte` des Produktkatalogs mit und füllt `rabatt_regel`, `max_rabatt`, `freigabe_rolle` und `freigabe_status` im Blatt `Angebote`. Die Kategorie der Staffel hängt an den Positionen: enthält das Angebot einen Kaffeevollautomaten, gilt `Automaten oder gemischte Bestellung`, sonst bei Bohnen `Bohnen ohne Automaten`. Innerhalb der Kategorie entscheidet das Auftragsvolumen über die Staffel. Unter `freigabe_ab` (überall 5,0 Prozent) bleibt der Status `nicht erforderlich`, darüber steht `ausstehend` mit der Rolle der Regel. Liegt der Rabatt über `max_rabatt` der Staffel, entscheidet immer die Geschäftsführung (Festlegung von Ronny am 8. Dezember 2026); trifft gar keine Staffel zu — etwa bei einer Bohnenbestellung unter 400 € — gilt jeder Rabatt als freigabepflichtig und geht ebenfalls an die Geschäftsführung. Das Angebot entsteht in jedem Fall; der Rabatt wird nie gekappt.
- **Die Meldung geht in den Kanal der zuständigen Rolle.** Ohne Freigabebedarf nach `sales` (`DISCORD_ID_3`), mit Freigabebedarf nach `management` (`DISCORD_ID_2`). Die Meldung nennt Rabatt, Regel, Höchstrabatt und die zuständige Rolle im Text und erwähnt sie **nicht** per `@`-Mention: Rollenkennungen stehen nur in der lokalen `.env`, und der Workflow soll ohne sie laufen. Entscheidung von Ronny am 8. Dezember 2026: UC-04 meldet selbst; Bastis `offer-approval-required` bleibt unberührt und kann die Meldung später übernehmen.
- **Service- und Mietpositionen stehen nicht im Auftragsvolumen.** Sie erscheinen als Positionen, zählen aber nicht in die Summen des Dokuments — so wie es die Tabelle hält. Für den Kunden ist das erklärungsbedürftig; vor einem echten Einsatz wäre eine zweite Summenzeile für die monatlichen Anteile zu überlegen.
- **Ein Abbruch im Dokumentteil lässt eine Kopie liegen.** Scheitert der Lauf nach `Vorlage kopieren`, bleibt ein halb gefülltes Doc im Ordner. Die Tabellen bleiben unberührt, weil sie erst danach geschrieben werden. Ein Aufräumschritt fehlt. Am 7. Dezember 2026 ist das im Lauf 93 eingetreten: Dokument und PDF entstanden, dann brach `Angebot erfassen` am fehlenden Spaltenschema ab. Beides liegt noch im Ordner.
