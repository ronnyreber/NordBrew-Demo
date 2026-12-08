const fs = require('fs');

const workflow = JSON.parse(fs.readFileSync(require('path').join(__dirname, '../backend/n8n/workflows/offer-approval-required.json')));
const evaluateCode = workflow.nodes.find((node) => node.name === 'Evaluate Approval Requirement').parameters.jsCode;

const accounts = [{ account_id: 'AC-0001', firma: 'SpreeWorks Coworking GmbH' }];
const rules = [
  { regel_id: 'RM-01', freigabe_ab: 0.05, max_rabatt: 0.10, freigabe_rolle: 'teamlead_sales' },
  { regel_id: 'RM-02', freigabe_ab: 0.05, max_rabatt: 0.10, freigabe_rolle: 'teamlead_sales' },
];

function run({ offer, source = 'offer-created', valid = true }) {
  const body = {
    version: '1',
    source,
    offer,
  };
  const input = {
    contract: 'offer-approval-required.v1',
    valid,
    errors: valid ? [] : ['offer.reference'],
    body,
    offer: { ...offer, reference: String(offer.reference || '').toUpperCase() },
  };
  const data = {
    'Validate Approval Requirement': [{ json: input }],
    'Load Discount Rules': rules.map((row) => ({ json: row })),
    'Load Offer Accounts': accounts.map((row) => ({ json: row })),
  };
  const lookup = (name) => ({ first: () => data[name][0], all: () => data[name] });
  return Function('$', '$env', evaluateCode)(lookup, {
    NORDBREW_APPROVAL_ROLE_IDS: JSON.stringify({ teamlead_sales: 'role-teamlead', ceo: 'role-ceo' }),
    NORDBREW_APPROVAL_CHANNEL_IDS: JSON.stringify({ management: 'channel-management' }),
  })[0].json;
}

const pendingDiscount = run({
  offer: {
    reference: 'AN-9002', revision: 1, account_id: 'AC-0001',
    discount_percent: 0.06, discount_rule: 'RM-02', approval_status: 'ausstehend',
    created_at: '2026-12-08', valid_until: '2027-01-08',
  },
});
if (!pendingDiscount.needs_approval || !pendingDiscount.notification_configured) throw new Error('pending discount must notify management');
if (pendingDiscount.matched_rule !== 'RM-02') throw new Error('explicit rule id must win over range fallback');
if (!pendingDiscount.notification.content.includes('SpreeWorks Coworking GmbH') || !pendingDiscount.notification.content.includes('2027-01-08')) throw new Error('notification must include customer and validity date');
if (pendingDiscount.notification.role_mention !== '<@&role-teamlead> <@&role-ceo>') throw new Error('notification must mention both leadership roles');

const noApproval = run({
  offer: { reference: 'AN-9001', revision: 1, account_id: 'AC-0001', discount_percent: 0, approval_status: 'nicht erforderlich' },
});
if (noApproval.needs_approval || noApproval.notification) throw new Error('non-discount offer must not notify management');

const approved = run({
  offer: { reference: 'AN-9002', revision: 1, account_id: 'AC-0001', discount_percent: 0.06, approval_status: 'freigegeben' },
});
if (approved.needs_approval || approved.notification) throw new Error('approved offer must not notify again');

const malformed = run({
  offer: { reference: 'invalid', revision: 0, account_id: '' },
  valid: false,
});
if (malformed.needs_approval || malformed.notification || malformed.status !== 'invalid') throw new Error('invalid request must fail closed');

console.log('approval required logic: PASS (4 cases)');
