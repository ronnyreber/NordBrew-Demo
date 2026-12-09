#!/usr/bin/env python3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
source = (ROOT / "backend/mattermost/src/index.js").read_text()
assert "/hooks/nb-ask" in source
assert "company-chat-local" in source
assert "role_key" in source
print("mattermost adapter contract: PASS")
