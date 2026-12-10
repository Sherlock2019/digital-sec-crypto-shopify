// Investment Studio: template marketplace, product pipeline, approval center, partner catalog (dropshipping model),
// portal builder, subscriptions, how it works and business analytics. All data is mock; the server enforces the rules.
voiceButton($('#voiceBtn'));
const V = { view: 'marketplace', d: null, open: null, filter: 'all', mode: 'create', cat: 'All', q: '', cq: '', queue: 'legal' };
const view = $('#view');
const say = (t) => { window.__lastLine = t; Voice.say(t); };
const COLORS = ['#0f766e', '#1d4ed8', '#7c3aed', '#b45309', '#be123c', '#11282b'];
const THEMES = { wealth: 'Wealth', modern: 'Modern', classic: 'Classic' };
const SETUP = ['Choose your business model', 'Name and brand your investment portal', 'Connect investment providers', 'Request rights and add products', 'Get human compliance approval', 'Launch your portal'];
const REV = { legal: ['Jorge Alvarez', 'Securities Counsel'], compliance: ['Ruth Okafor', 'Chief Compliance Officer'], engineering: ['Dev Patel', 'Platform Engineering'], security: ['Sam Kim', 'Head of Security'] };
const refresh = async () => { V.d = await api('GET', '/api/studio', null, 'distributor'); };
const VIEWS = {};

window.addEventListener('hashchange', () => show(location.hash.slice(1)));
async function show(raw) {
  const [v, qs] = String(raw || '').split('?'); V.params = new URLSearchParams(qs || '');
  V.view = VIEWS[v] ? v : 'marketplace';  // the Studio opens on the Investment Templates marketplace (#welcome is still available)
  $$('#side [data-v]').forEach((a) => a.classList.toggle('on', a.dataset.v === V.view));
  await refresh(); PRO.apply(true); VIEWS[V.view](); if (window.afterShow) window.afterShow(); window.scrollTo(0, 0);
}
const title = (h, sub, right = '') => `<div class="title"><div style="flex:1"><h1 style="font-size:30px;margin:0">${h}</h1><div class="mut" style="margin-top:6px">${sub}</div></div>${right}</div>`;

// ---------------- template marketplace ----------------
VIEWS.marketplace = () => {
  const cats = ['All', 'Real estate', 'Bonds', 'Equity', 'Funds', 'Credit'];
  const q = V.q.toLowerCase();
  const list = TEMPLATES.filter((t) => (V.cat === 'All' || t.cat === V.cat) && (!q || (t.name + t.desc + t.tags.join()).toLowerCase().includes(q)));
  view.innerHTML = `<section class="hero2"><div><div class="k">BUILD. DISTRIBUTE. GROW.</div><h1>Launch your digital investment business.</h1>
      <p>Choose a reusable investment template or distribute a product through approved partners. Let the AI launch assistant prepare the next steps.</p>
      <label style="color:#fff;margin-top:0">Describe your investment idea</label><input id="idea" placeholder="Raise $50M for a commercial property fund" value="Raise $50M for a commercial property fund">
      <button class="go" data-act="idea">Start with AI assistant</button></div>
      <div class="tiles"><div><span>◫</span>Create investments</div><div><span>◎</span>Find distribution</div><div><span>◇</span>Connect blockchain</div><div><span>✓</span>Review and launch</div></div></section>
    <div class="title"><div style="flex:1"><h2 style="margin:0">${V.mode === 'create' ? 'Choose your investment template' : 'Choose a partner product to distribute'}</h2><div class="mut">${V.mode === 'create' ? 'Start with a configurable blueprint, not a blank page.' : 'Existing products from connected providers. Request distribution rights; the owner decides.'}</div></div>
      <button class="${V.mode === 'create' ? '' : 'ghost'}" data-mode="create">Create a product</button><button class="${V.mode === 'distribute' ? '' : 'ghost'}" data-mode="distribute">Distribute a product</button></div>
    ${V.mode === 'create' ? `<div class="pills" style="margin-bottom:10px">${cats.map((c) => `<button class="pill ${V.cat === c ? 'on' : ''}" data-cat="${c}">${c}</button>`).join('')}</div>
    <input id="tq" placeholder="Search investments" value="${esc(V.q)}" style="margin-bottom:14px" aria-label="Search templates">
    <div class="grid g3">${list.map((t) => `<div class="card tpl">${tplArt(t)}<div class="bd"><div>${t.tags.map((x) => `<span class="tag2">${x}</span>`).join('')}</div><h3 style="margin:4px 0 0">${t.name}</h3><div class="small mut">${t.desc}</div>
      <div class="small"><b>Customizable terms:</b> ${t.terms.join(', ')}</div><div class="small"><b>Required evidence:</b> ${t.evidence.join(', ')}</div><div class="small"><b>Eligibility:</b> ${t.limits}</div>
      <div style="margin-top:auto;padding-top:6px"><span class="tag2">Eligibility review required</span><span class="tag2">Sandbox</span><span class="tag2">Not approved for sale</span></div>
      <a class="btn ghost" style="justify-content:center;margin-top:8px" href="/launch?template=${t.key}">Use template</a></div></div>`).join('') || '<p class="mut">No template matches.</p>'}</div>`
    : catalogGrid()}`;
  const tq = $('#tq'); if (tq) tq.oninput = (e) => { V.q = e.target.value; const pos = e.target.selectionStart; VIEWS.marketplace(); const n = $('#tq'); n.focus(); n.setSelectionRange(pos, pos); };
  window.__lastLine = 'Welcome to the Investment Studio. Describe your idea and I will prepare a launch plan, or pick a template. You can also switch to distribute an existing product, like dropshipping.';
};

// ---------------- partner catalog ----------------
function catalogGrid() {
  const q = V.cq.toLowerCase(), f = V.filter;
  const list = V.d.catalog.filter((i) => (f === 'all' || (f === 'eligible' && i.eligible) || (f === 'mine' && i.inStore)) && (!q || (i.name + i.provider + i.assetType).toLowerCase().includes(q)));
  return `<div style="display:flex;gap:10px;margin-bottom:14px;align-items:center"><div class="pills">${[['all', 'All'], ['eligible', 'Eligible for you'], ['mine', 'In your portal']].map(([k, l]) => `<button class="pill ${f === k ? 'on' : ''}" data-filter="${k}">${l}</button>`).join('')}</div>
    <input id="cq" placeholder="Search partner products" value="${esc(V.cq)}" style="flex:1" aria-label="Search catalog"></div>
    <p class="small mut">Hypothetical products for demonstration. In production the catalog is imported from permissioned issuer feeds.</p>
    <div class="grid g3">${list.map(pcard).join('') || '<p class="mut">Nothing here yet. Connect a provider first.</p>'}</div>`;
}
function pcard(i) {
  const rightsChip = { 'not requested': '<span class="chip grey">Rights not requested</span>', requested: '<span class="chip warn">Rights requested</span>', granted: '<span class="chip ok">Rights granted</span>' }[i.rights];
  const action = i.inStore ? `<button class="sm ghost" data-rm="${i.key}">Remove from portal</button>`
    : !i.eligible ? `<button class="sm" disabled>Request distribution</button>`
    : i.rights === 'not requested' ? `<button class="sm" data-req="${i.key}">Request distribution</button>`
    : i.rights === 'requested' ? `<button class="sm ghost" data-grant="${i.key}">Owner grants rights (demo)</button>`
    : `<button class="sm" data-add="${i.key}">＋ Add to portal</button>`;
  const liq = { fund: 'Daily / weekly redemption', private_credit: 'Quarterly redemption after 12-month lock-up', real_estate: '12-month lock-up, then ATS resale', equity: 'Issuer-approved transfers only' }[i.assetType];
  const risk = { fund: 'Low: interest-rate and NAV risk', private_credit: 'Medium-high: credit losses, illiquidity', real_estate: 'Medium: valuation lag, sector risk', equity: 'High: private-company risk' }[i.assetType];
  const tpl = i.assetType === 'fund' ? (/treasur|money/i.test(i.name) ? 'govdebt' : 'multi') : { private_credit: 'credit', real_estate: 'property', equity: 'equity' }[i.assetType];
  const est = (i.size * 0.05 * i.fee) / 100 / 12; // assumption: you place 5% of the product
  return `<div class="card pcard"><div class="top"><div class="lg">${i.logo}</div><div style="flex:1;min-width:0"><b>${esc(i.name)}</b><div class="small mut">${ASSET[i.assetType]} · Issuer: ${esc(i.owner)}</div></div></div>
    <div class="small">${ASSET[i.assetType]} for ${i.investors} investors · yield ${esc(i.yield)}</div>
    <div class="small"><b>Minimum:</b> ${usd(i.minTicket)} · <b>Fees:</b> ${i.fee}% distribution fee to you</div>
    <div class="small"><b>Territories:</b> ${i.countries.join(', ')} · <b>Investors:</b> ${i.investors}</div>
    <div class="small"><b>Liquidity:</b> ${liq}</div><div class="small"><b>Risk:</b> ${risk}</div>
    <div class="small"><b>Offering documents:</b> ${i.docs.join(', ')}</div>
    <div class="small">Est. distributor revenue <span class="earn">${usd(est)}/month</span> <span class="mut">(assumes you place 5%)</span></div>
    <a class="btn ghost sm" href="/launch?template=${tpl}" style="justify-content:center">Create similar product</a>
    <div>${rightsChip} ${i.inStore ? '<span class="chip ok">In your portal</span>' : i.eligible ? '' : '<span class="chip bad">Not eligible</span>'} <span class="tag2">${i.listing}</span></div>
    ${!i.eligible ? `<div class="small mut">${i.checks.filter((c) => !c.ok).map((c) => '⛔ ' + esc(c.rule) + (c.fix ? ' → ' + esc(c.fix) : '')).join('<br>')}</div>` : ''}${action}</div>`;
}
VIEWS.catalog = () => {
  view.innerHTML = title('Partner product catalog', 'Select existing products and request distribution rights, like dropshipping: the owner fulfils, the platform settles.') + catalogGrid();
  const cq = $('#cq'); cq.oninput = (e) => { V.cq = e.target.value; const pos = e.target.selectionStart; VIEWS[V.view](); const n = $('#cq'); n.focus(); n.setSelectionRange(pos, pos); };
};

// ---------------- my products (pipeline) ----------------
VIEWS.products = () => {
  const p = V.d.pipeline;
  view.innerHTML = title('My products', 'Track drafts, reviews and launch readiness across both paths.', '<a class="btn" href="/launch">New investment</a>') + `
    <div class="small mut" style="margin-bottom:10px"><span class="chip">Live demo data</span> products you create in the launch studio · <span class="chip grey">Sample</span> illustrative pipeline items</div>
    <div class="pipe">${p.stages.map((s, si) => { const items = p.items.filter((x) => x.stage === si); return `<div class="col"><h4>${s}<span>${items.length}</span></h4>
      ${items.map((x) => `<div class="it" ${x.real ? `data-open-p="${x.id}" style="cursor:pointer"` : ''}><b>${esc(x.name)}</b>
        <div class="small mut">${ASSET[x.assetType]} · ${musd(x.amount)} · ${x.path === 'create' ? 'Create' : 'Distribute'}</div>
        <div class="small" style="margin:6px 0">${esc(x.next)}</div>
        ${x.stage === 4 && x.raisedPct != null ? `<div class="score" style="width:100%"><i style="width:${Math.min(100, x.raisedPct)}%"></i></div>` : ''}
        <div class="small mut" style="margin-top:6px">Integrations ${x.integ || 0}/5${x.blockers ? ` · <span style="color:var(--bad)">${x.blockers} issue${x.blockers > 1 ? 's' : ''}</span>` : ''}${x.version ? ` · v${x.version}` : ''}</div>
        <div style="margin-top:6px">${x.mock ? '<span class="chip grey">Sample</span>' : '<span class="chip">Live demo</span>'}</div></div>`).join('')}</div>`; }).join('')}</div>`;
  say(`You have ${p.items.length} products in the pipeline, from draft to published. One is suspended because of a reconciliation break. Click a live demo product to resume it in the launch studio.`);
};

// ---------------- approval center ----------------
const CITES = { legal: ['17 CFR 230.506(c): verified accredited investors', '17 CFR 230.903: Reg S offering conditions', 'Rule 144: resale holding period'], compliance: ['FINRA 2111: suitability', 'Bank Secrecy Act / CIP: KYC and AML', 'Rule 506(d): bad-actor disqualification'], engineering: ['Internal policy ENG-12: sandbox certification before publish', 'Internal policy ENG-7: idempotent order APIs'], security: ['Internal policy SEC-3: two-person minting, keys in HSM/MPC', 'Internal policy SEC-9: audited contract before mainnet'] };
VIEWS.approvals = () => {
  const area = V.queue, ps = V.d.products.filter((p) => p.status !== 'live');
  const stale = (p, a) => p.approvals[a] && p.approvalHash && p.approvalHash[a] && p.approvalHash[a] !== p.hash;
  view.innerHTML = title('Approval center', 'Independent review queues. Each reviewer signs one exact version; an edit invalidates the signatures. Review is separate from execution.') + `
    <div class="tabs">${Object.keys(REV).map((a) => `<button class="${V.queue === a ? 'on' : ''}" data-queue="${a}">${a[0].toUpperCase() + a.slice(1)} · ${ps.filter((p) => !p.approvals[a]).length}</button>`).join('')}</div>
    <div class="small mut" style="margin-bottom:12px">Signed in as <b>${REV[area][0]}</b>, ${REV[area][1]} (demo identity). The server checks the role on every action.</div>
    ${ps.map((p) => { const ok = p.approvals[area] && !stale(p, area); const evid = area === 'engineering' ? Object.entries(p.services || {}).map(([k, s]) => `${k}: ${s.status}`) : area === 'security' ? (p.token ? p.token.tests.map((t) => '✅ ' + t.name) : ['Token not generated yet']) : (p.docs || []).map((d) => `${d.status === 'missing' ? '⛔' : '✅'} ${d.name} (${d.status})`);
      return `<div class="card" style="margin-bottom:14px"><div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:1"><h3 style="margin:0">${esc(p.brief.name)}</h3><div class="small mut">${ASSET[p.brief.assetType]} · ${musd(p.brief.amount)} · version ${p.version} <span class="mono">#${p.hash}</span></div></div>
        <div>${Object.keys(REV).map((a) => `<span class="chip ${p.approvals[a] && !stale(p, a) ? 'ok' : 'grey'}" style="margin-left:4px">${a}${p.approvals[a] && !stale(p, a) ? ' ✓' : ''}</span>`).join('')}</div></div>
        <div class="grid g3" style="margin-top:12px"><div><b class="small">Evidence</b><div class="small" style="margin-top:4px">${evid.slice(0, 8).map(esc).join('<br>') || '<span class="mut">None yet</span>'}</div></div>
          <div><b class="small">Policy citations</b><div class="small" style="margin-top:4px">${CITES[area].map(esc).join('<br>')}</div><div class="small mut" style="margin-top:6px">Citations are illustrative; counsel confirms.</div></div>
          <div><b class="small">Comments</b><div class="small" style="margin-top:4px">${(p.comments || []).filter((c) => c.area === area).map((c) => `${c.changes ? '🔁' : '💬'} <b>${esc(c.by)}</b>: ${esc(c.text)}`).join('<br>') || '<span class="mut">No comments</span>'}</div>
            <input data-cmt="${p.id}" placeholder="Add a comment" style="margin-top:6px"></div></div>
        <div style="display:flex;gap:8px;margin-top:12px">${ok ? `<span class="chip ok">✓ Signed by ${esc(p.approvals[area])} on #${p.approvalHash ? p.approvalHash[area] : p.hash}</span>` : `<button class="sm" data-sign="${p.id}" data-hash="${p.hash}">Approve version ${p.version} as ${REV[area][0]}</button><button class="sm ghost" data-changes="${p.id}">Request changes</button>`}
          <a class="btn ghost sm" href="/launch?id=${p.id}">Open in launch studio</a></div></div>`; }).join('') || '<p class="mut">Nothing waiting for review.</p>'}`;
  say(`This is the ${area} queue. Review the evidence and the policy citations, then approve this exact version or request changes.`);
};

// ---------------- providers ----------------
VIEWS.providers = () => {
  const d = V.d;
  view.innerHTML = title('Providers', 'Like suppliers in a dropshipping app: they list products and fulfil orders. Infrastructure is run by regulated partners.') + `
    <div class="card"><table><tr><th>Provider</th><th>Type</th><th>Products</th><th>What they supply</th><th></th></tr>
    ${d.providers.map((p) => `<tr><td><b>${p.logo} ${esc(p.name)}</b></td><td>${esc(p.kind)}</td><td>${p.count}</td><td class="small">${esc(p.what)}</td><td>${p.id === 'PRV-4' ? '<span class="chip ok">Built in</span>' : p.status === 'connected' ? `<span class="chip ok">Connected</span> <button class="sm ghost" data-disconnect="${p.id}">Disconnect</button>` : `<button class="sm" data-connect="${p.id}">Connect</button>`}</td></tr>`).join('')}</table></div>
    <h3 style="margin-top:22px">Infrastructure (regulated partners, simulated)</h3>
    <div class="grid g5">${d.infra.map((x) => `<div class="card pcard"><div class="lg">${x.logo}</div><b>${x.name}</b><div class="small mut">${x.what}</div><span class="chip ok">Connected</span></div>`).join('')}</div>`;
};

// ---------------- portal builder (setup guide) ----------------
VIEWS.portal = () => {
  const d = V.d, s = d.store, st = d.steps, done = st.filter(Boolean).length;
  if (V.open == null || (V.open >= 0 && st[V.open])) V.open = st.findIndex((x) => !x); if (V.open < 0) V.open = 5;
  const body = [
    () => `<div class="grid g2">${[['create', 'Create your own product', 'For companies and asset managers', ['Select an investment template', 'Configure investment terms', 'Prepare legal documents', 'Create digital assets', 'Distribute through approved brokers'], 'A property fund raises $50M by issuing digital fund shares.'],
      ['distribute', 'Distribute existing products', 'For brokers and financial institutions', ['Browse available investment products', 'Check distribution eligibility', 'Select products for your customers', 'Create your branded portal', 'Outsource transaction processing'], 'A wealth manager distributes an existing digital Treasury fund.']]
      .map(([k, t, who, li, ex]) => `<button class="opt ${s.model === k ? 'on' : ''}" data-model="${k}"><b>${t}</b><span class="small mut">${who}</span><ul class="small" style="margin:8px 0;padding-left:18px">${li.map((x) => `<li>${x}</li>`).join('')}</ul><span class="small"><b style="display:inline">Example:</b> ${ex}</span></button>`).join('')}</div>`,
    () => `<div class="grid g2"><div><label style="margin-top:0">Portal name</label><input id="s-name" value="${esc(s.name)}"><label>Headline</label><input id="s-tag" value="${esc(s.tagline)}">
      <label>Your firm type (decides what you may distribute)</label><select id="s-firm">${Object.entries(d.firmTypes).map(([k, v]) => `<option value="${k}" ${s.firmType === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <label>Brand colour</label><div style="display:flex;gap:8px">${COLORS.map((c) => `<button class="swatch ${s.color === c ? 'on' : ''}" style="background:${c}" data-color="${c}" aria-label="Colour ${c}"></button>`).join('')}</div>
      <label>Theme</label><div class="pills">${Object.entries(THEMES).map(([k, n]) => `<button class="pill ${s.template === k ? 'on' : ''}" data-tpl="${k}">${n}</button>`).join('')}</div>
      <div style="margin-top:14px"><button data-act="brand">Save branding</button></div></div>${preview(s, d)}</div>`,
    () => `<div class="grid g3">${d.providers.filter((p) => p.id !== 'PRV-4').map((p) => `<div class="card pcard"><div class="top"><div class="lg">${p.logo}</div><div><b>${esc(p.name)}</b><div class="small mut">${esc(p.kind)} · ${p.count} products</div></div></div><div class="small">${esc(p.what)}</div>
      ${p.status === 'connected' ? '<span class="chip ok">Connected</span>' : `<button class="sm" data-connect="${p.id}">Connect</button>`}</div>`).join('')}</div>`,
    () => `<p>${d.stats.products} product${d.stats.products === 1 ? '' : 's'} in your portal. For each product: request distribution rights, the owner grants them, then add it.</p><a class="btn" href="#catalog">Open the partner catalog →</a>`,
    () => s.status === 'draft' ? `<p>A compliance officer reviews the products, the marketing text and the disclosures. Neither you nor the AI can approve it.</p><button data-act="submit" ${d.stats.products ? '' : 'disabled'}>Submit for review</button>`
      : s.status === 'pending review' ? `<p><span class="chip warn">Pending review</span></p><button data-act="approve">Sign in as Ruth (Compliance) and approve</button>` : `<p><span class="chip ok">✓ Approved by ${esc(s.approvedBy)}</span></p>`,
    () => s.status === 'live' ? `<p><span class="chip ok">● Live (sandbox)</span> Orders go to each provider for fulfilment; the platform settles money and tokens.</p><a class="btn" href="/portal" target="_blank">Open your investor portal ↗</a>` : '<p class="mut">Finish the steps above to launch.</p>',
  ];
  view.innerHTML = title('Investment portal builder', 'Your branded, customer-facing investment storefront.', s.status === 'live' ? '<a class="btn ghost" href="/portal" target="_blank">View portal ↗</a>' : '') + `
  <div class="wiz" style="grid-template-columns:minmax(0,1fr) 300px"><div class="grid">
    <div class="grid g4">${[['Products', d.stats.products], ['Investors', d.stats.investors], ['Capital raised', usd(d.stats.raised)], ['Your revenue', usd(d.stats.revenue)]].map(([a, b]) => `<div class="card kpi"><span>${a}</span><b>${b}</b></div>`).join('')}</div>
    <div class="card guide"><div style="display:flex;align-items:center;gap:12px"><div style="flex:1"><h3 style="margin:0">Setup guide</h3><div class="small mut">The AI does the paperwork; you choose; humans approve.</div></div><span class="small">${done} of 6 tasks complete</span><span class="prog"><i style="width:${(done / 6) * 100}%"></i></span></div>
      ${SETUP.map((t, i) => `<div class="gs"><div class="gh" data-open="${i}" tabindex="0"><em class="${st[i] ? 'ok' : ''}">${st[i] ? '✓' : ''}</em><b style="flex:1;${V.open === i ? '' : 'font-weight:500'}">${t}</b><span class="mut">${V.open === i ? '▴' : '▾'}</span></div>${V.open === i ? `<div class="gb">${body[i]()}</div>` : ''}</div>`).join('')}
    </div></div><aside class="card ai" id="ai"></aside></div>`;
  const lines = ['Choose your business model: create your own investment product, or distribute existing products from providers, like dropshipping.',
    'Brand your investment portal: a name, your firm type, a colour and a theme. Your firm type decides which products you may legally distribute.',
    'Connect investment providers. They list products in your catalog and fulfil each subscription. Custody, clearing and payments are already plugged in.',
    'Request distribution rights in the partner catalog. The product owner decides; then you can add the product to your portal.',
    'Submit your portal for review. A compliance officer must approve it: neither you nor I can.',
    s.status === 'live' ? 'Your portal is live in the sandbox. Open it to see what your investors see.' : 'Almost there.'];
  copilot($('#ai'), lines[V.open] || lines[5]);
};
function preview(s, d) {
  const serif = s.template === 'classic' ? 'font-family:Georgia,serif;' : '';
  const prods = d.catalog.filter((i) => i.inStore).slice(0, 3);
  return `<div><div class="small mut" style="margin-bottom:6px">Live preview</div><div class="preview"><div class="pv-h" style="background:${s.color};${serif}">${esc(s.name)}<span class="small" style="opacity:.8">Sign in</span></div>
    <div class="pv-hero" style="background:${s.template === 'modern' ? s.color + '18' : '#f8fafc'};${serif}"><b style="font-size:18px">${esc(s.tagline)}</b><div class="small mut" style="margin-top:6px">Verified investors only · tokens held by a qualified custodian</div>
    <div style="display:flex;gap:8px;margin-top:12px">${(prods.length ? prods : [{}, {}, {}]).map((p) => `<div style="flex:1;min-height:54px;border-radius:10px;background:#fff;border:1px solid #e3e9f0;padding:6px;font-size:11px">${p.name ? esc(p.name) : ''}</div>`).join('')}</div></div></div></div>`;
}

// ---------------- subscriptions ----------------
VIEWS.orders = () => {
  const d = V.d;
  view.innerHTML = title('Subscriptions', 'Orders from your portal. Each is routed to the product owner; the platform moves money and tokens. Sandbox: no real money.') + `
    <div class="card"><table><tr><th>Order</th><th>Investor</th><th>Product</th><th>Fulfilled by</th><th>Amount</th><th>Your fee</th><th>Status</th><th></th></tr>
    ${d.orders.map((o) => `<tr><td class="mono">${o.id}</td><td>${esc(o.investor)}</td><td class="small">${esc(o.product)}</td><td class="small">${esc(o.provider)}</td><td>${usd(o.amount)}</td><td>${o.status === 'rejected' ? '—' : usd(o.amount * o.fee / 100)}</td><td>${statusChip(o.status)}</td>
      <td>${['routed to provider', 'payment received', 'tokens delivered'].includes(o.status) ? `<button class="sm ghost" data-adv="${o.id}">Next step →</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="8" class="mut">No subscriptions yet. Launch your portal, then invest as a demo investor.</td></tr>'}</table></div>`;
};

// ---------------- how it works ----------------
VIEWS.how = () => {
  view.innerHTML = title('From idea to investment', 'A proposed financial infrastructure workflow, with AI assistance and independent human controls.') + workflowHTML() +
    `<h2 style="margin-top:28px">What it is, and why</h2>${explainerHTML()}
    <h2 style="margin-top:28px">The e-commerce model, translated</h2><div class="card"><table><tr><th>Online store</th><th>Digital Investment Studio</th></tr>${SHOPIFY_MAP.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>
    <p class="small mut">Unlike dropshipping goods, distributing investments needs the right authorisation, investor eligibility checks and regulatory approvals.</p></div>`;
  say('Here is how it works. You start from a template or a partner product. The AI Investment Factory prepares everything. Four independent people approve. Regulated partners run the infrastructure.');
};

// ---------------- business analytics ----------------
VIEWS.analytics = () => {
  const d = V.d, live = d.products.filter((p) => p.status === 'live');
  const funnel = [['Leads', 48], ['Signed brokers', 14], ['Active brokers', 9], ['First transaction', 6]];
  view.innerHTML = title('Business outcomes', 'Proposed pilot targets, not measured performance.') + `
    <div class="grid g4">${[['Launch preparation speed', '5×', 'faster target'], ['Broker integration cost', '−50%', 'target'], ['Compliance preparation', '−60%', 'target'], ['Products per team', '3×', 'target']].map(([a, b, c]) => `<div class="card kpi"><span>${a}</span><b>${b}</b><span>${c}</span></div>`).join('')}</div>
    <div class="grid g2" style="margin-top:16px"><div class="card"><h3>Broker funnel <span class="chip grey">Sample data</span></h3>
      ${funnel.map(([n, v]) => `<div style="display:flex;align-items:center;gap:10px;margin:8px 0"><span style="width:130px" class="small">${n}</span><div style="flex:1;background:#eef2f1;border-radius:6px"><div style="width:${(v / 48) * 100}%;background:var(--acc);height:22px;border-radius:6px"></div></div><b style="width:30px;text-align:right">${v}</b></div>`).join('')}
      <table style="margin-top:10px"><tr><th>Measure</th><th>Value</th></tr><tr><td>Cost per broker activation</td><td>$8,400</td></tr><tr><td>Lead → signed</td><td>21 days</td></tr><tr><td>Signed → first transaction</td><td>9 days</td></tr><tr><td>Products launched per quarter</td><td>7</td></tr><tr><td>Review defects found per product</td><td>2.3</td></tr></table></div>
    <div class="card"><h3>This sandbox <span class="chip">Live demo data</span></h3><table>
      <tr><td>Published products</td><td><b>${live.length}</b></td></tr><tr><td>Products in pipeline (all states)</td><td><b>${d.pipeline.items.length}</b></td></tr>
      <tr><td>Capital raised (live products)</td><td><b>${usd(live.reduce((s, p) => s + (p.raised || 0), 0))}</b></td></tr>
      <tr><td>Active brokers</td><td><b>${d.brokers.filter((b) => b.status === 'live').length}</b> of ${d.brokers.length}</td></tr>
      <tr><td>Portal subscriptions</td><td><b>${d.portalOrders}</b></td></tr></table></div></div>
    <div class="card" style="margin-top:16px"><h3>Measure the actual bottlenecks</h3><table><tr><th>Business goal</th><th>AI capability</th><th>Measure</th></tr>
      ${[['Launch investments', 'Investment factory', 'Time to market'], ['Activate more brokers', 'Integration factory', 'Time from contract to revenue'], ['Lower compliance effort', 'Regulatory copilot', 'Review hours and defects'], ['Expand distribution', 'Distribution assistant', 'Capital raised and active brokers'], ['Reduce operations costs', 'Financial operations agent', 'Cost per transaction']].map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
};

// ---------------- actions ----------------
view.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.closest('[data-open]')) e.target.click(); if (e.key === 'Enter' && e.target.dataset.cmt) comment(e.target); if (e.key === 'Enter' && e.target.id === 'idea') $('[data-act="idea"]').click(); });
async function comment(el, changes) {
  const text = el.value.trim() || (changes ? 'Please address the open items before I can approve.' : ''); if (!text) return;
  await api('POST', `/api/products/${el.dataset.cmt}/comment`, { area: V.queue, text, changes: !!changes }, V.queue); await show('approvals');
}
view.addEventListener('click', async (e) => {
  const t = e.target.closest('button,[data-open],[data-open-p]'); if (!t) return;
  const ds = t.dataset, post = (p, b, role = 'distributor') => api('POST', p, b, role);
  const again = () => VIEWS[V.view]();
  try {
    if (ds.openP) { location.href = '/launch?id=' + ds.openP; return; }
    if (ds.open != null) { V.open = V.open === +ds.open ? -1 : +ds.open; VIEWS.portal(); return; }
    if (ds.act === 'idea') { location.href = '/launch?idea=' + encodeURIComponent($('#idea').value); return; }
    if (ds.mode) { V.mode = ds.mode; again(); say(ds.mode === 'distribute' ? 'Distribute mode: browse existing products from connected providers and request distribution rights.' : 'Create mode: pick a template.'); return; }
    if (ds.cat) { V.cat = ds.cat; again(); return; }
    if (ds.filter) { V.filter = ds.filter; again(); return; }
    if (ds.queue) { V.queue = ds.queue; again(); return; }
    if (ds.sign) { await api('POST', `/api/products/${ds.sign}/approve`, { area: V.queue, hash: ds.hash }, V.queue); await show('approvals'); say(`Approved by ${REV[V.queue][0]} and logged with the version hash.`); return; }
    if (ds.changes) { await comment($(`[data-cmt="${ds.changes}"]`), true); return; }
    if (ds.model) { V.d = await post('/api/store', { model: ds.model }); V.open = null; again(); if (ds.model === 'create') say('Create your own product: use the launch studio, then come back here to brand your portal.'); return; }
    if (ds.color || ds.tpl) { V.d = await post('/api/store', { color: ds.color, template: ds.tpl, name: $('#s-name').value, tagline: $('#s-tag').value }); again(); return; }
    if (ds.act === 'brand') { V.d = await post('/api/store', { name: $('#s-name').value, tagline: $('#s-tag').value, firmType: $('#s-firm').value, brand: true }); V.open = null; again(); return; }
    if (ds.connect || ds.disconnect) {
      t.disabled = true; t.textContent = 'Testing feed and order routing…'; await sleep(1000);
      V.d = await post(`/api/providers/${ds.connect || ds.disconnect}/connect`, { disconnect: !!ds.disconnect });
      if (V.view === 'portal') V.open = null; again(); if (ds.connect) say('Connected. Their products are now in your catalog.'); return;
    }
    if (ds.req) { V.d = await post('/api/catalog/request', { key: ds.req }); again(); say('Request sent to the product owner. They decide whether to grant distribution rights.'); return; }
    if (ds.grant) { V.d = await post('/api/catalog/grant', { key: ds.grant }, 'provider'); again(); say('The owner granted distribution rights. You can add it to your portal.'); return; }
    if (ds.add || ds.rm) { V.d = await post('/api/catalog/add', { key: ds.add || ds.rm, remove: !!ds.rm }); again(); if (ds.add) say('Added to your portal.'); return; }
    if (ds.adv) { V.d = await post(`/api/portal-orders/${ds.adv}/advance`, {}); again(); return; }
    if (ds.act === 'submit') { V.d = await post('/api/store/submit', {}); again(); say('Submitted. Compliance will review it.'); return; }
    if (ds.act === 'approve') { V.d = await post('/api/store/approve', {}, 'compliance'); V.open = null; again(); return; }
  } catch (err) { toast(err.message, true); Voice.say(err.message.replace(/\(.*?\)/g, '')); await refresh(); again(); }
});
// first render happens at the end of studio-ai.js, once every view is registered
