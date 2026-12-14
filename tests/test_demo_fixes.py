#!/usr/bin/env python3
"""Offline regressions for the Docker demo, with synthetic records only."""
import io
import json
import sys
import tempfile
import zipfile
from decimal import Decimal
from pathlib import Path
from unittest.mock import patch
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend/local-provider"))
import app  # noqa: E402


def test_catalog_isolation():
    public = dict(source="website-public", source_ids=["product_catalog"])
    with patch.object(app, "answer_catalog", return_value=("OK", [])), \
            patch.object(app, "call_local_llm", side_effect=AssertionError), \
            patch.object(app, "fixture_records", side_effect=AssertionError):
        assert app.query(dict(public, question="Welche Maschine?"))["answer"] == "OK"
        for question in ("Offene Angebote?", "Welche Verträge?", "My customers?", "Open tickets?"):
            assert app.query(dict(public, question=question))["status"] == "denied"


def test_open_records():
    records = {
        "offers": [{"reference": "A", "revision": 1}, {"reference": "A", "revision": 2},
                   {"reference": "B", "status": "Abgelehnt"}, {"reference": "C"}],
        "contracts": [{"offer_id": "C", "reference": "V", "status": "Unterzeichnet"}],
        "opportunities": [{"opportunity_id": "X", "status": "gewonnen"}, {"opportunity_id": "Y"}],
    }
    principal = {"fixture_user": "sales-lead-01", "role_key": "teamlead_sales"}
    with patch.object(app, "normalized_rows", return_value=[]), patch.object(app, "fixture_records", side_effect=AssertionError):
        empty = app.query({"question": "Welche Angebote sind offen?", "principal": principal})
        assert empty["records"] == [] and empty["source_evidence"]["version"] == "live-crm"
    with patch.object(app, "normalized_rows", return_value=None), \
            patch.object(app, "fixture_records", return_value=records), \
            patch.object(app, "call_local_llm", side_effect=AssertionError):
        for name, expected in [("Angebote", [records["offers"][1]]), ("Verträge", []),
                               ("Opportunities", [records["opportunities"][1]])]:
            result = app.query({"question": f"Welche {name} sind offen?", "principal": principal})
            assert result["records"] == expected, result


def test_model_selection():
    def reply(request, **_):
        if isinstance(request, str):
            result = {"models": [{"name": "remote:cloud"}, {"name": "embedding"}, {"name": "chat"}]}
        else:
            model = json.loads(request.data)["model"]
            assert model != "remote:cloud"
            result = {"capabilities": ["completion" if model == "chat" else "embedding"]}
        return io.BytesIO(json.dumps(result).encode())

    with patch.object(app, "OLLAMA_URL", "http://local.invalid"), patch.object(app, "urlopen", reply):
        assert app.discover_local_model() == ("chat", "available")
        with patch.object(app, "urlopen", return_value=io.BytesIO(b'{"models":[]}')):
            assert app.discover_local_model() == ("", "missing")
        with patch.object(app, "urlopen", side_effect=OSError):
            assert app.discover_local_model() == ("", "unavailable")


def test_documents():
    class Template:
        def execute(self, *_):
            pass

        def fetchone(self):
            return {"content_html": "<p>{{count}}</p><tr><td>{{pos_nr}}</td><td>{{pos_name}}</td></tr>"}

    values = {"count": 0, "items": [{"pos_nr": n, "pos_name": "A & B <Test>"} for n in range(120)]}
    result = app.render_template_text(Template(), "contract", values, "")
    assert result.startswith("0\n0 | A & B <Test>") and result.endswith("119 | A & B <Test>")
    with tempfile.TemporaryDirectory() as tmp:
        pdf = Path(tmp) / "contract.pdf"
        app.write_pdf(pdf, "Vertrag", result + "\nUnterschrift")
        data = pdf.read_bytes()
        assert data.count(b"/Type /Page ") == 3 and b"Unterschrift" in data
        assert data[int(data.split(b"startxref\n")[1].splitlines()[0]):].startswith(b"xref")
        doc = pdf.with_suffix(".docx")
        app.write_docx(doc, "Vertrag", result)
        with zipfile.ZipFile(doc) as archive:
            ElementTree.fromstring(archive.read("_rels/.rels"))
            root = ElementTree.fromstring(archive.read("word/document.xml"))
            assert "119 | A & B <Test>" in "".join(root.itertext())


def test_local_provider_drops_privileges_after_volume_repair():
    dockerfile = (ROOT / "backend/local-provider/Dockerfile").read_text()
    volume_init = (ROOT / "backend/local-provider/volume-init.py").read_text()
    compose = (ROOT / "docker-compose.yml").read_text()
    assert 'COPY backend/local-provider/volume-init.py /app/volume-init.py' in dockerfile
    assert 'USER app' in dockerfile
    assert 'CMD ["python", "/app/app.py"]' in dockerfile
    assert 'os.chown(os.path.join(root, name), account.pw_uid, account.pw_gid, follow_symlinks=False)' in volume_init
    assert 'local-data-init:' in compose
    assert 'condition: service_completed_successfully' in compose
    assert 'user: "0:0"' in compose


if __name__ == "__main__":
    assert [app.discounted_net(Decimal(6394), Decimal(n)) for n in (0, 10, 2)] == [
        Decimal("6394.00"), Decimal("5754.60"), Decimal("6266.12")]
    test_catalog_isolation()
    test_open_records()
    test_model_selection()
    test_documents()
    print("demo regressions: PASS")
