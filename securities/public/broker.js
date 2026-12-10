// Broker portal: desk (offerings, subscriptions with eligibility checks, settlement) + onboarding wizard.
header('broker', 'Leo Martin · Broker ops');
const B = { tab: 'desk', brokerId: null, state: null, step: 0, max: 0, broker: null, form: { name: 'Crestview Securities', crd: '152877', regions: ['US', 'EU'], clients: ['accredited'], focus: ['real_estate', 'equity'], method: 'REST API', aum: 1.6e9 }, last: null, busy: false };
const OSTEPS = ['Firm profile', 'Due diligence', 'Integration', 'Compliance approval', 'Live'];
const load = async () => { B.state = await api('GET', '/api/state'); };
const clearAi = () => $$('.ai').forEach((x) => (x.innerHTML = ''));

$$('[data-tab]').forEach((b) => b.addEventListener('click', () => tab(b.dataset.tab)));
async function tab(t) {
  B.tab = t; $$('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  $('#desk').hidden = t !== 'desk'; $('#onboard').hidden = t !== 'onboard'; clearAi();
  await load(); t === 'desk' ? desk() : go(B.step);
}

// ---------------- desk ----------------
function desk(result) {
  const s = B.state, live = s.brokers.filter((b) => b.status === 'live');
  if (!B.brokerId || !live.find((b) => b.id === B.brokerId)) B.brokerId = live[0].id;
  const k = s.brokers.find((b) => b.id === B.brokerId);
  const offers = s.products.filter((p) => p.status === 'live');
  const mine = s.orders.filter((o) => o.brokerId === k.id);
  const fit = (p) => k.clients.includes(p.brief.investors) || p.brief.investors === 'retail';
  $('#desk').innerHTML = `<div class="wiz" style="grid-template-columns:minmax(0,1fr) 320px"><div class="grid">
    <div class="card" style="display:flex;gap:14px;align-items:center"><div style="flex:1"><div class="small mut">Signed in for</div>
      <select id="bsel" style="max-width:340px;font-weight:600">${live.map((b) => `<option value="${b.id}" ${b.id === k.id ? 'selected' : ''}>${esc(b.name)} (CRD ${b.crd})</option>`).join('')}</select></div>
      <div class="kpi" style="padding:0 10px"><b>${mine.length}</b><span>orders</span></div><div class="kpi" style="padding:0 10px"><b>${musd(mine.filter((o) => o.status !== 'rejected').reduce((a, o) => a + o.amount, 0) || 0)}</b><span>subscribed</span></div>
      <span class="chip ok">${esc(k.method)} connected</span></div>
    <div class="card"><h3>Available offerings</h3><table><tr><th>Product</th><th>Type</th><th>Investors</th><th>Min ticket</th><th>Raised</th><th>Fit for your clients</th></tr>
      ${offers.map((p) => `<tr><td><b>${esc(p.brief.name)}</b><div class="small mut">${p.token ? p.token.symbol : ''} · ${p.design.eligibleCountries.join(', ')}</div></td><td>${ASSET[p.brief.assetType]}</td><td>${p.brief.investors}</td><td>${usd(p.design.minTicket)}</td>
        <td>${musd(p.raised || 0)} / ${musd(p.brief.amount)}<div class="score" style="width:90px"><i style="width:${Math.min(100, ((p.raised || 0) / p.brief.amount) * 100)}%"></i></div></td><td>${fit(p) ? '<span class="chip ok">Yes</span>' : '<span class="chip grey">Client type not served</span>'}</td></tr>`).join('')}</table></div>
    <div class="card"><h3>New subscription</h3><div class="small mut">Every order is checked by the platform before it is accepted: KYC, investor type, country, minimum ticket, remaining size.</div>
      <div class="grid g4" style="align-items:end"><div><label>Client</label><select id="oc">${s.clients.map((c) => `<option value="${c.id}">${esc(c.name)} · ${c.country}${c.accredited ? ' · accredited' : ''}${c.kyc ? '' : ' · KYC pending'}</option>`).join('')}</select></div>
      <div><label>Product</label><select id="op">${offers.map((p) => `<option value="${p.id}">${esc(p.brief.name)}</option>`).join('')}</select></div>
      <div><label>Amount (USD)</label><input id="oa" type="number" value="50000" step="5000"></div>
      <div><button data-act="order" style="width:100%">Submit order</button></div></div>
      <div class="small mut" style="margin-top:8px">Try: Tom Becker (not accredited), Viktor P. (KYC pending, blocked country) or an amount under the minimum.</div>
      ${result ? `<div style="margin-top:14px" class="card"><b>${statusChip(result.status)} ${esc(result.client)} · ${usd(result.amount)}</b>${result.checks.map((c) => `<div class="check"><span>${c.ok ? '✅' : '⛔'}</span><div class="t small">${esc(c.rule)}</div></div>`).join('')}</div>` : ''}</div>
    <div class="card"><h3>Order blotter and settlement</h3><table><tr><th>Order</th><th>Client</th><th>Product</th><th>Amount</th><th>Units</th><th>Status</th><th></th></tr>
      ${mine.map((o) => `<tr><td class="mono">${o.id}</td><td>${esc(o.client)}</td><td class="small">${esc(o.product)}</td><td>${usd(o.amount)}</td><td>${o.units.toLocaleString()}</td><td>${statusChip(o.status)}</td><td>${['payment pending', 'payment received', 'tokens delivered'].includes(o.status) ? `<button class="sm ghost" data-adv="${o.id}">Next step →</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="7" class="mut">No orders yet.</td></tr>'}</table>
      <div class="small mut" style="margin-top:6px">Settlement path: payment pending → payment received → tokens delivered to the client's custody account → settled.</div></div>
  </div><aside class="card ai" id="ai2"></aside></div>`;
  $('#bsel').onchange = (e) => { B.brokerId = e.target.value; desk(); };
  if (B.sel) { $('#oc').value = B.sel.c; if (offers.find((p) => p.id === B.sel.p)) $('#op').value = B.sel.p; $('#oa').value = B.sel.a; }
  ['#oc', '#op', '#oa'].forEach((x) => $(x).addEventListener('change', () => (B.sel = { c: $('#oc').value, p: $('#op').value, a: $('#oa').value })));
  if (!result) copilot($('#ai2'), `Welcome, ${k.name}. You have ${offers.filter(fit).length} offerings that fit your clients. Pick a client, a product and an amount: I check eligibility before the order reaches the issuer.`);
  else copilot($('#ai2'), result.status === 'rejected' ? `Order rejected. It failed ${result.checks.filter((c) => !c.ok).length === 1 ? 'this check' : 'these checks'}: ${result.checks.filter((c) => !c.ok).map((c) => c.rule).join('; ')}. No money moved.` : `Order accepted for ${result.client}: ${result.units.toLocaleString()} units. It is waiting for payment. Use next step to follow the settlement.`);
}
$('#desk').addEventListener('click', async (e) => {
  const t = e.target.closest('button'); if (!t) return;
  try {
    if (t.dataset.act === 'order') {
      const r = await api('POST', '/api/orders', { brokerId: B.brokerId, clientId: $('#oc').value, productId: $('#op').value, amount: +$('#oa').value }, 'broker');
      await load(); desk(r.order);
    }
    if (t.dataset.adv) { const r = await api('POST', `/api/orders/${t.dataset.adv}/advance`, {}, 'broker'); await load(); desk(); Voice.say('Order ' + r.order.status + '.'); }
  } catch (err) { toast(err.message, true); }
});

// ---------------- onboarding wizard ----------------
function steps() {
  $('#steps').innerHTML = `<div class="small mut" style="padding:4px 10px 8px;font-weight:600">BROKER ONBOARDING</div>` + OSTEPS.map((t, i) => { const done = i < B.max || (i === 4 && B.broker && B.broker.status === 'live'); return `<div class="st ${done ? 'done' : ''} ${i === B.step ? 'cur' : ''}" data-go="${i}"><em>${done ? '✓' : i + 1}</em>${t}</div>`; }).join('') +
    `<div class="bar"><i style="width:${(B.max / 4) * 100}%"></i></div>`;
}
$('#steps').addEventListener('click', (e) => { const g = e.target.closest('[data-go]'); if (g && +g.dataset.go <= B.max) go(+g.dataset.go); });
function go(i) { B.step = i; B.max = Math.max(B.max, i); steps(); OV[i](); }
const ohead = (t, sub, chip) => `<div class="head"><div><div class="small mut">Step ${B.step + 1} of 5</div><h2>${t}</h2><div class="mut">${sub}</div></div>${chip || ''}</div>`;
const ofoot = (label, act, dis) => `<div class="foot"><button class="ghost" data-act="back" ${B.step ? '' : 'disabled'}>← Back</button>${label ? `<button data-act="${act || 'next'}" ${dis ? 'disabled' : ''}>${label} →</button>` : ''}</div>`;
const OV = [];
OV[0] = () => {
  const f = B.form, pill = (g, v, l) => `<button class="pill ${f[g].includes(v) ? 'on' : ''}" data-pill="${g}" data-val="${v}">${l}</button>`;
  $('#pane').innerHTML = ohead('Tell us about your firm', 'A registered broker-dealer can start selling digital securities in days instead of weeks.') + `
    <div class="grid g2"><div><label>Firm name</label><input id="b-name" value="${esc(f.name)}" ${B.broker ? 'disabled' : ''}></div><div><label>FINRA CRD number</label><input id="b-crd" value="${esc(f.crd)}" ${B.broker ? 'disabled' : ''}></div></div>
    <label>Where are your clients?</label><div class="pills">${[['US', 'United States'], ['EU', 'European Union'], ['SG', 'Singapore'], ['AE', 'UAE']].map(([v, l]) => pill('regions', v, l)).join('')}</div>
    <label>Client types</label><div class="pills">${[['retail', 'Retail'], ['accredited', 'Accredited investors'], ['institutional', 'Institutions']].map(([v, l]) => pill('clients', v, l)).join('')}</div>
    <label>Products you want to distribute</label><div class="pills">${Object.entries(ASSET).map(([v, l]) => pill('focus', v, l)).join('')}</div>
    ${ofoot(B.broker ? 'Continue' : 'Create my onboarding file', B.broker ? 'next' : 'create')}`;
  copilot($('#ai'), B.broker ? 'Your file is created. Continue to due diligence.' : 'Hello, I am Jarvis. I will onboard your firm. Give me your firm name and FINRA CRD number, and tell me who your clients are. I will run the checks and build the integration for you.');
};
OV[1] = () => {
  const k = B.broker;
  if (!k.diligence) { $('#pane').innerHTML = ohead('Due diligence', 'Running checks…') + '<div id="th"></div>'; diligence(); return; }
  const ok = k.diligence.every((c) => c.ok);
  $('#pane').innerHTML = ohead('Due diligence', 'The AI gathered and checked the evidence. Compliance reviews it in step 4.', `<span class="chip ${ok ? 'ok' : 'warn'}">${k.diligence.filter((c) => c.ok).length}/${k.diligence.length} passed</span>`) +
    k.diligence.map((c) => `<div class="check"><span>${c.ok ? '✅' : '⚠'}</span><div class="t">${esc(c.name)}${c.note ? `<div class="small mut">${esc(c.note)}</div>` : ''}</div></div>`).join('') + ofoot('Build the integration');
  copilot($('#ai'), ok ? 'All six checks passed: registration, disciplinary history, sanctions, supervisory procedures, anti money laundering and cybersecurity. Next, I will build your integration.' : 'One check needs attention. Compliance will see it in the approval step.');
};
async function diligence() {
  await thinking($('#th'), ['Looking up FINRA BrokerCheck…', 'Screening the firm and officers against sanctions lists…', 'Reading supervisory procedures…']);
  B.broker = (await api('POST', `/api/brokers/${B.broker.id}/diligence`, {}, 'broker')).broker; OV[1]();
}
OV[2] = () => {
  const k = B.broker, it = k.integration;
  $('#pane').innerHTML = ohead('Integration', 'Choose how your systems talk to the platform. The AI Broker Integration Factory writes the mapping and runs the certification tests.', it ? `<span class="chip ok">${it.tests.length}/${it.tests.length} certified</span>` : '') + `
    <div class="grid g3" style="margin:14px 0">${[['REST API', 'JSON over HTTPS with mTLS'], ['FIX 4.4', 'Existing order-management system'], ['SFTP batch', 'Daily CSV files, no development']].map(([m, d]) => `<button class="opt ${B.form.method === m ? 'on' : ''}" data-method="${m}"><b>${m}</b><span class="small mut">${d}</span></button>`).join('')}</div>
    ${it ? `<div class="grid g2"><div><h3>Field mapping (generated from your sample order file)</h3><table><tr><th>Your field</th><th>Platform field</th></tr>${it.fields.map((f) => `<tr><td class="mono">${f.from}</td><td class="mono">${f.to}</td></tr>`).join('')}</table></div>
      <div><h3>Certification tests</h3><table>${it.tests.map((x) => `<tr><td class="small">✅ ${esc(x.name)}</td><td class="small mut">${x.ms} ms</td></tr>`).join('')}</table></div></div>
      <div class="card" style="margin-top:12px;display:flex;gap:20px"><div class="kpi" style="padding:0"><b>${it.generatedIn}</b><span>with the AI Factory</span></div><div class="kpi" style="padding:0"><b>${it.manualEstimate.split(' of')[0]}</b><span>typical custom engineering (unverified)</span></div></div>`
    : '<div id="th"></div><button data-act="integrate">⚡ Generate integration and run tests</button>'}
    ${ofoot('Send to Compliance', 'next', !it)}`;
  copilot($('#ai'), it ? `Done. I mapped your ${it.fields.length} order fields and all ${it.tests.length} certification tests pass, including rejecting orders for ineligible clients.` : 'Pick how your systems connect. I will read a sample of your order file, map the fields and run twelve certification tests in the sandbox.');
};
OV[3] = (err) => {
  const k = B.broker, live = k.status === 'live';
  $('#pane').innerHTML = ohead('Compliance approval', 'A compliance officer reviews the file and signs the selling agreement. The broker and the AI cannot approve.', live ? '<span class="chip ok">Approved</span>' : '<span class="chip warn">Waiting</span>') + `
    <div class="card" style="margin-top:14px"><dl class="kv"><dt>Firm</dt><dd>${esc(k.name)} · CRD ${esc(k.crd)}</dd><dt>Clients</dt><dd>${k.clients.join(', ')} in ${k.regions.join(', ')}</dd><dt>Due diligence</dt><dd>${k.diligence.filter((c) => c.ok).length}/${k.diligence.length} passed</dd><dt>Integration</dt><dd>${esc(k.method)} · ${k.integration.tests.length} tests pass</dd></dl></div>
    <div style="display:flex;gap:8px;margin-top:14px">${live ? '<span class="chip ok">✓ Approved by Ruth Okafor</span>' : '<button data-act="approve">Sign in as Ruth (Compliance) and approve</button><button class="danger" data-act="selfApprove">Broker approves itself</button>'}</div>
    ${err ? `<div class="flag" style="background:var(--badbg);color:var(--bad)">⛔ ${esc(err)}</div>` : ''}${ofoot('Go live', 'next', !live)}`;
  if (!err) copilot($('#ai'), live ? 'Approved. Your production keys are ready.' : 'Your file is complete. A compliance officer must approve it. For the demo, sign in as Ruth from Compliance.');
};
OV[4] = () => {
  const k = B.broker;
  $('#pane').innerHTML = ohead('You are live', 'Your firm can now subscribe clients to every offering that fits them.') + `
    <div class="big-ok"><div class="ring">✓</div><h2>${esc(k.name)}</h2><div class="mut">${esc(k.method)} · ${k.regions.join(', ')} · ${k.clients.join(', ')}</div></div>
    <div class="card"><label style="margin-top:0">Production API key (shown once, demo)</label><div class="mono">${esc(k.apiKey)}</div></div>
    <div style="text-align:center;margin-top:16px"><button data-act="toDesk">Open the broker desk →</button></div>`;
  copilot($('#ai'), `Welcome aboard, ${k.name}. You went from application to live in a few minutes in this demo. Open the broker desk to see the offerings and subscribe your first client.`);
};
$('#pane').addEventListener('click', async (e) => {
  const t = e.target.closest('button'); if (!t || B.busy) return;
  const f = B.form;
  try {
    if (t.dataset.pill) { if (B.broker) return; f.name = $('#b-name').value; f.crd = $('#b-crd').value; const a = f[t.dataset.pill], v = t.dataset.val; f[t.dataset.pill] = a.includes(v) ? a.filter((x) => x !== v) : [...a, v]; OV[0](); return; }
    if (t.dataset.method) { f.method = t.dataset.method; if (B.broker.integration) B.broker.integration = null; OV[2](); return; }
    switch (t.dataset.act) {
      case 'back': go(B.step - 1); break;
      case 'next': go(B.step + 1); break;
      case 'create': f.name = $('#b-name').value; f.crd = $('#b-crd').value; B.broker = (await api('POST', '/api/brokers', f, 'broker')).broker; go(1); break;
      case 'integrate': B.busy = true; await thinking($('#th'), ['Reading your sample order file…', 'Mapping fields…', 'Generating the ' + f.method + ' adapter…', 'Running 12 certification tests…']);
        B.broker = (await api('POST', `/api/brokers/${B.broker.id}/integrate`, { method: f.method }, 'broker')).broker; B.busy = false; OV[2](); break;
      case 'approve': B.broker = (await api('POST', `/api/brokers/${B.broker.id}/approve`, {}, 'compliance')).broker; OV[3](); steps(); break;
      case 'selfApprove': try { await api('POST', `/api/brokers/${B.broker.id}/approve`, {}, 'broker'); } catch (err) { OV[3](err.message); Voice.say('Refused. A broker cannot approve its own onboarding.'); } break;
      case 'toDesk': B.brokerId = B.broker.id; tab('desk'); break;
    }
  } catch (err) { B.busy = false; toast(err.message, true); }
});

(async () => { const q = new URLSearchParams(location.search); await tab(q.get('tab') === 'onboard' ? 'onboard' : 'desk'); })();
