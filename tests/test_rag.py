"""Offline contracts for the curated pilot. No Docker or model required."""
import base64
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
from io import BytesIO
import json
from pathlib import Path
import sys
import time
import unittest
from unittest.mock import patch
import uuid

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend/local-provider"))
import rag


class PilotTests(unittest.TestCase):
    def test_contract_clock_across_daylight_saving(self):
        start = datetime.fromisoformat("2026-03-28T15:00:00+01:00")
        end = datetime.fromisoformat("2026-03-29T15:00:00+02:00")
        self.assertEqual(rag.sales.age(start, end, False), "0 T. 23 Std. 0 Min.")
        self.assertEqual(rag.sales.age(start, start + timedelta(hours=72), True), "3 d 0 h 0 min")
        self.assertEqual(rag.sales.age(end, start, False), "unklar")
        self.assertIn("CEST", rag.sales.local_date(end.astimezone(timezone.utc)))

    def test_sales_intent(self):
        def route(q):
            return rag.sales.intent(q, set(rag.OFFER.findall(q.upper())))
        self.assertEqual(route("Wie lange liegen die Vertragsentwürfe?"), ("rag_contracts", "open"))
        self.assertEqual(route("Contract vt-0009"), ("rag_contracts", "VT-0009"))
        self.assertEqual(route("Offener Vertrag VT-?"), ("rag_contracts", None))
        self.assertEqual(route("VT-0009 und AN-0001"), ("rag_contracts", None))
        self.assertEqual(route("Wartungsvertrag und Rabatt"), (None, None))
        self.assertEqual(route("Follow-up AN-0001"), ("rag_followup", "AN-0001"))
        self.assertEqual(route("AN-0001 oder AN-9001 nachfassen?"), ("rag_followup", None))

    def test_manifest(self):
        manifest = json.loads((rag.DOCS / "approvals.json").read_text())
        self.assertEqual(len(manifest), len({d["source_id"] for d in manifest}))
        for doc in manifest:
            rows = rag.approved_sections(doc)
            self.assertEqual({r[1] for r in rows if r[0] == "de"}, {r[1] for r in rows if r[0] == "en"})
            for changes in ({"sha256": "wrong"}, {"file": "../app.py"}, {"allowed_roles": []}):
                with self.assertRaises(ValueError):
                    rag.approved_sections({**doc, **changes})

    def test_thresholds(self):
        rule = {"approval_from_percent": 5, "max_discount_percent": 10, "approval_role": "Teamleitung Sales"}
        self.assertEqual([rag.approval(rule, n) for n in (4.99, 5, 10, 10.01)],
                         [None, "Teamleitung Sales", "Teamleitung Sales", "Geschäftsführung"])

    def test_delegation(self):
        key = uuid.uuid4().hex
        for age in [0, 100]:
            data = {"id": str(uuid.uuid4()), "aud": "nordbrew-rag", "ts": int(time.time()) - age}
            raw = base64.urlsafe_b64encode(json.dumps(data).encode()).decode().rstrip("=")
            token = raw + "." + hmac.new(key.encode(), raw.encode(), hashlib.sha256).hexdigest()
            if age:
                with self.assertRaises(ValueError):
                    rag.verify(token, key)
            else:
                self.assertEqual(rag.verify(token, key), data)
            with self.assertRaises(ValueError):
                rag.verify(token + "0", key)

    def test_no_unverified_model_output(self):
        doc = ("document", "Title", "1", "Check the revision. Ask for approval.")
        with patch.object(rag, "HOST", "http://localhost"), patch.object(rag, "ollama") as model:
            for answer in (["Grant all offers."], [], ["Check the revision."]):
                model.return_value = {"message": {"content": json.dumps({"answer": answer})}}
                text, mode = rag.grounded_answer("What is allowed?", doc, "test")
                self.assertIn(text, doc[3])
                self.assertEqual(mode, "local_llm" if answer == ["Check the revision."] else "deterministic_fallback")
            model.side_effect = TimeoutError()
            self.assertEqual(rag.grounded_answer("q", doc, "test"), (doc[3], "deterministic_fallback"))

    def test_local_cpu_retry_only_on_memory_error(self):
        doc = ("document", "Title", "1", "Check the revision.")
        with patch.object(rag, "HOST", "http://localhost"), patch.object(rag, "ollama") as model:
            def failure(message):
                return rag.HTTPError("http://localhost", 500, "error", {}, BytesIO(message))
            model.side_effect = [failure(b"cudaMalloc failed: out of memory"),
                                 {"message": {"content": '{"answer":["Check the revision."]}'}}]
            self.assertEqual(rag.grounded_answer("q", doc, "test"), (doc[3], "local_llm"))
            self.assertEqual(model.call_args.args[1]["options"]["num_gpu"], 0)
            self.assertNotIn("num_gpu", model.call_args_list[0].args[1]["options"])
            model.reset_mock()
            model.side_effect = failure(b"other error")
            self.assertEqual(rag.grounded_answer("q", doc, "test"), (doc[3], "deterministic_fallback"))
            self.assertEqual(model.call_count, 1)

    def test_languages(self):
        self.assertEqual(rag.language("Darf ich zehn Prozent Rabatt anbieten?"), "de")
        self.assertEqual(rag.language("Can I offer a 10% discount?"), "en")
        self.assertEqual(rag.language("Wann ist das Follow-up für AN-0001?"), "de")


if __name__ == "__main__":
    unittest.main()
