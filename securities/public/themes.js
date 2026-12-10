// Customer stores (one storefront UI per customer), Online storefront › Themes, and the new-store onboarding wizard.
// All customers, products and orders are SAMPLE data. Themes are our own designs rendered from STORE_THEMES (app.js).
const portalURL = (sid, theme) => `/portal?store=${encodeURIComponent(sid)}${theme ? '&theme=' + theme : ''}`;
const STATUS_CHIP = { live: '<span class="chip ok">● Live</span>', 'pending review': '<span class="chip warn">Pending compliance review</span>', draft: '<span class="chip grey">Draft · not launched</span>' };
const artOf = (i) => { const k = i.assetType === 'fund' ? (/money/i.test(i.name) ? 'multi' : 'govdebt') : { private_credit: 'credit', real_estate: 'property', equity: 'equity' }[i.assetType] || 'multi'; return TEMPLATES.find((t) => t.key === k); };

// small HTML rendering of a storefront home page in a given theme (used for thumbnails and the wizard preview)
function miniStore({ theme, color, name, tagline, items = [] }) {
  const th = STORE_THEMES[theme] || STORE_THEMES.wealth, f = th.font ? `font-family:${th.font};` : '';
  const its = (items.length ? items : TEMPLATES.slice(0, 4).map((t) => ({ name: t.name, assetType: t.brief.assetType, sample: true }))).slice(0, 4);
  return `<div class="ms ${th.dark ? 'dark' : ''}"><div class="ms-h" style="${f}"><b>${esc(name || 'Your store')}</b><span>Home · Investments · About</span></div>
    <div class="ms-hero">${themeHero(color, th.hero)}<div style="${f}">${esc(tagline || 'Digital investments for our clients')}<i style="border-color:#fff">Browse</i></div></div>
    <div class="ms-t" style="${f}">Featured investments</div><div class="ms-g">${its.map((i) => `<div><div class="im">${tplArt(artOf(i))}</div><span>${esc(i.name)}</span></div>`).join('')}</div></div>`;
}

// ---------------- Customer stores ----------------
VIEWS.customers = () => {
  const ts = V.d.tenants;
  view.innerHTML = title('Customer stores', 'Every customer gets its own branded storefront on the platform: own theme, brand, providers, products and orders. Sample customers.', '<a class="btn" href="#onboard">＋ New customer store</a>') + `
    <div class="grid g2">${ts.map((t) => `<div class="card cst ${t.active ? 'on' : ''}"><div class="cst-p">${miniStore({ theme: t.template, color: t.color, name: t.name, items: V.d.catalog.filter((i) => (t.active ? i.inStore : false)) })}</div>
      <div style="display:flex;gap:10px;align-items:center;margin-top:12px"><span class="lg2" style="background:${t.color}">${esc(t.name[0])}</span><div style="flex:1"><b>${esc(t.name)}</b><div class="small mut">${esc(t.domain)} · ${esc(V.d.firmTypes[t.firmType])} · ${(STORE_THEMES[t.template] || {}).name} theme · ${t.products} products</div></div>${STATUS_CHIP[t.status] || ''}</div>
      <div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap">${t.active ? '<span class="chip">Open in Studio</span>' : `<button class="sm" data-tswitch="${t.id}">Manage this store</button>`}<a class="btn ghost sm" href="${portalURL(t.id)}" target="_blank">View storefront ↗</a>${t.active ? '<a class="btn ghost sm" href="#themes">Edit theme</a>' : ''}</div></div>`).join('')}</div>`;
  say(`You have ${ts.length} customer stores. Each one has its own storefront. Open one, or create a new customer store with the wizard.`);
};

// ---------------- Online storefront › Themes ----------------
VIEWS.themes = () => {
  const s = V.d.store, th = STORE_THEMES[s.template], q = V.tq || '', picks = V.tpicks || [];
  const pill = s.status === 'live' ? `<span class="tp-pill">● Live for verified investors</span>` : s.status === 'pending review' ? `<span class="tp-pill">⏳ Waiting for compliance approval</span>` : `<a class="tp-pill" href="#portal">▤ Submit for compliance approval to launch store ›</a>`;
  const card = (k, extra = '') => { const t = STORE_THEMES[k], had = s.themes.some((x) => x.key === k), pk = picks.find((p) => p.key === k);
    return `<div class="thc">${pk ? `<span class="chip ai">✦ AI pick · ${pk.score}% match</span>` : ''}<div class="thc-p" data-tdemo="${k}">${miniStore({ theme: k, color: s.color, name: s.name, tagline: pk ? pk.tagline : s.tagline, items: V.d.catalog.filter((i) => i.inStore) })}</div>
      <div class="thc-f"><div style="flex:1"><b>${t.name}</b><div class="small mut">${esc(t.desc)}</div></div>${had ? '<span class="chip grey">In library</span>' : `<button class="sm ghost" data-tadd="${k}">Add</button>`}</div>${extra}</div>`; };
  view.innerHTML = title('Online storefront', `${esc(s.name)} · themes and design of this customer’s investor storefront.`, `<a class="btn ghost" href="${portalURL(s.id)}" target="_blank">Preview store ↗</a>`) + `
    <div class="tp-cur"><iframe src="${portalURL(s.id)}&embed=1" title="Current storefront" tabindex="-1" loading="lazy"></iframe>
      <div class="tp-ov"><div><div class="tp-d">${esc(s.domain)}</div><div class="small">${th.name} · ${STATUS_CHIP[s.status] ? s.status : ''}</div></div>${pill}<div><a class="btn sm" style="background:#fff;color:#14243a;border-color:#fff" href="#portal">Edit theme</a></div></div></div>
    <div class="sec-h"><h2>Theme library</h2></div>
    <div class="card" style="padding:6px 16px">${s.themes.map((x) => `<div class="tl-row"><div class="tl-th">${miniStore({ theme: x.key, color: s.color, name: s.name, tagline: s.tagline })}</div><div style="flex:1"><b>${STORE_THEMES[x.key].name}</b> ${x.live ? '<span class="chip ok">Current theme</span>' : '<span class="chip grey">Draft</span>'}<div class="small mut">Added ${esc(new Date(x.added).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }))}</div></div>
      <a class="btn ghost sm" href="${portalURL(s.id, x.key)}" target="_blank">Preview</a>${x.live ? '' : ` <button class="sm" data-tpub="${x.key}">Publish</button> <button class="sm ghost" data-trm="${x.key}">Remove</button>`}</div>`).join('')}</div>
    <div class="sec-h"><h2>Discover themes</h2></div>
    <div class="card"><b>Design your store in seconds <span style="color:#7c3aed">✦</span></b><div class="small mut">Describe the business: the AI ranks the themes by match and writes a headline. Deterministic demo, no data leaves the page.</div>
      <form id="tgen" style="display:flex;gap:8px;margin-top:10px"><input id="tq" placeholder="e.g. regional bank selling treasury funds to retired savers" value="${esc(q)}" style="flex:1"><button>Generate themes</button></form></div>
    <div class="grid g3" style="margin-top:14px">${(picks.length ? [...picks.map((p) => p.key), ...Object.keys(STORE_THEMES).filter((k) => !picks.some((p) => p.key === k))] : Object.keys(STORE_THEMES)).map((k) => card(k)).join('')}</div>
    ${V.tdemo ? themeDemo(V.tdemo) : ''}`;
  say(V.tdemo ? `${STORE_THEMES[V.tdemo].name} theme preview, with ${s.name}'s brand and products.` : `${s.name}'s storefront uses the ${th.name} theme. Add a theme to the library, preview it with your products, then publish it.`);
};
function themeDemo(k) {
  const s = V.d.store, t = STORE_THEMES[k], had = s.themes.some((x) => x.key === k);
  return `<div class="wmodal" data-tclose><div class="tdemo"><iframe src="${portalURL(s.id, k)}&embed=1" title="${t.name} theme demo"></iframe>
    <div class="tdemo-b"><b>${t.name}</b><span class="mut">Included · ${esc(t.desc)}</span><span style="flex:1"></span><a class="btn ghost" href="${portalURL(s.id, k)}" target="_blank">View demo ↗</a>${had ? '<span class="chip grey">In library</span>' : `<button data-tadd="${k}">Add new copy</button>`}<button class="ghost xbtn" data-tclose aria-label="Close">✕</button></div></div></div>`;
}
function aiThemes(text) { // deterministic: tag overlap + firm-type bonus → top 3 with a headline
  const w = text.toLowerCase(), firm = V.d.store.firmType;
  return Object.entries(STORE_THEMES).map(([key, t]) => {
    const hits = t.tags.filter((g) => w.includes(g)).length + ((firm === 'bank' && key === 'classic') || (firm === 'broker-dealer' && key === 'modern') || (firm === 'ria' && key === 'wealth') ? 0.5 : 0);
    return { key, score: Math.min(97, Math.round(55 + hits * 14)), tagline: headline(w) };
  }).sort((a, b) => b.score - a.score).slice(0, 3);
}
const headline = (w) => /treasur|cash|saver|retire/.test(w) ? 'Put your cash to work in digital Treasury funds' : /real estate|property|land/.test(w) ? 'Own a share of income-producing real estate' : /credit|loan|income/.test(w) ? 'Private credit income, settled digitally' : /young|app|retail|broker/.test(w) ? 'Invest beyond stocks, from your phone' : 'Digital investments, chosen for our clients';

// ---------------- New customer store wizard ----------------
const OB_STEPS = [['Your business', 'Who the store is for'], ['Choose a theme', 'Ready-made store design'], ['Brand it', 'Colour, name and headline'], ['Add products', 'Providers and sample products'], ['Preview and create', 'Your storefront, prefilled']];
const OB_MOCK = { name: 'Lighthouse Private Bank', firmType: 'bank', audience: 'Private bank clients who want treasury and cash products with daily liquidity', template: 'harbor', color: '#1d4ed8', tagline: '', providers: ['PRV-1', 'PRV-3'], products: null };
VIEWS.onboard = () => {
  const O = (V.ob = V.ob || { step: 0, ...JSON.parse(JSON.stringify(OB_MOCK)) });
  if (!O.tagline) O.tagline = headline(O.audience.toLowerCase());
  const cat = V.d.catalog.filter((i) => i.providerId !== 'PRV-4');
  const elig = (i) => (i.needs || []).includes(O.firmType);
  if (!O.products) O.products = cat.filter((i) => O.providers.includes(i.providerId) && elig(i)).map((i) => i.key);
  const items = cat.filter((i) => O.products.includes(i.key) && O.providers.includes(i.providerId) && elig(i));
  const body = [
    () => `<h2>Tell us about the business</h2><p class="mut">Prefilled with a sample customer. Change anything.</p>
      <label>Store name</label><input id="ob-name" value="${esc(O.name)}" maxlength="60">
      <label>Firm type (decides which products it may sell)</label><div class="obf">${Object.entries(V.d.firmTypes).map(([k, n]) => `<button class="pill ${O.firmType === k ? 'on' : ''}" data-obfirm="${k}">${esc(n)}</button>`).join('')}</div>
      <label>Who are the investors?</label><textarea id="ob-aud" rows="2">${esc(O.audience)}</textarea>`,
    () => { const picks = aiThemes(O.audience); return `<h2>Choose a theme</h2><p class="mut">The AI ranked the themes for “${esc(O.audience.slice(0, 70))}…”.</p>
      <div class="grid g3">${Object.keys(STORE_THEMES).sort((a, b) => (picks.findIndex((p) => p.key === b) + 1 || 9) > (picks.findIndex((p) => p.key === a) + 1 || 9) ? -1 : 1).map((k) => { const pk = picks.find((p) => p.key === k);
        return `<button class="thc pick ${O.template === k ? 'on' : ''}" data-obtheme="${k}">${pk ? `<span class="chip ai">✦ ${pk.score}% match</span>` : ''}<div class="thc-p">${miniStore({ theme: k, color: O.color, name: O.name, tagline: O.tagline, items })}</div><b>${STORE_THEMES[k].name}</b><span class="small mut">${esc(STORE_THEMES[k].desc)}</span></button>`; }).join('')}</div>`; },
    () => `<h2>Brand it</h2><label>Brand colour</label><div class="obf">${['#0f766e', '#1d4ed8', '#7c3aed', '#b45309', '#be123c', '#14243a'].map((c) => `<button class="sw ${O.color === c ? 'on' : ''}" style="background:${c}" data-obcol="${c}" aria-label="${c}"></button>`).join('')}</div>
      <label>Homepage headline</label><input id="ob-tag" value="${esc(O.tagline)}" maxlength="120"><div class="small mut">Suggested by the AI from the investor description.</div>`,
    () => `<h2>Add products</h2><p class="mut">Connect providers (like dropshipping suppliers). Products this firm type may not sell are greyed out.</p>
      ${V.d.providers.filter((p) => p.id !== 'PRV-4').map((p) => `<div class="obp"><label class="obc"><input type="checkbox" data-obprov="${p.id}" ${O.providers.includes(p.id) ? 'checked' : ''}> <b>${p.logo} ${esc(p.name)}</b> <span class="small mut">${esc(p.what)}</span></label>
        <div class="obi">${cat.filter((i) => i.providerId === p.id).map((i) => `<label class="obc ${elig(i) && O.providers.includes(p.id) ? '' : 'off'}"><input type="checkbox" data-obprod="${i.key}" ${O.products.includes(i.key) ? 'checked' : ''} ${elig(i) && O.providers.includes(p.id) ? '' : 'disabled'}> ${esc(i.name)} <span class="small mut">· ${esc(i.yield.split(' (')[0])} · min ${usd(i.minTicket)}${elig(i) ? '' : ' · not allowed for this firm type'}</span></label>`).join('')}</div></div>`).join('')}`,
    () => `<h2>Preview and create</h2><table class="wrev"><tr><td>Store</td><td><b>${esc(O.name)}</b> · ${esc(V.d.firmTypes[O.firmType])}</td></tr><tr><td>Theme</td><td>${STORE_THEMES[O.template].name}</td></tr><tr><td>Products</td><td>${items.map((i) => esc(i.name)).join(', ') || 'none yet'}</td></tr></table>
      <p class="small mut">Creates the store as a <b>draft</b> with sample products (distribution rights pre-granted in the sandbox). Investing stays locked until Compliance approves the storefront.</p>
      <button data-obcreate>Create ${esc(O.name)}</button>`,
  ];
  view.innerHTML = title('New customer store', 'A guided setup: each customer gets its own storefront on the platform, prefilled with sample data.') + `
    <div class="obw"><ol class="obs">${OB_STEPS.map(([h, s], i) => `<li class="${i === O.step ? 'on' : ''} ${i < O.step ? 'ok' : ''}"><button data-obgo="${i}" ${i > O.step ? 'disabled' : ''}><span class="dot">${i < O.step ? '✓' : i + 1}</span><span><b>${h}</b><small>${s}</small></span></button></li>`).join('')}</ol>
      <div class="card obb">${O.created ? obDone(O) : body[O.step]()}${O.created ? '' : `<div class="obn">${O.step ? '<button class="ghost" data-obback>← Back</button>' : ''}<span style="flex:1"></span>${O.step < 4 ? '<button data-obnext>Continue →</button>' : ''}</div>`}</div>
      <aside class="card obprev"><div class="small mut">Live preview · ${esc(O.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}.invest-studio.demo</div>${miniStore({ theme: O.template, color: O.color, name: O.name, tagline: O.tagline, items })}</aside></div>`;
  const lines = ['Step 1. Tell me about the business. I have prefilled a sample private bank.', 'Step 2. Choose a theme. I ranked them for this audience.', 'Step 3. Pick the brand colour and headline.', 'Step 4. Connect providers and choose sample products. I grey out products this firm type may not sell.', 'Step 5. Check the preview and create the store.'];
  if (!O.created) say(lines[O.step]);
};
function obDone(O) {
  return `<div class="wdone"><div class="big">🎉</div><h3>${esc(O.name)} is ready as a draft</h3><p class="mut">Own storefront at <b>${esc(O.domain)}</b>, ${STORE_THEMES[O.template].name} theme, ${O.count} sample products${O.skipped ? ` (${O.skipped} skipped: not allowed for this firm type)` : ''}. It is now the store open in the Studio.</p>
    <div class="grid g3" style="text-align:left"><a class="card wexp" href="${portalURL(O.created)}" target="_blank"><b>🛍 Open the storefront ↗</b><span class="small mut">The customer’s own UI</span></a><a class="card wexp" href="#themes"><b>🎨 Online storefront</b><span class="small mut">Themes, preview, publish</span></a><a class="card wexp" href="#portal"><b>✓ Submit for approval</b><span class="small mut">Compliance must approve before launch</span></a></div>
    <button class="ghost sm" data-obagain style="margin-top:12px">Set up another customer</button></div>`;
}
const obRead = () => { const O = V.ob; if ($('#ob-name')) O.name = $('#ob-name').value || 'New store'; if ($('#ob-aud')) { if (O.audience !== $('#ob-aud').value) O.tagline = ''; O.audience = $('#ob-aud').value; } if ($('#ob-tag')) O.tagline = $('#ob-tag').value; };

// store switcher in the top bar: every customer has its own workspace
window.afterShow = () => {
  const w = document.querySelector('.wtop > div'); if (!w || !V.d.tenants) return;
  w.innerHTML = `<label class="tsw"><span class="lg2" style="background:${V.d.store.color}">${esc(V.d.store.name[0])}</span><select id="tsw" aria-label="Customer store">${V.d.tenants.map((t) => `<option value="${t.id}" ${t.active ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}<option value="+">＋ New customer store…</option></select></label><small>${esc(V.d.store.domain)} · ${esc(V.d.store.status)}</small>`;
  const a = document.querySelector('.wtop a[href^="/portal"]'); if (a) a.href = portalURL(V.d.store.id);
  if (!document.querySelector('.wtop .pro-sw')) { const badge = document.querySelector('.wtop .demo-badge'); if (badge) badge.insertAdjacentHTML('beforebegin', PRO.switch()); }
};

document.addEventListener('change', async (e) => {
  if (e.target.id === 'tsw') { if (e.target.value === '+') { location.hash = 'onboard'; return; } await api('POST', `/api/tenants/${e.target.value}/switch`, {}, 'distributor'); toast('Switched store'); show(location.hash.slice(1)); }
  if (V.view !== 'onboard') return;
  const O = V.ob, t = e.target;
  if (t.dataset.obprov) { obRead(); O.providers = t.checked ? [...O.providers, t.dataset.obprov] : O.providers.filter((x) => x !== t.dataset.obprov); if (t.checked) O.products = [...new Set([...O.products, ...V.d.catalog.filter((i) => i.providerId === t.dataset.obprov && (i.needs || []).includes(O.firmType)).map((i) => i.key)])]; VIEWS.onboard(); }
  if (t.dataset.obprod) { O.products = t.checked ? [...O.products, t.dataset.obprod] : O.products.filter((x) => x !== t.dataset.obprod); VIEWS.onboard(); }
});
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'tgen') return; e.preventDefault();
  V.tq = $('#tq').value.trim(); if (!V.tq) return toast('Describe the business first', true);
  V.tpicks = aiThemes(V.tq); logAI('Product Design Agent', `Theme suggestions for “${V.tq}”: ${V.tpicks.map((p) => STORE_THEMES[p.key].name + ' ' + p.score + '%').join(', ')}`); VIEWS.themes();
});
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-tswitch],[data-tadd],[data-tpub],[data-trm],[data-tdemo],[data-tclose],[data-obgo],[data-obnext],[data-obback],[data-obfirm],[data-obtheme],[data-obcol],[data-obcreate],[data-obagain]'); if (!t) return;
  const d = t.dataset;
  try {
    if (d.tswitch) { await api('POST', `/api/tenants/${d.tswitch}/switch`, {}, 'distributor'); toast('Now managing this store'); show('themes'); return; }
    if (d.tadd) { V.d = await api('POST', '/api/store', { addTheme: d.tadd }, 'distributor'); toast(STORE_THEMES[d.tadd].name + ' added to the theme library as a draft'); V.tdemo = null; VIEWS.themes(); return; }
    if (d.tpub) { if (!confirm(`Publish the ${STORE_THEMES[d.tpub].name} theme on ${V.d.store.name}'s storefront?`)) return; V.d = await api('POST', '/api/store', { template: d.tpub }, 'distributor'); toast('Theme published'); VIEWS.themes(); return; }
    if (d.trm) { V.d = await api('POST', '/api/store', { removeTheme: d.trm }, 'distributor'); VIEWS.themes(); return; }
    if (d.tdemo) { V.tdemo = d.tdemo; VIEWS.themes(); return; }
    if ('tclose' in d) { if (e.target !== t && !e.target.closest('.xbtn')) return; V.tdemo = null; VIEWS.themes(); return; }
    if (V.view !== 'onboard') return;
    const O = V.ob; obRead();
    if (d.obgo) O.step = +d.obgo;
    else if ('obnext' in d) { if (O.step === 0 && !O.name.trim()) return toast('Store name is required', true); O.step++; }
    else if ('obback' in d) O.step--;
    else if (d.obfirm) { O.firmType = d.obfirm; O.products = null; }
    else if (d.obtheme) O.template = d.obtheme;
    else if (d.obcol) O.color = d.obcol;
    else if ('obagain' in d) { V.ob = null; }
    else if ('obcreate' in d) {
      t.disabled = true;
      const r = await api('POST', '/api/tenants', { name: O.name, firmType: O.firmType, color: O.color, template: O.template, tagline: O.tagline, providers: O.providers, products: O.products }, 'distributor');
      V.d = r; Object.assign(O, { created: r.created, domain: r.store.domain, count: r.store.products.length, skipped: r.skipped });
      say(`${O.name} is created with its own storefront. Investing stays locked until Compliance approves it.`);
    }
    VIEWS.onboard(); if (O && O.created) window.afterShow();
  } catch (err) { toast(err.message, true); }
});
