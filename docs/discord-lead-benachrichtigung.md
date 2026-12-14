# Discord-Benachrichtigung für neue Leads

> **Dokumentstatus:** Optionaler Discord-Connector und historischer Nachweis.
> Der lokale Release-Pfad erzeugt Lead-Notifications intern und benötigt
> keinen Discord-Token.

Ziel: Jeder über das Website-Formular eingegangene Lead erscheint als Nachricht in einem eigenen Discord-Kanal. Die Nachricht ist eine Benachrichtigung, keine Datenquelle — führend bleibt die Kundendatenbank.

Readback 2026-12-05: Der NordBrew-Discord-Adapter läuft im lokalen Compose-Stack. Der historische synthetische Durchlauf vom 25. November 2026 ist dokumentiert; ein aktueller sichtbarer Discord-End-to-End-Durchlauf wurde in diesem Audit nicht erneut bestätigt. Credential, Kanalrechte und externe Sichtbarkeit bleiben daher Abnahmegates.

## 1. Bot in den Server einladen

Im [Developer Portal](https://discord.com/developers/applications) die Anwendung öffnen:

1. **Bot → Token.** Falls der Token nicht mehr vorliegt, über *Reset Token* einen neuen erzeugen. Er steht in der lokalen `.env` im Wurzelverzeichnis als `DISCORD_LEAD_BOT_TOKEN` und ist zusätzlich in der n8n-Credential hinterlegt; beide liegen außerhalb der Versionsverwaltung. Die Schlüssel ohne Werte stehen in `.env.example`.
2. Privilegierte Intents (*Message Content*, *Server Members*, *Presence*) bleiben **aus**. Zum Senden von Nachrichten braucht der Bot keines davon.
3. **OAuth2 → URL Generator**: Scope `bot` auswählen. Bei den Berechtigungen genügen **Send Messages** und **Embed Links**.
4. Die erzeugte URL im Browser öffnen, den Server „NordBrew AI Demo“ auswählen, bestätigen.

## 2. Kanal anlegen und Kennung holen

1. Im Server einen Kanal anlegen, zum Beispiel `#leads`.
2. In Discord unter **Einstellungen → Erweitert → Entwicklermodus** einschalten.
3. Rechtsklick auf den Kanal → **Kanal-ID kopieren**. Das ist eine lange Zahl.
4. Sicherstellen, dass der Bot den Kanal sehen und dort schreiben darf.

## 3. Credential in n8n

**Credentials → Create credential → Discord Bot API**, Bot-Token einsetzen, Name `NordBrew Lead Bot`. n8n speichert den Token verschlüsselt in der eigenen Datenbank und liest ihn nicht aus der `.env`.

## 4. Knoten im Lead-Workflow

Der Discord-Knoten kommt hinter `Vorgang anlegen`, parallel zum Audit-Eintrag: Scheitert Discord, ist der Lead trotzdem angelegt und protokolliert. Der Knoten erhält deshalb `onError: continueRegularOutput`.

Inhalt der Nachricht: Firma, Ort, Ansprechpartner, Mitarbeiterzahl, Interesse, Empfehlung, zuständige Person sowie die Kennungen von Account, Kontakt und Vorgang.

## Alternative ohne Bot

Für reines Posten in einen Kanal genügt ein **Kanal-Webhook** (Kanaleinstellungen → Integrationen → Webhook erstellen). Dann entfallen Bot, Einladung und Berechtigungen; n8n sendet per HTTP-Request an die Webhook-URL. Der Bot lohnt sich, sobald Discord in beide Richtungen genutzt wird, also etwa Rückfragen oder Freigaben über Schaltflächen.

## Datenschutz

Die Nachricht enthält Name, Firma und Ort einer realen oder fiktiven Person und verlässt damit die lokale Umgebung Richtung Discord. Für die Demo mit synthetischen Daten ist das unkritisch. Vor einem echten Einsatz wären Auftragsverarbeitung, Zweckbindung und Löschkonzept zu klären; alternativ wird nur eine Kennung ohne personenbezogene Angaben gepostet.
