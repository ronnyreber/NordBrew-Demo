# Session 07D — Department-Gruppenchat

Ziel: Separater Ausbau eines internen Gruppenchat-Hubs je Department.

Umsetzen:

- gemeinsame Historie je Department statt persönlicher Widget-Historie;
- Notifications und Workflowmeldungen als Chatbeiträge darstellen;
- Account-/Rollenprüfung serverseitig vor Lesen und Schreiben;
- dedizierte Departments und Channels aus der Rollenmatrix ableiten;
- Quellen, Aktualisierungszeit und Correlation-ID an Botbeiträgen anzeigen.

Nicht enthalten: externe Veröffentlichung, Gastzugriff oder Abschaffung des
persönlichen NB-Ask-Widgets.

Abnahme: ein berechtigtes Team kann die gemeinsame Historie sehen; ein
fachfremder oder externer Account erhält keinen Zugriff; eine Notification
erscheint genau einmal im vorgesehenen Department.

Erlaubte Dateien: nach einem neuen Claim festlegen; mindestens Website-Chat-
Komponenten, serverseitige Chat-API, lokale Chat-Datenbank und Tests.
