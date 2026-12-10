// Shared helpers: header, API calls with the demo role, toasts, AI copilot panel, formatting.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const usd = (n) => '$' + Math.round(n || 0).toLocaleString('en-US');
const musd = (n) => '$' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ASSET = { real_estate: 'Commercial real estate', private_credit: 'Private credit', equity: 'Existing company shares', fund: 'Investment fund' };
const COUNTRY = { US: 'United States', IT: 'Italy', FR: 'France', SE: 'Sweden', JP: 'Japan', SG: 'Singapore', AE: 'UAE', GB: 'United Kingdom', DE: 'Germany', RU: 'Russia', EU: 'EU' };

// Six reusable templates (blueprints, never approved for sale by themselves)
const TEMPLATES = [
  { key: 'property', name: 'Commercial real estate fund', cat: 'Real estate', tags: ['Real estate', 'Fund units'], desc: 'Digital shares in a property investment fund.', art: 'building', bg: '#dcefe8',
    brief: { assetType: 'real_estate', amount: 50e6, investors: 'accredited', countries: ['US', 'GB', 'SG'] }, terms: ['Unit price', 'Distribution frequency', 'Lock-up', 'Fees'], evidence: ['PPM', 'Appraisal', 'LP agreement'], limits: 'Accredited investors; Reg D / Reg S' },
  { key: 'bond', name: 'Corporate bond', cat: 'Bonds', tags: ['Bonds', 'Debt'], desc: 'Raise capital through fixed-term digital debt.', art: 'cert', bg: '#e1e8f3',
    brief: { assetType: 'private_credit', amount: 45e6, investors: 'accredited', countries: ['US', 'AE'] }, terms: ['Coupon', 'Maturity', 'Seniority', 'Call schedule'], evidence: ['Indenture', 'Audited financials', 'Credit memo'], limits: 'Accredited / QIB; transfer restrictions' },
  { key: 'equity', name: 'Private company equity', cat: 'Equity', tags: ['Equity', 'Shares'], desc: 'Represent ownership in a private business digitally, including an existing register.', art: 'chart', bg: '#f1ece0',
    brief: { assetType: 'equity', amount: 30e6, investors: 'accredited', countries: ['US', 'IT', 'JP', 'SE', 'FR', 'AE'], existing: true }, terms: ['Share class', 'Voting rights', 'Transfer approvals'], evidence: ['Shareholder register', 'Articles', 'Cap table'], limits: '2,000 holder cap; ROFR rules' },
  { key: 'govdebt', name: 'Government-debt fund', cat: 'Funds', tags: ['Funds', 'Treasuries'], desc: 'Tokenised fund holding short-term government bills.', art: 'coins', bg: '#e4eef0',
    brief: { assetType: 'fund', amount: 100e6, investors: 'institutional', countries: ['US', 'SG', 'GB'] }, terms: ['NAV frequency', 'Redemption window', 'Eligible holders'], evidence: ['Prospectus', 'Custody agreement', 'Auditor letter'], limits: 'Institutional / qualified purchasers' },
  { key: 'credit', name: 'Private credit note', cat: 'Credit', tags: ['Credit', 'Notes'], desc: 'Senior secured notes from an SPV lending portfolio.', art: 'stack', bg: '#ece6f3',
    brief: { assetType: 'private_credit', amount: 20e6, investors: 'institutional', countries: ['US', 'AE'] }, terms: ['Coupon', 'Collateral', 'Covenants', 'Waterfall'], evidence: ['Note agreement', 'Loan tape', 'Servicer agreement'], limits: 'Institutional investors' },
  { key: 'multi', name: 'Multi-asset fund', cat: 'Funds', tags: ['Funds', 'Multi-asset'], desc: 'One token for a diversified portfolio of digital and traditional assets.', art: 'pie', bg: '#e7f0e4',
    brief: { assetType: 'fund', amount: 25e6, investors: 'accredited', countries: ['US', 'GB'] }, terms: ['Allocation policy', 'Rebalancing', 'Fees'], evidence: ['Offering memorandum', 'Investment policy', 'Valuation policy'], limits: 'Accredited investors' },
];
// Storefront themes (our own designs). Each customer's portal renders with its chosen theme.
const STORE_THEMES = {
  wealth: { name: 'Wealth', desc: 'Calm, trust-first layout for wealth managers and advisers.', hero: 'city', font: '', tags: ['wealth', 'adviser', 'private', 'calm', 'trust', 'family'] },
  modern: { name: 'Modern', desc: 'Bold type and big product cards for digital brokers.', hero: 'grid', font: '', tags: ['broker', 'app', 'young', 'bold', 'digital', 'retail', 'trading'] },
  classic: { name: 'Classic', desc: 'Serif headings and a traditional banking feel.', hero: 'columns', font: 'Georgia,serif', tags: ['bank', 'traditional', 'classic', 'heritage', 'trust'] },
  harbor: { name: 'Harbor', desc: 'Ocean-gradient hero for treasury and cash products.', hero: 'waves', font: '', tags: ['treasury', 'cash', 'money', 'yield', 'bond', 'fixed'] },
  ledger: { name: 'Ledger', desc: 'Dark, data-dense layout for professional investors.', hero: 'ledger', font: '', dark: true, tags: ['professional', 'institution', 'data', 'crypto', 'credit', 'dark'] },
  summit: { name: 'Summit', desc: 'Landscape hero for real-asset and family-office stores.', hero: 'mountain', font: 'Georgia,serif', tags: ['real estate', 'property', 'land', 'family office', 'infrastructure', 'green', 'energy'] },
};
function themeHero(c, kind) { // SVG hero art per theme (no photos, no third-party images)
  const W = 1600, H = 520, g = `<defs><linearGradient id="hg${kind}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="#0b1a2b"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#hg${kind})"/>`;
  const art = {
    city: [...Array(26)].map((_, i) => { const h = 120 + ((i * 73) % 230), w = 46 + ((i * 29) % 40); return `<rect x="${i * 64 - 20}" y="${H - h}" width="${w}" height="${h}" fill="#fff" opacity="${0.05 + ((i * 7) % 5) / 60}"/>`; }).join('') + `<path d="M0 400 C 300 330, 520 450, 800 360 S 1300 300, 1600 340" stroke="#fff" stroke-opacity=".25" stroke-width="3" fill="none"/>`,
    grid: [...Array(14)].map((_, i) => `<line x1="${i * 120}" y1="0" x2="${i * 120 - 300}" y2="${H}" stroke="#fff" stroke-opacity=".08"/>`).join('') + [...Array(6)].map((_, i) => `<circle cx="${1150 + (i % 3) * 130}" cy="${130 + Math.floor(i / 3) * 150}" r="${40 + i * 6}" fill="#fff" opacity=".07"/>`).join(''),
    columns: [...Array(9)].map((_, i) => `<rect x="${260 + i * 130}" y="170" width="46" height="290" fill="#fff" opacity=".09"/>`).join('') + `<polygon points="200,170 800,40 1400,170" fill="#fff" opacity=".1"/><rect x="200" y="460" width="1200" height="30" fill="#fff" opacity=".1"/>`,
    waves: [0, 1, 2, 3].map((k) => `<path d="M0 ${300 + k * 55} C 300 ${240 + k * 55}, 500 ${360 + k * 55}, 800 ${300 + k * 55} S 1300 ${240 + k * 55}, 1600 ${300 + k * 55} V520 H0Z" fill="#fff" opacity="${0.05 + k * 0.03}"/>`).join('') + `<circle cx="1250" cy="140" r="70" fill="#fff" opacity=".18"/>`,
    ledger: [...Array(40)].map((_, i) => `<rect x="${60 + i * 38}" y="${H - 60 - ((i * 37) % 200)}" width="18" height="${(i * 37) % 200 + 20}" fill="${i % 5 ? '#fff' : '#60a5fa'}" opacity="${i % 5 ? 0.08 : 0.35}"/>`).join('') + `<polyline points="${[...Array(40)].map((_, i) => `${69 + i * 38},${300 - ((i * 53) % 120) - i * 3}`).join(' ')}" fill="none" stroke="#60a5fa" stroke-width="3" opacity=".7"/>`,
    mountain: `<circle cx="1180" cy="150" r="60" fill="#fff" opacity=".25"/><polygon points="0,520 300,220 520,400 820,160 1150,420 1350,300 1600,460 1600,520" fill="#fff" opacity=".1"/><polygon points="0,520 220,380 480,470 760,330 1050,480 1300,390 1600,520" fill="#000" opacity=".18"/>`,
  }[kind] || '';
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${g}${art}</svg>`;
}
function tplArt(t) { // small CSS/SVG illustration per template
  const c = '#2f5f5b';
  const svg = {
    building: `<rect x="40" y="30" width="60" height="80" fill="${c}"/><rect x="110" y="10" width="70" height="100" fill="${c}" opacity=".85"/><rect x="190" y="55" width="40" height="55" fill="${c}"/>${[0, 1, 2].map((r) => [0, 1, 2].map((k) => `<rect x="${120 + k * 20}" y="${22 + r * 20}" width="10" height="10" fill="#fff"/>`).join('')).join('')}`,
    cert: `<rect x="90" y="15" width="120" height="95" rx="8" fill="#1f3d5c"/><rect x="105" y="35" width="70" height="5" fill="#fff"/><rect x="105" y="50" width="80" height="5" fill="#fff"/><rect x="105" y="65" width="60" height="5" fill="#fff"/><circle cx="185" cy="88" r="11" fill="#a7e3c8"/>`,
    chart: `<rect x="120" y="70" width="18" height="40" fill="#c9cbbc"/><rect x="150" y="55" width="18" height="55" fill="#c9cbbc"/><rect x="180" y="35" width="18" height="75" fill="#c9cbbc"/><polyline points="100,95 140,60 165,75 215,20" stroke="${c}" stroke-width="6" fill="none"/><polygon points="205,15 225,12 220,32" fill="${c}"/>`,
    coins: `${[0, 1, 2, 3].map((k) => `<ellipse cx="150" cy="${95 - k * 16}" rx="45" ry="12" fill="${k % 2 ? '#3b6f6a' : c}"/>`).join('')}<text x="150" y="52" font-size="18" fill="#fff" text-anchor="middle" font-weight="700">T-BILL</text>`,
    stack: `<rect x="95" y="25" width="110" height="22" rx="6" fill="${c}"/><rect x="95" y="53" width="110" height="22" rx="6" fill="#4b3f72"/><rect x="95" y="81" width="110" height="22" rx="6" fill="#7b6aa6"/>`,
    pie: `<circle cx="150" cy="62" r="45" fill="#cfe3cb"/><path d="M150 62 L150 17 A45 45 0 0 1 193 75 Z" fill="${c}"/><path d="M150 62 L193 75 A45 45 0 0 1 120 96 Z" fill="#6aa58f"/>`,
  }[t.art];
  return `<div class="art" style="background:${t.bg}"><svg viewBox="0 0 300 115" width="100%" height="110" preserveAspectRatio="xMidYMax meet">${svg}</svg><span class="badge">Reusable template</span></div>`;
}
// "Raise $50M for a commercial property fund" → a brief
function parseIdea(text) {
  const t = (text || '').toLowerCase(), b = {};
  const m = t.match(/\$?\s*([\d.,]+)\s*(m|mm|million|b|bn|billion|k)?/);
  if (m) { let n = parseFloat(m[1].replace(/,/g, '')); const u = m[2] || ''; if (/^b/.test(u)) n *= 1e9; else if (/^m/.test(u)) n *= 1e6; else if (u === 'k') n *= 1e3; if (n > 0) b.amount = n; }
  const tpl = /treasur|t-bill|government/.test(t) ? 'govdebt' : /bond/.test(t) ? 'bond' : /credit|loan|note/.test(t) ? 'credit' : /share|equity|company|register/.test(t) ? 'equity' : /multi-?asset|diversif/.test(t) ? 'multi' : 'property';
  if (/existing|digitali[sz]e|register/.test(t)) b.existing = true;
  if (/retail|anyone|public/.test(t)) b.investors = 'retail'; else if (/institution/.test(t)) b.investors = 'institutional';
  return { tpl, b };
}

async function api(method, path, body, role) {
  const r = await fetch(path, { method, headers: { 'Content-Type': 'application/json', 'X-Demo-Role': role || 'issuer' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || r.statusText); e.status = r.status; throw e; }
  return j;
}
function toast(msg, bad) {
  const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), bad ? 6000 : 3200);
}

// Two themes: bright professional (grey/black, the default) and "Wall Street" dark trading console, chosen with the
// switch in the top bar and remembered per browser ('ss-theme'; a new key so earlier saved choices don't override the default).
const PRO = {
  on: () => localStorage.getItem('ss-theme') === 'dark',
  apply(pageWantsPro) { document.body.dataset.pro = pageWantsPro ? '1' : ''; document.body.classList.toggle('pro', !!pageWantsPro && PRO.on()); },
  switch: () => `<span class="pro-sw" role="group" aria-label="Theme"><button data-pro="off" class="${PRO.on() ? '' : 'on'}">☀ Light</button><button data-pro="on" class="${PRO.on() ? 'on' : ''}">☾ Wall Street</button></span>`,
  ticker: () => (typeof DATA === 'undefined' ? '' : `<div class="pro-tick" aria-label="KPI ticker">${DATA.kpis.map((k) => `<span><b>${esc(k.key.toUpperCase())}</b> ${fmt(k.value, k.fmt)} <span class="${/^[−-]/.test(k.change) && !/time|launch|integ/.test(k.key) ? 'dn' : 'up'}">${/^[−-]/.test(k.change) ? '▼' : '▲'} ${esc(k.change)}</span></span>`).join('')}<span><b>SIM</b> sample data</span></div>`),
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('.pro-sw button[data-pro]'); if (!b) return; // only the switch (body also carries data-pro)
  localStorage.setItem('ss-theme', b.dataset.pro === 'on' ? 'dark' : 'light'); document.body.classList.toggle('pro', document.body.dataset.pro === '1' && b.dataset.pro === 'on');
  $$('.pro-sw button').forEach((x) => x.classList.toggle('on', x.dataset.pro === b.dataset.pro));
});
function header(active, roleLabel) {
  const h = document.createElement('header'); h.className = 'top';
  const L = (href, key, label) => `<a href="${href}" ${active === key ? 'class="on"' : ''}>${label}</a>`;
  h.innerHTML = `<a class="brand" href="/"><i></i><span>Investment Studio<br><small>Digital Investment Studio · demo</small></span></a>
    <nav class="links">${L('/', 'home', 'Home')}${L('/studio', 'studio', '🛍 Studio')}${L('/launch', 'launch', 'Launch studio')}${L('/broker', 'broker', 'Broker portal')}${L('/portal', 'portal', 'Investor portal')}${L('/control', 'control', 'Control room')}${L('/backend', 'backend', '⚙ Backend')}</nav>
    ${roleLabel ? `<span class="chip grey" title="Demo identity (no real login)">👤 ${esc(roleLabel)}</span>` : ''}
    ${PRO.switch()}<button class="voice sm" id="voiceBtn"></button>`;
  PRO.apply(true); // Wall Street dark on every page that uses this header (the customer storefront has its own theme)
  document.body.prepend(h);
  voiceButton($('#voiceBtn'));
}
function voiceButton(b) {
  const paint = () => { const on = Voice.on(); b.className = 'voice sm' + (on ? ' on' : ''); b.textContent = on ? '🔊 Voice guide on' : '🔈 Voice guide off'; b.title = on ? 'Jarvis voice: ' + (Voice.name() || 'no female English voice in this browser') : 'Turn the spoken guide on'; };
  b.onclick = () => { Voice.set(!Voice.on()); paint(); if (Voice.on()) Voice.say(window.__lastLine || 'Voice guide on.'); };
  document.addEventListener('voice-change', paint);
  paint(); setTimeout(paint, 1200);
}

// "What it is" explainer, shared by the home page and Studio → How it works
function explainerHTML() {
  const card = (tag, icon, title, body) => `<div class="card"><div class="tag">${tag}</div><h3>${icon} ${title}</h3>${body}</div>`;
  return `<div class="explain">
  ${card('WHAT', '🧩', 'What it is', '<p>A Digital Investment Studio: an e-commerce-style workspace where an authorised institution <b>creates</b> a digital investment from a template, or <b>distributes</b> an existing approved one through its own branded portal, without building blockchain, trading or custody infrastructure.</p><p class="small mut">It is not a broker, an exchange or a legal adviser, and templates are never approved for sale by themselves.</p>')}
  ${card('WHY', '⚠️', 'The problem it solves', '<ul><li>Launching a digital security takes months of lawyers, blockchain developers and custom integrations.</li><li>Each new broker needs weeks of bespoke engineering before the first trade.</li><li>Compliance evidence is gathered by hand, so reviews are slow and error-prone.</li><li>Generic AI tools draft quickly but can approve, sign or invent facts with no controls.</li></ul>')}
  ${card('HOW', '⚙️', 'How it works', '<ol><li>Pick a template (create) or a partner product (distribute).</li><li>The AI Investment Factory drafts terms, evidence, token rules, integrations and a distribution plan.</li><li>Legal, compliance, engineering and security approve the exact version, independently.</li><li>Regulated partners run registry, issuance, clearing, custody and trading; investors subscribe on your branded portal.</li></ol>')}
  ${card('FOR WHO', '👥', 'Who it is for', '<table><tr><td><b>Issuers</b></td><td>create digital investments</td></tr><tr><td><b>Brokers</b></td><td>distribute existing products on a branded portal</td></tr><tr><td><b>Asset managers</b></td><td>launch and distribute digital funds</td></tr><tr><td><b>Institutions</b></td><td>outsource transaction processing and asset protection</td></tr></table>')}
  ${card('SO WHAT', '💡', 'Why it matters', '<table><tr><th>Customer</th><th>Revenue (proposal)</th></tr><tr><td>Investment issuer</td><td>Issuance fees</td></tr><tr><td>Financial broker</td><td>Integration and service fees</td></tr><tr><td>Asset manager</td><td>Administration fees</td></tr><tr><td>Financial institution</td><td>Transaction and custody fees</td></tr></table><p class="small mut">Pilot targets to validate against a baseline: 5× faster launch preparation, −50% integration cost, −60% compliance preparation, 3× products per team. Not measured results.</p>')}
  ${card('WHAT NEXT', '🚀', 'What comes next', '<ul><li><b>Now:</b> this sandbox demo: mock catalog, templates, wizard, approvals, portal, analytics.</li><li><b>Next:</b> persistence, tenant roles, evidence registry, Claude Agent SDK behind bounded MCP tools, sandbox EVM adapter.</li><li><b>Later:</b> verified partner APIs, audited token contracts, HSM/MPC signing outside the AI, production pilots after regulatory review.</li></ul>')}
  </div>`;
}
const SHOPIFY_MAP = [['Choose a store template', 'Choose a digital investment template'], ['Choose products to sell', 'Choose eligible investment products'], ['Customize your store', 'Customize your branded investment portal'], ['Connect suppliers', 'Connect asset issuers and fund managers'], ['Dropshipping', 'Distribute existing products through approved partners'], ['Cart and checkout', 'Investor subscription and payment (eligibility checked)'], ['Order management', 'Financial transaction processing'], ['Delivery', 'Transfer money and digital assets'], ['Inventory', 'Monitor issued tokens and assets held'], ['Payments', 'Integrated financial transaction services'], ['Analytics', 'Investors, capital raised, revenue and costs'], ['AI store builder', 'AI Digital Investment Factory']];
function workflowHTML() {
  return `<div class="card"><div style="display:flex;justify-content:space-between;margin-bottom:12px"><div><span class="chip">Create path</span><h3 style="margin-top:6px">Choose a template</h3></div><div style="text-align:right"><span class="chip">Distribution path</span><h3 style="margin-top:6px">Choose a partner product</h3></div></div>
  <div class="flowbox"><b style="display:inline">AI Investment Factory:</b> orchestrator with bounded, allow-listed tools (mock in this demo). Agents return draft artifacts with citations and uncertainty.</div>
  <div class="grid g5" style="margin:10px 0">${[['Design', 'Investment terms and product structure'], ['Compliance', 'Evidence, required documents and restrictions'], ['Create', 'Tested token contract and ownership rules'], ['Connect', 'Payments, trading and custody integrations'], ['Distribute', 'Eligible brokers and distribution plan']].map(([a, b]) => `<div class="flowbox"><b>${a}</b>${b}</div>`).join('')}</div>
  <div class="gate"><b>Approval gate:</b> legal, compliance, engineering and security independently approve the exact version. AI cannot approve a product, sign or move money.</div>
  <div class="grid g5" style="margin:10px 0">${[['Create', 'Ownership recordkeeping (transfer agent)'], ['Sell', 'Issuance and distribution (broker-dealer)'], ['Trade', 'Permitted trading venue (ATS)'], ['Transfer', 'Clearing and settlement'], ['Protect', 'Qualified custody']].map(([a, b]) => `<div class="flowbox"><b>${a}</b>${b}</div>`).join('')}</div>
  <div class="flowbox">Underlying infrastructure (target design, not built here): permissioned APIs, transaction ledger, redundant RPC to a sandbox EVM network, audited token contracts, separate HSM/MPC key management, reconciliation of ledger vs chain vs custody. Adapters to real partner services only after API verification.</div></div>`;
}

// AI copilot panel: shows the line and speaks it
function copilot(el, text, extra) {
  window.__lastLine = text;
  el.innerHTML = `<div class="who"><i id="orb"></i><div><b>Jarvis</b><div class="small mut">AI guide · proposes, never approves</div></div></div>
    <div class="msg">${esc(text)}</div>${extra || ''}
    <div class="guard">🔒 The AI can draft, check and recommend. Approvals, minting and money movement need named humans; every action is in the audit log.</div>`;
  Voice.say(text);
}
document.addEventListener('voice-talk', (e) => { const o = $('#orb'); if (o) o.classList.toggle('talk', e.detail); });
// browsers only allow speech after a click: replay the current line on the first interaction
document.addEventListener('pointerdown', function first() { document.removeEventListener('pointerdown', first); if (window.__lastLine && !speechSynthesis.speaking) setTimeout(() => { if (!speechSynthesis.speaking) Voice.say(window.__lastLine); }, 250); }, { once: true });

async function thinking(el, lines) {
  for (const l of lines) { el.innerHTML = `<div class="thinking"><i></i>${esc(l)}</div>`; await sleep(550); }
}
const statusChip = (s) => {
  const m = { live: 'ok', settled: 'ok', 'tokens delivered': 'ok', APPROVED: 'ok', OK: 'ok', ACCEPTED: 'ok', LIVE: 'ok', ALLOWED: 'ok', resolved: 'ok', ready: 'ok', uploaded: 'ok', connected: 'ok', 'sandbox tested': 'ok',
    draft: 'warn', 'payment pending': 'warn', 'payment received': 'warn', onboarding: 'warn', open: 'warn', BLOCKED: 'warn', FLAG: 'warn',
    rejected: 'bad', DENIED: 'bad', REJECTED: 'bad', missing: 'bad' }[s] || 'grey';
  return `<span class="chip ${m}">${esc(s)}</span>`;
};
