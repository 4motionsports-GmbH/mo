# From Mo to a product — SaaS plan

**Status:** plan for discussion, version 0.2, 5 December 2026. Nothing in this document is decided or built. It describes what exists in this repository, what a product for many Shopify shops could be, how it would be built from scratch, and what it could earn. Chapter 12 lists the decisions that are yours.

**How to read it:** chapter 1 is the whole plan on one page. Chapters 2–3 look back (what we built, what we learned), 4–6 define the product, 7 is the architecture, 8–9 the money and the route to customers, 10–13 the roadmap, risks, decisions and the questions for the two prospects.

**How far to trust it:** facts about the current system were read from this repository and its documents. Market figures, competitor prices and Shopify platform rules come from web-search extracts of 4 December 2026 — the pages themselves could not be opened, so treat them as planning values (Appendix A). Costs are a model, not measurements (Appendix B). Legal points are summaries, not advice.

**Contents**

1. [The plan on one page](#1-the-plan-on-one-page)
2. [What we have built](#2-what-we-have-built)
3. [What we learned](#3-what-we-learned--the-part-worth-more-than-the-code)
4. [The market](#4-the-market-what-changed-who-competes-where-the-gap-is)
5. [The product](#5-the-product)
6. [Feature map: from Mo to the product](#6-feature-map-from-mo-to-the-product)
7. [Architecture of the new system](#7-architecture-of-the-new-system)
8. [Pricing and economics](#8-pricing-and-economics)
9. [Go-to-market](#9-go-to-market)
10. [Roadmap](#10-roadmap)
11. [Risks](#11-risks)
12. [Decisions needed from you](#12-decisions-needed-from-you)
13. [Questions for the two prospects](#13-questions-for-the-two-prospects)
- [Appendix A — Sources and confidence](#appendix-a--sources-and-confidence) · [B — Cost model](#appendix-b--assumptions-of-the-cost-model) · [C — German terms](#appendix-c--german-terms-kept-from-the-current-system)

---

## 1. The plan on one page

**What exists.** For one shop, Mo already does what otherwise takes four tools and an agency: an AI advisor on the storefront that recommends real products under hard guarantees; a customer platform that mirrors 24,357 customers and 31,441 orders and measures each person's lifecycle; individually AI-written mails that a person approves at a review desk; consent, double opt-in and deletion built for German law; an attribution ledger with honestly named tiers; and loops that turn failed conversations into knowledge and measure whether a change helped. It is about 247,000 lines, single-tenant in every layer, and configured through 153 environment variables.

**The idea.** Shops that sell things people need advice on lose their salesperson when they go online. The product gives them one back: **it advises, remembers every customer, follows up personally with a human in control, and proves what it earned.** The category is clienteling for online shops; the first market is DACH.

**Why there is room.** A plain AI chat widget has been free in Shopify since mid-2026, and Klaviyo now bundles agents — so the product must not be a chatbot. But no product found combines a consultative advisor, a customer platform, human-reviewed individual outreach, German-grade consent handling and attribution with a control group. Merchants' two loudest complaints about paid AI tools are bill shock and wrong answers; both are design points here. The beachhead (advice-heavy DACH shops above €100k revenue) is about 4,200 merchants; all DACH verticals above €100k about 21,000.

**What we would sell.** Seven modules — Advisor, Brain, Customers, Desk, Campaigns, Proof, Trust — in three tiers at **€149, €449 and €990 a month** plus enterprise, priced by shop size with allowances instead of per-reply meters, and a free "Customer X-ray" that shows a merchant their own repurchase curves before they pay. New compared with today: a standing control group in every shop, onboarding by interview and rehearsal instead of developer time, the merchant's sales knowledge published to external AI agents, and vertical packs.

**What it would earn.** Estimated cost of goods is between about a fifth and just under half of the price, depending on how fully a shop uses its allowances; the advisor conversation is the cost that matters (planning value €0.10, target €0.06). Three scenarios for month 36: 60, 180 or 450 paying shops — €0.2M, €1.0M or €3.2M of annual recurring revenue. Shopify takes nothing from the first US$1M of lifetime revenue and 15 % after that. These are planning values; the two prospects are the only real demand signal.

**How we would build it.** From scratch, as a new public Shopify app: multi-tenant from the first table with row-level security, one modular monolith with a web and a worker process on Postgres, the widget as a theme app extension, the prompt in four layers (platform core, vertical pack, merchant Brain, session), settings and legal approvals as audited data. The tested rule cores are ported; everything around them is rewritten. Four phases: foundations and decisions (4 weeks), the advisor for two pilots (≈ 3 months), customers, Desk and Proof (≈ 3 months), public launch (≈ 3 months). The reference shop stays on the current system until each module reaches parity.

**What must be settled first.**

1. The rights to what was built with the current client, and that client's role in the product (D1).
2. The real numbers from production — cost per consultation, conversion, mail results — which exist only on the live KPI screen (D9).
3. Paid pilots with the two prospects, and their answers to ten questions (chapter 13).
4. Shopify's approvals: customer-data access and full order history requested in the first week, and the app itself submitted for review early — an unreviewed app cannot be installed on a pilot's live shop (D3).
5. Whether bulk newsletters are rebuilt or routed to the merchant's existing tool (D6).
## 2. What we have built

One deployment for one shop: Next.js on Vercel (Frankfurt), Neon Postgres, TypeScript around dependency-free tested cores. Counted on 4 December 2026:

| | |
| --- | --- |
| Source | ≈ 247,000 lines; 649 library modules, of which 225 are pure rule cores (≈ 66,000 lines) |
| Tests | 217 test files, 2,738 tests (≈ 46,000 lines) — all on the pure cores; none on the SQL layer, the routes or the interface; no CI pipeline |
| HTTP routes | 195, of which 135 admin routes — each one re-checks authentication itself |
| Database | 83 forward-only migrations run by hand, about 50 tables, no tenant column anywhere |
| Scheduled jobs | 12, all bound by a 300-second function limit |
| Configuration | 153 environment variables (the example file is 1,019 lines) |
| Admin | 13 screens, ≈ 54,000 lines, 47 own interface components, German |
| Documentation | ≈ 29,000 lines of living documents plus an archive |
| Storefront widget | ≈ 6,500 lines in the client's theme repository, copied by hand |
| Data in production | 24,357 customers and 31,441 orders mirrored; ≈ 1,000 products |

The capabilities, grouped the way the new product is cut. "Live" means in production at the reference shop; "gated" means built and switched off, usually waiting for a legal answer. The complete list with every control is [`FEATURE_INVENTORY.md`](./FEATURE_INVENTORY.md); current production status is [`ROLLOUT_TODO.md`](./ROLLOUT_TODO.md).

### 2.1 Storefront advisor

| Capability | Status |
| --- | --- |
| Streaming consultation with up to six tool steps per turn; server-opened greeting; page-change notes | Live |
| Silent need profile during the conversation (level, focus, space, budget, housing, noise …) → one of ten advice modes | Live |
| Catalog knowledge: daily sync plus webhooks, need-oriented product documents, vector retrieval, variant-exact recommendations | Live |
| Guards: sold-out products are never recommended or carted; cards only from tool calls; no silent variant swap; product rules (pairs, quantity steps, floor coverage) | Live |
| Selling actions: product card, comparison, server-built cart link, combined checkout, contact hand-over, conversation summary by e-mail | Live |
| Product-page and collection-page context, with a holdout mechanism | Live (holdout at 0 %) |
| Order status for signed-in customers | Live |
| Memory for returning visitors, graded by proof of identity and consent | Built; effective only with consent |
| Voice: dictation, hands-free mode, read-aloud | Live |
| English | Partial |
| Prompt caching and cost recording per call | Live |

### 2.2 Widget and identity

Launcher and panel (docked sidebar, modal, full-screen mobile), safe Markdown, local history, nudges, deep links, product-page button, product Q&A tab with structured data, capture form with served consent copy, sign-in through Shopify customer accounts and recognition of shop logins through a signed proxy, account drawer (history, PDF summary, data export, erase everything), telemetry with 35 event names, the attribution stamp on the cart. All live. Weak spots: manual deployment, no version signal, hooks into one theme, accessibility gaps, 19 known bugs.

### 2.3 Customer platform

| Capability | Status |
| --- | --- |
| Mirror of every Shopify customer; order ledger with refunds and codes; bulk import; 13 webhook topics; nightly reconcile; silence alarm | Live |
| Nightly deterministic facts: recency/frequency/value, lifecycle stage, value tier, churn risk, complements, engagement | Live |
| Lifecycle boundaries measured from the shop's own 28,541 orders: median repurchase after 88 / 81 / 68 days across the value tiers; 38.6 % of buyers above €150 buy an accessory in days 7–30 | Live, produced by a manual script |
| Customer list with search, 12 filters, 10 preset views; one person with profile, timeline, orders, chats, consent, correspondence | Live |
| AI profile from chats, mails and purchases; question-answering over one person's record with sources | Live for consented people; whole-base profile gated |
| Three identity tiers, one-time link codes, deterministic merge over 18 tables | Live (conflict review has no interface) |
| Write-back to Shopify through a target-state outbox: consent | Live; tags and erasure gated |

### 2.4 Consent, deletion, retention

One marketing consent per person shared with Shopify in both directions, resolved by a pure function and logged as events; versioned consent texts served by the backend and echoed byte for byte; double opt-in; suppression list; one-click unsubscribe; objections to profiling and to postal advertising; a fail-closed gate chain in front of every send; one deletion function with tombstones and a test that parses every migration; export and deletion in the customer's own account; about 20 retention windows where 0 means "off", never "delete everything"; a lawyer dossier with data inventory and 51 tracked questions. All live. Weak spots: the client's own basics (processor register, impact assessment, privacy policy) are open; approvals are environment switches; `shop/redact` only raises an alert.

### 2.5 Campaigns, mail, offers, letters — a third of the repository

| Capability | Status |
| --- | --- |
| Four campaign kinds: lifecycle (re-entry after 180 days), promotion, hand-picked 1:1, bulk | Live |
| Audience builder over customer facts (19 fields, live count, AI filter suggestion), always inside consent | Live |
| One AI-written mail per recipient from profile, purchases and briefing; 2–3 recommended products or one personal Set | Live |
| Review desk: verdict first, precomputed checks, keyboard-driven, scheduling, test contacts, three maximally different samples, cost estimate | Live |
| Bulk engine: one reviewed, frozen content; exactly-once batches; pacing; analytics — proven in Black Week 2026 | Live |
| Template block editor (18 block types), three code designs, agentic AI designer, AI hero image per recipient | Live (value of the hero image unproven) |
| Single-use codes scoped to the shown products, minted at send; real unlisted Shopify bundle as a personal Set; countdown; coupon card | Live |
| Click tracking by redirect, no open pixel; anonymous rating; bounce and complaint handling | Live |
| Inbound mail into the operator inbox with AI summary and reply draft | Live |
| Advertising letters on paper with an 11-step gate chain | Built; waits for a lawyer's answer |

### 2.6 Operator inbox (Eingang)

Hourly, deterministic rules turn facts into 14 kinds of items ("advised but did not buy", "accessory window open", "repurchase due", "valuable customer going quiet", "offer expiring", "dissatisfied", "delivery problem" …), ranked, self-closing, with an on-demand AI suggestion that is re-checked against consent and limits, and a 14-day outcome per decision. Live. Whether the client's team works it daily is not evidenced; automatic suggestions are still switched off.

### 2.7 Measurement and learning loops

| Capability | Status |
| --- | --- |
| Attribution ledger: token → cart attribute → order webhooks → three named tiers; 30-day window from the last consultation; refunds; unresolved markers counted | Live |
| KPI screen with about 100 figures in seven groups, period comparison, release annotations | Live |
| Business snapshot: one versioned, PII-free structure with stable keys for all AI analysis | Live |
| Conversation analysis (category, quality), insights roll-up | Live, on demand — about 36 % of conversations analysed |
| Wissen: gaps from failed conversations → answer queue → published to product page and advisor | Live |
| Verbesserung: suggestions in six lanes, versioned team instructions to the advisor, before/after effect measurement with tested statistics | Live |
| Komplettanalyse: twelve-chapter AI management report with PDF | Live |
| AI cost per call site, cache hit rate, revenue per euro of AI cost | Live |

### 2.8 Built for this client only

The Home-Gym-Konfigurator (a guided planning page with a media cooperation), gift vouchers with a designer and printed cards (built, not switched on), showroom suggestions, ten fitness personas, euro thresholds for a high-ticket, low-frequency shop. These are the raw material for the guided-selling builder and the fitness pack — not for the platform core.
## 3. What we learned — the part worth more than the code

The code will be rewritten. What must survive are the rules, each paid for by an incident, a lawyer's question or a wrong number on a screen. The codebase review collected well over a hundred; these twelve principles carry most of them, and each becomes a structural property of the new system rather than a convention.

| # | Principle | Where it came from | What it becomes |
| --- | --- | --- | --- |
| 1 | **The model proposes, code decides.** | Product cards for products that did not exist; a model stating prices; a suggestion proposing a discount to someone without consent | Cards only from tool calls plus a server check; prices, codes and deadlines never from the model; every AI suggestion re-checked against consent and limits; statistics computed by tested code |
| 2 | **One write path per concept.** | Consent, deletion, the customer mirror and merges each had several writers once | One function each, plus a test that parses the schema so a new table cannot escape deletion — extended by "cannot escape tenant isolation" |
| 3 | **Fail closed where the law is, fail soft everywhere else.** | A database error must not send a mail — and must not break a chat answer | Send gates block on any doubt; background work logs and continues; the storefront never notices our outages |
| 4 | **Exactly-once is designed.** | A lost provider answer followed by a rate-limited retry sent a second mail (11 November 2026) | Atomic claims, the batch row as idempotency anchor, the order row before print submission, an approval fingerprint that returns a changed mail to review |
| 5 | **Webhooks are a hint, the reconcile is the truth.** | All 13 subscriptions vanished for six days in October 2026; nobody noticed | Subscriptions declared with the app, nightly reconcile, silence alarm per shop, monotonic stage ladders for out-of-order events, health on the home screen |
| 6 | **Measure the shop, do not assume it.** | The first lifecycle design assumed that bigger purchases mean longer waits; 28,541 orders showed the opposite (median repurchase after 88 / 81 / 68 days across the three value tiers) and that the accessory window is days 7–30 | Thresholds from the shop's own order history, computed at onboarding and shown to the merchant |
| 7 | **Honest numbers keep the owner's trust.** | Attribution anchored at the first chat lost returning customers; two sources counted one order twice | Tiers named for what they are, unattributable orders counted, one ledger instead of several approximations, minimum bases, "a KPI changes meaning with a release" as data |
| 8 | **People approve what reaches a customer — so approval must take seconds.** | About 200 mails per operator-day is the realistic ceiling | The Desk: verdict before detail, precomputed checks, one-key fixes; a different guarantee (one reviewed, frozen content) for bulk |
| 9 | **Mandatory elements live outside editable text.** | Gmail clips at 102 KB and hides the unsubscribe link; "Hallo ," for 1,481 recipients without a first name; a web-font link counted as a click | Deterministic blocks, a closed block vocabulary, size budget, lints, inert previews in the admin |
| 10 | **A client you cannot deploy needs a contract.** | The widget lived in a theme we did not control | Additive-only protocol, capability negotiation, version signal — and, now, a theme app extension we do deploy |
| 11 | **Stable prompts, metered calls.** | Cache misses from byte changes; a background job exhausting the provider limit that the storefront chat shares (24 November 2026) | Snapshot-pinned prompt layers; cost per call site; separate quotas for storefront and background; budgets per shop |
| 12 | **Configuration by redeploy does not scale past one customer.** | Legal approvals as environment switches; every sender domain a dashboard visit plus a redeploy; migrations by hand | Settings, attestations and flags as audited data; wizards for domains; automatic migrations |

Smaller rules that are easy to lose and expensive to relearn:

- Pin the time zone; never inherit the host's. (It caused hydration errors — and made the model tell a customer the wrong order date.)
- A discount code is minted at send, never at draft; its scope is exactly the products shown; it is never combinable.
- A link in a mail may unsubscribe on GET, but never delete.
- Lost consent suppresses, it never deletes; deleted people stay on a tombstone list so an import cannot recreate them.
- Never link a session to a customer from an identifier in a URL — only through a redeemed one-time code.
- A deduplication key names the episode (this order, this chat), not a calendar window.
- Long model calls: read the stream to its end, budget from the step's start, lower the effort on retry, make every step claimable.
- Describe needs, not specifications, when embedding products.
- Design every widget change for the oldest version still in the wild.
- A webhook storm (an ERP pushing hundreds of stock updates in minutes) must be absorbed, not answered with errors that trigger redeliveries: acknowledge, coalesce, drain later — per shop.
- Retry reads, never blindly retry writes to Shopify; a timed-out mutation may already have happened.
- No signing secret may ever fall back to a value the browser can see; every encryption key needs an identifier so it can be rotated.
- Every batch queue needs an attempt stamp, or one permanently failing record blocks a slot forever.

What hurt, and therefore shapes chapter 7:

| Pain today | Design answer |
| --- | --- |
| No tenant anywhere: global unique keys, environment as configuration, one shared secret, one admin password | Tenancy, row-level security, named users from Shopify, settings as data |
| Catalog and vectors as two 35 MB JSON blobs searched in memory; no hybrid search; no test set | Postgres with full-text and vectors; evaluation set per shop |
| One 1,502-line prompt in two languages, a third of it fitness, a third the merchant | Four layers: core, vertical pack, merchant Brain, session |
| Everything heavy inside 300-second scheduled functions; analyses that stop when the browser tab closes | A worker with a transactional queue |
| Widget copied by hand into one theme; no version; no tests left | Theme app extension, protocol version, contract tests |
| Rate limits keyed by a header the client sends; no spend cap | Server-issued session tokens; budgets |
| Only 36 % of conversations analysed because analysis is a button | Automatic analysis on the small model for a fraction of a cent |
| Attribution without a control group | Holdouts as a platform feature |
## 4. The market: what changed, who competes, where the gap is

Confidence note for this chapter: every figure is tagged **[market]** in spirit — it comes from web-search extracts collected on 4 December 2026. The vendor and Shopify pages themselves could not be opened from the research environment. Treat the numbers as planning values and re-read each one at its source before it goes into a pitch deck or a price list. Sources are listed in Appendix A.

### 4.1 Three shifts that define the playing field

1. **A plain AI chat widget is now free.** Shopify Inbox has shipped an opt-in AI sales associate at no charge since about June 2026: it answers questions, recommends products, adds to cart and looks up orders. Shopify also moved the merchant "knowledge base" for AI agents into the admin (the standalone app is retired by 15 January 2027) and made stores discoverable inside ChatGPT, Copilot, Gemini and Perplexity through "agentic storefronts" and the Universal Commerce Protocol (announced January 2026). Consequence: a product whose pitch is "an AI chatbot for your shop" has no price left. Part of shopping will also start in external agents and never see an on-site widget.
2. **Klaviyo is the competitor to plan against.** It sits on roughly 14 % of Shopify stores and about half of Shopify Plus, earns about $600 per customer per month, sells a Customer Agent from $50 per 75 resolved conversations (≈ $0.67 each) and a marketing agent ("Composer", $20 per 2,000 credits), and has had a German EU data environment in limited availability since September 2026. Asking a merchant to leave Klaviyo costs them about 80 hours and four to six weeks of domain warm-up. Consequence: the product must work **next to** Klaviyo, not instead of it.
3. **Buyers have been burned.** The two recurring complaints about paid AI chat tools are bill shock (overages, traffic caps, double metering) and wrong answers that need babysitting. Vendor uplift claims are self-selected; no vendor had published a completed holdout test by mid-2026. The most sober public figure is from Gorgias: orders "influenced" by its AI are 1.9 % of GMV (4 % for considered purchases), and about 14 % of conversations are followed by an order within three days — most of it on the weakest signal. Consequence: predictable pricing and honest measurement are open positions in the market.

### 4.2 Competitors and what they charge

| Product | What it is | Price signal |
| --- | --- | --- |
| Shopify Inbox AI | Free on-site assistant; widget only, not proactive, no e-mail, no memory across sessions | Free |
| Klaviyo Customer Agent / Composer / Customer Hub | Service + marketing agents inside the leading e-mail platform | Agent from $50 per 75 resolved conversations; Composer $20 per 2,000 credits; plus the e-mail plan: $30 / $100 / $150 / $400 / $720 / $1,380 per month at 1k / 5k / 10k / 25k / 50k / 100k profiles |
| Rep AI | AI sales chat, priced by sessions | $39–46 at 3k sessions up to $578–726 at 80k |
| Zipchat | AI sales chat, priced by replies | $64–960 |
| Alhena | AI shopping assistant | $239–1,199, $1.20 per extra conversation |
| Dialog | AI shopping assistant | $399 / $799 |
| Gorgias AI agent | Helpdesk with AI agent | $0.85–1.00 per automated interaction plus the helpdesk plan |
| Fin for Ecommerce (Intercom) | Service agent | $0.99 per outcome |
| Tidio Lyro | Service agent | $0.70–0.78 per conversation |
| Qualimero, moinAI (DACH) | German AI advisor / chatbot, not Shopify-centred | ≈ €750 and from €475 per month |
| LTV.ai, Retain AI, Needle | AI-written individual e-mails | $500 minimum; $49 per 500; $2,999 |
| Retention / e-mail agencies | People doing by hand what the Desk automates | $3,000–10,000 per month |

A reference shop with 1,000 conversations a month pays between $190 and $1,200 for chat alone, depending on the vendor — a sixfold spread that shows the market has not settled on a meter.

### 4.3 The gap nobody fills

No product found combines these in one tool:

- a **consultative advisor** for considered purchases (not a service bot),
- a **customer platform** that keeps what was learned in the conversation next to the order history,
- **AI-written individual outreach with a human review desk** (the closest vendors either send without review or cost $500–3,000 a month for that alone),
- **consent and deletion handling built for German law**, and
- **attribution with a stated method and a built-in holdout**.

Also rare: memory across sessions (1 of 15 agents surveyed), physical mail as a channel, and cost shown next to revenue. Mo already does every one of these for one shop. That is the opening.

### 4.4 Market size

| Segment | Merchants | Value at list price | Basis |
| --- | --- | --- | --- |
| Live Shopify stores worldwide | ≈ 3.2 million | — | tracker data, ±30 % |
| DACH Shopify stores | ≈ 145,000 (DE 108k, CH 24k, AT 12k) | — | tracker data |
| DACH above €100k revenue | ≈ 21,000 (13–28k) | ≈ €66M per year | own estimate of revenue bands |
| DACH above €1M revenue | ≈ 5,000 | — | own estimate |
| **Beachhead: DACH, advice-heavy verticals, above €100k** | **≈ 4,200 (1,900–7,100)** | **≈ €13M per year** | 15–25 % of the band |
| EU, all verticals above €100k | — | ≈ €242M per year | extrapolated |
| Worldwide above €100k | — | ≈ €1.4B per year | extrapolated |

Reading: the beachhead is real but small, so the product must be vertical-neutral and bilingual (German, English) from the first day, and sell to all DACH verticals above roughly €500k revenue once two or three references exist. The headline buyers are the about 7,000 DACH merchants between €500k and €10M revenue: large enough to pay €300–1,000 a month, too small to staff a CRM team. €1M of annual recurring revenue needs about 280 customers at €299 or about 105 at €799.

Two sobering figures: only about 1.8 % of Shopify stores show detectable app spending above $100 a month, and the top 1 % of apps take about 72 % of app revenue. App Store discovery will not carry this product; references and agencies will.

Tailwind: Shopify's European merchant volume grew 33 % year on year (Q3 2026) while German online retail grew about 4 %. Shopify-only is a sound three-year bet. Shopware still leads the German mid-market, so the data model should not make a second connector impossible later.

### 4.5 Why us

- **A working reference.** One shop with 24,357 customers and 31,441 orders runs the whole loop in production, including a Black Week bulk send. Competitors show demos; we can show an operating system.
- **Lessons that cannot be bought.** About 100 documented rules — from "a discount code is minted at send, never at draft" to "anchor the attribution window at the last consultation" — each came from an incident or a legal question. Chapter 3 lists the ones that shape the new product.
- **German legal depth as a feature.** Double opt-in, § 7 UWG, PAngV price rules, GDPR erasure with tombstones, AI Act labelling: US tools treat these as settings; here they are the structure.
- **Timing.** The free chat widget pushes merchants to ask "what does a paid AI tool do that Shopify's does not?" The answer — it knows your customers, follows up personally and proves its effect — is exactly what exists here.
## 5. The product

Working title in this document: **the product**. "Mo" is the persona of the first shop; whether that name carries over is decision D2 in chapter 12.

### 5.1 Positioning

> **The digital specialist salesperson for Shopify shops that sell things people need advice on.** It advises on the storefront, remembers every customer, follows up personally — and proves what it earned.

The category to claim is **clienteling for online shops**: what a good salesperson in a specialist store does (ask, advise, remember, call back when the right thing arrives), done by software with a human in control. In German the pitch is shorter: *Fachberatung, die sich an jeden Kunden erinnert.*

What it is not: a helpdesk, a newsletter tool, a chatbot builder. It replaces the retention agency and the "AI chat" line item; it works next to Klaviyo, the helpdesk and Shopify's own AI.

### 5.2 Who it is for

**Ideal customer.** A Shopify merchant in DACH with €500k–€10M revenue whose products need explaining: average order above about €150, a catalog of 200–20,000 products with variants and compatibility questions, accessories or consumables that make a second purchase natural, and a marketing/service team of one to three people. No data team, no CRM specialist.

**Verticals, in order of fit:** sports and fitness equipment (the reference), bikes and e-bikes, outdoor, furniture and mattresses, tools and garden, consumer electronics and hi-fi, coffee and kitchen machines, baby gear, musical instruments, pet specialist, pool and sauna. Regulated advice (supplements, medical devices) only with a dedicated pack and legal review.

**Not for:** impulse products under about €50 with nothing to explain, shops under €100k revenue (they cannot carry any paid tool), marketplaces-first sellers, and merchants who want a service bot for "where is my order" — Shopify's free assistant and the helpdesks do that.

### 5.3 The product map

Seven modules. The first three are the entry product; the next three are what makes merchants stay; the seventh runs through all of them.

| Module | German name | What the merchant gets | Comes from (today) |
| --- | --- | --- | --- |
| **Advisor** | Berater | The storefront consultant: asks about needs, recommends real products with real prices, compares, builds the cart, remembers returning customers, hands over to a human. Guided-selling flows for the shop's hero categories. | Chat core, widget, Konfigurator |
| **Brain** | Wissen | Everything the advisor knows and how it should behave: catalog understanding, policies, tone, advice rules, answers mined from real questions. Versioned, testable, published with one click. | Prompt, Wissen, directives |
| **Customers** | Kunden | Every Shopify customer with orders, conversations, mails, measured lifecycle stage and an AI-written profile. Segments from facts, not guesses. | Customer platform |
| **Desk** | Eingang | The daily review desk: the system proposes individual actions (a personal mail, a letter, a voucher), each with reason and verdict; the operator approves, edits or skips in seconds. | Eingang, Prüftisch |
| **Campaigns** | Kampagnen | Audiences from customer facts; one personal AI mail per recipient or one reviewed mail for many; single-use offers; routes to the merchant's own e-mail tool. | Campaign subsystem |
| **Proof** | Wirkung | What the product earned and what it cost: attribution ledger with honest tiers, holdout results, AI and postage cost, a monthly report, and suggestions for what to improve. | Attribution, KPIs, Verbesserung, Komplettanalyse |
| **Trust** | Recht & Sicherheit | One consent ledger shared with Shopify, double opt-in, deletion and export, retention, AI disclosure, audit log, roles, the data-processing paperwork. | Consent, erasure, retention |

### 5.4 The merchant's week with the product

- **Always on:** the advisor answers shoppers. Every consultation updates the customer's profile and may create a Desk item ("asked about a rack for a low ceiling, did not buy").
- **Ten minutes a day:** the operator opens the Desk. Twenty proposals wait, each a finished draft with products, reason and checks. Keys: send, schedule, skip, regenerate. Nothing reaches a customer without this approval — until the merchant chooses, per play, to let proven plays run with sampled review.
- **Once a week:** a digest — what shoppers asked that the shop could not answer, which products were requested but are not in the catalog, which objections came up, which suggested improvement to the Brain is waiting for a yes.
- **Once a month:** the Proof report — revenue by tier, the holdout comparison, cost, and three decisions the strategist model recommends, each with the number it rests on.

### 5.5 Onboarding: first value in one afternoon

Today a new shop would need weeks of the developer's time. The target is that a merchant gets from install to a useful result alone, and to a live advisor in days.

1. **Install** from a link or the App Store. Catalog, customers and orders are imported in the background.
2. **Customer X-ray** (free, before any payment): repurchase curves, lifecycle stages, value tiers and accessory rates **measured from this shop's own orders**, plus an estimate of lapsed high-value customers and consultations without purchase. For the reference shop these measurements were hand-made analysis; they become the automatic first screen — and the best sales argument, because it is the merchant's own data.
3. **Brain draft.** The system writes the first Brain from the catalog, the shop's policies and its pages, and marks what it could not find.
4. **Einarbeitung** ("training the new colleague"): a 15-minute interview in which the AI asks the merchant what a new salesperson would need to know — typical questions, what to recommend when, what never to say. The answers become advice rules.
5. **Probeberatung** (rehearsal): simulated shoppers, built from the vertical pack and the shop's catalog, hold 50 conversations. The merchant reads graded transcripts, corrects answers in place, and each correction becomes a rule. A quality score gates go-live.
6. **Go live:** one click in the theme editor enables the advisor (Shopify does not let an app do this for the merchant; a deep link takes them there). An automatic check confirms the widget loads and a test order reaches the ledger.
7. **Sending set-up** (when the Desk is switched on): the merchant adds three DNS records for a sending subdomain; the system verifies them, sends a test mail and starts a warm-up schedule.

### 5.6 What makes it different

Ten points, the first six already proven in production at the reference shop.

1. **It sells like a specialist, with guarantees in code.** Product cards exist only when a tool call produced them and a server guard confirms the product is real and available; a missing variant is never silently swapped for another (German price law); prices never come from the model. Competitors promise "no hallucinations"; here it is a contract.
2. **It remembers.** A consultation becomes a profile that the next conversation and the next mail use — with fail-closed gates so memory is used only for a proven identity.
3. **The Desk: AI drafts, a human decides in 15 seconds.** Every draft arrives with precomputed checks and one-key fixes. This is the feature no mainstream tool has, and the one German merchants need to be comfortable with AI outreach at all.
4. **Offers that are honest by construction.** Single-use codes scoped to exactly the products shown, minted only at send; real countdowns that can only understate the time left; strike prices only when genuinely lower.
5. **It improves itself, with permission.** Failed conversations become proposed answers (published to the advisor and to the product page in one approval); a strategist model reads the real prompt and the real numbers and proposes short, versioned instructions; their effect is measured by tested statistics, not by the model's opinion.
6. **Legal by construction.** One consent state shared with Shopify, double opt-in with proof, one deletion path with tombstones, AI labelling, no tracking pixel. In DACH this removes the main objection to buying.
7. **Proof by default** *(new)*. Every shop has a standing control group — a share of visitors who do not get the advisor, a share of each audience that does not get the mail. The product reports incremental revenue with its uncertainty, and says "too early to tell" when that is the truth. No competitor publishes this.
8. **Flat pricing, no bill shock** *(new)*. Tiers by shop size with generous allowances; when an allowance is reached the product degrades gently (cheaper model, no proactive openers) and asks — it never bills an overage the merchant did not approve. The AI cost is shown to the merchant.
9. **The Brain travels** *(new)*. The same reviewed knowledge is published where shoppers' own AI agents look: Shopify's knowledge base, product metafields, the agentic storefront feed. The advisor becomes one of several outlets of the merchant's sales knowledge — a hedge against shopping moving into ChatGPT and Gemini.
10. **Paper** *(later)*. A personal letter for the best customers and for people without e-mail consent, inside the same campaign, with its own gate chain and postage budget. Unusual, and in DACH it works.

A network effect to build towards: with the merchants' opt-in, anonymised results are pooled per vertical — benchmark rates, the taxonomy of unmet needs, and above all a **library of advice rules with their measured effect across shops**. A new furniture shop then starts with the rules that worked for the last ten.

### 5.7 Plays: the unit of outreach

A play is a reusable recipe: a **signal** (what happened), an **audience rule**, a **content brief**, a **channel**, a **holdout share** and **guardrails**. The product ships a library; thresholds are filled from the shop's own measurements.

| Play | Signal | Default channel |
| --- | --- | --- |
| Consultation without purchase | Advised on a product, no order after 48 hours | Personal mail (consent) |
| Accessory gap | Bought the main item, not the accessory most buyers add within 30 days | Personal mail |
| Second-purchase window | Approaching this value tier's median repurchase day | Personal mail |
| Consumable due | Typical reorder interval reached | Personal mail |
| High-value customer going quiet | Past twice their own usual interval | Personal mail, then letter |
| Set-up help | Day 3 after delivery of a product that needs assembly | Service mail (no advertising) |
| Back in stock / successor arrived | A product the customer asked about is available | Personal mail |
| Welcome after double opt-in | Consent confirmed | Personal mail with first-purchase offer |

### 5.8 Vertical packs

A pack is data, not code: need taxonomies and the questions a good salesperson asks, compatibility concepts, safety notes, seasonal plays, simulated shopper personas for the rehearsal, and evaluation conversations. The **fitness pack** is extracted from the reference shop — roughly a third of today's 1,502-line prompt is fitness logic, a third is generic sales behaviour (which becomes the platform core) and a third is merchant facts (which become that merchant's Brain). The second and third packs are written with the two prospects. Later, agencies can author packs and share revenue.

### 5.9 Scope: what is in, what waits, what is out

| In the first public version | Second wave | Later | Not building |
| --- | --- | --- | --- |
| Advisor with memory, cards, cart, hand-over | Guided-selling builder (generalised Konfigurator) | Letters and postcards | A helpdesk or ticket system |
| Brain with draft, interview, rehearsal, versions | Campaigns for audiences ("Aktion") | AI images per recipient | A newsletter editor competing with Klaviyo |
| Customers: mirror, ledger, facts, profiles | Klaviyo route (segments and events out) | Agentic template designer | SMS, pop-ups, loyalty, reviews |
| Desk with three plays, own sending, double opt-in | Wissen published to product pages | WhatsApp as advisor channel | Revenue-share pricing on "influenced" revenue |
| Proof: ledger, holdout, cost, monthly report | Improvement loop with measured effects | Staff view in Shopify POS | Sending without any human approval in year one |
| Trust: consent ledger, deletion, export, audit | Brain published to agent channels | Shopware connector | Shops under €100k revenue as a target |
| Billing, onboarding, health checks | Agency console, multi-store | Cross-shop benchmarks | |

The bulk newsletter engine ("Rundmail") is the one deliberate omission from the first version although it is live today: it is an extra-large build, it is a commodity next to Klaviyo and Shopify's own e-mail, and the reference shop can keep using the existing system for it until decision D6 is taken.
## 6. Feature map: from Mo to the product

**Keep** = same idea, rewritten with a tenant. **Generalise** = merchant settings replace what is hard-coded. **Redesign** = the idea stays, the mechanism changes. **Later** = not in the first public version. **Drop** = not carried over. The phase refers to chapter 10. Nothing here removes a capability from the current system; that would need its own decision.

| Area | Capability today | Verdict | Phase | Note |
| --- | --- | --- | --- | --- |
| Advisor | Streaming consultation, tool loop, tool withholding | Keep | 1 | |
| | Need profile and advice modes | Generalise | 1 | Modes and personas come from the vertical pack |
| | Card, comparison, cart link, hand-over | Keep | 1 | Prices per market and currency |
| | Variant and availability guards, product rules | Keep | 1 | Rules editable by the merchant (phase 3) |
| | Catalog sync, product documents, retrieval | Redesign | 1 | Database, hybrid search, evaluation set |
| | System prompt | Redesign | 1 | Four layers |
| | Page context, nudges, deep links | Keep | 1–2 | Holdout switched on |
| | Order status in chat | Later | 3 | Needs data approval; Shopify's own assistant covers the basic case |
| | Memory for returning customers | Keep | 2 | With the customer platform |
| | Voice | Later | 4 | |
| | Showroom suggestion | Generalise | 4 | Shopify locations |
| Widget | Shell, streaming, history, cards | Redesign | 1 | Theme app extension, Shadow DOM, accessibility |
| | Shared secret and origin check | Drop | — | Replaced by the signed bootstrap token |
| | Sign-in, one-time codes, account drawer | Keep | 2–3 | Customer account extension for the account part |
| | Capture form, served consent copy | Keep | 1 | Copy registry per shop and country |
| | Telemetry | Redesign | 1 | Consent-aware, registered event names instead of name patterns |
| | Product Q&A tab | Redesign | 3 | App block and app-owned metafields |
| Customers | Mirror, ledger, reconcile, silence alarm, outbox | Keep | 2 | Line items as rows, not JSON |
| | Facts, lifecycle, value tiers | Generalise | 2 | Auto-calibrated per shop; the manual analysis script becomes the X-ray |
| | Customer list, detail, timeline | Keep | 2 | |
| | AI profiles, "ask about this customer" | Keep | 2 / 3 | Small model for the base, larger for consented detail |
| | Identity tiers, link codes, merge | Keep | 2 | Conflict review gets an interface |
| | Tags written to Shopify | Generalise | 3 | Also the hook for Klaviyo and Shopify segments |
| Consent | Resolver, events, write-back, double opt-in, suppression | Keep | 2 | Jurisdiction as policy |
| | Legal switches in the environment | Redesign | 1 | Dated attestations |
| | Deletion with tombstones, export, retention | Keep | 2 | Plus shop purge |
| | Lawyer dossier | Generalise | 2–3 | Generated legal centre per shop |
| Outreach | Operator inbox with rule-based items | Generalise | 2 | Becomes the Desk and plays; thresholds per shop; digest by e-mail; assignee |
| | AI draft per recipient, deterministic blocks | Keep | 2 | Persona, tone and signature from the Brain |
| | Review desk | Keep | 2 | Simple list first, power mode in phase 3 |
| | Single-use codes, coupon card, countdown | Keep | 2 / 3 | Code prefix per shop |
| | Lifecycle and promotion campaigns, audiences | Keep | 3 | |
| | Personal Sets (unlisted bundle products) | Later | 4 | Creates products in the merchant's catalog — optional module |
| | Bulk engine | Later / integrate | D6 | Klaviyo route first |
| | Block templates | Redesign | 3 | One or two brand-token designs first; editor later |
| | AI designer, AI hero images | Later | 4 | Costly; value not yet shown |
| | Sender identities | Redesign | 2 | Domain wizard |
| | Inbound mail with reply drafts | Later | 4 | Overlaps helpdesks; offer forwarding first |
| | Letters | Later | 4 | Per-country provider and law |
| Proof | Attribution ledger | Generalise | 1 | Net amounts, multi-currency, codes from webhooks |
| | KPI screen | Redesign | 1–2 | A home summary and one lean analytics page instead of 100 figures |
| | Business snapshot | Keep | 2 | Becomes the metric registry |
| | Conversation analysis | Generalise | 1 | Automatic; categories from the pack |
| | Wissen | Generalise | 3 | |
| | Improvement loop, team instructions | Keep | 3 | Change log as data |
| | Management report | Generalise | 2–3 | Monthly Proof report; merged with the improvement loop into one "insights" area |
| | Holdout experiments | Generalise | 2 | Platform feature |
| | AI cost metering | Generalise | 1 | Price frozen at write; budgets |
| Platform | One password, cookie fingerprint audit | Redesign | 1 | Shopify identity, roles, named audit log with a viewer |
| | Settings screen | Redesign | 1 | Brand, advisor, channels, legal, rules, budget, team, plan |
| | — | New | 1 | Onboarding, billing, ops console, health page, shop purge |
| Client-specific | Home-Gym-Konfigurator | Redesign | 3 | Guided-selling builder; today's page becomes its first template |
| | Gift vouchers with printed cards | Later / separate | — | Own legal questions and a restricted Shopify scope |
| | Legacy 1:1 mail path, retired code scopes, first template format | Drop | — | |
## 7. Architecture of the new system

This chapter is a proposal to argue with, not a specification. Each section names the decision, the reason from our own experience, and the alternative. Shopify platform facts were collected from shopify.dev through search on 4 December 2026 and must be re-read when the work starts — the platform changed several rules in 2026 alone.

### 7.1 Principles

1. **Multi-tenant from the first table.** The shop is a column, a row-level policy and a test — never a convention.
2. **One modular monolith, two processes.** A web process (admin, public API, webhooks) and a worker process (everything that takes longer than a request). One codebase, one database. No microservices.
3. **Pure cores stay pure.** Rules live in dependency-free, tested modules; input/output lives around them. This is the house style that made the reference system changeable, and Node now runs TypeScript tests directly, so the cores no longer need to be `.mjs`.
4. **The model proposes, code decides.** Anything with legal or monetary weight — cards, prices, codes, consent, statistics — is enforced in code.
5. **Configuration is data.** Settings, legal attestations and feature switches are rows with an author, a date and a history. No redeploy to change a merchant's behaviour.
6. **Fail closed where the law is, fail soft everywhere else** — unchanged.
7. **Nothing the storefront depends on may share a failure domain with background work.**

### 7.2 Overview

```
 Shopper's browser                       Merchant (Shopify admin)             Us
┌──────────────────┐                    ┌──────────────────────────┐      ┌──────────────┐
│ Theme app        │   App Proxy        │ Embedded admin app       │      │ Ops console  │
│ extension:       │──(signed, same ───▶│ (App Bridge, session     │      │ (tenants,    │
│ loader + widget  │   origin)          │  tokens)                 │      │  health,     │
│ + pixel          │                    │ + admin blocks on        │      │  budgets)    │
└───────┬──────────┘                    │   customer / order pages │      └──────┬───────┘
        │ short-lived token, streaming  └────────────┬─────────────┘             │
        ▼                                            ▼                           ▼
┌───────────────────────────────────────────────────────────────────────────────────────┐
│ WEB PROCESS   public API (chat, consent, redirects) · admin API · webhook intake      │
│               every request runs inside a tenant-scoped transaction                   │
└───────────────┬───────────────────────────────────────────────────┬───────────────────┘
                │ enqueue (same transaction)                        │
                ▼                                                   ▼
┌──────────────────────────────┐   ┌──────────────────────────────────────────────────┐
│ WORKER PROCESS               │   │ POSTGRES (EU)  row-level security per shop       │
│ imports · sync · facts ·     │◀─▶│ catalog + vectors · customers · orders ·         │
│ profiles · drafts · sends ·  │   │ conversations · consent · campaigns · ledger ·   │
│ analysis · purge             │   │ job queue · webhook inbox · outbox · audit       │
└───────┬───────────┬──────────┘   └──────────────────────────────────────────────────┘
        ▼           ▼
   AI provider   Shopify Admin API · mail provider · print provider · Klaviyo
   (routed, metered, budgeted per shop)
```

### 7.3 Tenancy and isolation

- **Model:** organisation → shops → users with roles. A shop is one Shopify store. Agencies and multi-brand merchants are organisations with several shops.
- **Storage:** one database, shared tables, `shop_id` leading every primary and unique key. Today's global unique keys (`shopify_order_id UNIQUE`) become `(shop_id, shopify_order_id)`.
- **Safety net:** Postgres row-level security on every tenant table. The application role cannot bypass it; each request and each job runs in a transaction that sets the shop. A forgotten `WHERE` then returns nothing instead of another merchant's customers.
- **Proof:** two automated checks in the spirit of today's erasure-plan test, which parses every migration: (a) every table has `shop_id` and a policy or is on an explicit allow-list of platform tables; (b) an isolation test runs every repository function as shop A and asserts that no row of shop B is readable.
- **Escape hatch:** a very large or regulated merchant gets a dedicated database with the same schema. Nothing in the code may assume there is only one database.
- **Why not a database per shop from the start:** hundreds of small tenants would mean hundreds of migrations per release and no cross-shop benchmarks. Why not rely on application-level filtering alone: one missed filter is a reportable data breach.
- **Query layer:** a typed, composable query builder with a tenant-scoped transaction helper. The current rule "Neon tagged templates are not composable — spell every query out" produced 100-line queries with predicates repeated six times; it was right for the driver, and the driver choice is what changes.

### 7.4 The Shopify app

**A new public app.** The reference shop is served by an app owned by the shop's own organisation with a client-credentials grant, which works only inside that organisation. Shopify's rules restrict custom distribution to one store or one Plus organisation, forbid cloning one custom app per merchant, and do not allow changing the distribution type later. Serving other merchants therefore means a new public app (it can stay unlisted, installable by direct link, at first). Requirements that shape the build:

| Requirement (as found) | Consequence |
| --- | --- |
| Token exchange for embedded apps; expiring offline tokens are mandatory for new public apps (access token 1 hour, refresh token 90 days) | A token service with refresh and a per-shop health state; never a long-lived secret in configuration |
| Review, with separate approval for protected customer data (name, e-mail, phone, address each requested separately; "a couple of weeks") and for `read_all_orders` (default window 60 days) | Apply in week 1. Onboarding must already work with 60 days of orders and upgrade when approval arrives |
| Mandatory compliance webhooks: `customers/data_request`, `customers/redact`, `shop/redact` (sent 48 hours after uninstall); declared in the app configuration | Subscriptions declared in the app configuration cannot "vanish" the way the script-created ones did for six days in October. `shop/redact` triggers a real tenant purge (today: alert only). `app/uninstalled` stops all jobs and sends at once (today: missing) |
| Embedded admin with current App Bridge, no third-party cookies; thin shells are rejected | The admin is built embedded-first (7.11) |
| Network-access declaration for apps on the storefront (deploys rejected without it from 8 December 2026); script tags stop loading 1 March 2027 | The widget ships as a theme app extension; the hosts it talks to are declared |
| An IP allow-list is mandatory for public apps since November 2026: fixed addresses, or the hosting provider's network numbers for serverless platforms | The worker gets fixed egress addresses; the web process is allow-listed by provider network and country. One more reason to keep Shopify API calls in the worker |
| Before approval a public app — also an unlisted one — installs only on development stores; developers report about 30 days for a review | A reviewable slice is submitted early (chapter 10); pilots go live on approval |

**Scopes, least first.** Start: read products, inventory, customers, orders; write discounts; app proxy. Add only with the module that needs them: write customers (consent write-back), `read_all_orders` (history), write products and publications (personal Sets — intrusive, therefore optional).

**Surfaces**

| Surface | Used for | Replaces today |
| --- | --- | --- |
| Theme app extension — app embed | Loader, widget, attribution stamp, early-parameter script | 6,500 lines hand-copied into one theme |
| Theme app extension — app blocks | "Ask about this product" on product pages, guided-selling flow, product Q&A, newsletter consent block | Theme-specific hooks |
| App Proxy | Signed bootstrap from the shop's own origin, including the logged-in customer id; link landing pages (unsubscribe, offer expired) | Shared secret + origin check |
| Web pixel extension | Consent-aware storefront events for the funnel | Ungated widget telemetry |
| Customer account extension | "My advice", preferences, consent, data export and deletion | Widget account screens |
| Admin blocks on customer and order pages | Profile summary and advice history where the merchant already works | — |
| Shopify Flow triggers | "Consultation finished", "customer at risk" for merchants' own automations | — |
| App-owned metafields | Published Q&A and advisor texts on product pages | Merchant namespace `custom.qa` |
| Knowledge base and agent channels | Publishing the Brain outward | — |

**Data in:** bulk operations for the first import; webhooks for changes; a nightly reconcile; a silence alarm per shop. All three layers exist today and stay — webhooks are a hint, the reconcile is the truth. Intake acknowledges first: verify the signature over the raw body, store the event, return, process in the worker. Shopify counts a delivery answered after five seconds as failed, and a merchant's ERP can send hundreds of stock updates in minutes; the backpressure gate that today protects one shop's API budget becomes one gate per shop. Reads are retried, mutations never blindly.

**Data out:** one outbox per shop that carries the *target state* (not a list of operations), so retries and reordering are harmless — the pattern of today's `shopify_outbox`.

### 7.5 The storefront widget, rebuilt

- **Delivery:** a loader of a few kilobytes in the app embed; the panel is loaded on first interaction. Shopify suggests at most 10 KB of compressed script per extension schema; today's widget is about 96 KB.
- **Isolation:** Shadow DOM, so it works in any theme. Colours and fonts are read from theme settings exposed in the embed block and can be overridden in the admin.
- **Authentication:** the loader asks the App Proxy for a bootstrap; our server verifies Shopify's signature and returns a token valid for minutes that names shop, session and — when Shopify vouches for it — the customer. The chat then streams directly from our API. No secret ever sits in a theme. Community reports say the proxy's customer id is sometimes empty with new customer accounts; the proof-strength model of today ("token beats shop claim", one-time codes, never a session id from a URL) stays for that reason.
- **Protocol:** versioned, additive-only, with capability negotiation (`features[]`) and a version signal in every request — the lesson of supporting a widget we could not deploy. From now on we can deploy it, to all shops at once; behaviour changes still roll out per shop through flags in the bootstrap response.
- **Accessibility:** focus trap, live regions, keyboard operation, contrast — WCAG 2.1 AA. The German accessibility law (BFSG) applies to online shops since June 2025; a widget that leads to a purchase is at risk, and the first warning letters are reported.
- **Consent:** telemetry and the cart stamp follow Shopify's Customer Privacy API. Today's telemetry is not consent-gated — an open legal question that must not be inherited.
- **Never break the shop:** every failure of our service leaves the storefront untouched; the loader has a kill switch per shop.
- **Test mode from the first day:** a merchant (and we) can use the advisor, flows and offers on the live theme with traffic flagged as test and excluded from every figure. The reference system has no such flag; test traces before a launch had to be removed with a dedicated deletion script.
- **Looks are settings:** six feedback rounds in ten days on the Konfigurator were almost entirely visual. Colours, seals, images and texts are merchant-editable, never code.
- **Tests:** a contract mock plus headless-browser checks in CI. The earlier suite of 242 checks was lost; it is rebuilt as part of the definition of done.

### 7.6 The AI layer

**Prompt in four layers, ordered for caching**

| Layer | Content | Changes | Cached |
| --- | --- | --- | --- |
| 1 Platform core + tools | Sales behaviour, card contract, legal rules, tool definitions | With our releases | Shared across all shops |
| 2 Vertical pack | Need taxonomy, question strategy, safety notes | Rarely | Shared per vertical |
| 3 Merchant Brain | Facts, tone, advice rules, published answers, team instructions | When the merchant publishes | Per shop |
| 4 Session | Customer profile, page, cart, conversation | Every turn | Rolling |

The order is the cost model: layers 1 and 2 are identical for many shops and stay warm in the provider's prompt cache even when a single shop is quiet. Each layer is byte-stable and pinned by a snapshot test, as the single prompt is today. English and German are no longer two copies of one prompt: the core is written once and the model answers in the shopper's language.

**Retrieval.** Catalog rows, full-text index and vectors live in Postgres (pgvector): hybrid search (keywords + meaning) with structured filters for price, availability and attributes, per shop. Exact vector search is fast enough below roughly 20,000 products per shop; an index comes after that. Each product gets an "advisor document" that describes needs and uses, not specifications — the reference system's best retrieval lesson — generated by the small model and re-embedded only when its hash changes. A per-shop set of test questions measures retrieval before and after every change; none exists today.

**Guardrails in tools, not in prose.** Cards only from explicit tool calls plus a server check against the live catalog; no silent variant downgrade; business rules inside the tools; cart links built by the server; tool results sanitised before replay; tools withheld (not merely discouraged) when a state forbids them.

**Models by role, not by name.** Advisor, small helper, writer, analyst, strategist. The mapping is central configuration with provider fallbacks; a new model is trialled in shadow on the evaluation set before any shop gets it. Offline work (profiles, analysis, overnight drafts) uses the batch interface at half price.

**Metering and budgets.** Every call writes shop, feature, model, tokens (including cache reads and writes), price **frozen at write time**, and latency. Budgets exist per shop and feature with soft and hard thresholds. The storefront advisor and background jobs use separate provider quotas, so a runaway job can never silence a shop.

**Evaluation.** Three levels: deterministic checks (card contract, price equality, link validity) on every conversation; a golden conversation set per pack and per shop, judged against a rubric, run before every release and every Brain publish; the rehearsal from onboarding as a regression suite. The same machinery runs the improvement loop's before/after measurements — statistics in code, the model only comments.

**Residency.** The provider's own API offers only "US" or "global" processing; EU-only inference currently means going through a cloud platform's EU region. The AI layer therefore hides the provider behind one interface with a region policy per shop: default "stored in the EU, processed under the provider's standard terms", option "EU-only processing" for the tiers that need it. The embedding model (today a US service) is chosen with the same rule. Which EU routes offer which models is to be verified at build time.

### 7.7 Jobs instead of crons

Today twelve scheduled functions with a 300-second limit do everything heavy, some driven by an open browser tab. The replacement:

- **A queue in Postgres**, consumed by the long-running worker. Enqueueing happens in the same transaction as the change that causes it, so nothing is lost between "saved" and "queued".
- **Per-shop fairness and limits:** one shop's 200,000-order import does not delay another shop's mail; Shopify's rate limit is tracked per shop.
- **Steps with checkpoints:** imports and generations resume where they stopped; every external effect has an idempotency key — the existing designs (atomic claim for personal mail, batch row as anchor for bulk, order row before print submission) carry over unchanged.
- **Schedules per shop**, spread over the night by hash, in the shop's time zone.
- **A dead-letter view** in the ops console, and a health page per shop the merchant can see: sync lag, last webhook, sending reputation, budget.

Alternative: a hosted durable-workflow service. Less to operate, but another processor of customer data outside the EU by default; revisit if the worker becomes a burden.

### 7.8 Messaging

- **Routes.** One interface, three implementations: *platform sending* (the merchant's own authenticated subdomain through our provider account), *Klaviyo route* (events, profile properties and segments pushed to the merchant's Klaviyo, whose flows send), and *transactional* (double opt-in, sign-in codes, summaries — always platform sending).
- **Domain onboarding as a wizard:** create the domain through the provider's API, show the DNS records, poll, send a test mail, display the authentication result. Today this is dashboard + DNS + environment variable + redeploy.
- **Reputation isolation:** bulk sends only from the merchant's own subdomain with DMARC; automatic warm-up; automatic pause above 2 % hard bounces or near 0.1 % complaints (today a manual rule); dedicated addresses only for large senders.
- **The gate chain is one function:** master approval → consent read fresh → double opt-in proof where required → suppression → frequency cap; checked at audience refresh, at draft, at approval and at send. Jurisdiction becomes a policy per shop with closed defaults.
- **Rendering:** one or two base designs driven by brand tokens read from the shop's theme; deterministic blocks (products, coupon, unsubscribe, imprint, deletion link) outside editable prose; size budget and Outlook lint in CI.
- **Legal approvals become attestations:** instead of `CAMPAIGN_SENDS_APPROVED=true` in an environment file, a named person confirms a specific text version on a date. No attestation, no send.

### 7.9 Measurement

- **The ledger** carries over: opaque token per session and source, cart attribute, order webhooks, three honestly named tiers, window anchored at the *last* consultation, unresolved markers counted, a monotonic refund ladder, a parser that cannot read personal data. New: discount codes are read from every order webhook instead of polling the newest 100 codes; amounts are stored net and gross; multi-currency.
- **Holdouts as a platform feature.** For the advisor: a stable share of visitors (default 5 %) does not see it; an anonymous experiment id is stamped on carts in both groups, consent permitting, and the comparison is intention-to-treat. For outreach: a share of each play's audience (default 10 %) is not contacted. Reports show the difference with its interval and the words "too early" when the base is small. For small shops, pooled evidence per vertical provides context.
- **A billable definition, for later:** direct and assisted tiers only, consulted lines only, net of tax, shipping and refunds, a claw-back window, a cap and a per-order export.
- **Metric registry:** stable keys, one snapshot structure for every AI consumer, change annotations as data (platform changelog + per-shop change log) instead of source code.

### 7.10 Privacy, security, compliance

- **Roles.** The merchant is the controller, we are the processor. A data-processing agreement, technical measures, a sub-processor list and a template impact assessment are part of the product — the reference shop still lacks its processor register, and every prospect's lawyer will ask.
- **Identity.** In the first version there is no login of our own: staff identity comes from Shopify's session token, roles are ours. That removes passwords, a second factor and account recovery from the build, and replaces today's single shared admin password and its fingerprint-based audit trail with named users.
- **Deletion and export** keep their single write paths: one function erases a person (tombstone, Shopify side queued), one applies consent changes (state, event, suppression and outbox in one transaction). A new third one purges a shop.
- **Data minimisation rules that carry over:** no e-mail addresses, order totals or raw transcripts to the model where a summary suffices; the attribution parser never touches personal fields; admin previews are inert.
- **AI Act.** Disclosure that the shopper talks to an AI, and marking of AI-generated images, are platform behaviour (the transparency duties apply since 2 August 2026), not merchant options.
- **Secrets and tokens** encrypted per shop with envelope encryption and key identifiers, so keys can be rotated (today's single key cannot be). Every purpose has its own signing secret and none falls back to another. Audit log for every change that affects customers; backups with a stated deletion horizon.
- **Before the public listing:** an external penetration test and a written incident process. Certification (ISO 27001 / SOC 2) only when enterprise deals ask for it.

### 7.11 The admin

- **Embedded-first**, bilingual (German and English) from day one. Standard screens follow Shopify's design system so the app can qualify for the "Built for Shopify" badge; the specialised workspaces — Desk, transcript view, Brain editor — are our own components. The interaction design of the current dashboard carries over: one screen per request, state in the URL, toolbars that never disappear, explanations behind an info tip, the keyboard-driven Desk.
- **An ops console for us:** tenants, health, budgets, feature flags, dead letters, impersonation with audit. It is the tool that makes onboarding and support possible without database access.

### 7.12 Stack

| Concern | Proposal | Why | Alternative |
| --- | --- | --- | --- |
| Language | TypeScript everywhere, strict | Team knowledge; cores portable | — |
| Web | Next.js on Vercel (Frankfurt) or Shopify's React Router template | Known platform; to be settled in the Phase-0 spike because Shopify's tooling targets the latter | Single container platform for both processes |
| Worker | Long-running Node process on a container host in Frankfurt | No 300-second limit, fixed egress address | Hosted workflow service |
| Database | Managed Postgres in the EU with pgvector; row-level security | One system of record, transactional queue, vectors next to data | Dedicated database per large tenant |
| Queue | Postgres-based | Transactional enqueue, nothing extra to run | Managed queue when volume demands |
| AI | Provider interface over the current model family, region policy per shop | 7.6 | — |
| Mail | One provider with EU region, multi-domain API, batch idempotency, inbound | All four are in use today | Second provider behind the same interface |
| Tests | Unit tests on cores, tests against a real database seeded with two shops (isolation, the SQL layer), contract tests for the widget, evaluation sets — run by a CI pipeline from the first commit | Today only the pure cores are tested and nothing runs automatically | — |
| Delivery | Migrations run automatically, forward-only, expand-then-contract | Today: by hand before each deploy | — |

### 7.13 What is ported and what is rewritten

**Ported almost as they are.** About 190 of the 225 pure cores contain no reference to the client; with their tests they carry most of the hard-won logic: consent resolver, gate chains, erasure plan, retention options, Shopify retry, throttle and backpressure planners, bulk-import and outbox cores, attribution classification and refund ladder, purchase occasions and lifecycle maths, signal rules, audience specification, discount placeholder swap and mismatch detection, statistics for effect measurement, mail size and Outlook lints, the price-law checks. Porting still means work: German labels and euro or Berlin assumptions inside some cores move to settings and message catalogs.

**Content to extract first:** the system prompt core, the Konfigurator vocabulary, consent copy, product rules that match by product name — these mix platform logic with the client's content.

**Rewritten around the same ideas:** every store (tenant scope — and this is where the risk sits: many edge cases live in the untested TypeScript stores, not in the cores), prompt assembly (layers), retrieval (database instead of two 35 MB JSON blobs held in memory), jobs, the widget, the admin, mail rendering (brand tokens instead of five hard-coded imprint blocks), configuration (data instead of about 113 environment variables).

**Not carried over:** the legacy 1:1 mail path and its code prefix, three generations of offer logic, the first template format, per-instance caches, browser-driven step loops.
## 8. Pricing and economics

### 8.1 Pricing principles

1. **Price by shop size, not by reply.** The market's per-conversation meters cause the bill shock merchants complain about. Tiers follow two things a merchant already knows: how many customers they have and roughly how many consultations a month they expect.
2. **Allowances, not overages.** Each tier includes a conversation and AI-mail allowance sized so that most shops never reach it. At 80 % the merchant is told; at 100 % the product degrades gently and offers a pack. Nothing is billed that was not approved.
3. **No share of "influenced" revenue.** The attribution chapter of the reference system is honest that its number is association, not proof. A fee on it would poison the trust the Proof module is built to create. A success component can come later, on the narrow definition in chapter 7.9, once holdouts have run.
4. **The whole loop in the core tier.** The gap in the market is the combination. Selling the advisor alone puts the product next to a free Shopify feature.
5. **Free insight before payment.** The Customer X-ray and the Brain draft cost cents per shop and are the strongest sales argument.

### 8.2 Tiers (planning values, monthly, before VAT)

| | **Free** | **Start** | **Grow** | **Scale** | **Enterprise** |
| --- | --- | --- | --- | --- | --- |
| Price | €0 | **€149** | **€449** | **€990** | from €2,000 |
| Meant for | Evaluation | €100k–500k revenue | €500k–3M | €3M–15M | Plus, multi-brand |
| Customer profiles | X-ray only | up to 10,000 | up to 50,000 | up to 250,000 | by agreement |
| Advisor conversations / month | Playground, not live | 300 | 1,000 | 3,000 | by agreement |
| AI personal mails / month | — | 100 | 400 | 1,500 | by agreement |
| Advisor, Brain, memory | Draft + rehearsal | ✓ | ✓ | ✓ | ✓ |
| Customers, measured lifecycle | X-ray | ✓ | ✓ | ✓ | ✓ |
| Desk and plays | — | 1 play (consultation follow-up) | all plays | all plays + sampled autopilot | ✓ |
| Campaigns, single-use offers, Klaviyo route | — | — | ✓ | ✓ | ✓ |
| Guided-selling flows | — | 1 | 5 | unlimited | ✓ |
| Proof | — | ledger + holdout | + monthly report | + improvement loop | ✓ |
| Shops / seats | 1 / 1 | 1 / 2 | 1 / 5 | 3 / 15 | by agreement |
| Letters | — | — | add-on | add-on | ✓ |
| Support | Docs | E-mail | E-mail, onboarding call | Priority, named contact | SLA |
| EU-only AI processing, dedicated database, SSO | — | — | — | option | ✓ |

Annual payment: two months free. Trial: 14 days of Grow with the advisor live (capped at 150 conversations).

**Add-ons**

| Add-on | Price | Note |
| --- | --- | --- |
| Conversation pack | €40 per 250 (€0.16 each) | Four to six times below per-resolution competitors |
| Outreach pack | €75 per 250 AI mails (€0.30 each) | Counted per approved and sent mail, not per draft |
| Letters | cost + about 30 % (≈ €1.50–1.70 each) | German postage rises on 1 January 2027 |
| Einarbeitung done with you | €990 once | Brain set-up, rehearsal review, sending domain; waived on annual Grow and above |
| Extra shop | 50 % of the tier price | Same organisation |

**Partners.** Agencies earn 20 % of the subscription for the first 24 months of each shop they bring, and get a multi-shop console.

How the tiers sit in the market: a shop with 1,000 conversations a month pays competitors $190–1,200 for chat alone, Klaviyo's average customer pays about $600 for e-mail, and a retention agency costs $3,000–10,000. Grow at €449 covers the advisor, the customer platform and reviewed outreach. The research recommends €299 and €799 as the two anchor prices and warns that €99 is a volume product that needs 842 customers per €1M; the tiers here sit slightly above those anchors because they include usage others meter separately. **This is the first thing to test with the two prospects** (chapter 13).

### 8.3 What a unit costs us

All values are model estimates built on the list prices of the models in use and on token counts taken from the code and documents — **not on measured usage**. The reference system records every AI call (`ai_usage`, 25 call sites) and shows cost per consultation on its KPI screen; reading those values replaces this table (decision D9). Exchange rate as in the repository: 1 USD = 0.92 EUR.

| Unit | Estimate | Assumption |
| --- | --- | --- |
| Average advisor conversation (4 customer turns) | €0.06 warm, €0.09–0.10 cold | Sonnet-class model, 18k-token cached prefix, 1.8 model calls per turn |
| Long consultation (8 turns) | €0.13–0.22 | same, more output |
| Simple question routed to the small model | < €0.01 | Haiku-class model at current list price |
| Personal mail draft | €0.01–0.02 | one writer call, including regenerations; half that through the batch interface |
| Purchase profile per customer | < €0.001 | small model; 100,000 customers ≈ €40 once |
| Full customer profile | €0.01–0.03 | Sonnet-class, batch |
| Conversation analysis | < €0.001 | small model |
| Catalog understanding per 1,000 products | ≈ €0.40 | small model, only changed products afterwards |
| Monthly strategist report | ≈ €0.50–1.00 | largest model, one run |
| E-mail delivery | €0.10–1.80 per 1,000 | provider list prices |
| Letter | ≈ €1.06 today | printing + German postage (€0.95, rising about 21 % in 2027) |

Two observations. First, the small model in the current family costs a tenth of the one the reference system still uses for bulk work; profile back-fills that were budgeted at $200–350 for 18,000 people drop to under €10. Second, the advisor conversation is the cost that matters — it is 60–70 % of a tenant's cost — so **planning value: €0.10 per conversation, target €0.06** through three levers that the architecture provides: a platform prompt prefix shared (and therefore cached) across all shops, routing of simple turns to the small model, and compact history instead of full replay.

### 8.4 Margin per tier

Cost of goods sold = AI + delivery + the tenant's share of database and hosting. Support and payment fees are not included.

| Tier | Price | COGS, full allowance at €0.10 | Margin | COGS, 60 % use at €0.06 | Margin |
| --- | --- | --- | --- | --- | --- |
| Start | €149 | €46 | 69 % | €25 | 83 % |
| Grow | €449 | €150 | 67 % | €76 | 83 % |
| Scale | €990 | €463 | 53 % | €232 | 77 % |

Reading: the worst case (every shop exhausts every allowance at today's unoptimised cost) still leaves 53–69 %; the expected case is around 80 %. AI-heavy software typically runs at 50–65 % gross margin; staying above 70 % blended is realistic here because prices are per shop while costs are per use. Scale is the tier to watch: its conversation allowance is the largest cost line in the plan, and it is where routing and caching pay first.

Guardrails that protect the margin are product features, not afterthoughts: a per-tenant cost ledger with budgets per feature, separate provider quotas for the storefront advisor and for background work (on 24 November 2026 a background job in the reference system exhausted the account limit and would have stopped the storefront chat too), and a hard daily cap per shop against abuse.

### 8.5 What Shopify takes

- Apps sold through the App Store must charge through Shopify's billing. Shopify keeps **0 % of the first US$1 million of lifetime app revenue and 15 % above it** (lifetime, no longer per year, since 2025), plus a payment processing fee of about 2.9 % (single secondary source — verify) and a small one-time registration fee.
- Shopify introduced a new billing model ("Shopify App Pricing") in May 2026 that supports subscription, usage, or both, with plans defined in the partner dashboard; it is described as the successor of the older Billing API. Community reports say its usage charges had no cap yet. The older API's capped usage charge (merchant-approved cap per 30 days, warning at 90 %) is exactly the "pack" mechanism described above. Which one to use is decided when billing is built; the allowance logic lives on our side either way.

### 8.6 Three scenarios for month 36

The customer counts are the research's assumptions, not a funnel forecast. The two prospects are the only real demand signal so far.

| | Conservative | Base | Ambitious |
| --- | --- | --- | --- |
| Paying shops | 60 | 180 | 450 |
| Average revenue per shop / month | €300 | €450 | €600 |
| Monthly recurring revenue | €18,000 | €81,000 | €270,000 |
| Annual recurring revenue | €216,000 | €972,000 | €3.24M |
| Gross profit at 70 % | ≈ €150,000 | ≈ €680,000 | ≈ €2.27M |
| After Shopify's 15 % (worst case: applied to all revenue) | ≈ €119,000 | ≈ €535,000 | ≈ €1.78M |
| New shops needed per month in year 3 | 2–3 | 5–8 | 12–15 |

A tier mix of 50 % Start, 35 % Grow, 12 % Scale and 3 % Enterprise gives about €425 per shop, close to the base case. €1M of annual recurring revenue needs about 186 shops on Grow.

What the scenarios say about the build: the conservative case is a good freelance income, not a company; the base case carries a team of four to six; both the base and the ambitious case need **onboarding without the founder** — hand-held onboarding caps a small team at 25–50 new shops a year. That is why chapter 5.5 is part of the first version and not a later polish.

Assumptions still open: churn (vendor blogs put Shopify apps at 3–5 % of customers a month — weakly sourced; a product that holds the merchant's customer knowledge should do better, but that must be shown), trial-to-paid conversion (25–35 % in the same sources), and acquisition cost through agencies.
## 9. Go-to-market

**Sequence: two design partners → ten paying shops → agencies → App Store.**

1. **The two prospects become paid design partners.** A pilot price (for example half of Grow for six months) in exchange for weekly feedback, a vertical pack written with them, the right to publish their holdout result and a reference. Paid, because a free pilot validates nothing about price. Chapter 13 lists what to ask them first.
2. **The reference shop becomes the case study** — with its own measured numbers and, if the owner agrees, a real holdout (decision D1 covers the commercial arrangement).
3. **The Customer X-ray is the lead magnet.** "Install, and in an hour you see your repurchase curves, your accessory rate and how many of your best customers have gone quiet." It costs cents, needs no sales call and shows the merchant their own money.
4. **Agencies are the channel.** App Store discovery is concentrated in the top 1 % of apps. DACH Shopify agencies already sell retention retainers at several thousand euros a month; the product lets them serve more clients with fewer people. Offer: 20 % recurring share for 24 months, a multi-shop console, and later the right to author vertical packs. Start with three agencies that serve advice-heavy brands.
5. **Content with a point of view:** the legal angle ("AI outreach that survives a German lawyer": double opt-in, § 7 UWG, AI Act labelling) and the honesty angle (published holdout results, including the unimpressive ones). Both are subjects on which competitors cannot follow without changing their product.
6. **The App Store listing** comes when onboarding works without us and five shops can be quoted. The "Built for Shopify" badge is a goal for the listing, not for the pilots.
7. **Sell next to Klaviyo, not against it.** The Klaviyo route makes the product an addition to the merchant's stack. The pitch to a Klaviyo shop: keep your flows; we add the advisor, the memory and the personal mails your flows cannot write.

**Buy before guessing:** a store-list export for DACH (estimated revenue, category, plan, installed apps) replaces most of the market estimates in chapter 4 with a named target list, for a few hundred euros.

## 10. Roadmap

Effort is given in build weeks for the current way of working (one maintainer with AI pair-building); the reference system — 247,000 lines — was built that way within months. The ranges are honest uncertainty, not padding. Every phase ends with exit criteria, and the next phase does not start until they are met.

### Three routes considered

| Route | What it means | Verdict |
| --- | --- | --- |
| **Retrofit** — add a tenant to the current system | Every query gets a shop filter: about 810 SQL statements in 65 files, written in a style that cannot share a common filter; 49 tables with global unique keys; 95 files that read configuration from the environment; about 20 in-memory caches; the client's name in 97 code files | Not recommended. One forgotten filter shows one shop's customers to another, and no test covers the SQL layer today |
| **Silo** — one copy of the current system per shop | Own deployment, own database, own Shopify app owned by the merchant's organisation, as today; no app review | Works within weeks for two to five shops once the client's content is moved out of the code into configuration. Operations, updates and theme work grow with every shop; no self-service, no listing. At most a bridge with an end date (decision D3) |
| **Rebuild** — a new multi-tenant system, rule cores ported | This plan | Recommended |

The rebuild is slower to the first live pilot and faster to the tenth shop. The work the silo route needs first — separating the client's knowledge from the platform — is the same work that produces the first vertical pack and the first Brain, so it is not lost either way.

### Phase 0 — Decisions and foundations (weeks 1–4)

- Take decisions D1–D9 (chapter 12); sign the two design partners.
- Read the real numbers from the reference system: cost per consultation, cache hit rate, conversations per month, chat-to-order rate, mail click and redemption rates, share of Desk items acted on.
- Open the Shopify partner organisation and the public app; **request protected-customer-data access and `read_all_orders` at once** — both take weeks.
- Technical spike, one week, thrown away afterwards: token exchange and refresh; row-level security with the chosen driver; a theme app extension that streams one answer through the bootstrap token; the web framework question.
- Legal starter kit with a lawyer: data-processing agreement, sub-processor list, consent texts per country, the answer on consent-free telemetry.
- Name and domain.

*Exit:* decisions written down, two signed pilots, spike results, approval requests submitted.

### Phase 1 — The advisor, multi-tenant (≈ 10–12 weeks)

Tenancy core with isolation tests · install, token service, declared webhooks, compliance webhooks with real purge · catalog import and hybrid retrieval · prompt layers and the fitness pack · Brain with draft, interview, rehearsal and versions · widget as theme app extension with bootstrap token, accessibility and tests · conversations with automatic analysis · attribution ledger with test-order self-check · cost ledger and budgets · embedded admin (Home, Brain, Conversations, Settings) in German and English · billing · ops console (basic).

**Milestone in week 6–7: a reviewable slice** — install, compliance webhooks with purge, billing, embedded home and the advisor running on a development store — is submitted for app review. Shopify installs an unreviewed public app only on development stores, and developers report about a month for a review; the pilots' go-live date is therefore set by this submission, not by the end of the phase. Until approval the pilots work on development stores loaded with their catalogs: Brain, interview and rehearsal need no live traffic.

*Exit:* app approved (unlisted); both pilots live on their own themes without manual theme work; the rehearsal score gates go-live; a test order appears in the ledger; cost per conversation is measured and within the planning value; the isolation suite is green.

### Phase 2 — Customers, Desk and Proof (≈ 10–12 weeks)

Customer mirror, order ledger, measured lifecycle, Customer X-ray · AI profiles with fail-closed memory gates · consent ledger with Shopify write-back, double opt-in, deletion and export, retention · platform sending with domain wizard and warm-up · the Desk with three plays (consultation without purchase, accessory gap, second-purchase window) · single-use offers · holdout engine and the monthly Proof report · health page.

*Exit:* at both pilots personal mails are approved and sent from the Desk every week; the first holdout comparison is on screen (even if it says "too early"); a deletion request runs end to end; the reference shop runs in shadow on the new system for the advisor.

### Phase 3 — Public launch (≈ 10–12 weeks)

Remaining plays and audience campaigns · Klaviyo route · guided-selling builder · Wissen with product-page publishing · improvement loop with measured effects · second and third vertical pack · agency console and multi-shop · self-serve onboarding without us · public listing, penetration test, status page.

*Exit:* ten paying shops; three installed without a call; churn, trial conversion and acquisition cost are measured, not assumed; the reference shop has moved for everything except bulk mail.

### Phase 4 — Widening (months 10–15)

Letters · Brain published to agent channels · sampled autopilot for proven plays · admin blocks and POS view · cross-shop benchmarks · EU-only processing option · English-language markets · decision on a bulk-mail engine and on a second commerce platform.

### The reference shop during all this

It keeps running on the current system, which stays in maintenance: fixes, no new features (decision D8). Its data moves by export and import per module once the new module is at parity; the old widget stays until the app embed is enabled; bulk mail, gift vouchers and the Konfigurator stay on the old system until their successors exist or are deliberately dropped. Running two systems for about a year is the real cost of "from scratch" — it is still cheaper than retrofitting a tenant dimension into 83 migrations, 649 library modules and 153 environment variables.

## 11. Risks

| Risk | Why it is real | What we do |
| --- | --- | --- |
| Shopify or Klaviyo give away more of this | The free Inbox assistant and Klaviyo's agents arrived within one year | Stay on the half they are structurally bad at: consultative depth per vertical, reviewed individual outreach, German law, honest proof. Publish the Brain into their channels instead of fighting them |
| Shopping moves into external AI agents | Agentic storefronts went live in 2026 | The customer platform and the Desk do not depend on the widget; the Brain feeds the agents |
| Ownership of what was built for the client | The system was developed with and for one client | Clarify rights, reference use and any exclusivity in writing before the first line (D1) |
| App review and data approvals take longer than planned | An unreviewed app cannot be installed on a live shop; separate approvals for customer data and order history; several rounds are normal | Data-access requests in week 1; reviewable slice submitted in week 6–7; pilots prepare on development copies; onboarding works with 60 days of orders |
| AI cost above plan | The dominant unit cost is estimated, not measured | Measure in Phase 0; budgets, routing and caching are in the first version; allowances instead of unlimited |
| A wrong answer with consequences | Safety in fitness equipment, health claims, prices | Guarantees in code, evaluation sets, rehearsal gate, pack-specific safety notes, liability insurance, clear terms |
| A legal mistake multiplied by every tenant | Consent, § 7 UWG, AI Act, accessibility | Closed defaults, dated attestations, lawyer-reviewed country presets, accessibility in the widget's definition of done |
| One shop damages every shop's deliverability | Shared sending infrastructure | Own subdomain per shop, warm-up, automatic pause thresholds |
| The storefront depends on us around the clock | One maintainer | The widget fails invisibly; kill switch per shop; status page; second person for on-call before the public listing |
| Rebuilding too much | The inventory is large and all of it was useful to one client | Chapter 5.9 and 6 are the scope; anything else needs a pilot asking for it twice |
| Dependence on one AI provider | Prices, limits, residency | Provider interface, fallbacks, EU route |
| The beachhead is small | ≈ 4,200 merchants | Vertical-neutral core, second and third pack in year one, agencies |
## 12. Decisions needed from you

Ordered by when they block work. Each has a recommendation; none is taken.

| # | Decision | Recommendation | Needed by |
| --- | --- | --- | --- |
| **D1** | **Rights and relationship with the current client.** Who owns the code, the prompts and the fitness know-how; may the shop be named as a reference; does it get exclusivity in its vertical, a discount, a share? | Settle in writing before Phase 1. A fair shape: founding-customer price for life and a say in the roadmap, no exclusivity beyond direct competitors for a limited time | Phase 0 |
| **D2** | **Name and brand.** One product brand, with the advisor's persona named by each shop — or "Mo" everywhere? | White-label persona per shop (name, tone, avatar), neutral product brand. A merchant's advisor should sound like the merchant | Phase 0 |
| **D3** | **Distribution, and a bridge for the pilots.** Public app, unlisted first — or one custom app per pilot? And may a pilot start earlier on a separate copy of the current system? | Public, unlisted. Shopify's rules restrict a custom app to one merchant, forbid cloning it per merchant, and the choice cannot be changed later. The price: pilots cannot go live before the review (about a month). No bridge by default. Only if a prospect will not wait: one separate copy of the current system for that shop ([three routes](#three-routes-considered)), advisor only, with an end date, and after asking partner support whether an app owned by the pilot's own organisation is acceptable | Phase 0 |
| **D4** | **Isolation model.** Shared database with row-level security, or one database per shop? | Shared with row-level security and a dedicated-database option for large tenants | Phase 0 |
| **D5** | **The EU promise.** "Stored in the EU" for everyone and "processed only in the EU" as an option — or EU-only for all? | Option on the higher tiers; verify model availability on the EU routes first | Phase 1 |
| **D6** | **Bulk newsletters.** Rebuild the bulk engine, or route to Klaviyo and Shopify's e-mail and keep only individual mail? | Route in year one. Decide again when ten shops are live and we know how many have no e-mail tool | Phase 3 |
| **D7** | **Admin.** Embedded in the Shopify admin throughout, or embedded home plus a standalone workspace for the Desk and editors? | Embedded-first, with full-screen mode for the Desk and editors; add a standalone workspace only if agencies or screen space force it. The codebase review argues for the hybrid — worth a prototype in the spike | Phase 0 |
| **D8** | **The current system.** Maintenance only from now on, or continued feature work for the client in parallel? | Maintenance only, with a short list of exceptions agreed with the client | Phase 0 |
| **D9** | **Read the real numbers.** Cost per consultation, conversations per month, conversion and mail results exist only on the live KPI screen | Export them once; they replace every estimate in chapter 8 | Phase 0 |
| D10 | **Human review.** Is "a person approves every personal mail" a fixed promise or a per-shop policy? | Promise in year one; sampled autopilot per proven play afterwards, as a policy the merchant sets and signs | Phase 2 |
| D11 | **Price points and the free tier.** | Test €149 / €449 / €990 and the free X-ray with the two prospects before building billing | Phase 1 |
| D12 | **Holdout by default.** Are merchants willing to withhold the advisor from 5 % of visitors? | Default on, adjustable from 0 to 20 %; without it the Proof report says "association only" | Phase 2 |
| D13 | **Pooled benchmarks.** May anonymised results be pooled across shops? | Yes, opt-in in the data-processing agreement, minimum number of shops per figure | Phase 3 |
| D14 | **Second commerce platform.** | Not before 30 shops; keep Shopify-specific code in one package so the door stays open | Phase 4 |
| D15 | **Company and funding.** Bootstrapped from pilot revenue, or raise for a team? | The conservative scenario is bootstrappable; the base scenario needs a second person within the first year | Phase 1 |

### One thing to check in the current system today

Found while reading the code for this plan. Three signing secrets fall back to `CHAT_SHARED_SECRET` when their own variable is empty:

| Variable | What it signs | Where |
| --- | --- | --- |
| `ADMIN_SESSION_SECRET` | The admin session cookie | `src/lib/admin-auth.ts`, `sessionSecret()` |
| `UNSUBSCRIBE_SECRET` | The unsubscribe and erase links in mails, and the countdown token | `src/lib/email-capture-store.ts`, `src/lib/email-countdown-token.mjs` |
| `SHOPIFY_CUSTOMER_ACCOUNT_STATE_SECRET` | The state parameter of the customer sign-in | `src/lib/shopify-customer-account.ts`, `authStateSecret()` |

`CHAT_SHARED_SECRET` is the value the storefront widget sends from every shopper's browser in the `x-ms-chat-key` header ([`frontend/API_CONTRACT.md`](./frontend/API_CONTRACT.md)), so it is not a secret. Where one of the three variables is empty in production, the token it protects can be forged by anyone who reads that header — in the worst case an admin cookie, or an erase link for another person's address. Whether they are set cannot be seen from the repository. Please confirm all three in the Vercel project; the fallbacks should be removed either way, and the new system has no secret in the browser at all (chapters 7.5 and 7.10).

## 13. Questions for the two prospects

Their answers decide the second vertical pack, the first plays and the price test.

1. What do you sell, at what average order value, with how many products and variants? Which three questions do shoppers ask before buying?
2. How many customers and orders are in Shopify, and how many store visits a month?
3. Which theme do you use, and do you use new customer accounts?
4. Which e-mail tool, and how many subscribers with double opt-in? Would you send personal mails through our system, or only through your tool?
5. Who would approve drafts each day, and how many minutes a day are realistic?
6. What do you pay today for chat, e-mail, an agency? What would this have to replace to be worth €449 a month?
7. Would you accept a control group, and may we publish the result?
8. What must be true legally before you switch it on — who signs off?
9. Which languages and countries do you sell to?
10. What would make you cancel after three months?
## Appendix A — Sources and confidence

**Repository facts** were read from this repository on 4 December 2026 by ten parallel reviews of the code and documents (chat core, widget, customer platform, consent and legal, campaigns and mail, attribution and analytics, admin, client-specific modules, infrastructure, operations); counts in chapter 2 were re-counted directly. Production values that exist only on the live KPI screen (revenue by tier, cost per consultation, click and redemption rates) are **not** in this document — see decision D9.

**Market and platform facts** come from web-search extracts of 4 December 2026. The pages could not be opened from the research environment, so each figure is a planning value. Selected sources by topic:

- *Shopify platform rules:* shopify.dev — [app distribution](https://shopify.dev/docs/apps/launch/distribution), [App Store requirements](https://shopify.dev/docs/apps/launch/shopify-app-store/app-store-requirements), [app security and deadlines](https://shopify.dev/docs/apps/build/security), [protected customer data](https://shopify.dev/docs/apps/launch/protected-customer-data), [privacy law compliance webhooks](https://shopify.dev/docs/apps/build/compliance/privacy-law-compliance), [expiring offline tokens](https://shopify.dev/changelog/posts/expiring-offline-access-tokens-required-for-public-apps-april-1-2026), [theme app extension limits](https://shopify.dev/docs/apps/build/online-store/theme-app-extensions/configuration), [app proxy authentication](https://shopify.dev/docs/apps/build/online-store/app-proxies/authenticate-app-proxies), [access scopes](https://shopify.dev/docs/api/usage/access-scopes), [usage-based billing](https://shopify.dev/docs/apps/launch/billing/subscription-billing/create-usage-based-subscriptions), [Shopify App Pricing](https://shopify.dev/docs/apps/launch/billing/shopify-app-pricing), [revenue share change](https://shopify.dev/changelog/update-to-shopifys-app-developer-revenue-share), [network access declarations](https://shopify.dev/changelog/posts/network-access-declarations-are-now-required-for-apps-that-run-on-the-online-store).
- *Shopify's own AI and agent channels:* [Shopify Inbox](https://apps.shopify.com/inbox), [Knowledge Base](https://help.shopify.com/en/manual/promoting-marketing/knowledge-base), [agentic storefronts](https://www.shopify.com/news/winter-26-edition-agentic-storefronts), [Universal Commerce Protocol](https://shopify.dev/docs/ucp).
- *Competitor pricing:* vendor pricing pages and reviews for [Rep AI](https://www.hellorep.ai/pricing), [Zipchat](https://www.zipchat.ai/pricing), [Alhena](https://alhena.ai/pricing), [Dialog](https://apps.shopify.com/dialog-ai-sales-assistant), [Fin for Ecommerce](https://www.intercom.com/help/en/articles/14997821-fin-for-ecommerce-explained), [Qualimero](https://omr.com/en/reviews/product/qualimero/pricing); Klaviyo's [help centre](https://help.klaviyo.com/hc/en-us/articles/115000976672) and [investor news](https://investors.klaviyo.com/newsroom/news/news-details/2026/Klaviyo-Delivers-Solid-Q3-with-Enterprise-Growth-Multi-Product-Strength-and-Agent-Traction/default.aspx).
- *Evidence on effect:* [Gorgias research on AI-influenced sales](https://www.gorgias.com/research/ai-shopping-assistants-are-now-officially-influencing-sales) and its [methodology](https://www.gorgias.com/state-of-conversational-commerce-2026/research-methodology).
- *Market size:* Shopify's [annual report](https://www.sec.gov/Archives/edgar/data/1594805/000159480526000007/shop-20251231.htm) and [Q3 2026 release](https://www.sec.gov/Archives/edgar/data/0001594805/000159480526000067/exhibit991pressreleaseq320.htm); [Store Leads](https://storeleads.app/reports/shopify) country and category reports; [eightx on Germany](https://eightx.co/blog/germany-shopify-landscape); the Swiss [online retailer survey 2026](https://blog.carpathia.ch/2026/09/10/onlinehaendlerbefragung-2026-viel-ki-wenig-disruption/); the [Shopware merchant survey](https://www.shopware.com/de/presse/pressemitteilungen/shopware-haendler-jahresumfrage-2026-robuste-stimmung-trotz-anspruchsvoller/). Revenue bands and the beachhead are our own estimate on top of these.
- *Law:* law-firm notes on the [AI Act transparency duties](https://www.goodwinlaw.com/en/insights/publications/2026/08/alerts-technology-dpc-eu-ai-act-transparency-obligations-now-in-force) and the [Digital Omnibus](https://cms.law/en/deu/legal-updates/digital-omnibus-on-ai-the-european-commission-unveils-a-streamlined-and-more-coherent-approach-to-ai-regulation); Händlerbund on the [accessibility law and warning letters](https://www.haendlerbund.de/de/news/aktuelles/abmahnwelle-bfsg). Summaries of secondary sources — not legal advice.
- *AI prices and residency:* the provider's published model prices as of November 2026 and its [regional compliance page](https://claude.com/regional-compliance).
- *Postage:* [Deutsche Post letter prices](https://www.deutschepost.de/de/b/briefe-in-deutschland.html).

**Known soft spots:** store counts ±30 %; revenue bands estimated; the scenario customer counts are assumptions; app churn and trial conversion from vendor blogs; Shopify's payment fee and registration fee from a single secondary source; whether an unreviewed public app may be installed on a pilot's live store; which models the EU inference routes offer.

## Appendix B — Assumptions of the cost model

- Exchange rate 1 USD = 0.92 EUR (the repository's default).
- List prices per million tokens: advisor/writer model $2 in / $10 out; small model $0.10 / $0.50; largest routine model $4 / $20; cache reads at about a twentieth of the input price, cache writes at 1.25 times; batch interface at half price.
- Advisor: 18,000-token prefix (core, pack, Brain, tools), 1.8 model calls per customer turn, 1,200 new input tokens and 450 output tokens per call; 4 turns in an average conversation, 8 in a long one; "cold" adds one cache write of the shop's part of the prefix.
- Personal mail: 6,000 input tokens (half cacheable), 700 output tokens, 1.4 generations per sent mail.
- Tier usage: allowances as in 8.2; nightly full profiles 5 / 15 / 40; platform sending of 1,500 / 12,000 / 50,000 mails a month at €1 per 1,000; database and hosting share €8 / €15 / €40.
- Not included: support, payment fees, Shopify's share, development.

Replace all of it with the recorded usage of the reference shop before fixing prices.

## Appendix C — German terms kept from the current system

| Term | Meaning |
| --- | --- |
| Eingang | The operator's inbox of items that need a decision; becomes the Desk |
| Prüftisch | Review desk for individual mails |
| Einzelansprache | The built-in campaign for hand-picked one-to-one mails |
| Rundmail | Bulk mail: one reviewed content for a whole audience |
| Vorlagen | E-mail templates built from blocks |
| Wissen | Knowledge: answers mined from conversations the advisor could not handle |
| Verbesserung | The improvement loop: suggestions, team instructions, measured effects |
| Komplettanalyse | The AI-written management report for a period |
| Gespräche | The conversation inspector |
| Konfigurator | The guided planning page built for the reference shop |
| Gutscheine | Gift vouchers |
| Einarbeitung, Probeberatung | New in this plan: the onboarding interview and the rehearsal |
