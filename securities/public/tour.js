// Guided tutorial: walks the user through the Studio page by page (Create → Distribute → Discover → Operate),
// highlighting the part of the screen it explains, with Back / Next / Skip, progress and the voice guide.
const TOUR = [
  ['welcome', '.wel-center h1', 'Welcome to your Investment Studio', 'This tutorial takes you through the whole platform in a few minutes: the Command Center, then discover opportunities, create products, distribute and sell, manage stores, and operate. Use Next, or the arrow keys.'],
  ['welcome', '#w-ask', 'Describe your idea', 'Type or speak a product idea, for example “Raise $50M for a US Treasury fund”. The AI picks a template and opens the first-product wizard already filled in.'],
  ['welcome', '.fan:nth-of-type(2), .fan', 'Discover securities to sell', 'Like dropshipping: browse products from connected providers and import them into your store. The provider issues, settles and holds; you distribute.'],
  ['command', '.charts-top', 'AI Business Command Center', 'Start here every day — what should I do today to grow the business? Revenue, mix, costs and profit per product, then KPIs and the AI’s top three recommendations, each with why, impact, evidence and next action.'],
  ['radar', '#view', 'Opportunity Radar', 'Opportunities ranked by a deterministic weighted score. Regulatory eligibility is a separate gate: a high score never overrides it.'],
  ['market', '#view', 'Market intelligence', 'Trends and signals behind the opportunities, each labelled as directional or an assumption.'],
  ['simulator', '#view', 'Profitability simulator', 'Change assets, fees, volume and costs: revenue, profit, margin and payback are calculated by plain code, in baseline, optimistic and pessimistic scenarios.'],
  ['marketplace', '#view', 'Investment templates', 'Reusable blueprints: property fund, corporate bond, company shares, government debt, private credit, multi-asset. A template is never approved for sale by itself.'],
  ['products', '#view', 'My digital products', 'Every product moves through a pipeline: Draft, In review, Approved, Tested, Published, Suspended. Click a card to see what is missing.'],
  ['catalog', '#view', 'Product marketplace', 'Existing digital securities from partners. Two actions: “Create similar product” opens the factory, “Request distribution rights” starts the commercial and compliance workflow.'],
  ['providers', '#view', 'Distribution partners', 'Connect providers like suppliers. Connecting tests the catalog feed, order routing and settlement in the sandbox.'],
  ['matchmaker', '#view', 'AI partner matchmaker', 'The AI ranks hypothetical distribution partners by fit, checks eligibility and drafts a partnership proposal. Nothing is ever sent in demo mode.'],
  ['portal', '#view', 'My investment storefront', 'Brand your investor portal, add products, then submit it. Compliance must approve before anyone can invest.'],
  ['customers', '#view', 'Customer stores', 'Each customer gets its own storefront on the platform: own theme, brand, providers, products and orders. Switch between them from the top bar.'],
  ['onboard', '.obw', 'New store wizard', 'Five guided steps: business, theme, brand, products, preview. Everything is prefilled with sample data so you can click straight through.'],
  ['themes', '.tp-cur', 'Storefront themes', 'See the current theme live, describe the business to get AI theme picks, add a theme to the library and publish it.'],
  ['analytics', '#view', 'Performance analytics', 'Six months of revenue and volume with filters, plus AI root-cause analysis: problem, evidence, cause, action, impact and the KPI to verify it.'],
  ['approvals', '#view', 'Compliance center', 'Legal, Compliance, Engineering and Security approve independently, against a version hash. Editing a product clears its approvals. The AI can never approve.'],
  ['welcome', '.wtop a[href="/backend"]', 'The backend', 'Open the Backend to see this app’s server, analytics, the AI agents and governance, and the data and AI pipeline. That is the end of the tutorial: try the five-minute scenario next.'],
];
// TU.auto: "Full auto" plays every step by itself (time per step from its text length, waits for the voice to finish).
const TU = { i: -1, auto: false, timer: 0, seq: 0 };
function tourStart(at = 0, auto = false) { TU.i = at; TU.auto = auto; tourGo(); }
function tourStepMs(text) { return Math.max(6000, text.split(/\s+/).length * 420 + 1500); }
function tourSchedule(text) {
  clearTimeout(TU.timer); if (!TU.auto || TU.i < 0) return;
  const seq = TU.seq, ms = tourStepMs(text), t0 = Date.now();
  const bar = document.querySelector('.tour-auto-bar i'); if (bar) { bar.style.transition = 'none'; bar.style.width = '0'; requestAnimationFrame(() => { bar.style.transition = `width ${ms}ms linear`; bar.style.width = '100%'; }); }
  const tick = () => {
    if (seq !== TU.seq || !TU.auto || TU.i < 0) return;
    const talking = window.speechSynthesis && speechSynthesis.speaking && Date.now() - t0 < ms + 10000;
    if (talking) { TU.timer = setTimeout(tick, 400); return; }
    if (TU.i === TOUR.length - 1) return tourEnd(true);
    TU.i++; tourGo();
  };
  TU.timer = setTimeout(tick, ms);
}
function tourEnd(done) {
  clearTimeout(TU.timer); TU.seq++; TU.auto = false;
  TU.i = -1; document.getElementById('tour')?.remove(); $$('#side a.tour-on').forEach((a) => a.classList.remove('tour-on'));
  localStorage.setItem('ss-tour', done ? 'done' : 'skipped'); if (done) toast('Tutorial finished. Replay it from “🎓 Tutorial” in the sidebar.');
}
async function tourGo() {
  clearTimeout(TU.timer); const seq = ++TU.seq;
  const [v, sel, h, text] = TOUR[TU.i];
  if (V.view !== v) { location.hash = v; }
  let el = null;
  for (let k = 0; k < 40 && !(el = sel.split(',').map((s) => document.querySelector(s.trim())).find(Boolean)); k++) await sleep(100);
  if (V.view !== v) await sleep(300);
  el = sel.split(',').map((s) => document.querySelector(s.trim())).find(Boolean) || $('#view');
  if (seq !== TU.seq || TU.i < 0) return; // a newer step (or the end) took over while this one was loading
  $$('#side a.tour-on').forEach((a) => a.classList.remove('tour-on'));
  const link = document.querySelector(`#side a[data-v="${v}"]`); if (link && v !== 'welcome') link.classList.add('tour-on');
  el.scrollIntoView({ block: 'center', behavior: 'instant' });
  let t = document.getElementById('tour'); if (!t) { t = document.createElement('div'); t.id = 'tour'; document.body.appendChild(t); }
  const r = el.getBoundingClientRect(), pad = 6, top = Math.max(8, r.top - pad), left = Math.max(8, r.left - pad);
  const w = Math.min(r.width + pad * 2, innerWidth - left - 8), hh = Math.min(r.height + pad * 2, innerHeight - top - 8);
  // The coach card is docked bottom-left (over the sidebar), never on top of the highlighted block.
  t.innerHTML = `<div class="tour-spot" style="top:${top}px;left:${left}px;width:${w}px;height:${hh}px"></div>
    <div class="tour-card" role="dialog" aria-label="Tutorial step ${TU.i + 1}">
      <div class="tour-p"><span>🎓 Tutorial · step ${TU.i + 1} of ${TOUR.length}</span><button class="xbtn" data-tour="end" aria-label="Close tutorial">✕</button></div>
      <div class="tour-bar"><i style="width:${((TU.i + 1) / TOUR.length) * 100}%"></i></div>
      <h3>${esc(h)}</h3><p>${esc(text)}</p>
      ${TU.auto ? '<div class="tour-auto-bar" title="Time until the next step"><i></i></div>' : ''}
      <div class="tour-b"><button class="sm ghost" data-tour="end">Skip</button><button class="sm ghost tour-play" data-tour="auto" aria-pressed="${TU.auto}">${TU.auto ? '⏸ Pause' : '▶ Full auto'}</button><span style="flex:1"></span>${TU.i ? '<button class="sm ghost" data-tour="back">← Back</button>' : ''}<button class="sm" data-tour="next">${TU.i === TOUR.length - 1 ? 'Finish ✓' : 'Next →'}</button></div></div>`;
  window.__lastLine = text; Voice.say(`${h}. ${text}`);
  tourSchedule(`${h}. ${text}`);
}
document.addEventListener('click', (e) => {
  const s = e.target.closest('[data-tour-start]'); if (s) { e.preventDefault(); tourStart(0, s.hasAttribute('data-tour-auto')); return; }
  const b = e.target.closest('[data-tour]'); if (!b) return;
  if (b.dataset.tour === 'end') return tourEnd(false);
  if (b.dataset.tour === 'auto') { // pause / resume full auto without leaving the step
    TU.auto = !TU.auto; clearTimeout(TU.timer);
    b.textContent = TU.auto ? '⏸ Pause' : '▶ Full auto'; b.setAttribute('aria-pressed', TU.auto);
    document.querySelector('.tour-auto-bar')?.remove();
    if (TU.auto) { b.closest('.tour-card').querySelector('.tour-b').insertAdjacentHTML('beforebegin', '<div class="tour-auto-bar" title="Time until the next step"><i></i></div>'); const [, , h, text] = TOUR[TU.i]; tourSchedule(`${h}. ${text}`); }
    return;
  }
  if (b.dataset.tour === 'back' && TU.i > 0) { TU.i--; tourGo(); }
  if (b.dataset.tour === 'next') { if (TU.i === TOUR.length - 1) return tourEnd(true); TU.i++; tourGo(); }
});
document.addEventListener('keydown', (e) => {
  if (TU.i < 0 || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.key === 'ArrowRight') { if (TU.i === TOUR.length - 1) tourEnd(true); else { TU.i++; tourGo(); } }
  if (e.key === 'ArrowLeft' && TU.i > 0) { TU.i--; tourGo(); }
  if (e.key === 'Escape') tourEnd(false);
});
addEventListener('resize', () => { if (TU.i >= 0) tourGo(); });
