# Website

Landingpage von NordBrew Coffee mit Anfrageformular (Aufgabe T-03 in [tasks.md](../docs/tasks.md)). Next.js mit App Router und TypeScript, ohne weitere Laufzeitabhängigkeiten.

Für die vollständige lokale Demo ist der Root-Einstieg
[`../scripts/start-local-demo.sh`](../scripts/start-local-demo.sh) maßgeblich;
dieses Dokument beschreibt nur den isolierten Website-Entwicklungsserver.

Zweck in der Demo: Eine abgeschickte Anfrage ist der Einstiegspunkt in die Lead-Verarbeitung (UC-01 und UC-02). In den synthetischen Kundendaten ist `Website-Formular` bereits als Lead-Quelle hinterlegt.

## Starten

```bash
npm install
npm run dev
```

Die Seite läuft dann auf `http://localhost:3100`. `npm run build` erzeugt den Produktionsbuild.

## Anfrageformular

Das Formular sendet an die eigene Route `app/api/lead/route.ts`. Diese prüft die Eingaben serverseitig und leitet sie im self-contained Demo-Stack standardmäßig an den lokalen Provider (`/v1/leads/intake`) weiter. Ein anderes Ziel, etwa ein n8n-Webhook für eine spätere Integration, kann über `NORDBREW_LEAD_WEBHOOK_URL` gesetzt werden; die Adresse bleibt auf dem Server und taucht nicht im Browser auf.

Ist kein Webhook gesetzt oder nicht erreichbar, nimmt die Seite die Anfrage trotzdem an, hält sie im Server-Log fest und zeigt unter der Bestätigung einen sichtbaren technischen Hinweis. So lässt sich die Demo zeigen, bevor der Lead-Workflow in n8n existiert, ohne dass ein Fehlschlag unbemerkt bleibt.

Die Browser-Validierung ist Komfort; verbindlich sind die Prüfungen in der Route.

## Produktdaten

`data/products.json` ist ein Abzug aus dem Blatt `Produkte` des Produktkatalogs, mit Quelle und Stand im Dateikopf. Geräte, Preise, Bohnen, Zubehör und der Wartungsvertrag werden ausschließlich daraus gelesen, auch die Produktempfehlung im Formular (`lib/recommendation.ts`, Zuordnung über die Kategoriegrenzen des Katalogs). Führende Quelle bleibt das Spreadsheet: Ändern sich dort Preise, wird diese Datei neu erzeugt.

## Öffentliche Wissensprojektion

`app/api/knowledge/route.ts` ist ein serverseitiger, rollenloser Public-Adapter. Der
Browser kann keine Rolle und keine Drive-Credentials übergeben. Die Route ruft nur die
konfigurierte öffentliche Projektion unter `NORDBREW_PUBLIC_KNOWLEDGE_URL` auf und
antwortet mit `503`, solange dieser Connector nicht eingerichtet ist. Interne Discord-
Rollen und Dokumente werden nicht über diese Route freigegeben.

## Gestaltung

`design-vorlage-landingpage-high-resolution.png` mit 2800 × 7360 Pixeln ist die verbindliche Vorlage für Typografie, Abstände und Farben. Gezeigt werden: Hero, Geräteübersicht, Leistungsbausteine, Anfrageformular mit Produktempfehlung und Ablauf in drei Schritten. Die Farbwerte in `app/globals.css` sind aus der Vorlage ausgelesen.

## Offen

- Hosting für die Vorführung; öffentlich erreichbar würde die Seite echte personenbezogene Daten einsammeln (siehe T-00e).
- Schutz gegen automatisierte Einsendungen.
- Inhalte für Impressum, Datenschutz und AGB; im Entwurf sind es Platzhalter.
- Produktfoto statt der Illustration im Hero.

Zugangsdaten und Schlüssel gehören nicht in dieses Verzeichnis.
