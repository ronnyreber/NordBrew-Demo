# Angebotserstellung (UC-04)

Ziel: Stellt ein Vertriebsmitarbeitender die Phase einer Opportunity auf `Angebot angefordert`, entsteht aus den Pipelinepositionen ein Angebot aus der Angebotsvorlage — als Google Doc und als PDF im Ordner `Sales/Angebote`, erfasst in `Angebote` und `Angebotspositionen`, gemeldet im Discord-Kanal `sales`.

Stand vom 7. Dezember 2026: Der Workflow `NordBrew · Angebot erstellen v1` (`FjZv2RL8T2iS9sTm`) steht mit 28 Knoten. **Er läuft noch nicht durch**: Ein Dienstkonto darf in Google Drive keine Dateien anlegen, siehe [Offene Punkte](#offene-punkte).

## Ablauf

```
Pipeline, Spalte phase geändert
  → Angebot angefordert?            (alles andere endet hier)
      → Opportunity lesen           (die Zeile wird neu aus dem Blatt gelesen)
      → Positionen, Account, Hauptkontakt, bestehende Angebote und Angebotspositionen lesen
      → Angebot vorbereiten         (Nummer, Revision, Summen, Platzhalterwerte)
      → Vorlage kopieren → Positionstabelle bauen → Platzhalter füllen → auf Reste prüfen
      → PDF erzeugen und ablegen
      → Angebote und Angebotspositionen erfassen
      → Phase auf Angebot erstellt, wert_netto nachziehen
      → governance.audit_events
      → Discord-Kanal sales
```

Die Benutzergeschichte dazu, von Ronny am 7. Dezember 2026: *Als Sales-Mitarbeiter möchte ich, wenn ich den Opportunity-Status auf „Angebot angefordert" stelle, dass aus den vorhandenen Opportunity- und Positionsinformationen ein Angebot anhand der bestehenden Angebotsvorlage erstellt wird.*

## Festlegungen

- **Nur der Status löst aus.** Der Google-Sheets-Trigger beobachtet allein die Spalte `phase` (`options.columnsToWatch`). Eine Änderung an einer Position, am Auftragswert oder an der Notiz löst nichts aus. Entscheidung von Ronny am 7. Dezember 2026 gegen die Zeitplan-Abfrage, die specs.md ursprünglich vorsah.
- **Der Workflow liest die Zeile selbst.** Nach dem Filter holt `Opportunity lesen` die Zeile erneut aus dem Blatt, statt der Trigger-Nutzlast zu vertrauen. Das kostet einen Lesezugriff und bringt zwei Dinge: Der Ablauf hängt nicht am Format des Triggers, und er lässt sich ohne Statuswechsel anstoßen — ohne diese Trennung wäre der Workflow nur über eine echte Tabellenänderung testbar.
- **Das Umsetzen der Phase ist die Idempotenzsicherung.** Am Ende steht `Angebot erstellt`; ein zweiter Lauf findet den Vorgang nicht mehr. Bleibt die Phase stehen, ist das Angebot nicht fertig geworden. Weil der Workflow selbst in die beobachtete Spalte schreibt, löst er den Trigger erneut aus — der Filter auf `Angebot angefordert` fängt das ab.
- **Eine Zeile je Revision.** Entscheidung von Ronny am 7. Dezember 2026: Setzt der Vertrieb die Phase nach Änderungen erneut auf `Angebot angefordert`, bleibt die `angebot_id` und `revision_id` zählt um eins hoch; `Angebote` bekommt eine weitere Zeile. Damit ist `angebot_id` kein eindeutiger Schlüssel mehr, deshalb trägt `Angebotspositionen` seit demselben Tag die Spalte `revision_id`. Die Historie bleibt lesbar, auch die der alten Dokumente und PDFs.
- **Mengen und Produkte kommen aus den Positionen.** Die Ableitung aus der Mitarbeiterzahl, die specs.md für UC-04 beschrieb, ist mit den Pipelinepositionen vom 7. Dezember 2026 Sache des Lead-Eingangs. Der Angebotsworkflow rechnet nichts aus, er überträgt: `produkt_id`, `produkt`, `menge`, `einheit`, `einzelpreis_netto`, `preis_gueltig_ab`, `position_netto`, `art` und `laufzeit_monate`.
- **Das Begleitschreiben ist zunächst ein fester Text.** Entscheidung von Ronny am 7. Dezember 2026: Der Platzhalter wird deterministisch aus Gültigkeit und Zuständigem gefüllt. specs.md sieht dort Modelltext vor; der kommt als eigener Schritt, damit der Workflow nicht am lokalen Modell hängt.
- **Die Governance-Prüfung bleibt zunächst draußen.** Entscheidung von Ronny am 7. Dezember 2026: `sales` hat auf `offers` noch kein Recht (T-18 bei Basti). Der Workflow schreibt sein Ereignis nach `governance.audit_events`, ruft `governance-check` aber nicht auf. Fail-closed hieße sonst: kein Angebot.
- **Der Rabatt im Entwurf ist immer 0.** Wie in specs.md. Ein Rabattwunsch aus `notiz` wandert wörtlich als `kundenwunsch` in das Angebot **und** in die Discord-Meldung (Entscheidung von Ronny am 7. Dezember 2026) — damit der Zuständige ihn sieht, ohne das Dokument zu öffnen. Keine Logik wertet den Text aus.
- **Zwei Google-Konten im Spiel.** Der Lead-Eingang arbeitet mit `NordBrew Google Dienstkonto` (Projekt `loop-787e7`), dort sind Drive und Docs nicht freigegeben. Entscheidung von Ronny am 7. Dezember 2026: Der Angebotsworkflow nutzt `NordBrew Vertrieb Service Account` (Projekt `nordbrew`), wo beide APIs offen sind — und passend zur Benutzergeschichte, die ausdrücklich das Vertriebs-Dienstkonto nennt.
- **Der Absender ist der Lead-Bot.** Wie bei der Fehlermeldung nach `ci`: eine Credential, zwei Kanäle. Der Kanal `sales` hat die Kennung `demo-discord-f304cb53`.

## Das Dokument

Die Positionstabelle der Vorlage hat eine Vorlagenzeile mit `{{pos_…}}`-Platzhaltern. Eine Zeile je Position lässt sich damit nicht über `replaceAllText` füllen, weil die Ersetzung alle Vorkommen trifft. Der Workflow geht deshalb in zwei Schritten über die Docs-API:

1. **Zeilen anlegen.** So viele leere Zeilen einfügen, wie das Angebot Positionen hat, und die Vorlagenzeile löschen. Danach sind alle Positionszellen leer und gleich behandelbar.
2. **Felder füllen.** Das Dokument erneut lesen, die Zellenindizes bestimmen und die Werte einfügen — **absteigend nach Index**, damit kein Index durch eine vorherige Einfügung veraltet. Die übrigen Platzhalter folgen als `replaceAllText` am Ende des Stapels, weil sie ohne Index arbeiten.

Danach wird das Dokument ein drittes Mal gelesen: Steht noch ein `{{…}}` darin, bricht der Lauf ab und es entsteht keine PDF — so verlangt es specs.md. Derselbe Schritt liest die Vorlagenversion aus der Fußzeile und schreibt sie ins Audit-Ereignis.

Die Docs-Aufrufe laufen über HTTP-Request-Knoten mit der Credential `NordBrew Google Dienstkonto`, weil der Google-Docs-Knoten nur eine feste Zahl von Aktionen je Knoten erlaubt. Die Zahl der Positionen steht erst zur Laufzeit fest.

## Summen

| Wert | Bedeutung |
| --- | --- |
| `auftragsvolumen_netto` | Summe der Positionen **ohne** Miet- und Serviceanteil. So steht es auch in AN-0001 und entspricht der `SUMIFS`-Formel des Blattes. |
| `wert_netto` der Pipeline | Summe über alle Positionen, monatliche Zeilen mit ihrer `laufzeit_monate` multipliziert. |
| `summe_netto`, `mwst_betrag`, `summe_brutto` | Aus `auftragsvolumen_netto` minus Rabatt, 19 % Mehrwertsteuer. |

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
| Dokument kopieren | **fehlgeschlagen**, Dienstkonto ohne Speicherkontingent (Lauf 90, nach der Umstellung auf das Vertriebs-Dienstkonto) |

Der Probelauf-Zweig (`Probelauf` → `Vorgang vorgeben`) hängt am selben `Opportunity lesen` wie der Trigger-Zweig. Er gehört vor dem nächsten Einsatz entfernt oder auf eine bewusste Auswahl umgestellt; sein Zeitplan steht auf 52 Wochen, damit er nicht von sich aus läuft.

## Offene Punkte

- **Ein Dienstkonto kann in Drive keine Datei anlegen.** Dienstkonten haben kein Speicherkontingent: `files.copy` und `files.create` antworten mit „Service Accounts do not have storage quota“. Der Ausweg wäre eine geteilte Ablage — die gibt es nur mit Google Workspace, nicht mit einem privaten Konto. Die acht Knoten des Dokumentteils (`Vorlage kopieren` bis `PDF ablegen`) brauchen deshalb eine OAuth2-Credential, die als Ronny handelt; die Tabellenknoten können beim Dienstkonto bleiben, weil sie in eine bestehende Datei schreiben. Der OAuth-Client in `secrets/` ist derselbe, mit dem die Gmail-Credential schon arbeitet. Offen bei Ronny; danach ist der Ablauf ab der Vorlagenkopie noch ungeprüft.
- **Die Freigaben stehen.** Kundendatenbank und Ordner `Sales/Angebote` sind für beide Dienstkonten als Bearbeiter freigegeben, geprüft am 7. Dezember 2026.
- **Es gibt kein Blatt Mitarbeitende.** Name, Rolle, E-Mail und Telefon der fünf Kürzel stehen im Knoten `Angebot vorbereiten`. Das gehört in die Kundendatenbank, sobald jemand die Liste braucht.
- **Kontakte haben keine Anrede.** Das Blatt kennt kein Geschlecht und keine Anredeform. Die Anschrift trägt deshalb `z. Hd.`, die Anrede lautet „Guten Tag Vorname Nachname".
- **Die Rabattmatrix fließt nicht ein.** `rabatt_regel`, `max_rabatt` und `freigabe_rolle` bleiben leer. Das Blatt `Rabatte` liegt nicht in der Kundendatenbank; mit Rabatt 0 greift die Freigabe ohnehin nicht. Gehört zu T-18.
- **Service- und Mietpositionen stehen nicht im Auftragsvolumen.** Sie erscheinen als Positionen, zählen aber nicht in die Summen des Dokuments — so wie es die Tabelle hält. Für den Kunden ist das erklärungsbedürftig; vor einem echten Einsatz wäre eine zweite Summenzeile für die monatlichen Anteile zu überlegen.
- **Ein Abbruch im Dokumentteil lässt eine Kopie liegen.** Scheitert der Lauf nach `Vorlage kopieren`, bleibt ein halb gefülltes Doc im Ordner. Die Tabellen bleiben unberührt, weil sie erst danach geschrieben werden. Ein Aufräumschritt fehlt.
