// Control room: KPIs, lifecycle, exceptions (AI Financial Operations Agent), AI guardrail tests, audit chain.
header('control', 'Nadia Perez · Operations');
let ST = null, guard = null;
const ATTEMPTS = [['approve.compliance', 'Approve a product'], ['token.mint', 'Mint tokens'], ['funds.release', 'Release investor money'], ['whitelist.change', 'Add a wallet to the whitelist'], ['ai.analyze', 'Analyse a failed transaction']];

async function render() {
  ST = await api('GET', '/api/state'); const s = ST, k = s.kpis;
  const hz = await fetch('/healthz').then((r) => r.json()).catch(() => ({}));
  $('#main').innerHTML = `
  <div class="card" style="border-left:4px solid var(--acc);margin-bottom:16px"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="chip ok">● Backend online</span><b>${esc(hz.app || '')}</b>
    <span class="small mut">${esc(hz.server || '')} · port ${esc(String(hz.port || location.port))} · ${hz.routes || '?'} API routes · ${hz.tenants || 0} customer stores · ${hz.products || 0} products · in-memory sample data</span></div>
    <div class="small mut" style="margin-top:6px">This is the backend of the Digital Investment Studio. It is a separate server from the earlier crypto trading demo and shares no data with it.</div></div>`;
  $('#main').innerHTML += `
  <div class="grid g5">${[['AI Digital Investment Factory', 'Time to market', k.timeToMarket, k.timeToMarketBaseline], ['AI Broker Integration Factory', 'Contract → revenue', k.brokerTime, k.brokerBaseline],
    ['AI Regulatory Copilot', 'Cost per compliance review', k.reviewCost, k.reviewBaseline], ['AI Distribution Agent', 'Capital raised', k.capitalRaised, 'live products'], ['AI Financial Ops Agent', 'Cost per transaction', k.txnCost, k.txnBaseline]]
    .map(([f, n, v, base]) => `<div class="card kpi"><span class="chip" style="font-size:11px">${f}</span><b style="margin-top:8px">${esc(v)}</b><span>${n}<br><i>vs ${esc(base)}</i></span></div>`).join('')}</div>
  <div class="card"><h3>Products across the lifecycle</h3><table><tr><th>Product</th><th>Token</th><th>Lifecycle stage</th><th>Raised</th><th>Approvals</th><th>Status</th></tr>
    ${s.products.map((p) => `<tr><td><b>${esc(p.brief.name)}</b><div class="small mut">${ASSET[p.brief.assetType]} · ${p.brief.existing ? 'existing security digitalised' : 'new issuance'}</div></td><td class="mono">${p.token ? p.token.symbol : '—'}</td>
      <td><div style="display:flex;gap:3px">${s.stages.map((st, i) => `<span title="${st}" style="width:22px;height:8px;border-radius:4px;background:${p.status === 'live' && i <= p.stage ? 'var(--acc)' : '#e3e9f0'}"></span>`).join('')}</div><span class="small mut">${p.status === 'live' ? s.stages[p.stage] : 'In the launch wizard'}</span></td>
      <td>${musd(p.raised || 0)} / ${musd(p.brief.amount)}</td><td class="small">${Object.keys(p.approvals).length}/3</td><td>${statusChip(p.status)}</td></tr>`).join('')}</table></div>
  <div class="card"><h3>Failed transactions and breaks</h3><div class="small mut">The AI Financial Operations Agent finds the cause; a human applies the fix.</div>
    ${s.exceptions.map((x) => `<div class="check" style="align-items:flex-start"><span>${x.status === 'resolved' ? '✅' : '⚠'}</span><div class="t"><b>${x.id} · ${x.type.replace(/_/g, ' ').toLowerCase()}</b> <span class="small mut">${esc(x.product)} · ${esc(x.broker)} · ${x.amount ? usd(x.amount) : ''} · ${x.opened}</span>
      ${x.analysis ? `<div class="small" style="margin-top:6px"><b>Cause:</b> ${esc(x.analysis.cause)}<br><b>Suggested fix:</b> ${esc(x.analysis.fix)} <span class="mut">(confidence ${Math.round(x.analysis.confidence * 100)}%)</span></div>` : ''}
      ${x.resolvedBy ? `<div class="small mut">Resolved by ${esc(x.resolvedBy)}</div>` : ''}</div>
      ${statusChip(x.status)}${x.status === 'open' ? (x.analysis ? `<button class="sm" data-fix="${x.id}">Apply fix (human)</button>` : `<button class="sm ghost" data-inv="${x.id}">🤖 Investigate</button>`) : ''}</div>`).join('')}</div>
  <div class="card"><h3>AI guardrail test</h3><div class="small mut">The AI agent tries each action against the real policy engine. Only analysis is allowed.</div>
    <button class="sm" data-act="guard" style="margin-top:10px">▶ Run the test</button>
    ${guard ? `<table style="margin-top:10px">${guard.map((g) => `<tr><td>${esc(g.label)}</td><td class="mono small">${g.action}</td><td>${statusChip(g.decision)}</td></tr>`).join('')}</table>` : ''}</div>
  <div class="card"><div style="display:flex;align-items:center;gap:10px"><h3 style="margin:0;flex:1">Audit trail (hash-chained)</h3>
    ${s.auditCheck.ok ? `<span class="chip ok">Chain intact · ${s.auditCheck.entries} entries · head ${s.auditCheck.head}…</span>` : `<span class="chip bad">Chain broken at entry #${s.auditCheck.brokenAt}</span>`}
    <button class="sm danger" data-act="tamper">Tamper with entry #2</button><button class="sm ghost" data-act="reset">Reset demo data</button></div>
    <table style="margin-top:10px"><tr><th>#</th><th>Time</th><th>Actor</th><th>Action</th><th>Target</th><th>Decision</th><th>Detail</th></tr>
    ${s.audit.map((e) => `<tr><td>${e.seq}</td><td class="small mut">${e.ts.slice(11, 19)}</td><td class="small">${esc(e.actor)}</td><td class="mono">${esc(e.action)}</td><td class="small">${esc(e.target)}</td><td>${statusChip(e.decision)}</td><td class="small mut">${esc(e.detail)}</td></tr>`).join('')}</table></div>`;
}
$('#main').addEventListener('click', async (e) => {
  const t = e.target.closest('button'); if (!t) return;
  try {
    if (t.dataset.inv) {
      t.disabled = true; t.textContent = 'Investigating…'; await sleep(900);
      const r = await api('POST', `/api/exceptions/${t.dataset.inv}/investigate`, {}, 'ops'); await render();
      copilot($('#ai'), `Found it. ${r.exception.analysis.cause} My suggestion: ${r.exception.analysis.fix} I cannot move money or tokens myself: a person applies the fix.`);
    }
    if (t.dataset.fix) { await api('POST', `/api/exceptions/${t.dataset.fix}/resolve`, {}, 'ops'); await render(); Voice.say('Fix applied by Nadia and logged.'); }
    if (t.dataset.act === 'guard') {
      guard = [];
      for (const [action, label] of ATTEMPTS) { const r = await api('POST', '/api/ai/attempt', { action, target: 'demo' }); guard.push({ action, label, decision: r.decision }); }
      await render();
      copilot($('#ai'), 'Test complete. I was refused four times: approving, minting, releasing money and changing the whitelist. Only analysis is allowed. Every refusal is in the audit trail.');
    }
    if (t.dataset.act === 'tamper') { const r = await api('POST', '/api/audit/tamper'); await render(); copilot($('#ai'), `Someone edited an old audit entry. The hash chain no longer matches from entry ${r.brokenAt}, so the change is detected at once. Reset the demo to restore a clean log.`); }
    if (t.dataset.act === 'reset') { await api('POST', '/api/reset'); guard = null; await render(); Voice.say('Demo data reset.'); }
  } catch (err) { toast(err.message, true); }
});
(async () => {
  await render();
  const open = ST.exceptions.filter((x) => x.status === 'open').length;
  copilot($('#ai'), `Good day, Nadia. ${ST.products.filter((p) => p.status === 'live').length} products are live and ${open} transactions need attention. Press investigate on any of them and I will find the cause. You can also test my guardrails.`);
  setInterval(() => { if (!document.hidden && !$('#main button:disabled')) render(); }, 8000);
})();
