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


def sales_checks():
    sales = login("sales-01")
    lead = login("sales-lead-01")
    # No knowledge flag. These questions must automatically use the protected route.
    for client, question, expected, source in (
        (sales, "Wie ist der Vertragsstatus von VT-0009?", ("VT-0009", "aktiv", "Wartungsvertrag"), "rag_contracts"),
        (lead, "What is the status of contract VT-0009?", ("Service package", "VT-0009", "active"), "rag_contracts"),
        (sales, "Wie lange liegen meine offenen Vertragsentwürfe schon vor?", ("Offene Vertragsentwürfe",), "rag_contracts"),
        (sales, "Wann kann ich bei AN-0001 nachfassen?", ("Kein Versand belegt", "E-Mail", "Gültig bis"), "rag_followup"),
        (sales, "Can I follow up on AN-9001?", ("No recorded send", "email", "Valid through"), "rag_followup"),
    ):
        result = request(client, "chat", question=question)
        assert result["outcome"] == "complete" and result["response_mode"] == "local_rule", result
        assert all(value in result["answer"] for value in expected) and not result.get("draft_text"), result
        assert [c["source_id"] for c in result["citations"]] == [source, "sales_process_guide"]
        for citation in result["citations"]:
            link = "chat/sources/" + citation["ref"]
            assert request(client, link)["excerpt"] in result["answer"]
            request(login("sales-02"), link, 404)
        print("PASS:", question, result["retrieval_mode"], flush=True)
    for client, question in (
        (sales, "Vertragsstatus VT-0002?"), (sales, "AN-0002 nachfassen?"),
        (lead, "Wiedervorlage AN-0001?"), (login("ceo-01"), "Vertrag VT-0009?"),
        (login("service-01"), "Open contract drafts?"),
    ):
        result = request(client, "chat", question=question)
        assert result["status"] == "denied" and not result["citations"], result
    for question in ("Wann nachfassen?", "Verträge VT-0009 und VT-0002?", "Vertragsstatus?"):
        assert request(sales, "chat", question=question)["outcome"] == "clarification"
    print("PASS: role, ownership, cross-session references and clarification", flush=True)


def work_checks():
    sales = login("sales-01")
    for q, title in (("Welche Aufgaben sind für mich offen?", "Offene Aufgaben"),
                     ("Show overdue tasks", "Overdue tasks"),
                     ("Was liegt in meinem Posteingang?", "Zugeordnete Eingänge"),
                     ("What is in my inbox?", "Assigned mail")):
        result = request(sales, "chat", question=q)
        assert title in result["answer"] and result["outcome"] == "complete", result
        assert len(result["citations"]) == 2 and result["citations"][1]["source_id"] == "work_guide"
        assert not result.get("draft_text")
    suggestion = request(sales, "chat", question="Formuliere eine Aufgabe für AC-0001")
    assert "Ansprechpartner prüfen" in suggestion["draft_text"] and "Keine Aufgabe angelegt" in suggestion["answer"]
    assert request(login("sales-02"), "chat", question="Aufgabe für AC-0001")["status"] == "denied"
    assert request(login("admin-01"), "chat", question="Posteingang prüfen")["status"] == "denied"
    assert request(sales, "chat", question="EM-1 und EM-2")["outcome"] == "clarification"
    print("PASS: tasks and inbox, English, German, account draft and wrong owner", flush=True)


def check():
    work_checks()
    sales_checks()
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

        def query(question):
            with patch.object(rag, "vectors", return_value=None):
                return rag.respond(db, claims, question, "")

        with db.transaction(force_rollback=True):
            def insert_due(account, recipient):
                return db.execute("""INSERT INTO governance.due_items
                    (due_at,entity,entity_id,kind,stage,recipient_kind,recipient_key,correlation_id)
                    VALUES (now()-interval '1 hour','accounts',%s,'approval_pending',89,'account_owner',%s,
                            gen_random_uuid()) RETURNING due_id""", (account, recipient)).fetchone()["due_id"]
            own = insert_due("AC-0001", "AC-0001")
            other = insert_due("AC-0003", "AC-0003")
            listing = query("Überfällige Aufgaben")["answer"]
            assert f"AU-{own} ·" in listing and f"AU-{other} ·" not in listing and "sales-01" in listing, listing
            ref = query(f"Aufgabe AU-{own}")["citations"][0]["ref"]
            db.execute("UPDATE governance.due_items SET resolved_at=now() WHERE due_id=%s", (own,))
            must_deny(ref)
            assert f"AU-{own} ·" not in query("Meine Aufgaben")["answer"]
        with db.transaction(force_rollback=True):
            mail = db.execute("""INSERT INTO intake.email_triage
                (mailbox,message_id,thread_id,sender_email,category,confidence,account_id,kontakt_id,owner,labels,status)
                SELECT 'vertrieb@nordbrew.example',gen_random_uuid()::text,'test',lower(trim(email)),'vertrieb',
                    'hoch',account_id,contact_id,'s.mertens',ARRAY['rag-inbox','assigned'],'triagiert'
                    FROM crm.contacts WHERE contact_id='KT-0001' RETURNING triage_id""").fetchone()["triage_id"]
            result = query(f"Antwortentwurf EM-{mail}")
            assert result["draft_text"]
            db.execute("UPDATE crm.contacts SET contact_preference='Kontaktsperre' WHERE contact_id='KT-0001'")
            must_deny(result["citations"][0]["ref"])
            blocked = query(f"Antwortentwurf EM-{mail}")
            assert "Nur intern" in blocked["answer"] and not blocked.get("draft_text")
            db.execute("UPDATE crm.accounts SET owner=NULL WHERE account_id='AC-0001'")
            must_deny(blocked["citations"][0]["ref"])
        print("PASS: own deadlines, resolution, mail contact block and reassignment")

        db.execute("""UPDATE crm.contracts SET status='Versand vorbereitet', signed_at=NULL, sent_at=NULL,
            created_at=now()-interval '72 hours', drafted_at=now()-interval '4 hours',
            offer_id='AN-9001', offer_revision=1, account_id='AC-0001' WHERE contract_id='VT-0009'""")
        db.execute("""UPDATE crm.contracts SET status='Entwurf', signed_at=NULL, sent_at=NULL
                      WHERE contract_id='VT-0002'""")
        draft = query("Wie lange liegt VT-0009 in der Pipeline?")
        assert all(t in draft["answer"] for t in ("3 T. 0 Std.", "0 T. 4 Std.", "AN-9001", "Kein Versand")), draft
        ref = draft["citations"][0]["ref"]
        assert rag.read_ref(db, claims, ref)["excerpt"] in draft["answer"]
        listing = query("Offene Vertragsentwürfe?")["answer"]
        assert "VT-0009" in listing and "VT-0002" not in listing
        db.execute("UPDATE crm.contracts SET account_id=NULL WHERE contract_id='VT-0009'")
        assert "AN-9001" not in query("Status VT-0009?")["answer"]
        db.execute("UPDATE crm.contracts SET account_id='AC-0001' WHERE contract_id='VT-0009'")
        db.execute("UPDATE crm.offers SET owner=NULL WHERE offer_id='AN-9001'")
        must_deny(ref)
        assert "AN-9001" not in query("Status VT-0009?")["answer"]
        db.execute("UPDATE crm.contracts SET sent_at=now() WHERE contract_id='VT-0009'")
        assert "VT-0009" not in query("Offene Vertragsentwürfe?")["answer"]
        print("PASS: pipeline and draft clocks, offer link, scoped list and send state")

        db.execute("""UPDATE crm.offers SET status='Versand vorbereitet',drafted_at=now(),sent_at=NULL,
                      dispatch_count=2,valid_until=current_date+7 WHERE offer_id='AN-0001'""")
        db.execute("""INSERT INTO governance.due_items
            (due_at,entity,entity_id,kind,stage,recipient_kind,recipient_key,correlation_id,metadata)
            VALUES (now()-interval '1 hour','offers','AN-0001','offer_no_reply',99,'account_owner',
                    'AC-0001',gen_random_uuid(),'{"metadata":{"revision":1,"dispatch_count":1}}')""")
        question = "Wann nachfassen bei AN-0001?"
        assert "Keine offene Wiedervorlage" in query(question)["answer"]
        db.execute("""UPDATE governance.due_items SET metadata='{"metadata":{"revision":1,"dispatch_count":2}}'
                      WHERE entity='offers' AND entity_id='AN-0001' AND stage=99""")
        reminder = query(question)
        assert all(t in reminder["answer"] for t in ("Interne Prüfung fällig", "Mailpit-Entwurf", "Kein Versand"))
        with db.transaction(force_rollback=True):
            db.execute("UPDATE knowledge.source_registry SET active=false WHERE source_id='rag_offers'")
            must_deny(reminder["citations"][0]["ref"])
        with db.transaction(force_rollback=True):
            db.execute("""UPDATE governance.policies SET visible_fields=array_remove(visible_fields,'contact_preference')
                          WHERE resource_key='rag_followup' AND role_key='sales'""")
            must_deny(reminder["citations"][0]["ref"])
        db.execute("UPDATE crm.contacts SET contact_preference='Kontaktsperre' WHERE contact_id='KT-0001'")
        must_deny(reminder["citations"][0]["ref"])
        blocked = query(question)
        assert "Nicht kontaktieren" in blocked["answer"] and not blocked.get("draft_text")
        db.execute("UPDATE crm.offers SET valid_until=current_date-2 WHERE offer_id='AN-0001'")
        must_deny(blocked["citations"][0]["ref"])
        print("PASS: dispatch-specific reminder, unconfirmed send, contact restriction and expiry")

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
    elif "--sales" in sys.argv:
        sales_checks()
    elif "--work" in sys.argv:
        work_checks()
    elif "--compare" in sys.argv:
        compare_search()
    else:
        check()
