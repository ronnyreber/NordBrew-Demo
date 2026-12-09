# Lead-Eingang vom Website-Formular

Ordnet eine abgeschickte Anfrage der Kundendatenbank zu: Account und Kontakt werden abgeglichen, fehlende Datensätze angelegt, und jede Anfrage erzeugt eine Opportunity in der Pipeline. Deckt den Eingangsteil von UC-01 und UC-02 ab.

## Weg der Daten

```
Website-Formular
  → /api/lead (Next.js, serverseitige Prüfung)
  → POST /webhook/nordbrew/lead/anfrage (n8n)
  → intake.lead_requests (PostgreSQL, Eingangsprotokoll)
  → POST /v1/leads/intake (lokaler Provider, eine Transaktion)
      Abgleich, Nummern, Standort, Kontakt, Vorgang, Positionen in crm.*
  → Antwort an die Website (mit den vergebenen Kennungen)
  → governance.audit_events (PostgreSQL)
  → intake.lead_requests auf „verarbeitet“ setzen
  → Lead-Qualifizierung (optional, nur bei neuem Standort mit Website)
      → POST /v1/accounts/sites für die gefundenen Standorte
```

## Eingangsprotokoll

Vor der Verarbeitung schreibt der Workflow die vollständige Anfrage nach `intake.lead_requests` (`backend/admin/db/03-intake.sql`). Scheitert ein späterer Schritt — Provider nicht erreichbar, Datenbank gesperrt, Fehler im Abgleich — steht die Anfrage trotzdem in der Datenbank und kann erneut verarbeitet werden. Auch abgewiesene Anfragen werden festgehalten, mit `status = 'abgewiesen'` und der Liste der beanstandeten Felder.

Nach erfolgreicher Anlage wird derselbe Eintrag auf `verarbeitet` gesetzt und erhält die vergebenen Kennungen. Offene Fälle findet man so:

```sql
SELECT request_id, received_at, status, payload->'anfrage'->>'firma' AS firma
FROM intake.lead_requests
WHERE status <> 'verarbeitet'
ORDER BY received_at DESC;
```

Das Protokoll ist bewusst kein Fachdatenspeicher: Die führende Quelle bleibt die Kundendatenbank, Workflows lesen fachliche Daten nicht aus der Tabelle, und `loeschen_nach` setzt eine Aufbewahrungsfrist von 90 Tagen für verarbeitete Einträge.

## Vertrag

`backend/n8n/contracts/lead-intake.v2.schema.json` beschreibt die Nutzlast, `…examples.json` enthält vier Beispiele. Der erste Knoten des Workflows setzt dieselben Regeln in explizite Prüfungen um; `tests/test_lead_contract.py` hält Schema, Beispiele, Workflow und die Grenzwerte der Website gegeneinander und prüft zusätzlich, dass die Mitarbeiterspannen des Produktkatalogs jede erlaubte Zahl genau einmal abdecken. Der Test braucht weder Docker noch n8n.

**Version 2, seit dem 7. Dezember 2026.** Version 1 schickte die Mitarbeiterzahl als Stufe (`"10-25"`), weil das Formular eine Auswahlliste hatte. Das Formular hat jetzt ein Zahlenfeld, und `mitarbeitende` ist eine ganze Zahl von 1 bis 100000. Neu ist das freiwillige Feld `webseite`. Beide Änderungen sind brechend, deshalb eine neue Vertragsversion statt einer Änderung an v1; die Dateien zu v1 bleiben als Nachweis liegen. Website und Workflow müssen zusammen umgestellt werden: Die Website sendet `version: "2"`, und der Prüfknoten weist alles andere ab.

Eine Anfrage, die den Vertrag verletzt, wird mit HTTP 422 und der Liste der beanstandeten Felder abgewiesen. Es wird nichts geschrieben.

## Abgleichregeln

- **Account:** Firmenname und Anschrift. Beide werden vor dem Vergleich normalisiert — Kleinschreibung, Umlaute aufgelöst, Rechtsformen wie GmbH entfernt, „Straße“ und „Str.“ vereinheitlicht, Sonderzeichen verworfen. Verglichen werden Firma, Straße mit Hausnummer und Postleitzahl.
- **Kontakt:** E-Mail-Adresse, kleingeschrieben und ohne Leerzeichen.
- **Opportunity:** wird immer angelegt. Eine neue Anfrage eines bekannten Kunden ist neues Interesse, kein Duplikat.

Daraus ergeben sich vier Fälle: unbekannte Firma mit unbekanntem Kontakt legt alle drei Datensätze an; bekannte Firma mit neuem Ansprechpartner legt Kontakt und Opportunity an; bekannte Firma mit bekanntem Kontakt legt nur die Opportunity an; unbekannte Firma mit bereits bekannter E-Mail-Adresse legt Account und Opportunity an und hängt den bestehenden Kontakt nicht um.

## Weitere Festlegungen

- **Zuständigkeit:** Bei einem bekannten Account bleibt der bisherige Owner. Bei einem neuen Account erhält die Person mit den wenigsten Accounts den Lead; bei Gleichstand entscheidet die alphabetische Reihenfolge. Das ist deterministisch und braucht keinen gespeicherten Zählerstand.
- **Phase:** Neue Vorgänge starten in `Qualifizierung` mit 10 Prozent Wahrscheinlichkeit und einem erwarteten Abschluss in 60 Tagen. Der Auftragswert bleibt leer, solange keine Stückzahl bekannt ist.
- **Konfiguration der Opportunity.** Aus den angekreuzten Interessen entstehen die Spalten `kauf`, `miete`, `bohnen` und `wartungsvertrag`. Ist allein Miete angefragt, steht `wartungsvertrag` auf `false`: Die Wartung ist in der Miete enthalten. Bei Miete und Kauf bleibt der Vertrag möglich.
- **Preise aus dem Katalog.** Der Knoten `Produkte lesen` holt das Blatt `Produkte` des Produktkatalogs. Daraus kommen Gerät (die Spanne, die die Mitarbeiterzahl enthält), Kaufpreis, Monatsrate, Mietlaufzeit und der Servicepreis von PR-020. Der Workflow führt keine eigenen Preise. Oberhalb der höchsten Spanne entsteht keine Geräteposition.
- **Positionen.** `Opportunity vorbereiten` baut die Positionszeilen, `Positionszeilen` macht ein Item je Position daraus, `Positionen anlegen` schreibt sie ins Blatt `Pipelinepositionen`. Der Zweig hängt hinter `Opportunity anlegen`, damit der Vorgang vor seinen Positionen steht. Die nächste `PP`-Nummer kommt aus `Positionen lesen`. Gibt es keine Position, schreibt der Zweig nichts.
- **Bohnen.** Sind Bohnen angefragt, entsteht eine Position mit `art` = `Verbrauchsmaterial` und dem Text „Bohnen, Sorte und Menge offen"; Produkt, Menge und Preis bleiben leer. Sorte und Paketzahl fragt das Formular nicht ab, und ein angenommener Betrag wäre geraten.
- **Auftragswert.** `wert_netto` ist die Summe der Positionen, monatliche Zeilen mit ihrer `laufzeit_monate` multipliziert. Der Workflow schreibt sie als Wert, weil eine bis unten vorbelegte Formel das Anhängen neuer Zeilen verschieben würde.
- **Kennungen:** `AC-`, `KT-` und `OP-` werden als höchste vorhandene Nummer plus eins vergeben, unmittelbar vor dem Schreiben.
- **Audit:** Jeder Durchlauf schreibt ein Ereignis mit Dienstkonto `dienstkonto-lead-intake`, Ressource `leads`, Aktion `create` und den vergebenen Kennungen in `metadata`.
- **Kein Sprachmodell.** Das Formular liefert strukturierte Felder; Zuordnung und Empfehlung sind Regeln.
- **Mitarbeiterzahl.** Die Zahl wird unverändert in die Zahlenspalte `mitarbeitende` der Accounts geschrieben. Bis v1 stand dort ein Text wie „10 bis 25“ in einer Zahlenspalte — rechnen ließ sich damit nicht.
- **Produktempfehlung.** Jedes Gerät trägt im Produktkatalog eine Spanne `mitarbeitende_von` bis `mitarbeitende_bis`; empfohlen wird das Gerät, dessen Spanne die Zahl enthält. Die Spannen sind lückenlos und überschneidungsfrei (1–25, 26–60, 61–120), sodass höchstens ein Gerät passt. Über 120 wird das größte Gerät empfohlen, mit dem Hinweis, dass die Stückzahl im Gespräch geklärt wird.
- **Website des Unternehmens.** Freiwillige Angabe. Sie steht in der Discord-Meldung an den zuständigen Vertriebsmitarbeitenden und wird in die Spalte `webseite` der Accounts geschrieben, zwischen `land` und `owner`. Bleibt das Feld im Formular leer, bleibt die Spalte leer; es wird nichts geraten.
- **Kundennummer.** `customer_id` wird wie `AC-`, `KT-` und `OP-` als höchste vorhandene Nummer plus eins vergeben. Bei einem bekannten Account übernimmt der Lead-Eingang dessen Kundennummer, sodass alle Standorte eines Kunden dieselbe tragen.
- **Standortzahl.** Die Spalte `standorte` wird nicht beschrieben. Das Formular fragt genau eine Anschrift ab, die des Auftraggebers, und sagt nichts über die Zahl der Standorte; eine feste 1 wäre eine Behauptung und hat vorher zusätzlich die Formel der Spalte überschrieben. Das Feld bleibt leer, bis es belegt ist.

## Lead-Qualifizierung

Optionaler Schritt am Ende der Strecke. Er läuft nur, wenn der Account neu angelegt wurde und das Formular eine Website nennt. Wie der gesamte Schreibteil liegt er hinter der Antwort an die Website, damit das Formular nicht auf Seitenabruf und Modell wartet.

Knoten in der Reihenfolge: `Qualifizierung nötig?` → `Qualifizierung starten` → `Website laden` → `Standortseite wählen` → `Standortseite laden` → `Qualifizierung vorbereiten` → `Standorte erkennen` → `Standorte prüfen` → `Standorte gefunden?` → `Standortzeilen` → `Standort anlegen` → `Qualifizierung melden`.

- **Abruf.** `Qualifizierung starten` prüft die Adresse aus dem Formular: nur `http` und `https`, keine internen Namen, keine privaten IP-Bereiche. Geholt werden die Startseite und, wenn ein Link darauf zeigt, eine Standort-, Filial- oder Impressumsseite derselben Domain. Welche Unterseite das ist, entscheidet eine Textsuche im HTML, nicht das Modell. Beide Abrufe laufen mit 15 Sekunden Zeitgrenze und lassen den Workflow bei einem Fehler weiterlaufen.
- **Modell.** `Standorte erkennen` ruft das lokale Modell über `/api/generate` auf, mit Temperatur 0 und ohne Werkzeuge. Einzige Quelle ist der Text der geholten Seiten, auf 12000 Zeichen begrenzt. Das Modell antwortet mit JSON und soll nur Standorte nennen, die wörtlich im Text stehen.
- **Prüfung.** `Standorte prüfen` vergleicht jede Angabe mit demselben Text. Ein Standort wird nur übernommen, wenn sein Ort wörtlich darin vorkommt; Straße und PLZ ebenso, eine PLZ zusätzlich nur als fünfstellige Zahl. Was die Prüfung nicht findet, wird verworfen oder als `?` eingetragen. Der Hauptstandort wird über Straße und PLZ ausgeschlossen, Mehrfachnennungen fallen weg, und höchstens zehn Standorte werden übernommen. Der Modelloutput ist damit ein Vorschlag, nicht die Quelle.
- **Zeilen.** Jeder übernommene Standort wird eine eigene Account-Zeile mit derselben `customer_id`, eigener `account_id` und dem Zusatz „ – Standort <Bezeichnung>“ im Firmennamen. Status, Branche, Owner, Erstkontakt und Compliance-Stand erbt sie vom Hauptstandort, `quelle` ist `Lead-Qualifizierung`, und `notiz` nennt Hauptstandort, Datum und die Adresse der Quellseite. Die Mitarbeiterzahl steht als `?`: Sie steht praktisch nie auf der Website. Belegt die Website keinen weiteren Standort, wird keine Zeile angelegt.
- **Meldung.** `Qualifizierung melden` postet das Ergebnis in jedem Fall in den Kanal `leads` — auch wenn nichts gefunden wurde, mit dem Grund. Die Meldung nennt Quelle, eingetragene Standorte, verworfene Angaben und den Hinweis, dass `?`-Felder nachzufragen sind.

Im Demo-Datenbestand stehen Adressen auf `.example`, die absichtlich nicht auflösen. Dort meldet der Schritt, dass die Website nicht erreichbar ist, und legt nichts an.

## Status und Abnahmegates (Readback 2026-12-05)

Der NordBrew-Compose-Stack läuft lokal; n8n antwortet auf `127.0.0.1:4269/healthz`
mit HTTP 200 und PostgreSQL ist healthy. Die Workflow-Definition ist im Repository
vorhanden und JSON-syntaktisch lesbar. Nicht erneut bestätigt wurden in diesem
Readback: die tatsächliche Credential-Auflösung, der Webhook-Token, Google-Sheet-
und Drive-Zugriff sowie ein aktueller sichtbarer Discord-Durchlauf.

Vor einer externen Demo bleiben deshalb diese Gates:

1. **Google-Dienstkonto und Berechtigungen** auf den relevanten Sheets-/Drive-Ordnern.
2. **Webhook-Token** und Header-Auth am Webhook-Knoten.
3. **PostgreSQL-Credential** und korrekte Zuordnung im aktuellen n8n-Checkout.
4. Sichtbare End-to-End-Abnahme mit synthetischem Lead, Audit-Ereignis, Datenbankstatus und Discord-Nachricht.

## Erster Durchlauf (historischer Nachweis)

Die folgenden Ergebnisse stammen vom 25./26. November 2026 und sind kein aktueller Live-Readback:

Am 25. November 2026 durchgespielt, mit der fiktiven Kiez Kaffee Kontor GmbH: Account `AC-0121`, Kontakt `KT-0293` und Opportunity `OP-0027` wurden angelegt, das Eingangsprotokoll steht auf `verarbeitet`, das Audit-Log hat den Eintrag, und die Meldung erschien im Discord-Kanal. Zuständig wurde `r.pawlak` — die Person mit den wenigsten Accounts.

Ein vollständiger Durchlauf dauerte damals rund **neun Sekunden**, weil drei Tabellenblätter gelesen und drei beschrieben werden. Das Zeitlimit der Website liegt deshalb bei 25 Sekunden. Seit dem 7. Dezember 2026 ist die Antwort vom Schreiben getrennt, siehe unten.

## Durchlauf mit Positionen

Am 7. Dezember 2026 vollständig durchgespielt, über das Website-Formular: „Moabit Positionstest GmbH", Beusselstraße 44, 10553 Berlin, 42 Mitarbeitende, Interesse an Kauf, Bohnen und Wartung, keine Website.

| Geprüft | Ergebnis |
| --- | --- |
| Account und Kontakt | `AC-0167` mit `KD-0126`, Kontakt `KT-0299`, Owner `r.pawlak` |
| Pipeline | `OP-0035`: `kauf` und `bohnen` und `wartungsvertrag` wahr, `miete` falsch, `mitarbeitende` 42, `wert_netto` 6.394,00 € |
| Positionen | `PP-0059` Kauf NB Office 50 zu 4.990,00 €, `PP-0060` Service Wartungsvertrag zu 39,00 € mit 36 Monaten, `PP-0061` Verbrauchsmaterial „Bohnen, Sorte und Menge offen" |
| Datentypen | Die vier Wahrheitswerte stehen als echte Wahrheitswerte in der Tabelle, nicht als Text; `mitarbeitende`, `menge` und alle Preise als Zahlen; `preis_gueltig_ab` als Datum |
| Discord | Meldung im Kanal `leads`, mit Account, Kontakt und Opportunity |
| Audit | Ereignis mit `dienstkonto-lead-intake`, Ressource `leads`, Aktion `create` und den drei Kennungen |
| Eingangsprotokoll | Eintrag 10 auf `verarbeitet` |
| Lead-Qualifizierung | Übersprungen, weil keine Website angegeben war — wie vorgesehen |

Die Rechnung stimmt: 4.990 € Kaufpreis plus 39 € mal 36 Monate Wartung ergibt 6.394 €, genau den Wert der Simulation.

**Die Laufzeit ist das Problem.** Der Durchlauf brauchte **22,9 Sekunden**, die Antwort an die Website ging nach **19,4 Sekunden** hinaus. Vorher waren es neun. Die beiden zusätzlichen Leseschritte — Produktkatalog und bestehende Positionen — kosten den Unterschied, und das Zeitlimit der Website liegt bei 25 Sekunden. Es bleiben also knapp sechs Sekunden Luft. Die Trennung von Antwort und Schreiben ist damit keine Vorsichtsmaßnahme mehr, sondern fällig — und noch am selben Tag erledigt, siehe den nächsten Abschnitt.

Drei Fehler kamen dabei zum Vorschein und sind behoben: Die Weiche las nach dem Einfügen des Protokollknotens das falsche Ergebnis; den Google-Sheets-Knoten fehlte das `columns.schema`; und das Zeitlimit der Website war mit acht Sekunden zu knapp. Die beiden fehlgeschlagenen Versuche stehen als `fehlgeschlagen` mit Begründung im Eingangsprotokoll — genau wofür es gedacht ist.

## Antwort vor dem Schreiben

Am 7. Dezember 2026 umgestellt: `Antwort 200` liegt jetzt direkt hinter der Weiche `Vertrag erfüllt?`, also unmittelbar hinter dem Eingangsprotokoll. Abgleich, Schreiben in die Kundendatenbank, Audit, Discord, Positionen und Lead-Qualifizierung laufen dahinter.

**Begründung.** Sobald die Anfrage im Eingangsprotokoll steht, ist sie nicht mehr verlierbar — genau dafür ist das Protokoll da. Alles danach kann wiederholt werden, ohne dass der Interessent davon etwas merken muss. Vorher wartete das Formular auf drei Leseschritte und vier Schreibschritte in Google Sheets.

**Gemessen.** Dieselbe Strecke wie oben, über das Website-Formular: `/api/lead` antwortete nach **0,13 Sekunden** statt nach 19,4. Der Workflow selbst brauchte 24,8 Sekunden und legte `AC-0168` mit `KD-0127`, Kontakt `KT-0300`, Opportunity `OP-0036` (`wert_netto` 3.894,00 €) und die Positionen ab `PP-0062` an; Discord und Audit wie vorgesehen, Eingangsprotokoll 12 auf `verarbeitet`. Diese 24,8 Sekunden wären mit dem alten Aufbau am Zeitlimit von 25 Sekunden gescheitert.

**Preis der Umstellung.** Die Antwort kann nicht mehr melden, ob das Anlegen geklappt hat. Sie nannte bisher Account-, Kontakt- und Opportunity-Kennung; jetzt enthält sie `ok`, `angenommen` und die `request_id` des Eingangsprotokolls. Die Website hat die Kennungen nie gelesen — sie prüft nur den Status —, insofern ändert sich für das Formular nichts. Wer den Erfolg des Anlegens wissen will, fragt das Eingangsprotokoll über die `request_id` ab.

## Dublettenprüfung getestet

Am 26. November 2026 mit vier Anfragen derselben fiktiven Firma geprüft, alle über das Website-Formular:

| Fall | Eingabe | Ergebnis |
| --- | --- | --- |
| Alles neu | Kiez Kaffee Kontor GmbH, Lena Hansen | Account `AC-0121`, Kontakt `KT-0293`, Opportunity `OP-0027` |
| Bekannte Firma, neuer Ansprechpartner | dieselbe Firma, Jonas Reimer | kein neuer Account, Kontakt `KT-0294`, Opportunity `OP-0028` |
| Alles bekannt | dieselbe Firma, Lena Hansen | kein neuer Account, kein neuer Kontakt, nur Opportunity `OP-0029` |
| Abweichende Schreibweise | `kiez kaffee kontor gmbh`, `Chausseestr. 7`, `berlin`, Pia Wendt | als dieselbe Firma erkannt, Kontakt `KT-0295`, Opportunity `OP-0030` |

Die Normalisierung greift also über Kleinschreibung, Rechtsform und die Abkürzung „Str." hinweg. Nach vier Anfragen steht genau ein Account in der Kundendatenbank, mit drei Kontakten und vier Opportunities.

Der vierte Fall wurde am selben Tag nachgeschoben: „Prenzlberg Studios UG" mit der bereits bekannten Adresse `l.hansen@kiez-demo.example`. Ergebnis wie erwartet: neuer Account `AC-0122`, neuer Opportunity `OP-0031`, kein neuer Kontakt. Der Kontakt `KT-0293` bleibt an `AC-0121` hängen.

**Damit hat der neue Account keinen eigenen Ansprechpartner**, und die Opportunity verweist auf einen Account, zu dem kein Kontakt gehört. Für die Demo ist das hinnehmbar und ehrlicher als eine stille Umhängung, im Betrieb aber eine offene Flanke. Drei denkbare Auflösungen:

1. Kontakt beim neuen Account duplizieren, mit eigener Kennung und gleicher E-Mail-Adresse. Dann ist die Adresse nicht mehr eindeutig.
2. Die Opportunity anlegen und zusätzlich eine Aufgabe für Sales erzeugen: „Ansprechpartner prüfen, Adresse bereits bei einem anderen Account bekannt."
3. Den Abgleich zweistufig führen: Kontakt nur innerhalb desselben Accounts über die E-Mail-Adresse suchen, firmenübergreifend lediglich einen Hinweis setzen.

Variante 2 passt am besten zum Demo-Gedanken „Mensch entscheidet, Workflow bereitet vor", setzt aber das Aufgabenmanagement aus UC-08 voraus. Die Entscheidung steht aus.

## Umstellung auf den lokalen Provider (9. Dezember 2026)

Der Workflow schreibt nicht mehr in Google Sheets. Sechzehn Sheets- und
Rechenknoten sind zwei HTTP-Aufrufen gewichen: `POST /v1/leads/intake` legt
Standort, Kontakt, Vorgang und Positionen an, `POST /v1/accounts/sites` die
in der Qualifizierung gefundenen Standorte. Aus 35 Knoten wurden 23.

Nötig war das, weil das CRM der Website aus PostgreSQL liest: ein über die
Tabellen angelegter Lead war dort nicht zu sehen, bis jemand den Snapshot neu
exportierte.

Die fachlichen Regeln sind unverändert übernommen; die vier Dublettenfälle
oben gelten weiter. Drei Dinge sind anders:

- **Eine Transaktion.** Dublettenprüfung, Nummernvergabe und alle Inserts
  laufen gemeinsam, abgesichert über `pg_advisory_xact_lock`. Über die
  Tabellen konnten zwei gleichzeitige Anfragen dieselbe Nummer bekommen.
- **Interessen als Spalten.** `purchase_interest`, `rental_interest`,
  `beans_interest` und `service_contract_interest` werden gesetzt, statt die
  Angabe nur in Titel und Notiz zu schreiben.
- **Nummern für Qualifizierungsstandorte** vergibt der Provider. Der Workflow
  hatte sie aus der Nummer des Hauptstandorts hochgezählt und hätte eine
  fremde Nummer treffen können.

### Die Antwort nennt die Kennungen wieder

Am 7. Dezember war `Antwort 200` vor das Schreiben gezogen worden, weil der
Weg über Google Sheets 19,4 Sekunden brauchte. Der Provider braucht gemessene
**25 bis 43 Millisekunden**. Damit ist der Grund entfallen, und die Antwort
liegt wieder hinter dem Anlegen — sie nennt `account_id`, `kunde_id`,
`kontakt_id` und `opportunity_id`, zusätzlich zur `request_id`.

Gemessen über den Produktiv-Webhook: **0,19 Sekunden** für einen neuen
Standort, **0,10 Sekunden** für eine Dublette. Vorher: 19,4 Sekunden bis zur
Antwort und 24,8 Sekunden für den ganzen Lauf. Der Abschnitt „Antwort vor dem
Schreiben“ oben beschreibt den überholten Zwischenstand.

### Geprüft am 9. Dezember 2026

Über den Produktiv-Webhook: neuer Standort `AC-0169` mit `KD-0128`, Kontakt
`KT-0301`, Vorgang `OP-0037`, Positionen `OP-0037-01` (Kauf, NB Office 50)
und `OP-0037-02` (Service, Wartungsvertrag), Eingangsprotokoll auf
`verarbeitet`, Audit geschrieben. Dieselbe Firma in anderer Schreibweise
landete am bestehenden Standort mit neuem Kontakt und neuem Vorgang. Eine
vierstellige PLZ ergab 422 ohne jeden Schreibvorgang. Die Testdatensätze sind
anschließend entfernt worden, der Bestand steht wieder bei 168 Standorten,
127 Kunden, 300 Kontakten und 38 Vorgängen.

## Offene Punkte

- Doppelte Zustellung derselben Anfrage wird noch nicht erkannt. Das Feld `anfrageId` ist im Vertrag vorgesehen, die Website erzeugt es aber noch nicht.
- Zwei gleichzeitige Anfragen können dieselbe Kennung ziehen. Für die Demo ausreichend; eine Absicherung bräuchte eine Sperre oder eine Nummernvergabe in der Audit-Datenbank.
- Der Freitext aus „Nachricht“ landet unausgewertet in der Notiz der Opportunity.
- Die Discord-Benachrichtigung läuft parallel zum Audit-Eintrag in den Kanal `leads`; der Nachrichtentext entsteht im Knoten `Opportunity vorbereiten`. Scheitert Discord, läuft der Workflow weiter (siehe [discord-lead-benachrichtigung.md](discord-lead-benachrichtigung.md)).
- Ein Aufräumlauf für abgelaufene Einträge des Eingangsprotokolls fehlt noch.
- Die Antwort an die Website ist nur eine Empfangsbestätigung. Scheitert ein Schritt hinter ihr, sieht der Interessent trotzdem die Bestätigung; der Fehlschlag steht nur im Eingangsprotokoll und in der Ausführungsliste von n8n. Eine Benachrichtigung darüber fehlt.
- Eine Anfrage über das Formular nennt genau eine Anschrift und erzeugt deshalb genau eine Pipeline-Zeile. Opportunities über mehrere Standorte legt bisher nur der Vertrieb von Hand an; ein Workflow dafür gibt es nicht.
- Das Audit-Ereignis nennt Account, Kontakt und Opportunity, aber nicht die angelegten Positionen.
- Die Spalte `standorte` einer neu angehängten Accounts-Zeile bleibt leer. Die Formel steht nur in den Zeilen des Bestands; eine angehängte Zeile bekommt keine.
- Die Lead-Qualifizierung schreibt kein eigenes Audit-Ereignis. Sie legt Zeilen in der Kundendatenbank an, ohne dass das in `governance.audit_events` steht.
- Sie läuft nur bei einem neu angelegten Account. Bei einem bekannten Account bleiben die Standorte so, wie sie in der Tabelle stehen.
- Getestet ist die Prüflogik bisher nur mit nachgestellten Seiten und Modellantworten, nicht gegen eine echte Website: Der Demo-Datenbestand nennt nur Adressen auf `.example`.
