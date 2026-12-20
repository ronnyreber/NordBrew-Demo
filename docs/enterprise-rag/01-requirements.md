# 01 · Anforderungen und Pilot

[Übersicht](README.md) · [Prozessmatrix](02-use-case-matrix.md) · [Abnahme](08-evaluation.md)

## Was der Pilot nachweisen soll

Ein berechtigtes Sales-Konto kann eine konkrete Angebotsfrage im persönlichen Widget beantworten lassen. Es erkennt, welche Werte aktuell gelten, wer entscheiden muss und welche Richtlinie das Verfahren erklärt. Eine Teamleitung sieht den Vorgang nur innerhalb ihres Zuständigkeitsbereichs. Ein fremdes Konto erhält keine Hinweise auf den Vorgang.

Der Pilot verbindet **UC-07, UC-04 und UC-10**. Er benötigt den Produktkatalog, eine strukturierte Rabattmatrix, berechtigte Angebotspositionen und eine freigegebene Verfahrensanweisung. UC-05 und die weiteren Prozesse nutzen später denselben Zugriffspfad.

## Durchgerechneter Referenzfall

Für den synthetischen Test werden die [Produkt- und Regeldaten](../../backend/local-provider/data/google-snapshot-operations.json) in einer isolierten Testumgebung verwendet. Der [fachliche Fall](../specs.md) betrifft SpreeWorks. Die folgenden Werte beschreiben einen definierten Test, keine Abfrage eines laufenden Angebots.

| Schritt | Erwartung |
| --- | --- |
| Eingabe | Zwei PR-002 zum Kauf, je 4.990,00 € netto, keine weiteren Positionen, gewünschter Rabatt 10 % |
| Berechnung | 9.980,00 € Nettovolumen vor Rabatt, Kategorie Automaten, Regel RM-02 |
| Prüfung | Freigabe ab einschließlich 5 %, reguläres Maximum 10 %, zuständig ist die Teamleitung Sales |
| Ergebnis | 998,00 € Nachlass und 8.982,00 € netto nach Rabatt im Rechenbeispiel. Die Freigabe steht bei einem noch ungeprüften Entwurf aus. |
| Begründung | Fachwerte aus Positionen und Regel, Verfahrenshinweis aus der gültigen Richtlinie. Keine Zusage an den Kunden. |

Bei einer reinen Was-wäre-wenn-Frage sind die Eingaben als Annahmen zu kennzeichnen. Eine Simulation belegt weder eine vorhandene Revision noch deren Status. Bei Miete gilt die Nettomiete über die maßgebliche Laufzeit für die Stufenauswahl. Der Rabatt bezieht sich auf die Monatsmiete. Wartung bleibt rabattfrei. Bei gemischten Positionen, fehlender Staffel oder Überschreitung gilt die Entscheidung des Angebotsdienstes. Ohne eindeutige Ausgabe dieses Dienstes erfolgt keine Empfehlung zur Freigabe.

## Verbindliche Anforderungen

| ID | Verhalten | Nachweis in Kapitel 08 |
| --- | --- | --- |
| R01 | Identität, Zweck und Datensicht vor jedem Zugriff prüfen. Fehlende Zuordnung sperrt geschützte Daten. | S01–S04 |
| R02 | Aktuelle Fakten, Dokumentfragen und Mischfragen unterscheiden. Bei mehreren passenden Vorgängen nachfragen. | F01–F04 |
| R03 | Revisionsstand, Betrag, Frist, Leistungsanspruch und Freigaberolle nur aus autorisierten Fachabfragen übernehmen. | F01–F03, F06 |
| R04 | Nur veröffentlichte und gültige Dokumentversionen verwenden. Jede wesentliche Aussage einer zulässigen Fundstelle zuordnen. | K01–K04 |
| R05 | Fehlende, veraltete oder widersprüchliche Belege sichtbar machen. Unbelegte Aussagen zurückhalten. | K02, K03, B01 |
| R06 | Antwort und Entwurf trennen. Keine Freigabe, Speicherung eines Geschäftsentwurfs, Buchung oder Zustellung auslösen. | F05, S05 |
| R07 | Deutsch und Englisch unterstützen. Produktcodes, Zahlenwerte und technische Schlüssel bleiben erhalten. | F04, Q01 |
| R08 | Mehrere Quellen im Widget öffnen und beim Abruf erneut autorisieren. Öffentliche Anfragen auf die Katalogprojektion begrenzen. | S03, S06, U01 |
| R09 | Rechteentzug und Kontowechsel auch bei laufender Antwort, Cache, Verlauf und direktem Quellenlink durchsetzen. | S06, S07, K01 |
| R10 | Zugriff und Betriebsfehler getrennt und datensparsam nachweisen. Modell- und Suchausfälle müssen erkennbar sein. | B01–B03 |
| R11 | Dienstidentitäten zweckgebunden einschränken und Zugriffe bei delegierten Anfragen auf die Schnittmenge der Rechte begrenzen. | S04, S08 |
| R12 | Volltext und Hybrid mit denselben Daten, Rechten und Fragen messen. Eine lokale Installation ohne Modell bleibt nutzbar. | Q01, B01, B03 |

## Grenzen des ersten Ausbaus

Keine Produktivdaten, öffentliche Bereitstellung, automatischen externen Abrufe oder Cloud-Abhängigkeiten. E-Mails, Anhänge, Vertrags-PDFs, einzelne Angebote und Chatverläufe werden nicht als allgemeines Wissen indexiert. Fachprozesse dürfen später dafür vorgesehene Felder gezielt abfragen. Die lokale Kontoauswahl dient zum Testen. Die Nachweise für den Unternehmensbetrieb stehen in der [Roadmap](09-roadmap.md).
