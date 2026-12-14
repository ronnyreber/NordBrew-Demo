# Übergabe an Basti — Backend/Provider/Workflows für Website-UI v3

Stand 2026-12-11. Die Website-Punkte (Branch `feature/website-ui-v3`) sind umgesetzt.
Die folgenden Punkte liegen bei dir (Provider, Seed, n8n). Reihenfolge nach Abhängigkeit
der Website-Features.

## B1 — Freigabe-Bugs (`backend/local-provider/app.py`, `handle_offer_action`, `revise`-Zweig)
Zwei Fehler aus Ronnys Review:
1. **Rollen-Rang beim Revidieren.** Eine Revision bei **ausstehender** Freigabe darf nur
   von der zuständigen `approval_role` ausgelöst werden. Denselben Rang-Check wie bei
   `approve`/`reject` einziehen: `APPROVAL_ROLE_RANK[role] >= APPROVAL_ROLE_RANK[required]`.
   Heute kann die Teamleitung Sales eine Revision anstoßen, obwohl die Geschäftsführung
   zuständig ist. (Die Website spiegelt diese Regel bereits in `lib/permissions.ts` als
   gesperrten Button — der Provider muss serverseitig nachziehen.)
2. **Alt-Revision ablehnen.** Beim Anlegen der neuen Revision die **vorherige** Revision auf
   `approval_status = 'abgelehnt'`, `status = 'Abgelehnt'` setzen und offene
   `approval_pending`-Due-Items schließen. Heute wird nur eine neue Revision eingefügt, die
   alte bleibt „ausstehend".

## B2 — Angebots-Statuskette & -Positionen (Provider)
- Neuer Übergang **„angenommen"** (`accepted`) für Angebote ohne Freigabe, damit der
  Mitarbeiter den Status setzen kann. (Website zeigt bei `approval_status = 'nicht erforderlich'`
  bereits die Versand-/E-Mail-Buttons; „angenommen" braucht den Provider-Übergang.)
- Endpunkte zum **Anlegen/Ändern/Entfernen von Angebotspositionen** (analog
  `opportunity_positions`), mit Neuberechnung `net_total`. Danach kann die Website einen
  Positions-Editor und die Positions-Detailseite nachrüsten (A3.3 ist dafür reserviert).

## B3 — PDF-Workflow (empfohlene Architektur)
- Website „Angebot erstellen" ruft einen **neuen Google-freien n8n-Webhook**
  `nordbrew/offer-create` (Muster: `offer-actions-local.json`) statt direkt den Provider.
- n8n ruft den Provider (`create_offer`), der die PDF **deterministisch** rendert
  (Renderer bleibt der Provider) und im **gemeinsamen Dokument-Volume**
  (`NORDBREW_DOCUMENT_DIR`) ablegt.
- Website und Provider mounten dasselbe Volume; die Website serviert die Datei bereits über
  `GET /api/documents/[name]` → `local-provider:8090/v1/documents/{name}`. „Upload zur
  Website" = gemeinsames Volume + diese Download-Route, **kein** HTTP-Upload, **keine**
  Google-Nodes.
- Seed-Drive-Links (`crm.offers.document_link` / `pdf_link` bei AN-0002 r1–8) auf lokale
  `/v1/documents/...`-Pfade umstellen und die fehlenden PDFs einmalig rendern lassen. Die
  Website verlinkt lokale Pfade automatisch als Download; verbleibende `http(s)`-Drive-Links
  zeigt sie bis dahin als externen Link.
- Alternative nur falls kein gemeinsames Volume gewünscht: n8n POSTet die PDF-Bytes an eine
  Website-Upload-Route mit Shared-Secret (mehr Aufwand).

## B4 — Migration `updated_by`
Spalte `updated_by text` auf `accounts, contacts, opportunities, offers, contracts, products,
opportunity_positions, contract_positions, devices` ergänzen; Provider/Endpunkte setzen sie
bei Schreibzugriffen (handelnder Fixture-User). Die Website zeigt im Audit-Block jeder
Detailseite bereits „Zuletzt geändert von" (`updated_by`) an — heute leer (—), bis die Spalte
existiert und gefüllt wird. `created_at` / `updated_at` sind vorhanden.

## B5 — Owner-Namen im Seed
`governance.fixture_users.display_name` für die Sales-Fixtures auf das Format „Initial +
Nachname" setzen, gemäß `fixture_user_owner_map`:
`s.mertens → "S. Mertens"`, `k.dohm → "K. Dohm"`, `t.ebner → "T. Ebner"`,
`n.steiner → "N. Steiner"`, `r.pawlak → "R. Pawlak"` (statt „Demo Sales 0x").
Die Website nutzt `display_name` unverändert — die Änderung wirkt sofort in der Userauswahl.

## B6 — Schreibregel für Kontakte/Produkte abstimmen
Die Website erlaubt jetzt CRUD für `contacts` und `products`
(`website/app/api/crm/[entity]/route.ts` + `lib/access.ts`): Anlegen/Ändern/Löschen nur für
**Geschäftsführung** und **Administration** (`ceo`, `admin_ai_ops`), Accounts/Pipeline wie
bisher über die Sales-Kette. Bitte gegen die serverseitige Rollenmatrix gegenchecken und
den Contract-Test `tests/test_website_role_scope_contract.py` (angepasst) sowie eure
Provider-Tests dazu bestätigen.

## Abnahme-Hinweis zu den Tests
A0.1 öffnet die Lesesicht für **alle** angemeldeten Rollen (`lib/access.ts`,
`ownerReadScope` → immer `TRUE`; Schreiben bleibt über `ownerWriteScope`/`genericWriteScope`
eng). Tests, die bisher Sales-**Lese**-Isolation erwarten, müssen auf die neue Erwartung
umgestellt werden (Lesen offen, Schreiben weiterhin owner-/rollengeprüft). Bitte die
betroffenen Fälle in `tests/` gemeinsam durchgehen.
