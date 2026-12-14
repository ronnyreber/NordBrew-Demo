# Angebotsfreigabe und Vertragsentwurf

**Stand vom 14. Dezember 2026: UC-04 und UC-05 sind im lokalen
self-contained Demo-Pfad umgesetzt und end-to-end geprüft.**

Dieses Dokument enthält neben dem aktuellen lokalen Verhalten auch den
historischen Google-/Discord-Connector-Plan. Für den Day-One-Betrieb sind
[`architecture-local-demo.md`](architecture-local-demo.md),
[`local-demo.md`](local-demo.md) und die Release-Checkliste maßgeblich.

Gebaut ist der Freigabestatus in UC-04 und die Revision mit Rabattwert:

- **UC-04 bewertet die Rabattmatrix selbst** und schreibt `rabatt_regel`, `max_rabatt`, `freigabe_rolle` und `freigabe_status` in das Blatt `Angebote`. Unter 5,0 Prozent bleibt es bei `nicht erforderlich`, darüber steht `ausstehend`. Über `max_rabatt` der Staffel und ohne passende Staffel entscheidet immer die Geschäftsführung. Die Meldung geht nach `#sales` oder `#management`, nennt die zuständige Rolle im Text und verzichtet auf die `@`-Mention. Ein eigener Offer Policy Validator ist dafür nicht entstanden — die Bewertung steckt im Knoten `Angebot vorbereiten`. Details in [angebotserstellung.md](angebotserstellung.md).
- **`/nb-revise` hat den optionalen Parameter `discount`** und löst die Revision wirklich aus: Der Workflow `NordBrew · Angebot revidieren v1` ([angebot-revidieren.json](../backend/n8n/workflows/angebot-revidieren.json), Webhook `nordbrew/offer-revise`) prüft Rolle und Policy wie die Torwache, prüft dass die genannte Revision die höchste ist, schreibt den neuen Rabattwert in die Pipeline-Spalte `rabatt_prozent` und setzt die Phase auf `Angebot angefordert`. Die neue Revision samt Dokument, PDF und Freigabestatus entsteht danach durch UC-04. Ohne `discount` bleibt der Rabatt stehen, die Revision läuft trotzdem — für den Fall, dass der Betrachter einen inhaltlichen Fehler gefunden hat.
- **`/nb-approve` und `/nb-reject` wirken inzwischen auf das Angebot.** Der Workflow `offer-approval.json` prüft Rolle, Policy, Eigentümer, Revision und Rabattfreigabe, schreibt `freigabe_status`, `freigegeben_von`, `freigegeben_am`, `freigabe_hinweis` und `status` in `Angebote` und aktualisiert die freigegebene Drive-Datei. Der Ablehnungspfad setzt den Status auf `abgelehnt` und protokolliert die Begründung.
- **Die lokale self-contained Variante hat zusätzlich ein normalisiertes `crm`-Modell.** Sie ersetzt den bisherigen JSON-KV-Snapshot für lokale Wissensabfragen, ohne den Google-Connector-Pfad zu verändern.

Offen bleiben ausschließlich die optionale Connector-Abnahme mit echten
Google-/Discord-Credentials und ein externer Discord/Drive/Gmail-
End-to-End-Nachweis. Der lokale Vertragsentwurf UC-05 ist erledigt.

**Der ursprüngliche Plan vom 7. Dezember 2026 steht als fachliche Referenz darunter.** Einzelne Tabellen und Aussagen markieren bewusst den damaligen Stand und sind nicht als aktueller Implementierungsnachweis zu lesen. Der aktuelle Angebotsworkflow steht in [angebotserstellung.md](angebotserstellung.md); die aktuelle Freigabeimplementierung in [offer-approval-implementation.md](offer-approval-implementation.md).

## Was heute schon da ist

**Die Discord-Befehle.** `/nb-revise kind reference revision changes` und `/nb-approve kind reference revision` stehen in [index.js](../backend/discord/src/index.js). Sie sind reine Adapter: Sie packen die Eingabe in den Umschlag `company-chat.v1` und posten ihn an den Webhook `nordbrew/sales-process`. Rollen reisen ausschließlich als verifizierte Discord-Rollen-IDs mit, nie als Text.

**Die Workflows dahinter.** `NordBrew · Angebot revidieren v1` und `NordBrew · Offer Approval Gate v1` sind die wirksamen UC-04-Workflows. `sales-process.json` bleibt die kanalneutrale Torwache für den Folgeweg und den Gmail-Draft; sie ist nicht mehr der Ort, an dem `/nb-approve` den Tabellenstatus schreibt.

Zwei Eigenschaften davon tragen den ganzen Plan:

- Ist die Umgebungsvariable `SALES_CONNECTOR_URL` leer, antwortet er `connector_required`. Sie steht in `docker-compose.yml` und `.env.example`, ist aber nirgends gesetzt. **Das ist die vorgesehene Andockstelle für die Wirkung.**
- Bei `approve` + `offer` setzt er bereits `next_action: "create_contract_draft"`. Der Haken für UC-05 ist gedacht, aber nicht verdrahtet.

**Die Rabattmatrix** liegt im Produktkatalog im Blatt `Rabatte`, nicht in der Kundendatenbank: sechs Regeln, zwei Kategorien (`Automaten oder gemischte Bestellung`, `Bohnen ohne Automaten`), gestaffelt nach Auftragsvolumen. `freigabe_ab` ist überall 5,0 %, `max_rabatt` reicht von 3 bis 15 %. `freigabe_rolle` ist die Teamleitung Sales, bei den obersten Stufen RM-03 und RM-06 die Geschäftsführung.

**Der Prozess im Bild.** Das Miro-Board [NordBrew – Sales-Prozess End-to-End](https://miro.com/app/board/uXjVEG-ElB4=/) zeichnet die Kette. An einer Stelle ist es ungenau: Es führt UC-05 direkt hinter die Frage „Kunde nimmt an?" und zeigt nur ein Freigabetor. Tatsächlich sind es zwei, siehe unten.

## Entschieden am 7. Dezember 2026

- **Zwei Tore vor dem Vertrag.** Erst die interne Freigabe des Angebots, dann die Zusage des Kunden. Beides ist nötig, bevor ein Vertrag entsteht.
- **Die Rabattgrenze ist 4,99 %.** Rabatte sind die Ausnahme. Bis 4,99 % gibt der Sales-Mitarbeitende das Angebot selbst frei; ab 5,0 % entscheidet die Teamleitung Sales oder die Geschäftsführung, gestaffelt nach der Rabattmatrix.
- **UC-05 startet nach der Kundenzusage**, wenn der Vertriebsmitarbeitende den Vertrag anfordert — nicht schon bei `/nb-approve`.
- **Teamleitung und Geschäftsführung lesen in `#management`.** Kanalkennung `demo-discord-c85d6c5f`; `#sales` ist `demo-discord-f304cb53`. Für die Demo haben alle Beteiligten Discord.

## Geplanter Ablauf

```
UC-04 erzeugt das Angebot            (Rabatt 0, Regel und Obergrenze aus der Matrix)
  → Meldung nach #sales
  → Sales prüft
      → kein Rabatt nötig       → /nb-approve  (Versandfreigabe, Sales selbst)
      → Rabatt gewünscht        → /nb-revise mit Rabattwert
            → unter 5,0 %       → neue Revision, Sales gibt selbst frei
            → ab 5,0 %          → neue Revision, freigabe_status ausstehend
                                  Meldung nach #management
                                  → /nb-approve durch Teamleitung oder Geschäftsführung
                                  → oder /nb-reject, Meldung zurück nach #sales
  → freigegebenes Angebot geht an den Kunden
  → Kunde sagt zu
  → Vertriebsmitarbeitender setzt die Pipeline-Phase auf Vertrag angefordert
  → UC-05 erzeugt den Vertragsentwurf
```

### Die kleine Anpassung an UC-04

Der Workflow lässt `rabatt_regel`, `max_rabatt` und `freigabe_rolle` heute leer. Künftig bestimmt er sie beim Erstellen aus Kategorie und Auftragsvolumen und schreibt sie in die Angebotszeile; `freigabe_status` steht beim Entwurf mit 0 % auf `nicht erforderlich`, die Meldung geht nur nach `#sales`. Nach `#management` meldet nicht UC-04, sondern der Revisionsworkflow: Erst wenn jemand einen Rabattwert nennt, gibt es etwas zu entscheiden.

### Der Rabattwert kommt als Zahl, nicht als Prosa

`/nb-revise` bekommt einen optionalen Zahlenparameter (`discount`), der Freitext bleibt die Begründung. Ein Modell, das Prozentzahlen aus Fließtext zieht, ist die Stelle, an der eine Demo peinlich wird; außerdem sind Preisentscheidungen nichts für eine Interpretation.

Basti baut dazu den **NordBrew Offer Policy Validator**: Er prüft den Wunschrabatt gegen die Policy, rechnet Rabattbetrag und Endsumme und liefert `allow`, `needs_approval` oder `block` samt zuständiger Rolle. Er ist bewusst read-only und ändert kein Angebot. Damit ist die Arbeitsteilung klar — der Validator urteilt, der Revisionsworkflow wirkt. Ein eigener „Rabattanwender" ist nicht nötig. Stand 7. Dezember 2026 abends war der Validator weder im Repo noch in der n8n-Instanz.

### Zwei neue Workflows statt eines größeren

Die Torwache bleibt, was sie ist. Sobald sie Dokumente anfasst, verliert sie ihre Kanalneutralität und ihre Testbarkeit. Die Wirkung hängt sich über `SALES_CONNECTOR_URL` dahinter:

**`Angebot revidieren`** — ausgelöst bei `intent = revise` mit `allow`. Liest die genannte Revision aus `Angebote` und bricht ab, wenn sie nicht die höchste ist: Man revidiert keinen veralteten Stand. Holt das Urteil des Validators ein, bricht bei `block` ab und schreibt sonst eine neue Revision mit Rabattwert, Regel, Obergrenze, zuständiger Rolle und `freigabe_status` (`nicht erforderlich` oder `ausstehend`). Dokument und PDF entstehen neu.

**`Angebot freigeben`** — ausgelöst bei `intent = approve`. Hier liegt die Verzweigung:

| `freigabe_status` der Zeile | Bedeutung | Wer darf |
| --- | --- | --- |
| `ausstehend` | Rabattfreigabe | die `freigabe_rolle` der Zeile — Teamleitung, bei RM-03 und RM-06 nur Geschäftsführung |
| `nicht erforderlich` oder `freigegeben` | Versandfreigabe | der Sales-Mitarbeitende selbst |

Bei der Rabattfreigabe genügt die Policy allein **nicht**: Sie weiß nichts von der Matrix und sagt nur, dass eine Teamleitung überhaupt freigeben darf. Ohne die zweite Prüfung könnte sie die 15-%-Stufe RM-03 freigeben, die der Geschäftsführung vorbehalten ist. Nach der Versandfreigabe verschwindet `status_hinweis` aus dem Dokument und die Pipeline-Phase geht auf `Verhandlung`.

**Die Ablehnung fehlt heute ganz.** `company-chat.v1` kennt nur `ask`, `revise` und `approve`. Besser ein dritter Intent `reject` mit eigenem Befehl `/nb-reject kind reference revision reason`, als eine Ablehnung in `/nb-revise` zu verstecken. Wirkung: `freigabe_status` und `status` auf `abgelehnt`, Begründung in einer neuen Spalte `freigabe_hinweis`, Pipeline bleibt stehen, und eine Meldung nach `#sales` an den `owner` mit Angebotsnummer, Revision, Ablehnendem und Begründung.

### Die Dokumentbausteine gehören in einen Sub-Workflow

Kopieren, Zeilen anlegen, Platzhalter füllen, prüfen, PDF: Diese Kette braucht der Revisionsworkflow genauso wie UC-04. Sie gehört in einen eigenen Workflow `Angebotsdokument bauen`, den beide aufrufen — sonst steht dieselbe Zwei-Batch-Docs-Logik an zwei Stellen und läuft auseinander.

## Die Policy

Die Grenze von 4,99 % lässt sich in `governance.policies` nicht ausdrücken: Die Tabelle kennt Rolle, Ressource, Aktion, Entscheidung und Scope, aber keine Zahlen. Deshalb werden die beiden Freigaben zu **zwei Ressourcen**, statt die Grenze im Code zu verstecken:

| Rolle | Ressource | Aktion | heute | geplant |
| --- | --- | --- | --- | --- |
| `sales` | `approvals` | approve | `deny` | **allow / own** (Versandfreigabe) |
| `sales` | `discounts` | approve | — | **deny / none** |
| `teamlead_sales` | `discounts` | approve | — | **allow / team** |
| `ceo` | `discounts` | approve | — | **allow / all** |
| `sales` | `offers` | read, update | — | **allow / own** |

Die Policy beantwortet „darf diese Rolle überhaupt freigeben", die Matrix „reicht diese Rolle für diesen Fall". Beide müssen zusammen gelten.

Dass `sales` auf `offers` bisher gar kein Recht hat, fällt dabei mit auf: Der heutige Angebotsworkflow kommt nur daran vorbei, weil er als Dienstkonto ohne Governance-Prüfung läuft.

## UC-05 · Vertragsentwurf

Strukturell der Zwilling von UC-04: Vorgang lesen → Vertragsnummer `VT-xxxx` und Revision bestimmen → Vorlage kopieren → Positionen einfügen → Platzhalter füllen → auf Reste prüfen → PDF → Zeilen in `Verträge` und `Vertragspositionen` → Pipeline auf `gewonnen` → Audit → Discord. Dateiname nach dem Muster der Angebote: `2026-12-07_VT-0003-1 Vertrag BarnimPartner GmbH KD-0041`.

Die Preise übernimmt er **aus der freigegebenen Angebotsrevision**, nicht aus dem Katalog — sonst fällt ein genehmigter Rabatt im Vertrag wieder heraus. Die Vorlage liefert nur die Klauseln.

Als Auslöser ist eine Pipeline-Phase `Vertrag angefordert` vorgesehen, in derselben Mechanik wie `Angebot angefordert` bei UC-04: kein neues Schema, kein neuer Befehl, und im Pitch in einem Satz erklärt.

**Zwei Dinge fehlen, bevor das gebaut werden kann:**

- **Es gibt keine Vertragsvorlage.** Im Drive liegt kein Google Doc mit „Vertrag" im Titel, geprüft am 7. Dezember 2026.
- **Das Blatt `Verträge` passt nicht.** Seine 16 Spalten sind auf *ein* Produkt je Vertrag ausgelegt (`produkt_id`, `menge`, `kaufpreis_netto`, `miete_monat_netto`, `service_monat_netto`). Es fehlen `angebot_id`, `revision_id`, `dokument_link` und `pdf_link`, und ein Vertrag mit zwei Positionen passt nicht hinein. Nötig wären vier neue Spalten und ein Blatt `Vertragspositionen` nach dem Muster von `Angebotspositionen`.

## Offene Fragen

- **Erzeugt jede Revision ein neues Dokument?** Eigenes Doc und eigene PDF je Revision sind sauber nachvollziehbar, füllen den Ordner aber schnell. Alternative: das Dokument einer noch nicht freigegebenen Revision überschreiben.
- **Dürfen `Verträge` um vier Spalten wachsen und ein Blatt `Vertragspositionen` dazukommen?** Ohne das kann UC-05 sein Ergebnis nicht ablegen.
- **Wer baut die Vertragsvorlage?** Der Aufbau lässt sich nach dem Muster der Angebotsvorlage entwerfen, die Klauseln sind Inhalt und gehören zu Ronny oder Basti.
- **Zwei Verträge für dieselbe Sache.** [sales-process.v1.schema.json](../backend/n8n/contracts/sales-process.v1.schema.json) beschreibt einen Umschlag mit `operation` und fertig aufgelöstem `role_key`; Bot und Workflow benutzen aber `company-chat.v1` mit `request` und `role_ids`. `tests/test_sales_process_contract.py` prüft nur, dass die Datei in sich stimmig ist, nicht dass jemand sie verwendet. Das gehört zusammengeführt, bevor jemand den falschen Vertrag als Vorlage nimmt.
