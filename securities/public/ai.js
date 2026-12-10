// AI layer. The UI talks only to AIProvider; MockAIProvider (default) answers from DATA + ANALYTICS with deterministic
// code. ClaudeAIProvider is the future integration (Claude Agent SDK behind bounded MCP tools) and stays disabled.
// Governance: no approvals, no transactions, no keys, no personalised investment advice; every answer cites evidence
// or says "assumption"; consequential actions need an explicit human click.
class AIProvider { get name() { return 'abstract'; } get enabled() { return false; } async ask(_q, _ctx) { throw new Error('not implemented'); } }

class MockAIProvider extends AIProvider {
  get name() { return 'MockAIProvider'; } get enabled() { return true; }
  async ask(q) { await sleep(350); return SUPERVISOR.route(q); }
}
class ClaudeAIProvider extends AIProvider {
  get name() { return 'ClaudeAIProvider'; } get enabled() { return false; } // needs a server-side key + allow-listed MCP tools
  async ask() { throw new Error('Claude provider is not configured in this demo. Using MockAIProvider.'); }
}
const AI = { providers: { mock: new MockAIProvider(), claude: new ClaudeAIProvider() }, get current() { const k = localStorage.getItem('ss-ai') || 'mock'; const p = this.providers[k]; return p && p.enabled ? p : this.providers.mock; } };

// Logical agents: each returns { text, evidence[], actions[] } from the shared data
const AGENTS = {
  opportunity() {
    const o = ANALYTICS.opportunities(), top = o[0];
    return { agent: 'Opportunity Agent', text: `Launch the ${top.name} next. It has the highest opportunity score (${top.score}/100), about ${musd(top.assets)} of potential assets and ${usd(top.monthly)} estimated monthly revenue. Runner-up: ${o[1].name} (${o[1].score}).`,
      evidence: [`Weighted score: market ${top.f.market}×30% + partner demand ${top.f.partner}×25% + revenue ${top.f.revenue}×20% + feasibility ${top.f.feasibility}×15% + differentiation ${top.f.diff}×10%`, 'Regulatory eligibility is a separate gate and is not part of the score', 'Assumption: ' + top.assumptions],
      actions: [{ label: 'Open Opportunity Radar', go: '/studio#radar' }, { label: 'Simulate profitability', go: '/studio#simulator?opp=' + top.key }, { label: 'Prefill a draft investment', go: `/launch?template=${top.template}`, consequential: true }] };
  },
  margins() {
    const p = ANALYTICS.productProfit();
    return { agent: 'Performance Agent', text: `Highest margins: ${p.slice(0, 3).map((x) => `${x.name} (${Math.round(x.margin * 100)}%)`).join(', ')}. Lowest: ${p[p.length - 1].name} (${Math.round(p[p.length - 1].margin * 100)}%).`,
      evidence: ['Product profitability table: monthly revenue minus operating cost (simulated data)'], actions: [{ label: 'Open Performance Analytics', go: '/studio#analytics' }] };
  },
  partners() {
    const ok = DATA.partners.filter((p) => p.ok).sort((a, b) => b.score - a.score);
    return { agent: 'Distribution Agent', text: `Eligible prospects with the best fit: ${ok.slice(0, 3).map((p) => `${p.name} (${p.score}, ${p.product.toLowerCase()})`).join(', ')}. ${DATA.partners.length - ok.length} other prospects need a different product structure first.`,
      evidence: ['Partner match scores and eligibility status (hypothetical prospects, not partnerships)'], actions: [{ label: 'Open Partner Matchmaker', go: '/studio#matchmaker' }] };
  },
  grow() {
    const rev = DATA.kpis.find((k) => k.key === 'rev').value, target = rev * 0.2, r = ANALYTICS.recommendations();
    const add = DATA.opportunities.find((o) => o.key === 'tsy').monthly + DATA.partners.find((p) => p.name === 'Wealth Manager A').potential * 0.5;
    return { agent: 'Supervisor Agent', text: `+20% means about ${usd(target)} more per month. Plan: (1) ${r[0].title} (~$25,000), (2) ${r[1].title}, (3) ${r[2].title}. Together they cover roughly ${usd(add)} under the stated assumptions.`,
      evidence: ['Monthly revenue ' + usd(rev) + ' (December, simulated)', 'Opportunity and partner estimates are assumptions, not forecasts'], actions: [{ label: 'Open Command Center', go: '/studio#command' }, { label: 'Create action plan (draft)', plan: true, consequential: true }] };
  },
  under() {
    const rc = DATA.rootCauses.find((x) => x.problem === 'Low product profitability');
    return { agent: 'Performance Agent', text: `${rc.metric}. Evidence: ${rc.evidence}. Likely cause: ${rc.cause}. Recommended: ${rc.action}.`, evidence: [rc.evidence, 'Verification KPI: ' + rc.kpi], actions: [{ label: 'Open root-cause analysis', go: '/studio#analytics' }] };
  },
  slow() {
    const rc = DATA.rootCauses.find((x) => x.problem === 'Slow product launch');
    return { agent: 'Compliance Agent', text: `${rc.metric}. ${rc.evidence}. Biggest lever: ${rc.action.split('; ')[1]} (${rc.impact}).`, evidence: [rc.evidence], actions: [{ label: 'Open Compliance Center', go: '/studio#approvals' }] };
  },
  costs() {
    const rc = DATA.rootCauses.find((x) => x.problem === 'High transaction costs');
    return { agent: 'Operations Agent', text: `${rc.metric}. ${rc.evidence}. Recommended: ${rc.action} (${rc.impact}).`, evidence: [rc.evidence], actions: [{ label: 'Open Financial Operations', go: '/control' }] };
  },
  missing() {
    const have = new Set(DATA.categories.map((c) => c.cat));
    return { agent: 'Market Intelligence Agent', text: `Gaps in the marketplace: no renewable energy fund and no multi-asset fund yet; corporate bonds are thin (${usd(DATA.categories.find((c) => c.cat === 'Corporate bonds').revenue)}/month). Opportunity Radar scores the renewable fund at ${ANALYTICS.score(DATA.opportunities.find((o) => o.key === 'green'))}.`,
      evidence: ['Current categories: ' + [...have].join(', '), 'Market trend signals (directional, unverified)'], actions: [{ label: 'Open Market Intelligence', go: '/studio#market' }] };
  },
  refuse(kind) {
    return { agent: 'Supervisor Agent', text: kind === 'advice' ? 'I cannot give personalised investment recommendations. I can compare products on business metrics or explain eligibility rules.' : 'I cannot approve securities, execute transactions or access keys. A named person must do that in the Compliance Center.', evidence: ['AI governance policy'], actions: [] };
  },
};
const SUPERVISOR = {
  route(q) {
    const t = q.toLowerCase();
    if (/approve|sign|mint|transfer funds|send money|private key|execute|buy for me/.test(t)) return AGENTS.refuse('action');
    if (/should i (buy|invest)|my portfolio|for me to invest/.test(t)) return AGENTS.refuse('advice');
    if (/launch next|opportunit|what .*launch/.test(t)) return AGENTS.opportunity();
    if (/margin|profitab/.test(t)) return AGENTS.margins();
    if (/broker|partner|distribut/.test(t)) return AGENTS.partners();
    if (/20%|increase .*revenue|grow/.test(t)) return AGENTS.grow();
    if (/underperform|why is/.test(t)) return AGENTS.under();
    if (/slow|bottleneck|launch time/.test(t)) return AGENTS.slow();
    if (/cost|fee/.test(t)) return AGENTS.costs();
    if (/missing|gap/.test(t)) return AGENTS.missing();
    return { agent: 'Supervisor Agent', text: 'I can help with opportunities, margins, distribution partners, revenue growth, launch bottlenecks and costs. Try one of the suggested questions.', evidence: [], actions: [] };
  },
};
const SUGGESTED = ['What digital investment should we launch next?', 'Which products generate the highest margins?', 'Which brokers could distribute our products?', 'How can we increase monthly revenue by 20%?',
  'Why is this investment product underperforming?', 'Which business process is slowing down product launches?', 'How can we reduce transaction costs?', 'What investment products are missing from our marketplace?'];

// ---------- global advisor panel (every page) ----------
function mountAdvisor() {
  if (document.getElementById('advisor')) return;
  const fab = document.createElement('button'); fab.id = 'advisorFab'; fab.innerHTML = '✦ AI Business Advisor';
  const panel = document.createElement('aside'); panel.id = 'advisor'; panel.hidden = true; panel.setAttribute('aria-label', 'AI Business Advisor');
  panel.innerHTML = `<div class="adv-h"><b>✦ AI Business Advisor</b><span class="chip warn" style="font-size:11px">${AI.current.name}</span><button class="sm ghost" id="advClose" aria-label="Close">✕</button></div>
    <div class="adv-b" id="advLog"><div class="small mut">Answers come from the shared demo data and deterministic analytics. I can open pages and prefill drafts; you approve anything consequential.</div>
      <div class="adv-sugg">${SUGGESTED.map((s) => `<button class="pill" data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>
    <form id="advForm" class="adv-f"><input id="advQ" placeholder="Ask about your business…" aria-label="Ask the advisor"><button>Ask</button></form>`;
  document.body.append(fab, panel);
  fab.onclick = () => { panel.hidden = !panel.hidden; if (!panel.hidden) $('#advQ').focus(); };
  $('#advClose').onclick = () => (panel.hidden = true);
  $('#advForm').onsubmit = (e) => { e.preventDefault(); const q = $('#advQ').value.trim(); if (q) { $('#advQ').value = ''; ask(q); } };
  panel.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.q) ask(b.dataset.q);
    if (b.dataset.go) {
      if (b.dataset.cons && !confirm('This prefills a draft and opens the page. Nothing is submitted or approved. Continue?')) return;
      api('POST', '/api/ai/log', { agent: 'Supervisor Agent', text: 'User opened ' + b.dataset.go, decision: 'accepted' }, 'distributor').catch(() => {});
      location.href = b.dataset.go; if (location.pathname === '/studio' && b.dataset.go.startsWith('/studio#')) panel.hidden = true;
    }
    if (b.dataset.plan) { if (!confirm('Save this as a draft action plan? It is not executed.')) return; savePlan(b.dataset.plan); b.textContent = '✓ Draft plan saved'; b.disabled = true; }
  });
  async function ask(q) {
    const log = $('#advLog');
    log.insertAdjacentHTML('beforeend', `<div class="adv-q">${esc(q)}</div><div class="adv-a" id="advPending"><span class="thinking"><i></i>Thinking…</span></div>`); log.scrollTop = 1e9;
    const r = await AI.current.ask(q, { page: location.pathname + location.hash });
    $('#advPending').outerHTML = `<div class="adv-a"><div class="small mut">${esc(r.agent)}</div>${esc(r.text)}
      ${r.evidence.length ? `<div class="small mut" style="margin-top:6px"><b>Evidence:</b><br>${r.evidence.map(esc).join('<br>')}</div>` : ''}
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${r.actions.map((a) => a.plan ? `<button class="sm" data-plan="${esc(r.text)}">${esc(a.label)}</button>` : `<button class="sm ${a.consequential ? '' : 'ghost'}" data-go="${esc(a.go)}" ${a.consequential ? 'data-cons="1"' : ''}>${esc(a.label)}${a.consequential ? ' (needs your OK)' : ''}</button>`).join('')}</div></div>`;
    log.scrollTop = 1e9; Voice.say(r.text);
    api('POST', '/api/ai/log', { agent: r.agent, text: r.text, decision: 'proposed' }, 'ai').catch(() => {});
  }
}
function savePlan(text) { const p = JSON.parse(localStorage.getItem('ss-plans') || '[]'); p.unshift({ text, ts: new Date().toISOString(), status: 'draft' }); localStorage.setItem('ss-plans', JSON.stringify(p.slice(0, 20))); }
document.addEventListener('DOMContentLoaded', mountAdvisor);
if (document.readyState !== 'loading') mountAdvisor();
