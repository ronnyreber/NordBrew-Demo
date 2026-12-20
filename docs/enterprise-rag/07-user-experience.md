# 07 · Der Wissensassistent im CRM

[Übersicht](README.md) · [Nachrichtenvertrag](06-api-contracts.md) · [Prüfszenarien](08-evaluation.md)

## Eine Frage, drei Belege

Das persönliche [Chat-Widget](../../website/components/ChatWidget.tsx) bleibt auf den CRM-Seiten erreichbar. Der Kopf zeigt das aktive Konto und die Rolle. Im Pilot benennt der Nutzer den Vorgang in der Frage. Ein späterer Seitenkontext muss erkennbar, entfernbar und serverseitig geprüft sein.

**Frage aus dem Vertrieb**

> Darf ich bei SpreeWorks für die zwei NB Office 50 zehn Prozent Rabatt geben?

**Beispielansicht bei eindeutig zugeordnetem Testangebot**

```text
Sales · Eigene Vorgänge                         Deutsch

10 % sind mit Freigabe der Teamleitung Sales möglich.
Die Freigabe für Revision 1 steht noch aus. [1]

Zwei Geräte ergeben 9.980,00 € netto. [1]
RM-02 erlaubt bis zu 10 %. Die Freigabe beginnt bei 5 %. [2]

Nächster Schritt
Begründe den Nachlass für diese Revision. [3]

Entwurf für die interne Begründung
„Für die beiden Geräte beantrage ich 10 % Rabatt.
 Das entspricht 998,00 € Nachlass auf 9.980,00 € netto.“

Quellen (3)
[1] Angebot AN-TEST-01 · Revision 1 · Positionen und Status
[2] Rabattmatrix · RM-02 · gültig ab 01.01.2026
[3] Freigabe eines Angebots · 1.0 · Prüfung der aktuellen Revision
Abgerufen am 20.12.2026 um 10:00 Uhr (Berlin)
```

Der Entwurf erscheint nur auf Wunsch. „Begründung formulieren“ stellt eine weitere Leseanfrage. „Angebot öffnen“ navigiert zum autorisierten Vorgang. Ein Freigabe- oder Versandknopf gehört nicht in diese Antwort. Die Fachanwendung fordert bei einer tatsächlichen Aktion ihre reguläre Prüfung an.

**Englische Variante**

> Can I offer a 10% discount on the two NB Office 50 machines?

> The 10% discount is within rule RM-02. Approval from the Sales team lead is required from 5% onward [2]. The current revision is still awaiting approval [1]. Include your justification for this revision [3].

Die Antwort folgt der Sprache der Frage. Bei uneindeutiger Sprache gilt die CRM-Sprache. Ein übersetzter Hinweis ist als Zusammenfassung erkennbar. Beim Öffnen erscheint der freigegebene Originalabschnitt in seiner Quellsprache.

## Zustände und Interaktion

| Situation | Anzeige | Nächster Schritt |
| --- | --- | --- |
| Anfrage läuft | „Ich prüfe die verfügbaren Quellen.“ | Abbrechen möglich, keine ungeprüften Textfragmente streamen |
| Mehrere eigene Angebote | „Welche Angebotsnummer oder Revision meinst du?“ | Nur berechtigte Optionen anbieten |
| Fehlender Beleg | „Die Regel ist belegt. Den aktuellen Freigabestatus kann ich gerade nicht prüfen.“ | Fachansicht öffnen oder später erneut fragen |
| Veraltete Anweisung widerspricht Regel | „Die Quellen widersprechen sich. Bitte lass die Freigabe durch die Teamleitung prüfen.“ | Erlaubte Fundstellen getrennt zeigen, keinen Entwurf vorschlagen |
| Abgelehnt | „Zu dieser Anfrage kann ich keine freigegebenen Informationen anzeigen.“ | Antwort und Statushinweis, keine Titel, Zähler oder Links |
| Modell ausgefallen | „Lokales Modell nicht verfügbar. Die Angaben stammen aus geprüften Daten.“ | Regelantwort mit Belegen, falls möglich |
| Dienst ausgefallen | „Der Wissensdienst ist gerade nicht erreichbar.“ | Wiederholen und technische Referenz anzeigen |
| Konto wechselt | Laufende Anfrage verwerfen und geschützte Ansicht schließen | Neues Konto sichtbar bestätigen, keinen alten Kontext übernehmen |

## Quellen lesen und prüfen

Eine nummerierte Fundstelle öffnet eine Seitenansicht im CRM. Überschrift, Typ, Version, Zeitpunkt und relevanter Auszug stehen zusammen. Bei einer Fachquelle werden nur die benötigten Felder der geprüften Revision angezeigt. Bei mehreren Abrufzeiten erhält jede Quelle ihren eigenen Zeitstempel. Ein entzogener oder ersetzter Beleg zeigt „Quelle nicht mehr verfügbar. Bitte erneut fragen.“ und entfernt den veralteten Kontext.

Alle Belegschaltflächen haben sprechende Namen und sind per Tastatur erreichbar. Escape schließt die Ansicht und setzt den Fokus auf den Ausgangsbeleg zurück. Statusmeldungen sind für Screenreader verfügbar und auch ohne Farbe eindeutig. Auf schmalen Bildschirmen ersetzt die Quellenansicht vorübergehend den Chat. Beim Zurückkehren bleiben Frage und Leseposition erhalten, sofern die Berechtigung weiterhin gilt.
