#!/usr/bin/env python3
"""Check repository-owned templates and assets without reading local secrets."""
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def check_repository():
    paths = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT).decode().split("\0")
    for path in filter(None, paths):
        file = ROOT / path
        if not file.is_file():
            continue
        assert not path.startswith("secrets/") or path == "secrets/README.md", "Private file tracked under secrets/"
        assert not file.name.startswith(".env") or file.name == ".env.example", "Local environment tracked"
        if file.suffix not in {".json", ".sql", ".md", ".py", ".sh", ".tsx", ".ts", ".yml", ".example"}:
            continue
        data = file.read_text(encoding="utf-8-sig")
        for rule in (r"\b[\w.+-]+@gmail\.com\b", r"\.iam\.gserviceaccount\.com\b",
                     r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----",
                     r"https://(?:docs|drive)\.google\.com/(?:\w+/)*[\w-]{25,}",
                     r"\b\d{17,20}\b", r"\b\w+_dev_only\b"):
            assert not re.search(rule, data, re.I), f"Check sensitive identifier in {path}"
    assert (ROOT / ".dockerignore").is_file()


def check_demo_env_template():
    lines = (ROOT / ".env.example").read_text(encoding="utf-8").splitlines()
    entries = [line for line in lines if line.strip() and not line.lstrip().startswith("#")]
    settings = dict(line.split("=", 1) for line in entries)
    assert len(entries) == len(settings), "Duplicate demo environment setting"
    assert set(settings) == {
        "POSTGRES_DB", "POSTGRES_USER", "POSTGRES_PASSWORD", "POSTGRES_PORT",
        "N8N_HOST_PORT", "N8N_IMAGE", "N8N_ENCRYPTION_KEY", "N8N_MCP_ACCESS_ENABLED",
    }, "Keep optional integrations and Compose defaults out of the demo template"
    assert settings["POSTGRES_PASSWORD"] == settings["N8N_ENCRYPTION_KEY"] == ""
    assert settings["N8N_MCP_ACCESS_ENABLED"] == "false"


def check_workflow_exports():
    for path in (ROOT / "backend/n8n/workflows").glob("*.json"):
        data = json.loads(path.read_text(encoding="utf-8-sig"))
        for workflow in data if isinstance(data, list) else [data]:
            assert not workflow.get("shared") and not workflow.get("pinData"), path.name
            for node in workflow["nodes"]:
                for key, cred in node.get("credentials", {}).items():
                    assert set(cred) <= {"id", "name"}, path.name
                    if key == "postgres":
                        assert cred["id"] == "nordbrew-postgres", path.name
                    else:
                        assert not workflow.get("active"), path.name
                        assert cred["id"] in {"demo-" + key, "nordbrew-discord-adapter"}, path.name


def check_synthetic_snapshot():
    sales = json.loads((ROOT / "backend/local-provider/data/google-snapshot-sales.json").read_text(encoding="utf-8"))
    for offer in sales["offers"]:
        for key in ("dokument_link", "pdf_link"):
            assert not offer.get(key) or offer[key].startswith("/v1/documents/"), key
    assert all(not c.get("email") or c["email"].endswith(".example") for c in sales["contacts"])


if __name__ == "__main__":
    check_repository()
    check_demo_env_template()
    check_workflow_exports()
    check_synthetic_snapshot()
    print("repository hygiene: PASS")
