header('home');
$('#explain').innerHTML = explainerHTML();
$('#map').innerHTML = '<tr><th>Online store</th><th>Digital Investment Studio</th></tr>' + SHOPIFY_MAP.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');
(async () => {
  const s = await api('GET', '/api/state');
  const top = ['Token creation', 'Issuance &amp; distribution', 'Correspondent clearing', 'Custody &amp; post-trade', 'Secondary market'];
  const roleOf = ['Transfer agent / registry', 'Placement broker-dealer', 'Clearing broker-dealer', 'Qualified custodian', 'Alternative trading system'];
  const count = top.map((_, i) => s.products.filter((p) => p.status === 'live' && p.stage >= i).length);
  $('#lifeTop').innerHTML = top.map((t, i) => `<div class="c"><small>${t}</small><span class="n">${count[i]}</span><b>${roleOf[i]}</b></div>`).join('');
  $('#lifeBottom').innerHTML = s.services.map((x) => `<div class="c dash"><small>${esc(x.what)}</small></div>`).join('');
  window.__lastLine = 'Welcome to the Digital Investment Studio. Think of it as an online store builder for digital investments: create your own product from a template, or distribute an existing one through your own branded portal. Open the Investment Studio to start.';
})();
