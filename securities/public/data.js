// Central mock datasets + deterministic analytics services.
// EVERY figure here is fictional (Demo Mode — Simulated Data). KPIs, charts, tables, the simulator and the AI
// advisor all read from this one module, so they always agree. No LLM arithmetic: all maths is plain code below.
const DATA = {
  label: 'Demo Mode — Simulated Data',
  kpis: [
    { key: 'aua', name: 'Assets under administration', value: 125e6, fmt: 'musd', change: '+18%', up: true },
    { key: 'rev', name: 'Monthly revenue', value: 245000, fmt: 'usd', change: '+12%', up: true },
    { key: 'products', name: 'Active digital products', value: 38, fmt: 'n', change: '+6', up: true },
    { key: 'partners', name: 'Distribution partners', value: 24, fmt: 'n', change: '+4', up: true },
    { key: 'volume', name: 'Monthly transaction volume', value: 32e6, fmt: 'musd', change: '+22%', up: true },
    { key: 'margin', name: 'Operating margin', value: 0.42, fmt: 'pct', change: '+3 pp', up: true },
    { key: 'launch', name: 'Average product launch time', value: 12, fmt: 'days', change: '−40%', up: true },
    { key: 'integ', name: 'Average broker integration time', value: 8, fmt: 'days', change: '−35%', up: true },
  ],
  months: [
    { m: 'Jul', revenue: 105000, volume: 12e6 }, { m: 'Aug', revenue: 132000, volume: 16e6 }, { m: 'Sep', revenue: 145000, volume: 19e6 },
    { m: 'Oct', revenue: 183000, volume: 23e6 }, { m: 'Nov', revenue: 219000, volume: 27e6 }, { m: 'Dec', revenue: 245000, volume: 32e6 },
  ],
  // revenue mix (December) by category; government debt = 45% of $245k
  categories: [
    { cat: 'Government debt', capital: 52e6, revenue: 110250, cost: 41000 },
    { cat: 'Private credit', capital: 28e6, revenue: 56350, cost: 30500 },
    { cat: 'Real estate', capital: 24e6, revenue: 44100, cost: 33000 },
    { cat: 'Private equity', capital: 13e6, revenue: 22050, cost: 25600 },
    { cat: 'Corporate bonds', capital: 8e6, revenue: 12250, cost: 12000 },
  ],
  partnerRevenue: [
    { name: 'Wealth Manager A', revenue: 61000, segment: 'High-net-worth' }, { name: 'Interactive Brokers (prospect pilot)', revenue: 48000, segment: 'Global' },
    { name: 'Regional Bank B', revenue: 39000, segment: 'Traditional' }, { name: 'Northbridge Securities', revenue: 34000, segment: 'Accredited' },
    { name: 'Harbor Lane Capital', revenue: 27000, segment: 'Accredited' }, { name: 'Atlas Wealth Partners', revenue: 21000, segment: 'Global' }, { name: 'Other partners (18)', revenue: 15000, segment: 'Mixed' },
  ],
  products: [ // product profitability (monthly)
    { name: 'Bluewater Digital U.S. Treasury Fund', cat: 'Government debt', revenue: 72000, cost: 24000, partner: 'Regional Bank B', market: 'US', segment: 'Traditional' },
    { name: 'Meridian Private Credit Note 2027', cat: 'Private credit', revenue: 41000, cost: 19500, partner: 'Wealth Manager A', market: 'US', segment: 'High-net-worth' },
    { name: 'Bluewater Tokenized Money Market Fund', cat: 'Government debt', revenue: 38250, cost: 17000, partner: 'Interactive Brokers (prospect pilot)', market: 'Global', segment: 'Global' },
    { name: 'Lakeside Multifamily Fund II', cat: 'Real estate', revenue: 29100, cost: 21000, partner: 'Northbridge Securities', market: 'US', segment: 'Accredited' },
    { name: 'Northgate Sunbelt Industrial Fund', cat: 'Real estate', revenue: 15000, cost: 12000, partner: 'Harbor Lane Capital', market: 'US', segment: 'Accredited' },
    { name: 'Summit Equipment ABS Note 2028', cat: 'Private credit', revenue: 15350, cost: 11000, partner: 'Atlas Wealth Partners', market: 'Asia', segment: 'Global' },
    { name: 'Cedar Ridge Industrial Shares', cat: 'Private equity', revenue: 22050, cost: 25600, partner: 'Harbor Lane Capital', market: 'Europe', segment: 'Accredited' },
    { name: 'Pacific Logistics Bond 2029', cat: 'Corporate bonds', revenue: 12250, cost: 12000, partner: 'Northbridge Securities', market: 'US', segment: 'Accredited' },
  ],
  // raw factor scores 0-100; the opportunity score is COMPUTED from them (see scoreOpportunity)
  opportunities: [
    { key: 'tsy', name: 'US Treasury fund', demand: 'Very high', f: { market: 98, partner: 96, revenue: 88, feasibility: 95, diff: 88 }, assets: 50e6, monthly: 25000, template: 'govdebt',
      why: 'Investors hold record cash; on-chain T-bill funds settle 24/7 and are used as collateral. Three prospects asked for a Treasury product this quarter.',
      segments: ['Regional banks', 'Wealth managers', 'Digital asset investors'], competitors: ['Tokenized T-bill funds from large asset managers', 'Money-market funds at brokers'],
      partners: ['Interactive Brokers', 'Regional Bank B', 'HashKey'], cost: 85000, assumptions: '0.30% admin fee on $50M + 0.05% on $10M monthly volume', risks: ['Rate cuts compress yield', 'Requires qualified custodian and daily NAV', 'Institutional-only in some markets'] },
    { key: 'credit', name: 'Private credit fund', demand: 'High', f: { market: 90, partner: 92, revenue: 95, feasibility: 80, diff: 80 }, assets: 40e6, monthly: 30000, template: 'credit',
      why: 'Banks are retreating from mid-market lending; high-net-worth clients want 9–11% income products.', segments: ['High-net-worth', 'Family offices'], competitors: ['Interval funds', 'BDC shares'],
      partners: ['Wealth Manager A', 'Interactive Brokers'], cost: 110000, assumptions: '0.9% fee on $40M', risks: ['Credit losses', 'Illiquidity: quarterly redemption only', 'Accredited investors only'] },
    { key: 'property', name: 'Commercial property fund', demand: 'High', f: { market: 86, partner: 84, revenue: 85, feasibility: 92, diff: 84 }, assets: 30e6, monthly: 20000, template: 'property',
      why: 'Fractional property ownership lowers minimums from $250k to $25k; sponsors want a wider investor base.', segments: ['Accredited investors', 'Wealth managers'], competitors: ['Non-traded REITs', 'Crowdfunding platforms'],
      partners: ['Wealth Manager A', 'Regional Bank B'], cost: 95000, assumptions: '0.8% fee on $30M', risks: ['Valuation lag', 'Office sector weakness', '12-month lock-up'] },
    { key: 'equity', name: 'Private company shares', demand: 'High', f: { market: 84, partner: 80, revenue: 78, feasibility: 82, diff: 80 }, assets: 20e6, monthly: 15000, template: 'equity',
      why: 'Employees and early investors want liquidity before an IPO; a digital register makes secondary transfers auditable.', segments: ['Employees', 'Accredited investors'], competitors: ['Private secondary marketplaces'],
      partners: ['HashKey', 'Wealth Manager A'], cost: 70000, assumptions: '0.9% fee on $20M', risks: ['Issuer transfer approvals', '2,000-holder limit', 'Price discovery'] },
    { key: 'bond', name: 'Corporate bond fund', demand: 'High', f: { market: 80, partner: 78, revenue: 74, feasibility: 85, diff: 70 }, assets: 25e6, monthly: 12500, template: 'bond',
      why: 'Smaller tickets and instant settlement for investment-grade corporate debt.', segments: ['Retail traders', 'Global investors'], competitors: ['Bond ETFs'],
      partners: ['Webull', 'Interactive Brokers'], cost: 60000, assumptions: '0.6% fee on $25M', risks: ['Rate risk', 'Thin secondary liquidity'] },
    { key: 'green', name: 'Renewable energy fund', demand: 'Medium', f: { market: 70, partner: 68, revenue: 70, feasibility: 75, diff: 88 }, assets: 15e6, monthly: 10000, template: 'multi',
      why: 'ESG mandates want project-level transparency; tokens can report output per asset.', segments: ['ESG funds', 'Family offices'], competitors: ['Green bond funds'],
      partners: ['Regional Bank B'], cost: 75000, assumptions: '0.8% fee on $15M', risks: ['Project construction risk', 'Subsidy changes'] },
  ],
  weights: { market: 0.30, partner: 0.25, revenue: 0.20, feasibility: 0.15, diff: 0.10 },
  // hypothetical prospects only: no partnership, agreement or verified integration is implied
  partners: [
    { name: 'Robinhood', segment: 'Retail investors', product: 'Stocks and ETFs', score: 92, markets: ['US', 'EU', 'UK'], integration: 'REST API + custody omnibus', effort: 'High (12–16 weeks)', potential: 60000, eligibility: 'Retail: needs Reg A+ or registered product', ok: false },
    { name: 'Webull', segment: 'Retail traders', product: 'Stocks and bonds', score: 88, markets: ['US', 'Asia'], integration: 'FIX 4.4', effort: 'Medium (8–10 weeks)', potential: 35000, eligibility: 'Retail: bond products only via registered fund', ok: false },
    { name: 'Interactive Brokers', segment: 'Global investors', product: 'Funds and bonds', score: 95, markets: ['US', 'EU', 'Asia'], integration: 'FIX 4.4 + SFTP positions', effort: 'Medium (6–8 weeks)', potential: 52000, eligibility: 'Eligible for accredited / professional clients', ok: true },
    { name: 'Coinbase', segment: 'Digital asset investors', product: 'Digital funds', score: 84, markets: ['US', 'EU'], integration: 'On-chain transfer + REST', effort: 'Medium (8 weeks)', potential: 30000, eligibility: 'Securities need a registered broker-dealer channel', ok: false },
    { name: 'Kraken', segment: 'Digital asset investors', product: 'Digital securities', score: 81, markets: ['US', 'EU'], integration: 'REST API', effort: 'Medium (8–10 weeks)', potential: 22000, eligibility: 'Non-US professional investors only', ok: true },
    { name: 'HashKey', segment: 'Asian digital asset markets', product: 'US digital securities', score: 90, markets: ['HK', 'SG'], integration: 'REST API + Reg S transfer rules', effort: 'Medium (6–8 weeks)', potential: 40000, eligibility: 'Reg S, professional investors', ok: true },
    { name: 'Wealth Manager A', segment: 'High-net-worth clients', product: 'Private credit', score: 93, markets: ['US'], integration: 'Branded portal (no build)', effort: 'Low (2 weeks)', potential: 45000, eligibility: 'Eligible: accredited clients, RIA', ok: true },
    { name: 'Regional Bank B', segment: 'Traditional investors', product: 'Treasury funds', score: 87, markets: ['US'], integration: 'SFTP batch + branded portal', effort: 'Low (3 weeks)', potential: 28000, eligibility: 'Eligible: bank trust department', ok: true },
  ],
  pipelineStages: ['Identified', 'Qualified', 'Contacted', 'Negotiation', 'Compliance Review', 'Integration', 'Active'],
  rootCauses: [
    { problem: 'Low capital raised', metric: 'Real estate raised $24M vs $40M target', evidence: 'Only 2 of 24 partners list real-estate products; 70% of capital comes via Wealth Manager A', cause: 'Distribution coverage, not demand', action: 'Investigate investor demand and distribution coverage; add Regional Bank B', impact: '+$6M capital in 90 days (assumption)', kpi: 'Capital raised per product' },
    { problem: 'Low investor conversion', metric: '31% of registrations finish a subscription', evidence: '54% abandon at accreditation upload', cause: 'Manual accreditation step', action: 'Analyze registration and subscription abandonment; add third-party verification letters', impact: '+12 pp conversion', kpi: 'Registration → subscription rate' },
    { problem: 'Low trading volume', metric: 'Cedar Ridge shares: 3 trades in 30 days', evidence: 'No market maker; lock-up just ended', cause: 'Liquidity', action: 'Investigate liquidity and market-maker availability on the ATS', impact: '5× secondary volume', kpi: 'Monthly secondary volume' },
    { problem: 'High transaction costs', metric: '$18 per transaction vs $9 target', evidence: '41% of cost is manual reconciliation breaks', cause: 'Custodian file timing', action: 'Analyze processing fees and infrastructure costs; automate reconciliation', impact: '−$6 per transaction', kpi: 'Cost per transaction' },
    { problem: 'Low product profitability', metric: 'Cedar Ridge Industrial Shares margin −16%', evidence: 'Revenue $22k vs cost $25.6k', cause: 'High servicing cost for 12-holder register', action: 'Review revenue, fees and operating costs', impact: 'Break-even within 2 months', kpi: 'Product operating margin' },
    { problem: 'Slow product launch', metric: '12 days average, 40% of it waiting for evidence', evidence: 'Security review queue: 4.1 days median', cause: 'Approval and integration bottlenecks', action: 'Identify approval and integration bottlenecks; pre-approved contract library', impact: '−3 days per launch', kpi: 'Days idea → published' },
    { problem: 'Partner underperformance', metric: 'Harbor Lane revenue −22% vs plan', evidence: 'Customer base is accredited US; listed products are global Reg S', cause: 'Customer fit', action: 'Investigate customer fit and distribution activity', impact: '+$8k monthly', kpi: 'Revenue per partner' },
  ],
  simulator: { assets: 50e6, adminFee: 0.006, volume: 10e6, txFee: 0.0005, opCost: 12000, integration: 20000 },
  agents: [
    ['Supervisor Agent', 'Understands requests and coordinates agents'], ['Opportunity Agent', 'Identifies commercial opportunities'], ['Market Intelligence Agent', 'Analyzes competitors and market trends'],
    ['Distribution Agent', 'Matches products with potential partners'], ['Product Design Agent', 'Prepares investment product configurations'], ['Performance Agent', 'Analyzes revenue, costs and performance'],
    ['Compliance Agent', 'Identifies requirements and missing evidence'], ['Integration Agent', 'Prepares and tests financial API integrations'], ['Operations Agent', 'Investigates transaction failures'],
  ],
  market: [
    { trend: 'Tokenized Treasury funds', signal: 'Assets in on-chain T-bill funds grew strongly over the last 12 months (directional, unverified)', impact: 'High', for: 'Government debt' },
    { trend: 'Private credit demand', signal: 'Wealth platforms adding private credit sleeves', impact: 'High', for: 'Private credit' },
    { trend: 'Collateral use of tokens', signal: 'Exchanges accept tokenized funds as margin collateral (assumption)', impact: 'Medium', for: 'Government debt' },
    { trend: 'Asia distribution', signal: 'Licensed Asian platforms seeking US-dollar yield products for professional investors', impact: 'Medium', for: 'All' },
    { trend: 'Office real estate weakness', signal: 'Office valuations under pressure; industrial and multifamily steadier', impact: 'Negative', for: 'Real estate' },
  ],
};

// ---------- deterministic analytics services ----------
const ANALYTICS = {
  score(o) { const w = DATA.weights; return Math.round(o.f.market * w.market + o.f.partner * w.partner + o.f.revenue * w.revenue + o.f.feasibility * w.feasibility + o.f.diff * w.diff); },
  opportunities() { return DATA.opportunities.map((o) => ({ ...o, score: ANALYTICS.score(o) })).sort((a, b) => b.score - a.score); },
  simulate(p) {
    const admin = (p.assets * p.adminFee) / 12, tx = p.volume * p.txFee, total = admin + tx, profit = total - p.opCost;
    return { admin, tx, total, profit, margin: total ? profit / total : 0, payback: profit > 0 ? p.integration / profit : null };
  },
  scenarios(p) {
    return [['Pessimistic', 0.7, 1.15], ['Baseline', 1, 1], ['Optimistic', 1.3, 0.95]].map(([n, k, c]) => ({ name: n, ...ANALYTICS.simulate({ ...p, assets: p.assets * k, volume: p.volume * k, opCost: p.opCost * c }) }));
  },
  productProfit() { return DATA.products.map((p) => ({ ...p, profit: p.revenue - p.cost, margin: (p.revenue - p.cost) / p.revenue })).sort((a, b) => b.profit - a.profit); },
  share(cat) { const tot = DATA.categories.reduce((s, c) => s + c.revenue, 0); const c = DATA.categories.find((x) => x.cat === cat); return c ? c.revenue / tot : 0; },
  growth() { const m = DATA.months; return (m[m.length - 1].revenue - m[m.length - 2].revenue) / m[m.length - 2].revenue; },
  matchPartners(oppKey) { const o = DATA.opportunities.find((x) => x.key === oppKey); return DATA.partners.filter((p) => o && o.partners.some((n) => p.name.startsWith(n))).sort((a, b) => b.score - a.score); },
  // top-3 recommendations, each traceable to data: why / impact / evidence / next action
  recommendations() {
    const opp = ANALYTICS.opportunities()[0], gov = ANALYTICS.share('Government debt'), loss = ANALYTICS.productProfit().filter((p) => p.profit < 0);
    const tsyPartners = ANALYTICS.matchPartners('tsy').filter((p) => p.ok);
    return [
      { id: 'R1', agent: 'Distribution Agent', title: 'Expand Treasury fund distribution', why: `Government debt products generate ${Math.round(gov * 100)}% of monthly revenue. ${tsyPartners.length} potential distribution partners have matching customer profiles.`,
        impact: 'About $25,000 additional monthly revenue under current assumptions', evidence: `Category revenue table; partner match scores ${tsyPartners.map((p) => p.name + ' ' + p.score).join(', ')}`, next: 'Generate partnership proposals', go: 'matchmaker', assumption: true },
      { id: 'R2', agent: 'Opportunity Agent', title: `Launch the ${opp.name}`, why: `Highest opportunity score (${opp.score}/100): ${opp.why}`, impact: `${musd(opp.assets)} potential assets, ${usd(opp.monthly)} estimated monthly revenue`, evidence: `Weighted score: demand ${opp.f.market}, partner demand ${opp.f.partner}, revenue ${opp.f.revenue}, feasibility ${opp.f.feasibility}, differentiation ${opp.f.diff}`, next: 'Simulate profitability', go: 'simulator', assumption: true },
      { id: 'R3', agent: 'Performance Agent', title: `Fix the loss-making product${loss.length > 1 ? 's' : ''}`, why: loss.map((p) => `${p.name} loses ${usd(-p.profit)} a month`).join('; '), impact: 'Break-even within about 2 months', evidence: 'Product profitability table (revenue vs operating cost)', next: 'Open root-cause analysis', go: 'analytics' },
    ];
  },
};
const fmt = (v, f) => f === 'musd' ? musd(v) : f === 'usd' ? usd(v) : f === 'pct' ? Math.round(v * 100) + '%' : f === 'days' ? v + ' days' : String(v);

// ---------- tiny SVG charts (hover tooltips, value labels) ----------
// Blue / red palette, checked with the dataviz validator (light surface): blue = revenue / good, red = cost / loss.
const PAL = { blue: '#2563eb', red: '#dc2626', cat: ['#2563eb', '#dc2626', '#60a5fa', '#fb7185', '#6366f1'] };
const CHART = {
  bars(rows, { label, value, fmtv = (v) => v, height = 26, max, color } = {}) {
    const m = max || Math.max(...rows.map((r) => Math.abs(value(r))));
    return `<div class="hbars">${rows.map((r) => `<div class="hb" data-tip="${esc(label(r))}: ${esc(fmtv(value(r)))}"><span class="l">${esc(label(r))}</span><span class="t"><i style="width:${Math.max(1, (Math.abs(value(r)) / m) * 100)}%;height:${height - 10}px${color ? ';background:' + color(r) : ''}"></i></span><b>${esc(fmtv(value(r)))}</b></div>`).join('')}</div>`;
  },
  // donut / pie: arcs with a 2px surface gap, total in the middle, legend with value + share (identity is never colour alone)
  pie(rows, { label, value, fmtv = (v) => v, colors = PAL.cat, center = 'Total' } = {}) {
    const tot = rows.reduce((s, r) => s + value(r), 0), R = 80, r0 = 50, C = 100;
    let a = -Math.PI / 2;
    const pt = (ang, rad) => `${(C + rad * Math.cos(ang)).toFixed(2)},${(C + rad * Math.sin(ang)).toFixed(2)}`;
    const arcs = rows.map((row, i) => {
      const v = value(row), da = (v / tot) * Math.PI * 2, b = a + da, big = da > Math.PI ? 1 : 0;
      const d = `M${pt(a, R)}A${R},${R} 0 ${big} 1 ${pt(b, R)}L${pt(b, r0)}A${r0},${r0} 0 ${big} 0 ${pt(a, r0)}Z`; a = b;
      return `<path d="${d}" fill="${colors[i % colors.length]}" stroke="#fff" stroke-width="2" data-tip="${esc(label(row))}: ${esc(fmtv(v))} (${Math.round((v / tot) * 100)}%)"/>`;
    }).join('');
    return `<div class="pie"><svg viewBox="0 0 200 200" role="img" aria-label="pie chart">${arcs}<text x="100" y="96" text-anchor="middle" font-size="11" fill="#616a75">${esc(center)}</text><text x="100" y="116" text-anchor="middle" font-size="17" font-weight="700" fill="#14243a">${esc(fmtv(tot))}</text></svg>
      <ul>${rows.map((row, i) => `<li data-tip="${esc(label(row))}: ${esc(fmtv(value(row)))}"><i style="background:${colors[i % colors.length]}"></i><span>${esc(label(row))}</span><b>${esc(fmtv(value(row)))}</b><em>${Math.round((value(row) / tot) * 100)}%</em></li>`).join('')}</ul></div>`;
  },
  // two measures on ONE scale per row (e.g. revenue vs cost), blue vs red, with a legend
  pair(rows, { label, a, b, names = ['A', 'B'], fmtv = (v) => v } = {}) {
    const m = Math.max(...rows.flatMap((r) => [a(r), b(r)]));
    const bar = (v, c, n, r) => `<span class="t" data-tip="${esc(label(r))} · ${n}: ${esc(fmtv(v))}"><i style="width:${Math.max(1, (v / m) * 100)}%;background:${c}"></i><small>${esc(fmtv(v))}</small></span>`;
    return `<div class="legend"><span><i style="background:${PAL.blue}"></i>${names[0]}</span><span><i style="background:${PAL.red}"></i>${names[1]}</span></div>
      <div class="pairs">${rows.map((r) => `<div class="pr"><span class="l">${esc(label(r))}</span><div>${bar(a(r), PAL.blue, names[0], r)}${bar(b(r), PAL.red, names[1], r)}</div></div>`).join('')}</div>`;
  },
  line(points, { x, y, fmtv = (v) => v, h = 200, color = '#0f766e' } = {}) {
    const W = 640, H = h, P = { l: 56, r: 16, t: 16, b: 28 };
    const max = Math.max(...points.map(y)) * 1.1, n = points.length;
    const px = (i) => P.l + (i * (W - P.l - P.r)) / (n - 1), py = (v) => H - P.b - (v / max) * (H - P.t - P.b);
    const grid = [0, 0.25, 0.5, 0.75, 1].map((k) => `<line x1="${P.l}" x2="${W - P.r}" y1="${py(max * k)}" y2="${py(max * k)}" stroke="#e7ecea"/><text x="${P.l - 8}" y="${py(max * k) + 4}" font-size="11" fill="#6b7b80" text-anchor="end">${fmtv(max * k)}</text>`).join('');
    const path = points.map((p, i) => `${i ? 'L' : 'M'}${px(i)},${py(y(p))}`).join('');
    const area = `${path}L${px(n - 1)},${H - P.b}L${px(0)},${H - P.b}Z`;
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="line chart">${grid}<path d="${area}" fill="${color}" opacity=".1"/><path d="${path}" fill="none" stroke="${color}" stroke-width="2"/>
      ${points.map((p, i) => `<g data-tip="${esc(x(p))}: ${esc(fmtv(y(p)))}"><rect x="${px(i) - 20}" y="${P.t}" width="40" height="${H - P.t - P.b}" fill="transparent"/><circle cx="${px(i)}" cy="${py(y(p))}" r="4" fill="${color}" stroke="#fff" stroke-width="2"/><text x="${px(i)}" y="${H - 8}" font-size="11" fill="#6b7b80" text-anchor="middle">${esc(x(p))}</text></g>`).join('')}
      <text x="${px(n - 1)}" y="${py(y(points[n - 1])) - 10}" font-size="12" font-weight="700" fill="#11282b" text-anchor="end">${esc(fmtv(y(points[n - 1])))}</text></svg>`;
  },
};
// shared hover tooltip for any [data-tip]
document.addEventListener('mousemove', (e) => {
  let tip = document.getElementById('tip'); const t = e.target.closest && e.target.closest('[data-tip]');
  if (!t) { if (tip) tip.style.display = 'none'; return; }
  if (!tip) { tip = document.createElement('div'); tip.id = 'tip'; document.body.appendChild(tip); }
  tip.textContent = t.dataset.tip; tip.style.display = 'block'; tip.style.left = e.clientX + 14 + 'px'; tip.style.top = e.clientY + 14 + 'px';
});

const AGENT_LINK = { 'Opportunity Agent': '/studio#radar', 'Market Intelligence Agent': '/studio#market', 'Distribution Agent': '/studio#matchmaker', 'Product Design Agent': '/launch', 'Performance Agent': '/studio#analytics', 'Compliance Agent': '/studio#approvals', 'Integration Agent': '/broker', 'Operations Agent': '/control', 'Supervisor Agent': '/studio#command' };
// End-to-end data & AI pipeline: TARGET architecture (shared by the Backend tab and the Studio infrastructure page).
// Each block says whether this demo already has it.
function pipelineHTML() {
  const b = (n, s, built, href) => `<${href ? `a href="${href}"` : 'div'} class="pl-b ${built ? 'built' : ''}"><b>${n}</b>${s ? `<span>${s}</span>` : ''}<em>${built ? '✓ in demo' : '◌ target'}</em></${href ? 'a' : 'div'}>`;
  const stages = [['Ingest', 'multi-source'], ['Process', 'clean & curate'], ['Govern', 'quality & lineage'], ['Build', 'features & datasets'], ['Train & evaluate', 'models & RAG'], ['Deploy', 'agents & services'], ['Operate & improve', 'monitor, feedback, ROI']];
  return `<p class="small mut">Target architecture for production. <b>✓ in demo</b> = working in this app today (in-memory, mock data) · <b>◌ target</b> = planned, not built. Figures and outcomes are design assumptions, not verified capabilities or results.</p>
  <div class="pl-st">${stages.map(([n, s], i) => `<div><i>${i + 1}</i><b>${n}</b><span>${s}</span></div>`).join('')}</div>
  <div class="pl">
    <div class="pl-col"><h4>Data sources</h4>${b('Trading & market data', 'prices, volumes', false)}${b('Issuer / product data', 'offerings, terms', true, '/studio#catalog')}${b('KYC / investor data', 'identity, eligibility', true, '/portal')}${b('Regulatory data', 'rules, restrictions', true, '/studio#approvals')}${b('Operational data', 'transactions, wallets', true, '/control')}${b('External data', 'news, macro, ESG', false)}</div>
    <div class="pl-mid">
      <div class="pl-sec ai"><h4>AI integration layer: AI Investment Factory</h4><div class="pl-row">
        <div class="pl-box"><h5>User experience (store-admin style)</h5>${b('Create digital investment', '', true, '/launch')}${b('Discover opportunities', '', true, '/studio#radar')}${b('Find distribution partners', '', true, '/studio#matchmaker')}${b('Monitor performance', '', true, '/studio#analytics')}${b('AI Business Advisor (chat)', '', true, '/studio#command')}</div>
        <div class="pl-box"><h5>Agent orchestration <small>Claude Agent SDK / Skills / MCP</small></h5><div class="pl-ag">${['Opportunity', 'Product Design', 'Compliance', 'Distribution', 'Performance', 'Operations'].map((a) => b(a + ' Agent', '', true, AGENT_LINK[a + ' Agent'])).join('')}</div><div class="small mut">Routing by the Supervisor runs in the browser today (MockAIProvider); Agent SDK is the target.</div></div>
        <div class="pl-box"><h5>AI services</h5>${b('RAG', 'regulations, policies, templates', false)}${b('LLM', 'Claude: analysis & generation', false)}${b('Tools & MCP', 'platform APIs, market data, KYC', false)}${b('Evaluation & guardrails', 'safety, audit, human approval', true, '/backend#ai')}</div></div></div>
      <div class="pl-sec data"><h4>Data & MLOps platform (cloud)</h4><div class="pl-row4">
        <div class="pl-box"><h5>Ingestion</h5>${b('Streaming', 'e.g. Kinesis', false)}${b('ETL / batch', 'e.g. Glue', false)}</div>
        <div class="pl-box"><h5>Data lake</h5>${b('Bronze', 'raw', false)}${b('Silver', 'clean', false)}${b('Gold', 'trusted', false)}</div>
        <div class="pl-box"><h5>Data services</h5>${b('Query / analytics', 'e.g. Athena, Redshift', false)}${b('Analytics engine', 'deterministic calculations (data.js)', true, '/studio#analytics')}</div>
        <div class="pl-box"><h5>Feature & model</h5>${b('Feature store', '', false)}${b('Model registry', '', false)}${b('Vector DB', 'pgvector / OpenSearch', false)}</div></div>
        <div class="pl-gov">Data governance & security: ${b('Role policy on every API call', '', true)} ${b('Hash-chained audit', '', true, '/control')} ${b('IAM · KMS · lineage · catalog', '', false)}</div></div>
      <div class="pl-sec infra"><h4>Digital securities & blockchain infrastructure</h4><div class="pl-row">
        <div class="pl-box"><h5>Regulated financial services</h5><div class="pl-ag">${b('Token issuance', '', true, '/launch')}${b('Transaction processing', '', true, '/control')}${b('Clearing & settlement', '', true, '/studio#how')}${b('Custody (wallets)', '', true, '/studio#how')}${b('Trading & liquidity', '', true, '/studio#how')}</div><div class="small mut">Simulated integrations in the demo.</div></div>
        <div class="pl-box"><h5>Permissioned blockchain network</h5><div class="pl-ag">${['Orderer nodes', 'Peer nodes', 'CA node', 'Org nodes', 'Explorer node'].map((n) => b(n, '', false)).join('')}</div></div></div></div>
    </div>
    <div class="pl-col"><h4>Users & stakeholders</h4>${b('Issuers', 'companies, funds, REITs', true, '/launch')}${b('Brokers / distributors', 'banks, brokers, platforms', true, '/broker')}${b('Investors', 'retail, institutional, HNWI', true, '/portal')}${b('Compliance & risk', 'legal, regulatory, audit', true, '/studio#approvals')}${b('Operations', 'support, reconciliation', true, '/control')}
      <h4 style="margin-top:14px">Business outcomes <span class="chip warn">targets</span></h4><ul class="pl-out">${['Launch products faster', 'Increase distribution and capital raised', 'Reduce compliance cost', 'Lower integration cost', 'Higher operating margin', 'New revenue from the product marketplace'].map((x) => `<li>${x}</li>`).join('')}</ul><div class="small mut">Targets to be measured in a pilot, not results.</div></div>
  </div>
  <div class="pl-stack"><b>Reference stack (target)</b>${[['Compute', 'containers, serverless'], ['Storage', 'object + block'], ['Data & analytics', 'query, warehouse, ETL'], ['AI / ML', 'Claude, embeddings'], ['Integration', 'API gateway, MCP, events'], ['Blockchain', 'permissioned, multi-node'], ['Security & ops', 'IAM, KMS, monitoring, guardrails, audit']].map(([n, s]) => `<span><b>${n}</b>${s}</span>`).join('')}</div>`;
}
