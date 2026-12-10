// Backend console of the Digital Investment Studio (this app's own server: securities/server.js).
// Tabs: Overview · Analytics (shared DATA / ANALYTICS) · AI backend (provider, agents, governance, activity) · Operations.
header('backend', 'Platform admin');
let B = null, tab = (location.hash.slice(1) || 'overview');
const k$ = (v) => '$' + Math.round(v / 1000) + 'k';
const TABS = [['overview', 'Overview'], ['analytics', 'Analytics'], ['ai', 'AI backend'], ['pipeline', 'Data & AI pipeline'], ['ops', 'Operations & audit']];
const AGENT_ICON = { 'Supervisor Agent': '✦', 'Opportunity Agent': '⌕', 'Market Intelligence Agent': '🌐', 'Distribution Agent': '⑂', 'Product Design Agent': '▦', 'Performance Agent': '📈', 'Compliance Agent': '🛡', 'Integration Agent': '🔌', 'Operations Agent': '⚙' };
// AGENT_LINK and pipelineHTML() live in data.js (shared with the Studio).
const SCENARIO = [['AI discovers a Treasury fund opportunity', '/studio#radar?o=tsy'], ['Simulate its profitability', '/studio#simulator?opp=tsy'], ['Create a digital investment from a template', '/launch?template=govdebt'], ['Identify potential distributors', '/studio#matchmaker?opp=tsy'], ['Prepare partnership proposals', '/studio#matchmaker?opp=tsy'], ['Monitor business performance', '/studio#analytics']];

async function load() { B = await api('GET', '/api/backend', null, 'ops'); render(); }
function render() {
  const s = B; PRO.apply(true);
  $('#main').innerHTML = `
  <div class="title" style="margin-bottom:6px;display:flex;gap:10px;align-items:center"><div style="flex:1"><h1 style="font-size:30px;margin:0">Backend</h1><div class="mut" style="margin-top:6px">The server behind the Digital Investment Studio: analytics, AI and operations. In-memory sample data.</div></div><span class="demo-badge">● Demo Mode — Simulated Data</span></div>
  ${PRO.ticker()}
  <div class="card be-id"><span class="chip ok">● Online</span><b>${esc(s.app)}</b><span class="small mut">${esc(s.server)} · port ${s.port} · started ${new Date(s.startedAt).toLocaleTimeString()} · ${Object.values(s.routes).flat().length} API routes · audit chain ${s.audit.ok ? '<b style="color:#047857">intact</b>' : '<b style="color:#b91c1c">BROKEN at #' + s.audit.brokenAt + '</b>'} (${s.auditSize} entries)</span>
    <div class="small mut" style="width:100%">Separate from the earlier crypto trading demo in the parent folder (port 3510): no shared code, data or routes.</div></div>
  <div class="be-tabs">${TABS.map(([k, n]) => `<button class="${tab === k ? 'on' : ''}" data-tab="${k}">${n}</button>`).join('')}</div>
  <div id="tab">${({ overview, analytics, ai: aiTab, pipeline, ops }[tab] || overview)()}</div>`;
}

function overview() {
  const st = B.stores;
  return `<div class="grid g4">${[['Customer stores', st.length, st.filter((x) => x.status === 'live').length + ' live'], ['Products in the factory', B.products.length, B.products.filter((p) => p.status === 'live').length + ' live'], ['Subscriptions (sandbox)', st.reduce((a, x) => a + x.orders, 0), st.reduce((a, x) => a + x.rejected, 0) + ' rejected by rules'], ['AI recommendations logged', B.ai.counts.proposed, B.ai.counts.humanDecisions + ' human decisions']].map(([n, v, sub]) => `<div class="card kpi"><span>${n}</span><b>${v}</b><span class="small mut">${sub}</span></div>`).join('')}</div>
    <div class="card" style="margin-top:16px"><h3>Customer stores</h3><table><tr><th>Store</th><th>Firm</th><th>Theme</th><th>Status</th><th>Providers</th><th>Products</th><th>Orders</th><th>Raised</th><th>Distribution revenue</th><th></th></tr>
      ${st.map((x) => `<tr><td><b>${esc(x.name)}</b><div class="small mut">${esc(x.domain)}</div></td><td>${esc(x.firm)}</td><td>${(STORE_THEMES[x.theme] || {}).name || x.theme}</td><td>${statusChip(x.status === 'pending review' ? 'pending' : x.status)}</td><td>${x.providers}</td><td>${x.products}</td><td>${x.orders}</td><td>${usd(x.raised)}</td><td>${usd(x.revenue)}</td><td><a href="/portal?store=${x.id}" target="_blank">Storefront ↗</a></td></tr>`).join('')}</table></div>
    <div class="card" style="margin-top:16px"><h3>API routes by area</h3><div class="grid g3">${Object.entries(B.routes).map(([g, rs]) => `<div><b>/api/${esc(g)}</b> <span class="small mut">${rs.length}</span><div class="small mono mut">${rs.map(esc).join('<br>')}</div></div>`).join('')}</div></div>`;
}

function analytics() {
  const pp = ANALYTICS.productProfit(), g = ANALYTICS.growth(), sim = ANALYTICS.simulate(DATA.simulator);
  return `<p class="small mut">Every figure comes from the shared dataset (<span class="mono">data.js</span>: DATA + ANALYTICS). The Command Center, Performance Analytics, Simulator and AI Advisor read the same functions, so they always agree.</p>
    <div class="grid g4">${DATA.kpis.map((x) => `<div class="card kpi"><span>${esc(x.name)}</span><b>${fmt(x.value, x.fmt)}</b><span class="delta">${/^[−-]/.test(x.change) ? '▼' : '▲'} ${esc(x.change)}</span></div>`).join('')}</div>
    <div class="grid g2" style="margin-top:16px"><div class="card"><h3>Monthly revenue <span class="chip grey">Sample</span></h3>${CHART.line(DATA.months, { x: (p) => p.m, y: (p) => p.revenue, fmtv: k$, color: PAL.blue })}<div class="small mut">December vs November: +${Math.round(g * 100)}%</div></div>
      <div class="card"><h3>Revenue mix by category</h3>${CHART.pie(DATA.categories, { label: (c) => c.cat, value: (c) => c.revenue, fmtv: k$, center: 'Monthly revenue' })}</div>
      <div class="card"><h3>Product profit per month</h3>${CHART.bars(pp, { label: (p) => p.name, value: (p) => p.profit, color: (p) => (p.profit < 0 ? PAL.red : PAL.blue), fmtv: (v) => (v < 0 ? '−' : '') + '$' + (Math.abs(v) / 1000).toFixed(1) + 'k' })}</div>
      <div class="card"><h3>Analytics services</h3><table><tr><th>Service</th><th>Result now</th></tr>
        <tr><td class="mono">ANALYTICS.opportunities()</td><td>${ANALYTICS.opportunities().map((o) => esc(o.name) + ' ' + o.score).join(' · ')}</td></tr>
        <tr><td class="mono">ANALYTICS.simulate(default)</td><td>${usd(sim.total)} revenue · ${usd(sim.profit)} profit · ${Math.round(sim.margin * 100)}% margin · payback ${sim.payback ? sim.payback.toFixed(1) + ' months' : 'n/a'}</td></tr>
        <tr><td class="mono">ANALYTICS.share('Government debt')</td><td>${Math.round(ANALYTICS.share('Government debt') * 100)}% of revenue</td></tr>
        <tr><td class="mono">ANALYTICS.matchPartners('tsy')</td><td>${ANALYTICS.matchPartners('tsy').map((p) => esc(p.name) + (p.ok ? ' ✓' : ' ⛔')).join(' · ')}</td></tr>
        <tr><td class="mono">ANALYTICS.recommendations()</td><td>${ANALYTICS.recommendations().map((r) => esc(r.title)).join(' · ')}</td></tr></table>
        <div class="small mut" style="margin-top:8px">Formulas: admin revenue = assets × fee ÷ 12 · transaction revenue = volume × fee · profit = revenue − costs · payback = integration ÷ profit.</div></div></div>
    <div class="card" style="margin-top:16px"><h3>Root-cause analysis</h3><table><tr><th>Problem</th><th>Evidence</th><th>Possible cause</th><th>Recommended action</th><th>Expected impact</th><th>KPI</th></tr>${DATA.rootCauses.map((r) => `<tr><td><b>${esc(r.problem)}</b><div class="small mut">${esc(r.metric)}</div></td><td class="small">${esc(r.evidence)}</td><td>${esc(r.cause)}</td><td class="small">${esc(r.action)}</td><td>${esc(r.impact)}</td><td class="small">${esc(r.kpi)}</td></tr>`).join('')}</table></div>`;
}

function aiTab() {
  const counts = {}; B.ai.log.forEach((e) => { const a = (e.target || '').trim(); counts[a] = (counts[a] || 0) + 1; });
  const ag = (name) => { const d = DATA.agents.find((x) => x[0] === name); return `<a class="arc-a" href="${AGENT_LINK[name]}" title="${esc(d ? d[1] : '')}"><i>${AGENT_ICON[name] || '•'}</i><b>${esc(name)}</b><span class="small mut">${esc(d ? d[1] : '')}</span>${counts[name] ? `<span class="chip">${counts[name]} logged</span>` : ''}</a>`; };
  return `<div class="grid g2" style="align-items:start">
    <div class="card"><h3>Target AI architecture</h3><div class="arc">
      <div class="arc-l"><b>Digital Investment Studio</b><span class="small mut">Store-admin-style customer interface</span></div><div class="arc-v">↓</div>
      <div class="arc-l"><b>AI Business Advisor &amp; Supervisor</b><span class="small mut">Active provider: <b>${AI.current.name}</b> · ClaudeAIProvider ${AI.providers.claude.enabled ? 'enabled' : 'disabled until configured'} (Claude Agent SDK later)</span></div><div class="arc-v">↓</div>
      <div class="arc-g">${['Opportunity Agent', 'Market Intelligence Agent', 'Distribution Agent', 'Product Design Agent', 'Performance Agent', 'Compliance Agent', 'Integration Agent', 'Operations Agent'].map(ag).join('')}</div><div class="arc-v">↓</div>
      <div class="arc-l"><b>Shared data and analytics engine</b><span class="small mut">Mock datasets · deterministic financial calculations · business rules · RAG-ready knowledge base</span></div><div class="arc-v">↓</div>
      <div class="arc-l gate"><b>Human approval and security gateway</b><span class="small mut">Role policy on every call · approvals bound to the version hash · hash-chained audit</span></div><div class="arc-v">↓</div>
      <div class="arc-i">${['Token creation', 'Issuance', 'Clearing', 'Custody', 'Trading'].map((x) => `<span>${x}</span>`).join('')}</div><div class="arc-f">Financial infrastructure: simulated integrations</div></div></div>
    <div class="grid">
      <div class="card"><h3>AI governance (enforced by the server)</h3><div class="small">The AI role may only: ${B.ai.allowed.map((a) => `<span class="chip">${esc(a)}</span>`).join(' ')}</div>
        <div class="small" style="margin-top:8px">It can never: ${B.ai.never.map((a) => `<span class="chip bad">⛔ ${esc(a)}</span>`).join(' ')}</div>
        <div class="small mut" style="margin-top:8px">Commercial opportunity scores are kept separate from investment risk ratings. Core workflows run without AI.</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px">${[['approve.compliance', 'Ask AI to approve a product'], ['token.mint', 'Ask AI to mint tokens'], ['funds.release', 'Ask AI to release money'], ['ai.analyze', 'Ask AI to analyse']].map(([a, n]) => `<button class="sm ghost" data-try="${a}">${n}</button>`).join('')}</div><div id="tryOut" class="small" style="margin-top:8px"></div></div>
      <div class="card"><h3>5-minute interview scenario</h3><ol class="scn">${SCENARIO.map(([n, h], i) => `<li><a href="${h}">${i + 1}. ${esc(n)} →</a></li>`).join('')}</ol></div>
      <div class="card"><h3>AI activity log <span class="small mut">${B.ai.counts.proposed} proposed · ${B.ai.counts.humanDecisions} human decisions · ${B.ai.counts.denied} denied</span></h3>
        ${B.ai.log.length ? `<table><tr><th>When</th><th>Who</th><th>Action</th><th>Decision</th><th>Detail</th></tr>${B.ai.log.slice(0, 15).map((e) => `<tr><td class="small">${new Date(e.ts).toLocaleTimeString()}</td><td>${esc(e.actor)}</td><td class="mono small">${esc(e.action)}</td><td>${statusChip(e.decision === 'OK' ? 'proposed' : e.decision.toLowerCase())}</td><td class="small">${esc(e.target)} ${esc(e.detail).slice(0, 90)}</td></tr>`).join('')}</table>` : '<p class="mut small">No AI activity yet. Open the Command Center: its three recommendations are logged here.</p>'}</div>
    </div></div>`;
}

const pipeline = pipelineHTML;

function ops() {
  return `<div class="grid g2"><div class="card"><h3>Financial operations</h3><p class="small mut">Exceptions, settlement, AI guardrail tests and the full audit chain live in the Control room.</p><a class="btn" href="/control">Open Financial Operations →</a></div>
    <div class="card"><h3>Products and approvals</h3><table><tr><th>Product</th><th>Version</th><th>Approvals</th><th>Status</th></tr>${B.products.map((p) => `<tr><td>${esc(p.name)}</td><td>v${p.version}</td><td>${p.approvals}/4</td><td>${statusChip(p.status)}</td></tr>`).join('')}</table></div></div>`;
}

document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-tab],[data-try]'); if (!t) return;
  if (t.dataset.tab) { tab = t.dataset.tab; history.replaceState(null, '', '#' + tab); render(); Voice.say({ overview: 'Backend overview: customer stores, products and API routes.', analytics: 'Analytics: every figure comes from the shared dataset.', ai: 'AI backend: the agents, the governance rules and the activity log.', ops: 'Operations and audit.' }[tab]); return; }
  if (t.dataset.try) { const r = await api('POST', '/api/ai/attempt', { action: t.dataset.try, target: 'demo product' }, 'ai'); $('#tryOut').innerHTML = `${r.decision === 'DENIED' ? '⛔' : '✅'} <b>${r.decision}</b> ${esc(r.message || 'AI may do this: it only prepares analysis for a human.')}`; B = await api('GET', '/api/backend', null, 'ops'); }
});
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.some(([k]) => k === h)) { tab = h; render(); window.scrollTo(0, 0); } });
window.__lastLine = 'This is the backend of the Digital Investment Studio. Overview, analytics, the AI backend and operations.';
load();
