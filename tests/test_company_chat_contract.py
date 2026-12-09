#!/usr/bin/env python3
"""Static checks for the channel-neutral Company Chat envelope and Discord adapter."""

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
schema = json.loads((ROOT / "backend/n8n/contracts/company-chat.v1.schema.json").read_text())
examples = json.loads((ROOT / "backend/n8n/contracts/company-chat.v1.examples.json").read_text())
adapter = (ROOT / "backend/discord/src/index.js").read_text()
compose = (ROOT / "docker-compose.yml").read_text()

assert schema["properties"]["version"]["const"] == "1"
assert set(schema["required"]) == {"version", "source", "principal", "conversation", "request"}
assert schema["properties"]["request"]["properties"]["intent"]["enum"] == ["ask", "revise", "approve", "reject"]
assert schema["properties"]["request"]["properties"]["discount"]["type"] == ["number", "null"]
assert schema["properties"]["request"]["properties"]["discount"]["maximum"] == 100
assert "query_type" in schema["properties"]["request"]["properties"]
assert "source_ids" in schema["properties"]["request"]["properties"]

for name, example in examples.items():
    assert example["version"] == "1", name
    assert example["source"] == "discord", name
    assert example["principal"]["provider"] == "discord", name
    assert example["principal"]["role_ids"], name
    assert example["conversation"]["conversation_id"], name
    assert example["request"]["intent"] in {"ask", "revise", "approve", "reject"}, name
    discount = example["request"].get("discount")
    assert discount is None or 0 <= discount <= 100, name

assert examples["revise_with_discount"]["request"]["discount"] == 8

for command in ("nb-ask", "nb-revise", "nb-approve", "nb-reject", "commands"):
    assert f'.setName("{command}")' in adapter, command
assert "principalFromInteraction" in adapter
assert "roleIdsFromInteraction" in adapter
assert "source" in adapter and "principal" in adapter
assert "renderCommands" in adapter
assert "ephemeral: true" in adapter
assert 'intent: isApprove ? "approve" : interaction.commandName === "nb-reject" ? "reject" : "revise"' in adapter
assert 'option.setName("discount")' in adapter
assert 'interaction.options.getNumber("discount")' in adapter
assert "offerReviseUrl" in adapter
assert "Antwort war kein JSON" in adapter
assert "N8N_CHAT_URL" in compose
assert "N8N_SALES_URL" in compose
assert "N8N_OFFER_REVISE_URL" in compose
assert "DISCORD_PUBLIC_CHAT_ENABLED" in compose
assert "DISCORD_PUBLIC_CHAT_CHANNEL_IDS" in compose
assert "DISCORD_PUBLIC_CHAT_ROLE_IDS" in compose
assert "x-nordbrew-adapter-secret" in adapter
assert "messageCreate" in adapter
assert "MessageContent" in adapter
assert "product_catalog" in adapter
assert "publicChatChannelIds" in adapter
assert "publicChatRoleIds" in adapter
assert "publicSensitiveQuestionPattern" in adapter
assert "geschützte Vorgänge" in adapter

print("company chat contract: PASS")
