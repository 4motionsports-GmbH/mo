# docs — where everything is

All documentation of Mo lives in this folder. Each fact is written down **once**; other documents
link to it. Three places, nothing else:

| Place | What | Who reads it |
| --- | --- | --- |
| `docs/*.md` | The backend: how Mo works inside, how to operate it, what the lawyer reviews. | backend agents, the operator, the lawyer |
| [`docs/frontend/`](./frontend/README.md) | Everything about the Shopify theme and the chat widget: the **widget contract** (what the widget sends, receives and renders), the as-built description of the widget and theme (which build is live: `ROLLOUT_TODO.md`), and the current frontend tasks. | the frontend agent (contract + tasks), backend agents (all of it) |
| [`docs/archive/`](./archive/README.md) | Past states: finished plans and hand-offs, audits, spikes, change reports. Never the current state. | context only |

**Live status** — what is uploaded, migrated or switched on in production — is kept in one place
only: [`ROLLOUT_TODO.md`](./ROLLOUT_TODO.md). Every other document describes behaviour and code
defaults („default off in code“), never what is currently live. Screenshots referenced by these documents are in
`docs/screenshots/`.

## Planning

| Document | What it covers |
| --- | --- |
| [`SAAS_PLAN.md`](./SAAS_PLAN.md) | The plan for turning Mo into a multi-tenant product for other Shopify shops: what exists, the product, the architecture of a rebuild, pricing and economics, roadmap, open decisions. A proposal — it changes nothing in the current system and links to the documents below for how Mo works today. Its market research and cost model are in [`archive/saas-plan-2026-12/`](./archive/saas-plan-2026-12/README.md). |
| [`saas/`](./saas/README.md) | The build specification of that product, written for coding agents: decisions, foundation (stack, tenancy, conventions), one chapter per module, data model, interfaces, website, documentation, infrastructure in the EU, privacy and security, quality, and the build plan in work packages. Self-contained; it moves into the new repository when the build starts. It describes a system that does not exist yet and changes nothing here. |

## Backend (`docs/`)

| Document | What it covers |
| --- | --- |
| [`ROLLOUT_TODO.md`](./ROLLOUT_TODO.md) | The operator's open list (top box „Open for M“), step-by-step procedures, live status, Claude's open items. |
| [`WELCOME_VOUCHER_TODO.md`](./WELCOME_VOUCHER_TODO.md) | M's checklist for switching on the newsletter welcome voucher: questions for the client and the lawyer (ready to send), Shopify steps, the frontend prompt, switch-on and live test (open list items 1–6 of `ROLLOUT_TODO.md`, which stays the owner). |
| [`ADMIN_DASHBOARD.md`](./ADMIN_DASHBOARD.md) | The admin dashboard: screens, URL contract, KPI sections (§5), admin API routes (§11). |
| [`FEATURE_INVENTORY.md`](./FEATURE_INVENTORY.md) | Every capability with its id; nothing is removed without the maintainer's decision. |
| [`CUSTOMERS.md`](./CUSTOMERS.md) | The customer entity, Shopify mirror, order ledger, nightly facts, webhooks, erasure, and the design decisions of the customer platform. |
| [`CONSENT_FLOW.md`](./CONSENT_FLOW.md) | The one marketing consent (shared with Shopify), double opt-in, suppression, audit trail, erasure — backend and legal mechanics. |
| [`CUSTOMER_ACCOUNT.md`](./CUSTOMER_ACCOUNT.md) | Sign-in internals: Customer Account OAuth, App Proxy shop recognition, one-time link codes, tokens, merge rule, history storage. |
| [`CAMPAIGNS.md`](./CAMPAIGNS.md) | Campaigns, audiences, the review desk, sends, letters (Pingen), Einzelansprache, discount codes, the Rundmail (one content for a whole audience, §9). |
| [`CONFIGURATOR.md`](./CONFIGURATOR.md) | The Home-Gym-Konfigurator (Men's Health / Women's Health): the page hands its answers to Mo, the curated assortment (Shopify tag), answer chips and the home-gym plan, the admin screen „Konfigurator“, KPIs. |
| [`GIFT_VOUCHERS.md`](./GIFT_VOUCHERS.md) | Geschenkgutscheine: the voucher page `/pages/gutschein`, a Shopify gift card with Mo's own code per paid voucher, the voucher mail and PDF, the Premium-Karte printed by print.one (legal gate), the admin screen „Gutscheine“, configuration, privacy, the go-live checklist and troubleshooting. |
| [`EMAIL_DESIGNS.md`](./EMAIL_DESIGNS.md) | E-mail designs, hero images and sender identities („Absender“). |
| [`EMAIL_TEMPLATES.md`](./EMAIL_TEMPLATES.md) | The operator's e-mail templates („Vorlagen“): the block format every Mo capability is reachable through, the renderer, templates as designs, the AI assistant, picture upload, import / export. |
| [`ORDER_ATTRIBUTION.md`](./ORDER_ATTRIBUTION.md) | Which orders count as Mo's: tiers, window and session anchor, the `_mo` marker. |
| [`DATA_RETENTION.md`](./DATA_RETENTION.md) | Every retention window, its default and env var (0 disables). |
| [`DATABASE.md`](./DATABASE.md) | Migrations, schema notes, the local database, seed and reset scripts. |
| [`AI_MODELS.md`](./AI_MODELS.md) | Which model does what, voice (TTS), costs. |
| [`PROMPT_CACHING.md`](./PROMPT_CACHING.md) | Prompt caching of the chat. |
| [`CATALOG_SYNC.md`](./CATALOG_SYNC.md) | Product catalog sync, Shopify app access and webhook registration. |
| [`BUNDLES.md`](./BUNDLES.md), [`DISCOUNTS.md`](./DISCOUNTS.md) | Personalised bundle offers; discount codes and their expiry. |
| [`QA_KNOWLEDGE.md`](./QA_KNOWLEDGE.md), [`IMPROVEMENT_LOOP.md`](./IMPROVEMENT_LOOP.md) | „Wissen“ (Q&A from conversations); „Verbesserung“ (the improvement loop). |
| [`BUSINESS_SNAPSHOT.md`](./BUSINESS_SNAPSHOT.md) | The business snapshot: every decision figure of a period vs. the previous period (fields, caveats, reuse) — read by the Komplettanalyse and the Verbesserung (runs and effect measurement). |
| [`REPURCHASE_ANALYSIS.md`](./REPURCHASE_ANALYSIS.md) | The repurchase analysis behind the lifecycle segments. |
| [`ANWALTSDOSSIER.md`](./ANWALTSDOSSIER.md) | The dossier for the lawyer (German): data flows, decisions, open questions F-xx. |

## Frontend (`docs/frontend/`)

| Document | What it covers |
| --- | --- |
| [`frontend/API_CONTRACT.md`](./frontend/API_CONTRACT.md) | **The widget contract**: rules for every widget change (§0), every endpoint the widget calls, the routes of the configurator page (§3a–§3c) and the voucher page (§3d), stream parts, KPI events (§5), consent endpoints (§7), locale (§12), changes since 2026-10-01. |
| [`frontend/ACCOUNT_CONTRACT.md`](./frontend/ACCOUNT_CONTRACT.md) | Sign-in, App Proxy recognition, `/api/auth/me`, logout, conversation history, export, erase, the post-sign-in opt-in (gating §6.1, request §6.2). |
| [`frontend/CONSENT_CONTRACT.md`](./frontend/CONSENT_CONTRACT.md) | How the widget shows and renders the consent surfaces. |
| [`frontend/README.md`](./frontend/README.md) + `01`–`07` | The as-built description of the theme and widget at the build named in `frontend/README.md` (written by the frontend agent, maintained here). |
| `frontend/tasks/` | The prompt and tasks of a round while it is open; finished rounds move to `archive/` — the latest is [`archive/frontend-tasks-2026-10-05/`](./archive/frontend-tasks-2026-10-05/README.md). **Open:** [`OPTIN_REWARD_2026-10-08.md`](./frontend/tasks/OPTIN_REWARD_2026-10-08.md) — the backend side of the widget's newsletter-reward round (widget live and dormant, frontend PR #76 / `495fdf6`); progress in [`ROLLOUT_TODO.md`](./ROLLOUT_TODO.md) C.31. |
