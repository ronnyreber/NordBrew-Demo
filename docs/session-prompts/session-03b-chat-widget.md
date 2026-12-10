# Session 03b — isoliertes Chat-Widget-Preview

Das bestehende Prototype-Fundament liegt in
`website/app/chat/page.tsx` und `website/app/api/chat/route.ts`.

Ziel: Baue das Chat-Widget isoliert, ohne die CRM-Inbox oder den Wissens-
Workflow zu verändern.

Umsetzen:

- wiederverwendbare `ChatWidget`-Komponente
- separate lokale Preview-Route, zum Beispiel `/chat-widget-preview`
- bestehende `/api/chat`-Schnittstelle verwenden
- Nachrichtenverlauf, Ladezustand und Fehlerzustand
- Quellenname und Aktualisierungszeit aus der Antwort anzeigen
- generische Produktkatalogfrage als Smoke-Test unterstützen

Für den isolierten Session-Branch nicht ändern:

- keine n8n-Workflows
- keine Provider-Rollenlogik
- keine neue Wissensdatenbank-Schnittstelle
- keine CRM-Topbar-Integration im isolierten Session-Branch; die spätere
  Integration in den stabilen Gesamtbranch ist ein separater Merge-Schritt

Teste die Preview lokal und mit einer verweigerten sensiblen Frage. Committe,
pushe und liefere den standardisierten Übergabebericht.
