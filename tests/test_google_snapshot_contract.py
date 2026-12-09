#!/usr/bin/env python3
"""Static contract checks for the self-contained Sheet snapshot importer."""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
IMPORTER = (ROOT / "scripts/import-google-snapshot.py").read_text()


required_sources = (
    '"accounts"', '"contacts"', '"pipeline"', '"pipeline_positions"',
    '"offers"', '"offer_positions"', '"contracts"', '"contract_positions"',
    '"products"', '"discounts"', '"inventory"', '"suppliers"',
    '"purchase_prices"', '"orders"', '"order_positions"', '"tickets"',
)
assert all(source in IMPORTER for source in required_sources)
assert 'parser.add_argument("exports", type=Path, nargs="+")' in IMPORTER
assert 'TRUNCATE TABLE crm.source_rows' in IMPORTER
assert 'mode, row_counts' in IMPORTER
assert 'source_record_key' in IMPORTER
print("Google snapshot importer contract: PASS")
