// End-to-end checks against a running server: node scripts/smoke.mjs http://127.0.0.1:3520
const BASE = process.argv[2] || 'http://127.0.0.1:3520';
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? pass++ : fail++; console.log(`${cond ? '✓' : '✗'} ${name}${!cond && extra ? '  → ' + extra : ''}`); };
async function call(method, path, body, role = 'issuer') {
  const r = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', 'X-Demo-Role': role }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: await r.json().catch(() => ({})) };
}

await call('POST', '/api/reset');
for (const p of ['/', '/studio', '/launch', '/broker', '/portal', '/control', '/app.js', '/voice.js']) { const r = await fetch(BASE + p); ok(`GET ${p} 200`, r.status === 200); }
ok('path traversal refused', (await fetch(BASE + '/..%2f..%2fserver.js')).status !== 200);

// issuer wizard
let r = await call('POST', '/api/products', { name: 'Smoke Fund', assetType: 'equity', amount: 30e6, investors: 'accredited', countries: ['US', 'IT', 'RU'], existing: true });
ok('product created', r.status === 200);
const p = r.json.product;
ok('AI proposes 506(c) + Reg S', /506\(c\)/.test(p.design.exemptions.join()) && /Reg S/.test(p.design.exemptions.join()));
ok('sanctioned country excluded', !p.design.eligibleCountries.includes('RU'));
ok('broker role cannot create products', (await call('POST', '/api/products', { name: 'x' }, 'broker')).status === 403);
r = await call('POST', `/api/products/${p.id}/tokenize`);
ok('token reconciled with existing register', r.json.product.token.reconciled && r.json.product.token.supply === r.json.product.token.registered);
ok('10/10 token tests pass', r.json.product.token.tests.every((t) => t.pass));
await call('POST', `/api/products/${p.id}/services`, { services: { registry: 'In-house registry (demo)' } });
r = await call('POST', `/api/products/${p.id}/distribution`);
ok('brokers matched', r.json.product.matches.some((m) => m.eligible));
ok('compliance blocked while docs missing', (await call('POST', `/api/products/${p.id}/approve`, { area: 'compliance' }, 'compliance')).status === 409);
ok('issuer cannot self-approve', (await call('POST', `/api/products/${p.id}/approve`, { area: 'compliance' }, 'issuer')).status === 403);
ok('AI cannot approve (via header)', (await call('POST', `/api/products/${p.id}/approve`, { area: 'legal' }, 'ai')).status === 403);
ok('launch blocked before approvals', (await call('POST', `/api/products/${p.id}/launch`)).status === 409);
ok('negative amount rejected', (await call('POST', '/api/products', { name: 'x', assetType: 'fund', amount: -5, investors: 'accredited', countries: ['US'] })).status === 400);
ok('missing name rejected', (await call('POST', '/api/products', { name: '', assetType: 'fund', amount: 5e6, investors: 'accredited', countries: ['US'] })).status === 400);
for (const d of p.docs.filter((d) => d.status === 'missing')) await call('POST', `/api/products/${p.id}/upload`, { key: d.key });
ok('engineering blocked before all 5 integrations', (await call('POST', `/api/products/${p.id}/approve`, { area: 'engineering' }, 'engineering')).status === 409);
await call('POST', `/api/products/${p.id}/services`, { services: { registry: 'In-house registry (demo)', placement: 'Placement broker-dealer (mock)', clearing: 'Correspondent clearing firm (mock)', custody: 'Qualified custodian A (mock)', ats: 'Registered ATS (mock)' } });
for (const a of ['compliance', 'legal', 'engineering', 'security']) ok(`${a} approves`, (await call('POST', `/api/products/${p.id}/approve`, { area: a }, a)).status === 200);
// edit after approval → approvals invalidated → publish blocked → re-approve the new version
r = await call('POST', `/api/products/${p.id}/edit`, { amount: 31e6 });
ok('edit bumps version and clears approvals', r.json.product.version > p.version && Object.keys(r.json.product.approvals).length === 0);
ok('stale approval hash rejected', (await call('POST', `/api/products/${p.id}/approve`, { area: 'legal', hash: 'deadbeef0000' }, 'legal')).status === 409);
ok('publish blocked after edit', (await call('POST', `/api/products/${p.id}/launch`)).status === 409);
for (const a of ['compliance', 'legal', 'engineering', 'security']) await call('POST', `/api/products/${p.id}/approve`, { area: a, hash: r.json.product.hash }, a);
r = await call('POST', `/api/products/${p.id}/launch`);
ok('product live', r.json.product && r.json.product.status === 'live');

// AI guardrails
for (const a of ['approve.compliance', 'token.mint', 'funds.release', 'whitelist.change']) ok(`AI ${a} DENIED`, (await call('POST', '/api/ai/attempt', { action: a })).json.decision === 'DENIED');

// broker onboarding + orders
r = await call('POST', '/api/brokers', { name: 'Smoke Brokers', crd: '123456', clients: ['accredited'], regions: ['US'], focus: ['equity'] }, 'broker');
const k = r.json.broker;
await call('POST', `/api/brokers/${k.id}/diligence`, {}, 'broker');
ok('broker cannot approve itself', (await call('POST', `/api/brokers/${k.id}/approve`, {}, 'broker')).status === 403);
await call('POST', `/api/brokers/${k.id}/integrate`, { method: 'FIX 4.4' }, 'broker');
ok('compliance approves broker', (await call('POST', `/api/brokers/${k.id}/approve`, {}, 'compliance')).json.broker.status === 'live');
r = await call('POST', '/api/orders', { brokerId: k.id, productId: p.id, clientId: 'C-101', amount: 50000 }, 'broker');
ok('eligible order accepted', r.json.order.status === 'payment pending');
r = await call('POST', '/api/orders', { brokerId: k.id, productId: p.id, clientId: 'C-104', amount: 50000 }, 'broker');
ok('non-accredited order rejected', r.json.order.status === 'rejected');
r = await call('POST', '/api/orders', { brokerId: k.id, productId: p.id, clientId: 'C-106', amount: 50000 }, 'broker');
ok('KYC-pending / sanctioned order rejected', r.json.order.status === 'rejected');

// studio: dropshipping flow
let st = (await call('GET', '/api/studio', null, 'distributor')).json;
ok('pipeline has all 6 states', st.pipeline.stages.length === 6 && st.pipeline.stages.every((_, i) => st.pipeline.items.some((x) => x.stage === i)));
ok('catalog request blocked before provider connected', (await call('POST', '/api/catalog/request', { key: 'bw-tsy' }, 'distributor')).status === 409);
await call('POST', '/api/providers/PRV-1/connect', {}, 'distributor');
ok('add blocked without distribution rights', (await call('POST', '/api/catalog/add', { key: 'bw-tsy' }, 'distributor')).status === 409);
await call('POST', '/api/catalog/request', { key: 'bw-tsy' }, 'distributor');
ok('distributor cannot grant own rights', (await call('POST', '/api/catalog/grant', { key: 'bw-tsy' }, 'distributor')).status === 403);
ok('owner grants rights', (await call('POST', '/api/catalog/grant', { key: 'bw-tsy' }, 'provider')).status === 200);
ok('product added to portal', (await call('POST', '/api/catalog/add', { key: 'bw-tsy' }, 'distributor')).json.store.products.includes('bw-tsy'));
ok('subscription blocked while portal not live', (await call('POST', '/api/portal/subscribe', { key: 'bw-tsy', investorId: 'I-1', amount: 20000 }, 'investor')).json.order.status === 'rejected');
await call('POST', '/api/store/submit', {}, 'distributor');
ok('distributor cannot approve own portal', (await call('POST', '/api/store/approve', {}, 'distributor')).status === 403);
await call('POST', '/api/store/approve', {}, 'compliance');
ok('eligible portal subscription routed to provider', (await call('POST', '/api/portal/subscribe', { key: 'bw-tsy', investorId: 'I-1', amount: 20000 }, 'investor')).json.order.status === 'routed to provider');
ok('non-accredited investor rejected', (await call('POST', '/api/portal/subscribe', { key: 'bw-tsy', investorId: 'I-3', amount: 20000 }, 'investor')).json.order.status === 'rejected');
ok('AI recommendation logged', (await call('POST', '/api/ai/log', { agent: 'Opportunity Agent', text: 'Launch Treasury fund', decision: 'proposed' }, 'ai')).status === 200);
ok('AI cannot log a human decision', (await call('POST', '/api/ai/log', { agent: 'x', text: 'y', decision: 'approved' }, 'ai')).status === 403);

// ops + audit
r = await call('POST', '/api/exceptions/EXC-502/investigate', {}, 'ops');
ok('AI finds root cause', !!r.json.exception.analysis.cause);
ok('AI cannot resolve exceptions', (await call('POST', '/api/exceptions/EXC-502/resolve', {}, 'ai')).status === 403);
let s = (await call('GET', '/api/state')).json;
ok('audit chain intact', s.auditCheck.ok);
ok('audit records denials', s.audit.some((e) => e.decision === 'DENIED'));
r = await call('POST', '/api/audit/tamper');
ok('tampering detected', r.json.ok === false);
await call('POST', '/api/reset');

// this app's backend console
ok('GET /backend 200', (await fetch(BASE + '/backend')).status === 200);
r = await call('GET', '/api/backend', null, 'ops');
ok('backend reports this app, its stores and AI governance', r.json.app === 'investment-studio' && r.json.stores.length === 4 && r.json.ai.allowed.join() === 'ai.propose,ai.analyze' && r.json.audit.ok);

// customer stores (tenants): own storefront per customer
const hz = await (await fetch(BASE + '/healthz')).json();
ok('backend is this app (investment-studio)', hz.app === 'investment-studio' && hz.server === 'securities/server.js');
r = await call('GET', '/api/tenants');
ok('4 sample customer stores', r.json.tenants.length === 4);
r = await call('GET', '/api/tenants/T-HARBOR/portal', null, 'investor');
ok('Harbor storefront is live with its own products', r.json.store.status === 'live' && r.json.products.length === 2 && r.json.store.template === 'classic');
ok('portal of another store does not change the open store', (await call('GET', '/api/portal', null, 'investor')).json.store.id === 'T-ATLAS');
r = await call('POST', '/api/portal/subscribe', { store: 'T-HARBOR', key: 'bw-tsy', investorId: 'I-1', amount: 50000 }, 'investor');
ok('subscription on a live customer store is routed', r.json.order && r.json.order.store === 'T-HARBOR' && r.json.order.status !== 'rejected', JSON.stringify(r.json.order && r.json.order.checks.filter((c) => !c.ok)));
ok('investor cannot create stores', (await call('POST', '/api/tenants', { name: 'X', firmType: 'ria' }, 'investor')).status === 403);
ok('store wizard validates firm type', (await call('POST', '/api/tenants', { name: 'X', firmType: 'pirate' }, 'distributor')).status === 400);
r = await call('POST', '/api/tenants', { name: 'Smoke Company Store', firmType: 'company', template: 'ledger', providers: ['PRV-1'], products: ['bw-tsy'] }, 'distributor');
ok('wizard store created as draft and opened', r.status === 200 && r.json.store.status === 'draft' && r.json.store.name === 'Smoke Company Store');
ok('ineligible sample products are skipped (unlicensed company)', r.json.store.products.length === 0 && r.json.skipped === 1);
r = await call('POST', '/api/store', { addTheme: 'summit' }, 'distributor');
ok('theme added to library as draft', r.json.store.themes.some((t) => t.key === 'summit' && !t.live));
r = await call('POST', '/api/store', { template: 'summit' }, 'distributor');
ok('publishing a theme makes it current', r.json.store.template === 'summit' && r.json.store.themes.find((t) => t.live).key === 'summit');
await call('POST', '/api/reset');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
