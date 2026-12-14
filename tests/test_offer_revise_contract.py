"""Static contract checks for the Discord offer-revision workflow."""

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
workflow = json.loads((ROOT / "backend/n8n/workflows/offer-revise.json").read_text())
names = {node["name"] for node in workflow["nodes"]}

assert workflow["active"] is False
webhook = next(node for node in workflow["nodes"] if node["name"] == "Offer Revise Webhook")
assert webhook["parameters"]["path"] == "nordbrew/offer-revise"
for required in (
    "Validate Revision Request",
    "Revision Input Valid?",
    "Respond Invalid Revision Request",
    "Load Revision Roles",
    "Load Revision Policies",
    "Load Current Offers",
    "Evaluate Offer Revision",
    "Revision Document kopieren",
    "Revision in Drive schreiben",
    "Revisions-PDF in Drive ablegen",
    "Revision in Angebote schreiben",
    "Load Current Offer Positions",
    "Revision in Angebotspositionen schreiben",
    "Audit Revision",
    "Discount Approval Required?",
    "Freigabeanforderung weitergeben",
):
    assert required in names, required

assert "request.discount" in next(node for node in workflow["nodes"] if node["name"] == "Validate Revision Request")["parameters"]["jsCode"]
evaluate = next(node for node in workflow["nodes"] if node["name"] == "Evaluate Offer Revision")["parameters"]["jsCode"]
assert "offers" in evaluate and "source_document_id" in evaluate and "approval_required" in evaluate
assert "nordbrew/offer-approval-required" in json.dumps(workflow)
assert "$env" not in json.dumps(workflow)
assert "nordbrew-offer-revise" in json.dumps(workflow)

print("offer revise contract: PASS")
