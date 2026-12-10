#!/usr/bin/env python3
"""Static contract checks for the local DE/EN CRM language layer."""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
I18N = (ROOT / "website/lib/i18n.ts").read_text()
API = (ROOT / "website/app/api/locale/route.ts").read_text()
LAYOUT = (ROOT / "website/app/(crm)/layout.tsx").read_text()
SWITCHER = (ROOT / "website/components/LocaleSwitcher.tsx").read_text()
NAV = (ROOT / "website/components/CrmNav.tsx").read_text()

assert 'export type Locale = "de" | "en"' in I18N
assert '"locale.de"' in I18N and '"locale.en"' in I18N
assert 'normalizeLocale' in I18N
assert 'LOCALE_COOKIE' in API
assert 'response.cookies.set(LOCALE_COOKIE' in API
assert 'currentLocale()' in LAYOUT
assert '<LocaleSwitcher locale={locale} />' in LAYOUT
assert 'fetch("/api/locale"' in SWITCHER
assert 'router.refresh()' in SWITCHER
assert 'translate(locale' in NAV

print("website locale contract: PASS")
