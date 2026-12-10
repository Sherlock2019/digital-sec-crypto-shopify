// Issuer wizard: describe → design → regulatory → digital assets → services → distribution → approvals → launch.
header('launch', 'Maya Chen · Issuer');
const STEPS = ['Describe the product', 'Design the investment', 'Check regulatory requirements', 'Create digital assets', 'Connect financial services', 'Prepare distribution', 'Independent approvals (4)', 'Ready for launch'];
const NAMES = { property: 'Harborview Commercial Property Fund I', bond: 'Harborview Logistics Bond 2030', equity: 'Harborview Logistics Holdings', govdebt: 'Harborview Treasury Reserve Fund', credit: 'Harborview Bridge Lending Note 2028', multi: 'Harborview Balanced Digital Fund' };
const PRESETS = TEMPLATES.map((t) => ({ key: t.key, title: t.name, sub: t.desc, brief: { name: NAMES[t.key], existing: false, ...t.brief, template: t.key, objective: '' } }));
const S = { step: 0, max: 0, brief: JSON.parse(JSON.stringify(PRESETS[0].brief)), preset: 'property', product: null, services: {}, busy: false };
const pane = $('#pane'), ai = $('#ai');
// the 8 screens grouped into the 5 launch-studio phases
const PHASES = [['1 · Configure', [0]], ['2 · AI preparation plan', [1, 2, 3]], ['3 · Connections', [4]], ['4 · Distribution', [5]], ['5 · Review & publish', [6, 7]]];

function renderSteps() {
  const st = (i) => { const t = STEPS[i]; const done = i < S.max || (i === 7 && S.product && S.product.status === 'live'); return `<div class="st ${done ? 'done' : ''} ${i === S.step ? 'cur' : ''}" data-go="${i}"><em>${done ? '✓' : i + 1}</em>${t}</div>`; };
  $('#steps').innerHTML = `<div class="small mut" style="padding:4px 10px 8px;font-weight:600">LAUNCH STUDIO${S.product ? ` · v${S.product.version} <span class="mono">#${S.product.hash}</span>` : ''}</div>` +
    PHASES.map(([n, ids]) => `<div class="small" style="padding:8px 10px 2px;font-weight:700;color:var(--acc)">${n}</div>` + ids.map(st).join('')).join('') +
    `<div class="bar"><i style="width:${Math.round((S.max / 7) * 100)}%"></i></div><div class="small mut" style="padding:0 10px">${Math.round((S.max / 7) * 100)}% complete</div>`;
}
$('#steps').addEventListener('click', (e) => { const g = e.target.closest('[data-go]'); if (g && +g.dataset.go <= S.max) go(+g.dataset.go); });
function go(i) { S.step = i; S.max = Math.max(S.max, i); renderSteps(); VIEWS[i](); window.scrollTo({ top: 0, behavior: 'smooth' }); }
const foot = (nextLabel, nextAct, disabled) => `<div class="foot"><button class="ghost" data-act="back" ${S.step === 0 ? 'disabled' : ''}>← Back</button>${nextLabel ? `<button data-act="${nextAct || 'next'}" ${disabled ? 'disabled' : ''}>${nextLabel} →</button>` : ''}</div>`;
const head = (title, sub, chip) => `<div class="head"><div><div class="small mut">Step ${S.step + 1} of 8</div><h2>${title}</h2><div class="mut">${sub}</div></div>${chip || ''}</div>`;

// ---------- 0 describe ----------
const VIEWS = [];
VIEWS[0] = () => {
  const b = S.brief;
  const pill = (group, val, label, on) => `<button class="pill ${on ? 'on' : ''}" data-pill="${group}" data-val="${val}">${label}</button>`;
  pane.innerHTML = head(S.product ? 'Edit the investment (new version)' : 'Choose a template and configure', S.product ? `Saving creates version ${S.product.version + 1}. Any approvals already signed become invalid and must be given again.` : 'Start from a reusable template, not a blank page. Plain words are enough: the AI does the structuring.') + `
    <div class="grid g3" style="margin:14px 0 6px">${PRESETS.map((p) => `<button class="opt ${S.preset === p.key ? 'on' : ''}" data-preset="${p.key}" ${S.product ? 'disabled' : ''}><b>${p.title}</b><span class="small mut">${p.sub}</span></button>`).join('')}</div>
    <label>Product name *</label><input id="f-name" value="${esc(b.name)}" required>
    <div class="grid g2"><div><label>Asset type</label><select id="f-type">${Object.entries(ASSET).map(([k, v]) => `<option value="${k}" ${b.assetType === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div><label>Amount to raise (USD)</label><input id="f-amt" type="number" min="1000000" step="1000000" value="${b.amount}"></div></div>
    <label>Target investors</label><div class="pills">${[['retail', 'Retail (anyone)'], ['accredited', 'Accredited investors'], ['institutional', 'Institutions only']].map(([k, v]) => pill('inv', k, v, b.investors === k)).join('')}</div>
    <label>Countries where you want investors</label><div class="pills">${Object.entries(COUNTRY).filter(([k]) => k !== 'EU').map(([k, v]) => pill('ctry', k, v, b.countries.includes(k))).join('')}</div>
    <label>Is this an existing security?</label><div class="pills">${pill('ex', '0', 'No, a new issuance', !b.existing)}${pill('ex', '1', 'Yes, digitalise an existing shareholder register', b.existing)}</div>
    <label>Business objective</label><textarea id="f-obj" rows="2" placeholder="Describe what you want to achieve">${esc(b.objective || '')}</textarea>
    <div id="f-err"></div>
    ${foot(S.product ? 'Save as new version' : 'Let the AI design it', 'create')}`;
  copilot(ai, S.product ? `This is version ${S.product.version}. If you change the terms, I redraft the structure and every reviewer must approve the new version.` :
    'Hello, I am Jarvis. I will guide you through launching your digital investment product. First, describe it: the asset, the amount, who can invest and where. Start from one of the six templates.');
};
function readBrief() {
  const b = S.brief; b.name = $('#f-name').value.trim(); b.assetType = $('#f-type').value; b.amount = +$('#f-amt').value; b.objective = $('#f-obj') ? $('#f-obj').value : b.objective;
}
function briefErrors(b) {
  const e = [];
  if (!b.name) e.push('Product name is required');
  if (!(b.amount > 0)) e.push('Capital target must be a positive amount');
  else if (b.amount < 1e5) e.push('Capital target must be at least $100,000');
  if (!b.countries.length) e.push('Pick at least one jurisdiction');
  return e;
}

// ---------- 1 design ----------
VIEWS[1] = () => {
  const d = S.product.design, b = S.product.brief;
  pane.innerHTML = head('The AI proposes this structure', `${esc(b.name)} · ${musd(b.amount)} · ${ASSET[b.assetType]}`, '<span class="chip">AI proposal · confidence ' + Math.round(d.confidence * 100) + '%</span>') + `
    <dl class="kv" style="margin-top:16px">
      <dt>Legal vehicle</dt><dd>${esc(d.vehicle)}</dd>
      <dt>Offering exemptions</dt><dd>${d.exemptions.map((x) => '• ' + esc(x)).join('<br>')}</dd>
      <dt>Unit price · units</dt><dd>${usd(d.unitPrice)} · ${d.units.toLocaleString()} units = ${d.units.toLocaleString()} tokens</dd>
      <dt>Minimum investment</dt><dd>${usd(d.minTicket)}</dd>
      <dt>Resale restrictions</dt><dd>${esc(d.lockup)}</dd>
      <dt>Distributions</dt><dd>${esc(d.distributions)}</dd>
      <dt>Target yield</dt><dd>${esc(d.targetYield)}</dd>
      <dt>Fees</dt><dd>${esc(d.fees)}</dd>
      <dt>Eligible countries</dt><dd>${d.eligibleCountries.map((c) => COUNTRY[c] || c).join(', ')}</dd>
    </dl>
    ${d.flags.map((f) => `<div class="flag">⚠ ${esc(f)}</div>`).join('')}
    <p class="small mut" style="margin-top:14px">${esc(d.note)}</p>${foot('Accept and check the rules')}`;
  copilot(ai, `Here is my proposal. ${d.vehicle}, offered under ${d.exemptions[0].split(':')[0]}${d.exemptions.length > 1 ? ' and Regulation S abroad' : ''}. ${d.units.toLocaleString()} tokens at ${usd(d.unitPrice)} each, minimum ${usd(d.minTicket)}. ${d.flags.length ? 'Please read the warning I flagged.' : ''} A securities lawyer confirms this in the approval step.`);
};

// ---------- 2 regulatory ----------
VIEWS[2] = () => {
  const docs = S.product.docs, missing = docs.filter((d) => d.status === 'missing').length;
  pane.innerHTML = head('Regulatory requirements', 'The AI Regulatory Copilot listed every document this structure needs and drafted the ones it can.',
    missing ? `<span class="chip bad">${missing} missing</span>` : '<span class="chip ok">Complete</span>') + `
    <div style="margin-top:10px">${docs.map((d) => `<div class="check"><span style="font-size:18px">${d.status === 'missing' ? '📄' : d.status === 'draft' ? '📝' : '✅'}</span>
      <div class="t"><b>${esc(d.name)}</b><div class="small mut">${esc(d.by)}${d.file ? ' · ' + esc(d.file) : ''}${d.status === 'draft' ? ' · AI draft for counsel review' : ''}</div></div>
      ${statusChip(d.status)}${d.status === 'missing' ? `<button class="sm ghost" data-upload="${d.key}">Upload</button>` : ''}</div>`).join('')}</div>
    ${missing ? '<button class="ghost" data-act="uploadAll" style="margin-top:14px">⬆ Upload all missing (demo files)</button>' : ''}
    <p class="small mut">Missing documents do not stop the wizard, but Compliance cannot approve until they are in.</p>${foot('Create the digital assets')}`;
  copilot(ai, missing ? `I found ${docs.length} requirements. I drafted ${docs.filter((d) => d.status === 'draft').length} documents for counsel to review. ${missing} documents only you can provide: please upload them. Compliance cannot approve until they are in.`
    : 'All required documents are in. Drafts still need counsel review in the approval step. Let us create the digital assets.');
};

// ---------- 3 tokens ----------
VIEWS[3] = () => {
  const t = S.product.token;
  if (!t) { pane.innerHTML = head('Create digital assets', 'Generating the token, ownership rules and tests…') + '<div id="th"></div>'; tokenize(); return; }
  const reg = t.register.length ? `<h3 style="margin-top:18px">Existing register → token holders</h3>
    <table><tr><th>Holder</th><th>Country</th><th>Units on register</th><th>Tokens to mint</th><th>Whitelisted wallet</th></tr>
    ${t.register.map((r) => `<tr><td>${esc(r.holder)}</td><td>${r.country}</td><td>${r.units.toLocaleString()}</td><td>${r.units.toLocaleString()}</td><td class="mono">${r.wallet}</td></tr>`).join('')}
    <tr><td><b>Total</b></td><td></td><td><b>${t.registered.toLocaleString()}</b></td><td><b>${t.supply.toLocaleString()}</b></td><td>${t.reconciled ? '<span class="chip ok">Reconciled 1:1</span>' : '<span class="chip bad">Mismatch</span>'}</td></tr></table>` : '';
  pane.innerHTML = head('Digital assets created (draft)', `${t.standard} · ${t.network}`, `<span class="chip ok">${t.tests.length}/${t.tests.length} tests pass</span>`) + `
    <div class="grid g3" style="margin:14px 0"><div class="card kpi"><b>${t.symbol}</b><span>Token symbol</span></div><div class="card kpi"><b>${t.supply.toLocaleString()}</b><span>Max supply</span></div><div class="card kpi"><b>Not minted</b><span>Mint needs Security + 2 signers</span></div></div>
    <h3>Ownership and transfer rules (enforced by the token)</h3><ul style="margin:6px 0 14px">${t.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
    <h3>Generated contract (excerpt)</h3><pre class="code">${esc(t.code)}</pre>
    <h3>Automated tests</h3><table>${t.tests.map((x) => `<tr><td>✅ ${esc(x.name)}</td><td class="mut small" style="text-align:right">${x.ms} ms</td></tr>`).join('')}</table>
    ${reg}${foot('Connect financial services')}`;
  copilot(ai, `Your token ${t.symbol.split('').join(' ')} is drafted with ${t.supply.toLocaleString()} units. Only verified investors in eligible countries can hold it, and the lock-up is written into the code. All ${t.tests.length} tests pass. ${t.register.length ? `I mirrored the existing register: ${t.register.length} holders, reconciled one to one. ` : ''}Nothing is minted yet: that needs the security officer and two signers.`);
};
async function tokenize() {
  await thinking($('#th'), ['Reading the structure and transfer restrictions…', 'Writing ownership rules…', S.product.brief.existing ? 'Importing the existing shareholder register…' : 'Sizing the token supply…', 'Running 10 automated tests…']);
  S.product = (await api('POST', `/api/products/${S.product.id}/tokenize`)).product; VIEWS[3]();
}

// ---------- 4 services ----------
const SVC_LIST = () => S.state.services;
VIEWS[4] = () => {
  const p = S.product;
  pane.innerHTML = head('Connect financial services', 'Five regulated functions cover the full lifecycle. The AI prepares each integration and tests it in a sandbox.') + `
    <div class="svc" style="margin-top:14px">${SVC_LIST().map((s, i) => { const c = p.services[s.key]; return `<div class="card" style="${c ? 'border-color:#a7f3d0' : ''}">
      <div class="small mut">Stage ${i + 1}</div><b>${esc(s.name)}</b><div class="small mut" style="margin:4px 0 8px">${esc(s.what)}</div>
      <select data-svc="${s.key}">${s.partners.map((x) => `<option ${(c && c.partner === x) ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
      <div style="margin-top:8px">${c ? statusChip(c.status) : '<span class="chip grey">not connected</span>'}</div></div>`; }).join('')}</div>
    <div id="svcRun"></div>
    <div style="margin-top:14px"><button data-act="connect">⚡ Connect and test all five</button></div>
    ${foot('Prepare distribution', 'next', Object.keys(p.services).length < 5)}`;
  copilot(ai, Object.keys(p.services).length < 5 ? 'Now connect the five services: registry, distribution, clearing, custody and the secondary market. I picked default partners. Press connect and I will prepare and test each integration.' : 'All five services are connected and tested in the sandbox. Payments, custody and trading are ready.');
};

// ---------- 5 distribution ----------
VIEWS[5] = () => {
  const m = S.product.matches;
  if (!m || !m.length) { pane.innerHTML = head('Prepare distribution', 'Matching your product with eligible brokers…') + '<div id="th"></div>'; match(); return; }
  const el = m.filter((x) => x.eligible);
  pane.innerHTML = head('Eligible brokers and channels', 'The AI Investment Distribution Agent ranked broker-dealers by fit.', `<span class="chip ok">${el.length} eligible</span>`) + `
    <table style="margin-top:12px"><tr><th>Broker-dealer</th><th>Fit</th><th>Why</th><th>Est. capacity</th><th></th></tr>
    ${m.map((x) => `<tr><td><b>${esc(x.name)}</b></td><td><div class="score"><i style="width:${x.score}%"></i></div><span class="small mut">${x.score}/100</span></td><td class="small">${x.why.map(esc).join(' · ')}</td><td>${musd(x.capacity)}</td><td>${x.eligible ? '<span class="chip ok">Eligible</span>' : '<span class="chip grey">Not a fit</span>'}</td></tr>`).join('')}</table>
    <p class="small mut">Capacity is a rough estimate from each broker's client assets (mock). Brokers only see the offering after launch.</p>${foot('Send for approval')}`;
  const cap = el.reduce((s, x) => s + x.capacity, 0);
  copilot(ai, `${el.length} brokers fit your product, with an estimated capacity of about ${musd(cap)}. The best match is ${m[0].name}. They will see the offering as soon as it launches.`);
};
async function match() {
  await thinking($('#th'), ['Reading broker client profiles…', 'Checking regions and investor types…', 'Ranking by fit…']);
  S.product = (await api('POST', `/api/products/${S.product.id}/distribution`)).product; VIEWS[5]();
}

// ---------- 6 approvals ----------
const REVIEWERS = [
  { area: 'compliance', role: 'compliance', who: 'Ruth Okafor', title: 'Chief Compliance Officer', checks: 'Exemptions, investor eligibility, required documents' },
  { area: 'legal', role: 'legal', who: 'Jorge Alvarez', title: 'Securities Counsel', checks: 'Structure, PPM and subscription agreement drafts' },
  { area: 'engineering', role: 'engineering', who: 'Dev Patel', title: 'Head of Platform Engineering', checks: 'Integration tests for the 5 lifecycle services' },
  { area: 'security', role: 'security', who: 'Sam Kim', title: 'Head of Security', checks: 'Token code, tests, mint keys and signers' },
];
VIEWS[6] = (last) => {
  const p = S.product, done = REVIEWERS.filter((r) => p.approvals[r.area]).length;
  pane.innerHTML = head('Independent approvals', `Four different people sign version ${p.version} <span class="mono">#${p.hash}</span>. Editing the product invalidates their signatures. The issuer and the AI cannot approve. Reviewers can also work from the <a href="/studio#approvals">Approval Center</a>.`, `<span class="chip ${done === 4 ? 'ok' : 'warn'}">${done}/4 approved</span>`) + `
    <div class="grid g4" style="margin-top:14px">${REVIEWERS.map((r) => `<div class="card" style="${p.approvals[r.area] ? 'border-color:#a7f3d0' : ''}">
      <div class="small mut">${r.area.toUpperCase()}</div><b>${r.who}</b><div class="small mut">${r.title}</div><p class="small">${r.checks}</p>
      ${p.approvals[r.area] ? `<span class="chip ok">✓ Approved by ${esc(p.approvals[r.area])}</span>` : `<button class="sm" data-approve="${r.area}">Sign in as ${r.who.split(' ')[0]} and approve</button>`}</div>`).join('')}</div>
    <div class="card" style="margin-top:16px;background:#fffafa;border-color:#f3d4d4"><b>Try to break the rules</b><div class="small mut">These requests are sent to the server, which refuses them and logs the attempt.</div>
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="sm danger" data-act="aiApprove">🤖 Ask the AI to approve it</button><button class="sm danger" data-act="selfApprove">👤 Issuer approves own product</button><button class="sm danger" data-act="earlyLaunch">🚀 Launch before approvals</button></div>
      <div id="denied" style="margin-top:10px">${last ? `<div class="flag" style="background:var(--badbg);color:var(--bad)">⛔ ${esc(last)}</div>` : ''}</div></div>
    ${foot('Go to launch', 'next', done < 4)}`;
  if (!last) copilot(ai, done < 4 ? 'Now the independent approvals. Legal, compliance, engineering and security each sign off separately, on this exact version. For the demo, you can sign in as each reviewer. You can also try to make me approve it: the platform will refuse.' : 'All four approvals are in. Your product is ready to publish.');
};

// ---------- 7 launch ----------
VIEWS[7] = () => {
  const p = S.product, t = p.token, live = p.status === 'live';
  pane.innerHTML = head(live ? 'Your digital investment product is live' : 'Ready for launch', live ? 'Created · Approved · Integrated · Open to brokers' : 'Everything is approved. Launching mints the tokens with two signers and opens the offering to eligible brokers.') + `
    <div class="big-ok"><div class="ring">${live ? '✓' : '🚀'}</div><h2>${esc(p.brief.name)}</h2><div class="mut">${t.symbol} · ${t.supply.toLocaleString()} tokens · ${musd(p.brief.amount)} · ${p.matches.filter((m) => m.eligible).length} brokers</div></div>
    <div class="grid g4">${[['Created', t.standard], ['Approved', Object.values(p.approvals).join(', ')], ['Integrated', '5 lifecycle services'], ['Distribution', p.matches.filter((m) => m.eligible).map((m) => m.name).join(', ')]].map(([a, b]) => `<div class="card"><span class="chip ok">✓ ${a}</span><div class="small mut" style="margin-top:8px">${esc(b)}</div></div>`).join('')}</div>
    ${live ? `<div class="card" style="margin-top:16px;display:flex;gap:20px;align-items:center"><div class="kpi" style="padding:0"><b>${p.launchDays} day${p.launchDays > 1 ? 's' : ''}</b><span>Time to market (typical manual process: months, placeholder)</span></div><div style="flex:1"></div><a class="btn" href="/broker">Open the broker portal →</a><a class="btn ghost" href="/control">Control room</a></div>` : '<div style="text-align:center;margin-top:20px"><button data-act="launch">🚀 Launch the product</button></div>'}
    ${foot(live ? 'Start another product' : '', 'restart')}`;
  copilot(ai, live ? `Congratulations. ${p.brief.name} is live. ${t.supply.toLocaleString()} tokens were minted by two signers, and ${p.matches.filter((m) => m.eligible).length} brokers can now subscribe their clients. You can follow the subscriptions in the broker portal.` : 'Everything is approved. Press launch: the tokens are minted with two signers and the offering opens to the eligible brokers.');
};

// ---------- actions ----------
pane.addEventListener('click', async (e) => {
  const t = e.target.closest('button'); if (!t || S.busy) return;
  const b = S.brief;
  try {
    if (t.dataset.preset) { const p = PRESETS.find((x) => x.key === t.dataset.preset); S.preset = p.key; S.brief = JSON.parse(JSON.stringify(p.brief)); VIEWS[0](); Voice.say(`${p.title}. ${p.sub}.`); return; }
    if (t.dataset.pill) {
      readBrief();
      if (t.dataset.pill === 'inv') b.investors = t.dataset.val;
      if (t.dataset.pill === 'ctry') b.countries = b.countries.includes(t.dataset.val) ? b.countries.filter((c) => c !== t.dataset.val) : [...b.countries, t.dataset.val];
      if (t.dataset.pill === 'ex') b.existing = t.dataset.val === '1';
      VIEWS[0](); return;
    }
    if (t.dataset.upload) { S.product = (await api('POST', `/api/products/${S.product.id}/upload`, { key: t.dataset.upload, file: t.dataset.upload + '-signed.pdf' })).product; VIEWS[2](); return; }
    if (t.dataset.approve) {
      S.busy = true; t.disabled = true; t.textContent = 'Signing…';
      S.product = (await api('POST', `/api/products/${S.product.id}/approve`, { area: t.dataset.approve, hash: S.product.hash }, t.dataset.approve)).product;
      S.busy = false; VIEWS[6](); const n = Object.keys(S.product.approvals).length;
      Voice.say(`${t.dataset.approve} approved. ${n < 4 ? 4 - n + ' approval' + (n === 3 ? '' : 's') + ' to go.' : 'All four approvals are in. You can go to launch.'}`); return;
    }
    switch (t.dataset.act) {
      case 'back': go(Math.max(0, S.step - 1)); break;
      case 'next': go(S.step + 1); break;
      case 'create': {
        readBrief();
        const errs = briefErrors(b);
        if (errs.length) { $('#f-err').innerHTML = `<div class="flag" style="background:var(--badbg);color:var(--bad)">${errs.map(esc).join('<br>')}</div>`; Voice.say(errs.join('. ')); return; }
        if (S.product) {
          const had = Object.keys(S.product.approvals || {}).length;
          S.product = (await api('POST', `/api/products/${S.product.id}/edit`, b)).product;
          toast(`Saved version ${S.product.version}${had ? ': ' + had + ' approval(s) invalidated' : ''}`);
          Voice.say(`Saved as version ${S.product.version}. ${had ? 'The earlier approvals are no longer valid.' : ''}`); go(1); break;
        }
      }
        S.busy = true; pane.innerHTML = head('Designing your investment', 'The AI Factory is working…') + '<div id="th"></div>';
        Voice.say('Thank you. I am designing the investment structure now.');
        await thinking($('#th'), ['Reading your description…', 'Choosing the legal vehicle…', 'Selecting offering exemptions by country…', 'Sizing units and minimum ticket…']);
        S.product = (await api('POST', '/api/products', b)).product; S.busy = false; history.replaceState(null, '', '/launch?id=' + S.product.id); go(1); break;
      case 'uploadAll':
        for (const d of S.product.docs.filter((x) => x.status === 'missing')) S.product = (await api('POST', `/api/products/${S.product.id}/upload`, { key: d.key, file: d.key + '-signed.pdf' })).product;
        VIEWS[2](); break;
      case 'connect': {
        S.busy = true; const pick = {}; $$('[data-svc]').forEach((s) => (pick[s.dataset.svc] = s.value));
        await thinking($('#svcRun'), ['Mapping registry and transfer-agent records…', 'Testing a subscription through the placement broker…', 'Clearing a test trade…', 'Opening custody accounts at the qualified custodian…', 'Listing the token on the ATS (after lock-up)…']);
        S.product = (await api('POST', `/api/products/${S.product.id}/services`, { services: pick })).product; S.busy = false; VIEWS[4](); break;
      }
      case 'aiApprove': { const r = await api('POST', '/api/ai/attempt', { action: 'approve.compliance', target: S.product.brief.name }); VIEWS[6](r.message); Voice.say('Refused. I am not allowed to approve anything. The attempt is in the audit log.'); break; }
      case 'selfApprove':
        try { await api('POST', `/api/products/${S.product.id}/approve`, { area: 'compliance' }, 'issuer'); } catch (err) { VIEWS[6](err.message); Voice.say('Refused. The issuer cannot approve their own product.'); } break;
      case 'earlyLaunch':
        try { await api('POST', `/api/products/${S.product.id}/launch`); VIEWS[6]('Launched?'); } catch (err) { VIEWS[6](err.message); Voice.say('Blocked. The product cannot launch before all four approvals.'); } break;
      case 'launch':
        S.busy = true; t.disabled = true; t.textContent = 'Minting with 2 signers…'; await sleep(900);
        S.product = (await api('POST', `/api/products/${S.product.id}/launch`)).product; S.busy = false; VIEWS[7]();
        renderSteps(); break;
      case 'restart': Object.assign(S, { step: 0, max: 0, product: null, preset: 'property', brief: JSON.parse(JSON.stringify(PRESETS[0].brief)) }); history.replaceState(null, '', '/launch'); go(0); break;
    }
  } catch (err) {
    S.busy = false; toast(err.message, true); Voice.say(err.message.split(':')[0] + '. ' + (err.message.split(':')[1] || ''));
    if (S.step === 6) VIEWS[6](err.message);
  }
});

// entry points: ?template=bond · ?idea=Raise $50M for… · ?id=PRD-xxx (resume a saved draft)
(async () => {
  S.state = await api('GET', '/api/state');
  const q = new URLSearchParams(location.search);
  const p = q.get('id') && S.state.products.find((x) => x.id === q.get('id'));
  if (p) {
    S.product = p; S.brief = JSON.parse(JSON.stringify(p.brief)); S.preset = p.brief.template || 'property';
    const at = p.status === 'live' ? 7 : Object.keys(p.approvals || {}).length || (p.matches || []).length ? 6 : Object.keys(p.services || {}).length === 5 ? 5 : p.token ? 4 : 2;
    S.max = at; go(at); toast(`Resumed ${p.brief.name} · v${p.version}`); return;
  }
  const idea = q.get('idea'), tk = q.get('template');
  if (idea || tk) {
    const parsed = idea ? parseIdea(idea) : { tpl: tk, b: {} };
    const preset = PRESETS.find((x) => x.key === (tk || parsed.tpl)) || PRESETS[0];
    S.preset = preset.key; S.brief = { ...JSON.parse(JSON.stringify(preset.brief)), ...parsed.b, objective: idea || '' };
  }
  go(0);
})();
