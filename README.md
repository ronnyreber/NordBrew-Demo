# NordBrew Demo

Eine Demonstrationsplattform für KI-gestützte Geschäftsprozesse bei der fiktiven NordBrew Coffee GmbH. NordBrew verkauft und vermietet professionelle Kaffeemaschinen für Büros, Coworking-Spaces und kleinere Hotels sowie Bohnen, Zubehör und Serviceleistungen.

Das Projekt verbindet Vertrieb und operative Abläufe: von der Kundenanfrage über Lead-Qualifizierung, Angebot und Rabattfreigabe bis zu Vertragsentwürfen und Follow-ups. Ein interner Wissensassistent soll aktuelle Produktinformationen und dokumentierte Unternehmensregeln zugänglich machen.

## Projektstand

Das Projekt befindet sich in der Konzeptphase. Die Anforderungen und nächsten Aufgaben sind dokumentiert; eine lauffähige Anwendung und eine Startanleitung liegen noch nicht vor. Alle Unternehmens-, Kunden- und Vertragsdaten der Demo sind synthetisch.

## Dokumentation

| Datei                                          | Inhalt                                                                                     |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------ |
| [specs.md](specs.md)                           | Geschäftsmodell, Demo-Daten, Use-Cases, Anforderungen, Architektur und Qualitätsmaßstäbe   |
| [tasks.md](tasks.md)                           | Nächste Aufgaben, offene Entscheidungen, Ausbauphasen und Abnahmekriterien                 |
| [constitutions.md](constitutions.md)           | Verbindliche Projektgrundsätze zu Datenschutz, Kontrolle, Berechtigungen und Qualität      |
| [agent-instructions.md](agent-instructions.md) | Arbeitsanweisungen für KI-Agenten und Regeln für die KI-Verarbeitung in der Demo           |
| [website/](website/README.md)                  | Website mit Anfrage- und Bestellformular als Eingangsquelle der Demo; noch nicht umgesetzt |

## Geplante technische Grundlage

Docker Desktop / Compose für die selbst betriebenen Dienste, n8n für Workflows und Ollama für lokale Sprachmodelle. Strukturierte Geschäftsdaten werden in Google Spreadsheets geführt, weil sie im Alltag ohne eigene Oberfläche bearbeitbar sind. Ein ausschließlich lokaler Betrieb ist keine Vorgabe; maßgeblich sind Datenschutzkonformität und geringe laufende Kosten. Eine Web-/Chat-Oberfläche soll Fragen, Aufgaben und Freigaben bündeln.

## Einstieg und Mitarbeit

Lies zunächst die Projektgrundsätze und die Spezifikation. Die unmittelbar nächsten Schritte stehen am Anfang von tasks.md: offene Punkte im Team abstimmen, MVP-Umfang eingrenzen sowie Datenmodell und Berechtigungen entwerfen. KI-Agenten erhalten zusätzlich agent-instructions.md als Projektkontext.

Das Portfolio soll Sales-/Revenue-Operations- und AI-Operations-Kompetenzen anhand reproduzierbarer Abläufe, nachvollziehbarer Entscheidungen und messbarer Prozessqualität zeigen.
