#!/usr/bin/env python3
"""Contract of the /v1/leads/intake endpoint.

Checks without a database whatever can be checked statically: that the
endpoint is wired up, that the required fields of lead-intake.v3 are rejected
when missing, and that the duplicate rule normalises the way the workflow used
to. The writing itself needs Postgres and runs in the acceptance test.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend" / "local-provider"))
import app  # noqa: E402


def main() -> None:
    source = (ROOT / "backend/local-provider/app.py").read_text(encoding="utf-8")

    # The endpoint hangs in the router and has a handler.
    assert '"/v1/leads/intake"' in source
    assert hasattr(app, "handle_lead")

    # Number assignment and inserts must be protected against concurrent
    # requests, otherwise two leads get the same number.
    assert "pg_advisory_xact_lock" in source

    # Written to crm.*, no longer to Google Sheets.
    for table in ("crm.accounts", "crm.contacts",
                  "crm.opportunities", "crm.opportunity_positions"):
        assert table in source, table

    # A new site from the form is its own main site.
    assert "parent_account_id" in source
    assert hasattr(app, "lead_next_customer_id")

    # The four interests of the form have columns of their own.
    for column in ("purchase_interest", "rental_interest", "beans_interest",
                   "service_contract_interest"):
        assert column in source, column

    # Required fields per lead-intake.v3.
    complete = {
        "company": "Testfirma GmbH", "street": "Teststrasse", "houseNumber": "1",
        "postalCode": "10119", "city": "Berlin", "firstName": "Anna",
        "lastName": "Beck", "email": "a.beck@test.example", "employees": 10,
        "consent": True,
    }
    assert app.lead_validate(complete) is None

    for field in ("company", "street", "houseNumber", "postalCode", "city",
                  "firstName", "lastName", "email"):
        incomplete = {k: v for k, v in complete.items() if k != field}
        assert app.lead_validate(incomplete) is not None, field

    assert app.lead_validate({**complete, "consent": False}) is not None
    assert app.lead_validate({**complete, "email": "keine-mail"}) is not None
    assert app.lead_validate({**complete, "postalCode": "1011"}) is not None
    assert app.lead_validate({**complete, "employees": "viele"}) is not None
    assert app.lead_validate({**complete, "employees": 0}) is not None

    # Duplicate detection: legal form, umlauts and spelling must not create a
    # new company. The same rule applied in the workflow before.
    assert app.lead_normalise("Müller & Co. GmbH") == app.lead_normalise("mueller co gmbh")
    assert app.lead_normalise("Hauptstraße 5") == app.lead_normalise("Hauptstr. 5")
    assert app.lead_normalise("Testwerk AG") == app.lead_normalise("testwerk")
    assert app.lead_normalise("Nordwerk GmbH") != app.lead_normalise("Suedwerk GmbH")

    # The sites endpoint of lead qualification.
    assert '"/v1/accounts/sites"' in source
    assert hasattr(app, "handle_sites")

    check_workflow()
    check_language(source)
    print("lead intake contract: PASS")


def check_workflow() -> None:
    """The workflow writes through the provider, no longer to Google Sheets."""
    path = ROOT / "backend/n8n/workflows/lead-intake.json"
    raw = json.loads(path.read_text(encoding="utf-8"))
    workflow = raw[0] if isinstance(raw, list) else raw
    nodes = {n["name"]: n for n in workflow["nodes"]}

    assert not [n for n in workflow["nodes"] if "googleSheets" in n["type"]]
    targets = {n["name"]: n["parameters"].get("url", "")
               for n in workflow["nodes"] if n["type"].endswith("httpRequest")}
    assert targets.get("Create Lead") == "http://local-provider:8090/v1/leads/intake"
    assert targets.get("Create Sites") == "http://local-provider:8090/v1/accounts/sites"

    branch = workflow["connections"]["Contract Met?"]["main"]
    assert [t["node"] for t in branch[0]] == ["Create Lead"]
    assert [t["node"] for t in branch[1]] == ["Respond 422"]
    answer = nodes["Respond 200"]["parameters"]["responseBody"]
    for field in ("account_id", "customer_id", "contact_id", "opportunity_id"):
        assert field in answer, field

    text = json.dumps(workflow, ensure_ascii=False)
    for gone in ("Opportunity vorbereiten", "Abgleich", "Accounts lesen",
                 "Positionszeilen", "Standortzeilen", "Standort anlegen"):
        assert "$('" + gone + "')" not in text, gone

    # Every node reference must name a node that exists. A reference to a
    # removed node only fails at runtime, after everything was written.
    known = set(nodes)
    for reference in set(re.findall(r"\$\('([^']+)'\)", text)):
        assert reference in known, f"Reference to unknown node: {reference}"

    # The intake log columns are English since 10 December 2026.
    for old in ("anfrage_id", "kontakt_id", "'empfangen'", "'verarbeitet'"):
        assert old not in text, old


def check_language(source: str) -> None:
    """The backend of the lead path is English, see constitutions 8.1.

    Only the identifiers are checked. German output texts are allowed: the
    Discord messages go to German-speaking sales staff, and the prompt of the
    lead qualification reads German websites.
    """
    for german in ("def lead_pruefen", "interessen =", "kopfzahl =", "standorte =",
                   "eltern =", "angelegt =", "bezeichnung =", "heute ="):
        assert german not in source, german

    workflow = json.loads(
        (ROOT / "backend/n8n/workflows/lead-intake.json").read_text(encoding="utf-8"))
    workflow = workflow[0] if isinstance(workflow, list) else workflow
    for node in workflow["nodes"]:
        assert not any(c in node["name"] for c in "äöüßÄÖÜ"), node["name"]


if __name__ == "__main__":
    main()
