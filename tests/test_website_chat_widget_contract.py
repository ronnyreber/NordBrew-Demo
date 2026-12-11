#!/usr/bin/env python3
"""Static contract checks for Session 03b's internal chat widget."""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
WIDGET = (ROOT / "website/components/ChatWidget.tsx").read_text()
PREVIEW = (ROOT / "website/app/chat-widget-preview/page.tsx").read_text()
CRM_LAYOUT = (ROOT / "website/app/(crm)/layout.tsx").read_text()
CSS = (ROOT / "website/app/globals.css").read_text()


assert 'fetch("/api/chat"' in WIDGET
assert 'account_key: accountKey' in WIDGET
assert "localStorage" in WIDGET
assert "nordbrew.chat.history.v1" in WIDGET
assert "source_evidence" in WIDGET
assert "read_at" in WIDGET
assert 'status === "denied"' in WIDGET
assert 'translate(locale, "chat.denied")' in WIDGET
assert 'translate(locale, "chat.unreachable")' in WIDGET
assert 'translate(locale, "chat.clear")' in WIDGET
assert "onKeyDown={submitOnShortcut}" in WIDGET
assert "requestSubmit" in WIDGET
assert 'translate(locale, "chat.shortcut")' in WIDGET
assert "ChatWidget" in PREVIEW
assert "chat-widget-preview" in PREVIEW
assert "ChatWidget" in CRM_LAYOUT
assert "account.fixture_key" in CRM_LAYOUT
assert ".chat-widget__launcher" in CSS
assert ".chat-widget__panel" in CSS
assert ".chat-widget__message--denied" in CSS
assert ".chat-widget-preview" in CSS

print("website chat widget contract: PASS")

