#!/usr/bin/env python3
"""Import a Google-Sheets JSON export into the normalized local CRM model.

The export is intentionally supplied as a separate file so no Google token or
customer data needs to be committed to Git. The script is idempotent and can
optionally replace the local domain snapshot after a database backup.
"""

from __future__ import annotations

import argparse
import json
import re
from datetime import date
from pathlib import Path
from typing import Any

import psycopg


NUMBER_RE = re.compile(r"[^0-9,.-]+")

SOURCE_SHEETS = {
    "accounts": ("123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM", "Accounts", ("account_id",)),
    "contacts": ("123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM", "Kontakte", ("kontakt_id",)),
    "pipeline": ("123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM", "Pipeline", ("opportunity_id",)),
    "pipeline_positions": ("123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM", "Pipelinepositionen", ("position_id",)),
    "offers": ("123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM", "Angebote", ("angebot_id", "revision_id")),
    "offer_positions": ("123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM", "Angebotspositionen", ("position_id",)),
    "contracts": ("123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM", "Verträge", ("vertrag_id",)),
    "contract_positions": ("123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM", "Vertragspositionen", ("position_id",)),
    "devices": ("123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM", "Geräte", ("geraet_id",)),
    "products": ("1z0JVw4XCQ3pHmGwXxihLTwf1lkQg3e7V6tOeTn79MP0", "Produkte", ("produkt_id",)),
    "discounts": ("1z0JVw4XCQ3pHmGwXxihLTwf1lkQg3e7V6tOeTn79MP0", "Rabatte", ("regel_id",)),
    "inventory": ("1-s-58yTveT34B7MzjARftzOiRucdOvar4Zgy2P7UrQM", "Lagerbestand", ("artikel_id", "produkt_id")),
    "suppliers": ("1ehunr9Wog1xDO2-EzyBadzpDizIkRBp2Q6a6Z2Qj8XI", "Lieferanten", ("lieferant_id",)),
    "purchase_prices": ("1ehunr9Wog1xDO2-EzyBadzpDizIkRBp2Q6a6Z2Qj8XI", "Einkaufspreise", ("eintrag_id",)),
    "orders": ("1VgWJMIh_jP004u53CQrCDdjjIJiEt17RHOvCvplDgq8", "Bestellungen", ("bestellung_id",)),
    "order_positions": ("1VgWJMIh_jP004u53CQrCDdjjIJiEt17RHOvCvplDgq8", "Bestellpositionen", ("position_id",)),
    "tickets": ("1-cIOZOVqfAiuJJrjmJGWcWb7swRWWCN_N9x4eb7mkgE", "Tickets", ("ticket_id",)),
}


def text(value: Any) -> str | None:
    if value is None:
        return None
    result = str(value).strip()
    return result or None


def number(value: Any) -> float | None:
    raw = text(value)
    if not raw:
        return None
    raw = NUMBER_RE.sub("", raw).replace("%", "")
    if not raw:
        return None
    if "," in raw:
        raw = raw.replace(".", "").replace(",", ".")
    try:
        return float(raw)
    except ValueError:
        return None


def position_total(row: dict[str, Any]) -> float | None:
    """Return the complete value of one pipeline-position line."""
    amount = number(row.get("position_netto"))
    if amount is None:
        return None
    months = integer(row.get("laufzeit_monate"))
    return amount * months if months and months > 1 else amount


def integer(value: Any) -> int | None:
    parsed = number(value)
    return int(parsed) if parsed is not None else None


def boolean(value: Any) -> bool:
    return str(value or "").strip().lower() in {"ja", "true", "wahr", "1", "aktiv"}


def date_value(value: Any) -> date | None:
    raw = text(value)
    if not raw:
        return None
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", raw):
        return date.fromisoformat(raw)
    match = re.fullmatch(r"(\d{2})\.(\d{2})\.(\d{4})", raw)
    if match:
        return date(int(match.group(3)), int(match.group(2)), int(match.group(1)))
    return None


def rows(data: dict[str, Any], key: str) -> list[dict[str, Any]]:
    return [row for row in data.get(key, []) if isinstance(row, dict)]


def source_record_key(row: dict[str, Any], fields: tuple[str, ...], index: int) -> str:
    values = [text(row.get(field)) for field in fields]
    values = [value for value in values if value]
    return ":".join(values) if values else f"row-{index}"


def import_snapshot(connection: psycopg.Connection[Any], data: dict[str, Any], replace: bool) -> dict[str, int]:
    counts: dict[str, int] = {}
    with connection.cursor() as cur:
        if replace:
            cur.execute("TRUNCATE TABLE crm.source_rows, crm.contract_positions, crm.offer_positions, crm.opportunity_positions, crm.order_positions, crm.tickets, crm.devices, crm.contracts, crm.offers, crm.opportunities, crm.orders, crm.inventory, crm.purchase_prices, crm.suppliers, crm.discount_rules, crm.contacts, crm.accounts, crm.products, crm.templates RESTART IDENTITY CASCADE")

        source_row_count = 0
        for key, (source_id, sheet_name, key_fields) in SOURCE_SHEETS.items():
            for index, row in enumerate(rows(data, key), 1):
                cur.execute(
                    """
                    INSERT INTO crm.source_rows (source_id, sheet_name, record_key, payload)
                    VALUES (%s, %s, %s, %s::jsonb)
                    ON CONFLICT (source_id, sheet_name, record_key) DO UPDATE SET
                        payload=EXCLUDED.payload, imported_at=now()
                    """,
                    (source_id, sheet_name, source_record_key(row, key_fields, index), json.dumps(row, ensure_ascii=False)),
                )
                source_row_count += 1
        counts["source_rows"] = source_row_count

        account_by_id: dict[str, dict[str, Any]] = {}
        # Main site per customer: the lowest account_id. Deliberately not the
        # first row of the snapshot, so the source's order does not matter.
        haupt_by_customer: dict[str, str] = {}
        for row in rows(data, "accounts"):
            customer_id = text(row.get("customer_id"))
            account_id = text(row.get("account_id"))
            if not customer_id or not account_id:
                continue
            account_by_id[account_id] = row
            vorhanden = haupt_by_customer.get(customer_id)
            if vorhanden is None or account_id < vorhanden:
                haupt_by_customer[customer_id] = account_id
            cur.execute(
                """
                INSERT INTO crm.accounts
                    (account_id, customer_id, company, status, owner, employees, website,
                     street, postal_code, city, country, industry, source,
                     first_contact_date, last_activity_date, compliance_status, notes)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (account_id) DO UPDATE SET customer_id=EXCLUDED.customer_id,
                    company=EXCLUDED.company, status=EXCLUDED.status, owner=EXCLUDED.owner,
                    employees=EXCLUDED.employees, website=EXCLUDED.website, street=EXCLUDED.street,
                    postal_code=EXCLUDED.postal_code, city=EXCLUDED.city, country=EXCLUDED.country,
                    industry=EXCLUDED.industry, source=EXCLUDED.source,
                    first_contact_date=EXCLUDED.first_contact_date, last_activity_date=EXCLUDED.last_activity_date,
                    compliance_status=EXCLUDED.compliance_status, notes=EXCLUDED.notes,
                    updated_at=now()
                """,
                (account_id, customer_id, text(row.get("firma")) or account_id, text(row.get("status")) or "aktiv",
                 text(row.get("owner")), integer(row.get("mitarbeitende")), text(row.get("webseite")),
                 text(row.get("strasse")), text(row.get("plz")), text(row.get("ort")), text(row.get("land")),
                 text(row.get("branche")), text(row.get("quelle")), date_value(row.get("erstkontakt")),
                 date_value(row.get("letzte_aktivitaet")), text(row.get("compliance_status")), text(row.get("notiz"))),
            )
        for customer_id, haupt_id in haupt_by_customer.items():
            cur.execute(
                "UPDATE crm.accounts SET parent_account_id=%s WHERE customer_id=%s",
                (haupt_id, customer_id),
            )
        counts["accounts"] = len(account_by_id)
        counts["hauptstandorte"] = len(haupt_by_customer)

        for row in rows(data, "contacts"):
            contact_id = text(row.get("kontakt_id"))
            account_id = text(row.get("account_id"))
            account = account_by_id.get(account_id or "")
            if not contact_id or not account_id or not account:
                continue
            cur.execute(
                """
                INSERT INTO crm.contacts (contact_id, customer_id, account_id, first_name, last_name,
                                          email, phone, role_title, is_primary, contact_preference)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (contact_id) DO UPDATE SET customer_id=EXCLUDED.customer_id,
                    account_id=EXCLUDED.account_id, first_name=EXCLUDED.first_name,
                    last_name=EXCLUDED.last_name, email=EXCLUDED.email, phone=EXCLUDED.phone,
                    role_title=EXCLUDED.role_title, is_primary=EXCLUDED.is_primary,
                    contact_preference=EXCLUDED.contact_preference, updated_at=now()
                """,
                (contact_id, text(account.get("customer_id")), account_id, text(row.get("vorname")),
                 text(row.get("nachname")), text(row.get("email")), text(row.get("telefon")), text(row.get("rolle")),
                 boolean(row.get("hauptkontakt")), text(row.get("kontaktpraeferenz"))),
            )
        counts["contacts"] = len(rows(data, "contacts"))

        for row in rows(data, "products"):
            product_id = text(row.get("produkt_id"))
            if not product_id:
                continue
            cur.execute(
                """
                INSERT INTO crm.products
                    (product_id, name, category, summary, description, target_group,
                     people_from, people_to, purchase_price, rental_price, service_price,
                     rental_months, unit, valid_from, tax_rate_percent, active)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (product_id) DO UPDATE SET name=EXCLUDED.name,
                    category=EXCLUDED.category, summary=EXCLUDED.summary, description=EXCLUDED.description,
                    target_group=EXCLUDED.target_group, people_from=EXCLUDED.people_from,
                    people_to=EXCLUDED.people_to, purchase_price=EXCLUDED.purchase_price,
                    rental_price=EXCLUDED.rental_price, service_price=EXCLUDED.service_price,
                    rental_months=EXCLUDED.rental_months, unit=EXCLUDED.unit,
                    valid_from=EXCLUDED.valid_from, tax_rate_percent=EXCLUDED.tax_rate_percent,
                    active=EXCLUDED.active, updated_at=now()
                """,
                (product_id, text(row.get("name")) or product_id, text(row.get("kategorie")) or "unbekannt",
                 text(row.get("beschreibung")), text(row.get("beschreibung")), text(row.get("zielgruppe")),
                 integer(row.get("mitarbeitende_von")), integer(row.get("mitarbeitende_bis")),
                 number(row.get("kaufpreis_netto")), number(row.get("miete_monat_netto")),
                 number(row.get("service_monat_netto")), integer(row.get("laufzeit_monate")), text(row.get("einheit")),
                 date_value(row.get("gueltig_ab")), number(row.get("steuersatz_prozent")), boolean(row.get("aktiv"))),
            )
        counts["products"] = len(rows(data, "products"))

        for row in rows(data, "discounts"):
            rule_id = text(row.get("regel_id"))
            if not rule_id:
                continue
            cur.execute(
                """
                INSERT INTO crm.discount_rules
                    (rule_id, category, volume_from, volume_to, approval_from_percent,
                     max_discount_percent, approval_role, condition_text, valid_from, active)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, TRUE)
                ON CONFLICT (rule_id) DO UPDATE SET category=EXCLUDED.category,
                    volume_from=EXCLUDED.volume_from, volume_to=EXCLUDED.volume_to,
                    approval_from_percent=EXCLUDED.approval_from_percent,
                    max_discount_percent=EXCLUDED.max_discount_percent,
                    approval_role=EXCLUDED.approval_role, condition_text=EXCLUDED.condition_text,
                    valid_from=EXCLUDED.valid_from, active=TRUE
                """,
                (rule_id, text(row.get("kategorie")) or "unbekannt", number(row.get("auftragsvolumen_von")) or 0,
                 number(row.get("auftragsvolumen_bis")), number(row.get("freigabe_ab")) or 0,
                 number(row.get("max_rabatt")) or 0, text(row.get("freigabe_rolle")),
                 text(row.get("bedingung")), date_value(row.get("gueltig_ab"))),
            )
        counts["discounts"] = len(rows(data, "discounts"))

        opportunity_by_id: dict[str, dict[str, Any]] = {}
        for row in rows(data, "pipeline"):
            opportunity_id = text(row.get("opportunity_id"))
            account_id = text(row.get("account_id"))
            account = account_by_id.get(account_id or "")
            if not opportunity_id:
                continue
            opportunity_by_id[opportunity_id] = row
            cur.execute(
                """
                INSERT INTO crm.opportunities
                    (opportunity_id, customer_id, account_id, title, phase, status, owner,
                     notes, purchase_interest, rental_interest,
                     beans_interest, service_contract_interest, employees, discount_percent,
                     probability_percent, created_on, expected_close, source)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (opportunity_id) DO UPDATE SET customer_id=EXCLUDED.customer_id,
                    account_id=EXCLUDED.account_id, title=EXCLUDED.title, phase=EXCLUDED.phase,
                    status=EXCLUDED.status, owner=EXCLUDED.owner,
                    notes=EXCLUDED.notes, purchase_interest=EXCLUDED.purchase_interest,
                    rental_interest=EXCLUDED.rental_interest, beans_interest=EXCLUDED.beans_interest,
                    service_contract_interest=EXCLUDED.service_contract_interest, employees=EXCLUDED.employees,
                    discount_percent=EXCLUDED.discount_percent, probability_percent=EXCLUDED.probability_percent,
                    created_on=EXCLUDED.created_on, expected_close=EXCLUDED.expected_close,
                    source=EXCLUDED.source, updated_at=now()
                """,
                (opportunity_id, text(account.get("customer_id")) if account else None, account_id,
                 text(row.get("titel")) or opportunity_id, text(row.get("phase")) or "Qualifizierung",
                 "gewonnen" if text(row.get("phase")) == "gewonnen" else "offen", text(row.get("owner")),
                 text(row.get("notiz")), boolean(row.get("kauf")),
                 boolean(row.get("miete")), boolean(row.get("bohnen")), boolean(row.get("wartungsvertrag")),
                 integer(row.get("mitarbeitende")), number(row.get("rabatt_prozent")),
                 number(row.get("wahrscheinlichkeit_prozent")), date_value(row.get("erstellt")),
                 date_value(row.get("erwarteter_abschluss")), text(row.get("quelle"))),
            )
        counts["opportunities"] = len(opportunity_by_id)

        for row in rows(data, "pipeline_positions"):
            position_id = text(row.get("position_id"))
            if not position_id or not text(row.get("opportunity_id")) or not text(row.get("produkt_id")):
                continue
            cur.execute(
                """
                INSERT INTO crm.opportunity_positions
                    (position_id, opportunity_id, product_id, quantity, unit, purchase_price,
                     rental_price, rental_months, net_total, source_product_name, valid_from, product_type)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (position_id) DO UPDATE SET opportunity_id=EXCLUDED.opportunity_id,
                    product_id=EXCLUDED.product_id, quantity=EXCLUDED.quantity, unit=EXCLUDED.unit,
                    purchase_price=EXCLUDED.purchase_price, rental_price=EXCLUDED.rental_price,
                    rental_months=EXCLUDED.rental_months, net_total=EXCLUDED.net_total,
                    source_product_name=EXCLUDED.source_product_name, valid_from=EXCLUDED.valid_from,
                    product_type=EXCLUDED.product_type
                """,
                (position_id, text(row.get("opportunity_id")), text(row.get("produkt_id")), number(row.get("menge")) or 0,
                 text(row.get("einheit")), number(row.get("einzelpreis_netto")), None,
                 integer(row.get("laufzeit_monate")) or None, position_total(row),
                 text(row.get("produkt")), date_value(row.get("preis_gueltig_ab")), text(row.get("art"))),
            )
        counts["pipeline_positions"] = len(rows(data, "pipeline_positions"))

        # Some connector exports contain historical offers whose pipeline row
        # is no longer present in the current Pipeline tab. Preserve those
        # offers without breaking the relational foreign key.
        for row in rows(data, "offers"):
            opportunity_id = text(row.get("opportunity_id"))
            if not opportunity_id or opportunity_id in opportunity_by_id:
                continue
            account_id = text(row.get("account_id"))
            account = account_by_id.get(account_id or "")
            cur.execute(
                """
                INSERT INTO crm.opportunities
                    (opportunity_id, customer_id, account_id, title, phase, status, owner)
                VALUES (%s, %s, %s, %s, 'Angebot', 'offen', %s)
                ON CONFLICT (opportunity_id) DO NOTHING
                """,
                (opportunity_id, text(account.get("customer_id")) if account else None, account_id,
                 opportunity_id, text(row.get("owner"))),
            )
            opportunity_by_id[opportunity_id] = {"opportunity_id": opportunity_id}

        counts["opportunities"] = len(opportunity_by_id)
        offer_keys: set[tuple[str, int]] = set()
        for row in rows(data, "offers"):
            offer_id = text(row.get("angebot_id"))
            revision = integer(row.get("revision_id")) or 1
            account_id = text(row.get("account_id"))
            account = account_by_id.get(account_id or "")
            if not offer_id:
                continue
            offer_keys.add((offer_id, revision))
            cur.execute(
                """
                INSERT INTO crm.offers
                    (offer_id, revision, opportunity_id, customer_id, account_id, title, status,
                     approval_status, approved_by, approved_at, owner, net_total, discount_percent,
                     discount_rule, document_link, pdf_link, contact_id, created_on,
                     valid_until, max_discount_percent, approval_role, customer_request)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (offer_id, revision) DO UPDATE SET opportunity_id=EXCLUDED.opportunity_id,
                    customer_id=EXCLUDED.customer_id, account_id=EXCLUDED.account_id, title=EXCLUDED.title,
                    status=EXCLUDED.status, approval_status=EXCLUDED.approval_status,
                    approved_by=EXCLUDED.approved_by, approved_at=EXCLUDED.approved_at,
                    owner=EXCLUDED.owner, net_total=EXCLUDED.net_total, discount_percent=EXCLUDED.discount_percent,
                    discount_rule=EXCLUDED.discount_rule, document_link=EXCLUDED.document_link,
                    pdf_link=EXCLUDED.pdf_link, contact_id=EXCLUDED.contact_id,
                    created_on=EXCLUDED.created_on, valid_until=EXCLUDED.valid_until,
                    max_discount_percent=EXCLUDED.max_discount_percent, approval_role=EXCLUDED.approval_role,
                    customer_request=EXCLUDED.customer_request, updated_at=now()
                """,
                (offer_id, revision, text(row.get("opportunity_id")), text(account.get("customer_id")) if account else None,
                 account_id, offer_id, text(row.get("status")) or "Entwurf", text(row.get("freigabe_status")),
                 text(row.get("freigegeben_von")), date_value(row.get("freigegeben_am")), text(row.get("owner")),
                 number(row.get("auftragsvolumen_netto")), number(row.get("rabatt_prozent")), text(row.get("rabatt_regel")),
                 text(row.get("dokument_link")), text(row.get("pdf_link")), text(row.get("kontakt_id")),
                 date_value(row.get("erstellt_am")), date_value(row.get("gueltig_bis")), number(row.get("max_rabatt")),
                 text(row.get("freigabe_rolle")), text(row.get("kundenwunsch"))),
            )
        counts["offers"] = len(offer_keys)

        for row in rows(data, "offer_positions"):
            position_id = text(row.get("position_id"))
            offer_id = text(row.get("angebot_id"))
            revision = integer(row.get("revision_id")) or 1
            if not position_id or not offer_id or not text(row.get("produkt_id")):
                continue
            cur.execute(
                """
                INSERT INTO crm.offer_positions
                    (position_id, offer_id, revision, product_id, quantity, unit,
                     purchase_price, rental_price, rental_months, net_total,
                     source_product_name, valid_from, product_type)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (position_id) DO UPDATE SET offer_id=EXCLUDED.offer_id,
                    revision=EXCLUDED.revision, product_id=EXCLUDED.product_id, quantity=EXCLUDED.quantity,
                    unit=EXCLUDED.unit, purchase_price=EXCLUDED.purchase_price, rental_price=EXCLUDED.rental_price,
                    rental_months=EXCLUDED.rental_months, net_total=EXCLUDED.net_total,
                    source_product_name=EXCLUDED.source_product_name, valid_from=EXCLUDED.valid_from,
                    product_type=EXCLUDED.product_type
                """,
                (position_id, offer_id, revision, text(row.get("produkt_id")), number(row.get("menge")) or 0,
                 text(row.get("einheit")), number(row.get("einzelpreis_netto")), None,
                 integer(row.get("laufzeit_monate")) or None, number(row.get("position_netto")),
                 text(row.get("produkt")), date_value(row.get("preis_gueltig_ab")), text(row.get("art"))),
            )
        counts["offer_positions"] = len(rows(data, "offer_positions"))

        for row in rows(data, "contracts"):
            contract_id = text(row.get("vertrag_id"))
            account_id = text(row.get("account_id"))
            account = account_by_id.get(account_id or "")
            if not contract_id or not account:
                continue
            offer_id = text(row.get("angebot_id"))
            offer_revision = None
            if offer_id:
                cur.execute("SELECT max(revision) FROM crm.offers WHERE offer_id=%s", (offer_id,))
                offer_revision = cur.fetchone()[0]
            if offer_revision is None:
                offer_id = None
            cur.execute(
                """
                INSERT INTO crm.contracts
                    (contract_id, revision, offer_id, offer_revision, customer_id, account_id,
                     contact_id, contract_type, status, owner, start_date, term_months, end_date,
                     termination_notice_months, renewal, service_package, one_time_net, monthly_net,
                     discount_percent, document_link, pdf_link, signed_at)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (contract_id) DO UPDATE SET revision=EXCLUDED.revision,
                    offer_id=EXCLUDED.offer_id, offer_revision=EXCLUDED.offer_revision,
                    customer_id=EXCLUDED.customer_id, account_id=EXCLUDED.account_id,
                    contact_id=EXCLUDED.contact_id, contract_type=EXCLUDED.contract_type,
                    status=EXCLUDED.status, owner=EXCLUDED.owner, start_date=EXCLUDED.start_date,
                    term_months=EXCLUDED.term_months, end_date=EXCLUDED.end_date,
                    termination_notice_months=EXCLUDED.termination_notice_months, renewal=EXCLUDED.renewal,
                    service_package=EXCLUDED.service_package, one_time_net=EXCLUDED.one_time_net,
                    monthly_net=EXCLUDED.monthly_net, discount_percent=EXCLUDED.discount_percent,
                    document_link=EXCLUDED.document_link, pdf_link=EXCLUDED.pdf_link,
                    signed_at=EXCLUDED.signed_at, updated_at=now()
                """,
                (contract_id, integer(row.get("revision_id")) or 1, offer_id, offer_revision,
                 text(account.get("customer_id")), account_id, text(row.get("kontakt_id")), text(row.get("typ")),
                 text(row.get("status")) or "Entwurf", text(row.get("owner")), date_value(row.get("start")),
                 integer(row.get("laufzeit_monate")), date_value(row.get("ende")), integer(row.get("kuendigungsfrist_monate")),
                 text(row.get("verlaengerung")), text(row.get("service_paket")), number(row.get("einmalig_netto")),
                 number(row.get("monatlich_netto")), number(row.get("rabatt_prozent")), text(row.get("dokument_link")),
                 text(row.get("pdf_link")), date_value(row.get("unterschrieben_am"))),
            )
        counts["contracts"] = len(rows(data, "contracts"))

        for row in rows(data, "contract_positions"):
            position_id = text(row.get("position_id"))
            if not position_id or not text(row.get("vertrag_id")) or not text(row.get("produkt_id")):
                continue
            cur.execute(
                """
                INSERT INTO crm.contract_positions
                    (position_id, contract_id, product_id, quantity, unit, purchase_price,
                     rental_price, rental_months, net_total, source_product_name,
                     tax_rate_percent, product_type)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (position_id) DO UPDATE SET contract_id=EXCLUDED.contract_id,
                    product_id=EXCLUDED.product_id, quantity=EXCLUDED.quantity, unit=EXCLUDED.unit,
                    purchase_price=EXCLUDED.purchase_price, rental_price=EXCLUDED.rental_price,
                    rental_months=EXCLUDED.rental_months, net_total=EXCLUDED.net_total,
                    source_product_name=EXCLUDED.source_product_name,
                    tax_rate_percent=EXCLUDED.tax_rate_percent, product_type=EXCLUDED.product_type
                """,
                (position_id, text(row.get("vertrag_id")), text(row.get("produkt_id")), number(row.get("menge")) or 0,
                 text(row.get("einheit")), number(row.get("einzelpreis_netto")), None,
                 integer(row.get("laufzeit_monate")) or None, number(row.get("position_netto")),
                 text(row.get("produkt")), number(row.get("steuersatz_prozent")), text(row.get("art"))),
            )
        counts["contract_positions"] = len(rows(data, "contract_positions"))

        for row in rows(data, "devices"):
            device_id = text(row.get("geraet_id"))
            if not device_id:
                continue
            cur.execute(
                """
                INSERT INTO crm.devices
                    (device_id, account_id, contract_id, model, serial_number, location,
                     installed_at, last_maintenance, next_maintenance, status, product_id)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s,
                        (SELECT product_id FROM crm.products WHERE name=%s LIMIT 1))
                ON CONFLICT (device_id) DO UPDATE SET account_id=EXCLUDED.account_id,
                    contract_id=EXCLUDED.contract_id, model=EXCLUDED.model, serial_number=EXCLUDED.serial_number,
                    location=EXCLUDED.location, installed_at=EXCLUDED.installed_at,
                    last_maintenance=EXCLUDED.last_maintenance, next_maintenance=EXCLUDED.next_maintenance,
                    status=EXCLUDED.status, product_id=EXCLUDED.product_id
                """,
                (device_id, text(row.get("account_id")), text(row.get("vertrag_id")), text(row.get("modell")),
                 text(row.get("seriennummer")), text(row.get("standort")), date_value(row.get("installiert_am")),
                 date_value(row.get("letzte_wartung")), date_value(row.get("naechste_wartung")),
                 text(row.get("status")) or "in Betrieb", text(row.get("modell"))),
            )
        counts["devices"] = len(rows(data, "devices"))
        device_ids = {text(row.get("geraet_id")) for row in rows(data, "devices") if text(row.get("geraet_id"))}

        for row in rows(data, "suppliers"):
            supplier_id = text(row.get("lieferant_id"))
            if not supplier_id:
                continue
            cur.execute(
                """
                INSERT INTO crm.suppliers
                    (supplier_id, name, company, supplier_type, contact_name, email, phone,
                     street, postal_code, city, country, payment_terms_days, discount_percent,
                     lead_time_days, status, rating, notes)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (supplier_id) DO UPDATE SET name=EXCLUDED.name, company=EXCLUDED.company,
                    supplier_type=EXCLUDED.supplier_type, contact_name=EXCLUDED.contact_name,
                    email=EXCLUDED.email, phone=EXCLUDED.phone, street=EXCLUDED.street,
                    postal_code=EXCLUDED.postal_code, city=EXCLUDED.city, country=EXCLUDED.country,
                    payment_terms_days=EXCLUDED.payment_terms_days, discount_percent=EXCLUDED.discount_percent,
                    lead_time_days=EXCLUDED.lead_time_days, status=EXCLUDED.status, rating=EXCLUDED.rating,
                    notes=EXCLUDED.notes, updated_at=now()
                """,
                (supplier_id, text(row.get("firma")) or supplier_id, text(row.get("firma")), text(row.get("typ")),
                 text(row.get("kontakt_name")), text(row.get("email")), text(row.get("telefon")), text(row.get("strasse")),
                 text(row.get("plz")), text(row.get("ort")), text(row.get("land")), integer(row.get("zahlungsziel_tage")),
                 number(row.get("rabatt_prozent")), integer(row.get("lieferzeit_tage")), "aktiv" if boolean(row.get("aktiv")) else "inaktiv",
                 number(row.get("bewertung")), text(row.get("notiz"))),
            )
        counts["suppliers"] = len(rows(data, "suppliers"))

        for row in rows(data, "purchase_prices"):
            supplier_id = text(row.get("lieferant_id"))
            product_id = text(row.get("produkt_id"))
            if not supplier_id or not product_id:
                continue
            cur.execute(
                """
                INSERT INTO crm.purchase_prices
                    (supplier_id, product_id, price, valid_until, entry_id, description, unit,
                     minimum_quantity, lead_time_days)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (supplier_id, product_id) DO UPDATE SET price=EXCLUDED.price,
                    valid_until=EXCLUDED.valid_until, entry_id=EXCLUDED.entry_id,
                    description=EXCLUDED.description, unit=EXCLUDED.unit,
                    minimum_quantity=EXCLUDED.minimum_quantity, lead_time_days=EXCLUDED.lead_time_days
                """,
                (supplier_id, product_id, number(row.get("einkaufspreis_netto")) or 0, date_value(row.get("gueltig_bis")),
                 text(row.get("eintrag_id")), text(row.get("bezeichnung")), text(row.get("einheit")),
                 number(row.get("mindestabnahme")), integer(row.get("lieferzeit_tage"))),
            )
        counts["purchase_prices"] = len(rows(data, "purchase_prices"))

        for row in rows(data, "inventory"):
            product_id = text(row.get("produkt_id"))
            if not product_id:
                continue
            cur.execute(
                """
                INSERT INTO crm.inventory
                    (product_id, article_id, stock, reserved, available, reorder_level,
                     reorder_quantity, location, supplier_id, lead_time_days, last_movement)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (product_id) DO UPDATE SET article_id=EXCLUDED.article_id,
                    stock=EXCLUDED.stock, reserved=EXCLUDED.reserved, available=EXCLUDED.available,
                    reorder_level=EXCLUDED.reorder_level, reorder_quantity=EXCLUDED.reorder_quantity,
                    location=EXCLUDED.location, supplier_id=EXCLUDED.supplier_id,
                    lead_time_days=EXCLUDED.lead_time_days, last_movement=EXCLUDED.last_movement,
                    updated_at=now()
                """,
                (product_id, text(row.get("artikel_id")), number(row.get("bestand")) or 0, number(row.get("reserviert")) or 0,
                 number(row.get("verfuegbar")), number(row.get("mindestbestand")) or 0, number(row.get("nachbestellmenge")),
                 text(row.get("lagerort")), text(row.get("lieferant_id")), integer(row.get("lieferzeit_tage")),
                 date_value(row.get("letzte_bewegung"))),
            )
        counts["inventory"] = len(rows(data, "inventory"))

        for row in rows(data, "orders"):
            order_id = text(row.get("bestellung_id"))
            account_id = text(row.get("account_id"))
            account = account_by_id.get(account_id or "")
            if not order_id:
                continue
            cur.execute(
                """
                INSERT INTO crm.orders
                    (order_id, customer_id, account_id, contract_id, order_date, order_type,
                     channel, status, owner, net_total, discount_percent, discount_rule,
                     discount_amount, final_net, approval_status)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (order_id) DO UPDATE SET customer_id=EXCLUDED.customer_id,
                    account_id=EXCLUDED.account_id, contract_id=EXCLUDED.contract_id,
                    order_date=EXCLUDED.order_date, order_type=EXCLUDED.order_type,
                    channel=EXCLUDED.channel, status=EXCLUDED.status, owner=EXCLUDED.owner,
                    net_total=EXCLUDED.net_total, discount_percent=EXCLUDED.discount_percent,
                    discount_rule=EXCLUDED.discount_rule, discount_amount=EXCLUDED.discount_amount,
                    final_net=EXCLUDED.final_net, approval_status=EXCLUDED.approval_status,
                    updated_at=now()
                """,
                (order_id, text(account.get("customer_id")) if account else None, account_id, text(row.get("vertrag_id")),
                 date_value(row.get("bestelldatum")), text(row.get("bestellart")), text(row.get("kanal")), text(row.get("status")) or "offen",
                 text(row.get("owner")), number(row.get("auftragsvolumen_netto")), number(row.get("rabatt_prozent")),
                 text(row.get("rabatt_regel")), number(row.get("rabattbetrag_netto")), number(row.get("endbetrag_netto")),
                 text(row.get("rabatt_freigabe"))),
            )
        counts["orders"] = len(rows(data, "orders"))

        for row in rows(data, "order_positions"):
            position_id = text(row.get("position_id"))
            if not position_id or not text(row.get("bestellung_id")) or not text(row.get("produkt_id")):
                continue
            cur.execute(
                """
                INSERT INTO crm.order_positions (position_id, order_id, product_id, quantity, unit_price, net_total)
                VALUES (%s, %s, %s, %s, %s, %s)
                ON CONFLICT (position_id) DO UPDATE SET order_id=EXCLUDED.order_id,
                    product_id=EXCLUDED.product_id, quantity=EXCLUDED.quantity,
                    unit_price=EXCLUDED.unit_price, net_total=EXCLUDED.net_total
                """,
                (position_id, text(row.get("bestellung_id")), text(row.get("produkt_id")), number(row.get("menge")) or 0,
                 number(row.get("einzelpreis_netto")), number(row.get("position_netto"))),
            )
        counts["order_positions"] = len(rows(data, "order_positions"))

        for row in rows(data, "tickets"):
            ticket_id = text(row.get("ticket_id"))
            if not ticket_id:
                continue
            cur.execute(
                """
                INSERT INTO crm.tickets
                    (ticket_id, customer_id, account_id, contact_id, contract_id, device_id, category,
                     title, description, channel, status, priority, owner, received_at, due_at, closed_at, resolution)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (ticket_id) DO UPDATE SET customer_id=EXCLUDED.customer_id,
                    account_id=EXCLUDED.account_id, contact_id=EXCLUDED.contact_id,
                    contract_id=EXCLUDED.contract_id, device_id=EXCLUDED.device_id,
                    category=EXCLUDED.category, title=EXCLUDED.title, description=EXCLUDED.description,
                    channel=EXCLUDED.channel, status=EXCLUDED.status, priority=EXCLUDED.priority,
                    owner=EXCLUDED.owner, received_at=EXCLUDED.received_at, due_at=EXCLUDED.due_at,
                    closed_at=EXCLUDED.closed_at, resolution=EXCLUDED.resolution, updated_at=now()
                """,
                (ticket_id, text(account_by_id.get(text(row.get("account_id")) or "").get("customer_id")) if account_by_id.get(text(row.get("account_id")) or "") else None,
                 text(row.get("account_id")), text(row.get("kontakt_id")), text(row.get("vertrag_id")),
                 text(row.get("geraet_id")) if text(row.get("geraet_id")) in device_ids else None,
                 text(row.get("kategorie")), text(row.get("betreff")) or ticket_id, text(row.get("beschreibung")), text(row.get("kanal")),
                 text(row.get("status")) or "offen", text(row.get("prioritaet")) or "normal", text(row.get("owner")),
                 date_value(row.get("eingegangen_am")), date_value(row.get("faellig_am")), date_value(row.get("geschlossen_am")),
                 text(row.get("loesung"))),
            )
        counts["tickets"] = len(rows(data, "tickets"))

        cur.execute(
            """
            INSERT INTO crm.import_runs (source_name, source_version, mode, row_counts)
            VALUES ('google-sheets', %s, 'connector_export', %s::jsonb)
            ON CONFLICT (source_name, source_version) DO UPDATE SET imported_at=now(), row_counts=EXCLUDED.row_counts
            """,
            (text(data.get("exported_at")) or "unknown", json.dumps(counts)),
        )
    connection.commit()
    return counts


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("exports", type=Path, nargs="+")
    parser.add_argument("--replace", action="store_true")
    parser.add_argument("--host", default="postgres")
    parser.add_argument("--port", type=int, default=5432)
    parser.add_argument("--database", default="nordbrew")
    parser.add_argument("--user", default="nordbrew")
    parser.add_argument("--password", default="nordbrew_dev_only")
    args = parser.parse_args()
    data: dict[str, Any] = {}
    for export in args.exports:
        fragment = json.loads(export.read_text(encoding="utf-8"))
        data.update(fragment)
    with psycopg.connect(host=args.host, port=args.port, dbname=args.database, user=args.user, password=args.password) as connection:
        print(json.dumps(import_snapshot(connection, data, args.replace), ensure_ascii=False, sort_keys=True))


if __name__ == "__main__":
    main()
