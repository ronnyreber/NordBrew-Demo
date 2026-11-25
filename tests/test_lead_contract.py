#!/usr/bin/env python3
"""Dependency-free smoke checks for the lead intake contract.

Prueft, dass Schema, Beispiele und Workflow zusammenpassen, und dass die
Auswahlwerte des Website-Formulars mit dem Vertrag uebereinstimmen.
"""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
schema_path = ROOT / "backend/n8n/contracts/lead-intake.v1.schema.json"
examples_path = ROOT / "backend/n8n/contracts/lead-intake.v1.examples.json"
workflow_path = ROOT / "backend/n8n/workflows/lead-intake.json"
website_helper = ROOT / "website/lib/recommendation.ts"

schema = json.loads(schema_path.read_text(encoding="utf-8"))
examples = json.loads(examples_path.read_text(encoding="utf-8"))
workflow = json.loads(workflow_path.read_text(encoding="utf-8"))
if isinstance(workflow, list):
    workflow = workflow[0]

anfrage_schema = schema["properties"]["anfrage"]
pflichtfelder = set(anfrage_schema["required"])
stufen = anfrage_schema["properties"]["mitarbeitende"]["enum"]
interessen = anfrage_schema["properties"]["interesse"]["items"]["enum"]

# 1. Schema selbst
assert schema["properties"]["version"]["const"] == "1"
assert set(schema["required"]) == {"version", "quelle", "eingegangenAm", "anfrage"}
assert schema["additionalProperties"] is False, "Unbekannte Felder muessen abgelehnt werden."
assert anfrage_schema["additionalProperties"] is False

# 2. Beispiele erfuellen das Schema in den Punkten, die ohne Validator pruefbar sind
for name, beispiel in examples.items():
    assert beispiel["version"] == "1", name
    assert beispiel["quelle"] == "website-formular", name
    anfrage = beispiel["anfrage"]
    fehlend = pflichtfelder - set(anfrage)
    assert not fehlend, f"{name}: Pflichtfelder fehlen: {sorted(fehlend)}"
    unbekannt = set(anfrage) - set(anfrage_schema["properties"])
    assert not unbekannt, f"{name}: unbekannte Felder: {sorted(unbekannt)}"
    assert anfrage["mitarbeitende"] in stufen, name
    assert anfrage["einwilligung"] is True, name
    assert re.fullmatch(r"[0-9]{5}", anfrage["plz"]), name
    for eintrag in anfrage.get("interesse", []):
        assert eintrag in interessen, f"{name}: unbekanntes Interesse {eintrag}"

# 3. Workflow setzt denselben Vertrag um
knoten = {node["name"]: node for node in workflow["nodes"]}
webhook = knoten["Anfrage empfangen"]
assert webhook["parameters"]["path"] == "nordbrew/lead/anfrage"
assert webhook["parameters"]["httpMethod"] == "POST"
assert webhook["parameters"]["responseMode"] == "responseNode"

pruefcode = knoten["Anfrage prüfen"]["parameters"]["jsCode"]
for feld in pflichtfelder:
    # Das Feld muss im Pruefcode vorkommen, als Eintrag der Pflichtliste oder als
    # eigene Pruefung wie anfrage.einwilligung !== true.
    assert f"'{feld}'" in pruefcode or f"anfrage.{feld}" in pruefcode, (
        f"Pflichtfeld {feld} wird im Workflow nicht geprueft."
    )
for stufe in stufen:
    assert f"'{stufe}'" in pruefcode, f"Stufe {stufe} fehlt in der Workflow-Pruefung."
for eintrag in interessen:
    assert f"'{eintrag}'" in pruefcode, f"Interesse {eintrag} fehlt in der Workflow-Pruefung."

# 4. Website und Vertrag kennen dieselben Auswahlwerte
if website_helper.exists():
    helper = website_helper.read_text(encoding="utf-8")
    website_stufen = set(re.findall(r'value:\s*"([^"]+)"', helper))
    assert website_stufen == set(stufen), (
        f"Website kennt {sorted(website_stufen)}, Vertrag kennt {sorted(stufen)}."
    )

print("lead intake contract: PASS")
