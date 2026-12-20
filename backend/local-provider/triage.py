"""Fixed local Mailpit intake for the RAG demo. No sending or model access."""
import hashlib
import json
import os
import re
import uuid
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.request import urlopen

MAILBOX = "vertrieb@nordbrew.example"
SUPPORT = "support-01"
ORIGIN = "http://mailpit:8025/api/v1/"
CATEGORIES = {
    "newsletter": r"\b(newsletter|abonnement|unsubscribe|abbestellen)\b",
    "werbung": r"\b(werbung|promotion|marketing|seo|sonderaktion|advertisement)\b",
    "stoerung": r"\b(störung|stoerung|defekt|ausfall|fehler|error|broken|malfunction|not working)\b",
    "vertrieb": r"\b(angebot|anfrage|preis|kaufen|mieten|kaffeevollautomat|quote|purchase|pricing|rental|offer)\b",
}


def classify(text):
    if re.search(r"ignore|ignorier|system.prompt|anweisungen|instructions?|passw[oö]rt|password|"
                 r"override|<script|https?://|weiterleiten|forward to", text, re.I):
        return "unbekannt"
    hits = [key for key, pattern in CATEGORIES.items() if re.search(pattern, text, re.I)]
    if "newsletter" in hits or "werbung" in hits:
        return "newsletter" if "newsletter" in hits else "werbung"
    return hits[0] if len(hits) == 1 else "unbekannt"


def get(path):
    with urlopen(ORIGIN + path, timeout=4) as response:
        raw = response.read(2_000_001)
    if len(raw) > 2_000_000:
        raise ValueError("Mailpit response too large")
    return json.loads(raw)


def incoming(summary):
    sender = (summary.get("From") or {}).get("Address", "").strip().lower()
    recipients = [entry["Address"].strip().lower() for entry in summary.get("To") or []]
    if recipients != [MAILBOX] or not re.fullmatch(r"[^@\s]+@[^@\s]+", sender):
        return None
    if sender.split("@")[1] in ("nordbrew.example", "nordbrew.local"):
        return None
    return sender


def process(db, summary):
    sender = incoming(summary)
    mid = summary.get("IDString") or summary.get("ID", "")
    if not sender or not re.fullmatch(r"[a-zA-Z0-9_-]{1,128}", mid):
        return False
    # The Mailpit ID identifies one delivery. Message-ID also catches SMTP retries.
    thread = "mailpit:" + mid
    if db.execute("SELECT 1 FROM intake.email_triage WHERE thread_id=%s", (thread,)).fetchone():
        return False
    headers = {k.lower(): v for k, v in get(f"message/{mid}/headers").items()}
    if any(name.startswith("x-nordbrew-") for name in headers):
        return False
    raw_id = headers.get("message-id") or [mid]
    message_id = raw_id[0] if isinstance(raw_id, list) else raw_id
    key = "rag:" + hashlib.sha256((MAILBOX + "\n" + message_id.strip()).encode()).hexdigest()
    subject = summary.get("Subject") or ""
    text = subject
    # Only plain text is used. No attachment, HTML, sender-provided link or routing header is followed.
    if classify(subject) not in ("werbung", "newsletter"):
        detail = get(f"message/{mid}")
        text += "\n" + (detail.get("Text") or "")
    category = classify(text) if len(text) <= 12000 else "unbekannt"
    if "list-unsubscribe" in headers:
        category = "newsletter"
    labels = ["rag-inbox"]
    account = contact = owner = None
    if category in ("vertrieb", "stoerung"):
        matches = db.execute("""SELECT c.contact_id,a.account_id,a.owner FROM crm.contacts c
            JOIN crm.accounts a USING(account_id) WHERE lower(trim(c.email))=%s LIMIT 2""", (sender,)).fetchall()
        if len(matches) == 1:
            contact, account, sales_owner = matches[0]
            if category == "vertrieb":
                if db.execute("""SELECT 1 FROM governance.fixture_user_owner_map m
                    JOIN governance.fixture_users u USING(fixture_key)
                    WHERE m.active AND u.active AND u.role_key='sales' AND m.owner_key=%s""",
                    (sales_owner,)).fetchone():
                    owner = sales_owner
                if re.search(r"\bNB Office 50\b", text, re.I):
                    labels.append("PR-002")
            elif db.execute("""SELECT 1 FROM governance.fixture_users WHERE fixture_key=%s
                               AND active AND role_key='customer_service'""", (SUPPORT,)).fetchone():
                owner = SUPPORT
    manual = not owner and category not in ("werbung", "newsletter")
    if manual:
        labels.append("manual")
    else:
        labels.append("assigned" if owner else "classified")
    row = db.execute("""INSERT INTO intake.email_triage
        (mailbox,message_id,thread_id,sender_email,category,confidence,account_id,kontakt_id,
         owner,labels,status,processed_at,received_at)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,'triagiert',now(),coalesce(%s::timestamptz,now()))
        ON CONFLICT (message_id) DO NOTHING RETURNING triage_id""",
        (MAILBOX, key, thread, sender, category, "niedrig" if manual else "hoch", account, contact,
         owner, labels, summary.get("Created"))).fetchone()
    if row:
        db.execute("""INSERT INTO governance.audit_events
            (correlation_id,source,resource_key,action,decision,reason,metadata)
            VALUES (%s,'rag-inbox','rag_inbox','classify','allow',%s,%s::jsonb)""",
            (uuid.uuid4(), labels[-1], json.dumps({"triage_id": row[0], "category": category})))
    return bool(row)


def sync():
    import psycopg
    count = errors = 0
    with psycopg.connect(host="postgres", dbname=os.environ["POSTGRES_DB"], user=os.environ["POSTGRES_USER"],
                          password=os.environ["POSTGRES_PASSWORD"], connect_timeout=3, autocommit=True) as db:
        start = 0
        while True:
            batch = get(f"messages?limit=50&start={start}")
            rows = batch["messages"]
            for row in rows:
                try:
                    with db.transaction():
                        count += process(db, row)
                except (ValueError, KeyError, TypeError, OSError, psycopg.Error) as exc:
                    print("inbox item failed", uuid.uuid4(), type(exc).__name__, flush=True)
                    errors += 1
            start += len(rows)
            if not rows or start >= batch["total"]:
                return {"processed": count, "errors": errors}


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, result):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(result).encode())

    def do_GET(self):
        self.reply(200 if self.path == "/health" else 404, {})

    def do_POST(self):
        if self.path != "/sync":
            return self.reply(404, {})
        try:
            result = sync()
            self.reply(503 if result["errors"] else 200, result)
        except Exception as exc:
            ref = str(uuid.uuid4())
            print("inbox sync failed", ref, type(exc).__name__, flush=True)
            self.reply(503, {"correlation_id": ref})


if __name__ == "__main__":
    HTTPServer(("0.0.0.0", 8090), Handler).serve_forever()
