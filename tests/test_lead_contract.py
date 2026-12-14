#!/usr/bin/env python3
"""Dependency-free smoke checks for the lead intake contract.

Checks that schema, examples and workflow fit together, that the headcount is
treated as a number everywhere, and that the ranges of the product catalogue
cover that number without gaps or overlaps.
"""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
schema_path = ROOT / "backend/n8n/contracts/lead-intake.v3.schema.json"
examples_path = ROOT / "backend/n8n/contracts/lead-intake.v3.examples.json"
workflow_path = ROOT / "backend/n8n/workflows/lead-intake.json"
website_helper = ROOT / "website/lib/recommendation.ts"
products_path = ROOT / "website/data/products.json"
provider_path = ROOT / "backend/local-provider/app.py"

schema = json.loads(schema_path.read_text(encoding="utf-8"))
examples = json.loads(examples_path.read_text(encoding="utf-8"))
workflow = json.loads(workflow_path.read_text(encoding="utf-8"))
if isinstance(workflow, list):
    workflow = workflow[0]
products = json.loads(products_path.read_text(encoding="utf-8"))
provider = provider_path.read_text(encoding="utf-8")

request_schema = schema["properties"]["request"]
required_fields = set(request_schema["required"])
headcount_schema = request_schema["properties"]["employees"]
interests = request_schema["properties"]["interests"]["items"]["enum"]

# 1. The schema itself
assert schema["properties"]["version"]["const"] == "3"
assert set(schema["required"]) == {"version", "source", "receivedAt", "request"}
assert schema["additionalProperties"] is False, "Unknown fields must be rejected."
assert request_schema["additionalProperties"] is False
assert headcount_schema["type"] == "integer", "The headcount is a number, not a tier."
assert headcount_schema["minimum"] >= 1
assert "website" in request_schema["properties"]
assert "website" not in required_fields, "The website is optional."

# 2. The examples satisfy the schema in every point checkable without a validator
for name, example in examples.items():
    assert example["version"] == "3", name
    assert example["source"] == "website-form", name
    request = example["request"]
    missing = required_fields - set(request)
    assert not missing, f"{name}: required fields missing: {sorted(missing)}"
    unknown = set(request) - set(request_schema["properties"])
    assert not unknown, f"{name}: unknown fields: {sorted(unknown)}"
    headcount = request["employees"]
    assert isinstance(headcount, int) and not isinstance(headcount, bool), f"{name}: number expected"
    assert headcount_schema["minimum"] <= headcount <= headcount_schema["maximum"], name
    assert request["consent"] is True, name
    assert re.fullmatch(r"[0-9]{5}", request["postalCode"]), name
    for entry in request.get("interests", []):
        assert entry in interests, f"{name}: unknown interest {entry}"

# 3. The workflow implements the same contract
nodes = {node["name"]: node for node in workflow["nodes"]}
webhook = nodes["Receive Request"]
assert webhook["parameters"]["path"] == "nordbrew/lead/request"
assert webhook["parameters"]["httpMethod"] == "POST"
assert webhook["parameters"]["responseMode"] == "responseNode"

check_code = nodes["Validate Request"]["parameters"]["jsCode"]
assert "lead-intake.v3" in check_code, "The workflow must name contract v3."
for field in required_fields - {"employees"}:
    # The field must appear in the check code, either as an entry of the
    # required list or as a check of its own like request.consent !== true.
    assert f"'{field}'" in check_code or f"request.{field}" in check_code, (
        f"Required field {field} is not checked in the workflow."
    )
assert "Number.isInteger" in check_code, "The headcount must be checked as an integer."
assert str(headcount_schema["maximum"]) in check_code, "The upper limit is missing in the workflow."
for entry in interests:
    assert f"'{entry}'" in check_code, f"Interest {entry} is missing from the workflow check."

# 4. The website knows no tiers any more and checks the same limits
if website_helper.exists():
    helper = website_helper.read_text(encoding="utf-8")
    assert "employeeTiers" not in helper, "The tier list went away with v2."
    limits = re.search(r"headcountLimits\s*=\s*\{\s*min:\s*(\d+),\s*max:\s*(\d+)", helper)
    assert limits, "headcountLimits is missing from the website helper."
    assert int(limits.group(1)) == headcount_schema["minimum"]
    assert int(limits.group(2)) == headcount_schema["maximum"]

# 5. The product ranges cover every number exactly once
ranges = sorted(
    ((machine["peopleFrom"], machine["peopleTo"], machine["productId"]) for machine in products["machines"]),
)
for low, high, product in ranges:
    assert low <= high, f"{product}: the range is reversed."
assert ranges[0][0] == headcount_schema["minimum"], (
    "The smallest machine must start at the lowest allowed number."
)
for (_, high, product), (low, _, following) in zip(ranges, ranges[1:]):
    assert low == high + 1, f"Gap or overlap between {product} and {following}."

# 6. The self-contained provider audits the created CRM graph, including the
# positions derived from the product catalogue.
assert "local-provider-lead-intake" in provider
assert "governance.audit_events" in provider
assert '"opportunity_id", "owner", "positions"' in provider
assert "lead_correlation_id" in provider

print("lead intake contract: PASS")
