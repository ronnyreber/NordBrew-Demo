# Lead-Eingang vom Website-Formular

Ordnet eine abgeschickte Anfrage der Kundendatenbank zu: Account und Kontakt werden abgeglichen, fehlende Datensätze angelegt, und jede Anfrage erzeugt eine Opportunity in der Pipeline. Deckt den Eingangsteil von UC-01 und UC-02 ab.

## Weg der Daten

```
Website-Formular
  → /api/lead (Next.js, serverseitige Prüfung)
  → POST /webhook/nordbrew/lead/anfrage (n8n)
  → intake.lead_requests (PostgreSQL, Eingangsprotokoll)
  → Kundendatenbank (Accounts, Kontakte, Pipeline)
  → governance.audit_events (PostgreSQL)
  → intake.lead_requests auf „verarbeitet“ setzen
  → Antwort an die Website
```

## Eingangsprotokoll

Vor der Verarbeitung schreibt der Workflow die vollständige Anfrage nach `intake.lead_requests` (`backend/admin/db/03-intake.sql`). Scheitert ein späterer Schritt — Google nicht erreichbar, Tabelle gesperrt, Fehler im Abgleich — steht die Anfrage trotzdem in der Datenbank und kann erneut verarbeitet werden. Auch abgewiesene Anfragen werden festgehalten, mit `status = 'abgewiesen'` und der Liste der beanstandeten Felder.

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
- **Kennungen:** `AC-`, `KT-` und `OP-` werden als höchste vorhandene Nummer plus eins vergeben, unmittelbar vor dem Schreiben.
- **Audit:** Jeder Durchlauf schreibt ein Ereignis mit Dienstkonto `dienstkonto-lead-intake`, Ressource `leads`, Aktion `create` und den vergebenen Kennungen in `metadata`.
- **Kein Sprachmodell.** Das Formular liefert strukturierte Felder; Zuordnung und Empfehlung sind Regeln.
- **Mitarbeiterzahl.** Die Zahl wird unverändert in die Zahlenspalte `mitarbeitende` der Accounts geschrieben. Bis v1 stand dort ein Text wie „10 bis 25“ in einer Zahlenspalte — rechnen ließ sich damit nicht.
- **Produktempfehlung.** Jedes Gerät trägt im Produktkatalog eine Spanne `mitarbeitende_von` bis `mitarbeitende_bis`; empfohlen wird das Gerät, dessen Spanne die Zahl enthält. Die Spannen sind lückenlos und überschneidungsfrei (1–25, 26–60, 61–120), sodass höchstens ein Gerät passt. Über 120 wird das größte Gerät empfohlen, mit dem Hinweis, dass die Stückzahl im Gespräch geklärt wird.
- **Website des Unternehmens.** Freiwillige Angabe. Sie steht in der Discord-Meldung an den zuständigen Vertriebsmitarbeitenden und wird in die Spalte `webseite` der Accounts geschrieben, zwischen `land` und `owner`. Bleibt das Feld im Formular leer, bleibt die Spalte leer; es wird nichts geraten.

## Voraussetzungen

1. **Google-Dienstkonto.** Der Workflow nutzt die Credential `NordBrew Google Dienstkonto` vom Typ Service Account. Sie ist noch nicht angelegt. Der Drive-Ordner „NordBrew KI Demo“ muss für die Dienstkonto-Adresse freigegeben sein, mit Schreibrecht auf die Kundendatenbank.
2. **Webhook-Token.** Die Website schickt `X-NordBrew-Token`, wenn `NORDBREW_LEAD_WEBHOOK_TOKEN` gesetzt ist. Die passende Header-Auth am Webhook-Knoten fehlt noch.
3. **PostgreSQL-Credential** `NordBrew PostgreSQL` ist vorhanden und wurde dem Audit-Knoten automatisch zugeordnet.

Solange Punkt 1 offen ist, lässt sich der Workflow nicht ausführen. Er liegt deshalb als Entwurf in n8n und ist nicht veröffentlicht.

## Erster Durchlauf

Am 25. November 2026 durchgespielt, mit der fiktiven Kiez Kaffee Kontor GmbH: Account `AC-0121`, Kontakt `KT-0293` und Opportunity `OP-0027` wurden angelegt, das Eingangsprotokoll steht auf `verarbeitet`, das Audit-Log hat den Eintrag, und die Meldung erschien im Discord-Kanal. Zuständig wurde `r.pawlak` — die Person mit den wenigsten Accounts.

Ein vollständiger Durchlauf dauert rund **neun Sekunden**, weil drei Tabellenblätter gelesen und drei beschrieben werden. Das Zeitlimit der Website liegt deshalb bei 25 Sekunden. Wächst die Kundendatenbank weiter, ist der nächste Schritt, die Antwort vom Schreiben zu trennen: sofort bestätigen, sobald das Eingangsprotokoll steht, und den Rest im Hintergrund erledigen.

Drei Fehler kamen dabei zum Vorschein und sind behoben: Die Weiche las nach dem Einfügen des Protokollknotens das falsche Ergebnis; den Google-Sheets-Knoten fehlte das `columns.schema`; und das Zeitlimit der Website war mit acht Sekunden zu knapp. Die beiden fehlgeschlagenen Versuche stehen als `fehlgeschlagen` mit Begründung im Eingangsprotokoll — genau wofür es gedacht ist.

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

## Offene Punkte

- Doppelte Zustellung derselben Anfrage wird noch nicht erkannt. Das Feld `anfrageId` ist im Vertrag vorgesehen, die Website erzeugt es aber noch nicht.
- Zwei gleichzeitige Anfragen können dieselbe Kennung ziehen. Für die Demo ausreichend; eine Absicherung bräuchte eine Sperre oder eine Nummernvergabe in der Audit-Datenbank.
- Der Freitext aus „Nachricht“ landet unausgewertet in der Notiz der Opportunity.
- Die Discord-Benachrichtigung läuft parallel zum Audit-Eintrag in den Kanal `leads`; der Nachrichtentext entsteht im Knoten `Opportunity vorbereiten`. Scheitert Discord, läuft der Workflow weiter (siehe [discord-lead-benachrichtigung.md](discord-lead-benachrichtigung.md)).
- Ein Aufräumlauf für abgelaufene Einträge des Eingangsprotokolls fehlt noch.
