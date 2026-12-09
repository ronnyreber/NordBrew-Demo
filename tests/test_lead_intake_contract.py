#!/usr/bin/env python3
"""Vertrag des Endpunkts /v1/leads/intake.

Prueft ohne Datenbank, was sich statisch pruefen laesst: dass der Endpunkt
verdrahtet ist, dass die Pflichtfelder von lead-intake.v2 abgelehnt werden,
wenn sie fehlen, und dass die Dublettenregel so normalisiert wie bisher im
Workflow. Das Schreiben selbst braucht Postgres und laeuft in der Abnahme.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend" / "local-provider"))
import app  # noqa: E402


def main() -> None:
    quelle = (ROOT / "backend/local-provider/app.py").read_text(encoding="utf-8")

    # Der Endpunkt haengt im Router und hat einen Handler.
    assert '"/v1/leads/intake"' in quelle
    assert hasattr(app, "handle_lead")

    # Nummernvergabe und Inserts muessen gegen gleichzeitige Anfragen
    # geschuetzt sein, sonst bekommen zwei Leads dieselbe Nummer.
    assert "pg_advisory_xact_lock" in quelle

    # Geschrieben wird nach crm.*, nicht mehr in Google Sheets.
    for tabelle in ("crm.accounts", "crm.contacts",
                    "crm.opportunities", "crm.opportunity_positions"):
        assert tabelle in quelle, tabelle

    # Ein neuer Standort aus dem Formular ist sein eigener Hauptstandort.
    assert "parent_account_id" in quelle
    assert hasattr(app, "lead_next_customer_id")

    # Die vier Interessen des Formulars haben eigene Spalten.
    for spalte in ("purchase_interest", "rental_interest", "beans_interest",
                   "service_contract_interest"):
        assert spalte in quelle, spalte

    # Pflichtfelder nach lead-intake.v2.
    vollstaendig = {
        "firma": "Testfirma GmbH", "strasse": "Teststrasse", "hausnummer": "1",
        "plz": "10115", "ort": "Berlin", "vorname": "Anna", "nachname": "Beck",
        "email": "a.beck@test.example", "mitarbeitende": 10,
        "interesse": ["kauf"], "einwilligung": True,
    }
    assert app.lead_validate(vollstaendig) is None

    for feld in ("firma", "strasse", "hausnummer", "plz", "ort", "vorname", "nachname", "email"):
        unvollstaendig = {**vollstaendig, feld: ""}
        assert app.lead_validate(unvollstaendig) is not None, feld

    assert app.lead_validate({**vollstaendig, "einwilligung": False}) is not None
    assert app.lead_validate({**vollstaendig, "email": "keine-mail"}) is not None
    assert app.lead_validate({**vollstaendig, "plz": "1011"}) is not None
    assert app.lead_validate({**vollstaendig, "mitarbeitende": "viele"}) is not None
    assert app.lead_validate({**vollstaendig, "mitarbeitende": 0}) is not None

    # Dublettenerkennung: Rechtsform, Umlaute und Schreibweise duerfen keine
    # neue Firma erzeugen. Dieselbe Regel galt vorher im Workflow.
    assert app.lead_normalise("Müller & Co. GmbH") == app.lead_normalise("mueller co gmbh")
    assert app.lead_normalise("Hauptstraße 5") == app.lead_normalise("Hauptstr. 5")
    assert app.lead_normalise("Testwerk AG") == app.lead_normalise("testwerk")
    assert app.lead_normalise("Nordwerk GmbH") != app.lead_normalise("Suedwerk GmbH")

    # Der Standort-Endpunkt der Lead-Qualifizierung.
    assert '"/v1/accounts/sites"' in quelle
    assert hasattr(app, "handle_sites")

    workflow_pruefen()
    print("lead intake contract: PASS")


def workflow_pruefen() -> None:
    """Der Workflow schreibt ueber den Provider, nicht mehr in Google Sheets."""
    datei = ROOT / "backend/n8n/workflows/lead-intake.json"
    roh = json.loads(datei.read_text(encoding="utf-8"))
    workflow = roh[0] if isinstance(roh, list) else roh
    knoten = {n["name"]: n for n in workflow["nodes"]}

    assert not [n for n in workflow["nodes"] if "googleSheets" in n["type"]], (
        "Der Lead-Eingang darf nicht mehr in Google Sheets schreiben.")

    ziele = {n["name"]: n["parameters"].get("url", "")
             for n in workflow["nodes"] if n["type"].endswith("httpRequest")}
    assert ziele.get("Lead anlegen") == "http://local-provider:8090/v1/leads/intake"
    assert ziele.get("Standorte anlegen") == "http://local-provider:8090/v1/accounts/sites"

    # Die Antwort geht erst raus, wenn der Lead steht, und nennt die Kennungen.
    weiche = workflow["connections"]["Vertrag erfüllt?"]["main"]
    assert [z["node"] for z in weiche[0]] == ["Lead anlegen"]
    assert [z["node"] for z in weiche[1]] == ["Antwort 422"]
    antwort = knoten["Antwort 200"]["parameters"]["responseBody"]
    for feld in ("account_id", "kunde_id", "kontakt_id", "opportunity_id"):
        assert feld in antwort, feld

    # Kein Knoten darf auf einen entfernten Knoten zeigen.
    text = json.dumps(workflow, ensure_ascii=False)
    for entfallen in ("Opportunity vorbereiten", "Abgleich", "Accounts lesen",
                      "Positionszeilen", "Standortzeilen", "Standort anlegen"):
        assert "$('" + entfallen + "')" not in text, entfallen


if __name__ == "__main__":
    main()
