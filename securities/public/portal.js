// Branded investor storefront, laid out like an e-commerce theme home page.
// Sandbox: subscriptions are simulated and checked by the server; no money or securities move.
let P = null, open = null, result = null, q = '', cat = 'All', showBag = false;
const BAG = { get: () => JSON.parse(sessionStorage.getItem('ss-bag') || '[]'), add: (o) => sessionStorage.setItem('ss-bag', JSON.stringify([o, ...BAG.get()].slice(0, 20))) };
const CATS = { fund: 'Funds', private_credit: 'Private credit', real_estate: 'Real estate', equity: 'Company shares' };
const tplFor = (i) => TEMPLATES.find((t) => t.key === (i.assetType === 'fund' ? (/treasur|money/i.test(i.name) ? 'govdebt' : 'multi') : { private_credit: 'credit', real_estate: 'property', equity: 'equity' }[i.assetType]));
const LIQ = { fund: 'Daily / weekly redemption', private_credit: 'Quarterly after a 12-month lock-up', real_estate: '12-month lock-up, then resale on an ATS', equity: 'Transfers need issuer approval' };
const RISK = { fund: 'Lower risk: interest-rate and NAV risk', private_credit: 'Higher risk: credit losses and illiquidity', real_estate: 'Medium risk: valuation lag and sector risk', equity: 'High risk: private-company risk' };

const SID = new URLSearchParams(location.search).get('store');
async function load() { P = await api('GET', SID ? '/api/tenants/' + encodeURIComponent(SID) + '/portal' : '/api/portal', null, 'investor'); const TH = new URLSearchParams(location.search).get('theme'); if (TH && STORE_THEMES[TH]) P.store = { ...P.store, template: TH }; if (new URLSearchParams(location.search).get('embed')) document.body.classList.add('embed'); render(); }
const live = () => P.store.status === 'live';
const items = () => (live() && P.products.length ? P.products : P.preview);
const isPreview = () => !(live() && P.products.length);

function heroSVG(c) {
  return `<svg viewBox="0 0 1600 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="hg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="#0b1a2b"/></linearGradient></defs>
    <rect width="1600" height="520" fill="url(#hg)"/>
    ${[...Array(26)].map((_, i) => { const h = 120 + ((i * 73) % 230), w = 46 + ((i * 29) % 40); return `<rect x="${i * 64 - 20}" y="${520 - h}" width="${w}" height="${h}" fill="#fff" opacity="${0.05 + ((i * 7) % 5) / 60}"/>`; }).join('')}
    <path d="M0 400 C 300 330, 520 450, 800 360 S 1300 300, 1600 340" stroke="#fff" stroke-opacity=".25" stroke-width="3" fill="none"/>
    <path d="M0 440 C 360 380, 620 480, 900 400 S 1350 360, 1600 390" stroke="#fff" stroke-opacity=".12" stroke-width="2" fill="none"/></svg>`;
}

function render() {
  const s = P.store, c = s.color, th = STORE_THEMES[s.template] || STORE_THEMES.wealth, list = items().filter((i) => (cat === 'All' || CATS[i.assetType] === cat) && (!q || (i.name + i.owner).toLowerCase().includes(q.toLowerCase())));
  const bag = BAG.get(), serif = th.font ? 'font-family:' + th.font + ';' : '';
  document.title = s.name + ' · Investments (sandbox)';
  $('#store').innerHTML = `<div class="sf ${th.dark ? 'dark' : ''} theme-${s.template}">
  <div class="sf-ann">Sandbox storefront · sample products · simulated subscriptions, no real money or securities · <a href="/studio#portal">Back to the Studio</a> ·  ·  theme</div>
  <header class="sf-head"><nav><a href="#top">Home</a><a href="#invest">Investments</a><a href="#collections">Collections</a><a href="#how">How it works</a></nav>
    <a class="sf-logo" href="#top" style="${serif}"><i style="background:${c}">${esc(s.name[0])}</i>${esc(s.name)}</a>
    <div class="sf-icons"><button data-act="search" aria-label="Search">⌕</button><button aria-label="Account" title="Demo investor (identity verified)">👤</button>
      <button data-act="bag" aria-label="My portfolio">👜<span class="cnt" style="background:${c}">${bag.length}</span></button><button class="voice sm" id="voiceBtn" style="font-size:12px"></button></div></header>
  ${isPreview() ? `<div class="sf-note" style="margin:0;border-radius:0;text-align:center">Preview: this storefront is <b>${esc(s.status)}</b>. Products are shown for design only; investing opens after providers grant rights and Compliance approves the portal.</div>` : ''}
  <section class="sf-hero" id="top">${themeHero(c, th.hero)}<div class="in" style="${serif}"><h1>${esc(s.tagline)}</h1><p>Digital funds and notes from vetted issuers. Verified identity, eligibility checks on every subscription, and tokens held by a qualified custodian.</p>
    <a class="sf-btn" href="#invest">Browse investments</a> <a class="sf-btn line" href="#how">How it works</a></div></section>
  <div class="sf-trust"><div><b>✓</b>Verified identity</div><div><b>🔐</b>Qualified custodian</div><div><b>🏛</b>Regulated partners</div><div><b>％</b>Transparent fees</div></div>
  <section class="sf-sec" id="collections"><h2>Shop by collection</h2><div class="small mut">Investment categories available on ${esc(s.name)}</div>
    <div class="sf-coll">${Object.entries(CATS).map(([k, n]) => { const t = tplFor({ assetType: k, name: k === 'fund' ? 'treasury' : '' }); const cnt = items().filter((i) => i.assetType === k).length; return `<a data-cat="${n}"><div class="im">${tplArt(t)}</div><b>${n}</b><span class="small mut">${cnt} product${cnt === 1 ? '' : 's'}</span></a>`; }).join('')}</div></section>
  <section class="sf-sec" id="invest" style="padding-top:10px"><div style="display:flex;align-items:end;gap:12px"><div style="flex:1"><h2>Featured investments</h2><div class="small mut">${list.length} of ${items().length} shown${isPreview() ? ' · preview' : ''}</div></div></div>
    <div class="sf-tools"><input id="sfq" placeholder="Search investments" value="${esc(q)}" aria-label="Search investments">${['All', ...Object.values(CATS)].map((n) => `<button class="pill ${cat === n ? 'on' : ''}" data-cat="${n}">${n}</button>`).join('')}</div>
    <div class="sf-grid">${list.map((i) => `<div class="sf-card" data-open="${i.key}" tabindex="0" role="button" aria-label="${esc(i.name)}"><div class="im">${tplArt(tplFor(i))}<span class="tag">${isPreview() ? 'Preview' : esc(CATS[i.assetType])}</span></div>
      <h3>${esc(i.name)}</h3><div class="sub">by ${esc(i.owner)}</div><div class="pr">Yield ${esc(i.yield.split(' (')[0])} <span class="sub">· from ${usd(i.minTicket)}</span></div></div>`).join('') || '<p class="mut">No investment matches your search.</p>'}</div></section>
  <section class="sf-sec" id="how" style="background:#f6f6f6;max-width:none"><div style="max-width:1144px;margin:0 auto"><h2>How investing works</h2>
    <div class="sf-steps"><div><b>1. Verify once</b>Identity and investor status are checked before your first subscription.</div><div><b>2. Choose and subscribe</b>Read the offering documents, pick an amount above the minimum, confirm the disclosures.</div><div><b>3. Hold digital units</b>After payment, your tokens are delivered to your account at a qualified custodian.</div></div>
    <div class="sf-trust" style="background:none;padding:30px 0 0"><div><b>${items().length}</b>investments listed</div><div><b>${usd(items().reduce((a, i) => a + i.raised, 0) / 1e6).replace('$', '$')}M</b>raised across products (sample)</div><div><b>${usd(Math.min(...items().map((i) => i.minTicket)))}</b>lowest minimum</div><div><b>24/7</b>digital settlement</div></div></div></section>
  <section class="sf-band" style="background:${c}"><h2 style="color:#fff">Get new offerings first</h2><p style="opacity:.9">Be told when a new investment opens. Demo only: nothing is stored or sent.</p>
    <form id="nl" style="display:flex;gap:8px;justify-content:center"><input type="email" placeholder="Email" aria-label="Email" required><button class="sf-btn">Subscribe</button></form></section>
  <footer class="sf-foot"><div><b>${esc(s.name)}</b>Digital investments for verified clients. Capital at risk. Past performance does not predict future returns. Sandbox demo.</div>
    <div><b>Investments</b>${Object.values(CATS).map((n) => `<a data-cat="${n}">${n}</a>`).join('')}</div><div><b>Learn</b><a href="#how">How it works</a><a>Risk disclosures</a><a>Fees</a></div><div><b>Company</b><a>About</a><a>Contact</a><a href="/studio#portal">Studio (admin)</a></div></footer>
  ${open ? product(open) : ''}${showBag ? bagView() : ''}</div>`;
  voiceButton($('#voiceBtn'));
  $('#sfq').oninput = (e) => { q = e.target.value; const p = e.target.selectionStart; render(); const n = $('#sfq'); n.focus(); n.setSelectionRange(p, p); };
  $('#nl').onsubmit = (e) => { e.preventDefault(); toast('Thanks! (demo: nothing was stored or sent)'); e.target.reset(); };
}

function product(i) {
  const c = P.store.color, can = !isPreview();
  return `<div class="sf-drawer" data-act="close"><div class="pane" role="dialog" aria-label="${esc(i.name)}">
    <div>${tplArt(tplFor(i))}<div class="small mut" style="margin-top:10px">Offering documents: ${i.docs.map(esc).join(' · ')}</div></div>
    <div><div style="display:flex"><span class="small mut" style="flex:1">${esc(i.owner).toUpperCase()}</span><button class="sm ghost" data-act="close" aria-label="Close">✕</button></div>
      <h2>${esc(i.name)}</h2><div style="font-size:20px;margin:6px 0 14px">Yield ${esc(i.yield)} <span class="small mut">· minimum ${usd(i.minTicket)}</span></div>
      <table><tr><td class="mut">Category</td><td>${esc(CATS[i.assetType])}</td></tr><tr><td class="mut">Who can invest</td><td>${esc(i.investors)} investors in ${i.countries.join(', ')}</td></tr>
        <tr><td class="mut">Liquidity</td><td>${LIQ[i.assetType]}</td></tr><tr><td class="mut">Risk</td><td>${RISK[i.assetType]}</td></tr><tr><td class="mut">Raised</td><td>${musd(i.raised)} of ${musd(i.size)}</td></tr></table>
      ${result ? `<div style="margin-top:16px"><b>${statusChip(result.status)} ${usd(result.amount)} for ${esc(result.investor)}</b>${result.checks.map((x) => `<div class="check"><span>${x.ok ? '✅' : '⛔'}</span><div class="t small">${esc(x.rule)}</div></div>`).join('')}
          ${result.status !== 'rejected' ? `<p class="small">Sent to <b>${esc(result.provider)}</b> for fulfilment. Tokens are delivered to your custody account after payment.</p>` : ''}<button class="sf-btn" data-act="again">Try another investor</button></div>`
      : `<label>Investor (demo identity, already verified)</label><select id="who">${P.investors.map((v) => `<option value="${v.id}">${esc(v.name)} · ${v.country}${v.accredited ? ' · accredited' : ' · not accredited'}${v.institutional ? ' · institution' : ''}</option>`).join('')}</select>
        <label>Amount (USD)</label><input id="amt" type="number" value="${Math.max(i.minTicket, 25000)}" min="1">
        <label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="disc" style="width:auto"> I have read the offering documents and risk disclosures</label>
        <button class="sf-btn solid" style="width:100%;margin-top:14px;background:${c}" data-act="sub" ${can ? '' : 'disabled'}>${can ? 'Subscribe (simulated)' : 'Available after launch (preview)'}</button>
        <div class="small mut" style="margin-top:8px">${can ? 'Try Ben Carter (not accredited) or an amount under the minimum.' : 'This storefront is not live yet.'}</div>`}</div></div></div>`;
}
function bagView() {
  const b = BAG.get();
  return `<div class="sf-drawer" data-act="close"><div class="pane" style="grid-template-columns:1fr;width:min(460px,100vw)"><div><div style="display:flex"><h2 style="flex:1">My portfolio</h2><button class="sm ghost" data-act="close">✕</button></div>
    <div class="small mut">Accepted subscriptions in this browser session (simulated).</div>${b.map((o) => `<div class="check"><span>📄</span><div class="t"><b>${esc(o.product)}</b><div class="small mut">${usd(o.amount)} · ${esc(o.investor)} · ${esc(o.status)}</div></div></div>`).join('') || '<p class="mut">Nothing yet.</p>'}</div></div></div>`;
}

document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.open) e.target.click(); if (e.key === 'Escape' && (open || showBag)) { open = null; showBag = false; render(); } });
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-open],[data-cat],[data-act],button'); if (!t || !$('#store').contains(t)) return;
  if (t.dataset.act === 'close' && e.target !== t && !e.target.closest('button[data-act="close"]')) return; // clicks inside the pane
  try {
    if (t.dataset.open) { open = items().find((x) => x.key === t.dataset.open); result = null; render(); Voice.say(`${open.name}. Yield ${open.yield.split(' (')[0]}, minimum ${usd(open.minTicket)}. ${isPreview() ? 'This is a preview.' : 'Choose an investor and an amount: I check eligibility before the order goes to the issuer.'}`); return; }
    if (t.dataset.cat) { cat = t.dataset.cat; render(); $('#invest').scrollIntoView({ behavior: 'smooth' }); return; }
    switch (t.dataset.act) {
      case 'close': open = null; showBag = false; render(); break;
      case 'bag': showBag = true; render(); break;
      case 'search': $('#invest').scrollIntoView({ behavior: 'smooth' }); setTimeout(() => $('#sfq').focus(), 400); break;
      case 'again': result = null; render(); break;
      case 'sub': {
        if (!$('#disc').checked) return toast('Please confirm you read the disclosures', true);
        result = (await api('POST', '/api/portal/subscribe', { store: P.store.id, key: open.key, investorId: $('#who').value, amount: +$('#amt').value }, 'investor')).order;
        if (result.status !== 'rejected') BAG.add(result);
        render(); Voice.say(result.status === 'rejected' ? 'Not accepted: ' + result.checks.filter((x) => !x.ok).map((x) => x.rule).join('. ') : `Subscription accepted and sent to ${result.provider} for fulfilment.`);
      }
    }
  } catch (err) { toast(err.message, true); }
});
window.__lastLine = 'Welcome to the investor storefront. Browse the featured investments, open one to read the details, and subscribe in the sandbox.';
load();
