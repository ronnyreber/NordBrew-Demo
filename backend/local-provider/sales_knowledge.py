"""Read-only CRM facts for the contract and follow-up guides."""
import re
from zoneinfo import ZoneInfo

BERLIN = ZoneInfo("Europe/Berlin")
CONTRACT = re.compile(r"\bVT-(?:TEST-)?\d+\b", re.I)
DRAFTS = ("entwurf", "versand vorbereitet", "draft", "draft erstellt")
FOLLOW = re.compile(r"\b(?:nachfass|nachhak|wiedervorlage|kontaktpräferenz|kontaktpraeferenz|kontaktsperre|follow[ -]?up|contact preference)", re.I)
CONTRACT_TOPIC = re.compile(r"\b(?:VT-|vertrag|verträg|vertraeg|contracts?\b)", re.I)
GUIDE = {
    "rag_contracts": ("contract_review", "Vertragsprüfung Liegedauer", "Contract review draft age"),
    "rag_followup": ("follow_up", "Wiedervorlage Kontaktpräferenz", "Follow-up contact preference"),
}


def intent(question, offers):
    contracts = set(CONTRACT.findall(question.upper()))
    if CONTRACT_TOPIC.search(question):
        if offers or FOLLOW.search(question) or len(contracts) > 1:
            return "rag_contracts", None
        if contracts:
            return "rag_contracts", next(iter(contracts))
        if not re.search(r"\bVT-", question, re.I) and re.search(
                r"entwürfe|entwuerfe|drafts\b|offene[nrms]?\b|open\b", question, re.I):
            return "rag_contracts", "open"
        return "rag_contracts", None
    if FOLLOW.search(question):
        return "rag_followup", next(iter(offers)) if len(offers) == 1 else None
    return None, None


def local_date(value):
    return value.astimezone(BERLIN).strftime("%Y-%m-%d %H:%M %Z")


def status_text(status, en):
    if not en:
        return status
    return {"aktiv": "active", "entwurf": "draft", "freigegeben": "approved",
            "versand vorbereitet": "dispatch prepared", "kündigung eingegangen": "cancellation received",
            "freigabe ausstehend": "pending approval", "versendet": "sent", "gesendet": "sent",
            "offen": "open"}.get(status.lower(), status)


def age(start, now, en):
    minutes = int((now - start).total_seconds() // 60)
    if minutes < 0:
        return "unknown" if en else "unklar"
    hours, minutes = divmod(minutes, 60)
    days, hours = divmod(hours, 24)
    return (f"{days} d {hours} h {minutes} min" if en else
            f"{days} T. {hours} Std. {minutes} Min.")


def contracts(db, actor, locator, now, en, approved_offer):
    listing = locator == "open"
    rows = db.execute("""SELECT c.contract_id,c.revision,c.status,c.service_package,c.created_at,c.account_id,
        c.drafted_at,c.sent_at,c.signed_at,c.offer_id,c.offer_revision,
        (lower(c.status)=ANY(%s) AND c.sent_at IS NULL AND c.signed_at IS NULL) AS draft
      FROM crm.contracts c WHERE EXISTS (
        SELECT 1 FROM governance.fixture_user_owner_map m
        JOIN governance.fixture_users u ON u.fixture_key=m.fixture_key AND u.active
        JOIN governance.roles r USING(role_key)
        WHERE m.owner_key=c.owner AND m.active AND u.role_key='sales' AND (
          (%s='sales' AND m.fixture_key=%s) OR (%s='teamlead_sales' AND r.team_key=%s)))
      AND (c.contract_id=%s OR (%s AND lower(c.status)=ANY(%s)
          AND c.sent_at IS NULL AND c.signed_at IS NULL))
      ORDER BY c.created_at,c.contract_id""",
      (list(DRAFTS), actor["role_key"], actor["fixture_key"], actor["role_key"], actor["team_key"],
       None if listing else locator, listing, list(DRAFTS))).fetchall()
    if listing:
        title = "Open contract drafts" if en else "Offene Vertragsentwürfe"
        lines = [f"{title}: {len(rows)}."]
        for row in rows[:5]:
            lines.append(f"{row['contract_id']} · {age(row['created_at'], now, en)}")
        if len(rows) > 5:
            lines.append("Showing the five oldest." if en else "Die fünf ältesten sind aufgeführt.")
        return "record", title, now.date().isoformat(), "\n".join(lines), str(rows)
    if not rows:
        return None
    row = rows[0]
    lines = [f"{locator} · Revision {row['revision']} · {status_text(row['status'], en)}"]
    if row["service_package"]:
        lines.append(("Service package: " if en else "Leistungsumfang: ") + row["service_package"])
    if row["draft"]:
        created = local_date(row["created_at"])
        duration = age(row["created_at"], now, en)
        lines.append(f"In pipeline for {duration} (created {created})." if en else
                     f"Liegedauer seit Anlage am {created}: {duration}.")
        if row["drafted_at"]:
            duration = age(row["drafted_at"], now, en)
            lines.append(f"Draft prepared {duration} ago. No recorded send." if en else
                         f"Entwurf vor {duration} vorbereitet. Kein Versand belegt.")
    linked = approved_offer(row["offer_id"], row["offer_revision"], row["account_id"]) if row["offer_id"] else None
    if linked:
        lines.append(("Approved offer: " if en else "Freigegebenes Angebot: ") +
                     f"{linked['offer_id']} · Revision {linked['revision']}.")
    else:
        lines.append("No verified approved offer revision." if en else
                     "Keine freigegebene Angebotsrevision belegt.")
    return "record", locator, str(row["revision"]), "\n".join(lines), str((row, linked))


def followup(db, actor, locator, now, en):
    row = db.execute("""WITH latest AS (
        SELECT offer_id,revision,owner,account_id,contact_id,status,valid_until,sent_at,
               drafted_at,updated_at,dispatch_count
        FROM crm.offers WHERE offer_id=%s ORDER BY revision DESC LIMIT 1
      )
      SELECT o.revision,o.status,o.valid_until,o.sent_at,o.drafted_at,o.updated_at,
        CASE WHEN c.contact_preference IN ('E-Mail','Telefon') THEN c.contact_preference END AS channel,
        (SELECT min(d.due_at) FROM governance.due_items d
         WHERE d.entity='offers' AND d.entity_id=o.offer_id AND d.kind='offer_no_reply'
           AND d.resolved_at IS NULL AND d.metadata #>> '{metadata,revision}'=o.revision::text
           AND d.metadata #>> '{metadata,dispatch_count}'=o.dispatch_count::text
           AND ((d.recipient_kind='account_owner' AND d.recipient_key=o.account_id)
             OR (d.recipient_kind='fixture_user' AND d.recipient_key=%s))) AS due_at
      FROM latest o JOIN governance.fixture_user_owner_map m ON m.owner_key=o.owner AND m.active
      LEFT JOIN crm.contacts c ON c.contact_id=o.contact_id AND c.account_id=o.account_id
      WHERE m.fixture_key=%s AND %s='sales'
        AND lower(o.status) IN ('entwurf','freigabe ausstehend','freigegeben','versand vorbereitet',
                               'versendet','gesendet','offen','sent')
        AND (o.valid_until IS NULL OR o.valid_until >= (now() AT TIME ZONE 'Europe/Berlin')::date)""",
      (locator, actor["fixture_key"], actor["fixture_key"], actor["role_key"])).fetchone()
    if not row:
        return None
    lines = [f"{locator} · Revision {row['revision']} · {status_text(row['status'], en)}"]
    unknown = "unknown" if en else "unbekannt"
    lines.append(("Valid through: " if en else "Gültig bis: ") + str(row["valid_until"] or unknown))
    lines.append(("Last CRM update: " if en else "Letzte CRM-Änderung: ") + local_date(row["updated_at"]))
    if row["channel"]:
        channel = {"E-Mail": "email", "Telefon": "phone"}[row["channel"]] if en else row["channel"]
        lines.append(("Contact preference: " if en else "Kontaktpräferenz: ") + channel)
    else:
        lines.append("No confirmed channel. Do not contact." if en else
                     "Kein freigegebener Kontaktweg belegt. Nicht kontaktieren.")
    if row["sent_at"]:
        lines.append(("Sent: " if en else "Versandt am: ") + local_date(row["sent_at"]))
    else:
        if row["drafted_at"]:
            lines.append(("Mailpit draft: " if en else "Mailpit-Entwurf: ") + local_date(row["drafted_at"]))
        lines.append("No recorded send. Review internally only." if en else
                     "Kein Versand belegt. Nur intern prüfen.")
    due = row["due_at"]
    if due:
        label = ("Internal review due" if en else "Interne Prüfung fällig") if due <= now else (
            "Internal reminder" if en else "Interne Wiedervorlage")
        lines.append(f"{label}: {local_date(due)}.")
    else:
        lines.append("No open reminder recorded." if en else "Keine offene Wiedervorlage hinterlegt.")
    return "record", locator, str(row["revision"]), "\n".join(lines), str(row)
