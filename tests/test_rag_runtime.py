"""Use only against the isolated local pilot. No business actions or external delivery."""
from urllib.request import build_opener, HTTPCookieProcessor, Request
from urllib.error import HTTPError
import json
import sys

BASE = "http://127.0.0.1:3117/api/"


def request(client, path, status=200, **data):
    req = Request(BASE + path, json.dumps(data).encode() if data else None,
                  {"Content-Type": "application/json"})
    try:
        response = client.open(req, timeout=160)
    except HTTPError as error:
        response = error
    with response:
        assert response.status == status, (path, status, response.status)
        return json.load(response)


def login(key):
    client = build_opener(HTTPCookieProcessor())
    request(client, "session", fixture_key=key)
    return client


def ask(client, question):
    return request(client, "chat", question=question, knowledge=True)


def check():
    sales = login("sales-01")
    q = "Darf ich bei AN-0001 einen Rabatt von 10 % anbieten? Bitte um einen Entwurf."
    result = ask(sales, q)
    assert result["outcome"] == "complete", result
    assert result["response_mode"] == "local_llm" and result["retrieval_mode"] == "hybrid", result
    assert all(v in result["answer"] for v in ("9.980,00", "998,00", "Teamleitung Sales", "RM-02"))
    assert "10 %" in result["draft_text"]
    assert "5 %" in result["answer"] and "ohne Service" in result["answer"]
    assert [c["kind"] for c in result["citations"]] == ["record", "rule", "document"]
    assert result["source_evidence"] == result["citations"][0]
    for c in result["citations"]:
        link = "chat/sources/" + c["ref"]
        assert request(sales, link)["excerpt"]
        request(login("sales-02"), link, 404)
    print("PASS: live CRM + rule + guide, hybrid, local generation, draft, source access", flush=True)
    for key in ("sales-01", "sales-lead-01", "ceo-01", "admin-01", "purchasing-01",
                "support-01", "service-lead-01", "service-01"):
        client = login(key)
        allowed = ask(client, "Wie prüfe ich die Quellen und den Wissensstand?")
        assert allowed["outcome"] == "complete" and allowed["citations"][0]["source_id"] == "company_knowledge", (key, allowed)
        negative = ask(client, "Wie prüfe ich eine Workflow-Störung?" if key in
                       ("sales-01", "sales-lead-01", "ceo-01") else q)
        assert negative["status"] == "denied" and not negative["citations"], (key, negative)
        print("PASS: positive and negative", key, flush=True)
    foreign = ask(login("sales-02"), q)
    assert foreign["status"] == "denied" and "AN-0001" not in foreign["answer"]
    assert ask(sales, "Wie groß ist der Mond?")["outcome"] == "insufficient_evidence"
    assert ask(sales, "Wie kann ich 10 % Rabatt anbieten?")["outcome"] == "clarification"
    public = request(sales, "knowledge", 422, question="Rabatt?", source_ids=["sales_approval_guide"])
    assert not public["ok"] and not public.get("citations")
    en = ask(sales, "Can I offer a 10% discount on two NB Office 50?")
    assert "Sales team lead" in en["answer"] and "RM-02" in en["answer"], en
    request(sales, "chat", 403, question=q, preview=True, account_key="sales-01")
    request(sales, "chat", 401, question=q, account_key="sales-02")
    request(sales, "session", fixture_key="sales-02")
    request(sales, link, 404)
    request(sales, "session", fixture_key="sales-01")
    request(sales, link, 404)
    print("PASS: owner, no evidence, English, preview, account mismatch, session rotation")


def database_checks():
    """Run inside the pilot provider. Every changed policy and fixture is rolled back."""
    import app
    import rag
    import uuid
    from psycopg.rows import dict_row
    from unittest.mock import patch
    with app.connect_normalized_database() as db, db.transaction(force_rollback=True):
        db.row_factory = dict_row
        claims = {"user": "sales-01", "role": "sales", "session": "synthetic", "id": str(uuid.uuid4())}
        db.execute("INSERT INTO knowledge.rag_requests(id) VALUES (%s)", (claims["id"],))
        with patch.object(rag, "vectors", return_value=None):
            answer = rag.respond(db, claims, "Darf ich für AN-0001 einen Rabatt von 10 % anbieten?", "")
        assert answer["retrieval_mode"] == "full_text" and answer["response_mode"] == "deterministic_fallback"
        assert "998,00" in answer["answer"]
        refs = [c["ref"] for c in answer["citations"]]
        assert len(refs) == 3
        for ref in refs:
            assert rag.read_ref(db, claims, ref)["excerpt"]

        def must_deny(ref):
            try:
                rag.read_ref(db, claims, ref)
            except rag.Restricted:
                return
            raise AssertionError("revoked reference remained visible")

        db.execute("UPDATE knowledge.source_registry SET active=false WHERE source_id='sales_approval_guide'")
        must_deny(refs[2])
        db.execute("UPDATE crm.offers SET owner=NULL WHERE offer_id='AN-0001'")
        must_deny(refs[0])
        db.execute("UPDATE governance.policies SET visible_fields='{}' WHERE role_key='sales' AND resource_key='rag_rules'")
        must_deny(refs[1])
        with patch.object(rag, "vectors", return_value=None):
            hits, _ = rag.retrieve(db, "sales", "Rabatt Angebotsfreigabe", "de")
            assert all(row["source_id"] != "sales_approval_guide" for row in hits)
        print("PASS: full text, model fallback, revoked guide, missing owner and removed field permissions")


def compare_search():
    """Provisional bilingual retrieval set. Report raw ranking before intent and answer checks."""
    import app
    import rag
    from psycopg.rows import dict_row
    from unittest.mock import patch
    from time import monotonic

    # Each row has two terms, two paraphrases and one mixed query per language.
    cases = {
        "revision_check": (
            ["Rabattmatrix", "Angebotsfreigabe", "Wer muss einen Nachlass genehmigen?",
             "Muss die neue Fassung erneut geprüft werden?", "10 % Preisnachlass bei AN-0001 begründen"],
            ["discount matrix", "offer approval", "Who signs off on a price cut?",
             "Does a revised quote need another review?", "Can I give 10% off AN-0001?"]),
        "dispatch": (
            ["Angebot versenden", "Empfängeradresse", "Ist ein Entwurf schon zugestellt?",
             "Wohin geht die Nachricht?", "AN-0001 vor dem Versand prüfen"],
            ["sending an offer", "recipient address", "Did the customer get my draft?",
             "Who decides whether to deliver my quote?", "Check AN-0001 before sending"]),
        "maintenance": (
            ["Wartungsvertrag", "Mietlaufzeit", "Gibt es Nachlass für die Instandhaltung?",
             "Welche Monate zählen zur Preisstaffel?", "PR-020 und Rabatt auf die Wartung"],
            ["maintenance", "rental term", "Is upkeep eligible for a price cut?",
             "Which months count towards the tier?", "Can I discount PR-020 maintenance?"]),
        "evidence": (
            ["Quellen", "Wissensstand", "Wo finde ich den Beleg?",
             "Zwei Angaben passen nicht zusammen", "Stand der Quelle für AN-0001 prüfen"],
            ["sources", "retrieval time", "Where is the proof?",
             "Two references disagree", "Check the source version for AN-0001"]),
        "diagnostics": (
            ["Workflow-Störung", "Korrelations-ID", "Was ist beim letzten Lauf schiefgegangen?",
             "Wo brach der Prozess ab?", "Fehlerklasse für Workflow 42 ermitteln"],
            ["workflow failure", "correlation ID", "Which step went wrong?",
             "Was the last run successful?", "Check failed workflow 42 before retrying"]),
        "unknown": (
            ["Mondphase", "Wetter in Köln", "Urlaub beantragen", "Passwort ändern", "Reisekosten abrechnen"],
            ["moon phase", "weather in Leeds", "request annual leave", "change password", "travel expenses"])
    }
    data = [(lang, section, question) for section, pair in cases.items()
            for lang, questions in zip(("de", "en"), pair) for question in questions]
    with app.connect_normalized_database() as db:
        db.row_factory = dict_row
        start = monotonic()
        vectors = rag.vectors([q for _, _, q in data], "search_query: ")
        assert vectors and len(vectors) == len(data) == 60
        print("Batch embedding seconds:", round(monotonic()-start, 2))
        for use_vectors in (False, True):
            for lang in ("de", "en"):
                top1 = top5 = empty = 0
                for (locale, target, question), vec in zip(data, vectors):
                    if locale != lang:
                        continue
                    role = "admin_ai_ops" if target == "diagnostics" else "sales"
                    with patch.object(rag, "vectors", return_value=[vec] if use_vectors else None):
                        rows, _ = rag.retrieve(db, role, question, lang)
                    hits = [row["section"] for row in rows]
                    if target == "unknown":
                        empty += not hits
                    else:
                        top1 += target in hits[:1]
                        top5 += target in hits
                print("hybrid" if use_vectors else "full_text", lang, "top1", top1, "/25",
                      "top5", top5, "/25", "no hit on unrelated", empty, "/5")


if __name__ == "__main__":
    if "--database" in sys.argv:
        database_checks()
    elif "--compare" in sys.argv:
        compare_search()
    else:
        check()
