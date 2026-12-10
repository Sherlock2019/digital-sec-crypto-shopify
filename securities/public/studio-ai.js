// Studio V2 screens: Command Center, Opportunity Radar, Market Intelligence, Partner Matchmaker, Profitability Simulator,
// Performance Analytics, Settings. Every number comes from DATA / ANALYTICS (data.js); every AI line shows its evidence.
const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)) };
const logAI = (agent, text, decision = 'proposed') => api('POST', '/api/ai/log', { agent, text, decision }, decision === 'proposed' ? 'ai' : 'distributor').catch(() => {});
const recoCard = (r, state) => `<div class="card reco" id="${r.id}"><div style="display:flex;gap:8px;align-items:center"><span class="chip">${esc(r.agent)}</span><h3 style="margin:0;flex:1">${esc(r.title)}</h3>${state ? `<span class="chip ${state === 'dismissed' ? 'grey' : 'ok'}">${state}</span>` : ''}</div>
  <dl><dt>Why</dt><dd>${esc(r.why)}</dd><dt>Expected impact</dt><dd>${esc(r.impact)}${r.assumption ? ' <span class="chip warn">assumption</span>' : ''}</dd><dt>Evidence</dt><dd class="small">${esc(r.evidence)}</dd><dt>Next action</dt><dd>${esc(r.next)}</dd></dl>
  <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="sm" data-rgo="${r.go}">Analyze opportunity</button><button class="sm ghost" data-rdata="${r.id}">View supporting data</button><button class="sm ghost" data-rplan="${r.id}">Create action plan</button><button class="sm ghost" data-rassign="${r.id}">Assign to team</button><button class="sm ghost" data-rdismiss="${r.id}">Dismiss recommendation</button></div><div class="rd"></div></div>`;

// ---------------- AI Business Command Center ----------------
VIEWS.command = () => {
  const recos = ANALYTICS.recommendations(), st = LS.get('ss-reco', {}), gov = ANALYTICS.share('Government debt'), g = ANALYTICS.growth();
  const pipe = V.d.pipeline;
  const summary = `Revenue reached ${usd(DATA.months[5].revenue)} in December, up ${Math.round(g * 100)}% on November and up ${Math.round((DATA.months[5].revenue / DATA.months[0].revenue - 1) * 100)}% since July. Government debt products drive ${Math.round(gov * 100)}% of revenue. ${ANALYTICS.productProfit().filter((p) => p.profit < 0).length} product is loss-making. The ${ANALYTICS.opportunities()[0].name} is the strongest new opportunity.`;
  const k$ = (v) => '$' + Math.round(v / 1000) + 'k', profit = ANALYTICS.productProfit();
  view.innerHTML = title('AI Business Command Center', 'Your digital investment business at a glance. All figures are simulated.') + PRO.ticker() + `
    <div class="charts-top">
    <div class="grid g3">
      <div class="card"><h3>Revenue trend <span class="chip grey">Sample</span></h3>${CHART.line(DATA.months, { x: (p) => p.m, y: (p) => p.revenue, fmtv: k$, color: PAL.blue })}</div>
      <div class="card"><h3>Revenue mix · December</h3>${CHART.pie(DATA.categories, { label: (c) => c.cat, value: (c) => c.revenue, fmtv: k$, center: 'Monthly revenue' })}</div>
      <div class="card"><h3>Capital raised by category</h3>${CHART.pie(DATA.categories, { label: (c) => c.cat, value: (c) => c.capital, fmtv: musd, center: 'Capital raised' })}</div>
    </div>
    <div class="grid g2" style="margin-top:16px">
      <div class="card"><h3>Revenue vs operating cost by category</h3>${CHART.pair(DATA.categories, { label: (c) => c.cat, a: (c) => c.revenue, b: (c) => c.cost, names: ['Revenue', 'Operating cost'], fmtv: k$ })}</div>
      <div class="card"><h3>Product profit per month</h3>${CHART.bars(profit, { label: (p) => p.name, value: (p) => p.profit, color: (p) => (p.profit < 0 ? PAL.red : PAL.blue), fmtv: (v) => (v < 0 ? '−' : '') + '$' + (Math.abs(v) / 1000).toFixed(1) + 'k' })}
        <div class="legend" style="margin:8px 0 0"><span><i style="background:${PAL.blue}"></i>Profit</span><span><i style="background:${PAL.red}"></i>Loss</span></div></div>
    </div>
    <div class="card" style="margin-top:16px"><h3>Revenue by distribution partner</h3>${CHART.pie(DATA.partnerRevenue.slice(0, 4).concat([{ name: 'All other partners', revenue: DATA.partnerRevenue.slice(4).reduce((s, p) => s + p.revenue, 0) }]), { label: (p) => p.name, value: (p) => p.revenue, fmtv: k$, center: 'Partner revenue' })}</div>
    </div>
    <div class="grid g4" style="margin-top:16px">${DATA.kpis.map((k) => `<div class="card kpi" data-tip="${esc(k.name)} · monthly change ${esc(k.change)}"><span>${esc(k.name)}</span><b style="font-variant-numeric:tabular-nums">${fmt(k.value, k.fmt)}</b><span class="delta">▲ ${esc(k.change)}</span></div>`).join('')}</div>
    <div class="card" style="margin-top:16px;border-left:4px solid var(--acc)"><div style="display:flex;gap:8px;align-items:center"><span class="chip">✦ AI executive summary</span><span class="small mut">Supervisor Agent · from the shared demo data</span></div><p style="margin:10px 0 0;font-size:15.5px">${esc(summary)}</p></div>
    <h2 style="margin-top:22px">Top three recommended business actions</h2>
    <div class="grid">${recos.map((r) => recoCard(r, st[r.id])).join('')}</div>
    <div class="card" style="margin-top:16px"><h3>Product launch pipeline</h3><div class="grid g5" style="grid-template-columns:repeat(6,1fr)">${pipe.stages.map((s, i) => `<a href="#products" class="card kpi" style="text-align:center"><b>${pipe.items.filter((x) => x.stage === i).length}</b><span>${s}</span></a>`).join('')}</div></div>`;
  say(`Good morning. ${summary} I have three recommendations for you.`);
  recos.forEach((r) => logAI(r.agent, r.title));
};

// ---------------- Opportunity Radar ----------------
VIEWS.radar = () => {
  const ops = ANALYTICS.opportunities(), sort = V.rsort || 'score', sel = V.params.get('o') || V.rsel;
  const rows = [...ops].sort((a, b) => sort === 'revenue' ? b.monthly - a.monthly : sort === 'assets' ? b.assets - a.assets : b.score - a.score);
  const o = ops.find((x) => x.key === sel);
  view.innerHTML = title('AI Opportunity Radar', 'Commercial opportunities ranked by a deterministic weighted score. Fictional scenarios.') + `
    <div class="card small" style="margin-bottom:14px"><b>Score</b> = market demand 30% + distribution partner demand 25% + revenue potential 20% + implementation feasibility 15% + competitive differentiation 10%.
      <b>Regulatory eligibility is a separate mandatory gate:</b> a high score never overrides a regulatory restriction. The commercial score is not an investment risk rating.</div>
    <div class="grid g3">${rows.slice(0, 6).map((x) => `<div class="card pcard" style="${x.key === sel ? 'border-color:var(--acc);box-shadow:0 0 0 2px var(--soft)' : ''}"><div class="top"><div class="lg" style="font-weight:800;color:var(--acc)">${x.score}</div><div><b>${esc(x.name)}</b><div class="small mut">Demand: ${x.demand}</div></div></div>
      <div class="small">${musd(x.assets)} potential assets · <span class="earn">${usd(x.monthly)}/month</span></div><div class="score" style="width:100%"><i style="width:${x.score}%"></i></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="sm" data-osel="${x.key}">Analyze with AI</button><button class="sm ghost" data-osim="${x.key}">Simulate profitability</button></div></div>`).join('')}</div>
    <div class="card" style="margin-top:16px"><div style="display:flex;align-items:center;gap:10px"><h3 style="margin:0;flex:1">All opportunities</h3><span class="small mut">Sort by</span>${[['score', 'Score'], ['revenue', 'Revenue'], ['assets', 'Assets']].map(([k, l]) => `<button class="pill ${sort === k ? 'on' : ''}" data-rsort="${k}">${l}</button>`).join('')}</div>
      <table><tr><th>Opportunity</th><th>Market demand</th><th>Opportunity score</th><th>Potential assets</th><th>Est. monthly revenue</th><th></th></tr>${rows.map((x) => `<tr><td><b>${esc(x.name)}</b></td><td>${x.demand}</td><td><b>${x.score}</b></td><td>${musd(x.assets)}</td><td>${usd(x.monthly)}</td><td><button class="sm ghost" data-osel="${x.key}">Details</button></td></tr>`).join('')}</table></div>
    ${o ? `<div class="card reco" style="margin-top:16px" id="odetail"><div style="display:flex;gap:8px;align-items:center"><span class="chip">Opportunity Agent</span><h2 style="margin:0;flex:1">${esc(o.name)} · score ${o.score}</h2></div>
      <dl><dt>Why it exists</dt><dd>${esc(o.why)}</dd><dt>Target segments</dt><dd>${o.segments.join(', ')}</dd><dt>Competing products</dt><dd>${o.competitors.join(', ')}</dd><dt>Potential partners</dt><dd>${o.partners.join(', ')} <span class="mut small">(hypothetical prospects)</span></dd>
      <dt>Implementation cost</dt><dd>${usd(o.cost)} one-time (estimate)</dd><dt>Revenue assumptions</dt><dd>${esc(o.assumptions)} <span class="chip warn">assumption</span></dd><dt>Risks</dt><dd>${o.risks.map(esc).join(' · ')}</dd><dt>Template</dt><dd>${esc(TEMPLATES.find((t) => t.key === o.template).name)}</dd>
      <dt>Score breakdown</dt><dd class="small">${Object.entries(DATA.weights).map(([k, w]) => `${k} ${o.f[k]} × ${w * 100}% = ${(o.f[k] * w).toFixed(1)}`).join(' · ')}</dd></dl>
      <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="sm ghost" data-osim="${o.key}">Simulate profitability</button><button class="sm ghost" data-ofind="${o.key}">Find distribution partners</button><button class="sm" data-ocreate="${o.key}">Create digital investment</button></div></div>` : ''}`;
  if (o) { $('#odetail').scrollIntoView({ behavior: 'smooth' }); say(`${o.name}: score ${o.score}. ${o.why} Next, simulate profitability or create the digital investment.`); logAI('Opportunity Agent', `${o.name} scored ${o.score}`); }
  else say('The Opportunity Radar ranks six fictional opportunities. Click Analyze with AI on any card to see why.');
};

// ---------------- Market Intelligence ----------------
VIEWS.market = () => {
  view.innerHTML = title('Market Intelligence', 'Trends and competitor signals from the Market Intelligence Agent. Directional and unverified in demo mode.') + `
    <div class="card"><table><tr><th>Trend</th><th>Signal</th><th>Business impact</th><th>Relevant for</th></tr>${DATA.market.map((m) => `<tr><td><b>${esc(m.trend)}</b></td><td class="small">${esc(m.signal)}</td><td><span class="chip ${m.impact === 'High' ? 'ok' : m.impact === 'Negative' ? 'bad' : 'warn'}">${m.impact}</span></td><td>${esc(m.for)}</td></tr>`).join('')}</table></div>
    <div class="grid g2" style="margin-top:16px"><div class="card"><h3>Revenue share by category</h3>${CHART.bars(DATA.categories, { label: (c) => c.cat, value: (c) => ANALYTICS.share(c.cat) * 100, fmtv: (v) => Math.round(v) + '%', max: 100 })}</div>
    <div class="card"><h3>Competitive landscape</h3><table>${DATA.opportunities.map((o) => `<tr><td><b>${esc(o.name)}</b></td><td class="small">${o.competitors.join(', ')}</td></tr>`).join('')}</table></div></div>`;
  say('Market intelligence: tokenized Treasury and private credit show the strongest signals; office real estate is weak.');
};

// ---------------- AI Partner Matchmaker ----------------
VIEWS.matchmaker = () => {
  const pipe = LS.get('ss-pipe', { 'Interactive Brokers': 3, 'Wealth Manager A': 5, 'Regional Bank B': 6, HashKey: 1 });
  const opp = V.params.get('opp'), focus = opp ? ANALYTICS.matchPartners(opp).map((p) => p.name) : [];
  const list = [...DATA.partners].sort((a, b) => (focus.includes(b.name) - focus.includes(a.name)) || b.score - a.score);
  const open = V.mopen;
  view.innerHTML = title('AI Partner Matchmaker', 'A B2B marketplace of potential distribution platforms, like a supplier catalog in reverse.') + `
    <div class="card flag" style="margin-bottom:14px">These are <b>hypothetical prospects</b>, not confirmed partnerships, distribution agreements or verified integration capabilities. In demo mode no external message or transaction is ever sent.</div>
    ${opp ? `<p>Showing best matches for <b>${esc(DATA.opportunities.find((o) => o.key === opp).name)}</b> first.</p>` : ''}
    <div class="grid g4">${list.map((p) => `<div class="card pcard" style="${focus.includes(p.name) ? 'border-color:var(--acc)' : ''}"><div class="top"><div class="lg" style="font-weight:800;color:var(--acc)">${p.score}</div><div><b>${esc(p.name)}</b><div class="small mut">${esc(p.segment)}</div></div></div>
      <div class="small"><b>Markets:</b> ${p.markets.join(', ')}</div><div class="small"><b>Product fit:</b> ${esc(p.product)}</div>
      <div class="small"><b>Eligibility:</b> ${p.ok ? '<span class="chip ok">Eligible</span>' : '<span class="chip warn">Gate</span>'} ${esc(p.eligibility)}</div>
      <div class="small"><b>Effort:</b> ${esc(p.effort)} · <b>Potential:</b> <span class="earn">${usd(p.potential)}/mo</span></div>
      <div class="small mut">Stage: <b>${pipe[p.name] != null ? DATA.pipelineStages[pipe[p.name]] : 'not in pipeline'}</b></div>
      <div style="display:flex;gap:5px;flex-wrap:wrap"><button class="sm ghost" data-mview="${esc(p.name)}">View partner profile</button><button class="sm ghost" data-melig="${esc(p.name)}">Check eligibility</button><button class="sm" data-mprop="${esc(p.name)}">Generate partnership proposal</button>
        <button class="sm ghost" data-msim="${esc(p.name)}">Simulate distribution revenue</button><button class="sm ghost" data-mint="${esc(p.name)}">Request integration</button>${pipe[p.name] == null ? `<button class="sm ghost" data-madd="${esc(p.name)}">Add to sales pipeline</button>` : ''}</div>
      ${open === p.name ? `<div class="small" style="border-top:1px solid var(--line);padding-top:8px"><b>AI match explanation:</b> ${esc(p.name)} serves ${esc(p.segment.toLowerCase())} in ${p.markets.join(', ')}; our catalog has ${esc(p.product.toLowerCase())}-compatible products; integration via ${esc(p.integration)}. Score ${p.score} from customer fit, market overlap and integration effort (mock).</div>` : ''}</div>`).join('')}</div>
    <h2 style="margin-top:24px">Sales pipeline</h2>
    <div class="kan">${DATA.pipelineStages.map((s, i) => `<div class="col"><h4>${s}</h4>${Object.entries(pipe).filter(([, v]) => v === i).map(([n]) => `<div class="it"><b>${esc(n)}</b><div style="display:flex;gap:4px;margin-top:6px">${i > 0 ? `<button class="sm ghost" data-mmove="${esc(n)}" data-dir="-1" aria-label="Move back">←</button>` : ''}${i < 6 ? `<button class="sm ghost" data-mmove="${esc(n)}" data-dir="1" aria-label="Move forward">→</button>` : ''}</div></div>`).join('')}</div>`).join('')}</div>
    <div id="mout"></div>`;
  say('The partner matchmaker ranks eight hypothetical distribution platforms. Generate a partnership proposal or add a prospect to your sales pipeline. Nothing is sent outside.');
};
function proposal(p) {
  const opp = ANALYTICS.opportunities().find((o) => o.partners.some((n) => p.name.startsWith(n))) || ANALYTICS.opportunities()[0];
  return `DRAFT — not sent (demo mode)\n\nTo: ${p.name} partnerships team\nSubject: Distribution proposal — ${opp.name}\n\nWhy you: your ${p.segment.toLowerCase()} in ${p.markets.join(', ')} match the target segments (${opp.segments.join(', ')}).\nProduct: ${opp.name} (${musd(opp.assets)} target size), delivered as a permissioned digital security.\nIntegration: ${p.integration}; estimated effort ${p.effort}. We provide a sandbox and certification tests.\nCommercials (assumption): distribution fee share; estimated ${usd(p.potential)} monthly potential for both sides.\nCompliance: ${p.eligibility}. Final eligibility requires both compliance teams' review.\nNext step: 45-minute discovery call.`;
}

// ---------------- Profitability Simulator ----------------
VIEWS.simulator = () => {
  const opp = V.params.get('opp') && DATA.opportunities.find((o) => o.key === V.params.get('opp'));
  const partner = V.params.get('partner') && DATA.partners.find((p) => p.name === V.params.get('partner'));
  const P = V.sim || { ...DATA.simulator, ...(opp ? { assets: opp.assets, volume: opp.assets / 5 } : {}), ...(partner ? { assets: partner.potential * 12 / DATA.simulator.adminFee, volume: partner.potential * 40 } : {}) };
  V.sim = P;
  const r = ANALYTICS.simulate(P), sc = ANALYTICS.scenarios(P);
  const field = (k, label, step, f = (v) => v) => `<label>${label}</label><input type="number" data-sim="${k}" value="${f(P[k])}" step="${step}" min="0">`;
  view.innerHTML = title('AI Profitability Simulator', `Deterministic calculator${opp ? ' · prefilled from ' + esc(opp.name) : partner ? ' · prefilled from ' + esc(partner.name) : ' · default mock scenario'}. No LLM arithmetic.`) + `
    <div class="grid g2"><div class="card"><h3>Inputs</h3>
      ${field('assets', 'Assets under administration (USD)', 1e6)}${field('adminFee', 'Annual administration fee (%)', 0.05, (v) => +(v * 100).toFixed(3))}
      ${field('volume', 'Monthly transaction volume (USD)', 1e6)}${field('txFee', 'Transaction fee (%)', 0.01, (v) => +(v * 100).toFixed(3))}
      ${field('opCost', 'Monthly operating costs (USD)', 1000)}${field('integration', 'One-time integration cost (USD)', 1000)}
      <div style="display:flex;gap:8px;margin-top:12px"><button class="ghost sm" data-act="simreset">Reset to default</button><button class="sm" data-act="simsave">Save scenario</button></div></div>
    <div class="card"><h3>Results (baseline)</h3><table>
      <tr><td>Monthly administration revenue <div class="small mut">assets × annual fee ÷ 12</div></td><td><b>${usd(r.admin)}</b></td></tr>
      <tr><td>Monthly transaction revenue <div class="small mut">volume × transaction fee</div></td><td><b>${usd(r.tx)}</b></td></tr>
      <tr><td>Monthly total revenue</td><td><b>${usd(r.total)}</b></td></tr>
      <tr><td>Monthly operating profit <div class="small mut">total − operating costs</div></td><td><b style="color:${r.profit >= 0 ? 'var(--ok)' : 'var(--bad)'}">${usd(r.profit)}</b></td></tr>
      <tr><td>Operating margin</td><td><b>${Math.round(r.margin * 100)}%</b></td></tr>
      <tr><td>Payback period <div class="small mut">integration cost ÷ monthly profit</div></td><td><b>${r.payback == null ? 'Not profitable' : r.payback.toFixed(1) + ' months'}</b></td></tr></table></div></div>
    <div class="card" style="margin-top:16px"><h3>Scenarios</h3><div class="small mut">Pessimistic: −30% assets and volume, +15% costs. Optimistic: +30% assets and volume, −5% costs.</div>
      <table><tr><th>Scenario</th><th>Total revenue</th><th>Operating profit</th><th>Margin</th><th>Payback</th></tr>${sc.map((s) => `<tr><td><b>${s.name}</b></td><td>${usd(s.total)}</td><td>${usd(s.profit)}</td><td>${Math.round(s.margin * 100)}%</td><td>${s.payback == null ? '—' : s.payback.toFixed(1) + ' mo'}</td></tr>`).join('')}</table>
      ${CHART.bars(sc, { label: (s) => s.name, value: (s) => Math.max(0, s.profit), fmtv: usd })}</div>
    ${opp ? `<div style="margin-top:14px;display:flex;gap:8px"><a class="btn" href="/launch?template=${opp.template}&idea=${encodeURIComponent('Raise ' + musd(opp.assets) + ' for a ' + opp.name)}">Create this digital investment →</a><a class="btn ghost" href="#matchmaker?opp=${opp.key}">Find distribution partners</a></div>` : ''}`;
  say(`Baseline: ${usd(r.total)} monthly revenue, ${usd(r.profit)} operating profit, ${Math.round(r.margin * 100)} percent margin${r.payback ? ', payback in ' + r.payback.toFixed(1) + ' months' : ''}.`);
};

// ---------------- Performance Analytics ----------------
VIEWS.analytics = () => {
  const F = V.af || { range: '6', product: 'All', cat: 'All', partner: 'All', market: 'All', segment: 'All' };
  const months = DATA.months.slice(-+F.range);
  const prods = ANALYTICS.productProfit().filter((p) => (F.product === 'All' || p.name === F.product) && (F.cat === 'All' || p.cat === F.cat) && (F.partner === 'All' || p.partner === F.partner) && (F.market === 'All' || p.market === F.market) && (F.segment === 'All' || p.segment === F.segment));
  const sel = (k, label, opts) => `<div><label>${label}</label><select data-af="${k}">${['All', ...opts].map((o) => `<option ${F[k] === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>`;
  const uniq = (f) => [...new Set(DATA.products.map(f))];
  const live = V.d.products.filter((p) => p.status === 'live');
  view.innerHTML = title('Performance Analytics', 'Revenue, volume and profitability. Sample data is labelled; live demo data comes from this sandbox.') + `
    <div class="card"><div class="grid" style="grid-template-columns:repeat(6,1fr)"><div><label>Date range</label><select data-af="range">${[['3', 'Last 3 months'], ['6', 'Last 6 months']].map(([v, l]) => `<option value="${v}" ${F.range === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      ${sel('product', 'Investment product', uniq((p) => p.name))}${sel('cat', 'Asset category', uniq((p) => p.cat))}${sel('partner', 'Distribution partner', uniq((p) => p.partner))}${sel('market', 'Geographic market', uniq((p) => p.market))}${sel('segment', 'Customer segment', uniq((p) => p.segment))}</div></div>
    <div class="grid g4" style="margin-top:16px">${[['Revenue (period)', usd(months.reduce((s, m) => s + m.revenue, 0))], ['Transaction volume (period)', musd(months.reduce((s, m) => s + m.volume, 0))], ['Filtered products: revenue / month', usd(prods.reduce((s, p) => s + p.revenue, 0))], ['Filtered products: profit / month', usd(prods.reduce((s, p) => s + p.profit, 0))]].map(([a, b]) => `<div class="card kpi"><span>${a}</span><b>${b}</b><span class="chip grey" style="font-size:11px">Sample data</span></div>`).join('')}</div>
    <div class="grid g2" style="margin-top:16px"><div class="card"><h3>Monthly revenue <span class="chip grey">Sample</span></h3>${CHART.line(months, { x: (p) => p.m, y: (p) => p.revenue, fmtv: (v) => '$' + Math.round(v / 1000) + 'k' })}</div>
      <div class="card"><h3>Monthly transaction volume <span class="chip grey">Sample</span></h3>${CHART.line(months, { x: (p) => p.m, y: (p) => p.volume, fmtv: (v) => '$' + Math.round(v / 1e6) + 'M' })}</div></div>
    <div class="card" style="margin-top:16px"><h3>Products <span class="chip grey">Sample</span></h3><table><tr><th>Product</th><th>Category</th><th>Partner</th><th>Market</th><th>Revenue</th><th>Cost</th><th>Profit</th><th>Margin</th></tr>
      ${prods.map((p) => `<tr><td>${esc(p.name)}</td><td>${p.cat}</td><td class="small">${esc(p.partner)}</td><td>${p.market}</td><td>${usd(p.revenue)}</td><td>${usd(p.cost)}</td><td style="color:${p.profit < 0 ? 'var(--bad)' : 'inherit'}">${usd(p.profit)}</td><td>${Math.round(p.margin * 100)}%</td></tr>`).join('') || '<tr><td colspan="8" class="mut">No product matches these filters.</td></tr>'}</table></div>
    <div class="card" style="margin-top:16px"><h3>This sandbox <span class="chip">Live demo data</span></h3><span class="small">${live.length} published products · ${usd(live.reduce((s, p) => s + (p.raised || 0), 0))} raised · ${V.d.portalOrders} portal subscriptions · ${V.d.brokers.filter((b) => b.status === 'live').length} active brokers</span></div>
    <h2 style="margin-top:22px">AI root-cause analysis</h2>
    <div class="grid g2">${DATA.rootCauses.map((c) => `<div class="card reco"><h3 style="margin:0">${esc(c.problem)}</h3><dl><dt>Evidence</dt><dd>${esc(c.metric)}. ${esc(c.evidence)}</dd><dt>Possible cause</dt><dd>${esc(c.cause)}</dd><dt>Action</dt><dd>${esc(c.action)}</dd><dt>Expected impact</dt><dd>${esc(c.impact)} <span class="chip warn">assumption</span></dd><dt>Verify with</dt><dd>${esc(c.kpi)}</dd></dl></div>`).join('')}</div>`;
  LS.set('ss-af', F);
};

// ---------------- Settings ----------------
VIEWS.settings = () => {
  const cur = localStorage.getItem('ss-ai') || 'mock';
  view.innerHTML = title('Settings', 'AI provider, agents and governance.') + `
    <div class="grid g2"><div class="card"><h3>AI provider</h3>
      <label class="opt ${cur === 'mock' ? 'on' : ''}" style="cursor:pointer"><input type="radio" name="prov" value="mock" ${cur === 'mock' ? 'checked' : ''} style="width:auto"> <b style="display:inline">MockAIProvider</b> <span class="chip ok">enabled</span><div class="small mut">Deterministic answers from the shared demo data.</div></label>
      <label class="opt" style="margin-top:8px;opacity:.6"><input type="radio" name="prov" value="claude" disabled style="width:auto"> <b style="display:inline">ClaudeAIProvider</b> <span class="chip grey">not configured</span><div class="small mut">Future: Claude Agent SDK on the server, bounded MCP tools, approved RAG sources. Needs a server-side key; the browser never holds it.</div></label>
      <p class="small mut">Core workflows (templates, wizard, approvals, portal) keep working with AI off.</p></div>
    <div class="card"><h3>AI governance</h3><ul class="small"><li>AI cannot approve securities or distribution (server-enforced).</li><li>AI cannot execute transactions or access private keys.</li><li>No personalised investment recommendations.</li><li>Commercial opportunity scores are separate from risk ratings.</li><li>Every recommendation and human decision is logged in the audit trail.</li><li>Mock data, assumptions and verified facts are labelled.</li></ul></div></div>
    <div class="card" style="margin-top:16px"><h3>Logical agents</h3><table>${DATA.agents.map(([a, r]) => `<tr><td><b>${a}</b></td><td>${r}</td><td><span class="chip ok">mock</span></td></tr>`).join('')}</table></div>
    <div class="card" style="margin-top:16px"><h3>Saved drafts</h3>${(LS.get('ss-plans', [])).map((p) => `<div class="check"><span>📝</span><div class="t small">${esc(p.text)}<div class="mut">${p.ts.slice(0, 16).replace('T', ' ')} · ${p.status}</div></div></div>`).join('') || '<p class="mut small">No draft action plans yet.</p>'}<button class="sm ghost" data-act="clearlocal">Clear saved demo state</button></div>`;
};

// storefront preview under the marketplace (approved products only)
const _catalog = VIEWS.catalog;
VIEWS.catalog = () => {
  _catalog();
  const s = V.d.store, inStore = V.d.catalog.filter((i) => i.inStore);
  view.insertAdjacentHTML('beforeend', `<h2 style="margin-top:24px">Storefront preview</h2><div class="small mut" style="margin-bottom:8px">How approved products appear on your branded portal. Purchases are disabled in the sandbox.</div>
    <div class="preview"><div class="pv-h" style="background:${s.color}">${esc(s.name)}<span class="small">Demo investor</span></div><div class="pv-hero"><b>${esc(s.tagline)}</b>
    <div class="grid g3" style="margin-top:12px">${inStore.map((i) => `<div class="card small"><b>${esc(i.name)}</b><div class="mut">${esc(i.yield)} · min ${usd(i.minTicket)}</div><button class="sm" disabled>Invest (disabled in sandbox)</button></div>`).join('') || '<span class="mut small">No products with granted distribution rights yet.</span>'}</div></div></div>`);
};

// target AI architecture on the infrastructure page
const _how = VIEWS.how;
VIEWS.how = () => {
  _how();
  const box = (t, s = '') => `<div class="box"><b>${t}</b>${s ? `<div class="small mut">${s}</div>` : ''}</div>`;
  view.insertAdjacentHTML('afterbegin', `<h2>Target AI architecture</h2><div class="card" style="margin-bottom:24px">
    ${box('Digital Investment Studio', 'Shopify-style customer interface')}<div class="arrow">↓</div>${box('AI Business Advisor & Supervisor', 'MockAIProvider now · ClaudeAIProvider (Claude Agent SDK) later')}<div class="arrow">↓</div>
    <div class="grid g3">${['Opportunity Agent', 'Market Intelligence Agent', 'Distribution Agent', 'Product Design Agent', 'Performance Agent', 'Compliance Agent'].map((a) => box(a)).join('')}</div><div class="arrow">↓</div>
    ${box('Shared data and analytics engine', 'Mock datasets · deterministic financial calculations · business rules · RAG-ready knowledge base')}<div class="arrow">↓</div>
    <div class="gate" style="text-align:center"><b>Human approval and security gateway</b></div><div class="arrow">↓</div>
    <div class="grid g5">${['Token creation', 'Issuance', 'Clearing', 'Custody', 'Trading'].map((a) => box(a)).join('')}</div><div class="small mut" style="text-align:center;margin-top:8px">Regulated financial infrastructure: simulated integrations</div></div>`);
  // End-to-end architecture first (same diagram as Backend › Data & AI pipeline)
  view.insertAdjacentHTML('afterbegin', `<div class="pl-head" id="arch-e2e"><h2>AI integration &amp; end-to-end data / AI pipeline</h2><p class="mut">From data ingestion to AI agents, digital asset operations and business outcomes.</p></div>
    <div class="card" style="margin-bottom:24px">${pipelineHTML()}</div>`);
  const t = view.querySelector(':scope > .title'); if (t) view.prepend(t); // page title stays first
  t?.querySelector('h1') && (t.querySelector('h1').textContent = 'Blockchain infrastructure & architecture');
};

// ---------------- actions for V2 screens ----------------
view.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.sim) { const k = t.dataset.sim; let v = +t.value; if (!(v >= 0)) v = 0; if (k === 'adminFee' || k === 'txFee') v /= 100; V.sim = { ...V.sim, [k]: v }; VIEWS.simulator(); }
  if (t.dataset.af) { V.af = { ...(V.af || LS.get('ss-af', null) || { range: '6', product: 'All', cat: 'All', partner: 'All', market: 'All', segment: 'All' }), [t.dataset.af]: t.value }; VIEWS.analytics(); }
  if (t.name === 'prov') localStorage.setItem('ss-ai', t.value);
});
view.addEventListener('click', async (e) => {
  const t = e.target.closest('button'); if (!t) return; const ds = t.dataset;
  const recos = () => ANALYTICS.recommendations(), mark = (id, s) => { const st = LS.get('ss-reco', {}); st[id] = s; LS.set('ss-reco', st); };
  const pipe = () => LS.get('ss-pipe', { 'Interactive Brokers': 3, 'Wealth Manager A': 5, 'Regional Bank B': 6, HashKey: 1 });
  const out = (html) => { const m = $('#mout'); if (m) { m.innerHTML = html; m.scrollIntoView({ behavior: 'smooth' }); } };
  // command center
  if (ds.rgo) { location.hash = ds.rgo === 'simulator' ? 'simulator?opp=' + ANALYTICS.opportunities()[0].key : ds.rgo === 'matchmaker' ? 'matchmaker?opp=tsy' : ds.rgo; return; }
  if (ds.rdata) { const r = recos().find((x) => x.id === ds.rdata); t.closest('.reco').querySelector('.rd').innerHTML = `<div class="small" style="margin-top:10px">${r.id === 'R1' ? CHART.bars(DATA.categories, { label: (c) => c.cat, value: (c) => c.revenue, fmtv: usd }) : r.id === 'R2' ? CHART.bars(ANALYTICS.opportunities(), { label: (o) => o.name, value: (o) => o.score, fmtv: (v) => v + '/100', max: 100 }) : CHART.bars(ANALYTICS.productProfit(), { label: (p) => p.name, value: (p) => p.revenue, fmtv: usd })}</div>`; return; }
  if (ds.rplan) { const r = recos().find((x) => x.id === ds.rplan); if (!confirm('Save a draft action plan? Nothing is executed.')) return; savePlan(`${r.title}: 1) ${r.next}; 2) validate assumptions with Finance; 3) Compliance check; 4) review KPI in 30 days`); mark(r.id, 'plan drafted'); logAI(r.agent, r.title, 'planned'); toast('Draft action plan saved (Settings → Saved drafts)'); VIEWS.command(); return; }
  if (ds.rassign) { const r = recos().find((x) => x.id === ds.rassign); const who = prompt('Assign to (team or person):', 'Distribution team'); if (!who) return; mark(r.id, 'assigned to ' + who); logAI(r.agent, r.title + ' → ' + who, 'assigned'); VIEWS.command(); return; }
  if (ds.rdismiss) { const r = recos().find((x) => x.id === ds.rdismiss); mark(r.id, 'dismissed'); logAI(r.agent, r.title, 'dismissed'); VIEWS.command(); return; }
  // radar
  if (ds.osel) { V.rsel = ds.osel; V.params = new URLSearchParams(); VIEWS.radar(); return; }
  if (ds.rsort) { V.rsort = ds.rsort; VIEWS.radar(); return; }
  if (ds.osim) { V.sim = null; location.hash = 'simulator?opp=' + ds.osim; return; }
  if (ds.ofind) { location.hash = 'matchmaker?opp=' + ds.ofind; return; }
  if (ds.ocreate) { const o = DATA.opportunities.find((x) => x.key === ds.ocreate); if (!confirm(`Open the AI Investment Factory with a prefilled draft for "${o.name}"? Nothing is submitted.`)) return; logAI('Product Design Agent', 'Prefilled draft: ' + o.name, 'accepted'); location.href = `/launch?template=${o.template}&idea=${encodeURIComponent('Raise ' + musd(o.assets) + ' for a ' + o.name)}`; return; }
  // matchmaker
  const P = (n) => DATA.partners.find((p) => p.name === n);
  if (ds.mview) { V.mopen = V.mopen === ds.mview ? null : ds.mview; VIEWS.matchmaker(); return; }
  if (ds.melig) { const p = P(ds.melig); out(`<div class="card reco" style="margin-top:16px"><h3>Eligibility check · ${esc(p.name)}</h3><dl><dt>Status</dt><dd>${p.ok ? '<span class="chip ok">Eligible (subject to agreements)</span>' : '<span class="chip warn">Blocked until restructured</span>'}</dd><dt>Rule</dt><dd>${esc(p.eligibility)}</dd><dt>Markets</dt><dd>${p.markets.join(', ')}</dd><dt>Note</dt><dd>A high match score never overrides this gate. Compliance Agent output for review; not legal advice.</dd></dl></div>`); return; }
  if (ds.mprop) { const p = P(ds.mprop); const txt = proposal(p); logAI('Distribution Agent', 'Draft proposal for ' + p.name); out(`<div class="card" style="margin-top:16px"><h3>Draft partnership proposal · ${esc(p.name)}</h3><textarea rows="11" class="mono">${esc(txt)}</textarea><div style="display:flex;gap:8px;margin-top:8px"><button class="sm" data-psave="${esc(p.name)}">Save draft</button><span class="small mut">Sending is disabled in demo mode.</span></div></div>`); say('Here is a draft partnership proposal. It is not sent; edit and save it as a draft.'); return; }
  if (ds.psave) { savePlan($('#mout textarea').value); toast('Proposal saved as a draft'); return; }
  if (ds.msim) { V.sim = null; location.hash = 'simulator?partner=' + encodeURIComponent(ds.msim); return; }
  if (ds.mint) { const p = P(ds.mint), pp = pipe(); if (!p.ok) { toast('Blocked: eligibility gate not met. ' + p.eligibility, true); return; } if (!confirm(`Record an integration request for ${p.name}? No message is sent in demo mode.`)) return; pp[p.name] = Math.max(pp[p.name] ?? 0, 4); LS.set('ss-pipe', pp); logAI('Integration Agent', 'Integration request recorded: ' + p.name, 'accepted'); VIEWS.matchmaker(); toast('Moved to Compliance Review: integration starts after approval'); return; }
  if (ds.madd) { const pp = pipe(); pp[ds.madd] = 0; LS.set('ss-pipe', pp); VIEWS.matchmaker(); return; }
  if (ds.mmove) { const pp = pipe(), n = ds.mmove, nx = pp[n] + +ds.dir; if (nx >= 5 && !P(n).ok) { toast('Blocked: cannot pass Compliance Review: ' + P(n).eligibility, true); return; } pp[n] = Math.max(0, Math.min(6, nx)); LS.set('ss-pipe', pp); VIEWS.matchmaker(); return; }
  // simulator / settings
  if (ds.act === 'simreset') { V.sim = { ...DATA.simulator }; VIEWS.simulator(); return; }
  if (ds.act === 'simsave') { const r = ANALYTICS.simulate(V.sim); savePlan(`Scenario: ${musd(V.sim.assets)} AUA → ${usd(r.total)}/month revenue, ${usd(r.profit)} profit`); toast('Scenario saved'); return; }
  if (ds.act === 'clearlocal') { ['ss-plans', 'ss-reco', 'ss-pipe', 'ss-af'].forEach((k) => localStorage.removeItem(k)); VIEWS.settings(); }
});
V.af = LS.get('ss-af', null);
show(location.hash.slice(1) || 'welcome');
