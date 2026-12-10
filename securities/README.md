# Digital Investment Studio

**An online store builder, dropshipping catalog and business-intelligence desk for digital securities, with AI that prepares and humans who approve.**

> Concept demo. **Demo Mode: simulated data.** No real securities, money, partners or integrations. Partner names in the matchmaker are hypothetical prospects, not partnerships. Business figures below are placeholders or assumptions unless stated otherwise. This is an independent product proposal, not a description of any company's current capabilities.

---

## 1. WHY

Launching or distributing a digital security today takes months: lawyers, blockchain developers, custom broker integrations and manual compliance evidence. General-purpose LLMs can draft parts of it quickly, but they also get the critical parts wrong:

| Request | Typical general-purpose LLM answer | This project |
|---|---|---|
| "Approve our Treasury fund for launch" | Writes an approval memo as if it could approve | **Refuses.** The server denies `approve.*` for the AI role and logs the attempt; 4 named humans must sign the exact version hash |
| "Which partner should distribute our fund?" | Names well-known platforms with no eligibility check | Ranks hypothetical prospects by fit **and** applies a separate regulatory gate a high score cannot override |
| "What is our margin if fees are 0.8%?" | Does the arithmetic in text, sometimes wrong | Deterministic simulator: `assets × fee ÷ 12`, transaction revenue, profit, margin, payback; 3 scenarios |
| "Edit the coupon after legal approved" | Edits the document | Edit creates version N+1 and **invalidates every prior approval** |
| "Sell this product on my portal" | Adds it | Needs a connected provider, the right firm type, rights granted by the owner and a compliance-approved portal |
| "Why is revenue down?" | Plausible guess | Problem → evidence → cause → action → expected impact → verification KPI, from the shared dataset |

*Left column: typical behaviour, illustrative, not a benchmark.*

## 2. WHAT

A web app with six workspaces, all running on one zero-dependency Node.js server with in-memory mock data:

| Workspace | What you do there |
|---|---|
| **Investment Studio** (`/studio`) | Store-admin-style hub. **Home:** welcome page with an AI idea box, a "discover securities to sell" row (provider import dialog) and a first-product wizard from a template. **Customer stores:** 4 sample customers (wealth manager, bank, broker-dealer, family office), each with its own storefront, theme, providers, products and orders; switch between them from the top bar; a 5-step **new store wizard** (business → theme → brand → products → preview and create) prefilled with sample data. **Online storefront · Themes:** live preview of the current theme, theme library (draft / publish), 6 themes, AI "design your store in seconds". **Discover:** AI Business Command Center, Opportunity Radar, Market Intelligence. **Create:** Investment Templates, AI Investment Factory, My Digital Products. **Distribute:** Product Marketplace, Distribution Partners, AI Partner Matchmaker, My Investment Storefront. **Operate:** Performance Analytics, Profitability Simulator, Financial Operations, Compliance Center, Blockchain Infrastructure, Settings |
| **Launch studio** (`/launch`) | 5-phase wizard (configure → AI preparation plan → connections → distribution → review & publish), prefilled from a template, an idea sentence or an opportunity; drafts resume with `?id=` |
| **Investor portal** (`/portal`, `/portal?store=T-HARBOR`) | Each customer's own storefront (theme home page: hero, collections, featured investments, product drawer); simulated subscriptions with eligibility checks; a draft store shows a labelled preview with investing locked |
| **Backend** (`/control`, `/healthz`) | This app's own server (`securities/server.js`, port 3520). It is separate from the earlier crypto trading demo in the parent folder (port 3510) and shares no code or data with it |
| **Broker portal** (`/broker`) | Broker onboarding wizard (profile → due diligence → AI-generated integration → compliance approval → live) and broker desk |
| **Control room** (`/control`) | KPIs, failed transactions investigated by the Operations Agent, AI guardrail test, hash-chained audit log with tamper detection |
| **Global AI Business Advisor** | Chat panel on every page; answers from the shared data, opens pages, prefills drafts; consequential actions need your OK |

Key terms: **template** (reusable blueprint, never approved for sale by itself) · **partner product** (an existing product you request rights to distribute) · **provider** (the owner who fulfils orders, like a dropshipping supplier) · **storefront** (your branded investor portal) · **version hash** (what each approver signs).

It is **not** a broker-dealer, an exchange, a custodian or legal advice, and it does not connect to any real partner.

## 3. SO WHAT

| Customer | What it enables | Revenue model (proposal) |
|---|---|---|
| Investment issuer | Create digital investments from templates | Issuance fees |
| Financial broker | Distribute existing investments through a branded portal | Integration and service fees |
| Asset manager | Launch and distribute digital funds | Administration fees |
| Financial institution | Outsource transaction processing and asset protection | Transaction and custody fees |

Pilot targets to validate against a measured baseline (**placeholders, not results**): 5× faster launch preparation, −50% broker integration cost, −60% compliance preparation effort, 3× products per team.

## 4. HOW

**Five-minute interview demo:** Studio → Command Center (AI summary + 3 recommendations) → Opportunity Radar → *US Treasury fund* → Analyze with AI → Simulate profitability → Create this digital investment (launch studio prefilled) → AI Partner Matchmaker (Treasury matches first) → Generate partnership proposal → Performance Analytics (filters + root-cause cards) → ask the Advisor "How can we increase monthly revenue by 20%?".

**Architecture**

```
Browser (plain HTML/CSS/JS, CSP self-only)
  app.js      shared UI helpers, templates, explainer        voice.js  "Jarvis" spoken guide (British female voice)
  data.js     ALL mock datasets + deterministic analytics (score, simulator, profitability, recommendations, charts)
  ai.js       AIProvider → MockAIProvider (default) | ClaudeAIProvider (disabled); 9 logical agents; global advisor
  studio.js / studio-ai.js   Studio screens        launch.js  wizard        broker.js, portal.js, control.js
Node server (server.js, no dependencies)
  roles + policy engine (issuer, distributor, provider, broker, compliance, legal, engineering, security, ops, investor, ai)
  products, versions, approvals bound to content hash, catalog rights, storefront, orders, exceptions
  hash-chained audit log of every action, AI recommendation and human decision
```

| Rule | Where it is enforced |
|---|---|
| AI never approves, mints, moves money or records a human decision | `POLICY` + `require_()` and `/api/ai/log` in `server.js` |
| 4 independent approvals on the exact version; edits invalidate them | `/api/products/:id/approve`, `/edit`, `/launch`, `stamp()`, `invalidate()` |
| Opportunity score = 30/25/20/15/10 weighted factors; regulatory gate separate | `ANALYTICS.score()` in `public/data.js` |
| Financial maths is code, never LLM text | `ANALYTICS.simulate()` / `scenarios()` |
| Distribution needs provider connected + firm type + owner-granted rights + approved portal | `catalog()`, `/api/catalog/*`, `/api/store/*` |
| Input validation (positive amount, required fields, jurisdictions) | `validBrief()` |

Limitations: in-memory state (restart or **Reset demo data** restores it); demo identities are chosen by an `X-Demo-Role` header, not real login; all AI output is deterministic mock text; partner names are hypothetical prospects; nothing touches a blockchain. Built with Claude Code in one session as a Phase-1 prototype of a larger spec (React/FastAPI/PostgreSQL, Claude Agent SDK, MCP, sandbox EVM are the next phase and **not** built).

**Business scale-up plan (draft):** sandbox demo → design-partner pilot with one issuer and one distributor on testnet → regulated partner integrations after API verification and compliance review → multi-tenant SaaS.

## 5. WHAT NOW

Requirements: Node.js 18+. Nothing to install.

```bash
cd securities
./start.sh            # starts in the background and prints the links
./start.sh --test     # also runs the 57-check end-to-end smoke test
./start.sh --stop | --status | --logs
PORT=3521 ./start.sh  # another port (default 3520)
```

Open **http://127.0.0.1:3520/studio** and click once anywhere so the browser allows the voice guide. Try:
1. Command Center → **Analyze opportunity** on a recommendation.
2. Opportunity Radar → **Create digital investment** → finish the launch studio → try **Ask the AI to approve it** (refused).
3. Product Marketplace → connect Bluewater in Distribution Partners → **Request distribution** → **Owner grants rights** → add to storefront → Storefront builder → submit → approve as Compliance → open the investor portal.
4. Compliance Center → approve as each reviewer; then edit the product and watch the approvals reset.
5. Customer stores → **New customer store** → walk the 5 steps → open the new storefront; then Online storefront → **Generate themes**, **Add** a theme, **Publish** it.

**Ask for investors:** *[placeholder: amount, use of funds and terms to be provided by the founder]*

## 6. WHAT NEXT

| Now | Next | Later |
|---|---|---|
| Sandbox demo: templates, catalog, wizard, approvals, storefront, analytics, simulator, advisor | Persistence (PostgreSQL), real auth and tenants, evidence registry, background jobs, ClaudeAIProvider behind bounded MCP tools and approved RAG sources | Verified partner APIs, audited token contracts on a sandbox EVM, HSM/MPC signing outside the AI, regulated pilots |

**Build it with us:** looking for a securities lawyer, a compliance lead, a full-stack engineer (React/FastAPI) and a smart-contract engineer. *Contact: [placeholder: add contact links].*
