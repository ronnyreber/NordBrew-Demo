"""Scoped task and inbox projections. Only identifiers and reviewed phrases enter answers."""
import re
from sales_knowledge import FOLLOW, local_date

GUIDES = {
    "rag_tasks": ("tasks", "Offene Aufgaben Fälligkeit", "Open tasks due dates"),
    "rag_inbox": ("inbox", "Posteingang Triage", "Inbox triage"),
}
TASK = re.compile(r"\b(?:AU-|aufgabe|tasks?\b|to-?dos?\b|frist(?:en)?\b|überfällig|overdue|fällig)", re.I)
MAIL = re.compile(r"\b(?:EM-|posteingang|postfach|inbox|triage|eingangsmail|e-?mails?\b|mails?\b|antwortentwurf)", re.I)
IDS = re.compile(r"\b(?:AU|EM|AC|VT|AN|OP|TK)-(?:TEST-)?\d{1,15}\b", re.I)
ACTIONS = {
    "approval_pending": ("Freigabe prüfen", "Review approval"),
    "offer_no_reply": ("Angebot nachverfolgen", "Follow up on the offer"),
    "contract_no_reply": ("Vertragsrückmeldung prüfen", "Check for contract feedback"),
    "contract_stale": ("Vertragsstatus prüfen", "Check contract status"),
}


def intent(question):
    mail, task = MAIL.search(question), TASK.search(question)
    if not mail and not task:
        return None, None
    ids = set(IDS.findall(question.upper()))
    if len(ids) == 1 and next(iter(ids)).startswith("AN-") and FOLLOW.search(question):
        return None, None
    source = "rag_inbox" if mail else "rag_tasks"
    if (mail and task) or len(ids) > 1:
        return source, None
    if not ids:
        if re.search(r"\b(?:AU|EM|AC)-", question, re.I):
            return source, None
        return source, "overdue" if task and re.search(r"überfällig|overdue", question, re.I) else "open"
    key = ids.pop()
    return source, key if key.startswith("EM-" if mail else ("AU-", "AC-")) else None


def tasks(db, actor, locator, now, en):
    fixture, role = actor["fixture_key"], actor["role_key"]
    if locator.startswith("AC-"):
        row = db.execute("""SELECT a.account_id,a.owner FROM crm.accounts a
            JOIN governance.fixture_user_owner_map m ON m.owner_key=a.owner AND m.active
            WHERE a.account_id=%s AND m.fixture_key=%s AND %s='sales'
              AND NOT EXISTS (SELECT 1 FROM governance.policies WHERE role_key='sales'
                  AND resource_key='accounts' AND action='read' AND decision='deny')""",
            (locator, fixture, role)).fetchone()
        if not row:
            return None
        text = (f"{locator} · Your account. No task created." if en else
                f"{locator} · Eigener Account. Keine Aufgabe angelegt.")
        draft = (f"{locator} · Check the contact person and confirm the account assignment." if en else
                 f"{locator} · Ansprechpartner prüfen und die Zuordnung zum Account bestätigen.")
        return "record", locator, "live", text, str(row), draft

    number = int(locator[3:]) if locator.startswith("AU-") else None
    rows = db.execute("""SELECT d.due_id,d.entity_id,d.kind,d.due_at,d.recipient_kind,d.recipient_key,
          d.fired_at, count(*) OVER () AS total
        FROM governance.due_items d
        WHERE d.resolved_at IS NULL AND (%s::bigint IS NULL OR d.due_id=%s)
          AND (NOT %s OR d.due_at<=%s)
          AND (d.recipient_kind='fixture_user' AND d.recipient_key=%s
            OR d.recipient_kind='role' AND d.recipient_key=%s AND d.kind='approval_pending'
               AND %s IN ('teamlead_sales','ceo')
            OR d.recipient_kind='account_owner' AND %s='sales' AND EXISTS (
              SELECT 1 FROM crm.accounts a JOIN governance.fixture_user_owner_map m
                ON m.owner_key=a.owner AND m.active
              WHERE a.account_id=d.recipient_key AND m.fixture_key=%s))
          AND NOT EXISTS (SELECT 1 FROM governance.policies p WHERE p.role_key=%s
              AND p.resource_key=d.entity AND p.action='read' AND p.decision='deny')
        ORDER BY d.due_at,d.due_id LIMIT 10""",
        (number, number, locator == "overdue", now, fixture, role, role, role, fixture, role)).fetchall()
    if number is not None and not rows:
        return None
    title = ("Overdue tasks" if en else "Überfällige Aufgaben") if locator == "overdue" else (
        "Open tasks" if en else "Offene Aufgaben")
    total = rows[0]["total"] if rows else 0
    lines = [f"{title}: {total}."]
    for row in rows:
        who = row["recipient_key"] if row["recipient_kind"] == "role" else fixture
        state = ("overdue" if en else "überfällig") if row["due_at"] <= now else ("open" if en else "offen")
        lines.append(f"AU-{row['due_id']} · {row['entity_id']} · {ACTIONS[row['kind']][en]} · "
                     f"{who} · {state} · {local_date(row['due_at'])}")
    if total > len(rows):
        lines.append("Showing the ten earliest deadlines." if en else "Die zehn frühesten Fristen sind aufgeführt.")
    return "record", locator if number is not None else title, "live", "\n".join(lines), str(rows), None


def inbox(db, actor, locator, en):
    role, fixture = actor["role_key"], actor["fixture_key"]
    number = int(locator[3:]) if locator.startswith("EM-") else None
    params = ("vertrieb@nordbrew.example",)
    base = """ FROM intake.email_triage t WHERE t.mailbox=%s AND t.status='triagiert'
        AND 'rag-inbox'=ANY(t.labels) AND t.delete_after>now()"""
    if role == "teamlead_sales":
        if number is not None:
            return None
        count = db.execute("SELECT count(*) AS n" + base + " AND 'manual'=ANY(t.labels)", params).fetchone()["n"]
        title = "Manual review" if en else "Manuelle Prüfung"
        return "record", title, "live", f"{title}: {count}.", str(count), None, False
    rows = db.execute("""SELECT t.triage_id,t.category,t.account_id,t.received_at,t.owner,t.kontakt_id,
        'PR-002'=ANY(t.labels) AS product, c.contact_preference='E-Mail' AS email_allowed,
        count(*) OVER () AS total
        FROM intake.email_triage t JOIN crm.contacts c
          ON c.contact_id=t.kontakt_id AND c.account_id=t.account_id AND lower(trim(c.email))=t.sender_email
        JOIN crm.accounts a ON a.account_id=t.account_id
        WHERE t.mailbox=%s AND t.status='triagiert' AND t.delete_after>now()
          AND t.labels @> ARRAY['rag-inbox','assigned'] AND NOT 'manual'=ANY(t.labels)
          AND (%s::bigint IS NULL OR t.triage_id=%s)
          AND NOT EXISTS (SELECT 1 FROM crm.contacts other WHERE lower(trim(other.email))=t.sender_email
                          AND other.contact_id<>t.kontakt_id)
          AND ((%s='sales' AND t.category='vertrieb' AND a.owner=t.owner AND EXISTS (
             SELECT 1 FROM governance.fixture_user_owner_map m
             WHERE m.owner_key=a.owner AND m.fixture_key=%s AND m.active))
            OR (%s='customer_service' AND t.category='stoerung' AND t.owner=%s))
        ORDER BY t.received_at DESC,t.triage_id DESC LIMIT 10""",
        (*params, number, number, role, fixture, role, fixture)).fetchall()
    if number is not None and not rows:
        return None
    title = "Assigned mail" if en else "Zugeordnete Eingänge"
    total = rows[0]["total"] if rows else 0
    lines = [f"{title}: {total}."]
    draft = None
    for row in rows:
        service = row["category"] == "stoerung"
        category = ("Service incident" if en else "Störung") if service else ("Sales" if en else "Vertrieb")
        lines.append(f"EM-{row['triage_id']} · {category} · {row['account_id']} · {local_date(row['received_at'])}")
        if number is not None:
            if not row["email_allowed"]:
                lines.append("No email permission confirmed. Review internally." if en else
                             "E-Mail als Kontaktweg nicht bestätigt. Nur intern prüfen.")
            elif service:
                draft = ("Thank you for reporting the issue. Please confirm the device and any error code." if en else
                         "Vielen Dank für Ihre Störungsmeldung. Bitte nennen Sie uns das Gerät und einen etwaigen Fehlercode.")
            else:
                draft = ("Thank you for your enquiry. How many people will use the machine at your location?" if en else
                         "Vielen Dank für Ihre Anfrage. Wie viele Personen sollen die Maschine am Standort nutzen?")
    if total > len(rows):
        lines.append("Showing the ten most recent messages." if en else "Die zehn neuesten Eingänge sind aufgeführt.")
    if rows and number is None:
        lines.append("Ask for a draft using one EM number." if en else "Für einen Entwurf bitte eine EM-Nummer nennen.")
    return ("record", locator if number is not None else title, "live", "\n".join(lines), str(rows), draft,
            bool(number and role == "sales" and rows[0]["product"]))
