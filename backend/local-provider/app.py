#!/usr/bin/env python3
"""Small local knowledge provider for the self-contained NordBrew demo.

It deliberately has no framework dependency. n8n remains the API/workflow
boundary; this service owns local demo data, documents, drafts and the optional
Ollama response layer. Structured answers remain deterministic when no model is
available.
"""

from __future__ import annotations

import json
from html import escape, unescape
import os
import re
import smtplib
import subprocess
import sys
import time
import uuid
import zipfile
from datetime import datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from email.message import EmailMessage
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, unquote, urlsplit
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parent
DATA_DIR = Path(os.environ.get("NORDBREW_DATA_DIR", ROOT / "data"))
DOC_DIR = Path(os.environ.get("NORDBREW_DOCUMENT_DIR", DATA_DIR / "documents"))
MAIL_DIR = Path(os.environ.get("NORDBREW_MAIL_DIR", DATA_DIR / "mail"))
FIXTURE_DIR = ROOT / "fixtures" if (ROOT / "fixtures").exists() else ROOT / "data"
CATALOG_PATH = Path(os.environ.get("NORDBREW_CATALOG_PATH", FIXTURE_DIR / "catalog.json"))
SNAPSHOT_FILES = [
    FIXTURE_DIR / "google-snapshot-sales.json",
    FIXTURE_DIR / "google-snapshot-contracts.json",
    FIXTURE_DIR / "google-snapshot-operations.json",
]
PORT = int(os.environ.get("PORT", "8090"))
DB_HOST = os.environ.get("POSTGRES_HOST", "postgres")
DB_PORT = int(os.environ.get("POSTGRES_PORT", "5432"))
DB_NAME = os.environ.get("POSTGRES_DB", "nordbrew")
DB_USER = os.environ.get("POSTGRES_USER", "nordbrew")
DB_PASSWORD = os.environ.get("POSTGRES_PASSWORD")
OLLAMA_URL = os.environ.get("OLLAMA_URL", "").rstrip("/")
PREFERRED_MODEL = os.environ.get("OLLAMA_MODEL", "").strip()
OLLAMA_MODEL = ""
MODEL_STATUS = "unavailable"
OLLAMA_TIMEOUT_SECONDS = max(5, int(os.environ.get("OLLAMA_TIMEOUT_SECONDS", "150")))

ROLES = {"sales", "teamlead_sales", "ceo", "admin_ai_ops"}
ROLE_LABELS = {
    "sales": "Sales",
    "teamlead_sales": "Teamleitung Sales",
    "ceo": "Geschäftsführung",
    "admin_ai_ops": "Administration Workflows und KI",
}
ROLE_GREETINGS = {
    "sales": "Hallo Sales! Ich unterstütze dich bei Produktkatalog, Angeboten und deinen freigegebenen Vorgängen.",
    "teamlead_sales": "Hallo Teamleitung Sales! Ich unterstütze dich bei Katalog, Team-Pipeline, Freigaben und Eskalationen.",
    "ceo": "Hallo Geschäftsführung! Ich unterstütze dich bei Pipeline, Freigaben, Verträgen und Management-Überblicken.",
    "admin_ai_ops": "Hallo Administration! Ich unterstütze dich bei lokalen Wissensquellen, Workflows und technischen Betriebsdaten.",
}
DEMO_USERS = {
    "sales-01": {"fixture_key": "sales-01", "display_name": "Demo Sales", "role_key": "sales", "role_label": "Sales", "department": "Sales"},
    "sales-02": {"fixture_key": "sales-02", "display_name": "Demo Sales 02", "role_key": "sales", "role_label": "Sales", "department": "Sales"},
    "sales-03": {"fixture_key": "sales-03", "display_name": "Demo Sales 03", "role_key": "sales", "role_label": "Sales", "department": "Sales"},
    "sales-04": {"fixture_key": "sales-04", "display_name": "Demo Sales 04", "role_key": "sales", "role_label": "Sales", "department": "Sales"},
    "sales-05": {"fixture_key": "sales-05", "display_name": "Demo Sales 05", "role_key": "sales", "role_label": "Sales", "department": "Sales"},
    "sales-lead-01": {"fixture_key": "sales-lead-01", "display_name": "Demo Teamleitung Sales", "role_key": "teamlead_sales", "role_label": "Teamleitung Sales", "department": "Sales"},
    "ceo-01": {"fixture_key": "ceo-01", "display_name": "Demo Geschäftsführung", "role_key": "ceo", "role_label": "Geschäftsführung", "department": "Management"},
}
DEMO_OWNER_KEYS = {
    "sales-01": "s.mertens",
    "sales-02": "k.dohm",
    "sales-03": "t.ebner",
    "sales-04": "n.steiner",
    "sales-05": "r.pawlak",
}
SENSITIVE = re.compile(r"\b(opportunit|pipeline|kunden?|angebot|vertr(?:ag|äg|aeg)|contract|offer|customer|role|rolle|ticket|pdf|drive|owner|account|rabatt|freigabe|revision)\w*", re.I)
NOTIFICATION_KINDS = {
    "lead_assigned", "approval_requested", "approval_granted", "approval_revised",
    "approval_rejected", "offer_sent", "offer_accepted", "contract_created",
    "contract_sent", "contract_signed", "reminder", "escalation",
}
NOTIFICATION_ENTITIES = {"accounts", "pipeline", "offers", "contracts"}
APPROVAL_CHAIN = ("sales", "teamlead_sales", "ceo")
APPROVAL_ROLE_RANK = {role: index for index, role in enumerate(APPROVAL_CHAIN)}
OWNER_ASSIGNMENT_LOCK = "nordbrew.owner.assignment"
DEPARTMENT_CHAT_ROLE_CHANNELS = {
    "sales": "sales",
    "teamlead_sales": "sales",
    "ceo": "management",
    "admin_ai_ops": "management",
}


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def connect_normalized_database():
    """Wait for the initialized Postgres schema before seeding the local demo."""
    import psycopg

    last_error: Exception | None = None
    for _ in range(60):
        try:
            connection = psycopg.connect(
                host=DB_HOST,
                port=DB_PORT,
                dbname=DB_NAME,
                user=DB_USER,
                password=DB_PASSWORD,
                connect_timeout=2,
            )
            with connection.cursor() as cursor:
                cursor.execute("SELECT to_regclass('crm.accounts'), to_regclass('crm.import_runs')")
                accounts_table, import_runs_table = cursor.fetchone()
            if accounts_table and import_runs_table:
                return connection
            connection.close()
        except Exception as error:
            last_error = error
        time.sleep(1)
    raise RuntimeError(f"Postgres normalized schema did not become ready: {last_error}")


def ensure_notification_schema(connection: Any) -> None:
    """Apply the versioned notification migration to existing demo volumes.

    Postgres init scripts only run on a new named volume. The local provider
    therefore also applies this small migration at startup, keeping an
    existing portfolio checkout self-contained and upgradeable.
    """
    migration = ROOT / "10-notifications.sql"
    if not migration.is_file():
        migration = ROOT.parent / "admin" / "db" / "10-notifications.sql"
    if not migration.is_file():
        return
    with connection.cursor() as cursor:
        cursor.execute(migration.read_text(encoding="utf-8"))
    connection.commit()


def ensure_data_quality_schema(connection: Any) -> None:
    """Apply the data-quality migration to existing named volumes."""
    candidates = (
        ROOT / "11-data-quality-owner.sql",
        ROOT.parent / "admin" / "db" / "11-data-quality-owner.sql",
    )
    migration = next((path for path in candidates if path.is_file()), None)
    if migration is None:
        raise RuntimeError("data-quality migration is missing")
    with connection.cursor() as cursor:
        cursor.execute(migration.read_text(encoding="utf-8"))
    connection.commit()


def ensure_offer_dispatch_schema(connection: Any) -> None:
    """Apply offer-dispatch columns to an existing local demo volume."""
    candidates = (
        ROOT / "12-offer-dispatch.sql",
        ROOT.parent / "admin" / "db" / "12-offer-dispatch.sql",
    )
    migration = next((path for path in candidates if path.is_file()), None)
    if migration is None:
        raise RuntimeError("offer dispatch migration is missing")
    with connection.cursor() as cursor:
        cursor.execute(migration.read_text(encoding="utf-8"))
    connection.commit()


def ensure_local_schema_compat(connection: Any) -> None:
    """Repair constraints left by the pre-normalized local demo schema."""
    candidates = (
        ROOT / "13-local-schema-compat.sql",
        ROOT.parent / "admin" / "db" / "13-local-schema-compat.sql",
    )
    migration = next((path for path in candidates if path.is_file()), None)
    if migration is None:
        raise RuntimeError("local schema compatibility migration is missing")
    with connection.cursor() as cursor:
        cursor.execute(migration.read_text(encoding="utf-8"))
    connection.commit()


def ensure_template_schema(connection: Any) -> None:
    """Apply the local versioned-template migration to existing volumes."""
    candidates = (
        ROOT / "14-template-editor.sql",
        ROOT.parent / "admin" / "db" / "14-template-editor.sql",
    )
    migration = next((path for path in candidates if path.is_file()), None)
    if migration is None:
        raise RuntimeError("template editor migration is missing")
    with connection.cursor() as cursor:
        cursor.execute(migration.read_text(encoding="utf-8"))
    connection.commit()


def ensure_contract_template_alignment(connection: Any) -> None:
    """Align the seeded contract template after the local snapshot exists."""
    alignment_candidates = (
        ROOT / "16-contract-template-drive.sql",
        ROOT.parent / "admin" / "db" / "16-contract-template-drive.sql",
    )
    alignment = next((path for path in alignment_candidates if path.is_file()), None)
    if alignment is None:
        raise RuntimeError("contract template alignment migration is missing")
    with connection.cursor() as cursor:
        cursor.execute(alignment.read_text(encoding="utf-8"))
    connection.commit()


def ensure_department_chat_schema(connection: Any) -> None:
    """Apply the shared department-chat migration to existing volumes."""
    candidates = (
        ROOT / "15-department-chat.sql",
        ROOT.parent / "admin" / "db" / "15-department-chat.sql",
    )
    migration = next((path for path in candidates if path.is_file()), None)
    if migration is None:
        raise RuntimeError("department chat migration is missing")
    with connection.cursor() as cursor:
        cursor.execute(migration.read_text(encoding="utf-8"))
    connection.commit()


def default_template_html(kind: str) -> str:
    if kind == "contract":
        return """<!-- NordBrew Demo-Vorlage: Vertragsinhalt, abgeglichen mit Google Drive -->
<p>NordBrew Coffee GmbH · Chausseestraße 112 · 10115 Berlin-Mitte · 030 5550 1180 · vertrieb@nordbrew.example</p>
<p>{{status_hinweis}}</p>
<p>{{kunde_firma}}</p>
<p>{{kontakt_anrede}} {{kontakt_vorname}} {{kontakt_nachname}}</p>
<p>{{kunde_strasse}}</p>
<p>{{kunde_plz}} {{kunde_ort}}</p>
<h1>Vertrag {{vertrag_id}}</h1>
<table><tbody>
<tr><th>Vertragsnummer</th><td>{{vertrag_id}} (Revision {{revision_id}})</td></tr>
<tr><th>Vertragsart</th><td>{{vertrag_typ}}</td></tr>
<tr><th>Datum</th><td>{{erstellt_am}}</td></tr>
<tr><th>Grundlage</th><td>Angebot {{angebot_id}} vom {{angebot_datum}}</td></tr>
<tr><th>Kundennummer</th><td>{{customer_id}}</td></tr>
<tr><th>Ihr Ansprechpartner</th><td>{{owner_name}}, {{owner_email}}, {{owner_telefon}}</td></tr>
</tbody></table>
<h2>Vertragsparteien</h2>
<p>Auftragnehmerin: NordBrew Coffee GmbH, Chausseestraße 112, 10115 Berlin-Mitte, vertreten durch die Geschäftsführung, Amtsgericht Berlin-Charlottenburg HRB 000000 B, USt-IdNr. DE000000000.</p>
<p>Auftraggeberin: {{kunde_firma}}, {{kunde_strasse}}, {{kunde_plz}} {{kunde_ort}}, {{kunde_land}}, Kundennummer {{customer_id}}.</p>
<h2>§ 1 Vertragsgegenstand</h2>
<p>Die Auftragnehmerin liefert und betreibt die nachstehend aufgeführten Leistungen. Grundlage ist das freigegebene Angebot {{angebot_id}} in der Revision {{angebot_revision}}.</p>
<table><thead><tr><th>Pos.</th><th>Produkt</th><th>Menge</th><th>Einheit</th><th>Art</th><th>Laufzeit</th><th>Einzelpreis netto</th><th>Position netto</th></tr></thead><tbody><tr><td>{{pos_nr}}</td><td>{{pos_produkt}}</td><td>{{pos_menge}}</td><td>{{pos_einheit}}</td><td>{{pos_art}}</td><td>{{pos_laufzeit}}</td><td>{{pos_einzelpreis_netto}}</td><td>{{pos_position_netto}}</td></tr></tbody></table>
<p>Aufstellungsort der Geräte: {{aufstellungsort}}.</p>
<h2>§ 2 Preise und Zahlungsbedingungen</h2>
<p>Einmalige Leistungen netto</p><p>{{einmalig_netto}}</p>
<p>Rabatt ({{rabatt_prozent}})</p><p>− {{rabatt_betrag}}</p>
<p>Einmalig netto nach Rabatt</p><p>{{einmalig_netto_rabattiert}}</p>
<p>zzgl. 19 % Mehrwertsteuer auf {{einmalig_netto_19}}</p><p>{{einmalig_mwst_19}}</p>
<p>zzgl. 7 % Mehrwertsteuer auf {{einmalig_netto_7}}</p><p>{{einmalig_mwst_7}}</p>
<p>Einmalig brutto</p><p>{{einmalig_brutto}}</p>
<p>Monatliche Miete netto</p><p>{{miete_monat_netto}}</p>
<p>Monatlicher Servicebeitrag netto</p><p>{{service_monat_netto}}</p>
<p>Monatlich netto</p><p>{{monatlich_netto}}</p>
<p>zzgl. 19 % Mehrwertsteuer</p><p>{{monatlich_mwst_19}}</p>
<p>Monatlich brutto</p><p>{{monatlich_brutto}}</p>
<p>Alle Preise in Euro. Einmalige Leistungen sind innerhalb von {{zahlungsziel_tage}} Tagen nach Rechnungseingang ohne Abzug fällig. Monatliche Beträge werden zum dritten Werktag des Monats im Voraus per SEPA-Lastschrift eingezogen; das Mandat ist Anlage dieses Vertrags. Bohnen und Verbrauchsmaterial werden nach Lieferung gesondert abgerechnet und mit 7 % Mehrwertsteuer ausgewiesen.</p>
<h2>§ 3 Laufzeit, Verlängerung und Kündigung</h2>
<p>Der Vertrag beginnt am {{vertragsbeginn}} und hat eine Laufzeit von {{laufzeit_monate}} Monaten; er endet damit am {{vertragsende}}. Die Kündigungsfrist beträgt {{kuendigungsfrist_monate}} Monate zum Laufzeitende. Wird nicht fristgerecht gekündigt, verlängert sich der Vertrag um {{verlaengerung}}. Die Kündigung bedarf der Schriftform oder einer E-Mail an vertrieb@nordbrew.example. Bei Kaufpositionen entfällt eine Laufzeit; die Regelungen dieses Abschnitts gelten dann nur für Miete und Servicebeitrag.</p>
<h2>§ 4 Lieferung, Aufstellung und Eigentum</h2>
<p>Lieferung und Aufstellung im Gebiet Berlin und Brandenburg sind enthalten. Der voraussichtliche Liefertermin ist {{liefertermin}}. Die Auftraggeberin stellt einen geeigneten Stellplatz mit Strom- und Wasseranschluss bereit. Gekaufte Geräte gehen mit vollständiger Zahlung in das Eigentum der Auftraggeberin über. Mietgeräte bleiben Eigentum der NordBrew Coffee GmbH und sind nach Vertragsende betriebsbereit zurückzugeben.</p>
<h2>§ 5 Service und Wartung</h2>
<p>Das gewählte Servicepaket ist {{service_paket}}. Die Wartung erfolgt {{wartungsintervall}}. Bei Störungsmeldungen beträgt die Reaktionszeit {{reaktionszeit}} an Werktagen. Enthalten sind Anfahrt, Arbeitszeit und Verschleißteile nach Herstellervorgabe; Schäden durch unsachgemäße Nutzung sind nicht enthalten. Störungen werden unter 030 5550 1180 oder per E-Mail an vertrieb@nordbrew.example gemeldet.</p>
<h2>§ 6 Schlussbestimmungen</h2>
<p>Es gelten die Allgemeinen Geschäftsbedingungen der NordBrew Coffee GmbH in der bei Vertragsschluss gültigen Fassung. Änderungen und Ergänzungen dieses Vertrags bedürfen der Schriftform. Sollte eine Bestimmung unwirksam sein, bleibt der übrige Vertrag wirksam. Gerichtsstand ist Berlin. Die Verarbeitung personenbezogener Daten erfolgt nach der Datenschutzerklärung der NordBrew Coffee GmbH.</p>
<p>{{zusatzvereinbarungen}}</p>
<h2>Unterschriften</h2>
<p>{{unterschriftsort}}, {{unterschriftsdatum}}</p>
<p>{{unterschriftsort_kunde}}, {{unterschriftsdatum_kunde}}</p>
<p>_______________________________</p><p>_______________________________</p>
<p>{{owner_name}}, {{owner_rolle}}</p><p>NordBrew Coffee GmbH</p>
<p>{{kontakt_vorname}} {{kontakt_nachname}}</p><p>{{kunde_firma}}</p>"""
    return (
        "<!-- NordBrew Demo-Vorlage: Angebotsinhalt -->\n"
        "<h1>{{offer_title}}</h1>\n"
        "<p>Account: {{company}}</p>\n"
        "<p>Vorgang: {{opportunity_id}}</p>\n"
        "<h2>Positionen</h2>\n"
        "<p>{{positions}}</p>\n"
        "<p>Netto gesamt: {{net_total}}</p>"
    )


def ensure_template_seed(connection: Any, records: dict[str, list[dict[str, Any]]]) -> None:
    """Keep the two repo-owned demo templates available on every local volume."""
    templates = records.get("templates") or [
        {"template_id": "TPL-001", "kind": "offer", "name": "NordBrew Angebotsvorlage"},
        {"template_id": "TPL-002", "kind": "contract", "name": "NordBrew Vertragsvorlage"},
    ]
    with connection.cursor() as cursor:
        for row in templates:
            template_id = str(row.get("template_id") or "").strip()
            if not template_id:
                continue
            kind = str(row.get("kind") or "offer").strip()
            if kind not in {"offer", "contract"}:
                continue
            content = default_template_html(kind)
            cursor.execute(
                """
                INSERT INTO crm.templates
                    (template_id, kind, name, format, status, source_path, version, content_html)
                VALUES (%s, %s, %s, 'html+docx+pdf', 'aktiv', 'repo://demo-template', '1', %s)
                ON CONFLICT (template_id) DO NOTHING
                """,
                (template_id, kind, str(row.get("name") or template_id), content),
            )
            cursor.execute(
                """
                INSERT INTO crm.template_versions
                    (template_id, version_number, content_html, status,
                     change_reason, changed_by)
                VALUES (%s, 1, %s, 'aktiv', 'Initialer lokaler Demo-Inhalt', 'system')
                ON CONFLICT (template_id, version_number) DO NOTHING
                """,
                (template_id, content),
            )


def read_json(path: Path, default: Any) -> Any:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def catalog_rows_from_file() -> list[dict[str, Any]]:
    catalog = read_json(CATALOG_PATH, {})
    rows: list[dict[str, Any]] = []
    for row in catalog.get("machines", []):
        rows.append({
            "product_id": row.get("productId"), "name": row.get("name"), "category": "Vollautomat",
            "summary": row.get("summary"), "people_from": row.get("peopleFrom"), "people_to": row.get("peopleTo"),
            "purchase_price": row.get("purchasePrice"), "rental_price": row.get("rentPerMonth"),
            "availability": "auf Anfrage",
        })
    for row in catalog.get("beans", []):
        rows.append({"product_id": row.get("productId"), "name": row.get("name"), "category": "Bohnen",
                     "summary": row.get("taste"), "purchase_price": row.get("pricePerPack"),
                     "unit": row.get("unit"), "availability": "auf Anfrage"})
    for row in catalog.get("accessories", []):
        rows.append({"product_id": row.get("productId"), "name": row.get("name"), "category": "Zubehör",
                     "summary": row.get("unit"), "purchase_price": row.get("price"),
                     "unit": row.get("unit"), "availability": "auf Anfrage"})
    service = catalog.get("serviceContract")
    if service:
        rows.append({"product_id": service.get("productId"), "name": service.get("name"), "category": "Service",
                     "summary": service.get("scope"), "rental_price": service.get("pricePerMachineAndMonth"),
                     "unit": "pro Maschine und Monat", "availability": "auf Anfrage"})
    return rows


NORMALIZED_QUERIES = {
    "product_catalog": """
        SELECT product_id, name, category, summary, people_from, people_to,
               purchase_price, rental_price, availability, unit,
               tax_rate_percent, active
        FROM crm.products
        WHERE active = TRUE
        ORDER BY product_id
    """,
    "opportunities": """
        SELECT opportunity_id, customer_id, account_id, title, phase, owner,
               status, notes, expected_value
        FROM crm.opportunities ORDER BY opportunity_id
    """,
    "offers": """
        SELECT offer_id AS reference, opportunity_id, customer_id, account_id,
               title, status, revision, owner, approval_status,
               approval_role, approved_by, approved_at, approval_note, discount_percent,
               discount_rule, document_link, pdf_link
        FROM crm.offers ORDER BY offer_id, revision
    """,
    # Customer = main site. The former crm.customers table carried the
    # same details a second time.
    "customers": """
        SELECT customer_id, company, status, owner, notes
        FROM crm.accounts WHERE parent_account_id = account_id
        ORDER BY customer_id
    """,
    "purchasing": """
        SELECT supplier_id, name AS supplier, status, lead_time_days
        FROM crm.suppliers ORDER BY supplier_id
    """,
    "inventory": """
        SELECT product_id, stock, reorder_level, reorder_quantity
        FROM crm.inventory ORDER BY product_id
    """,
    "orders": """
        SELECT order_id, customer_id, account_id, status, owner, net_total,
               discount_percent
        FROM crm.orders ORDER BY order_id
    """,
    "tickets": """
        SELECT ticket_id, customer_id, account_id, contact_id, contract_id,
               title, status, priority, owner
        FROM crm.tickets ORDER BY ticket_id
    """,
    "contracts": """
        SELECT contract_id AS reference, revision, customer_id, account_id, offer_id, offer_revision, signed_at,
               status, maintenance_next, owner, document_link, pdf_link,
               created_at, drafted_at, sent_at
        FROM crm.contracts ORDER BY contract_id, revision
    """,
    "templates": """
        SELECT template_id, kind, name, format, status, source_path, version,
               content_html
        FROM crm.templates ORDER BY template_id
    """,
}


def normalized_rows(kind: str) -> list[dict[str, Any]] | None:
    statement = NORMALIZED_QUERIES.get(kind)
    if not statement:
        return None
    try:
        import psycopg
        from psycopg.rows import dict_row

        with psycopg.connect(host=DB_HOST, port=DB_PORT, dbname=DB_NAME, user=DB_USER,
                             password=DB_PASSWORD, connect_timeout=2,
                             row_factory=dict_row) as connection:
            with connection.cursor() as cursor:
                cursor.execute(statement)
                def json_value(value: Any) -> Any:
                    if isinstance(value, Decimal):
                        return float(value)
                    if hasattr(value, "isoformat"):
                        return value.isoformat()
                    return value

                return [{key: json_value(value) for key, value in dict(row).items()}
                        for row in cursor.fetchall()]
    except Exception:
        return None


def db_rows(kind: str) -> list[dict[str, Any]]:
    normalized = normalized_rows(kind)
    if normalized:
        return normalized
    try:
        import psycopg
        with psycopg.connect(host=DB_HOST, port=DB_PORT, dbname=DB_NAME, user=DB_USER, password=DB_PASSWORD, connect_timeout=2) as connection:
            with connection.cursor() as cursor:
                cursor.execute("SELECT payload FROM local_knowledge_records WHERE kind = %s ORDER BY record_key", (kind,))
                return [row[0] for row in cursor.fetchall()]
    except Exception:
        return []


def _db_connection(dict_rows: bool = True):
    import psycopg

    if dict_rows:
        from psycopg.rows import dict_row
        return psycopg.connect(
            host=DB_HOST, port=DB_PORT, dbname=DB_NAME, user=DB_USER,
            password=DB_PASSWORD, connect_timeout=3, row_factory=dict_row,
        )
    return psycopg.connect(
        host=DB_HOST, port=DB_PORT, dbname=DB_NAME, user=DB_USER,
        password=DB_PASSWORD, connect_timeout=3,
    )


def approval_role_key(cursor: Any, value: Any) -> str | None:
    """Resolve German CRM labels through the canonical governance role list."""
    label = str(value or "").strip()
    if not label:
        return None
    cursor.execute(
        """
        SELECT role_key FROM governance.roles
        WHERE display_name = %s OR role_key = %s
        LIMIT 1
        """,
        (label, label),
    )
    row = cursor.fetchone()
    return str(row["role_key"] if isinstance(row, dict) else row[0]) if row else None


def fixture_owns_owner(cursor: Any, fixture_user: str, owner: Any) -> bool:
    """Resolve a CRM owner key through the demo account mapping.

    CRM rows deliberately store stable owner keys (for example ``k.dohm``),
    while the local login uses fixture users (for example ``sales-02``).
    Comparing those strings directly would deny the legitimate owner.
    """
    owner_key = str(owner or "").strip()
    if not owner_key or not fixture_user:
        return False
    cursor.execute(
        """SELECT 1 FROM governance.fixture_user_owner_map
           WHERE owner_key = %s AND fixture_key = %s AND active""",
        (owner_key, fixture_user),
    )
    return bool(cursor.fetchone())


def owner_key_for_fixture(fixture_user: str | None) -> str | None:
    """Resolve the CRM owner alias for a local demo login once per query."""
    if not fixture_user:
        return None
    try:
        connection = connect_normalized_database()
        try:
            with connection.cursor() as cursor:
                cursor.execute(
                    """SELECT owner_key
                         FROM governance.fixture_user_owner_map
                        WHERE fixture_key = %s AND active
                        ORDER BY owner_key
                        LIMIT 1""",
                    (fixture_user,),
                )
                row = cursor.fetchone()
                return str(row[0]) if row else DEMO_OWNER_KEYS.get(fixture_user)
        finally:
            connection.close()
    except Exception:
        # Knowledge lookup remains usable for catalog questions even if the
        # optional owner mapping table is unavailable during startup.
        return DEMO_OWNER_KEYS.get(fixture_user)


def _recipient_union(target: dict[str, dict[str, str]], rows: list[Any]) -> None:
    for row in rows:
        fixture_key = str(row["fixture_key"] if isinstance(row, dict) else row[0])
        role_key = str(row["role_key"] if isinstance(row, dict) else row[1])
        target[fixture_key] = {"fixture_user": fixture_key, "role_key": role_key}


def resolve_recipients(cursor: Any, recipients: dict[str, Any]) -> list[dict[str, str]]:
    """Expand role, fixture-user and account selectors to active demo users."""
    if not isinstance(recipients, dict):
        raise ValueError("recipients must be an object")
    resolved: dict[str, dict[str, str]] = {}

    roles = recipients.get("roles") or []
    if roles:
        if not isinstance(roles, list) or any(not str(role).strip() for role in roles):
            raise ValueError("recipients.roles must be a non-empty list of role keys")
        cursor.execute(
            """
            SELECT fixture_key, role_key FROM governance.fixture_users
            WHERE active AND role_key = ANY(%s::text[])
            ORDER BY fixture_key
            """,
            ([str(role).strip() for role in roles],),
        )
        _recipient_union(resolved, cursor.fetchall())

    fixture_users = recipients.get("fixture_users") or []
    if fixture_users:
        if not isinstance(fixture_users, list) or any(not str(user).strip() for user in fixture_users):
            raise ValueError("recipients.fixture_users must be a non-empty list")
        cursor.execute(
            """
            SELECT fixture_key, role_key FROM governance.fixture_users
            WHERE active AND fixture_key = ANY(%s::text[])
            ORDER BY fixture_key
            """,
            ([str(user).strip() for user in fixture_users],),
        )
        rows = cursor.fetchall()
        _recipient_union(resolved, rows)
        if len(rows) != len(set(str(user).strip() for user in fixture_users)):
            raise ValueError("one or more fixture_users are unknown or inactive")

    account_ids = recipients.get("account_ids") or []
    if account_ids:
        if not isinstance(account_ids, list) or any(not str(account).strip() for account in account_ids):
            raise ValueError("recipients.account_ids must be a non-empty list")
        requested = [str(account).strip() for account in account_ids]
        cursor.execute(
            """
            SELECT a.account_id, fu.fixture_key, fu.role_key
            FROM crm.accounts a
            JOIN governance.fixture_user_owner_map m
              ON m.owner_key = a.owner AND m.active
            JOIN governance.fixture_users fu
              ON fu.fixture_key = m.fixture_key AND fu.active
            WHERE a.account_id = ANY(%s::text[])
            ORDER BY a.account_id, fu.fixture_key
            """,
            (requested,),
        )
        rows = cursor.fetchall()
        found_accounts = {str(row["account_id"] if isinstance(row, dict) else row[0]) for row in rows}
        missing = [account for account in requested if account not in found_accounts]
        if missing:
            raise ValueError("owner mapping missing for account_ids: " + ", ".join(missing))
        for row in rows:
            fixture_key = str(row["fixture_key"] if isinstance(row, dict) else row[1])
            role_key = str(row["role_key"] if isinstance(row, dict) else row[2])
            resolved[fixture_key] = {"fixture_user": fixture_key, "role_key": role_key}

    if not resolved:
        raise ValueError("at least one recipient selector is required")
    return sorted(resolved.values(), key=lambda row: row["fixture_user"])


def _selector_to_recipients(kind: str, key: str) -> dict[str, list[str]]:
    if kind == "role":
        return {"roles": [key]}
    if kind == "fixture_user":
        return {"fixture_users": [key]}
    if kind == "account_owner":
        return {"account_ids": [key]}
    raise ValueError(f"unknown recipient_kind: {kind}")


def _approval_due_stages(cursor: Any, due: dict[str, Any], approval_role: Any) -> list[dict[str, Any]]:
    role_key = approval_role_key(cursor, approval_role)
    if not role_key or role_key not in APPROVAL_ROLE_RANK:
        raise ValueError(f"unknown approval_role: {approval_role}")
    raw_hours = due.get("after_hours", [24, 48, 72])
    if not isinstance(raw_hours, list) or not raw_hours:
        raise ValueError("due.after_hours must be a non-empty list")
    start = APPROVAL_ROLE_RANK[role_key]
    chain = APPROVAL_CHAIN[start:]
    return [
        {"stage": index + 1, "after_hours": raw_hours[index], "recipient_kind": "role", "recipient_key": role}
        for index, role in enumerate(chain)
        if index < len(raw_hours)
    ]


def _generic_due_stages(due: dict[str, Any]) -> list[dict[str, Any]]:
    stages = due.get("stages")
    if not isinstance(stages, list) or not stages:
        raise ValueError("due.stages must be a non-empty list")
    result = []
    for index, stage in enumerate(stages, start=1):
        if not isinstance(stage, dict):
            raise ValueError("each due stage must be an object")
        recipient = stage.get("recipient") or {}
        selectors = [
            ("role", recipient.get("roles") or []),
            ("fixture_user", recipient.get("fixture_users") or []),
            ("account_owner", recipient.get("account_ids") or []),
        ]
        selected = [(kind, values) for kind, values in selectors if values]
        if len(selected) != 1 or len(selected[0][1]) != 1:
            raise ValueError("each due stage needs exactly one recipient selector")
        try:
            after_hours = float(stage["after_hours"])
        except (KeyError, TypeError, ValueError):
            raise ValueError("each due stage needs numeric after_hours")
        if after_hours < 0:
            raise ValueError("after_hours must not be negative")
        result.append({
            "stage": index,
            "after_hours": after_hours,
            "recipient_kind": selected[0][0],
            "recipient_key": str(selected[0][1][0]).strip(),
        })
    return result


def insert_notification(cursor: Any, *, correlation_id: str, event_key: str,
                        recipient: dict[str, str], kind: str, title: str, body: str,
                        entity: str, entity_id: str, metadata: dict[str, Any]) -> int:
    cursor.execute(
        """
        INSERT INTO governance.notifications
            (correlation_id, event_key, fixture_user, role_key, kind, title, body,
             entity, entity_id, metadata)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s::jsonb)
        ON CONFLICT (event_key, fixture_user) DO NOTHING
        RETURNING notification_id
        """,
        (correlation_id, event_key, recipient["fixture_user"], recipient["role_key"],
         kind, title, body, entity, entity_id, json.dumps(metadata, ensure_ascii=False)),
    )
    row = cursor.fetchone()
    if row:
        return int(row["notification_id"] if isinstance(row, dict) else row[0])
    cursor.execute(
        """SELECT notification_id FROM governance.notifications
           WHERE event_key = %s AND fixture_user = %s""",
        (event_key, recipient["fixture_user"]),
    )
    row = cursor.fetchone()
    return int(row["notification_id"] if isinstance(row, dict) else row[0])


def department_chat_channels(role_keys: Any) -> list[str]:
    """Map resolved recipients to the small, explicit demo channel set."""
    return sorted({
        DEPARTMENT_CHAT_ROLE_CHANNELS[str(role).strip()]
        for role in (role_keys or [])
        if str(role).strip() in DEPARTMENT_CHAT_ROLE_CHANNELS
    })


def insert_department_chat_event(cursor: Any, *, event_key: str, title: str,
                                 body: str, entity: str, entity_id: str,
                                 role_keys: Any, metadata: dict[str, Any] | None = None) -> list[int]:
    """Post one deduplicated system message per permitted department channel."""
    message_ids: list[int] = []
    for channel_key in department_chat_channels(role_keys):
        cursor.execute(
            """
            INSERT INTO governance.department_chat_messages
                (channel_key, sender_kind, sender_role_key, sender_display_name,
                 title, body, source_kind, source_id, event_key, metadata)
            VALUES (%s, 'system', 'admin_ai_ops', 'NordBrew Governance', %s, %s,
                    'notification', %s, %s, %s::jsonb)
            ON CONFLICT (event_key, channel_key) DO NOTHING
            RETURNING message_id
            """,
            (channel_key, title, body, f"{entity}:{entity_id}", event_key,
             json.dumps(metadata or {}, ensure_ascii=False)),
        )
        row = cursor.fetchone()
        if row:
            message_ids.append(int(row["message_id"] if isinstance(row, dict) else row[0]))
        else:
            cursor.execute(
                "SELECT message_id FROM governance.department_chat_messages WHERE event_key = %s AND channel_key = %s",
                (event_key, channel_key),
            )
            existing = cursor.fetchone()
            if existing:
                message_ids.append(int(existing["message_id"] if isinstance(existing, dict) else existing[0]))
    return message_ids


def create_notification_event(body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    """Create a deduplicated event and optional role-derived due stages."""
    event_key = str(body.get("event_key") or "").strip()
    kind = str(body.get("kind") or "").strip()
    title = str(body.get("title") or "").strip()
    message = str(body.get("body") or "").strip()
    entity = str(body.get("entity") or "").strip()
    entity_id = str(body.get("entity_id") or "").strip()
    correlation_id = str(body.get("correlation_id") or "").strip()
    try:
        uuid.UUID(correlation_id)
    except (ValueError, AttributeError):
        return 422, {"status": "invalid", "reason": "correlation_id must be a UUID"}
    if not event_key or not title or not message or kind not in NOTIFICATION_KINDS:
        return 422, {"status": "invalid", "reason": "event_key, kind, title and body are required"}
    if entity not in NOTIFICATION_ENTITIES or not entity_id:
        return 422, {"status": "invalid", "reason": "entity and entity_id are required"}

    try:
        with _db_connection() as connection:
            with connection.cursor() as cursor:
                recipients = resolve_recipients(cursor, body.get("recipients") or {})
                notification_ids = [insert_notification(
                    cursor, correlation_id=correlation_id, event_key=event_key,
                    recipient=recipient, kind=kind, title=title, body=message,
                    entity=entity, entity_id=entity_id, metadata=body.get("metadata") or {},
                ) for recipient in recipients]
                chat_message_ids = insert_department_chat_event(
                    cursor,
                    event_key=event_key,
                    title=title,
                    body=message,
                    entity=entity,
                    entity_id=entity_id,
                    role_keys=[recipient["role_key"] for recipient in recipients],
                    metadata={"kind": kind, **(body.get("metadata") or {})},
                )
                due_ids: list[int] = []
                due = body.get("due")
                if due is not None:
                    if not isinstance(due, dict) or not due.get("kind"):
                        raise ValueError("due.kind is required")
                    if due["kind"] == "approval_pending":
                        stages = _approval_due_stages(cursor, due, due.get("approval_role"))
                    else:
                        stages = _generic_due_stages(due)
                    current = datetime.now(timezone.utc)
                    for stage in stages:
                        due_at = current + timedelta(hours=float(stage["after_hours"]))
                        cursor.execute(
                            """
                            INSERT INTO governance.due_items
                                (due_at, entity, entity_id, kind, stage,
                                 recipient_kind, recipient_key, correlation_id, metadata)
                            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s::jsonb)
                            ON CONFLICT DO NOTHING
                            RETURNING due_id
                            """,
                            (due_at, entity, entity_id, due["kind"], stage["stage"],
                             stage["recipient_kind"], stage["recipient_key"], correlation_id,
                             json.dumps({"event_key": event_key, "title": title, "body": message,
                                         "metadata": body.get("metadata") or {}}, ensure_ascii=False)),
                        )
                        row = cursor.fetchone()
                        if row:
                            due_ids.append(int(row["due_id"] if isinstance(row, dict) else row[0]))
            connection.commit()
        return 201, {"status": "created", "idempotent": False,
                     "notification_ids": notification_ids, "due_ids": due_ids,
                     "chat_message_ids": chat_message_ids,
                     "event_key": event_key, "updated_at": now()}
    except ValueError as error:
        return 422, {"status": "invalid", "reason": str(error)}
    except Exception as error:
        return 503, {"status": "connector_unavailable", "reason": str(error)}


def notify_due_processing_error(cursor: Any, due: dict[str, Any], error: Exception) -> list[int]:
    """Keep a failed due item retryable and tell the technical admins once."""
    recipients = resolve_recipients(cursor, {"roles": ["admin_ai_ops"]})
    due_id = int(due["due_id"])
    entity = str(due["entity"])
    entity_id = str(due["entity_id"])
    notification_ids = [insert_notification(
        cursor,
        correlation_id=str(due["correlation_id"]),
        event_key=f"due:{due_id}:processing-error",
        recipient=recipient,
        kind="escalation",
        title=f"Due Item {due_id} konnte nicht verarbeitet werden",
        body=f"{entity} {entity_id}: {str(error)[:1000]}",
        entity=entity,
        entity_id=entity_id,
        metadata={"due_id": due_id, "stage": due["stage"], "error": str(error)[:1000]},
    ) for recipient in recipients]
    insert_department_chat_event(
        cursor,
        event_key=f"due:{due_id}:processing-error",
        title=f"Due Item {due_id} konnte nicht verarbeitet werden",
        body=f"{entity} {entity_id}: {str(error)[:1000]}",
        entity=entity,
        entity_id=entity_id,
        role_keys=[recipient["role_key"] for recipient in recipients],
        metadata={"due_id": due_id, "stage": due["stage"], "kind": "escalation"},
    )
    return notification_ids


def process_due_items(body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    try:
        limit = max(1, min(int(body.get("limit") or 100), 500))
    except (TypeError, ValueError):
        return 422, {"status": "invalid", "reason": "limit must be an integer"}
    processed: list[dict[str, Any]] = []
    errors: list[dict[str, Any]] = []
    try:
        with _db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    SELECT due_id, entity, entity_id, kind, stage, recipient_kind,
                           recipient_key, correlation_id, metadata
                    FROM governance.due_items
                    WHERE due_at <= now() AND fired_at IS NULL AND resolved_at IS NULL
                    ORDER BY due_at, due_id
                    FOR UPDATE SKIP LOCKED LIMIT %s
                    """,
                    (limit,),
                )
                due_rows = cursor.fetchall()
                for due in due_rows:
                    due_id = int(due["due_id"])
                    try:
                        recipients = resolve_recipients(cursor, _selector_to_recipients(
                            due["recipient_kind"], due["recipient_key"]
                        ))
                        metadata = due.get("metadata") or {}
                        source = metadata.get("metadata") or {}
                        event_key = f"due:{due_id}"
                        title = metadata.get("title") or ("Erinnerung" if due["stage"] == 1 else "Eskalation")
                        message = metadata.get("body") or "Ein Vorgang wartet auf Bearbeitung."
                        kind = "reminder" if due["stage"] == 1 else "escalation"
                        ids = [insert_notification(
                            cursor, correlation_id=str(due["correlation_id"]), event_key=event_key,
                            recipient=recipient, kind=kind, title=title, body=message,
                            entity=due["entity"], entity_id=due["entity_id"],
                            metadata={"due_id": due_id, "stage": due["stage"], **source},
                        ) for recipient in recipients]
                        chat_message_ids = insert_department_chat_event(
                            cursor,
                            event_key=event_key,
                            title=title,
                            body=message,
                            entity=due["entity"],
                            entity_id=due["entity_id"],
                            role_keys=[recipient["role_key"] for recipient in recipients],
                            metadata={"due_id": due_id, "stage": due["stage"], "kind": kind, **source},
                        )
                        cursor.execute(
                            "UPDATE governance.due_items SET fired_at = now() WHERE due_id = %s",
                            (due_id,),
                        )
                        processed.append({"due_id": due_id, "notification_ids": ids,
                                          "chat_message_ids": chat_message_ids, "stage": due["stage"]})
                    except (ValueError, KeyError) as error:
                        admin_notification_ids: list[int] = []
                        try:
                            admin_notification_ids = notify_due_processing_error(cursor, due, error)
                        except (ValueError, KeyError):
                            # A missing admin role must not turn a retryable due
                            # item into a silently successful run.
                            pass
                        errors.append({"due_id": due_id, "reason": str(error),
                                       "admin_notification_ids": admin_notification_ids})
            connection.commit()
        return 200, {"status": "processed", "processed": processed, "errors": errors,
                     "updated_at": now()}
    except Exception as error:
        return 503, {"status": "connector_unavailable", "reason": str(error)}


def resolve_due_items(body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    entity = str(body.get("entity") or "").strip()
    entity_id = str(body.get("entity_id") or "").strip()
    kind = str(body.get("kind") or "").strip()
    if entity not in NOTIFICATION_ENTITIES or not entity_id or not kind:
        return 422, {"status": "invalid", "reason": "entity, entity_id and kind are required"}
    try:
        with _db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    UPDATE governance.due_items
                    SET resolved_at = COALESCE(resolved_at, now()),
                        resolved_reason = COALESCE(%s, resolved_reason)
                    WHERE entity = %s AND entity_id = %s AND kind = %s
                      AND resolved_at IS NULL
                    RETURNING due_id
                    """,
                    (str(body.get("reason") or "") or None, entity, entity_id, kind),
                )
                due_ids = [int(row["due_id"] if isinstance(row, dict) else row[0]) for row in cursor.fetchall()]
            connection.commit()
        return 200, {"status": "resolved", "entity": entity, "entity_id": entity_id,
                     "kind": kind, "due_ids": due_ids, "updated_at": now()}
    except Exception as error:
        return 503, {"status": "connector_unavailable", "reason": str(error)}


def catalog_rows() -> list[dict[str, Any]]:
    return db_rows("product_catalog") or catalog_rows_from_file()


def fixture_records() -> dict[str, list[dict[str, Any]]]:
    local = read_json(FIXTURE_DIR / "records.json", {})
    for kind in local:
        local[kind] = db_rows(kind) or local.get(kind, [])
    return local


def seed_normalized(connection: Any, catalog: list[dict[str, Any]], records: dict[str, list[dict[str, Any]]]) -> bool:
    """Upsert the local fixture envelope into the normalized local model.

    The function is deliberately a no-op when the migration is not present so
    older named volumes remain usable until bootstrap-phase1.sh is run.
    """
    with connection.cursor() as cursor:
        cursor.execute("SELECT to_regclass('crm.products')")
        if cursor.fetchone()[0] is None:
            return False
        cursor.execute("SELECT EXISTS (SELECT 1 FROM crm.import_runs WHERE mode = 'connector_export')")
        if cursor.fetchone()[0]:
            return True

        for row in catalog:
            product_id = row.get("product_id")
            if not product_id:
                continue
            cursor.execute(
                """
                INSERT INTO crm.products
                    (product_id, name, category, summary, people_from, people_to,
                     purchase_price, rental_price, availability, unit, active)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, TRUE)
                ON CONFLICT (product_id) DO UPDATE SET
                    name = EXCLUDED.name, category = EXCLUDED.category,
                    summary = EXCLUDED.summary, people_from = EXCLUDED.people_from,
                    people_to = EXCLUDED.people_to, purchase_price = EXCLUDED.purchase_price,
                    rental_price = EXCLUDED.rental_price, availability = EXCLUDED.availability,
                    unit = EXCLUDED.unit, active = TRUE, updated_at = now()
                """,
                (product_id, row.get("name") or product_id, row.get("category") or "unbekannt",
                 row.get("summary"), row.get("people_from"), row.get("people_to"),
                 row.get("purchase_price"), row.get("rental_price"), row.get("availability"),
                 row.get("unit")),
            )

        # Customers are no longer created separately: the main site in
        # crm.accounts is the customer. The fixture entries stay reachable
        # through local_knowledge_records.

        for row in records.get("suppliers", records.get("purchasing", [])):
            supplier_id = row.get("supplier_id")
            if not supplier_id:
                continue
            cursor.execute(
                """
                INSERT INTO crm.suppliers (supplier_id, name, status, lead_time_days)
                VALUES (%s, %s, %s, %s)
                ON CONFLICT (supplier_id) DO UPDATE SET
                    name = EXCLUDED.name, status = EXCLUDED.status,
                    lead_time_days = EXCLUDED.lead_time_days, updated_at = now()
                """,
                (supplier_id, row.get("supplier") or row.get("name") or supplier_id,
                 row.get("status") or "aktiv", row.get("lead_time_days")),
            )

        for row in records.get("opportunities", []):
            opportunity_id = row.get("opportunity_id")
            if not opportunity_id:
                continue
            cursor.execute(
                """
                INSERT INTO crm.opportunities
                    (opportunity_id, customer_id, account_id, title, phase, status, owner, notes)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (opportunity_id) DO UPDATE SET
                    customer_id = EXCLUDED.customer_id, account_id = EXCLUDED.account_id,
                    title = EXCLUDED.title, phase = EXCLUDED.phase, status = EXCLUDED.status,
                    owner = EXCLUDED.owner, notes = EXCLUDED.notes, updated_at = now()
                """,
                (opportunity_id, row.get("customer_id"), row.get("account_id"),
                 row.get("title") or opportunity_id, row.get("phase") or "Qualifizierung",
                 row.get("status") or "offen", row.get("owner"), row.get("notes")),
            )

        for row in records.get("offers", []):
            offer_id = row.get("reference") or row.get("offer_id")
            if not offer_id:
                continue
            revision = int(row.get("revision") or 1)
            cursor.execute(
                """
                INSERT INTO crm.offers
                    (offer_id, revision, opportunity_id, customer_id, account_id, title,
                     status, owner, pdf_link, approval_status, approval_role,
                     discount_percent, discount_rule)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (offer_id, revision) DO UPDATE SET
                    opportunity_id = EXCLUDED.opportunity_id, customer_id = EXCLUDED.customer_id,
                    account_id = EXCLUDED.account_id, title = EXCLUDED.title,
                    status = EXCLUDED.status, owner = EXCLUDED.owner,
                    pdf_link = EXCLUDED.pdf_link, approval_status = EXCLUDED.approval_status,
                    approval_role = EXCLUDED.approval_role,
                    discount_percent = EXCLUDED.discount_percent,
                    discount_rule = EXCLUDED.discount_rule,
                    updated_at = now()
                """,
                (offer_id, revision, row.get("opportunity_id"), row.get("customer_id"),
                 row.get("account_id"), row.get("title") or offer_id, row.get("status") or "Entwurf",
                 row.get("owner"), row.get("pdf_link"), row.get("approval_status"),
                 row.get("approval_role"), row.get("discount_percent"), row.get("discount_rule")),
            )

        for row in records.get("contracts", []):
            contract_id = row.get("reference") or row.get("contract_id")
            customer_id = row.get("customer_id")
            if not contract_id or not customer_id:
                continue
            cursor.execute(
                """
                INSERT INTO crm.contracts
                    (contract_id, revision, offer_id, offer_revision, customer_id, account_id,
                     status, owner, maintenance_next, document_link, pdf_link)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (contract_id) DO UPDATE SET
                    revision = EXCLUDED.revision, offer_id = EXCLUDED.offer_id,
                    offer_revision = EXCLUDED.offer_revision, customer_id = EXCLUDED.customer_id,
                    account_id = EXCLUDED.account_id, status = EXCLUDED.status,
                    owner = EXCLUDED.owner, maintenance_next = EXCLUDED.maintenance_next,
                    document_link = EXCLUDED.document_link, pdf_link = EXCLUDED.pdf_link,
                    updated_at = now()
                """,
                (contract_id, int(row.get("revision") or 1), row.get("offer_id"),
                 row.get("offer_revision"), customer_id, row.get("account_id"),
                 row.get("status") or "Entwurf", row.get("owner"), row.get("maintenance_next"),
                 f"/v1/documents/{contract_id}.docx", f"/v1/documents/{contract_id}.pdf"),
            )

        for row in records.get("inventory", []):
            product_id = row.get("product_id")
            if not product_id:
                continue
            cursor.execute(
                """
                INSERT INTO crm.inventory (product_id, stock, reorder_level, reorder_quantity)
                VALUES (%s, %s, %s, %s)
                ON CONFLICT (product_id) DO UPDATE SET
                    stock = EXCLUDED.stock, reorder_level = EXCLUDED.reorder_level,
                    reorder_quantity = EXCLUDED.reorder_quantity, updated_at = now()
                """,
                (product_id, row.get("stock") or 0, row.get("reorder_level") or 0, row.get("reorder_quantity")),
            )

        for row in records.get("orders", []):
            order_id = row.get("order_id")
            if not order_id:
                continue
            cursor.execute(
                """
                INSERT INTO crm.orders (order_id, customer_id, account_id, status, owner)
                VALUES (%s, %s, %s, %s, %s)
                ON CONFLICT (order_id) DO UPDATE SET
                    customer_id = EXCLUDED.customer_id, account_id = EXCLUDED.account_id,
                    status = EXCLUDED.status, owner = EXCLUDED.owner, updated_at = now()
                """,
                (order_id, row.get("customer_id"), row.get("account_id"),
                 row.get("status") or "offen", row.get("owner")),
            )

        for row in records.get("tickets", []):
            ticket_id = row.get("ticket_id")
            if not ticket_id:
                continue
            cursor.execute(
                """
                INSERT INTO crm.tickets
                    (ticket_id, customer_id, account_id, contact_id, contract_id, title, status, priority, owner)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (ticket_id) DO UPDATE SET
                    customer_id = EXCLUDED.customer_id, account_id = EXCLUDED.account_id,
                    contact_id = EXCLUDED.contact_id, contract_id = EXCLUDED.contract_id,
                    title = EXCLUDED.title, status = EXCLUDED.status, priority = EXCLUDED.priority,
                    owner = EXCLUDED.owner, updated_at = now()
                """,
                (ticket_id, row.get("customer_id"), row.get("account_id"), row.get("contact_id"),
                 row.get("contract_id"), row.get("title") or ticket_id, row.get("status") or "offen",
                 row.get("priority") or "normal", row.get("owner")),
            )

        for row in records.get("templates", []):
            template_id = row.get("template_id")
            if not template_id:
                continue
            cursor.execute(
                """
                INSERT INTO crm.templates (template_id, kind, name, format, status, source_path, version)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (template_id) DO UPDATE SET
                    kind = EXCLUDED.kind, name = EXCLUDED.name, format = EXCLUDED.format,
                    status = EXCLUDED.status, source_path = EXCLUDED.source_path,
                    version = EXCLUDED.version, updated_at = now()
                """,
                (template_id, row.get("kind") or "offer", row.get("name") or template_id,
                 row.get("format") or "unknown", row.get("status") or "aktiv",
                 row.get("source_path"), row.get("version")),
            )

        counts = {kind: len(rows) for kind, rows in records.items()}
        counts["product_catalog"] = len(catalog)
        cursor.execute(
            """
            INSERT INTO crm.import_runs (source_name, source_version, mode, row_counts)
            VALUES (%s, %s, 'fixture', %s::jsonb)
            ON CONFLICT (source_name, source_version) DO UPDATE SET
                imported_at = now(), row_counts = EXCLUDED.row_counts
            """,
            ("local-provider", "fixture-2026-12-09", json.dumps(counts)),
        )
    return True


def principal_role(body: dict[str, Any]) -> str | None:
    principal = body.get("principal") or {}
    account_key = principal.get("fixture_user") or principal.get("external_user_id")
    account = DEMO_USERS.get(str(account_key))
    supplied_role = principal.get("role_key") or body.get("role_key")
    if account and supplied_role and supplied_role != account["role_key"]:
        return None
    role = account["role_key"] if account else supplied_role
    return role if role in ROLES else None


def format_price(value: Any) -> str:
    if value is None or value == "":
        return "nicht angegeben"
    return f"{value:g}" if isinstance(value, float) else str(value)


def answer_catalog(question: str) -> tuple[str, list[dict[str, Any]]]:
    rows = catalog_rows()
    match = re.search(r"(?:für|fuer|mit)\s+([0-9]+)(?:\s*(?:bis|[-–])\s*([0-9]+))?", question, re.I)
    if match:
        start, end = int(match.group(1)), int(match.group(2) or match.group(1))
        rows = [r for r in rows if r.get("people_from") is not None and r.get("people_to") is not None
                and r["people_from"] <= end and r["people_to"] >= start]
        label = f" für {start} bis {end} Personen" if start != end else f" für {start} Personen"
    else:
        label = ""
    if not rows:
        return f"Im Produktkatalog wurden{label} keine passenden Produkte gefunden.", []
    lines = []
    for row in rows:
        people = ""
        if row.get("people_from") is not None and row.get("people_to") is not None:
            people = f"{row['people_from']}–{row['people_to']} Personen; "
        lines.append(f"{row.get('name')} ({row.get('product_id')}) – {people}Kauf {format_price(row.get('purchase_price'))}; Miete {format_price(row.get('rental_price'))}; Verfügbarkeit {format_price(row.get('availability'))}")
    return f"Im Produktkatalog{label} gefunden:\n" + "\n".join(lines), rows


def question_text(body: dict[str, Any]) -> str:
    return str(body.get("question") or body.get("query", {}).get("text") or body.get("request", {}).get("text") or "").strip()


def greeting_response(role: str | None) -> dict[str, Any]:
    return {
        "status": "answered",
        "answer": ROLE_GREETINGS.get(role, "Hallo! Ich kann dir Fragen zum Produktkatalog und zu den für deine Rolle freigegebenen Demo-Daten beantworten."),
        "role_key": role or "public",
        "response_mode": "local_rule",
        "source_evidence": {
            "source_id": "local_knowledge",
            "display_name": "Lokale NordBrew-Wissensbasis",
            "version": "snapshot-2026-12-09",
            "read_at": now(),
        },
    }


def contract_draft_rows(body: dict[str, Any], role: str | None) -> list[dict[str, Any]]:
    """Return live, role-filtered contract drafts with their waiting age."""
    if role is None:
        return []
    principal = body.get("principal") or {}
    fixture_user = str(principal.get("fixture_user") or principal.get("external_user_id") or "").strip()
    parameters: list[Any] = []
    owner_filter = ""
    if role == "sales":
        owner_key = owner_key_for_fixture(fixture_user) or fixture_user
        parameters.append(owner_key)
        owner_filter = f"AND c.owner = %s"
    try:
        import psycopg
        from psycopg.rows import dict_row

        with psycopg.connect(host=DB_HOST, port=DB_PORT, dbname=DB_NAME, user=DB_USER,
                             password=DB_PASSWORD, connect_timeout=3,
                             row_factory=dict_row) as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    f"""
                    SELECT c.contract_id, c.revision, c.status, c.owner,
                           c.account_id, a.company, c.created_at, c.drafted_at,
                           COALESCE(c.drafted_at, c.created_at) AS draft_since,
                           EXTRACT(EPOCH FROM (now() - COALESCE(c.drafted_at, c.created_at))) / 3600
                               AS draft_age_hours
                      FROM crm.contracts c
                      LEFT JOIN crm.accounts a ON a.account_id = c.account_id
                     WHERE lower(c.status) IN ('entwurf', 'versand vorbereitet', 'draft', 'draft erstellt')
                       {owner_filter}
                     ORDER BY COALESCE(c.drafted_at, c.created_at) ASC, c.contract_id
                    """,
                    parameters,
                )
                rows = []
                for row in cursor.fetchall():
                    payload = dict(row)
                    for key, value in list(payload.items()):
                        if isinstance(value, Decimal):
                            payload[key] = float(value)
                        elif hasattr(value, "isoformat"):
                            payload[key] = value.isoformat()
                    rows.append(payload)
                return rows
    except Exception as error:
        print(f"local-provider: contract draft lookup unavailable: {error}", flush=True)
        return []


def contract_draft_response(body: dict[str, Any], role: str) -> dict[str, Any]:
    rows = contract_draft_rows(body, role)
    if not rows:
        answer = "Aktuell liegen keine offenen Vertragsentwürfe im Draft."
    else:
        lines = []
        for row in rows:
            age = float(row.get("draft_age_hours") or 0)
            age_text = f"{age:.1f} Stunden" if age < 48 else f"{age / 24:.1f} Tage"
            company = row.get("company") or row.get("account_id") or "ohne Account"
            lines.append(
                f"{row.get('contract_id')} – {company} – seit {age_text} im Draft; "
                f"zuständig: {row.get('owner') or 'nicht zugewiesen'}"
            )
        answer = f"{len(rows)} offene Vertragsentwürfe müssen noch bearbeitet oder versendet werden:\n" + "\n".join(lines)
    return {
        "status": "answered",
        "answer": answer,
        "records": rows,
        "role_key": role,
        "response_mode": "local_rule",
        "source_evidence": {
            "source_id": "contracts_and_documents",
            "display_name": "Lokale CRM-Verträge",
            "version": "live-crm",
            "read_at": now(),
        },
    }


def identity_response(body: dict[str, Any], role: str) -> dict[str, Any]:
    """Answer identity questions from the authenticated demo principal."""
    principal = body.get("principal") or {}
    fixture_user = str(principal.get("fixture_user") or principal.get("external_user_id") or "").strip()
    account = DEMO_USERS.get(fixture_user)
    role_label = account["role_label"] if account else ROLE_LABELS.get(role, role)
    display_name = account["display_name"] if account else "Demo-Nutzer"
    question = question_text(body)
    if re.search(r"\b(who am i|what(?:'s| is) my role|my role)\b", question, re.I):
        answer = f"You are {display_name}. Your role is {role_label} ({role})."
    else:
        answer = f"Du bist {display_name}. Deine Rolle ist {role_label} ({role})."
    return {
        "status": "answered",
        "answer": answer,
        "role_key": role,
        "fixture_user": fixture_user or None,
        "response_mode": "local_rule",
        "source_evidence": {
            "source_id": "local_identity",
            "display_name": "Lokale Demo-Identität",
            "version": "fixture-users-2026-12-09",
            "read_at": now(),
        },
    }


def llm_context(result: dict[str, Any]) -> str:
    records = result.get("records")
    if not isinstance(records, list):
        records = []
    # Keep prompts bounded and send only server-side, role-filtered records.
    if result.get("source_evidence", {}).get("source_id") == "product_catalog":
        fields = ("name", "people_from", "people_to", "purchase_price", "rental_price", "availability")
        records = [{key: row.get(key) for key in fields} for row in records]
    context = json.dumps(records[:16], ensure_ascii=False, separators=(",", ":"))
    return context[:3200]


def discover_local_model() -> tuple[str, str]:
    """Only choose an installed model that can generate text locally."""
    if not OLLAMA_URL:
        return "", "unavailable"
    try:
        with urlopen(f"{OLLAMA_URL}/api/tags", timeout=4) as response:
            models = json.load(response)["models"]
    except (OSError, ValueError, KeyError, TypeError):
        return "", "unavailable"
    for item in sorted(models, key=lambda m: (m.get("name") == PREFERRED_MODEL,
                                              m.get("modified_at", "")), reverse=True):
        name = item.get("name", "")
        if not name or "cloud" in name.lower() or item.get("remote_host"):
            continue
        request = Request(f"{OLLAMA_URL}/api/show", data=json.dumps({"model": name}).encode(),
                          headers={"Content-Type": "application/json"})
        try:
            with urlopen(request, timeout=4) as response:
                info = json.load(response)
            if "completion" in info.get("capabilities", []) and not info.get("remote_host"):
                return name, "available"
        except (OSError, ValueError, TypeError):
            continue
    return "", "missing"


def call_local_llm(question: str, result: dict[str, Any]) -> str | None:
    global MODEL_STATUS
    if not OLLAMA_URL or not OLLAMA_MODEL:
        return None
    system = (
        "Du bist der lokale Wissensassistent von NordBrew. "
        "Antworte in der Sprache der Frage. Nutze ausschließlich den bereitgestellten Kontext; "
        "erfinde keine Preise, Verfügbarkeiten, Rollen, Kunden oder Dokumente. "
        "Wenn der Kontext nicht reicht, sage das klar. Formuliere kurz und verständlich."
    )
    prompt = (
        f"Frage:\n{question}\n\n"
        f"Rollen-gefilterter Kontext aus der lokalen Wissensbasis:\n{llm_context(result)}\n\n"
        "Quellenhinweis: " + json.dumps(result.get("source_evidence") or {}, ensure_ascii=False)
    )
    payload = json.dumps({
        "model": OLLAMA_MODEL,
        "stream": False,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": prompt},
        ],
        "think": False,
        "options": {"temperature": 0.1, "num_predict": 128, "num_ctx": 2048},
    }).encode("utf-8")
    request = Request(
        f"{OLLAMA_URL}/api/chat",
        data=payload,
        headers={"content-type": "application/json"},
        method="POST",
    )
    try:
        with urlopen(request, timeout=OLLAMA_TIMEOUT_SECONDS) as response:
            parsed = json.loads(response.read().decode("utf-8"))
        answer = parsed.get("message", {}).get("content") if isinstance(parsed, dict) else None
        MODEL_STATUS = "verified" if str(answer or "").strip() else "empty_response"
        return str(answer or "").strip() or None
    except (HTTPError, URLError, TimeoutError, OSError, json.JSONDecodeError) as error:
        MODEL_STATUS = "inference_failed"
        print(f"local-provider: Ollama fallback active: {error}", flush=True)
        return None


def deterministic_query(body: dict[str, Any]) -> dict[str, Any]:
    question = question_text(body)
    requested_sources = body.get("source_ids") or body.get("query", {}).get("source_ids")
    source_ids = requested_sources or []
    role = principal_role(body)
    public = body.get("source") == "website-public" or body.get("public") is True
    if not question:
        return {"status": "denied", "answer": "Bitte stelle eine konkrete Frage.", "source_evidence": {"read_at": now()}}
    if public and (SENSITIVE.search(question) or source_ids != ["product_catalog"]):
        return {"status": "denied", "answer": "Im öffentlichen Chat sind nur generische Fragen zum Produktkatalog erlaubt.", "source_evidence": {"read_at": now()}}
    if public:
        answer, rows = answer_catalog(question)
        return {"status": "answered", "response_mode": "local_rule", "role_key": "public",
                "answer": answer, "records": rows,
                "source_evidence": {"source_id": "product_catalog", "read_at": now()}}
    if role is None:
        return {"status": "denied", "answer": "Keine freigegebene Demo-Rolle erkannt.", "source_evidence": {"read_at": now()}}
    if re.search(r"wer\s+bin\s+ich|meine\s+rolle|welche\s+rolle|who\s+am\s+i|what(?:'s|\s+is)\s+my\s+role|\bmy\s+role\b", question, re.I):
        return identity_response(body, role)
    if re.search(r"vertr(?:ag|äg|aeg).*(?:draft|entwurf|entwürf|raus|versand|liegen|seit wann)|(?:draft|entwurf|entwürf).*(?:vertr(?:ag|äg|aeg)|liegen|seit wann)", question, re.I):
        return contract_draft_response(body, role)
    if re.fullmatch(r"(?:hallo|hi|hey|moin|servus|guten morgen|guten tag|guten abend)(?:[!. ]*)", question, re.I):
        return greeting_response(role)
    if not source_ids:
        if re.search(r"opportunit|pipeline|verkaufschance|angebot|offer|contract|vertr(?:ag|äg|aeg)|pdf", question, re.I):
            source_ids = ["customer_database_sales"]
        elif re.search(r"produkt|katalog|maschine|kaffee|büro|buero|person|miete|kauf|preis", question, re.I):
            source_ids = ["product_catalog"]
    if source_ids == ["product_catalog"]:
        answer, rows = answer_catalog(question)
        return {"status": "answered", "answer": answer, "records": rows, "role_key": role or "public",
                "source_evidence": {"source_id": "product_catalog", "display_name": "Lokaler Produktkatalog",
                                    "version": "snapshot-2026-12-09", "read_at": now()}}
    lowered = question.lower()
    kind, source_id, label = None, None, None
    if re.search(r"opportunit|pipeline|verkaufschance", lowered):
        kind, source_id, label = "opportunities", "customer_database_sales", ("Verkaufschance", "Verkaufschancen")
    elif re.search(r"angebot|offer|pdf", lowered):
        kind, source_id, label = "offers", "offers_and_documents", ("Angebot", "Angebote")
    elif re.search(r"vertr(?:ag|äg|aeg)|contract|wartung", lowered):
        kind, source_id, label = "contracts", "contracts_and_documents", ("Vertrag", "Verträge")
    elif re.search(r"ticket|störung|stoerung", lowered):
        kind, source_id, label = "tickets", "tickets", ("Ticket", "Tickets")
    elif re.search(r"lager|bestand", lowered):
        kind, source_id, label = "inventory", "inventory", ("Bestandsdatensatz", "Bestandsdatensätze")
    elif re.search(r"lieferant|einkauf|bestellung", lowered):
        kind, source_id, label = "purchasing", "purchasing", ("Einkaufsdatensatz", "Einkaufsdatensätze")
    if kind:
        live_rows = normalized_rows(kind)
        fallback = fixture_records() if live_rows is None else {}
        all_rows = live_rows if live_rows is not None else fallback.get(kind, [])
        principal = body.get("principal") or {}
        fixture_user = str(principal.get("fixture_user") or principal.get("external_user_id") or "").strip()
        owner_key = owner_key_for_fixture(fixture_user) if role == "sales" else None
        visible = all_rows if role in {"teamlead_sales", "ceo"} else [
            row for row in all_rows
            if not row.get("owner")
            or str(row.get("owner")) == fixture_user
            or (owner_key and str(row.get("owner")) == owner_key)
        ]
        only_open = bool(re.search(r"\b(?:offen\w*|open)\b", lowered))
        if only_open:
            closed = {"gewonnen", "verloren", "abgelehnt", "rejected", "unterzeichnet", "aktiv",
                      "abgeschlossen", "storniert", "beendet", "kündigung eingegangen", "closed", "signed"}
            if kind in {"offers", "contracts"}:
                latest = {}
                for row in sorted(visible, key=lambda r: int(r.get("revision") or 0)):
                    latest[row.get("reference") or row.get("offer_id") or row.get("contract_id")] = row
                visible = list(latest.values())
            if kind == "offers":
                contracts = normalized_rows("contracts") if live_rows is not None else fallback.get("contracts")
                converted = {c.get("offer_id") for c in contracts or [] if c.get("offer_id")}
                visible = [r for r in visible if (r.get("reference") or r.get("offer_id")) not in converted]
            visible = [r for r in visible if not r.get("signed_at") and
                       not any(str(r.get(key) or "").lower() in closed for key in ("status", "phase", "approval_status"))]
        elif kind == "contracts" and re.search(r"\b(?:aktiv\w*|active)\b", lowered):
            visible = [r for r in visible if str(r.get("status")).lower() in {"aktiv", "active"}]
        ids = [r.get("reference") or r.get("opportunity_id") for r in visible]
        state = "offen" if only_open else "sichtbar"
        noun = label[0 if len(visible) == 1 else 1]
        answer = f"Für deine Rolle {'ist' if len(visible) == 1 else 'sind'} {len(visible)} {noun} {state}."
        if any(ids):
            answer += " " + ", ".join(str(key) for key in ids if key)
        return {"status": "answered", "response_mode": "local_rule", "answer": answer, "records": visible,
                "role_key": role, "source_evidence": {"source_id": source_id,
                    "display_name": "Lokales CRM" if live_rows is not None else "Lokaler strukturierter Snapshot",
                    "version": "live-crm" if live_rows is not None else "snapshot-2026-12-09", "read_at": now()}}
    return {"status": "answered", "answer": "Die lokale Wissensquelle kennt dazu im Demo-Snapshot noch keinen strukturierten Datensatz.",
            "role_key": role, "source_evidence": {"source_id": "local_snapshot", "display_name": "Lokaler NordBrew Snapshot", "read_at": now()}}


def query(body: dict[str, Any]) -> dict[str, Any]:
    result = deterministic_query(body)
    if result.get("status") != "answered":
        return result
    question = question_text(body)
    # Simple catalog lookups stay deterministic so prices and ranges remain exact.
    simple_lookup = bool(re.search(r"(?:für|fuer|mit)\s+[0-9]+|(?:produkt|katalog)\s+(?:liste|ausgabe|preise)", question, re.I))
    if simple_lookup or result.get("response_mode") == "local_rule":
        result.setdefault("response_mode", "local_rule")
        return result
    answer = call_local_llm(question, result)
    if answer:
        return {**result, "answer": answer, "response_mode": "local_llm", "llm_model": OLLAMA_MODEL}
    result["response_mode"] = "deterministic_fallback"
    return result


def write_docx(path: Path, title: str, text: str) -> None:
    content = "<w:document xmlns:w='http://schemas.openxmlformats.org/wordprocessingml/2006/main'><w:body>"
    for paragraph in [title, *text.splitlines()]:
        escaped = (paragraph.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))
        content += f"<w:p><w:r><w:t>{escaped}</w:t></w:r></w:p>"
    content += "</w:body></w:document>"
    path.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("[Content_Types].xml", "<?xml version='1.0'?><Types xmlns='http://schemas.openxmlformats.org/package/2006/content-types'><Default Extension='rels' ContentType='application/vnd.openxmlformats-package.relationships+xml'/><Override PartName='/word/document.xml' ContentType='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'/></Types>")
        archive.writestr("_rels/.rels", """<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
        </Relationships>""")
        archive.writestr("word/document.xml", content)


def write_pdf(path: Path, title: str, text: str) -> None:
    """Render wrapped A4 pages in the local image without an office installation."""
    import textwrap

    def pdf_text(value: str) -> bytes:
        return value.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)").encode("cp1252", "replace")

    lines = [line for paragraph in [title, *text.replace("−", "-").splitlines()]
             for line in (textwrap.wrap(paragraph, width=82) or [""])]
    pages = [lines[i:i + 48] for i in range(0, len(lines), 48)]
    kids = " ".join(f"{4 + 2 * i} 0 R" for i in range(len(pages)))
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        f"<< /Type /Pages /Kids [{kids}] /Count {len(pages)} >>".encode(),
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>",
    ]
    for index, page in enumerate(pages):
        commands = [b"BT /F1 10 Tf 48 790 Td 15 TL"]
        commands.extend(b"(" + pdf_text(line) + b") Tj T*" for line in page)
        commands.append(f"ET BT /F1 9 Tf 48 36 Td (NordBrew    {index + 1} / {len(pages)}) Tj ET".encode())
        stream = b"\n".join(commands)
        objects.extend([
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> "
            + f"/Contents {5 + 2 * index} 0 R >>".encode(),
            b"<< /Length " + str(len(stream)).encode() + b" >>\nstream\n" + stream + b"\nendstream",
        ])
    path.parent.mkdir(parents=True, exist_ok=True)
    document = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for number, obj in enumerate(objects, 1):
        offsets.append(len(document))
        document.extend(f"{number} 0 obj\n".encode() + obj + b"\nendobj\n")
    xref = len(document)
    document.extend(f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode())
    document.extend(b"".join(f"{offset:010d} 00000 n \n".encode() for offset in offsets[1:]))
    document.extend(f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode())
    path.write_bytes(document)


def handle_document(body: dict[str, Any]) -> dict[str, Any]:
    reference = str(body.get("reference") or f"DEMO-{uuid.uuid4().hex[:8].upper()}")
    title = str(body.get("title") or reference)
    text = str(body.get("text") or "NordBrew Demo-Dokument")
    DOC_DIR.mkdir(parents=True, exist_ok=True)
    stem = DOC_DIR / reference
    html = stem.with_suffix(".html")
    docx = stem.with_suffix(".docx")
    html.write_text(f"<html><body><h1>{escape(title)}</h1><p>{escape(text).replace(chr(10), '<br>')}</p></body></html>", encoding="utf-8")
    write_docx(docx, title, text)
    pdf = stem.with_suffix(".pdf")
    write_pdf(pdf, title, text)
    return {"status": "created", "reference": reference, "files": [str(p.name) for p in (html, docx, pdf) if p.exists()], "updated_at": now()}


def ensure_offer_documents(connection: Any) -> int:
    """Repair missing local offer documents from the versioned demo snapshot."""
    repaired = 0
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT o.offer_id, o.revision, o.opportunity_id, o.account_id,
                   o.title, o.net_total, o.discount_percent, o.document_link,
                   o.pdf_link, a.company
              FROM crm.offers o
              LEFT JOIN crm.accounts a ON a.account_id = o.account_id
             WHERE o.pdf_link IS NULL OR btrim(o.pdf_link) = ''
             ORDER BY o.offer_id, o.revision
            """,
        )
        offers = cursor.fetchall()
        for offer in offers:
            offer_id = str(offer["offer_id"] if isinstance(offer, dict) else offer[0])
            revision = int(offer["revision"] if isinstance(offer, dict) else offer[1] or 1)
            opportunity_id = offer["opportunity_id"] if isinstance(offer, dict) else offer[2]
            account_id = offer["account_id"] if isinstance(offer, dict) else offer[3]
            title = offer["title"] if isinstance(offer, dict) else offer[4]
            net_total = offer["net_total"] if isinstance(offer, dict) else offer[5]
            discount = offer["discount_percent"] if isinstance(offer, dict) else offer[6]
            company = offer["company"] if isinstance(offer, dict) else offer[9]
            reference = offer_id if revision == 1 else f"{offer_id}-r{revision}"
            cursor.execute(
                """
                SELECT source_product_name, product_id, quantity
                  FROM crm.offer_positions
                 WHERE offer_id = %s AND revision = %s
                 ORDER BY position_id
                """,
                (offer_id, revision),
            )
            positions = cursor.fetchall()
            position_names = []
            for position in positions:
                if isinstance(position, dict):
                    position_names.append(str(position.get("source_product_name") or position.get("product_id") or "Position"))
                else:
                    position_names.append(str(position[0] or position[1] or "Position"))
            rendered = handle_document({
                "reference": reference,
                "title": f"{offer_id} Angebot {company or opportunity_id or ''}".strip(),
                "text": render_template_text(
                    cursor,
                    "offer",
                    {
                        "offer_title": f"{offer_id} Angebot {company or opportunity_id or ''}".strip(),
                        "company": company or account_id or "unbekannter Account",
                        "opportunity_id": opportunity_id or "",
                        "positions": ", ".join(position_names),
                        "net_total": net_total or 0,
                        "discount": f"{discount or 0}%",
                    },
                    f"Angebot für {company or account_id or opportunity_id}\nWert netto: {net_total or 0}\nRabatt: {discount or 0}%",
                ),
            })
            cursor.execute(
                """
                UPDATE crm.offers
                   SET document_link = COALESCE(NULLIF(document_link, ''), %s),
                       pdf_link = COALESCE(NULLIF(pdf_link, ''), %s),
                       updated_at = now()
                 WHERE offer_id = %s AND revision = %s
                """,
                (f"/v1/documents/{reference}.docx", f"/v1/documents/{reference}.pdf", offer_id, revision),
            )
            repaired += 1
            print(f"local-provider: repaired offer documents {offer_id} revision {revision}: {rendered['files']}", flush=True)
    return repaired


def render_template_text(cursor: Any, kind: str, values: dict[str, Any], fallback: str) -> str:
    """Use the active local template while keeping generated demo files text-safe."""
    cursor.execute(
        """
        SELECT content_html FROM crm.templates
         WHERE kind = %s AND status IN ('aktiv', 'lokal verfügbar')
         ORDER BY updated_at DESC, template_id
         LIMIT 1
        """,
        (kind,),
    )
    row = cursor.fetchone()
    content = str(row["content_html"] if isinstance(row, dict) else row[0]) if row else fallback
    content = re.sub(r"<br\s*/?>|</(?:p|h[1-6]|tr|div|li)>", "\n", content, flags=re.I)
    content = re.sub(r"</(?:th|td)>\s*<(?:th|td)[^>]*>", " | ", content, flags=re.I)
    content = unescape(re.sub(r"<[^>]+>", "", content)).replace("\\n", "\n")

    def fill(line: str, fields: dict[str, Any]) -> str:
        def resolve(match: re.Match) -> str:
            key = match.group(1).strip()
            if key not in fields:
                raise ValueError(f"Unbekanntes Vorlagenfeld: {key}")
            value = fields[key]
            return "offen" if value is None else str(value)
        return re.sub(r"{{([^{}]+)}}", resolve, line)

    lines = []
    for line in content.splitlines():
        if "{{pos_" in line:
            lines.extend(fill(line, {**values, **item}) for item in values["items"])
        elif line.strip():
            lines.append(fill(line.strip(), values))
    return "\n".join(lines)


def contract_fields(cursor, offer, customer, positions, contract_id, contract_type, term, package, costs):
    cursor.execute("SELECT * FROM crm.accounts WHERE account_id=%s", (offer["account_id"],))
    site = cursor.fetchone() or customer
    cursor.execute("SELECT * FROM crm.contacts WHERE contact_id=%s", (offer["contact_id"],))
    contact = cursor.fetchone() or {}
    cursor.execute("""SELECT f.display_name FROM governance.fixture_user_owner_map m
                      JOIN governance.fixture_users f USING (fixture_key)
                      WHERE m.owner_key=%s AND m.active AND f.active ORDER BY m.fixture_key LIMIT 1""",
                   (offer["owner"],))
    owner = cursor.fetchone() or {}

    def money(amount):
        return f"{amount:,.2f}".translate(str.maketrans(".,", ",.")) + " €"

    items = []
    amounts = {7: Decimal(0), 19: Decimal(0)}
    base = Decimal(0)
    for number, item in enumerate(positions, 1):
        kind = item["product_type"]
        net = item["net_total"]
        basis = item["base_net"] if item["base_net"] is not None else net
        if kind in {"Kauf", "Verbrauchsmaterial"}:
            base += basis
            rate = item["tax_rate_percent"]
            if rate not in amounts:
                raise ValueError("Für die Vertragsvorlage fehlt ein unterstützter Steuersatz.")
            amounts[rate] += net
        months = item["rental_months"] if kind != "Kauf" else None
        unit = item[{"Verbrauchsmaterial": "purchase_price", "Kauf": "purchase_price", "Miete": "rental_price", "Service": "service_price"}[kind]]
        items.append(dict(pos_nr=number, pos_produkt=item["product_name"], pos_menge=item["quantity"],
                          pos_einheit=item["unit"], pos_art=kind, pos_laufzeit=f"{months} Monate" if months else "–",
                          pos_einzelpreis_netto=money(unit if unit is not None else basis / item["quantity"]),
                          pos_position_netto=money(net)))
    vat = {r: (n * r / 100).quantize(Decimal("0.01")) for r, n in amounts.items()}
    monthly = costs["Miete"] + costs["Service"]
    monthly_tax = (monthly * Decimal("0.19")).quantize(Decimal("0.01"))
    return dict(
        items=items, status_hinweis="Vertragsentwurf · offene Angaben vor Unterzeichnung ergänzen",
        kunde_firma=customer["company"], kunde_strasse=customer["street"], kunde_plz=customer["postal_code"],
        kunde_ort=customer["city"], kunde_land=customer["country"], customer_id=customer["customer_id"],
        kontakt_anrede="", kontakt_vorname=contact.get("first_name", ""), kontakt_nachname=contact.get("last_name", ""),
        vertrag_id=contract_id, revision_id=1, vertrag_typ=contract_type, erstellt_am=datetime.now().strftime("%d.%m.%Y"),
        angebot_id=offer["offer_id"], angebot_revision=offer["revision"],
        angebot_datum=offer["created_on"].strftime("%d.%m.%Y") if offer["created_on"] else None,
        owner_name=owner.get("display_name") or offer["owner"], owner_rolle="Vertrieb",
        owner_email="vertrieb@nordbrew.example", owner_telefon="030 5550 1180",
        aufstellungsort=", ".join(filter(None, (site["company"], site["street"], site["postal_code"], site["city"]))),
        einmalig_netto=money(base), rabatt_prozent=f'{offer["discount_percent"] or 0} %'.replace(".", ","),
        rabatt_betrag=money(base - costs["Kauf"]), einmalig_netto_rabattiert=money(costs["Kauf"]),
        einmalig_netto_19=money(amounts[19]), einmalig_netto_7=money(amounts[7]),
        einmalig_mwst_19=money(vat[19]), einmalig_mwst_7=money(vat[7]),
        einmalig_brutto=money(costs["Kauf"] + sum(vat.values())),
        miete_monat_netto=money(costs["Miete"]), service_monat_netto=money(costs["Service"]),
        monatlich_netto=money(monthly), monatlich_mwst_19=money(monthly_tax), monatlich_brutto=money(monthly + monthly_tax),
        zahlungsziel_tage="[offen]", vertragsbeginn="[offen]", laufzeit_monate=term or "[siehe Positionen]",
        vertragsende="[offen]", kuendigungsfrist_monate="[offen]", verlaengerung="[offen]",
        liefertermin="[offen]", service_paket=package or "kein Servicepaket", wartungsintervall="[offen]",
        reaktionszeit="[offen]", zusatzvereinbarungen="Zusatzvereinbarungen: offen",
        unterschriftsort="Berlin", unterschriftsdatum="____________",
        unterschriftsort_kunde=customer["city"] or "____________", unterschriftsdatum_kunde="____________",
    )


def handle_contract(body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    """Create an idempotent local contract draft from an approved offer revision."""
    principal = body.get("principal") or {}
    role = principal_role(body)
    fixture_user = str(principal.get("fixture_user") or principal.get("external_user_id") or "")
    offer_id = str(body.get("offer_id") or body.get("reference") or "").strip()
    try:
        offer_revision = int(body.get("revision") or body.get("offer_revision") or 0)
    except (TypeError, ValueError):
        offer_revision = 0

    if role is None:
        return 403, {"status": "denied", "reason": "Keine freigegebene Demo-Rolle erkannt."}
    if role not in {"sales", "teamlead_sales", "ceo"}:
        return 403, {"status": "denied", "reason": "Die Rolle darf keine Vertragsentwürfe erzeugen."}
    if not offer_id or offer_revision < 1:
        return 422, {"status": "invalid", "reason": "offer_id/reference und revision sind erforderlich."}

    try:
        import psycopg
        from psycopg.rows import dict_row

        with psycopg.connect(host=DB_HOST, port=DB_PORT, dbname=DB_NAME, user=DB_USER,
                             password=DB_PASSWORD, connect_timeout=3,
                             row_factory=dict_row) as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    SELECT offer_id, revision, opportunity_id, customer_id, account_id,
                           contact_id, title, status, approval_status, owner, pdf_link, discount_percent,
                           COALESCE(created_on, created_at::date) AS created_on
                    FROM crm.offers WHERE offer_id = %s AND revision = %s FOR UPDATE
                    """,
                    (offer_id, offer_revision),
                )
                offer = cursor.fetchone()
                if not offer:
                    return 404, {"status": "not_found", "reason": "Angebotsrevision nicht gefunden."}

                if role == "sales" and not fixture_owns_owner(cursor, fixture_user, offer.get("owner")):
                    return 403, {"status": "denied", "reason": "Sales darf nur eigene Angebote in Verträge überführen."}

                approval = str(offer.get("approval_status") or "").strip().lower().replace(" ", "_")
                offer_status = str(offer.get("status") or "").strip().lower().replace(" ", "_")
                no_approval_offer = approval in {"nicht_erforderlich", "not_required"}
                offer_is_approved = approval in {"freigegeben", "approved"} or offer_status in {"freigegeben", "approved"}
                draft_ready_without_approval = no_approval_offer and offer_status in {
                    "versand_vorbereitet", "versendet", "draft", "draft_erstellt",
                }
                if not offer_is_approved and not draft_ready_without_approval:
                    return 409, {"status": "blocked", "reason": "Der Vertrag darf erst aus einem freigegebenen Angebot entstehen."}

                cursor.execute(
                    """
                    SELECT contract_id, revision, document_link, pdf_link, status
                    FROM crm.contracts
                    WHERE offer_id = %s AND offer_revision = %s
                    ORDER BY revision DESC LIMIT 1
                    """,
                    (offer_id, offer_revision),
                )
                existing = cursor.fetchone()
                if existing:
                    result = dict(existing)
                    result["document_link"] = f"/v1/documents/{existing['contract_id']}.docx"
                    result["pdf_link"] = f"/v1/documents/{existing['contract_id']}.pdf"
                    return 200, {**result, "status": "already_exists", "idempotent": True}

                customer_id = str(offer.get("customer_id") or body.get("customer_id") or "").strip()
                if not customer_id:
                    return 422, {"status": "invalid", "reason": "Die freigegebene Angebotsrevision hat keine customer_id."}
                cursor.execute(
                    "SELECT * FROM crm.accounts"
                    " WHERE customer_id = %s AND parent_account_id = account_id",
                    (customer_id,),
                )
                customer = cursor.fetchone()
                if not customer:
                    return 422, {"status": "invalid", "reason": "Zur customer_id gibt es keinen Hauptstandort."}

                cursor.execute("""
                    SELECT p.*, COALESCE(p.source_product_name, pr.name, p.product_id) AS product_name,
                           pr.tax_rate_percent
                      FROM crm.offer_positions p LEFT JOIN crm.products pr USING (product_id)
                     WHERE p.offer_id = %s AND p.revision = %s ORDER BY p.position_id
                """, (offer_id, offer_revision))
                positions = cursor.fetchall()
                if not positions:
                    return 409, {"status": "blocked", "reason": "Das Angebot enthält keine Positionen."}
                costs = {"Kauf": Decimal(0), "Miete": Decimal(0), "Service": Decimal(0)}
                terms, packages = set(), []
                for item in positions:
                    kind = item["product_type"] or "Kauf"
                    cost_key = "Kauf" if kind == "Verbrauchsmaterial" else kind
                    if cost_key not in costs or item["net_total"] is None:
                        return 409, {"status": "blocked", "reason": "Positionsart oder Nettopreis fehlt."}
                    item["product_type"] = kind
                    months = item["rental_months"] if kind != "Kauf" else None
                    if months:
                        terms.add(months)
                    if kind == "Service":
                        packages.append(item["product_name"])
                    # Imported monthly rows store one month in purchase_price.
                    monthly_rate = item["service_price"] if kind == "Service" else item["rental_price"]
                    divisor = months if months and monthly_rate is not None else 1
                    costs[cost_key] += (item["net_total"] / divisor).quantize(Decimal("0.01"))
                term = next(iter(terms)) if len(terms) == 1 else None
                package = ", ".join(dict.fromkeys(packages)) or None
                contract_type = " + ".join(dict.fromkeys(p["product_type"] for p in positions))
                monthly = costs["Miete"] + costs["Service"]
                cursor.execute("SELECT pg_advisory_xact_lock(hashtext('crm.contracts.number'))")
                cursor.execute("SELECT contract_id FROM crm.contracts WHERE contract_id ~ '^VT-[0-9]+$'")
                numbers = []
                for row in cursor.fetchall():
                    try:
                        numbers.append(int(str(row["contract_id"])[3:]))
                    except (TypeError, ValueError):
                        continue
                contract_id = f"VT-{(max(numbers) if numbers else 0) + 1:04d}"
                contract_title = str(offer.get("title") or customer["company"])
                text = render_template_text(
                    cursor,
                    "contract",
                    {
                        **contract_fields(cursor, offer, customer, positions, contract_id, contract_type, term, package, costs),
                        "contract_title": f"Vertragsentwurf {contract_title}",
                        "company": customer["company"],
                        "offer_id": offer_id,
                        "offer_revision": offer_revision,
                        "start_date": "nach Unterzeichnung",
                        "terms": "Die Konditionen stammen aus der freigegebenen Angebotsrevision.",
                    },
                    f"Vertragsentwurf für {customer['company']}\n"
                    f"Quelle: Angebot {offer_id}, Revision {offer_revision}\n"
                    "Die Konditionen stammen aus der freigegebenen Angebotsrevision.",
                )
                rendered = handle_document({"reference": contract_id, "title": f"{contract_id} Vertrag {contract_title}", "text": text})
                document_link = f"/v1/documents/{contract_id}.docx"
                pdf_link = f"/v1/documents/{contract_id}.pdf"
                cursor.execute(
                    """
                    INSERT INTO crm.contracts
                        (contract_id, revision, offer_id, offer_revision, customer_id, account_id,
                         contact_id, status, owner, document_link, pdf_link, contract_type, term_months,
                         service_package, one_time_net, monthly_net, discount_percent)
                    VALUES (%s, 1, %s, %s, %s, %s, %s, 'Entwurf', %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    """,
                    (contract_id, offer_id, offer_revision, customer_id, offer.get("account_id"),
                     offer.get("contact_id"), offer.get("owner") or fixture_user, document_link, pdf_link,
                     contract_type, term, package, costs["Kauf"], monthly, offer["discount_percent"] or 0),
                )

                for position in positions:
                    cursor.execute(
                        """
                        INSERT INTO crm.contract_positions
                            (position_id, contract_id, product_id, quantity, unit,
                             purchase_price, rental_price, service_price, rental_months, net_total,
                             source_product_name, tax_rate_percent, product_type)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                        """,
                        (f"{contract_id}-{position['position_id']}", contract_id, position["product_id"],
                         position["quantity"], position["unit"], position["purchase_price"],
                         position["rental_price"], position["service_price"], position["rental_months"],
                         position["net_total"], position["product_name"], position["tax_rate_percent"], position["product_type"]),
                    )

            connection.commit()
        result = {
            "status": "created", "idempotent": False, "contract_id": contract_id,
            "revision": 1, "offer_id": offer_id, "offer_revision": offer_revision,
            "customer_id": customer_id, "document_link": document_link, "pdf_link": pdf_link,
            "files": rendered["files"], "updated_at": now(),
        }
        result["notification"] = emit_event_after_commit({
            "correlation_id": str(uuid.uuid4()),
            "event_key": f"contract:{contract_id}:created",
            "kind": "contract_created",
            "title": f"Vertragsentwurf {contract_id} erstellt",
            "body": f"Der Vertragsentwurf aus {offer_id} liegt als lokales Dokument vor.",
            "entity": "contracts", "entity_id": contract_id,
            "recipients": {"account_ids": [str(offer.get("account_id"))]}
            if offer.get("account_id") else {"fixture_users": [fixture_user]},
            "due": {
                "kind": "contract_stale",
                "stages": [{
                    "after_hours": 24,
                    "recipient": {"account_ids": [str(offer.get("account_id"))]}
                    if offer.get("account_id") else {"fixture_users": [fixture_user]},
                }],
            },
            "metadata": {"offer_id": offer_id, "offer_revision": offer_revision,
                         "contract_id": contract_id},
        })
        return 201, result
    except Exception as error:
        return 503, {"status": "connector_unavailable", "reason": str(error)}


def claim_contract_dispatch_action(cursor: Any, *, action_key: str,
                                   contract_id: str, revision: int,
                                   operation: str, fixture_user: str) -> tuple[str, dict[str, Any] | None]:
    cursor.execute(
        """
        INSERT INTO governance.contract_dispatch_actions
            (action_key, contract_id, revision, operation, fixture_user, status)
        VALUES (%s, %s, %s, %s, %s, 'processing')
        ON CONFLICT (action_key) DO NOTHING
        RETURNING action_key
        """,
        (action_key, contract_id, revision, operation, fixture_user),
    )
    if cursor.fetchone():
        return "claimed", None
    cursor.execute(
        "SELECT status, result FROM governance.contract_dispatch_actions WHERE action_key = %s",
        (action_key,),
    )
    row = cursor.fetchone()
    if not row:
        return "claimed", None
    status = row["status"] if isinstance(row, dict) else row[0]
    result = row["result"] if isinstance(row, dict) else row[1]
    return ("completed" if status == "completed" else "processing"), result or {}


def complete_contract_dispatch_action(cursor: Any, action_key: str, result: dict[str, Any]) -> None:
    cursor.execute(
        """
        UPDATE governance.contract_dispatch_actions
        SET status = 'completed', result = %s::jsonb, completed_at = now()
        WHERE action_key = %s
        """,
        (json.dumps(result, ensure_ascii=False), action_key),
    )


def handle_contract_action(body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    """Send/resend a local contract draft or mark it signed."""
    principal = body.get("principal") or {}
    role = principal_role(body)
    fixture_user = str(principal.get("fixture_user") or principal.get("external_user_id") or "")
    operation = str(body.get("operation") or body.get("intent") or "").strip().lower()
    contract_id = str(body.get("contract_id") or body.get("reference") or "").strip()
    try:
        revision = int(body.get("revision") or 1)
    except (TypeError, ValueError):
        revision = 0
    if role not in {"sales", "teamlead_sales", "ceo"}:
        return 403, {"status": "denied", "reason": "Die Rolle darf keine Vertragsaktionen ausführen."}
    if operation not in {"send", "resend", "sign"} or not contract_id or revision < 1:
        return 422, {"status": "invalid", "reason": "operation, contract_id/reference und revision sind erforderlich."}

    try:
        import psycopg
        from psycopg.rows import dict_row

        with psycopg.connect(host=DB_HOST, port=DB_PORT, dbname=DB_NAME, user=DB_USER,
                             password=DB_PASSWORD, connect_timeout=3,
                             row_factory=dict_row) as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    SELECT c.*, a.company
                    FROM crm.contracts c
                    LEFT JOIN crm.accounts a ON a.account_id = c.account_id
                    WHERE c.contract_id = %s AND c.revision = %s
                    """,
                    (contract_id, revision),
                )
                contract = cursor.fetchone()
                if not contract:
                    return 404, {"status": "not_found", "reason": "Vertragsrevision nicht gefunden."}
                if role == "sales" and not fixture_owns_owner(cursor, fixture_user, contract.get("owner")):
                    return 403, {"status": "denied", "reason": "Sales darf nur eigene Verträge bearbeiten."}
                current_status = str(contract.get("status") or "").strip().lower()

                if operation == "sign":
                    if current_status in {"unterzeichnet", "closed", "geschlossen"}:
                        return 200, {"status": "already_applied", "idempotent": True,
                                     "contract_id": contract_id, "revision": revision}
                    if current_status not in {"versendet", "versand vorbereitet", "entwurf"}:
                        return 409, {"status": "blocked", "reason": "Der Vertragsentwurf ist noch nicht versandbereit."}
                    cursor.execute(
                        """
                        UPDATE crm.contracts
                        SET status = 'Unterzeichnet', signed_at = COALESCE(signed_at, now()), updated_at = now()
                        WHERE contract_id = %s AND revision = %s
                        """,
                        (contract_id, revision),
                    )
                    cursor.execute(
                        """
                        UPDATE governance.due_items
                        SET resolved_at = COALESCE(resolved_at, now()),
                            resolved_reason = COALESCE(%s, resolved_reason)
                        WHERE entity = 'contracts' AND entity_id = %s
                          AND kind IN ('contract_stale', 'contract_no_reply')
                          AND resolved_at IS NULL
                        """,
                        (f"Vertrag unterzeichnet durch {fixture_user}", contract_id),
                    )
                    cursor.execute("""UPDATE crm.opportunities p
                                      SET phase='gewonnen', status='gewonnen', updated_at=now()
                                      FROM crm.offers o WHERE o.opportunity_id=p.opportunity_id
                                        AND o.offer_id=%s AND o.revision=%s""",
                                   (contract.get("offer_id"), contract.get("offer_revision")))
                    cursor.execute("""UPDATE governance.due_items SET resolved_at=now(), resolved_reason=%s
                                      WHERE entity='offers' AND entity_id=%s AND kind='offer_no_reply'
                                        AND resolved_at IS NULL""",
                                   (f"Vertrag {contract_id} unterzeichnet", contract.get("offer_id")))
                    result = {"status": "signed", "contract_id": contract_id,
                              "revision": revision, "signed_by": fixture_user, "updated_at": now()}
                    connection.commit()
                    result["notification"] = emit_event_after_commit({
                        "correlation_id": str(uuid.uuid4()),
                        "event_key": f"contract:{contract_id}:revision:{revision}:signed",
                        "kind": "contract_signed",
                        "title": f"Vertrag {contract_id} unterzeichnet",
                        "body": f"Der Vertragsentwurf wurde durch {fixture_user} als unterzeichnet markiert.",
                        "entity": "contracts", "entity_id": contract_id,
                        "recipients": {"account_ids": [str(contract.get("account_id"))]}
                        if contract.get("account_id") else {"fixture_users": [fixture_user]},
                        "metadata": {"revision": revision, "signed_by": fixture_user},
                    })
                    return 200, result

                if current_status in {"unterzeichnet", "closed", "geschlossen"}:
                    return 409, {"status": "blocked", "reason": "Ein unterzeichneter Vertrag wird nicht erneut versendet."}
                action_key = str(body.get("action_key") or "").strip()
                if not action_key:
                    next_count = int(contract.get("dispatch_count") or 0) + 1
                    action_key = f"contract:{contract_id}:revision:{revision}:dispatch:{next_count}"
                action_state, prior_result = claim_contract_dispatch_action(
                    cursor, action_key=action_key, contract_id=contract_id,
                    revision=revision, operation=operation, fixture_user=fixture_user,
                )
                if action_state == "completed":
                    connection.commit()
                    return 200, {**(prior_result or {}), "idempotent": True, "action_key": action_key}
                if action_state == "processing":
                    connection.rollback()
                    return 409, {"status": "already_processing", "action_key": action_key}

                cursor.execute(
                    "SELECT c.email, c.first_name, c.last_name FROM crm.contacts c WHERE c.contact_id = %s",
                    (contract.get("contact_id"),),
                )
                contact = cursor.fetchone() or {}
                recipient = str(body.get("to") or contact.get("email") or "customer@example.invalid").strip()
                pdf_name = Path(str(contract.get("pdf_link") or f"{contract_id}.pdf")).name
                pdf_path = DOC_DIR / pdf_name
                if not pdf_path.is_file():
                    return 409, {"status": "blocked", "reason": f"Das Vertrags-PDF fehlt: {pdf_name}"}
                dispatch_number = int(contract.get("dispatch_count") or 0) + 1
                draft_id = f"{contract_id}-r{revision}-dispatch-{dispatch_number}"
                draft = handle_draft({
                    "draft_id": draft_id,
                    "from": "sales@nordbrew.local",
                    "to": recipient,
                    "subject": f"NordBrew Vertragsentwurf {contract_id}",
                    "fixture_user": fixture_user,
                    "role_key": role,
                    "department": "Sales",
                    "contract_id": contract_id,
                    "account_id": contract.get("account_id"),
                    "owner": contract.get("owner"),
                    "text": f"Anbei erhalten Sie den lokalen Vertragsentwurf {contract_id}.",
                    "attachment_paths": [pdf_name],
                })
                cursor.execute(
                    """
                    UPDATE crm.contracts
                    SET status = 'Versand vorbereitet', drafted_at = now(),
                        last_draft_id = %s, dispatch_count = dispatch_count + 1,
                        updated_at = now()
                    WHERE contract_id = %s AND revision = %s
                    """,
                    (draft_id, contract_id, revision),
                )
                result = {"status": "redrafted" if operation == "resend" else "drafted",
                          "contract_id": contract_id, "revision": revision,
                          "draft_id": draft_id, "to": recipient,
                          "attachments": draft.get("attachments", []),
                          "dispatch_count": dispatch_number, "action_key": action_key,
                          "updated_at": now()}
                complete_contract_dispatch_action(cursor, action_key, result)
                connection.commit()
                result["notification"] = emit_event_after_commit({
                    "correlation_id": str(uuid.uuid4()),
                    "event_key": f"contract:{contract_id}:revision:{revision}:dispatch:{dispatch_number}",
                    "kind": "contract_sent",
                    "title": f"Vertrag {contract_id} als Draft vorbereitet",
                    "body": f"Der Vertrags-Draft für {recipient} liegt in Mailpit. PDF: {pdf_name}.",
                    "entity": "contracts", "entity_id": contract_id,
                    "recipients": {"account_ids": [str(contract.get("account_id"))]}
                    if contract.get("account_id") else {"fixture_users": [fixture_user]},
                    "due": {
                        "kind": "contract_no_reply",
                        "stages": [{
                            "after_hours": 48,
                            "recipient": {"account_ids": [str(contract.get("account_id"))]}
                            if contract.get("account_id") else {"fixture_users": [fixture_user]},
                        }],
                    },
                    "metadata": {"revision": revision, "dispatch_count": dispatch_number,
                                 "draft_id": draft_id, "pdf_name": pdf_name},
                })
                return 201, result
    except Exception as error:
        return 503, {"status": "connector_unavailable", "reason": str(error)}


def _opportunity_position_id(cursor: Any, opportunity_id: str) -> str:
    cursor.execute(
        "SELECT position_id FROM crm.opportunity_positions WHERE opportunity_id = %s",
        (opportunity_id,),
    )
    highest = 0
    prefix = f"{opportunity_id}-"
    for row in cursor.fetchall():
        value = str(row["position_id"] if isinstance(row, dict) else row[0])
        if value.startswith(prefix):
            try:
                highest = max(highest, int(value.removeprefix(prefix)))
            except ValueError:
                continue
    return f"{opportunity_id}-{highest + 1:02d}"


def _opportunity_price(product: dict[str, Any], pricing_type: str) -> tuple[str, Any, int | None]:
    choices = {
        "purchase": ("Kauf", product.get("purchase_price"), None),
        "kauf": ("Kauf", product.get("purchase_price"), None),
        "rental": ("Miete", product.get("rental_price"), product.get("rental_months") or 1),
        "miete": ("Miete", product.get("rental_price"), product.get("rental_months") or 1),
        "service": ("Service", product.get("service_price") or product.get("rental_price"), product.get("rental_months") or 1),
    }
    return choices.get(pricing_type, ("", None, None))


def discounted_net(base: Decimal, discount: Decimal) -> Decimal:
    return (base * (Decimal(100) - discount) / Decimal(100)).quantize(Decimal("0.01"))


def handle_opportunity_action(body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    """Change local opportunity positions or create its first offer.

    This is the self-contained counterpart to the Sheets/Drive offer flow. It
    keeps the role boundary in the provider and lets the database triggers
    recalculate ``expected_value`` after every position change.
    """
    principal = body.get("principal") or {}
    role = principal_role(body)
    fixture_user = str(principal.get("fixture_user") or principal.get("external_user_id") or "")
    operation = str(body.get("operation") or "").strip().lower()
    opportunity_id = str(body.get("opportunity_id") or "").strip()
    if role not in ROLES or role not in {"sales", "teamlead_sales", "ceo"}:
        return 403, {"status": "denied", "reason": "Keine freigegebene Sales-Rolle erkannt."}
    if operation not in {"add_position", "remove_position", "create_offer"} or not opportunity_id:
        return 422, {"status": "invalid", "reason": "operation und opportunity_id sind erforderlich."}

    try:
        quantity = Decimal(str(body.get("quantity") or "1").replace(",", "."))
    except (InvalidOperation, ValueError):
        quantity = Decimal("0")
    if operation == "add_position" and (quantity <= 0 or quantity > 10000):
        return 422, {"status": "invalid", "reason": "quantity muss zwischen 0 und 10000 liegen."}

    try:
        with _db_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    "SELECT o.*, a.company FROM crm.opportunities o LEFT JOIN crm.accounts a ON a.account_id = o.account_id WHERE o.opportunity_id = %s",
                    (opportunity_id,),
                )
                opportunity = cursor.fetchone()
                if not opportunity:
                    return 404, {"status": "not_found", "reason": "Opportunity nicht gefunden."}
                if role == "sales" and not fixture_owns_owner(cursor, fixture_user, opportunity.get("owner")):
                    return 403, {"status": "denied", "reason": "Sales darf nur eigene Opportunities bearbeiten."}

                if operation == "add_position":
                    product_id = str(body.get("product_id") or "").strip()
                    pricing_type = str(body.get("pricing_type") or "purchase").strip().lower()
                    cursor.execute("SELECT * FROM crm.products WHERE product_id = %s AND active", (product_id,))
                    product = cursor.fetchone()
                    if not product:
                        return 404, {"status": "not_found", "reason": "Aktives Produkt nicht gefunden."}
                    product_type, price, default_months = _opportunity_price(product, pricing_type)
                    if not product_type or price is None:
                        return 422, {"status": "invalid", "reason": "Für diese Preisart ist kein Katalogpreis vorhanden."}
                    months = body.get("rental_months") or default_months
                    if product_type in {"Miete", "Service"}:
                        try:
                            months = int(months)
                        except (TypeError, ValueError):
                            months = 0
                        if months < 1 or months > 120:
                            return 422, {"status": "invalid", "reason": "rental_months muss zwischen 1 und 120 liegen."}
                    else:
                        months = None
                    try:
                        discount = Decimal(str(body.get("discount_percent") or "0").replace(",", "."))
                    except (InvalidOperation, ValueError):
                        discount = Decimal("-1")
                    if discount < 0 or discount > 100:
                        return 422, {"status": "invalid", "reason": "discount_percent muss zwischen 0 und 100 liegen."}
                    base_total = Decimal(str(price)) * quantity
                    if months:
                        base_total *= Decimal(str(months))
                    net_total = (base_total * (Decimal("1") - discount / Decimal("100"))).quantize(Decimal("0.01"))
                    position_id = _opportunity_position_id(cursor, opportunity_id)
                    cursor.execute(
                        """INSERT INTO crm.opportunity_positions
                           (position_id, opportunity_id, product_id, quantity, unit,
                            purchase_price, rental_price, service_price, rental_months,
                            discount_percent, net_total, source_product_name, product_type, valid_from)
                           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, CURRENT_DATE)""",
                        (position_id, opportunity_id, product_id, quantity, product.get("unit"),
                         product.get("purchase_price"), product.get("rental_price"), product.get("service_price"),
                         months, discount, net_total, product.get("name"), product_type),
                    )
                    cursor.execute("SELECT expected_value FROM crm.opportunities WHERE opportunity_id = %s", (opportunity_id,))
                    expected_value = cursor.fetchone()["expected_value"]
                    connection.commit()
                    return 201, {"status": "position_added", "position_id": position_id,
                                  "expected_value": float(expected_value or 0), "updated_at": now()}

                if operation == "remove_position":
                    position_id = str(body.get("position_id") or "").strip()
                    if not position_id:
                        return 422, {"status": "invalid", "reason": "position_id ist erforderlich."}
                    cursor.execute(
                        "DELETE FROM crm.opportunity_positions WHERE opportunity_id = %s AND position_id = %s RETURNING position_id",
                        (opportunity_id, position_id),
                    )
                    deleted = cursor.fetchone()
                    if not deleted:
                        return 404, {"status": "not_found", "reason": "Position nicht gefunden."}
                    cursor.execute("SELECT expected_value FROM crm.opportunities WHERE opportunity_id = %s", (opportunity_id,))
                    expected_value = cursor.fetchone()["expected_value"]
                    connection.commit()
                    return 200, {"status": "position_removed", "position_id": position_id,
                                  "expected_value": float(expected_value or 0), "updated_at": now()}

                cursor.execute(
                    """SELECT offer_id, revision, status, approval_status FROM crm.offers
                       WHERE opportunity_id = %s ORDER BY revision DESC LIMIT 1""",
                    (opportunity_id,),
                )
                existing = cursor.fetchone()
                if existing and str(existing.get("status") or "").lower() not in {"abgelehnt", "rejected"}:
                    return 200, {"status": "already_exists", "idempotent": True, **dict(existing)}
                cursor.execute(
                    """SELECT op.*, p.name FROM crm.opportunity_positions op
                       JOIN crm.products p ON p.product_id = op.product_id
                       WHERE op.opportunity_id = %s ORDER BY op.position_id""",
                    (opportunity_id,),
                )
                positions = cursor.fetchall()
                if not positions:
                    return 409, {"status": "blocked", "reason": "Vor der Angebotserstellung muss mindestens eine Position angelegt werden."}
                discount = Decimal(str(opportunity.get("discount_percent") or 0))
                offer_total = sum(discounted_net(row["net_total"], discount) for row in positions)
                needs_approval = discount >= 5
                offer_status = "Freigabe ausstehend" if needs_approval else "Entwurf"
                approval_status = "ausstehend" if needs_approval else "nicht erforderlich"
                approval_role = "Teamleitung Sales" if needs_approval else None
                offer_id = lead_next_id(cursor, "offers", "offer_id", "AN")
                cursor.execute(
                    """SELECT contact_id FROM crm.contacts
                       WHERE account_id = %s ORDER BY is_primary DESC, contact_id LIMIT 1""",
                    (opportunity.get("account_id"),),
                )
                contact = cursor.fetchone()
                rendered = handle_document({
                    "reference": offer_id,
                    "title": f"{offer_id} Angebot {opportunity.get('company') or opportunity_id}",
                    "text": render_template_text(
                        cursor,
                        "offer",
                        {
                            "offer_title": f"{offer_id} Angebot {opportunity.get('company') or opportunity_id}",
                            "company": opportunity.get("company") or opportunity_id,
                            "opportunity_id": opportunity_id,
                            "positions": ", ".join(str(position.get("name") or position.get("product_id")) for position in positions),
                            "net_total": offer_total,
                            "discount": f"{discount:g}%",
                        },
                        f"Angebot für {opportunity.get('company') or opportunity_id}\nWert netto: {offer_total}\nRabatt: {discount:g}%",
                    ),
                })
                cursor.execute(
                    """INSERT INTO crm.offers
                       (offer_id, revision, opportunity_id, customer_id, account_id, status,
                        approval_status, approval_role, owner, title, contact_id, net_total,
                        discount_percent, document_link, pdf_link)
                       VALUES (%s, 1, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)""",
                    (offer_id, opportunity_id, opportunity.get("customer_id"), opportunity.get("account_id"),
                     offer_status, approval_status, approval_role, opportunity.get("owner"),
                     f"Angebot {opportunity.get('company') or opportunity_id}",
                     contact["contact_id"] if contact else None, offer_total, discount,
                     f"/v1/documents/{offer_id}.docx", f"/v1/documents/{offer_id}.pdf"),
                )
                for index, position in enumerate(positions, start=1):
                    cursor.execute(
                        """INSERT INTO crm.offer_positions
                           (position_id, offer_id, revision, product_id, quantity, unit,
                            purchase_price, rental_price, service_price, rental_months,
                            base_net, net_total, source_product_name, valid_from, product_type)
                           VALUES (%s, %s, 1, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, CURRENT_DATE, %s)""",
                        (f"{offer_id}-{index:02d}", offer_id, position["product_id"], position["quantity"],
                         position["unit"], position["purchase_price"], position["rental_price"],
                         position["service_price"], position["rental_months"], position["net_total"],
                         discounted_net(position["net_total"], discount), position["source_product_name"], position["product_type"]),
                    )
                cursor.execute(
                    "UPDATE crm.opportunities SET phase = %s, updated_at = now() WHERE opportunity_id = %s",
                    ("Freigabe ausstehend" if needs_approval else "Angebot erstellt", opportunity_id),
                )
            connection.commit()
        result: dict[str, Any] = {
            "status": "offer_created", "offer_id": offer_id, "revision": 1,
            "approval_status": approval_status, "approval_role": approval_role,
            "net_total": float(offer_total), "document_link": f"/v1/documents/{offer_id}.docx",
            "pdf_link": f"/v1/documents/{offer_id}.pdf", "files": rendered["files"], "updated_at": now(),
        }
        if needs_approval:
            result["notification"] = emit_event_after_commit({
                "correlation_id": str(uuid.uuid4()),
                "event_key": f"offer:{offer_id}:revision:1:approval_requested",
                "kind": "approval_requested",
                "title": f"Freigabe für {offer_id} angefordert",
                "body": f"{offer_id} wartet wegen {discount:g}% Rabatt auf die Freigabe durch {approval_role}.",
                "entity": "offers", "entity_id": offer_id,
                "recipients": {"roles": ["teamlead_sales"]},
                "due": {"kind": "approval_pending", "approval_role": approval_role,
                        "after_hours": [24, 48]},
                "metadata": {"revision": 1, "approval_role": approval_role, "opportunity_id": opportunity_id},
            })
        return 201, result
    except Exception as error:
        return 503, {"status": "connector_unavailable", "reason": str(error)}


def claim_approval_action(cursor: Any, *, action_key: str, entity_id: str,
                          revision: int, resource: str, decision: str,
                          fixture_user: str) -> tuple[str, dict[str, Any] | None]:
    cursor.execute(
        """
        INSERT INTO governance.approval_actions
            (action_key, entity, entity_id, revision, resource, decision, fixture_user, status)
        VALUES (%s, 'offers', %s, %s, %s, %s, %s, 'processing')
        ON CONFLICT (action_key) DO NOTHING
        RETURNING action_key
        """,
        (action_key, entity_id, revision, resource, decision, fixture_user),
    )
    inserted = cursor.fetchone()
    if inserted:
        return "claimed", None
    cursor.execute(
        "SELECT status, result FROM governance.approval_actions WHERE action_key = %s",
        (action_key,),
    )
    row = cursor.fetchone()
    if not row:
        return "claimed", None
    status = row["status"] if isinstance(row, dict) else row[0]
    result = row["result"] if isinstance(row, dict) else row[1]
    return ("completed" if status == "completed" else "processing"), result or {}


def complete_approval_action(cursor: Any, action_key: str, result: dict[str, Any]) -> None:
    cursor.execute(
        """
        UPDATE governance.approval_actions
        SET status = 'completed', result = %s::jsonb, completed_at = now()
        WHERE action_key = %s
        """,
        (json.dumps(result, ensure_ascii=False), action_key),
    )


def claim_dispatch_action(cursor: Any, *, action_key: str, offer_id: str,
                          revision: int, operation: str,
                          fixture_user: str) -> tuple[str, dict[str, Any] | None]:
    cursor.execute(
        """
        INSERT INTO governance.offer_dispatch_actions
            (action_key, offer_id, revision, operation, fixture_user, status)
        VALUES (%s, %s, %s, %s, %s, 'processing')
        ON CONFLICT (action_key) DO NOTHING
        RETURNING action_key
        """,
        (action_key, offer_id, revision, operation, fixture_user),
    )
    if cursor.fetchone():
        return "claimed", None
    cursor.execute(
        "SELECT status, result FROM governance.offer_dispatch_actions WHERE action_key = %s",
        (action_key,),
    )
    row = cursor.fetchone()
    if not row:
        return "claimed", None
    status = row["status"] if isinstance(row, dict) else row[0]
    result = row["result"] if isinstance(row, dict) else row[1]
    return ("completed" if status == "completed" else "processing"), result or {}


def complete_dispatch_action(cursor: Any, action_key: str, result: dict[str, Any]) -> None:
    cursor.execute(
        """
        UPDATE governance.offer_dispatch_actions
        SET status = 'completed', result = %s::jsonb, completed_at = now()
        WHERE action_key = %s
        """,
        (json.dumps(result, ensure_ascii=False), action_key),
    )


def emit_event_after_commit(event: dict[str, Any]) -> dict[str, Any] | None:
    """Best-effort event emission after a business commit.

    The event key makes a retry safe. A failed event must not roll back the
    already committed CRM state; the caller exposes the failure for workflow
    escalation and can retry the same event later.
    """
    status, result = create_notification_event(event)
    if status >= 400:
        return {"status": "failed", "http_status": status, "reason": result.get("reason")}
    return result


def handle_offer_action(body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    """Apply local revise/approve/reject actions with deterministic role checks."""
    principal = body.get("principal") or {}
    role = principal_role(body)
    fixture_user = str(principal.get("fixture_user") or principal.get("external_user_id") or "")
    operation = str(body.get("operation") or body.get("intent") or "").strip().lower()
    offer_id = str(body.get("offer_id") or body.get("reference") or "").strip()
    try:
        revision = int(body.get("revision") or 0)
    except (TypeError, ValueError):
        revision = 0
    if role not in {"sales", "teamlead_sales", "ceo"}:
        return 403, {"status": "denied", "reason": "Keine freigegebene Sales-Rolle erkannt."}
    if operation not in {"revise", "approve", "reject", "send", "resend"} or not offer_id or revision < 1:
        return 422, {"status": "invalid", "reason": "operation, offer_id/reference und revision sind erforderlich."}

    try:
        import psycopg
        from psycopg.rows import dict_row

        with psycopg.connect(host=DB_HOST, port=DB_PORT, dbname=DB_NAME, user=DB_USER,
                             password=DB_PASSWORD, connect_timeout=3,
                             row_factory=dict_row) as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    SELECT o.*, a.company AS account_company
                    FROM crm.offers o
                    LEFT JOIN crm.accounts a ON a.account_id = o.account_id
                    WHERE o.offer_id=%s AND o.revision=%s FOR UPDATE OF o
                    """,
                    (offer_id, revision),
                )
                offer = cursor.fetchone()
                if not offer:
                    return 404, {"status": "not_found", "reason": "Angebotsrevision nicht gefunden."}
                if role == "sales" and not fixture_owns_owner(cursor, fixture_user, offer.get("owner")):
                    return 403, {"status": "denied", "reason": "Sales darf nur eigene Angebote bearbeiten."}

                approval = str(offer.get("approval_status") or "").strip().lower().replace(" ", "_")
                discount = body.get("discount")
                if discount is None:
                    discount = offer.get("discount_percent") or 0
                try:
                    discount = float(discount)
                except (TypeError, ValueError):
                    return 422, {"status": "invalid", "reason": "discount muss eine Zahl sein."}
                if not 0 <= discount <= 100:
                    return 422, {"status": "invalid", "reason": "discount muss zwischen 0 und 100 liegen."}

                cursor.execute("SELECT MAX(revision) AS latest FROM crm.offers WHERE offer_id=%s", (offer_id,))
                if revision != cursor.fetchone()["latest"]:
                    return 409, {"status": "blocked", "reason": "Bitte die aktuelle Revision öffnen."}
                if operation == "revise":
                    if approval in {"ausstehend", "freigabe_ausstehend", "pending"}:
                        required = approval_role_key(cursor, offer.get("approval_role"))
                        if role not in {"teamlead_sales", "ceo"} or APPROVAL_ROLE_RANK.get(role, -1) < APPROVAL_ROLE_RANK.get(required, 99):
                            return 403, {"status": "denied", "reason": "Die zugewiesene Freigaberolle ist erforderlich."}
                    next_revision = revision + 1
                    needs_approval = discount >= 5
                    status = "Freigabe ausstehend" if needs_approval else "Entwurf"
                    approval_status = "ausstehend" if needs_approval else "nicht erforderlich"
                    approval_role = (offer.get("approval_role") or "Teamleitung Sales") if needs_approval else None
                    event_role = approval_role_key(cursor, approval_role) if needs_approval else None
                    if needs_approval and not event_role:
                        return 409, {"status": "blocked", "reason": f"Die approval_role ist unbekannt: {approval_role}"}
                    cursor.execute(
                        """
                        INSERT INTO crm.offers
                            (offer_id, revision, opportunity_id, customer_id, account_id, title,
                             status, approval_status, approval_role, approval_note, owner, contact_id, discount_percent,
                             document_link, pdf_link)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                        """,
                        (offer_id, next_revision, offer.get("opportunity_id"), offer.get("customer_id"),
                         offer.get("account_id"), offer.get("title"), status, approval_status,
                         approval_role, str(body.get("reason") or "").strip() or None,
                         offer.get("owner") or fixture_user, offer.get("contact_id"), discount,
                         f"/v1/documents/{offer_id}-r{next_revision}.docx",
                         f"/v1/documents/{offer_id}-r{next_revision}.pdf"),
                    )
                    cursor.execute(
                        """
                        SELECT position_id, product_id, quantity, unit, purchase_price,
                               rental_price, service_price, rental_months, net_total, base_net,
                               source_product_name, product_type
                        FROM crm.offer_positions
                        WHERE offer_id = %s AND revision = %s
                        ORDER BY position_id
                        """,
                        (offer_id, revision),
                    )
                    source_positions = cursor.fetchall()
                    if not source_positions and offer.get("opportunity_id"):
                        cursor.execute(
                            """
                            SELECT position_id, product_id, quantity, unit, purchase_price,
                                   rental_price, service_price, rental_months, net_total, net_total AS base_net,
                                   source_product_name, product_type
                            FROM crm.opportunity_positions
                            WHERE opportunity_id = %s
                            ORDER BY position_id
                            """,
                            (offer["opportunity_id"],),
                        )
                        source_positions = cursor.fetchall()
                    revised_total = Decimal("0")
                    for index, position in enumerate(source_positions, start=1):
                        base_total = position.get("base_net")
                        if base_total is None:
                            # Legacy revisions stored only their discounted result.
                            rate = {"Kauf": "purchase_price", "Verbrauchsmaterial": "purchase_price", "Miete": "rental_price",
                                    "Service": "service_price"}.get(position.get("product_type"))
                            price = position.get(rate)
                            if price is None:
                                raise ValueError("Keine verlässliche Preisbasis für diese Revision.")
                            months = 1 if rate == "purchase_price" else position.get("rental_months") or 1
                            base_total = price * position["quantity"] * months
                        line_total = discounted_net(base_total, Decimal(str(discount)))
                        revised_total += line_total
                        values = position
                        cursor.execute(
                            """
                            INSERT INTO crm.offer_positions
                                (position_id, offer_id, revision, product_id, quantity, unit,
                                 purchase_price, rental_price, service_price, rental_months,
                                 base_net, net_total, source_product_name, product_type)
                            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                            """,
                            (f"{offer_id}-r{next_revision}-{index:02d}", offer_id, next_revision,
                             values.get("product_id"), values.get("quantity"), values.get("unit"),
                             values.get("purchase_price"), values.get("rental_price"),
                             values.get("service_price"), values.get("rental_months"), base_total, line_total,
                             values.get("source_product_name"), values.get("product_type")),
                        )
                    if source_positions:
                        cursor.execute(
                            "UPDATE crm.offers SET net_total = %s WHERE offer_id = %s AND revision = %s",
                            (revised_total, offer_id, next_revision),
                        )
                    if offer.get("opportunity_id"):
                        cursor.execute(
                            """
                            UPDATE crm.opportunities
                            SET phase = %s, discount_percent = %s, updated_at = now()
                            WHERE opportunity_id = %s
                            """,
                            ("Freigabe ausstehend" if needs_approval else "Angebot erstellt",
                             discount, offer["opportunity_id"]),
                        )
                    if approval in {"ausstehend", "freigabe_ausstehend", "pending"}:
                        cursor.execute("""UPDATE crm.offers SET status='Abgelehnt', approval_status='abgelehnt',
                                          approval_note=%s WHERE offer_id=%s AND revision=%s""",
                                       (f"Ersetzt durch Revision {next_revision}", offer_id, revision))
                    cursor.execute("""UPDATE governance.due_items SET resolved_at=now(), resolved_reason=%s
                                      WHERE entity='offers' AND entity_id=%s AND resolved_at IS NULL
                                        AND kind IN ('approval_pending','offer_no_reply')""",
                                   (f"Ersetzt durch Revision {next_revision}", offer_id))
                    rendered = handle_document({
                        "reference": f"{offer_id}-r{next_revision}",
                        "title": f"{offer_id} Revision {next_revision}",
                        "text": render_template_text(
                            cursor,
                            "offer",
                            {
                                "offer_title": f"{offer_id} Revision {next_revision}",
                                "company": offer.get("account_company") or "",
                                "opportunity_id": offer.get("opportunity_id") or "",
                                "offer_id": offer_id,
                                "offer_revision": next_revision,
                                "positions": ", ".join(
                                    str((position.get("source_product_name") or position.get("product_id")))
                                    for position in source_positions
                                ),
                                "net_total": revised_total,
                                "discount": f"{discount:g}%",
                            },
                            f"Lokale Angebotsrevision {next_revision}\nRabatt: {discount:g}%\nStatus: {status}",
                        ),
                    })
                    connection.commit()
                    result = {"status": "revised", "offer_id": offer_id, "revision": next_revision,
                              "approval_status": approval_status, "approval_role": approval_role,
                              "discount_percent": discount,
                              "net_total": float(revised_total) if source_positions else None,
                              "position_count": len(source_positions),
                              "files": rendered["files"], "updated_at": now()}
                    if needs_approval:
                        result["notification"] = emit_event_after_commit({
                            "correlation_id": str(uuid.uuid4()),
                            "event_key": f"offer:{offer_id}:revision:{next_revision}:approval_requested",
                            "kind": "approval_requested",
                            "title": f"Freigabe für {offer_id} Revision {next_revision} angefordert",
                            "body": f"Rabatt {discount:g}% wartet auf die Freigabe durch {approval_role}.",
                            "entity": "offers", "entity_id": offer_id,
                            "recipients": {"roles": [event_role]},
                            "due": {"kind": "approval_pending", "approval_role": approval_role,
                                    "after_hours": [24, 48, 72]},
                            "metadata": {"revision": next_revision, "approval_role": approval_role},
                        })
                    result["sales_notification"] = emit_event_after_commit({
                        "correlation_id": str(uuid.uuid4()),
                        "event_key": f"offer:{offer_id}:revision:{next_revision}:approval_revised",
                        "kind": "approval_revised",
                        "title": f"{offer_id} Revision {next_revision} erstellt",
                        "body": str(body.get("reason") or "Eine neue Angebotsrevision wurde erstellt."),
                        "entity": "offers", "entity_id": offer_id,
                        "recipients": {"account_ids": [str(offer.get("account_id"))]}
                        if offer.get("account_id") else {"fixture_users": [fixture_user]},
                        "metadata": {"revision": next_revision, "source_revision": revision,
                                     "discount_percent": discount},
                    })
                    return 201, result

                if operation in {"send", "resend"}:
                    pending = approval in {"ausstehend", "freigabe_ausstehend", "pending"}
                    rejected = approval in {"abgelehnt", "rejected"} or str(offer.get("status") or "").lower() in {"abgelehnt", "rejected"}
                    if pending:
                        return 409, {"status": "blocked", "reason": "Das Angebot muss vor dem Versand freigegeben werden."}
                    if rejected:
                        return 409, {"status": "blocked", "reason": "Ein abgelehntes Angebot kann nicht versendet werden."}

                    action_key = str(body.get("action_key") or "").strip()
                    if not action_key:
                        next_count = int(offer.get("dispatch_count") or 0) + 1
                        action_key = f"offer:{offer_id}:revision:{revision}:dispatch:{next_count}"
                    action_state, prior_result = claim_dispatch_action(
                        cursor, action_key=action_key, offer_id=offer_id,
                        revision=revision, operation=operation,
                        fixture_user=fixture_user,
                    )
                    if action_state == "completed":
                        connection.commit()
                        return 200, {**(prior_result or {}), "idempotent": True, "action_key": action_key}
                    if action_state == "processing":
                        connection.rollback()
                        return 409, {"status": "already_processing", "action_key": action_key}

                    cursor.execute(
                        """
                        SELECT c.email, c.first_name, c.last_name
                        FROM crm.contacts c
                        WHERE c.contact_id = %s
                        """,
                        (offer.get("contact_id"),),
                    )
                    contact = cursor.fetchone() or {}
                    recipient = str(body.get("to") or contact.get("email") or "customer@example.invalid").strip()
                    if not recipient:
                        return 422, {"status": "invalid", "reason": "Für den Versand fehlt eine Kontakt-E-Mail."}
                    pdf_name = Path(str(offer.get("pdf_link") or f"{offer_id}.pdf")).name
                    pdf_path = DOC_DIR / pdf_name
                    if not pdf_path.is_file():
                        return 409, {"status": "blocked", "reason": f"Das Angebots-PDF fehlt: {pdf_name}"}
                    dispatch_number = int(offer.get("dispatch_count") or 0) + 1
                    draft_id = f"{offer_id}-r{revision}-dispatch-{dispatch_number}"
                    draft = handle_draft({
                        "draft_id": draft_id,
                        "from": "sales@nordbrew.local",
                        "to": recipient,
                        "subject": f"NordBrew Angebot {offer_id} · Revision {revision}",
                        "fixture_user": fixture_user,
                        "role_key": role,
                        "department": "Sales",
                        "offer_id": offer_id,
                        "account_id": offer.get("account_id"),
                        "owner": offer.get("owner"),
                        "text": (
                            f"Guten Tag {contact.get('first_name') or ''} {contact.get('last_name') or ''},\n\n"
                            f"anbei erhalten Sie das Angebot {offer_id} in Revision {revision}.\n"
                            "Dies ist ein lokaler Demo-Entwurf und wurde nicht versendet."
                        ).replace("  ", " ").strip(),
                        "attachment_paths": [pdf_name],
                    })
                    cursor.execute(
                        """
                        UPDATE crm.offers
                        SET status = 'Versand vorbereitet', drafted_at = now(), sent_at = NULL,
                            last_draft_id = %s, dispatch_count = dispatch_count + 1, updated_at = now()
                        WHERE offer_id = %s AND revision = %s
                        """,
                        (draft_id, offer_id, revision),
                    )
                    result = {
                        "status": "redrafted" if operation == "resend" else "drafted",
                        "offer_id": offer_id, "revision": revision,
                        "draft_id": draft_id, "to": recipient,
                        "attachments": draft.get("attachments", []),
                        "dispatch_count": dispatch_number,
                        "action_key": action_key, "updated_at": now(),
                    }
                    complete_dispatch_action(cursor, action_key, result)
                    connection.commit()
                    result["notification"] = emit_event_after_commit({
                        "correlation_id": str(uuid.uuid4()),
                        "event_key": f"offer:{offer_id}:revision:{revision}:dispatch:{dispatch_number}",
                        "kind": "offer_sent",
                        "title": f"{offer_id} wurde als Draft vorbereitet",
                        "body": f"Der Angebots-Draft für {recipient} liegt in Mailpit. PDF: {pdf_name}.",
                        "entity": "offers", "entity_id": offer_id,
                        "recipients": {"account_ids": [str(offer.get("account_id"))]}
                        if offer.get("account_id") else {"fixture_users": [fixture_user]},
                        "due": {
                            "kind": "offer_no_reply",
                            "stages": [{
                                "after_hours": 48,
                                "recipient": {"account_ids": [str(offer.get("account_id"))]}
                                if offer.get("account_id") else {"fixture_users": [fixture_user]},
                            }],
                        },
                        "metadata": {"revision": revision, "dispatch_count": dispatch_number,
                                     "draft_id": draft_id, "pdf_name": pdf_name},
                    })
                    return 201, result

                if operation in {"approve", "reject"}:
                    pending = approval in {"ausstehend", "freigabe_ausstehend", "pending"}
                    terminal_approval = approval in {"freigegeben", "approved", "abgelehnt", "rejected"}
                    if terminal_approval and ((operation == "approve" and approval in {"freigegeben", "approved"})
                                               or (operation == "reject" and approval in {"abgelehnt", "rejected"})):
                        return 200, {"status": "already_applied", "idempotent": True,
                                     "offer_id": offer_id, "revision": revision,
                                     "approval_status": approval}
                    if terminal_approval:
                        return 409, {"status": "blocked", "reason": "Bereits entschieden. Bitte neue Revision anlegen."}
                    required_role = approval_role_key(cursor, offer.get("approval_role")) if pending else None
                    if pending and not required_role:
                        return 409, {"status": "blocked", "reason": "Die approval_role ist unbekannt oder fehlt."}
                    if pending and role not in {"teamlead_sales", "ceo"}:
                        return 403, {"status": "denied", "reason": "Rabattfreigaben dürfen nur Teamleitung Sales oder Geschäftsführung entscheiden."}
                    if pending and APPROVAL_ROLE_RANK.get(role, -1) < APPROVAL_ROLE_RANK.get(required_role, 99):
                        return 403, {"status": "denied", "reason": f"Diese Freigabe ist der Rolle {required_role} zugewiesen."}
                    if not pending and role == "sales" and not fixture_owns_owner(cursor, fixture_user, offer.get("owner")):
                        return 403, {"status": "denied", "reason": "Sales darf nur eigene Angebote freigeben."}
                    approved = operation == "approve"
                    resource = "discounts" if pending else "offer_dispatch"
                    action_key = str(body.get("action_key") or f"offer:{offer_id}:revision:{revision}:{resource}:{operation}").strip()
                    action_state, prior_result = claim_approval_action(
                        cursor, action_key=action_key, entity_id=offer_id, revision=revision,
                        resource=resource, decision=operation, fixture_user=fixture_user,
                    )
                    if action_state == "completed":
                        connection.commit()
                        return 200, {**(prior_result or {}), "idempotent": True, "action_key": action_key}
                    if action_state == "processing":
                        connection.rollback()
                        return 409, {"status": "already_processing", "action_key": action_key}
                    next_status = "Freigegeben" if approved else "Abgelehnt"
                    next_approval = "freigegeben" if approved else "abgelehnt"
                    cursor.execute(
                        """
                        UPDATE crm.offers
                        SET status=%s, approval_status=%s, approved_by=%s,
                            approved_at=CASE WHEN %s THEN now() ELSE NULL END,
                            approval_note=%s, updated_at=now()
                        WHERE offer_id=%s AND revision=%s
                        """,
                        (next_status, next_approval, fixture_user, approved,
                         None if approved else str(body.get("reason") or "Keine Begründung angegeben."),
                         offer_id, revision),
                    )
                    if pending:
                        cursor.execute(
                            """
                            UPDATE governance.due_items
                            SET resolved_at = COALESCE(resolved_at, now()),
                                resolved_reason = COALESCE(%s, resolved_reason)
                            WHERE entity = 'offers' AND entity_id = %s
                              AND kind = 'approval_pending' AND resolved_at IS NULL
                            """,
                            (f"Angebot {next_approval} durch {fixture_user}", offer_id),
                        )
                    if offer.get("opportunity_id"):
                        cursor.execute(
                            """
                            UPDATE crm.opportunities
                            SET phase = %s, updated_at = now()
                            WHERE opportunity_id = %s
                            """,
                            ("Angebot erstellt" if approved else "Angebot angefordert",
                             offer["opportunity_id"]),
                        )
                    result = {"status": "approved" if approved else "rejected", "offer_id": offer_id,
                              "revision": revision, "approval_status": next_approval,
                              "decided_by": fixture_user, "action_key": action_key, "updated_at": now()}
                    complete_approval_action(cursor, action_key, result)
                    connection.commit()
                    result["notification"] = emit_event_after_commit({
                        "correlation_id": str(uuid.uuid4()),
                        "event_key": f"offer:{offer_id}:revision:{revision}:approval_{'granted' if approved else 'rejected'}",
                        "kind": "approval_granted" if approved else "approval_rejected",
                        "title": f"{offer_id} Revision {revision}: {next_status}",
                        "body": f"Die Freigabe wurde durch {fixture_user} entschieden.",
                        "entity": "offers", "entity_id": offer_id,
                        "recipients": {"account_ids": [str(offer.get("account_id") or "")]}
                        if offer.get("account_id") else {"roles": ["sales"]},
                        "metadata": {"revision": revision, "action_key": action_key},
                    })
                    return 200, result
    except Exception as error:
        return 503, {"status": "connector_unavailable", "reason": str(error)}


def handle_draft(body: dict[str, Any]) -> dict[str, Any]:
    MAIL_DIR.mkdir(parents=True, exist_ok=True)
    draft_id = str(body.get("draft_id") or f"DRAFT-{uuid.uuid4().hex[:8].upper()}")
    message = EmailMessage()
    message["From"] = body.get("from", "sales@nordbrew.local")
    message["To"] = body.get("to", "customer@example.invalid")
    message["Subject"] = body.get("subject", "NordBrew Demo")
    routing_headers = {
        "X-NordBrew-Fixture-User": body.get("fixture_user"),
        "X-NordBrew-Role": body.get("role_key"),
        "X-NordBrew-Department": body.get("department"),
        "X-NordBrew-Offer": body.get("offer_id"),
        "X-NordBrew-Contract": body.get("contract_id"),
        "X-NordBrew-Account": body.get("account_id"),
        "X-NordBrew-Owner": body.get("owner"),
    }
    for header, value in routing_headers.items():
        if value:
            message[header] = str(value)
    message.set_content(body.get("text", "NordBrew Demo-Entwurf"))
    attachment_names: list[str] = []
    for raw_path in body.get("attachment_paths") or []:
        name = Path(str(raw_path)).name
        path = DOC_DIR / name
        if path.suffix.lower() not in {".pdf", ".docx", ".html"} or not path.is_file():
            raise FileNotFoundError(f"draft attachment not found: {name}")
        if path.suffix.lower() == ".pdf":
            maintype, subtype = "application", "pdf"
        elif path.suffix.lower() == ".docx":
            maintype, subtype = "application", "vnd.openxmlformats-officedocument.document"
        else:
            maintype, subtype = "text", "html"
        message.add_attachment(path.read_bytes(), maintype=maintype, subtype=subtype, filename=name)
        attachment_names.append(name)
    path = MAIL_DIR / f"{draft_id}.eml"
    path.write_bytes(bytes(message))
    smtp_host = os.environ.get("MAILPIT_HOST")
    if smtp_host:
        try:
            with smtplib.SMTP(smtp_host, int(os.environ.get("MAILPIT_PORT", "1025")), timeout=3) as smtp:
                smtp.send_message(message)
        except OSError:
            pass
    return {"status": "drafted", "draft_id": draft_id, "path": str(path.name),
            "attachments": attachment_names, "updated_at": now()}


# --- Lead intake ---------------------------------------------------------
#
# Replaces the Sheets path of the "Lead Intake v1" workflow. Duplicate
# checking, number assignment and every insert run in one transaction, so
# two concurrent requests cannot get the same number.

# Maps the form's interests onto the columns of crm.opportunities. The
# German labels are what crm.opportunities.title shows; they are CRM
# content and belong to the German value lists of the customer database.
LEAD_INTERESTS = {
    "purchase": "purchase_interest",
    "rental": "rental_interest",
    "beans": "beans_interest",
    "service": "service_contract_interest",
}

LEAD_INTEREST_LABELS = {
    "purchase": "Kauf",
    "rental": "Miete",
    "beans": "Bohnen",
    "service": "Wartung",
}

# crm.accounts.source and crm.opportunities.source carry a German value
# list (Website-Formular, E-Mail, Kaltakquise, ...). The contract's source
# tag is a different thing and stays in intake.lead_requests.
LEAD_SOURCE_LABEL = "Website-Formular"


def lead_normalise(value: Any) -> str:
    """Comparison form for company names and streets: no umlauts, no legal
    form, no punctuation. Same rule the workflow used before."""
    text = str(value or "").lower()
    for old, new in (("ä", "ae"), ("ö", "oe"), ("ü", "ue"), ("ß", "ss")):
        text = text.replace(old, new)
    text = re.sub(r"strasse|str\.", "str", text)
    text = re.sub(r"\b(gmbh|mbh|ag|kg|ohg|ug|gbr|co|ev)\b", "", text)
    return re.sub(r"[^a-z0-9]", "", text)


def lead_next_id(cursor: Any, table: str, column: str, prefix: str) -> str:
    """Next free number in the form AC-0001.

    Only values in the expected format count, which keeps test data such as
    OP-TEST-9001 out of the sequence.
    """
    cursor.execute(
        f"SELECT {column} AS value FROM crm.{table} WHERE {column} ~ %s",
        (f"^{prefix}-[0-9]+$",),
    )
    highest = 0
    for row in cursor.fetchall():
        try:
            highest = max(highest, int(str(row["value"])[len(prefix) + 1:]))
        except (TypeError, ValueError):
            continue
    return f"{prefix}-{highest + 1:04d}"


def lead_next_customer_id(cursor: Any) -> str:
    """Next free customer number.

    Since crm.customers was dissolved it lives on the sites alone, so the
    count runs over every site rather than the main sites only - otherwise a
    number already handed out could come up a second time.
    """
    cursor.execute("SELECT customer_id AS value FROM crm.accounts WHERE customer_id ~ '^KD-[0-9]+$'")
    highest = 0
    for row in cursor.fetchall():
        try:
            highest = max(highest, int(str(row["value"])[3:]))
        except (TypeError, ValueError):
            continue
    return f"KD-{highest + 1:04d}"


def lead_validate(request: dict[str, Any]) -> str | None:
    """Server-side check against lead-intake.v3. The website checks too, but
    the endpoint is reachable without it."""
    for field in ("company", "street", "houseNumber", "postalCode", "city",
                  "firstName", "lastName", "email"):
        if not str(request.get(field) or "").strip():
            return f"Required field missing: {field}."
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]{2,}$", str(request.get("email"))):
        return "The e-mail address is not valid."
    if not re.match(r"^[0-9]{5}$", str(request.get("postalCode")).strip()):
        return "The postal code must have five digits."
    try:
        headcount = int(request.get("employees"))
    except (TypeError, ValueError):
        return "The number of employees is missing or not a number."
    if headcount < 1 or headcount > 100000:
        return "The number of employees is outside the allowed range."
    if request.get("consent") is not True:
        return "Without consent to data processing nothing is stored."
    return None


def owner_capacity() -> int:
    raw = os.environ.get("NORDBREW_OWNER_MAX_ACCOUNTS", "50").strip()
    try:
        value = int(raw)
    except ValueError as error:
        raise ValueError("NORDBREW_OWNER_MAX_ACCOUNTS must be a positive integer") from error
    if value <= 0:
        raise ValueError("NORDBREW_OWNER_MAX_ACCOUNTS must be a positive integer")
    return value


def owner_loads(cursor: Any) -> dict[str, int]:
    cursor.execute(
        """
        SELECT mapping.owner_key, count(account.account_id)::int AS account_count
          FROM governance.fixture_user_owner_map mapping
          JOIN governance.fixture_users fixture
            ON fixture.fixture_key = mapping.fixture_key
           AND fixture.active
           AND fixture.role_key = 'sales'
          LEFT JOIN crm.accounts account ON account.owner = mapping.owner_key
         WHERE mapping.active
         GROUP BY mapping.owner_key
         ORDER BY account_count ASC, mapping.owner_key ASC
        """
    )
    return {
        str(row["owner_key"]): int(row["account_count"])
        for row in cursor.fetchall()
    }


def audit_owner_capacity(cursor: Any, account_id: str, capacity: int,
                         loads: dict[str, int]) -> None:
    cursor.execute(
        """
        INSERT INTO governance.audit_events
            (correlation_id, source, role_key, resource_key, action, decision,
             visible_fields, reason, metadata)
        VALUES (%s, 'local-provider-owner-assignment', 'service_account',
                'accounts', 'assign_owner', 'deny', %s, %s, %s::jsonb)
        """,
        (str(uuid.uuid4()), ["account_id", "owner_capacity", "owner_loads"],
         "Keine aktive Sales-Zustaendigkeit hat mehr Kapazitaet fuer diesen Account.",
         json.dumps({"account_id": account_id, "max_accounts": capacity,
                     "owner_loads": loads}, ensure_ascii=False)),
    )


def choose_owner(loads: dict[str, int], capacity: int) -> str | None:
    available = [
        (count, owner)
        for owner, count in loads.items()
        if count < capacity
    ]
    if not available:
        return None
    return min(available, key=lambda item: (item[0], item[1]))[1]


def assign_unowned_accounts(cursor: Any, limit: int | None = None) -> dict[str, Any]:
    """Assign unowned accounts under one transaction-wide advisory lock."""
    capacity = owner_capacity()
    cursor.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", (OWNER_ASSIGNMENT_LOCK,))
    loads = owner_loads(cursor)
    query = """
        SELECT account_id
          FROM crm.accounts
         WHERE owner IS NULL OR btrim(owner) = ''
         ORDER BY account_id
    """
    params: tuple[Any, ...] = ()
    if limit is not None:
        query += " LIMIT %s"
        params = (limit,)
    cursor.execute(query, params)
    account_ids = [str(row["account_id"]) for row in cursor.fetchall()]
    assigned: list[dict[str, str]] = []
    unassigned: list[str] = []
    for account_id in account_ids:
        owner = choose_owner(loads, capacity)
        if owner is None:
            audit_owner_capacity(cursor, account_id, capacity, loads)
            unassigned.append(account_id)
            continue
        cursor.execute(
            "UPDATE crm.accounts SET owner = %s, updated_at = now() WHERE account_id = %s",
            (owner, account_id),
        )
        loads[owner] += 1
        assigned.append({"account_id": account_id, "owner": owner})
    return {
        "assigned": assigned,
        "unassigned": unassigned,
        "max_accounts": capacity,
        "owner_loads": loads,
    }


def lead_owner(cursor: Any, account: dict[str, Any] | None) -> str | None:
    """Keep an existing owner or assign the least-loaded available owner."""
    existing = str(account.get("owner") or "").strip() if account else ""
    if existing:
        return existing
    capacity = owner_capacity()
    cursor.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", (OWNER_ASSIGNMENT_LOCK,))
    loads = owner_loads(cursor)
    owner = choose_owner(loads, capacity)
    account_id = str(account.get("account_id") or "").strip() if account else ""
    if owner and account_id:
        cursor.execute(
            "UPDATE crm.accounts SET owner = %s, updated_at = now() WHERE account_id = %s",
            (owner, account_id),
        )
    elif owner:
        loads[owner] += 1
    elif account_id:
        audit_owner_capacity(cursor, account_id, capacity, loads)
    return owner


def lead_positions(cursor: Any, opportunity_id: str, interests: set[str], headcount: int) -> list[dict[str, Any]]:
    """Positions from the catalogue, by the same rules as before: one machine
    matching the headcount, and service as its own position only when the
    machine is bought - with rental alone it is part of the rental price."""
    wants_purchase = "purchase" in interests
    wants_rental = "rental" in interests
    wants_service = "service" in interests and not (wants_rental and not wants_purchase)

    rows: list[dict[str, Any]] = []
    if wants_purchase or wants_rental:
        cursor.execute(
            """
            SELECT product_id, name, unit, purchase_price, rental_price,
                   service_price, rental_months
            FROM crm.products
            WHERE active AND people_from IS NOT NULL AND people_to IS NOT NULL
              AND %s BETWEEN people_from AND people_to
            ORDER BY product_id LIMIT 1
            """,
            (headcount,),
        )
        machine = cursor.fetchone()
        # Above the highest range the quantity is not settled. Better no
        # position at all than a guessed one.
        if machine:
            # product_type describes the kind of business, not the category:
            # the data holds Kauf, Miete, Service and Verbrauchsmaterial.
            # Those values are existing CRM data and stay German.
            rows.append({**machine, "product_type": "Kauf" if wants_purchase else "Miete"})
    if wants_service:
        cursor.execute(
            """
            SELECT product_id, name, unit, purchase_price, rental_price,
                   service_price, rental_months
            FROM crm.products WHERE product_id = 'PR-020' AND active
            """
        )
        service = cursor.fetchone()
        if service:
            rows.append({**service, "product_type": "Service"})

    created = []
    for number, row in enumerate(rows, start=1):
        position_id = f"{opportunity_id}-{number:02d}"
        cursor.execute(
            """
            INSERT INTO crm.opportunity_positions
                (position_id, opportunity_id, product_id, quantity, unit,
                 purchase_price, rental_price, service_price, rental_months,
                 net_total, source_product_name, product_type, valid_from)
            VALUES (%s, %s, %s, 1, %s, %s, %s, %s, %s, %s, %s, %s, CURRENT_DATE)
            """,
            (position_id, opportunity_id, row["product_id"], row.get("unit"),
             row.get("purchase_price"), row.get("rental_price"), row.get("service_price"),
             row.get("rental_months"), lead_position_total(row), row.get("name"),
             row.get("product_type")),
        )
        created.append({"position_id": position_id, "product_id": row["product_id"],
                        "name": row.get("name")})
    return created


def lead_position_total(row: dict[str, Any]) -> Decimal | None:
    product_type = str(row.get("product_type") or "")
    price_key = "purchase_price" if product_type == "Kauf" else (
        "rental_price" if product_type == "Miete" else "service_price"
    )
    price = row.get(price_key)
    if price is None:
        return None
    quantity = Decimal("1")
    total = Decimal(str(price)) * quantity
    months = row.get("rental_months")
    if product_type in {"Miete", "Service"} and months:
        total *= Decimal(str(months))
    return total


def handle_lead(body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    """Takes a request per lead-intake.v3 and creates customer, site, contact
    and opportunity in crm.*."""
    request = body.get("request") if isinstance(body.get("request"), dict) else body
    # The contract's source tag. It is reported back and logged, but the
    # CRM rows carry LEAD_SOURCE_LABEL instead.
    source = str(body.get("source") or "website-form")

    problem = lead_validate(request)
    if problem:
        return 422, {"status": "invalid", "reason": problem}

    headcount = int(request["employees"])
    interests = {str(x).strip().lower() for x in (request.get("interests") or [])}

    try:
        import psycopg
        from psycopg.rows import dict_row

        with psycopg.connect(host=DB_HOST, port=DB_PORT, dbname=DB_NAME, user=DB_USER,
                             password=DB_PASSWORD, connect_timeout=3,
                             row_factory=dict_row) as connection:
            with connection.cursor() as cursor:
                # Serialises concurrent requests so two leads cannot get the
                # same number. Held until the transaction ends.
                cursor.execute("SELECT pg_advisory_xact_lock(hashtext('nordbrew.lead.intake'))")

                company_key = lead_normalise(request["company"])
                address_key = lead_normalise(f"{request['street']} {request['houseNumber']}")
                postal_code = str(request["postalCode"]).strip()
                email = str(request["email"]).strip().lower()

                cursor.execute(
                    "SELECT account_id, customer_id, owner, company, street, postal_code FROM crm.accounts"
                )
                account = None
                for row in cursor.fetchall():
                    if (lead_normalise(row["company"]) == company_key
                            and lead_normalise(row["street"]) == address_key
                            and str(row["postal_code"] or "").strip() == postal_code):
                        account = dict(row)
                        break

                cursor.execute(
                    "SELECT contact_id, account_id, customer_id FROM crm.contacts WHERE lower(btrim(email)) = %s LIMIT 1",
                    (email,),
                )
                contact = cursor.fetchone()

                owner = lead_owner(cursor, account)
                today = datetime.now(timezone.utc).date()

                if account:
                    account_id = str(account["account_id"])
                    customer_id = str(account["customer_id"])
                    cursor.execute(
                        "UPDATE crm.accounts SET last_activity_date = %s, updated_at = now() WHERE account_id = %s",
                        (today, account_id),
                    )
                else:
                    customer_id = lead_next_customer_id(cursor)
                    account_id = lead_next_id(cursor, "accounts", "account_id", "AC")
                    # A form request names exactly one address, so the new site
                    # is the main site and therefore its own parent.
                    cursor.execute(
                        """
                        INSERT INTO crm.accounts
                            (account_id, parent_account_id, customer_id, company, status, owner,
                             employees, website, street, postal_code, city, country, source,
                             first_contact_date, last_activity_date, compliance_status, notes)
                        VALUES (%s, %s, %s, %s, 'Lead', %s, %s, %s, %s, %s, %s, 'DE', %s, %s, %s, 'offen', %s)
                        """,
                        (account_id, account_id, customer_id, str(request["company"]), owner, headcount,
                         str(request.get("website") or "") or None,
                         f"{request['street']} {request['houseNumber']}", postal_code, str(request["city"]),
                         LEAD_SOURCE_LABEL, today, today,
                         # Stored CRM content, shown next to the German data.
                         "Anfrage ueber das Website-Formular."),
                    )
                    if owner is None:
                        audit_owner_capacity(cursor, account_id, owner_capacity(), owner_loads(cursor))

                if contact:
                    contact_id = str(contact["contact_id"])
                else:
                    contact_id = lead_next_id(cursor, "contacts", "contact_id", "KT")
                    cursor.execute(
                        """
                        INSERT INTO crm.contacts
                            (contact_id, customer_id, account_id, first_name, last_name,
                             email, phone, is_primary, contact_preference)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                        """,
                        (contact_id, customer_id, account_id, str(request["firstName"]),
                         str(request["lastName"]), email,
                         str(request.get("phone") or "") or None,
                         account is None,
                         "Telefon" if str(request.get("phone") or "").strip() else "E-Mail"),
                    )

                opportunity_id = lead_next_id(cursor, "opportunities", "opportunity_id", "OP")
                labels = sorted(LEAD_INTEREST_LABELS[i] for i in interests if i in LEAD_INTEREST_LABELS)
                title = "Website-Anfrage: " + (", ".join(labels) if labels else "keine Angabe")
                note_parts = [f"Mitarbeitende: {headcount}"]
                if request.get("recommendation"):
                    note_parts.append(f"Empfehlung der Website: {request['recommendation']}")
                if request.get("message"):
                    note_parts.append(f"Nachricht: {request['message']}")

                cursor.execute(
                    """
                    INSERT INTO crm.opportunities
                        (opportunity_id, customer_id, account_id, title, phase, status, owner,
                         notes, purchase_interest, rental_interest, beans_interest,
                         service_contract_interest, employees, probability_percent,
                         created_on, expected_close, source)
                    VALUES (%s, %s, %s, %s, 'Qualifizierung', 'offen', %s, %s, %s, %s, %s, %s, %s, 10, %s, %s, %s)
                    """,
                    (opportunity_id, customer_id, account_id, title, owner, ". ".join(note_parts),
                     "purchase" in interests, "rental" in interests, "beans" in interests,
                     "service" in interests, headcount, today,
                     today + timedelta(days=60), LEAD_SOURCE_LABEL),
                )

                positions = lead_positions(cursor, opportunity_id, interests, headcount)
                lead_correlation_id = str(uuid.uuid4())
                cursor.execute(
                    """
                    INSERT INTO governance.audit_events
                        (correlation_id, source, role_key, resource_key, action,
                         decision, visible_fields, reason, metadata)
                    VALUES (%s, 'local-provider-lead-intake', 'service_account',
                            'pipeline', 'create', 'allow', %s, %s, %s::jsonb)
                    """,
                    (
                        lead_correlation_id,
                        [
                            "account_id", "customer_id", "contact_id",
                            "opportunity_id", "owner", "positions",
                        ],
                        "Website-Lead validiert und als Opportunity mit Positionen angelegt.",
                        json.dumps(
                            {
                                "source": source,
                                "account_id": account_id,
                                "customer_id": customer_id,
                                "contact_id": contact_id,
                                "opportunity_id": opportunity_id,
                                "owner": owner,
                                "positions": positions,
                            },
                            ensure_ascii=False,
                        ),
                    ),
                )
            connection.commit()

        result = {
            "status": "created",
            "account_id": account_id,
            "customer_id": customer_id,
            "contact_id": contact_id,
            "opportunity_id": opportunity_id,
            "account_created": account is None,
            "contact_created": contact is None,
            "owner": owner,
            "source": source,
            "positions": positions,
            "updated_at": now(),
        }
        result["notification"] = emit_event_after_commit({
            "correlation_id": lead_correlation_id,
            "event_key": f"lead:{opportunity_id}:assigned",
            "kind": "lead_assigned",
            "title": f"Lead {opportunity_id} zugewiesen",
            "body": f"Die Opportunity {opportunity_id} wurde dem zuständigen Sales-Account zugewiesen.",
            "entity": "pipeline", "entity_id": opportunity_id,
            "recipients": {"account_ids": [account_id]},
            "metadata": {"account_id": account_id, "customer_id": customer_id, "owner": owner},
        })
        return 201, result
    except Exception as error:
        return 503, {"status": "connector_unavailable", "reason": str(error)}


def handle_sites(body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    """Creates further sites for an existing customer.

    Lead qualification reads them off the company website. The provider hands
    out the numbers, not the workflow: that one counted up from the main
    site's number and could have hit a number already taken.
    """
    parent_input = str(body.get("account_id") or "").strip()
    sites = body.get("sites")
    if not parent_input:
        return 422, {"status": "invalid", "reason": "account_id is missing."}
    if not isinstance(sites, list) or not sites:
        return 422, {"status": "invalid", "reason": "sites is missing or empty."}
    if len(sites) > 10:
        return 422, {"status": "invalid", "reason": "More than ten sites at once."}

    try:
        import psycopg
        from psycopg.rows import dict_row

        with psycopg.connect(host=DB_HOST, port=DB_PORT, dbname=DB_NAME, user=DB_USER,
                             password=DB_PASSWORD, connect_timeout=3,
                             row_factory=dict_row) as connection:
            with connection.cursor() as cursor:
                cursor.execute("SELECT pg_advisory_xact_lock(hashtext('nordbrew.lead.intake'))")
                cursor.execute(
                    "SELECT account_id, parent_account_id, customer_id, company, status, owner,"
                    " industry, compliance_status, first_contact_date"
                    " FROM crm.accounts WHERE account_id = %s",
                    (parent_input,),
                )
                parent = cursor.fetchone()
                if not parent:
                    return 422, {"status": "invalid", "reason": f"Site {parent_input} is unknown."}

                # The parent is always the main site, never a secondary one:
                # otherwise a chain would form instead of a flat assignment.
                parent_id = str(parent["parent_account_id"] or parent["account_id"])
                today = datetime.now(timezone.utc).date()
                created = []
                for entry in sites:
                    if not isinstance(entry, dict):
                        continue
                    city = str(entry.get("city") or "").strip()
                    if not city:
                        continue
                    account_id = lead_next_id(cursor, "accounts", "account_id", "AC")
                    label = str(entry.get("label") or city).strip()
                    postal_code = str(entry.get("postalCode") or "").strip()
                    has_postal_code = postal_code.isdigit() and len(postal_code) == 5
                    cursor.execute(
                        """
                        INSERT INTO crm.accounts
                            (account_id, parent_account_id, customer_id, company, status, owner,
                             street, postal_code, city, country, industry, source,
                             first_contact_date, last_activity_date, compliance_status, notes)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'Lead-Qualifizierung',
                                %s, %s, %s, %s)
                        """,
                        (account_id, parent_id, parent["customer_id"],
                         # Company name and source are CRM content and stay German.
                         f"{parent['company']} – Standort {label}",
                         parent["status"], parent["owner"],
                         str(entry.get("street") or "").strip() or None,
                         postal_code if has_postal_code else None,
                         city, "DE" if has_postal_code else None,
                         parent["industry"], parent["first_contact_date"], today,
                         parent["compliance_status"],
                         str(entry.get("note") or "").strip() or None),
                    )
                    created.append({"account_id": account_id, "city": city,
                                    "label": label,
                                    "street": str(entry.get("street") or "").strip(),
                                    "postalCode": postal_code})
            connection.commit()

        return 201, {"status": "created", "parent_account_id": parent_id,
                     "customer_id": str(parent["customer_id"]),
                     "count": len(created), "sites": created,
                     "updated_at": now()}
    except Exception as error:
        return 503, {"status": "connector_unavailable", "reason": str(error)}


def handle_owner_assignment(body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
    raw_limit = body.get("limit")
    limit: int | None = None
    if raw_limit is not None:
        try:
            limit = int(raw_limit)
        except (TypeError, ValueError):
            return 422, {"status": "invalid", "reason": "limit must be a positive integer"}
        if limit <= 0 or limit > 1000:
            return 422, {"status": "invalid", "reason": "limit must be between 1 and 1000"}
    try:
        with _db_connection() as connection:
            with connection.cursor() as cursor:
                result = assign_unowned_accounts(cursor, limit)
            connection.commit()
        result.update({
            "status": "completed" if not result["unassigned"] else "completed_with_unassigned",
            "updated_at": now(),
        })
        return 200, result
    except ValueError as error:
        return 422, {"status": "invalid", "reason": str(error)}
    except Exception as error:
        return 503, {"status": "connector_unavailable", "reason": str(error)}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt: str, *args: Any) -> None:
        print(f"local-provider: {fmt % args}", flush=True)

    def send_json(self, status: int, payload: Any) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("content-type", "application/json; charset=utf-8")
        self.send_header("content-length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self) -> None:
        path = urlsplit(self.path).path
        query = parse_qs(urlsplit(self.path).query)
        if path == "/health":
            self.send_json(200, {
                "ok": True,
                "service": "local-provider",
                "mode": "local_llm" if MODEL_STATUS == "verified" else "deterministic_fallback",
                "model_status": MODEL_STATUS,
                "llm_model": OLLAMA_MODEL or None,
            })
        elif path == "/v1/catalog":
            self.send_json(200, {"ok": True, "records": catalog_rows(), "updated_at": now()})
        elif path == "/v1/demo/users":
            self.send_json(200, {"ok": True, "users": list(DEMO_USERS.values())})
        elif path == "/v1/notifications":
            fixture_user = str((query.get("fixture_user") or [""])[0]).strip()
            if not fixture_user:
                self.send_json(422, {"status": "invalid", "reason": "fixture_user is required"})
                return
            try:
                with _db_connection() as connection:
                    with connection.cursor() as cursor:
                        cursor.execute(
                            """
                            SELECT notification_id, created_at, event_key, role_key, kind, title,
                                   body, entity, entity_id, read_at, metadata
                            FROM governance.notifications
                            WHERE fixture_user = %s
                            ORDER BY read_at NULLS FIRST, created_at DESC, notification_id DESC
                            """,
                            (fixture_user,),
                        )
                        rows = [
                            {
                                key: value.isoformat() if hasattr(value, "isoformat") else value
                                for key, value in dict(row).items()
                            }
                            for row in cursor.fetchall()
                        ]
                        cursor.execute(
                            "SELECT count(*) AS unread_count FROM governance.notifications "
                            "WHERE fixture_user = %s AND read_at IS NULL",
                            (fixture_user,),
                        )
                        unread = cursor.fetchone()["unread_count"]
                self.send_json(200, {"ok": True, "fixture_user": fixture_user,
                                     "unread_count": int(unread), "notifications": rows,
                                     "updated_at": now()})
            except Exception as error:
                self.send_json(503, {"status": "connector_unavailable", "reason": str(error)})
        elif path == "/v1/mail/drafts":
            MAIL_DIR.mkdir(parents=True, exist_ok=True)
            self.send_json(200, {"ok": True, "drafts": sorted(p.name for p in MAIL_DIR.glob("*.eml"))})
        elif self.path.startswith("/v1/documents/"):
            name = Path(unquote(self.path.removeprefix("/v1/documents/"))).name
            path = DOC_DIR / name
            if not name or path.suffix not in {".pdf", ".docx", ".html"} or not path.is_file():
                self.send_json(404, {"error": "document_not_found"})
                return
            content_types = {".pdf": "application/pdf", ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".html": "text/html; charset=utf-8"}
            raw = path.read_bytes()
            self.send_response(200)
            self.send_header("content-type", content_types[path.suffix])
            self.send_header("content-length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
        else:
            self.send_json(404, {"error": "not_found"})

    def do_POST(self) -> None:
        try:
            length = int(self.headers.get("content-length", "0"))
            body = json.loads(self.rfile.read(length) or b"{}")
        except (ValueError, json.JSONDecodeError):
            self.send_json(400, {"error": "invalid_json"})
            return
        if self.path == "/v1/knowledge/source" or (self.path == "/v1/knowledge/query" and body.get("delegation")):
            if not os.getenv("NORDBREW_RAG_KEY"):
                self.send_json(403, {"status": "denied"})
                return
            import rag
            status, result = rag.handle(body, OLLAMA_MODEL, self.path.endswith("/source"))
            self.send_json(status, result)
        elif self.path == "/v1/knowledge/query":
            self.send_json(200, query(body))
        elif self.path == "/v1/offers/action":
            status, result = handle_offer_action(body)
            self.send_json(status, result)
        elif self.path == "/v1/opportunities/action":
            status, result = handle_opportunity_action(body)
            self.send_json(status, result)
        elif self.path == "/v1/leads/intake":
            status, result = handle_lead(body)
            self.send_json(status, result)
        elif self.path == "/v1/accounts/sites":
            status, result = handle_sites(body)
            self.send_json(status, result)
        elif self.path == "/v1/accounts/assign-owners":
            status, result = handle_owner_assignment(body)
            self.send_json(status, result)
        elif self.path == "/v1/contracts/create":
            status, result = handle_contract(body)
            self.send_json(status, result)
        elif self.path == "/v1/contracts/action":
            status, result = handle_contract_action(body)
            self.send_json(status, result)
        elif self.path == "/v1/documents/render":
            self.send_json(200, handle_document(body))
        elif self.path == "/v1/mail/drafts":
            self.send_json(201, handle_draft(body))
        elif self.path == "/v1/notifications":
            status, result = create_notification_event(body)
            self.send_json(status, result)
        elif self.path == "/v1/due-items/process":
            status, result = process_due_items(body)
            self.send_json(status, result)
        elif self.path == "/v1/due-items/resolve":
            status, result = resolve_due_items(body)
            self.send_json(status, result)
        else:
            self.send_json(404, {"error": "not_found"})


def connector_snapshot_exists(connection: Any) -> bool:
    with connection.cursor() as cursor:
        cursor.execute("SELECT EXISTS (SELECT 1 FROM crm.import_runs WHERE mode = 'connector_export')")
        return bool(cursor.fetchone()[0])


def bootstrap_repo_snapshot(connection: Any) -> None:
    """Load the versioned demo snapshot automatically on a fresh local volume."""
    if not all(path.exists() for path in SNAPSHOT_FILES) or connector_snapshot_exists(connection):
        return
    command = [
        sys.executable,
        str(ROOT / "import-google-snapshot.py"),
        *map(str, SNAPSHOT_FILES),
        "--replace",
        "--host", DB_HOST,
        "--port", str(DB_PORT),
        "--database", DB_NAME,
        "--user", DB_USER,
    ]
    result = subprocess.run(command, capture_output=True, text=True, check=False)
    if result.returncode != 0:
        detail = (result.stderr or result.stdout or "unbekannter Snapshot-Fehler").strip()
        raise RuntimeError(f"Versionierter lokaler Snapshot konnte nicht geladen werden: {detail[-2000:]}")
    print(f"local-provider: versioned repo snapshot loaded: {result.stdout.strip()}", flush=True)


if __name__ == "__main__":
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    try:
        with connect_normalized_database() as connection:
            runs_sql = ROOT / "06-workflow-runs.sql"
            if not runs_sql.is_file():
                runs_sql = ROOT.parent / "admin" / "db" / runs_sql.name
            connection.execute(runs_sql.read_text(encoding="utf-8"))
            connection.commit()
            ensure_notification_schema(connection)
            ensure_data_quality_schema(connection)
            ensure_offer_dispatch_schema(connection)
            ensure_local_schema_compat(connection)
            ensure_template_schema(connection)
            ensure_department_chat_schema(connection)
            with connection.cursor() as cursor:
                cursor.execute("CREATE TABLE IF NOT EXISTS local_knowledge_records (kind TEXT NOT NULL, record_key TEXT NOT NULL, payload JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (kind, record_key))")
                bootstrap_repo_snapshot(connection)
                catalog = catalog_rows_from_file()
                records = fixture_records()
                for row in catalog:
                    cursor.execute("INSERT INTO local_knowledge_records (kind, record_key, payload) VALUES ('product_catalog', %s, %s) ON CONFLICT DO NOTHING", (row.get("product_id") or row.get("name"), json.dumps(row)))
                for kind in records:
                    key_names = {"opportunities": "opportunity_id", "offers": "reference", "customers": "customer_id", "purchasing": "supplier_id", "inventory": "product_id", "orders": "order_id", "tickets": "ticket_id", "contracts": "reference", "templates": "template_id"}
                    key_name = key_names.get(kind)
                    if not key_name:
                        continue
                    for row in records.get(kind, []):
                        cursor.execute("INSERT INTO local_knowledge_records (kind, record_key, payload) VALUES (%s, %s, %s) ON CONFLICT DO NOTHING", (kind, row.get(key_name), json.dumps(row)))
                seed_normalized(connection, catalog, records)
                ensure_offer_documents(connection)
                ensure_template_seed(connection, records)
                ensure_contract_template_alignment(connection)
            connection.commit()
        print("local-provider: Postgres normalized domain and compatibility snapshot ready", flush=True)
    except Exception as error:
        print(f"local-provider: Postgres unavailable, fixture fallback active: {error}", flush=True)
    if os.getenv("NORDBREW_RAG_KEY"):
        import rag
        with connect_normalized_database() as rag_connection:
            rag.install(rag_connection)
        print("local-provider: curated RAG index ready", flush=True)
    OLLAMA_MODEL, MODEL_STATUS = discover_local_model()
    if OLLAMA_MODEL:
        print(f"Local model selected: {OLLAMA_MODEL} (inference not yet verified)", flush=True)
    else:
        print(f"Ollama {MODEL_STATUS}. Prüfe Ollama und installiere ggf. ein lokales Chatmodell "
              "mit ollama pull gemma4:e4b. Danach den Provider neu starten.", flush=True)
    print(f"local-provider listening on :{PORT}", flush=True)
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
