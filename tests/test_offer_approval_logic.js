#!/usr/bin/env node
/* Deterministic unit checks for the Code node's policy evaluation. */

const fs = require('fs');
const workflow = JSON.parse(fs.readFileSync('backend/n8n/workflows/offer-approval.json', 'utf8'));
const evaluateCode = workflow.nodes.find((node) => node.name === 'Evaluate Offer Approval').parameters.jsCode;

const basePolicies = [
  { role_key: 'sales', resource_key: 'discounts', action: 'approve', decision: 'deny', scope: 'none', reason: 'sales denied', policy_version: '2026-12-08' },
  { role_key: 'teamlead_sales', resource_key: 'discounts', action: 'approve', decision: 'allow', scope: 'team', reason: 'teamlead discount', policy_version: '2026-12-08' },
  { role_key: 'ceo', resource_key: 'discounts', action: 'approve', decision: 'allow', scope: 'all', reason: 'ceo discount', policy_version: '2026-12-08' },
  { role_key: 'sales', resource_key: 'offer_dispatch', action: 'approve', decision: 'allow', scope: 'own', reason: 'sales own dispatch', policy_version: '2026-12-08' },
  { role_key: 'teamlead_sales', resource_key: 'offer_dispatch', action: 'approve', decision: 'allow', scope: 'team', reason: 'teamlead dispatch', policy_version: '2026-12-08' },
  { role_key: 'ceo', resource_key: 'offer_dispatch', action: 'approve', decision: 'allow', scope: 'all', reason: 'ceo dispatch', policy_version: '2026-12-08' },
];

function run({ intent, roleKey, roleId, offer, revision = 2, alias = 's.mertens' }) {
  const data = {
    'Validate Approval Request': [{ json: {
      valid: true,
      errors: [],
      principal: { external_user_id: 'discord-user', guild_id: 'guild-demo', role_ids: [roleId] },
      request: { intent, kind: 'offer', reference: 'AN-0001', revision, text: intent },
    } }],
    'Load Discord Roles': [{ json: { role_key: roleKey, external_role_id: roleId } }],
    'Load Approval Policies': basePolicies.map((json) => ({ json })),
    'Load Offers': [{ json: offer }],
    'Load Discount Rules': [{ json: { regel_id: 'standard', freigabe_ab: '5', max_rabatt: '3' } }],
    'Load Offer Accounts': [{ json: { account_id: 'AC-0001', firma: 'Synthetic Customer GmbH' } }],
    'Load Offer Contacts': [{ json: { kontakt_id: 'KT-0001', vorname: 'Lea', nachname: 'Berger' } }],
  };
  const lookup = (name) => ({ first: () => data[name][0], all: () => data[name] });
  return Function('$', '$env', evaluateCode)(lookup, {
    NORDBREW_OWNER_ALIAS_MAP: JSON.stringify({ 'discord-user': alias }),
    NORDBREW_APPROVAL_ROLE_IDS: JSON.stringify({ teamlead_sales: 'role-teamlead', ceo: 'role-ceo', sales: 'role-sales' }),
    NORDBREW_APPROVAL_CHANNEL_IDS: JSON.stringify({ management: 'channel-management', sales: 'channel-sales' }),
  })[0].json;
}

const pendingDiscount = { angebot_id: 'AN-0001', revision_id: 2, account_id: 'AC-0001', kontakt_id: 'KT-0001', erstellt_am: '2026-12-08', gueltig_bis: '2027-01-08', rabatt_prozent: '5,0%', rabatt_regel: 'standard', freigabe_status: 'Freigabe ausstehend', freigabe_rolle: 'teamlead_sales', owner: 's.mertens' };
const salesDenied = run({ intent: 'approve', roleKey: 'sales', roleId: 'role-sales', offer: pendingDiscount });
if (salesDenied.authorized || salesDenied.resource !== 'discounts') throw new Error('sales discount approval must be denied');

const teamleadApproved = run({ intent: 'approve', roleKey: 'teamlead_sales', roleId: 'role-teamlead', offer: pendingDiscount });
if (!teamleadApproved.authorized || teamleadApproved.new_approval_status !== 'freigegeben' || teamleadApproved.notification.role_mention !== '<@&role-teamlead> <@&role-ceo>' || !teamleadApproved.sales_notification?.content.includes('Synthetic Customer GmbH') || !teamleadApproved.sales_notification.content.includes('2026-12-08')) throw new Error('teamlead approval must notify both leadership and sales with offer context');

const ceoRejected = run({ intent: 'reject', roleKey: 'ceo', roleId: 'role-ceo', offer: pendingDiscount });
if (!ceoRejected.authorized || ceoRejected.new_approval_status !== 'abgelehnt' || ceoRejected.notification.role_mention !== '<@&role-teamlead> <@&role-ceo>') throw new Error('ceo rejection must be authorized and mention both approval roles');

const ownDispatch = run({ intent: 'approve', roleKey: 'sales', roleId: 'role-sales', offer: { angebot_id: 'AN-0001', revision_id: 2, rabatt_prozent: '0,0%', rabatt_regel: 'standard', freigabe_status: 'nicht erforderlich', freigabe_rolle: 'teamlead_sales', owner: 's.mertens' } });
if (!ownDispatch.authorized || ownDispatch.resource !== 'offer_dispatch' || ownDispatch.notification.role_mention !== '<@&role-sales>') throw new Error('sales own dispatch must be allowed and mention Sales');

const wrongRevision = run({ intent: 'approve', roleKey: 'teamlead_sales', roleId: 'role-teamlead', offer: pendingDiscount, revision: 3 });
if (wrongRevision.authorized || !wrongRevision.reason.includes('nicht gefunden')) throw new Error('wrong revision must fail closed');

console.log('offer approval logic: PASS (5 cases)');
