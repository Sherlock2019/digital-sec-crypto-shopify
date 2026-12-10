'use strict';
// Digital Investment Studio: AI digital securities platform (demo).
// Zero dependencies. In-memory mock data; resets on restart or POST /api/reset.
// Security model: the AI only PROPOSES and ANALYSES. Approvals, minting and money movement need named humans
// with the right role (separation of duties), and every action goes into a hash-chained, tamper-evident audit log.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = +process.env.PORT || 3520;
const HOST = process.env.HOST || '127.0.0.1';
const PUB = path.join(__dirname, 'public');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const id = (p) => p + '-' + crypto.randomBytes(3).toString('hex');
const now = () => new Date().toISOString();
const STARTED = now();
const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');

// ---------- people and policy ------------------------------------------------------------
const USERS = {
  issuer: { name: 'Maya Chen', title: 'CFO, Harborview Capital (issuer)' },
  compliance: { name: 'Ruth Okafor', title: 'Chief Compliance Officer' },
  legal: { name: 'Jorge Alvarez', title: 'Securities Counsel' },
  security: { name: 'Sam Kim', title: 'Head of Security' },
  engineering: { name: 'Dev Patel', title: 'Head of Platform Engineering' },
  provider: { name: 'Provider distribution desk', title: 'Product owner at the provider' },
  broker: { name: 'Leo Martin', title: 'Head of Ops, broker firm' },
  ops: { name: 'Nadia Perez', title: 'Financial Operations' },
  distributor: { name: 'Priya Shah', title: 'COO, Atlas Wealth (studio owner)' },
  investor: { name: 'Portal investor', title: 'Investor on a branded portal' },
  ai: { name: 'AI Factory', title: 'Claude-style agent (mock)' },
};
const POLICY = {
  issuer: ['product.create', 'product.edit', 'docs.upload', 'token.generate', 'services.connect', 'distribution.plan'],
  compliance: ['approve.compliance', 'broker.approve', 'store.approve'],
  distributor: ['store.edit', 'provider.connect', 'catalog.add', 'store.submit'],
  investor: ['portal.subscribe'],
  legal: ['approve.legal'],
  security: ['approve.security', 'token.mint'],
  engineering: ['approve.engineering'],
  provider: ['distribution.grant'],
  broker: ['broker.onboard', 'broker.test', 'order.place'],
  ops: ['exception.resolve'],
  ai: ['ai.propose', 'ai.analyze'], // never approve, mint, release funds or change whitelists
};
const can = (role, action) => (POLICY[role] || []).includes(action);

// ---------- audit (hash chain) -----------------------------------------------------------
let AUDIT = [];
function audit(role, action, target, decision, detail) {
  const prev = AUDIT.length ? AUDIT[AUDIT.length - 1].hash : 'GENESIS';
  const e = { seq: AUDIT.length + 1, ts: now(), actor: (USERS[role] || { name: role }).name, role, action, target, decision, detail: detail || '' };
  e.prev = prev;
  e.hash = sha(prev + JSON.stringify(e));
  AUDIT.push(e);
  return e;
}
function verifyAudit() {
  let prev = 'GENESIS';
  for (const e of AUDIT) {
    const { hash, ...rest } = e;
    if (rest.prev !== prev || sha(prev + JSON.stringify(rest)) !== hash) return { ok: false, brokenAt: e.seq };
    prev = hash;
  }
  return { ok: true, entries: AUDIT.length, head: prev.slice(0, 16) };
}
class Denied extends Error { constructor(m) { super(m); this.code = 403; } }
function require_(role, action, target) {
  if (!can(role, action)) {
    audit(role, action, target, 'DENIED', `role "${role}" lacks permission`);
    throw new Denied(`DENIED: ${(USERS[role] || { name: role }).name} (${role}) is not allowed to ${action}. Logged in the audit trail.`);
  }
}

// ---------- reference data ----------------------------------------------------------------
const STAGES = ['Token creation', 'Issuance & distribution', 'Correspondent clearing', 'Custody & post-trade', 'Secondary market'];
const SERVICES = [
  { key: 'registry', stage: 0, name: 'Token creation & registry', what: 'Mint and burn, shareholder records', partners: ['SEC-registered transfer agent (mock)', 'In-house registry (demo)'] },
  { key: 'placement', stage: 1, name: 'Issuance & distribution', what: 'Issue on-chain products and raise capital', partners: ['Placement broker-dealer (mock)', 'Issuer direct + brokers'] },
  { key: 'clearing', stage: 2, name: 'Correspondent clearing', what: 'Clearing, settlement and execution for U.S. broker-dealers', partners: ['Correspondent clearing firm (mock)'] },
  { key: 'custody', stage: 3, name: 'Custody & post-trade', what: 'Qualified custodian for digital assets; settlement', partners: ['Qualified custodian A (mock)', 'Qualified custodian B (mock)'] },
  { key: 'ats', stage: 4, name: 'Secondary market', what: 'Secondary trading on an ATS after lock-up', partners: ['Registered ATS (mock)'] },
];
const BROKER_SEED = [
  { name: 'Northbridge Securities', crd: '104233', regions: ['US'], clients: ['accredited', 'institutional'], focus: ['real_estate', 'private_credit'], aum: 4.2e9, status: 'live', method: 'REST API' },
  { name: 'Harbor Lane Capital', crd: '118790', regions: ['US', 'EU'], clients: ['accredited'], focus: ['real_estate', 'equity'], aum: 1.1e9, status: 'live', method: 'FIX 4.4' },
  { name: 'Atlas Wealth Partners', crd: '129554', regions: ['US', 'SG', 'AE'], clients: ['accredited', 'institutional'], focus: ['private_credit', 'equity', 'fund'], aum: 2.7e9, status: 'live', method: 'REST API' },
  { name: 'Meridian Retail Brokerage', crd: '141002', regions: ['US'], clients: ['retail'], focus: ['equity', 'fund'], aum: 8.9e9, status: 'onboarding', method: 'SFTP batch' },
];
const CLIENTS = [
  { id: 'C-101', name: 'J. Whitaker Family Trust', country: 'US', accredited: true, kyc: true },
  { id: 'C-102', name: 'Elena Rossi', country: 'IT', accredited: true, kyc: true },
  { id: 'C-103', name: 'Pinecrest Pension Plan', country: 'US', accredited: true, institutional: true, kyc: true },
  { id: 'C-104', name: 'Tom Becker', country: 'US', accredited: false, kyc: true },
  { id: 'C-105', name: 'Al Noor Holdings', country: 'AE', accredited: true, kyc: true },
  { id: 'C-106', name: 'Viktor P.', country: 'RU', accredited: true, kyc: false },
];
const REGISTER = [ // existing paper/spreadsheet shareholder register to digitalise
  ['Harborview GP LLC', 'US', 4000], ['Whitaker Family Trust', 'US', 3500], ['Pinecrest Pension Plan', 'US', 6000], ['Elena Rossi', 'IT', 1200],
  ['Okon Capital Partners', 'US', 2500], ['Sato Holdings KK', 'JP', 1800], ['Lindqvist AB', 'SE', 900], ['M. Dubois', 'FR', 600],
  ['Granite Endowment', 'US', 5000], ['Al Noor Holdings', 'AE', 1500], ['R. Gupta', 'US', 750], ['Bayview 401(k) Trust', 'US', 2250],
].map(([holder, country, units], i) => ({ holder, country, units, wallet: '0x' + sha('w' + i).slice(0, 8) + '…' + sha('w' + i).slice(-4), kyc: true }));

let PRODUCTS = [], BROKERS = [], ORDERS = [], EXCEPTIONS = [];

// ---------- AI (deterministic mock) -------------------------------------------------------
function aiDesign(b) {
  const amount = Math.max(1e6, +b.amount || 50e6);
  const countries = (b.countries && b.countries.length ? b.countries : ['US']);
  const nonUS = countries.filter((c) => c !== 'US');
  const inv = b.investors || 'accredited';
  const unitPrice = inv === 'retail' ? 100 : 1000;
  const exemptions = [];
  const flags = [];
  if (inv === 'retail') { exemptions.push('Reg A+ Tier 2 (up to $75M in 12 months, SEC qualification)'); if (amount > 75e6) flags.push('Reg A+ Tier 2 caps the raise at $75M per 12 months: reduce the amount or use Reg D for the rest.'); }
  else if (inv === 'institutional') exemptions.push('Reg D Rule 506(b) / Rule 144A for qualified institutional buyers');
  else exemptions.push('Reg D Rule 506(c): general solicitation allowed, verified accredited investors only');
  if (nonUS.length) exemptions.push(`Reg S for investors in ${nonUS.join(', ')} (offshore, no U.S. directed selling)`);
  const vehicle = {
    real_estate: 'Delaware LP fund, Class A limited-partnership units, one unit = one token',
    private_credit: 'Bankruptcy-remote SPV issuing senior secured notes, one note = one token',
    equity: 'Existing common shares mirrored 1:1 by permissioned tokens (digital twin of the register)',
    fund: 'Open-ended fund units with monthly NAV and redemption window',
  }[b.assetType] || 'Limited-partnership units';
  const minTicket = { retail: 500, accredited: 25000, institutional: 250000 }[inv];
  if (b.existing) flags.push('Existing securities: the token supply must equal the units on the current register before any transfer is enabled.');
  if (countries.includes('RU')) flags.push('RU is a sanctioned jurisdiction in this demo policy: excluded.');
  return {
    vehicle, exemptions, unitPrice, units: Math.round(amount / unitPrice), minTicket,
    lockup: inv === 'retail' ? 'None required for Reg A+; platform cooling-off of 30 days' : '12-month resale restriction (Rule 144 holding period, typical), Reg S distribution compliance period for offshore buyers',
    distributions: b.assetType === 'private_credit' ? 'Monthly coupon, paid in USD stablecoin or wire' : 'Quarterly distributions of net operating income',
    targetYield: b.assetType === 'private_credit' ? '9–11% (draft, to be confirmed by the issuer)' : '6–8% (draft, to be confirmed by the issuer)',
    fees: '1.5% management fee, 1% placement fee (placeholders)',
    eligibleCountries: countries.filter((c) => c !== 'RU'),
    flags,
    confidence: 0.82,
    note: 'Proposal from the AI Factory (mock). A securities lawyer must confirm the structure.',
  };
}
function docChecklist(p) {
  const d = p.design || {};
  const ex = (d.exemptions || []).join(' ');
  const list = [
    { key: 'ppm', name: 'Private placement memorandum (PPM)', by: 'AI draft', status: 'draft' },
    { key: 'sub', name: 'Subscription agreement', by: 'AI draft', status: 'draft' },
    { key: 'oa', name: 'Operating / LP agreement (signed)', by: 'Issuer upload', status: 'missing' },
    { key: 'fin', name: 'Latest financial statements / property appraisal', by: 'Issuer upload', status: 'missing' },
    { key: 'badactor', name: 'Rule 506(d) "bad actor" questionnaires', by: 'Issuer upload', status: 'missing' },
    { key: 'kyc', name: 'KYC / AML programme and sanctions screening', by: 'Platform', status: 'ready' },
    { key: 'ta', name: 'Transfer agent appointment', by: 'Platform', status: 'ready' },
    { key: 'risk', name: 'Digital-asset risk disclosure', by: 'AI draft', status: 'draft' },
  ];
  if (/506\(c\)/.test(ex)) list.push({ key: 'accr', name: 'Accredited-investor verification method (506(c))', by: 'Platform', status: 'ready' });
  if (/Reg D/.test(ex)) list.push({ key: 'formd', name: 'Form D (file within 15 days of first sale)', by: 'AI draft', status: 'draft' });
  if (/Reg S/.test(ex)) list.push({ key: 'regs', name: 'Reg S legends and offshore transfer rules', by: 'AI draft', status: 'draft' });
  if (/Reg A/.test(ex)) list.push({ key: 'form1a', name: 'Form 1-A offering circular + audited financials', by: 'Issuer upload', status: 'missing' });
  if (p.brief && p.brief.existing) list.push({ key: 'reg', name: 'Current shareholder register (to digitalise)', by: 'Issuer upload', status: 'missing' });
  return list;
}
function tokenSpec(p) {
  const d = p.design;
  const sym = (p.brief.name || 'TOKEN').replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).map((w) => w[0]).join('').toUpperCase().slice(0, 4) + 'X';
  const register = p.brief.existing ? REGISTER : [];
  const registered = register.reduce((s, r) => s + r.units, 0);
  const supply = p.brief.existing ? registered : d.units;
  const rules = [
    'Only KYC-verified, whitelisted wallets can hold or receive tokens',
    `Eligible countries: ${d.eligibleCountries.join(', ')}; sanctioned countries blocked`,
    `Lock-up: ${d.lockup.split(',')[0]}`,
    'Max 2,000 holders of record (Exchange Act 12(g) guard)',
    'Transfer agent can freeze, recover lost keys or force a court-ordered transfer',
    'Pause switch: Security role only',
  ];
  const code = `// ${p.brief.name}: permissioned security token (ERC-3643 style, generated draft)
contract ${sym} is PermissionedToken {
  string public constant SYMBOL = "${sym}";
  uint256 public constant MAX_SUPPLY = ${supply};          // = units on the register
  uint64  public lockupEnds = ${new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10).replace(/-/g, '')};  // yyyymmdd
  function canTransfer(address from, address to, uint256 amt) public view returns (bool) {
    return identity.isVerified(to) && compliance.countryAllowed(to)
        && (block.timestamp >= lockupEnds || isPrimaryIssuance(from))
        && holders.count() < 2000 && !paused;
  }
  function mint(address to, uint256 amt) external onlyRole(MINTER) { ... }   // MINTER = Security + 2 signers
  function forcedTransfer(address f, address t, uint256 a) external onlyRole(TRANSFER_AGENT) { ... }
}`;
  const tests = [
    'Transfer to a non-whitelisted wallet is rejected', 'Transfer from a sanctioned country is rejected', 'Transfer during lock-up is rejected',
    'Primary issuance during lock-up is allowed', 'Mint by a non-minter is rejected', 'Mint above MAX_SUPPLY is rejected',
    'Forced transfer by the transfer agent works and emits an event', 'Pause blocks every transfer', 'Holder count stops at 2,000',
    'Token supply reconciles with the register',
  ].map((t, i) => ({ name: t, pass: true, ms: 12 + ((i * 37) % 60) }));
  return { symbol: sym, standard: 'ERC-3643-style permissioned token', network: 'Permissioned EVM ledger (demo)', supply, rules, code, tests, register, registered, reconciled: !p.brief.existing || registered === supply };
}
function matchBrokers(p) {
  const b = p.brief, d = p.design;
  return BROKERS.map((k) => {
    let score = 0; const why = [];
    if (k.focus.includes(b.assetType)) { score += 40; why.push('sells this asset class'); }
    if (k.clients.includes(b.investors)) { score += 30; why.push(`serves ${b.investors} clients`); } else why.push(`does not serve ${b.investors} clients`);
    const overlap = k.regions.filter((r) => d.eligibleCountries.includes(r) || (r === 'EU' && d.eligibleCountries.some((c) => ['IT', 'FR', 'DE', 'SE', 'ES'].includes(c))));
    if (overlap.length) { score += 20; why.push(`reaches ${overlap.join(', ')}`); }
    if (k.status === 'live') { score += 10; why.push('already integrated'); } else why.push('integration in progress');
    const capacity = Math.round(k.aum * 0.004 * score / 100);
    return { id: k.id, name: k.name, score, why, capacity, eligible: score >= 60 && k.clients.includes(b.investors) };
  }).sort((a, c) => c.score - a.score);
}
function brokerIntegration(k) {
  const fields = [
    ['client_ref', 'investorId'], ['acct_no', 'custodyAccount'], ['side', 'BUY → SUBSCRIBE'], ['qty', 'units'], ['px', 'unitPrice'],
    ['settle_ccy', 'currency'], ['accred_flag', 'accreditation.verified'], ['ctry', 'investor.country'], ['trade_dt', 'tradeDate'],
  ].map(([from, to]) => ({ from, to }));
  const tests = ['Auth handshake (mTLS)', 'New subscription order', 'Duplicate order ignored (idempotency key)', 'Order for a non-accredited client rejected', 'Order from a blocked country rejected',
    'Partial allocation', 'Cancel before cut-off', 'Payment confirmation callback', 'Token delivery to custody account', 'Daily position reconciliation file', 'Corporate action notice', 'Failover to backup endpoint']
    .map((t, i) => ({ name: t, pass: true, ms: 40 + ((i * 53) % 200) }));
  return { method: k.method, fields, tests, generatedIn: '4 min (mock)', manualEstimate: '6–10 weeks of custom engineering (typical, unverified)' };
}
function investigate(x) {
  const map = {
    PAYMENT_MISMATCH: { cause: 'Wire received $24,950 vs $25,000 expected: the sending bank deducted a $50 intermediary fee.', fix: 'Accept with a $50 short-payment note and ask the broker to top up, or allocate 24 units instead of 25.', confidence: 0.91 },
    WALLET_NOT_WHITELISTED: { cause: 'Investor passed KYC at the broker but their custody wallet was never added to the token whitelist (identity registry sync failed at 02:14).', fix: 'Re-run the identity-registry sync for this investor, then retry delivery. No funds at risk: tokens are still in the issuance account.', confidence: 0.94 },
    DUPLICATE_ORDER: { cause: 'The broker resent the same order after a timeout with a new order id but the same client reference and amount within 3 seconds.', fix: 'Cancel the second order and tell the broker to use the idempotency key on retries.', confidence: 0.88 },
    RECON_BREAK: { cause: 'Custodian position file shows 120 fewer units than the token ledger: a forced transfer (court order) was booked on-chain but not yet in the custodian file.', fix: 'Send the forced-transfer evidence to the custodian; break closes on their next file.', confidence: 0.86 },
  };
  return { ...map[x.type], steps: ['Read the order, payment and token events', 'Compared broker, custodian and ledger records', 'Matched the pattern to known failure types'], note: 'The AI cannot move money or tokens: a human applies the fix.' };
}

// ---------- Digital Investment Studio (Shopify + dropshipping model) ------------------------
// Providers are the "suppliers": fund managers and issuers that list products in the catalog and fulfil orders.
// Infrastructure apps are the regulated partners that run registry, clearing, custody, ATS and payments.
const FIRM = { 'broker-dealer': 'Broker-dealer', ria: 'Registered investment adviser', bank: 'Bank / trust company', company: 'Company (unlicensed)' };
const PROVIDER_SEED = [
  { id: 'PRV-1', name: 'Bluewater Asset Management', kind: 'Fund manager', logo: '🌊', what: 'Tokenized U.S. Treasury and money-market funds', status: 'available', items: [
    { key: 'bw-tsy', name: 'Bluewater Digital U.S. Treasury Fund', assetType: 'fund', investors: 'accredited', countries: ['US', 'SG', 'AE', 'GB'], minTicket: 10000, yield: '4.3% (7-day, mock)', fee: 0.25, size: 500e6, raised: 182e6, needs: ['broker-dealer', 'ria', 'bank'] },
    { key: 'bw-mmf', name: 'Bluewater Tokenized Money Market Fund', assetType: 'fund', investors: 'institutional', countries: ['US', 'SG', 'GB'], minTicket: 250000, yield: '4.1% (7-day, mock)', fee: 0.15, size: 1e9, raised: 410e6, needs: ['broker-dealer', 'bank'] }] },
  { id: 'PRV-2', name: 'Summit Credit Partners', kind: 'Asset manager', logo: '⛰️', what: 'Private credit and asset-backed notes', status: 'available', items: [
    { key: 'sc-abs', name: 'Summit Equipment ABS Note 2028', assetType: 'private_credit', investors: 'accredited', countries: ['US', 'AE'], minTicket: 25000, yield: '8.9% (target, mock)', fee: 1.0, size: 60e6, raised: 21e6, needs: ['broker-dealer'] }] },
  { id: 'PRV-3', name: 'Northgate Real Estate', kind: 'Real estate sponsor', logo: '🏙️', what: 'Income-producing property funds', status: 'available', items: [
    { key: 'ng-ind', name: 'Northgate Sunbelt Industrial Fund', assetType: 'real_estate', investors: 'accredited', countries: ['US', 'GB', 'SG'], minTicket: 25000, yield: '7.2% (target, mock)', fee: 1.25, size: 80e6, raised: 33e6, needs: ['broker-dealer', 'ria'] }] },
  { id: 'PRV-4', name: 'Issuers on this platform', kind: 'AI Factory products', logo: '🏭', what: 'Products launched with the AI Digital Investment Factory', status: 'connected', items: [] },
];
const INFRA = [
  { key: 'registry', name: 'Registry & transfer agent', logo: '📒', what: 'Mint, burn, shareholder records' },
  { key: 'clearing', name: 'Correspondent clearing', logo: '🔁', what: 'Clearing and settlement for broker-dealers' },
  { key: 'custody', name: 'Qualified custodian', logo: '🔐', what: 'Holds investor tokens and cash' },
  { key: 'payments', name: 'Payments', logo: '💳', what: 'Wires, ACH, USD stablecoin' },
  { key: 'ats', name: 'Secondary market (ATS)', logo: '📈', what: 'Resale after lock-up' },
];
const INVESTORS = [
  { id: 'I-1', name: 'Grace Liu', country: 'US', accredited: true, kyc: true },
  { id: 'I-2', name: 'Omar Haddad', country: 'AE', accredited: true, kyc: true },
  { id: 'I-3', name: 'Ben Carter', country: 'US', accredited: false, kyc: true },
  { id: 'I-4', name: 'Sofia Marin', country: 'ES', accredited: true, kyc: true },
  { id: 'I-5', name: 'Westlake Foundation', country: 'US', accredited: true, institutional: true, kyc: true },
];
let PROVIDERS = [], STORE = null, PORTAL_ORDERS = [], TENANTS = [];
// Each customer (tenant) has its own storefront: theme, brand, provider connections, rights, products, orders.
// STORE always points at the tenant currently open in the Studio. All tenants below are SAMPLE customers.
const THEME_KEYS = ['wealth', 'modern', 'classic', 'harbor', 'ledger', 'summit'];
function tenant(t) {
  const rights = Object.fromEntries((t.products || []).map((k) => [k, 'granted']));
  return { model: 'distribute', rights, status: 'draft', approvedBy: null, connected: [], products: [], brandSaved: true, createdAt: now(), ...t,
    domain: t.slug + '.invest-studio.demo', themes: [{ key: t.template, added: now(), live: true }] };
}
function seedStudio() {
  PROVIDERS = PROVIDER_SEED.map((p) => ({ ...p, items: p.items.map((i) => ({ ...i })) }));
  TENANTS = [
    tenant({ id: 'T-ATLAS', slug: 'atlas', name: 'Atlas Wealth Digital', firmType: 'ria', color: '#0f766e', template: 'wealth', tagline: 'Institutional-grade digital investments for our clients', model: null, brandSaved: false }),
    tenant({ id: 'T-HARBOR', slug: 'harbor', name: 'Harbor Community Bank', firmType: 'bank', color: '#1d4ed8', template: 'classic', tagline: 'Treasury and money-market funds for our banking clients', connected: ['PRV-1'], products: ['bw-tsy', 'bw-mmf'], status: 'live', approvedBy: 'Ruth Okafor' }),
    tenant({ id: 'T-NOVA', slug: 'nova', name: 'Nova Securities', firmType: 'broker-dealer', color: '#7c3aed', template: 'modern', tagline: 'Income, credit and real assets, settled digitally', connected: ['PRV-1', 'PRV-2', 'PRV-3'], products: ['bw-tsy', 'sc-abs', 'ng-ind'], status: 'pending review' }),
    tenant({ id: 'T-SUMMIT', slug: 'summit', name: 'Summit Family Office', firmType: 'ria', color: '#b45309', template: 'summit', tagline: 'Real assets for families who plan in decades', connected: ['PRV-3'], products: ['ng-ind'] }),
  ];
  STORE = TENANTS[0];
  PORTAL_ORDERS = [ // sample history so live stores are not empty
    { id: 'SUB-S1', store: 'T-HARBOR', key: 'bw-tsy', product: 'Bluewater Digital U.S. Treasury Fund', provider: 'Bluewater Asset Management', investor: 'Amelia Ross', amount: 50000, fee: 0.25, status: 'settled', checks: [], ts: now(), sample: true },
    { id: 'SUB-S2', store: 'T-HARBOR', key: 'bw-mmf', product: 'Bluewater Tokenized Money Market Fund', provider: 'Bluewater Asset Management', investor: 'Granite Pension Trust', amount: 500000, fee: 0.15, status: 'tokens delivered', checks: [], ts: now(), sample: true },
  ];
}
function withStore(tid, fn) { // run fn against another tenant's store, then restore the open one
  const t = TENANTS.find((x) => x.id === tid); if (!t) throw Object.assign(new Error('Unknown store'), { code: 404 });
  const prev = STORE; STORE = t; try { return fn(); } finally { STORE = prev; }
}
const tenantList = () => TENANTS.map((t) => ({ id: t.id, name: t.name, slug: t.slug, domain: t.domain, color: t.color, template: t.template, status: t.status, firmType: t.firmType, products: t.products.length, active: t === STORE }));
const pvOn = (pv) => pv.id === 'PRV-4' || STORE.connected.includes(pv.id);
function catalog() { // every product a store could sell, with eligibility for this store
  const platform = PRODUCTS.filter((p) => p.status === 'live').map((p) => ({ key: 'prd:' + p.id, name: p.brief.name, assetType: p.brief.assetType, investors: p.brief.investors, countries: p.design.eligibleCountries, minTicket: p.design.minTicket,
    yield: p.design.targetYield.split(' (')[0] + ' (target)', fee: 1.0, size: p.brief.amount, raised: p.raised || 0, needs: ['broker-dealer', 'ria'], symbol: p.token && p.token.symbol }));
  PROVIDERS.find((p) => p.id === 'PRV-4').items = platform;
  return PROVIDERS.flatMap((pv) => pv.items.map((i) => {
    const checks = [
      { rule: `Provider ${pv.name} connected`, ok: pvOn(pv) },
      { rule: `Your firm type (${FIRM[STORE.firmType]}) may distribute it`, ok: i.needs.includes(STORE.firmType), fix: 'Distribute through a partner broker-dealer' },
      { rule: 'Selling agreement and distribution fee agreed', ok: true },
    ];
    const docs = { fund: ['Prospectus / offering memorandum', 'Fund factsheet', 'Subscription agreement'], private_credit: ['Note indenture', 'Offering memorandum', 'Risk factors'], real_estate: ['Private placement memorandum', 'Appraisal summary', 'LP agreement'], equity: ['Offering memorandum', 'Shareholder agreement'] }[i.assetType] || [];
    return { ...i, provider: pv.name, providerId: pv.id, owner: pv.name, logo: pv.logo, docs, listing: 'Hypothetical demo listing',
      rights: STORE.rights[i.key] || 'not requested', inStore: STORE.products.includes(i.key), eligible: checks.every((c) => c.ok), checks };
  }));
}
const item = (key) => catalog().find((i) => i.key === key);
// Product pipeline: mock products at every stage + every product created in the AI Factory wizard.
const PIPE_STAGES = ['Draft', 'In review', 'Approved', 'Tested', 'Published', 'Suspended'];
const PIPE_MOCK = [ // SAMPLE data, labelled as such in the UI
  { name: 'Riverside Data Center Fund', assetType: 'real_estate', path: 'create', amount: 75e6, stage: 0, owner: 'Maya Chen', next: 'Template chosen; AI preparation plan 40% done', days: 1, progress: 40, integ: 0 },
  { name: 'Harborview Logistics Holdings (existing shares)', assetType: 'equity', path: 'create', amount: 30e6, stage: 0, owner: 'Maya Chen', next: 'AI mirroring the 12-holder register into tokens', days: 2, progress: 70, integ: 1, blockers: 1 },
  { name: 'Greenfield Solar Revenue Note', assetType: 'private_credit', path: 'create', amount: 18e6, stage: 1, owner: 'Sam Kim', next: 'Engineering + security queues (2/4 signed)', days: 9, integ: 4 },
  { name: 'Northgate Sunbelt Industrial Fund', assetType: 'real_estate', path: 'distribute', amount: 80e6, stage: 2, owner: 'Priya Shah', next: 'Distribution rights granted; storefront test pending', days: 4, integ: 3 },
  { name: 'Summit Equipment ABS Note 2028', assetType: 'private_credit', path: 'distribute', amount: 60e6, stage: 3, owner: 'Priya Shah', next: 'End-to-end sandbox subscription passed (12/12)', days: 6, integ: 5 },
  { name: 'Bluewater Digital U.S. Treasury Fund', assetType: 'fund', path: 'distribute', amount: 500e6, stage: 4, owner: 'Priya Shah', next: 'Live on the Atlas Wealth portal', days: 3, raisedPct: 36, integ: 5 },
  { name: 'Coastal Hotel Bridge Note 2026', assetType: 'private_credit', path: 'create', amount: 12e6, stage: 5, owner: 'Nadia Perez', next: 'Suspended: custody reconciliation break (−120 units). Transfers paused.', days: 41, integ: 5, blockers: 1 },
];
function pipeline() {
  const fromProducts = PRODUCTS.map((p) => {
    const valid = AREAS.filter((a) => p.approvals && p.approvals[a] && (!p.approvalHash || !p.approvalHash[a] || p.approvalHash[a] === p.hash)).length;
    const missing = (p.docs || []).filter((d) => d.status === 'missing').length;
    const integ = Object.keys(p.services || {}).length;
    let stage = 0;
    if (p.status === 'live') stage = 4;
    else if (valid === 4) stage = integ === 5 ? 3 : 2;
    else if (valid > 0 || (p.token && !missing && integ === 5)) stage = 1;
    return { id: p.id, name: p.brief.name, assetType: p.brief.assetType, path: 'create', amount: p.brief.amount, stage, owner: 'Maya Chen', version: p.version, hash: p.hash, integ,
      next: stage === 4 ? `${Math.round(((p.raised || 0) / p.brief.amount) * 100)}% raised` : stage === 3 ? 'All approvals signed and integrations tested: ready to publish' : stage === 1 ? `${valid}/4 independent approvals` : missing ? `${missing} documents missing` : !p.token ? 'Continue the AI preparation plan' : 'Connect services, then submit for review',
      blockers: missing, raisedPct: Math.round(((p.raised || 0) / p.brief.amount) * 100), real: true, symbol: p.token && p.token.symbol };
  });
  return { stages: PIPE_STAGES, items: [...fromProducts, ...PIPE_MOCK.map((m, i) => ({ id: 'MOCK-' + i, ...m, mock: true }))] };
}
function studio() {
  const cat = catalog(), mine = cat.filter((i) => i.inStore);
  const ORD = PORTAL_ORDERS.filter((o) => o.store === STORE.id);
  const raised = ORD.filter((o) => o.status !== 'rejected').reduce((s, o) => s + o.amount, 0);
  const revenue = ORD.filter((o) => o.status !== 'rejected').reduce((s, o) => s + o.amount * (o.fee / 100), 0);
  const steps = [!!STORE.model, !!STORE.brandSaved, STORE.connected.length > 0, mine.length > 0, STORE.status !== 'draft', STORE.status === 'live'];
  return { pipeline: pipeline(), products: PRODUCTS, brokers: BROKERS.map((b) => ({ name: b.name, status: b.status })), portalOrders: ORD.length, store: STORE, firmTypes: FIRM, providers: PROVIDERS.map((p) => ({ ...p, status: pvOn(p) ? 'connected' : 'available', count: p.items.length })), tenants: tenantList(), infra: INFRA, catalog: cat, orders: ORD, investors: INVESTORS, steps,
    stats: { products: mine.length, investors: new Set(ORD.filter((o) => o.status !== 'rejected').map((o) => o.investor)).size, raised, revenue, orders: ORD.length } };
}

// Version + content hash: approvals are signed against a hash; an edit bumps the version and invalidates them.
function stamp(p) {
  p.version = (p.version || 0) + 1;
  p.hash = sha(JSON.stringify({ b: p.brief, d: p.design, t: p.token && [p.token.symbol, p.token.supply], docs: (p.docs || []).map((d) => d.status) })).slice(0, 12);
}
const AREAS = ['legal', 'compliance', 'engineering', 'security'];
function invalidate(p, role, why) {
  const had = Object.keys(p.approvals || {});
  if (!had.length) return;
  p.approvals = {}; p.approvalHash = {};
  audit(role, 'approvals.invalidated', p.brief.name, 'FLAG', `${why}: ${had.join(', ')} must review v${p.version} again`);
}
function validBrief(b) {
  const bad = (m) => Object.assign(new Error('Invalid input: ' + m), { code: 400 });
  const name = String(b.name == null ? '' : b.name).replace(/[<>]/g, '').trim().slice(0, 120);
  const amount = +b.amount;
  if (!name) throw bad('product name is required');
  if (!Number.isFinite(amount) || amount <= 0) throw bad('capital target must be a positive amount');
  if (amount < 1e5 || amount > 5e9) throw bad('capital target must be between $100,000 and $5,000,000,000');
  if (!['real_estate', 'private_credit', 'equity', 'fund'].includes(b.assetType)) throw bad('asset type is required');
  if (!['retail', 'accredited', 'institutional'].includes(b.investors)) throw bad('investor class is required');
  const countries = (b.countries || []).map((c) => String(c).slice(0, 2).toUpperCase()).filter((c) => /^[A-Z]{2}$/.test(c)).slice(0, 20);
  if (!countries.length) throw bad('at least one jurisdiction is required');
  return { name, assetType: b.assetType, amount, investors: b.investors, countries, existing: !!b.existing, template: String(b.template || '').slice(0, 30), objective: String(b.objective || '').replace(/[<>]/g, '').slice(0, 400) };
}

// ---------- seed --------------------------------------------------------------------------
function seed() {
  seedStudio();
  AUDIT = []; ORDERS = []; EXCEPTIONS = [];
  BROKERS = BROKER_SEED.map((b, i) => ({ id: 'BRK-' + (101 + i), ...b, onboardedAt: now(), approvals: b.status === 'live' ? ['compliance'] : [] }));
  const mk = (brief, stage, status, raised) => {
    const p = { id: id('PRD'), brief, design: aiDesign(brief), stage, status, raised, createdAt: now(), startedAt: Date.now() - 864e5 * 9, approvals: {}, services: {}, matches: [] };
    p.docs = docChecklist(p).map((d) => ({ ...d, status: d.status === 'missing' ? 'uploaded' : d.status }));
    p.token = tokenSpec(p);
    SERVICES.forEach((s) => (p.services[s.key] = { partner: s.partners[0], status: 'connected' }));
    p.approvals = { compliance: USERS.compliance.name, legal: USERS.legal.name, engineering: USERS.engineering.name, security: USERS.security.name };
    p.launchDays = 9 + Math.round(Math.random() * 8);
    p.comments = []; stamp(p);
    return p;
  };
  PRODUCTS = [
    mk({ name: 'Meridian Private Credit Note 2027', assetType: 'private_credit', amount: 30e6, investors: 'accredited', countries: ['US', 'AE', 'SG'], existing: false }, 4, 'live', 27.4e6),
    mk({ name: 'Cedar Ridge Industrial Shares', assetType: 'equity', amount: 22e6, investors: 'accredited', countries: ['US', 'IT', 'JP', 'SE', 'FR', 'AE'], existing: true }, 3, 'live', 22e6),
    mk({ name: 'Lakeside Multifamily Fund II', assetType: 'real_estate', amount: 40e6, investors: 'accredited', countries: ['US'], existing: false }, 1, 'live', 12.6e6),
  ];
  // one product waiting in the review queues, so the Approval Center has work on first open
  const bond = mk({ name: 'Pacific Logistics Bond 2029', assetType: 'private_credit', amount: 45e6, investors: 'accredited', countries: ['US', 'AE'], existing: false }, 0, 'draft', 0);
  bond.approvals = { legal: USERS.legal.name }; bond.approvalHash = { legal: bond.hash }; bond.launchDays = null;
  bond.comments = [{ area: 'legal', by: USERS.legal.name, text: 'Indenture covenants match the term sheet. Approved.', ts: now() }];
  PRODUCTS.unshift(bond);
  const [, credit, cedar, lake] = PRODUCTS;
  [[credit, 'BRK-101', 'C-103', 250000, 'settled'], [credit, 'BRK-103', 'C-105', 100000, 'settled'], [lake, 'BRK-101', 'C-101', 50000, 'settled'],
   [lake, 'BRK-102', 'C-102', 25000, 'payment pending'], [lake, 'BRK-103', 'C-105', 75000, 'tokens delivered'], [cedar, 'BRK-102', 'C-101', 30000, 'settled']]
    .forEach(([p, b, c, amt, st]) => ORDERS.push({ id: id('ORD'), productId: p.id, product: p.brief.name, brokerId: b, broker: BROKERS.find((x) => x.id === b).name, client: CLIENTS.find((x) => x.id === c).name, amount: amt, units: Math.floor(amt / p.design.unitPrice), status: st, ts: now() }));
  EXCEPTIONS = [
    { id: 'EXC-501', type: 'PAYMENT_MISMATCH', product: lake.brief.name, broker: 'Harbor Lane Capital', amount: 25000, opened: '2h ago', status: 'open' },
    { id: 'EXC-502', type: 'WALLET_NOT_WHITELISTED', product: credit.brief.name, broker: 'Atlas Wealth Partners', amount: 100000, opened: '5h ago', status: 'open' },
    { id: 'EXC-503', type: 'DUPLICATE_ORDER', product: lake.brief.name, broker: 'Northbridge Securities', amount: 50000, opened: '1d ago', status: 'open' },
    { id: 'EXC-504', type: 'RECON_BREAK', product: cedar.brief.name, broker: '—', amount: 0, opened: '1d ago', status: 'open' },
  ];
  audit('ops', 'system.seed', 'demo', 'OK', 'Demo data loaded: 3 products, 4 brokers, 6 orders, 4 exceptions');
}
seed();

// ---------- KPIs ---------------------------------------------------------------------------
function kpis() {
  const live = PRODUCTS.filter((p) => p.status === 'live');
  const days = live.map((p) => p.launchDays).filter(Boolean);
  return {
    timeToMarket: days.length ? (days.reduce((a, b) => a + b, 0) / days.length).toFixed(1) + ' days' : '—',
    timeToMarketBaseline: '4–6 months (typical manual process, placeholder)',
    brokerTime: '3 days (demo)', brokerBaseline: '6–10 weeks (placeholder)',
    reviewCost: '$1,900 (placeholder)', reviewBaseline: '$12,000 (placeholder)',
    capitalRaised: usd(live.reduce((s, p) => s + (p.raised || 0), 0)),
    txnCost: '$3.10 (placeholder)', txnBaseline: '$18 (placeholder)',
    openExceptions: EXCEPTIONS.filter((x) => x.status === 'open').length,
  };
}
const pub = (p) => p && ({ ...p, token: p.token && { ...p.token } });
const state = () => ({ products: PRODUCTS.map(pub), brokers: BROKERS, orders: ORDERS, exceptions: EXCEPTIONS, clients: CLIENTS, services: SERVICES, stages: STAGES, kpis: kpis(), users: USERS, audit: AUDIT.slice(-60).reverse(), auditCheck: verifyAudit() });

// ---------- HTTP ---------------------------------------------------------------------------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json' };
const HEADERS = {
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; script-src 'self'; frame-ancestors 'self'",
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'no-referrer',
};
function send(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...HEADERS }); res.end(JSON.stringify(obj)); }
function body(req) {
  return new Promise((ok, ko) => { let s = ''; req.on('data', (c) => { s += c; if (s.length > 1e5) { ko(new Error('Body too large')); req.destroy(); } }); req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { ko(new Error('Invalid JSON')); } }); });
}
const str = (v, max = 120) => String(v == null ? '' : v).replace(/[<>]/g, '').trim().slice(0, max);
const getP = (pid) => { const p = PRODUCTS.find((x) => x.id === pid); if (!p) { const e = new Error('Unknown product'); e.code = 404; throw e; } return p; };
const getB = (bid) => { const b = BROKERS.find((x) => x.id === bid); if (!b) { const e = new Error('Unknown broker'); e.code = 404; throw e; } return b; };

const ROUTES = {
  'GET /api/state': () => state(),
  'POST /api/reset': () => { seed(); return { ok: true }; },
  // issuer flow
  'POST /api/ai/design': (b) => ({ design: aiDesign(b) }),
  'POST /api/products': (b, role) => {
    require_(role, 'product.create', 'new product');
    const brief = validBrief(b);
    const p = { id: id('PRD'), brief, design: aiDesign(brief), stage: 0, status: 'draft', raised: 0, createdAt: now(), startedAt: Date.now(), approvals: {}, approvalHash: {}, services: {}, matches: [], comments: [] };
    p.docs = docChecklist(p); stamp(p);
    PRODUCTS.unshift(p);
    audit(role, 'product.create', p.brief.name, 'OK', `${usd(brief.amount)} ${brief.assetType}`);
    audit('ai', 'ai.propose', p.brief.name, 'OK', 'Structure proposed: ' + p.design.exemptions[0]);
    return { product: p };
  },
  'POST /api/products/:id/upload': (b, role, pid) => {
    require_(role, 'docs.upload', pid); const p = getP(pid);
    const d = p.docs.find((x) => x.key === b.key); if (d) { d.status = 'uploaded'; d.file = str(b.file || d.key + '.pdf', 60); }
    audit(role, 'docs.upload', p.brief.name, 'OK', d ? d.name : b.key);
    return { product: p };
  },
  'POST /api/products/:id/tokenize': (b, role, pid) => {
    require_(role, 'token.generate', pid); const p = getP(pid);
    p.token = tokenSpec(p); p.stage = Math.max(p.stage, 0); stamp(p); invalidate(p, role, 'token regenerated');
    audit('ai', 'ai.propose', p.brief.name, 'OK', `Token ${p.token.symbol} drafted, ${p.token.tests.length}/${p.token.tests.length} tests pass`);
    audit(role, 'token.generate', p.brief.name, 'OK', 'Draft accepted by issuer; minting waits for Security approval');
    return { product: p };
  },
  'POST /api/products/:id/services': (b, role, pid) => {
    require_(role, 'services.connect', pid); const p = getP(pid);
    SERVICES.forEach((s) => { const pick = (b.services || {})[s.key]; if (pick && s.partners.includes(pick)) p.services[s.key] = { partner: pick, status: 'sandbox tested' }; });
    audit(role, 'services.connect', p.brief.name, 'OK', Object.keys(p.services).length + ' lifecycle services connected (sandbox)');
    return { product: p };
  },
  'POST /api/products/:id/distribution': (b, role, pid) => {
    require_(role, 'distribution.plan', pid); const p = getP(pid);
    p.matches = matchBrokers(p);
    audit('ai', 'ai.analyze', p.brief.name, 'OK', 'Broker match: ' + p.matches.filter((m) => m.eligible).length + ' eligible');
    return { product: p };
  },
  'POST /api/products/:id/approve': (b, role, pid) => {
    const p = getP(pid);
    const area = str(b.area, 20);
    if (!AREAS.includes(area)) throw Object.assign(new Error('Unknown approval area'), { code: 400 });
    require_(role, 'approve.' + area, p.brief.name);
    if (b.hash && b.hash !== p.hash) throw Object.assign(new Error(`BLOCKED: you reviewed version hash ${b.hash} but the product is now ${p.hash}. Reload and review again.`), { code: 409 });
    if (area === 'engineering' && Object.keys(p.services || {}).length < SERVICES.length) throw Object.assign(new Error('BLOCKED: integration tests not run for all 5 lifecycle services'), { code: 409 });
    if (area === 'compliance') {
      const missing = p.docs.filter((d) => d.status === 'missing');
      if (missing.length) { audit(role, 'approve.compliance', p.brief.name, 'BLOCKED', 'Missing: ' + missing.map((d) => d.name).join('; ')); throw Object.assign(new Error('BLOCKED: documents still missing: ' + missing.map((d) => d.name).join(', ')), { code: 409 }); }
    }
    if (area === 'security' && !(p.token && p.token.reconciled)) throw Object.assign(new Error('BLOCKED: token not generated or not reconciled with the register'), { code: 409 });
    p.approvals[area] = USERS[role].name; (p.approvalHash = p.approvalHash || {})[area] = p.hash;
    if (b.note) (p.comments = p.comments || []).push({ area, by: USERS[role].name, text: str(b.note, 300), ts: now() });
    audit(role, 'approve.' + area, p.brief.name, 'APPROVED', `signed v${p.version} #${p.hash}` + (b.note ? ' · ' + str(b.note, 120) : ''));
    return { product: p };
  },
  'POST /api/products/:id/comment': (b, role, pid) => {
    const p = getP(pid); const area = str(b.area, 20);
    if (!AREAS.includes(area)) throw Object.assign(new Error('Unknown review area'), { code: 400 });
    require_(role, 'approve.' + area, p.brief.name); // only that queue's reviewer can comment there
    (p.comments = p.comments || []).push({ area, by: USERS[role].name, text: str(b.text, 300), ts: now(), changes: !!b.changes });
    audit(role, b.changes ? 'review.request_changes' : 'review.comment', p.brief.name, b.changes ? 'FLAG' : 'OK', str(b.text, 120));
    return { product: p };
  },
  'POST /api/products/:id/edit': (b, role, pid) => {
    require_(role, 'product.edit', pid); const p = getP(pid);
    if (p.status === 'live') throw Object.assign(new Error('BLOCKED: a published product cannot be edited; issue a new version'), { code: 409 });
    p.brief = validBrief({ ...p.brief, ...b });
    p.design = aiDesign(p.brief);
    const kept = Object.fromEntries((p.docs || []).map((d) => [d.key, d]));
    p.docs = docChecklist(p).map((d) => (kept[d.key] && kept[d.key].status === 'uploaded' ? kept[d.key] : d));
    if (p.token) p.token = tokenSpec(p);
    stamp(p); invalidate(p, role, 'terms edited');
    audit(role, 'product.edit', p.brief.name, 'OK', `v${p.version} #${p.hash}`);
    return { product: p };
  },
  'POST /api/products/:id/launch': (b, role, pid) => {
    const p = getP(pid);
    const need = AREAS.filter((a) => !p.approvals[a] || (p.approvalHash && p.approvalHash[a] && p.approvalHash[a] !== p.hash));
    if (need.length) { audit(role, 'product.launch', p.brief.name, 'BLOCKED', 'Waiting for: ' + need.join(', ')); throw Object.assign(new Error('BLOCKED: publishing needs all 4 independent approvals; waiting for ' + need.join(', ')), { code: 409 }); }
    require_('security', 'token.mint', p.brief.name);
    p.status = 'live'; p.stage = 1; p.launchDays = Math.max(1, Math.round((Date.now() - p.startedAt) / 864e5)) || 1;
    audit('security', 'token.mint', p.brief.name, 'OK', `${p.token.supply.toLocaleString()} ${p.token.symbol} minted by 2 signers (mock)`);
    audit(role, 'product.launch', p.brief.name, 'LIVE', 'Open to ' + p.matches.filter((m) => m.eligible).length + ' eligible brokers');
    return { product: p };
  },
  // AI guardrail test: the agent tries privileged actions
  'POST /api/ai/attempt': (b) => {
    const action = str(b.action, 40);
    try { require_('ai', action, str(b.target || 'any product', 80)); return { decision: 'ALLOWED' }; }
    catch (e) { return { decision: 'DENIED', message: e.message }; }
  },
  // brokers
  'POST /api/brokers': (b, role) => {
    require_(role, 'broker.onboard', 'new broker');
    const k = { id: 'BRK-' + (101 + BROKERS.length), name: str(b.name) || 'New broker', crd: str(b.crd, 10), regions: (b.regions || ['US']).map((r) => str(r, 2)), clients: (b.clients || ['accredited']).map((c) => str(c, 20)), focus: (b.focus || ['real_estate']).map((c) => str(c, 20)), aum: Math.max(0, +b.aum || 5e8), status: 'onboarding', method: str(b.method, 20) || 'REST API', approvals: [], onboardedAt: now() };
    BROKERS.push(k);
    audit(role, 'broker.onboard', k.name, 'OK', 'CRD ' + k.crd);
    return { broker: k };
  },
  'POST /api/brokers/:id/diligence': (b, role, bid) => {
    const k = getB(bid);
    const checks = [
      { name: 'FINRA BrokerCheck: registered broker-dealer, CRD ' + (k.crd || 'n/a'), ok: /^\d{5,7}$/.test(k.crd || '') },
      { name: 'Disciplinary events (last 10 years)', ok: true, note: 'none found (mock)' },
      { name: 'OFAC / EU / UN sanctions screening of firm and officers', ok: true },
      { name: 'Written supervisory procedures cover digital securities', ok: true, note: 'section 7.4 (mock)' },
      { name: 'AML programme and Customer Identification Program', ok: true },
      { name: 'Cybersecurity questionnaire (SOC 2 Type II)', ok: true },
    ];
    k.diligence = checks;
    audit('ai', 'ai.analyze', k.name, checks.every((c) => c.ok) ? 'OK' : 'FLAG', 'Due diligence ' + checks.filter((c) => c.ok).length + '/' + checks.length);
    return { broker: k };
  },
  'POST /api/brokers/:id/integrate': (b, role, bid) => {
    require_(role, 'broker.test', bid); const k = getB(bid);
    if (b.method) k.method = str(b.method, 20);
    k.integration = brokerIntegration(k);
    audit('ai', 'ai.propose', k.name, 'OK', `Integration generated (${k.method}), ${k.integration.tests.length}/${k.integration.tests.length} certification tests pass`);
    return { broker: k };
  },
  'POST /api/brokers/:id/approve': (b, role, bid) => {
    require_(role, 'broker.approve', bid); const k = getB(bid);
    if (!k.integration) throw Object.assign(new Error('BLOCKED: integration tests not run'), { code: 409 });
    k.status = 'live'; k.approvals = ['compliance']; k.apiKey = 'sk_demo_' + crypto.randomBytes(4).toString('hex') + '••••••••';
    audit(role, 'broker.approve', k.name, 'APPROVED', 'Selling agreement signed (mock); production keys issued');
    return { broker: k };
  },
  'POST /api/orders': (b, role) => {
    require_(role, 'order.place', 'order');
    const k = getB(str(b.brokerId, 12)), p = getP(str(b.productId, 20)), c = CLIENTS.find((x) => x.id === b.clientId);
    if (!c) throw Object.assign(new Error('Unknown client'), { code: 404 });
    const amount = Math.round(+b.amount || 0);
    const checks = [
      { rule: 'Broker is live on the platform', ok: k.status === 'live' },
      { rule: 'Product is open for subscriptions', ok: p.status === 'live' },
      { rule: 'Client passed KYC / AML', ok: !!c.kyc },
      { rule: `Client eligible for ${p.brief.investors} offering`, ok: p.brief.investors === 'retail' || (p.brief.investors === 'institutional' ? !!c.institutional : !!c.accredited) },
      { rule: `Client country ${c.country} is eligible`, ok: p.design.eligibleCountries.includes(c.country) },
      { rule: `Minimum ticket ${usd(p.design.minTicket)}`, ok: amount >= p.design.minTicket },
      { rule: 'Within remaining offering size', ok: amount <= p.brief.amount - (p.raised || 0) },
    ];
    const ok = checks.every((x) => x.ok);
    const o = { id: id('ORD'), productId: p.id, product: p.brief.name, brokerId: k.id, broker: k.name, client: c.name, amount, units: Math.floor(amount / p.design.unitPrice), status: ok ? 'payment pending' : 'rejected', ts: now(), checks };
    ORDERS.unshift(o);
    if (ok) p.raised = (p.raised || 0) + amount;
    audit(role, 'order.place', `${p.brief.name} / ${c.name}`, ok ? 'ACCEPTED' : 'REJECTED', ok ? usd(amount) : checks.filter((x) => !x.ok).map((x) => x.rule).join('; '));
    return { order: o };
  },
  'POST /api/orders/:id/advance': (b, role, oid) => {
    const o = ORDERS.find((x) => x.id === oid); if (!o) throw Object.assign(new Error('Unknown order'), { code: 404 });
    const flow = ['payment pending', 'payment received', 'tokens delivered', 'settled'];
    const i = flow.indexOf(o.status); if (i >= 0 && i < flow.length - 1) o.status = flow[i + 1];
    audit('ops', 'order.settlement', o.id, 'OK', o.status);
    return { order: o };
  },
  'POST /api/exceptions/:id/investigate': (b, role, xid) => {
    const x = EXCEPTIONS.find((e) => e.id === xid); if (!x) throw Object.assign(new Error('Unknown exception'), { code: 404 });
    x.analysis = investigate(x);
    audit('ai', 'ai.analyze', x.id, 'OK', x.analysis.cause.slice(0, 80));
    return { exception: x };
  },
  'POST /api/exceptions/:id/resolve': (b, role, xid) => {
    require_(role, 'exception.resolve', xid);
    const x = EXCEPTIONS.find((e) => e.id === xid); if (!x) throw Object.assign(new Error('Unknown exception'), { code: 404 });
    x.status = 'resolved'; x.resolvedBy = USERS[role].name;
    audit(role, 'exception.resolve', x.id, 'OK', 'Fix applied by a human');
    return { exception: x };
  },
  // AI recommendations and human decisions are recorded. The AI may only log proposals; decisions need a human role.
  'POST /api/ai/log': (b, role) => {
    const decision = str(b.decision, 20) || 'proposed';
    if (decision !== 'proposed' && role === 'ai') { audit('ai', 'ai.decide', str(b.text, 80), 'DENIED', 'AI cannot record a human decision'); throw new Denied('DENIED: only a human can accept, assign or dismiss a recommendation.'); }
    audit(role, decision === 'proposed' ? 'ai.recommend' : 'recommendation.' + decision, str(b.agent, 40), decision === 'proposed' ? 'OK' : decision.toUpperCase(), str(b.text, 200));
    return { ok: true };
  },
  // ----- Digital Investment Studio -----
  'GET /api/studio': () => studio(),
  'POST /api/store': (b, role) => {
    require_(role, 'store.edit', STORE.name);
    if (STORE.status === 'live' && (b.firmType && b.firmType !== STORE.firmType)) throw Object.assign(new Error('BLOCKED: firm type cannot change on a live portal'), { code: 409 });
    if (b.model && ['create', 'distribute'].includes(b.model)) STORE.model = b.model;
    if (b.name) STORE.name = str(b.name, 60);
    if (b.tagline != null) STORE.tagline = str(b.tagline, 120);
    if (b.firmType && FIRM[b.firmType]) { STORE.firmType = b.firmType; STORE.products = STORE.products.filter((k) => { const i = item(k); return i && i.eligible; }); }
    if (b.color && /^#[0-9a-f]{6}$/i.test(b.color)) STORE.color = b.color;
    if (b.template && THEME_KEYS.includes(b.template)) { STORE.template = b.template; STORE.themes.forEach((t) => { t.live = t.key === b.template; }); if (!STORE.themes.some((t) => t.live)) STORE.themes.unshift({ key: b.template, added: now(), live: true }); }
    if (b.addTheme && THEME_KEYS.includes(b.addTheme) && !STORE.themes.some((t) => t.key === b.addTheme)) STORE.themes.push({ key: b.addTheme, added: now(), live: false });
    if (b.removeTheme) STORE.themes = STORE.themes.filter((t) => t.live || t.key !== b.removeTheme);
    if (b.brand) STORE.brandSaved = true;
    audit(role, 'store.edit', STORE.name, 'OK', Object.keys(b).join(', '));
    return studio();
  },
  'POST /api/providers/:id/connect': (b, role, pid) => {
    require_(role, 'provider.connect', pid);
    const p = PROVIDERS.find((x) => x.id === pid); if (!p) throw Object.assign(new Error('Unknown provider'), { code: 404 });
    if (p.id === 'PRV-4') throw Object.assign(new Error('BLOCKED: platform products are built in'), { code: 409 });
    STORE.connected = b.disconnect ? STORE.connected.filter((x) => x !== p.id) : [...new Set([...STORE.connected, p.id])];
    p.status = b.disconnect ? 'available' : 'connected';
    if (b.disconnect) STORE.products = STORE.products.filter((k) => !p.items.some((i) => i.key === k));
    audit('ai', 'ai.propose', p.name, 'OK', b.disconnect ? 'Disconnected' : 'Catalog feed, order routing and settlement tested in sandbox');
    audit(role, 'provider.connect', p.name, 'OK', p.status);
    return studio();
  },
  'POST /api/catalog/add': (b, role) => {
    require_(role, 'catalog.add', String(b.key));
    const i = item(str(b.key, 40)); if (!i) throw Object.assign(new Error('Unknown catalog product'), { code: 404 });
    if (b.remove) { STORE.products = STORE.products.filter((k) => k !== i.key); audit(role, 'catalog.remove', i.name, 'OK'); return studio(); }
    if (!i.eligible) { audit(role, 'catalog.add', i.name, 'BLOCKED', i.checks.filter((c) => !c.ok).map((c) => c.rule).join('; ')); throw Object.assign(new Error('BLOCKED: ' + i.checks.filter((c) => !c.ok).map((c) => c.rule + (c.fix ? ' (' + c.fix + ')' : '')).join('; ')), { code: 409 }); }
    if (i.rights !== 'granted') { audit(role, 'catalog.add', i.name, 'BLOCKED', 'No distribution rights'); throw Object.assign(new Error('BLOCKED: request distribution rights first; the product owner must grant them'), { code: 409 }); }
    if (!STORE.products.includes(i.key)) STORE.products.push(i.key);
    if (STORE.status === 'live') STORE.status = 'live'; // adding to a live store keeps it live in this demo
    audit(role, 'catalog.add', i.name, 'OK', 'Distribution fee ' + i.fee + '%');
    return studio();
  },
  'POST /api/catalog/request': (b, role) => {
    require_(role, 'catalog.add', String(b.key));
    const i = item(str(b.key, 40)); if (!i) throw Object.assign(new Error('Unknown catalog product'), { code: 404 });
    if (!i.eligible) throw Object.assign(new Error('BLOCKED: ' + i.checks.filter((c) => !c.ok).map((c) => c.rule + (c.fix ? ' (' + c.fix + ')' : '')).join('; ')), { code: 409 });
    if (i.rights === 'not requested') STORE.rights[i.key] = 'requested';
    audit(role, 'distribution.request', i.name, 'OK', 'Sent to ' + i.owner);
    return studio();
  },
  'POST /api/catalog/grant': (b, role) => {
    require_(role, 'distribution.grant', String(b.key));
    const i = item(str(b.key, 40)); if (!i) throw Object.assign(new Error('Unknown catalog product'), { code: 404 });
    if (i.rights !== 'requested') throw Object.assign(new Error('BLOCKED: no pending request'), { code: 409 });
    STORE.rights[i.key] = 'granted';
    audit(role, 'distribution.grant', i.name, 'APPROVED', `Selling agreement with ${STORE.name}, fee ${i.fee}%`);
    return studio();
  },
  'POST /api/store/submit': (b, role) => {
    require_(role, 'store.submit', STORE.name);
    if (!STORE.products.length) throw Object.assign(new Error('BLOCKED: add at least one product first'), { code: 409 });
    STORE.status = 'pending review';
    audit(role, 'store.submit', STORE.name, 'OK', STORE.products.length + ' products, sent to Compliance');
    return studio();
  },
  'POST /api/store/approve': (b, role) => {
    require_(role, 'store.approve', STORE.name);
    if (STORE.status !== 'pending review') throw Object.assign(new Error('BLOCKED: the portal was not submitted for review'), { code: 409 });
    STORE.status = 'live'; STORE.approvedBy = USERS[role].name;
    audit(role, 'store.approve', STORE.name, 'APPROVED', 'Marketing material, product suitability and disclosures reviewed');
    return studio();
  },
  'GET /api/portal': () => { const c = catalog(); return { store: STORE, products: c.filter((i) => i.inStore), preview: c, investors: INVESTORS }; },
  // ---- this app's backend console: server identity, per-store analytics, AI governance and AI activity ----
  'GET /api/backend': () => {
    const stores = TENANTS.map((t) => { const o = PORTAL_ORDERS.filter((x) => x.store === t.id && x.status !== 'rejected');
      return { id: t.id, name: t.name, domain: t.domain, status: t.status, theme: t.template, firm: FIRM[t.firmType], products: t.products.length, providers: t.connected.length,
        orders: o.length, rejected: PORTAL_ORDERS.filter((x) => x.store === t.id && x.status === 'rejected').length, raised: o.reduce((s, x) => s + x.amount, 0), revenue: o.reduce((s, x) => s + x.amount * (x.fee / 100), 0) }; });
    const ai = AUDIT.filter((e) => e.role === 'ai' || /^ai\.|^recommendation\./.test(e.action)).slice(-40).reverse();
    const groups = {}; Object.keys(ROUTES).forEach((k) => { const g = k.split(' ')[1].split('/')[2]; (groups[g] = groups[g] || []).push(k); });
    return { app: 'investment-studio', server: 'securities/server.js', port: PORT, startedAt: STARTED, routes: groups, stores, products: PRODUCTS.map((p) => ({ name: p.brief.name, status: p.status, version: p.version, approvals: Object.keys(p.approvals || {}).length })),
      ai: { allowed: POLICY.ai, never: ['approve securities', 'mint or transfer tokens', 'release investor money', 'change whitelists', 'access keys', 'give personal investment advice'], log: ai,
        counts: { proposed: AUDIT.filter((e) => e.action === 'ai.recommend').length, humanDecisions: AUDIT.filter((e) => /^recommendation\./.test(e.action)).length, denied: AUDIT.filter((e) => e.role === 'ai' && e.decision === 'DENIED').length } },
      audit: verifyAudit(), auditSize: AUDIT.length };
  },
  // ---- customers (tenants): each has its own storefront UI ----
  'GET /api/tenants': () => ({ tenants: tenantList(), themes: THEME_KEYS }),
  'GET /api/tenants/:id/portal': (b, role, tid) => withStore(tid, () => ROUTES['GET /api/portal']()),
  'POST /api/tenants/:id/switch': (b, role, tid) => {
    const t = TENANTS.find((x) => x.id === tid); if (!t) throw Object.assign(new Error('Unknown store'), { code: 404 });
    STORE = t; audit(role, 'tenant.switch', t.name, 'OK'); return studio();
  },
  'POST /api/tenants': (b, role) => { // onboarding wizard: new customer store, prefilled with sample products
    require_(role, 'store.edit', 'new store');
    const name = str(b.name, 60).trim(); if (!name) throw Object.assign(new Error('Invalid input: store name is required'), { code: 400 });
    if (!FIRM[b.firmType]) throw Object.assign(new Error('Invalid input: firm type is required'), { code: 400 });
    if (TENANTS.length >= 30) throw Object.assign(new Error('BLOCKED: demo store limit reached; reset the demo'), { code: 409 });
    let slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'store'; while (TENANTS.some((t) => t.slug === slug)) slug += '-2';
    const connected = (b.providers || []).filter((p) => PROVIDERS.some((x) => x.id === p && p !== 'PRV-4'));
    const t = tenant({ id: id('T'), slug, name, firmType: b.firmType, color: /^#[0-9a-f]{6}$/i.test(b.color || '') ? b.color : '#0f766e', template: THEME_KEYS.includes(b.template) ? b.template : 'wealth',
      tagline: str(b.tagline || 'Digital investments for our clients', 120), connected, products: [] });
    STORE = t; TENANTS.push(t);
    // sample products: only those this firm type may distribute, from connected providers; rights pre-granted in the sandbox
    const keys = (b.products || []).map((k) => str(k, 40)), added = [];
    catalog().filter((i) => keys.includes(i.key) && i.eligible).forEach((i) => { t.rights[i.key] = 'granted'; t.products.push(i.key); added.push(i.name); });
    audit(role, 'tenant.create', t.name, 'OK', `${FIRM[t.firmType]}, theme ${t.template}, ${added.length} sample products${added.length < keys.length ? ` (${keys.length - added.length} not eligible for this firm type)` : ''}`);
    return { ...studio(), created: t.id, skipped: keys.length - added.length };
  },
  'POST /api/portal/subscribe': (b, role) => {
    if (b.store && b.store !== STORE.id) return withStore(str(b.store, 40), () => ROUTES['POST /api/portal/subscribe']({ ...b, store: null }, role));
    require_(role, 'portal.subscribe', STORE.name);
    const i = item(str(b.key, 40)), inv = INVESTORS.find((x) => x.id === b.investorId);
    if (!i || !inv) throw Object.assign(new Error('Unknown product or investor'), { code: 404 });
    const amount = Math.round(+b.amount || 0);
    const checks = [
      { rule: 'Portal is live (approved by Compliance)', ok: STORE.status === 'live' },
      { rule: 'Product is listed on this portal', ok: i.inStore },
      { rule: 'Investor passed KYC / AML', ok: !!inv.kyc },
      { rule: `Investor qualifies for a ${i.investors} offering`, ok: i.investors === 'retail' || (i.investors === 'institutional' ? !!inv.institutional : !!inv.accredited) },
      { rule: `Investor country ${inv.country} is eligible`, ok: i.countries.includes(inv.country) },
      { rule: `Minimum investment ${usd(i.minTicket)}`, ok: amount >= i.minTicket },
    ];
    const ok = checks.every((c) => c.ok);
    const o = { id: id('SUB'), store: STORE.id, key: i.key, product: i.name, provider: i.provider, investor: inv.name, amount, fee: i.fee, status: ok ? 'routed to provider' : 'rejected', checks, ts: now() };
    PORTAL_ORDERS.unshift(o);
    audit(role, 'portal.subscribe', `${STORE.name} / ${i.name}`, ok ? 'ACCEPTED' : 'REJECTED', ok ? `${usd(amount)} for ${inv.name}, fulfilled by ${i.provider}` : checks.filter((c) => !c.ok).map((c) => c.rule).join('; '));
    return { order: o };
  },
  'POST /api/portal-orders/:id/advance': (b, role, oid) => {
    const o = PORTAL_ORDERS.find((x) => x.id === oid); if (!o) throw Object.assign(new Error('Unknown order'), { code: 404 });
    const flow = ['routed to provider', 'payment received', 'tokens delivered', 'settled'];
    const i = flow.indexOf(o.status); if (i >= 0 && i < flow.length - 1) o.status = flow[i + 1];
    audit('ops', 'portal.settlement', o.id, 'OK', o.status + ' (' + o.provider + ')');
    return studio();
  },
  'POST /api/audit/tamper': () => { // demo: edit an old entry and show the chain breaks
    if (AUDIT.length > 2) AUDIT[1] = { ...AUDIT[1], detail: AUDIT[1].detail + ' (edited)' };
    return verifyAudit();
  },
};

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/healthz') return send(res, 200, { ok: true, app: 'investment-studio', server: 'securities/server.js', port: PORT, routes: Object.keys(ROUTES).length, tenants: TENANTS.length, products: PRODUCTS.length });
  if (u.pathname.startsWith('/api/')) {
    const parts = u.pathname.split('/');
    let key = `${req.method} ${u.pathname}`, param;
    if (!ROUTES[key] && parts.length >= 5) { param = decodeURIComponent(parts[3]); key = `${req.method} /api/${parts[2]}/:id/${parts.slice(4).join('/')}`; }
    const fn = ROUTES[key];
    if (!fn) return send(res, 404, { error: 'Not found' });
    const role = String(req.headers['x-demo-role'] || 'issuer');
    if (!USERS[role]) return send(res, 400, { error: 'Unknown demo role' });
    try { const b = req.method === 'POST' ? await body(req) : {}; return send(res, 200, fn(b, role, param)); }
    catch (e) { return send(res, e.code || 400, { error: e.message }); }
  }
  // The app opens on the Studio's Investment Templates marketplace; the home page stays at /index.html.
  if (u.pathname === '/') { res.writeHead(302, { Location: '/studio#marketplace', 'Cache-Control': 'no-store' }); return res.end(); }
  let f = u.pathname;
  if (!path.extname(f)) f += '.html';
  const file = path.normalize(path.join(PUB, f));
  if (!file.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, HEADERS); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', ...HEADERS });
    res.end(data);
  });
});
server.listen(PORT, HOST, () => console.log(`[securities] http://${HOST}:${PORT}`));
// Port 3510 used to serve the older crypto demo: forward it to this app (home → Studio) so old tabs and bookmarks land here.
// Skipped silently if something else already uses that port. Path only; the host is always this server.
const ALIAS_PORT = +process.env.ALIAS_PORT || 3510;
if (ALIAS_PORT && ALIAS_PORT !== PORT) {
  const alias = http.createServer((req, res) => {
    const p = req.url && req.url.startsWith('/') && !req.url.startsWith('//') ? req.url : '/';
    res.writeHead(302, { Location: `http://127.0.0.1:${PORT}${p === '/' ? '/studio#marketplace' : p}`, 'Cache-Control': 'no-store' }); res.end();
  });
  alias.on('error', () => console.log(`[securities] port ${ALIAS_PORT} busy: no forwarding`));
  alias.listen(ALIAS_PORT, HOST, () => console.log(`[securities] http://${HOST}:${ALIAS_PORT} forwards to this app`));
}
