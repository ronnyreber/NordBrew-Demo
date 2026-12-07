#!/usr/bin/env python3
"""Dependency-free smoke checks for the lead intake contract.

Prueft, dass Schema, Beispiele und Workflow zusammenpassen, dass die
Mitarbeiterzahl ueberall als Zahl behandelt wird und dass die Spannen des
Produktkatalogs die Zahl luecken- und ueberschneidungsfrei abdecken.
"""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
schema_path = ROOT / "backend/n8n/contracts/lead-intake.v2.schema.json"
examples_path = ROOT / "backend/n8n/contracts/lead-intake.v2.examples.json"
workflow_path = ROOT / "backend/n8n/workflows/lead-intake.json"
website_helper = ROOT / "website/lib/recommendation.ts"
products_path = ROOT / "website/data/products.json"

schema = json.loads(schema_path.read_text(encoding="utf-8"))
examples = json.loads(examples_path.read_text(encoding="utf-8"))
workflow = json.loads(workflow_path.read_text(encoding="utf-8"))
if isinstance(workflow, list):
    workflow = workflow[0]
products = json.loads(products_path.read_text(encoding="utf-8"))

anfrage_schema = schema["properties"]["anfrage"]
pflichtfelder = set(anfrage_schema["required"])
headcount_schema = anfrage_schema["properties"]["mitarbeitende"]
interessen = anfrage_schema["properties"]["interesse"]["items"]["enum"]

# 1. Schema selbst
assert schema["properties"]["version"]["const"] == "2"
assert set(schema["required"]) == {"version", "quelle", "eingegangenAm", "anfrage"}
assert schema["additionalProperties"] is False, "Unbekannte Felder muessen abgelehnt werden."
assert anfrage_schema["additionalProperties"] is False
assert headcount_schema["type"] == "integer", "Die Mitarbeiterzahl ist eine Zahl, keine Stufe."
assert headcount_schema["minimum"] >= 1
assert "webseite" in anfrage_schema["properties"]
assert "webseite" not in pflichtfelder, "Die Website ist eine freiwillige Angabe."

# 2. Beispiele erfuellen das Schema in den Punkten, die ohne Validator pruefbar sind
for name, beispiel in examples.items():
    assert beispiel["version"] == "2", name
    assert beispiel["quelle"] == "website-formular", name
    anfrage = beispiel["anfrage"]
    fehlend = pflichtfelder - set(anfrage)
    assert not fehlend, f"{name}: Pflichtfelder fehlen: {sorted(fehlend)}"
    unbekannt = set(anfrage) - set(anfrage_schema["properties"])
    assert not unbekannt, f"{name}: unbekannte Felder: {sorted(unbekannt)}"
    kopf = anfrage["mitarbeitende"]
    assert isinstance(kopf, int) and not isinstance(kopf, bool), f"{name}: Zahl erwartet"
    assert headcount_schema["minimum"] <= kopf <= headcount_schema["maximum"], name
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
assert "lead-intake.v2" in pruefcode, "Der Workflow muss den Vertrag v2 nennen."
for feld in pflichtfelder - {"mitarbeitende"}:
    # Das Feld muss im Pruefcode vorkommen, als Eintrag der Pflichtliste oder als
    # eigene Pruefung wie anfrage.einwilligung !== true.
    assert f"'{feld}'" in pruefcode or f"anfrage.{feld}" in pruefcode, (
        f"Pflichtfeld {feld} wird im Workflow nicht geprueft."
    )
assert "Number.isInteger" in pruefcode, "Die Mitarbeiterzahl muss als Ganzzahl geprueft werden."
assert str(headcount_schema["maximum"]) in pruefcode, "Die Obergrenze fehlt im Workflow."
for eintrag in interessen:
    assert f"'{eintrag}'" in pruefcode, f"Interesse {eintrag} fehlt in der Workflow-Pruefung."

# 4. Website kennt keine Stufen mehr und prueft dieselben Grenzen
if website_helper.exists():
    helper = website_helper.read_text(encoding="utf-8")
    assert "employeeTiers" not in helper, "Die Stufenliste ist mit v2 entfallen."
    grenzen = re.search(r"headcountLimits\s*=\s*\{\s*min:\s*(\d+),\s*max:\s*(\d+)", helper)
    assert grenzen, "headcountLimits fehlt im Website-Helper."
    assert int(grenzen.group(1)) == headcount_schema["minimum"]
    assert int(grenzen.group(2)) == headcount_schema["maximum"]

# 5. Die Produktspannen decken jede Zahl genau einmal ab
spannen = sorted(
    ((machine["peopleFrom"], machine["peopleTo"], machine["productId"]) for machine in products["machines"]),
)
for von, bis, produkt in spannen:
    assert von <= bis, f"{produkt}: Spanne ist verdreht."
assert spannen[0][0] == headcount_schema["minimum"], (
    "Die kleinste Maschine muss bei der untersten erlaubten Zahl anfangen."
)
for (_, bis, produkt), (von, _, naechste) in zip(spannen, spannen[1:]):
    assert von == bis + 1, f"Luecke oder Ueberschneidung zwischen {produkt} und {naechste}."

print("lead intake contract: PASS")
