// Studio home: welcome page + setup guide wizard that creates the first digital product from a store template.
// 4 steps: template line → product details → storefront look → review & create (POST /api/products + /api/store).
const W = { step: 0, tpl: null, b: null, store: null, done: JSON.parse(localStorage.getItem('ss-welcome') || 'null') };
const WSTEPS = [['Choose a store template', 'Start from a ready-made investment template, like a store theme.'], ['Add your product details', 'Name, capital target, who can invest and where.'], ['Style your storefront', 'Store name, brand colour and theme for your investor portal.'], ['Review and create', 'Create the product as a draft. Nothing goes live without human approvals.']];
const WCOUNTRIES = ['US', 'GB', 'SG', 'AE', 'HK', 'DE'];
const INVESTORS_LBL = { accredited: 'Accredited investors', institutional: 'Institutions only', retail: 'Retail (needs a registered offering)' };

function wPick(key) {
  const t = TEMPLATES.find((x) => x.key === key) || TEMPLATES[0];
  W.tpl = t; W.b = { ...JSON.parse(JSON.stringify(t.brief)), name: W.b && W.b.touched ? W.b.name : 'My ' + t.name, template: t.key };
}

VIEWS.welcome = () => {
  if (!W.tpl) wPick('property');
  if (!W.store) W.store = { name: V.d.store.name, color: V.d.store.color, template: V.d.store.template };
  const doneN = W.done ? 4 : W.step, hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const live = V.d.store.status === 'live';
  const cat = V.d.catalog, kinds = [['fund', 'Treasury & money funds'], ['private_credit', 'Private credit notes'], ['real_estate', 'Real estate funds'], ['platform', 'Products from your Factory']];
  view.innerHTML = `
  <div class="wel-top"><span class="lock"><i style="background:${live ? '#16a34a' : '#dc2626'}"></i>${live ? 'Storefront live' : 'Investing locked'}</span>${live ? '' : '<a class="pillbtn" href="#portal">Finish setup</a>'}</div>
  <div class="wel-center">
    <div class="tour-auto"><button data-tour-start data-tour-auto>▶ Full auto tour<small>Sit back: it plays all ${TOUR.length} steps by itself · pause any time</small></button></div>
    <div class="tour-cta"><button data-tour-start>🎓 Start the guided tutorial<small>${TOUR.length} steps · Discover, Create, Distribute, Manage stores, Operate · with voice</small></button><a class="ws" href="#command">📈 Wall Street console<small>Command Center: KPIs, charts, AI actions</small></a></div>
    <h1>Welcome to your Investment Studio<br>Let’s set up <a href="#portal" class="u">${esc(W.store.name)}</a></h1>
    <form class="ask" id="w-ask"><textarea id="w-idea" rows="2" placeholder="${greet}! Describe your first product… e.g. Raise $50M for a US Treasury fund for accredited investors in the US and Singapore"></textarea>
      <div class="ask-b"><span class="ai-dot" title="AI product designer">✦</span><span style="flex:1"></span><button type="button" class="ib" data-wrecent title="Example ideas">↺ Examples</button><span class="vsep"></span><button type="button" class="ib" data-wmic title="Speak your idea" aria-label="Speak your idea">🎙</button><button class="ib go" title="Start the wizard" aria-label="Start the wizard">↑</button></div>
      <div id="w-recent"></div></form>
    <h3 class="wl">Discover digital securities to sell</h3>
    <div class="fan">${kinds.map(([k, n], i) => { const its = cat.filter((x) => (k === 'platform' ? x.providerId === 'PRV-4' : x.assetType === k && x.providerId !== 'PRV-4')); return `<button class="fc" data-wimport="${k}" style="--r:${[-4, 2, -2, 3][i]}deg"><div class="im" style="background:${artFor(its[0] || { assetType: k }).bg}">${tplArt(artFor(its[0] || { assetType: k }))}</div><span>View ${esc(n.toLowerCase())} <small class="mut">· ${its.length}</small></span></button>`; }).join('')}
      <button class="fc" data-wimport="all" style="--r:3deg"><div class="im all">🛍<small>${cat.length} securities</small></div><span>All products</span></button></div>
    <h3 class="wl">Or create your own product from a template</h3>
    <div class="fan">${TEMPLATES.map((t, i) => `<button class="fc" data-wopen="${t.key}" style="--r:${[-4, 2, -2, 3, -3, 2][i]}deg"><div class="im" style="background:${t.bg}">${tplArt(t)}</div><span>${esc(t.name)}</span></button>`).join('')}</div>
    <h3 class="wl">Other ways to start</h3>
    <div class="grid g3 wother">
      <div class="card"><b>Learn the dropshipping basics</b><span class="mut">See how to sell partner securities: the provider issues, settles and holds.</span><a class="pillbtn ghost" href="#how">▷ How it works</a></div>
      <div class="card"><b>Find your best opportunity</b><span class="mut">The AI ranks six product ideas by demand, partners and revenue.</span><a class="pillbtn ghost" href="#radar">Open Opportunity Radar</a></div>
      <div class="card"><b>Digitize your own security</b><span class="mut">Bring an existing fund, note or share register into the full factory.</span><a class="pillbtn ghost" href="/launch">Open the Factory</a></div>
      <div class="card"><b>See your business at a glance</b><span class="mut">Charts, KPIs and the AI’s top three recommendations.</span><a class="pillbtn ghost" href="#command">Command Center</a></div>
      <div class="card"><b>Style your storefront</b><span class="mut">Brand colour, theme and the investor-facing home page.</span><a class="pillbtn ghost" href="/portal" target="_blank">Preview storefront ↗</a></div>
      <div class="card"><b>Test your numbers</b><span class="mut">Fees, volume and costs: baseline, optimistic and pessimistic.</span><a class="pillbtn ghost" href="#simulator">Profitability Simulator</a></div>
    </div>
  </div>
  ${W.imp ? importModal() : ''}
  ${W.open ? `<div class="wmodal" data-wclose><div class="wel" role="dialog" aria-label="Create your first product">
    <div class="card guide"><button class="sm ghost wx" data-wclose aria-label="Close">✕</button>
      <div class="gh"><div style="flex:1"><h2 style="margin:0">Setup guide: create your first product</h2><div class="small mut">${doneN} of 4 steps completed</div></div><div class="gbar"><i style="width:${doneN * 25}%"></i></div></div>
      ${W.done ? doneCard() : WSTEPS.map(([h, s], i) => `<div class="gstep ${i === W.step ? 'on' : ''} ${i < W.step ? 'ok' : ''}">
        <button class="gs-h" data-wstep="${i}" ${i > W.step ? 'disabled' : ''}><span class="dot">${i < W.step ? '✓' : i + 1}</span><span><b>${h}</b><small>${s}</small></span></button>
        ${i === W.step ? `<div class="gs-b">${[stepTpl, stepDetails, stepStore, stepReview][i]()}</div>` : ''}</div>`).join('')}
    </div>
    <aside class="card wprev"><div class="small mut" style="margin-bottom:8px">Live preview · your storefront card</div><div id="wprev">${preview()}</div>
      <div class="small mut" style="margin-top:12px">This is how investors will see the product once it is approved and published.</div></aside>
  </div></div>` : ''}`;
  const line = W.imp ? 'Choose a provider to import digital securities. Connecting tests the catalog feed and order routing in the sandbox.' : W.open ? (W.done ? `Your first product, ${W.done.name}, is created. Continue in the Investment Factory to add documents and approvals.` : `Step ${W.step + 1}: ${WSTEPS[W.step][0]}.`) : 'Welcome to your Investment Studio. Describe your first product, discover securities to sell, or start from a template.';
  if (line !== W.said) { W.said = line; say(line); }
};

// catalog item → template art (same mapping as the storefront)
function artFor(i) {
  const k = i.assetType === 'fund' ? (/money/i.test(i.name || '') ? 'multi' : 'govdebt') : { private_credit: 'credit', real_estate: 'property', equity: 'equity' }[i.assetType] || 'multi';
  return TEMPLATES.find((t) => t.key === k) || TEMPLATES[0];
}
// "Choose a provider to import products": providers (= dropshipping suppliers) with their securities as thumbnails
function importModal() {
  const want = (i) => W.imp === 'all' || (W.imp === 'platform' ? i.providerId === 'PRV-4' : i.assetType === W.imp);
  const pvs = V.d.providers.filter((p) => p.items.some(want) || (W.imp === 'platform' && p.id === 'PRV-4') || W.imp === 'all');
  return `<div class="wmodal" data-wclose><div class="imp" role="dialog" aria-label="Choose a provider to import digital securities">
    <div class="imp-h"><h2>Choose a provider to import digital securities</h2><button class="xbtn" data-wclose aria-label="Close">✕</button></div>
    ${pvs.map((p) => { const its = V.d.catalog.filter((i) => i.providerId === p.id), on = p.status === 'connected';
      return `<div class="imp-p"><div class="imp-r"><span class="lg">${p.logo}</span><div style="flex:1"><b>${esc(p.name)}</b><div class="small mut">${esc(p.kind)} · ${esc(p.what)} · ${its.length} product${its.length === 1 ? '' : 's'}</div></div>
        ${on ? '<span class="chip ok">✓ Connected</span>' : `<button class="sm ghost" data-wconnect="${p.id}">⤓ Connect</button>`}</div>
        <div class="imp-g">${its.slice(0, 4).map((i) => `<a class="th" href="#catalog" title="${esc(i.name)}"><div class="im" style="background:${artFor(i).bg}">${tplArt(artFor(i))}</div><span>${esc(i.name)}</span><small>${esc(i.yield.split(' (')[0])} · min ${usd(i.minTicket)}</small></a>`).join('') || '<div class="small mut" style="padding:12px">No live products yet. Launch one in the Factory and it appears here.</div>'}
          <a class="th more" href="#catalog"><span>+ more like these</span></a></div></div>`; }).join('')}
    <div class="small mut" style="margin-top:6px">Sandbox providers with fictional products. Connecting tests the feed, order routing and settlement in the sandbox; you still request distribution rights per product, and Compliance approves your storefront. Find more in the <a href="#providers">Distribution Partners</a> directory.</div>
  </div></div>`;
}

const stepTpl = () => `<div class="tline">${TEMPLATES.map((t) => `<button class="tl ${W.tpl.key === t.key ? 'on' : ''}" data-wtpl="${t.key}"><div class="im" style="background:${t.bg}">${tplArt(t)}</div><b>${esc(t.name)}</b><span class="small mut">${esc(t.desc)}</span><span class="chip grey">${esc(t.cat)}</span></button>`).join('')}</div>
  <div class="small mut" style="margin:10px 0">Includes terms (${W.tpl.terms.join(', ')}), an evidence checklist (${W.tpl.evidence.join(', ')}) and limits: ${esc(W.tpl.limits)}.</div>
  <button data-wnext>Use “${esc(W.tpl.name)}” template →</button>`;

const stepDetails = () => `<div class="wform"><label>Product name<input id="w-name" value="${esc(W.b.name)}" maxlength="120"></label>
  <label>Capital target (USD)<input id="w-amount" type="number" min="100000" step="100000" value="${W.b.amount}"></label>
  <label>Who can invest<select id="w-inv">${Object.entries(INVESTORS_LBL).map(([k, n]) => `<option value="${k}" ${W.b.investors === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <div><div class="lbl">Where (jurisdictions)</div><div class="wc">${WCOUNTRIES.map((c) => `<label class="pill ${W.b.countries.includes(c) ? 'on' : ''}"><input type="checkbox" data-wc="${c}" ${W.b.countries.includes(c) ? 'checked' : ''}> ${c}</label>`).join('')}</div></div></div>
  <div id="w-err" class="small" style="color:#b91c1c;min-height:18px"></div><button class="ghost" data-wback>← Back</button> <button data-wnext>Continue →</button>`;

const stepStore = () => `<div class="wform"><label>Storefront name<input id="w-store" value="${esc(W.store.name)}" maxlength="60"></label>
  <div><div class="lbl">Brand colour</div><div class="wc">${COLORS.map((c) => `<button class="sw ${W.store.color === c ? 'on' : ''}" data-wcol="${c}" style="background:${c}" aria-label="colour ${c}"></button>`).join('')}</div></div>
  <div><div class="lbl">Theme</div><div class="wc">${Object.entries(THEMES).map(([k, n]) => `<button class="pill ${W.store.template === k ? 'on' : ''}" data-wtheme="${k}">${n}</button>`).join('')}</div></div></div>
  <button class="ghost" data-wback>← Back</button> <button data-wnext>Continue →</button>`;

const stepReview = () => `<table class="wrev"><tr><td>Template</td><td>${esc(W.tpl.name)}</td></tr><tr><td>Product</td><td><b>${esc(W.b.name)}</b></td></tr><tr><td>Capital target</td><td>${usd(W.b.amount)}</td></tr>
  <tr><td>Investors</td><td>${INVESTORS_LBL[W.b.investors]} · ${W.b.countries.join(', ')}</td></tr><tr><td>Storefront</td><td>${esc(W.store.name)} · ${THEMES[W.store.template]} theme</td></tr></table>
  <div class="small mut" style="margin:10px 0">The product is created as a <b>draft, version 1</b>. Legal, Compliance, Engineering and Security must each approve before it can launch.</div>
  <button class="ghost" data-wback>← Back</button> <button data-wcreate>Create my first product</button>`;

function doneCard() {
  const d = W.done;
  return `<div class="wdone"><div class="big">🎉</div><h3>${esc(d.name)} is created</h3><p class="mut">Draft · version 1 · ${esc(d.id)}. Next: upload documents, generate the token, connect services and get the four approvals.</p>
    <div class="grid g3"><a class="card wexp" href="/launch?id=${encodeURIComponent(d.id)}"><b>🏭 Continue in the Factory</b><span class="small mut">Documents, token, services, approvals</span></a>
      <a class="card wexp" href="#products"><b>▤ See it in My Products</b><span class="small mut">Pipeline: Draft → Published</span></a>
      <a class="card wexp" href="/portal" target="_blank"><b>🎨 Preview storefront ↗</b><span class="small mut">Your branded investor portal</span></a></div>
    <button class="ghost sm" data-wrestart style="margin-top:12px">Start another product</button></div>`;
}

function preview() {
  const s = W.store, t = W.tpl, serif = s.template === 'classic' ? 'font-family:Georgia,serif;' : '';
  return `<div class="wpv"><div class="wpv-h" style="background:${s.color};${serif}">${esc(s.name)}</div><div class="im" style="background:${t.bg}">${tplArt(t)}<span class="tag">Draft</span></div>
    <div style="padding:12px"><b style="${serif}">${esc(W.b.name || 'Untitled product')}</b><div class="small mut">${esc(t.cat)} · ${INVESTORS_LBL[W.b.investors].split(' (')[0]}</div>
    <div style="margin-top:6px;font-weight:600">Target ${musd(+W.b.amount || 0)}</div><div class="small mut">${W.b.countries.join(' · ') || 'No jurisdiction yet'}</div>
    <div class="wpv-btn" style="background:${s.color}">View investment</div></div></div>`;
}
const repaint = () => { const p = $('#wprev'); if (p) p.innerHTML = preview(); };

function readDetails() {
  if (!$('#w-name')) return;
  W.b.name = $('#w-name').value; W.b.touched = true; W.b.amount = +$('#w-amount').value; W.b.investors = $('#w-inv').value;
}
function detailErrors() {
  if (!W.b.name.trim()) return 'Please give your product a name.';
  if (!(W.b.amount >= 1e5 && W.b.amount <= 5e9)) return 'Capital target must be between $100,000 and $5,000,000,000.';
  if (!W.b.countries.length) return 'Pick at least one jurisdiction.';
  return '';
}

const IDEAS = ['Raise $50M for a US Treasury fund for accredited investors in the US and Singapore', 'Tokenize our $30M multifamily property fund for accredited investors', 'Issue a $45M corporate bond for institutions in the US and UAE'];
// typed or spoken idea → AI parses it (parseIdea, deterministic) → wizard opens at "details", prefilled
function startFromIdea(text) {
  const p = parseIdea(text); wPick(p.tpl || 'property');
  Object.assign(W.b, p.b, { touched: true });
  const cs = [[/\bus\b|united states|america/i, 'US'], [/\buk\b|britain|united kingdom|london/i, 'GB'], [/singapore/i, 'SG'], [/\buae\b|emirates|dubai/i, 'AE'], [/hong kong/i, 'HK'], [/germany|europe/i, 'DE']].filter(([r]) => r.test(text)).map(([, c]) => c);
  if (cs.length) W.b.countries = cs;
  W.b.name = 'My ' + W.tpl.name;
  W.open = true; W.step = 1; W.done = null; localStorage.removeItem('ss-welcome'); VIEWS.welcome();
  toast(`AI picked the “${W.tpl.name}” template and filled in the details. Check them.`);
}
function listen() {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) return toast('Voice input is not supported in this browser. Type your idea instead.', true);
  const r = new R(); r.lang = 'en-GB'; r.interimResults = false;
  r.onresult = (ev) => { $('#w-idea').value = ev.results[0][0].transcript; };
  r.onerror = () => toast('Could not hear you. Type your idea instead.', true);
  r.start(); toast('Listening… describe your product');
}
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'w-ask') return; e.preventDefault();
  const text = $('#w-idea').value.trim(); if (!text) { $('#w-idea').focus(); return toast('Describe your product first, or pick a template below', true); }
  startFromIdea(text);
});
document.addEventListener('keydown', (e) => { if (e.target.id === 'w-idea' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#w-ask').requestSubmit(); } if (e.key === 'Escape' && V.view === 'welcome' && (W.open || W.imp)) { W.open = false; W.imp = null; VIEWS.welcome(); } });
document.addEventListener('input', (e) => {
  if (V.view !== 'welcome') return;
  if (e.target.id === 'w-store') W.store.name = e.target.value || 'My storefront';
  else if (e.target.dataset.wc) { const c = e.target.dataset.wc; W.b.countries = e.target.checked ? [...W.b.countries, c] : W.b.countries.filter((x) => x !== c); e.target.closest('label').classList.toggle('on', e.target.checked); }
  else readDetails();
  repaint();
});
document.addEventListener('click', async (e) => {
  if (V.view !== 'welcome') return;
  const t = e.target.closest('[data-wtpl],[data-wnext],[data-wback],[data-wstep],[data-wcol],[data-wtheme],[data-wcreate],[data-wrestart],[data-wopen],[data-wimport],[data-wconnect],[data-wclose],[data-wrecent],[data-wmic],[data-widea]'); if (!t) return;
  try {
    if ('wclose' in t.dataset) { if (e.target !== t && !e.target.closest('.xbtn,.wx')) return; W.open = false; W.imp = null; VIEWS.welcome(); return; }
    if (t.dataset.wopen) { wPick(t.dataset.wopen); W.open = true; W.step = W.done ? W.step : 1; if (W.done) { W.done = null; localStorage.removeItem('ss-welcome'); } VIEWS.welcome(); return; }
    if (t.dataset.wimport) { W.imp = t.dataset.wimport; VIEWS.welcome(); return; }
    if (t.dataset.wconnect) { await api('POST', `/api/providers/${t.dataset.wconnect}/connect`, {}, 'distributor'); await refresh(); toast('Provider connected (sandbox): catalog feed, order routing and settlement tested'); VIEWS.welcome(); return; }
    if ('wrecent' in t.dataset) { $('#w-recent').innerHTML = IDEAS.map((x) => `<button type="button" class="pill" data-widea="${esc(x)}">${esc(x)}</button>`).join(''); return; }
    if (t.dataset.widea) { $('#w-idea').value = t.dataset.widea; $('#w-idea').focus(); return; }
    if ('wmic' in t.dataset) { listen(); return; }
    if (t.dataset.wtpl) { wPick(t.dataset.wtpl); VIEWS.welcome(); return; }
    if (t.dataset.wcol) { W.store.color = t.dataset.wcol; VIEWS.welcome(); return; }
    if (t.dataset.wtheme) { W.store.template = t.dataset.wtheme; VIEWS.welcome(); return; }
    if (t.dataset.wstep) { W.step = +t.dataset.wstep; VIEWS.welcome(); return; }
    if ('wback' in t.dataset) { readDetails(); W.step--; VIEWS.welcome(); return; }
    if ('wnext' in t.dataset) {
      if (W.step === 1) { readDetails(); const err = detailErrors(); if (err) { $('#w-err').textContent = err; Voice.say(err); return; } }
      W.step++; VIEWS.welcome(); return;
    }
    if ('wrestart' in t.dataset) { W.done = null; W.step = 0; W.b = null; wPick('property'); localStorage.removeItem('ss-welcome'); VIEWS.welcome(); return; }
    if ('wcreate' in t.dataset) {
      t.disabled = true; t.textContent = 'Creating…';
      const { name, amount, assetType, investors, countries, template } = W.b;
      const r = await api('POST', '/api/products', { name, amount, assetType, investors, countries, template, objective: `Created from the ${W.tpl.name} template in the welcome wizard` }, 'issuer');
      await api('POST', '/api/store', { name: W.store.name, color: W.store.color, template: W.store.template }, 'distributor');
      const p = r.product || r;
      W.done = { id: p.id, name: p.brief ? p.brief.name : name }; localStorage.setItem('ss-welcome', JSON.stringify(W.done));
      toast('Draft created: ' + W.done.name); await refresh(); VIEWS.welcome();
    }
  } catch (err) { toast(err.message, true); const b = $('[data-wcreate]'); if (b) { b.disabled = false; b.textContent = 'Create my first product'; } }
});
