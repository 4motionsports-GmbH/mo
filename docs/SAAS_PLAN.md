# From Mo to a product — SaaS plan

**Status:** plan, version 0.4, 10 December 2026. The decisions that block the start were taken on 10 December 2026 (chapter 12, "Decided on 10 December 2026"); nothing is built yet. It describes what exists in this repository, what a product for many Shopify shops could be, how it would be built from scratch, and what it could earn. Chapter 12 lists the decisions that are yours.

**How to read it:** chapter 1 is the whole plan on one page. Chapters 2–3 look back (what we built, what we learned), 4 is the market, 5–6 define the product, 7 is the architecture, 8–9 the money and the route to customers, 10–13 the roadmap, risks, decisions and the questions for the two prospects.

**How far to trust it:** facts about the current system were read from this repository and its documents. Market figures, competitor prices and Shopify platform rules come from web-search extracts of 4 and 5 December 2026 — the pages themselves could not be opened, so treat them as planning values (Appendix A). Costs are a model, not measurements (Appendix B). Legal points are summaries, not advice. Version 0.2 was reviewed by five independent critics; this version contains their corrections (Appendix A).

**Words used throughout**

| Word | Meaning |
| --- | --- |
| Reference shop | The one shop the current system ("Mo") runs for |
| Prospects, pilots | The two shops that have asked about the product; "pilots" once they have signed |
| Advisor | The AI consultant on the storefront |
| Brain | Everything the advisor knows and how it should behave. Today: the prompt, the team instructions, the product rules and the answer queue |
| Desk | The screen where a person approves each proposed mail. Today's screen "Eingang" and the review desk ("Prüftisch") inside the screen "Kampagnen", in one |
| Play | A reusable recipe for outreach: what happened, who is addressed, what the mail should say, through which channel |
| Vertical pack | The knowledge of one industry (fitness, bikes, furniture …) as data |
| Customer X-ray | The free first analysis of a shop's own orders |
| Proof | The part of the product that reports revenue, cost and control-group results |
| Control group (holdout) | Visitors or recipients who deliberately do not get the advisor or the mail, so that its real effect can be measured |
| Plan, as in "the Grow plan" | A price level: Free, Start, Grow, Scale, Enterprise |
| Tier | Only with a qualifier: an *attribution tier* says how sure we are that an order followed a consultation; a *value tier* groups customers by what they have spent |
| Allowance, top-up | The conversations and AI mails included in a plan; a top-up adds more |
| Phase | A block of the roadmap, numbered 0 to 4 |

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

**What exists.** For one shop, Mo does the work of a chat tool, a customer database, an e-mail tool and a reporting tool, plus hand work that shops otherwise give to an agency: an AI advisor on the storefront that recommends real products under hard guarantees; a customer platform that mirrors 24,357 customers and 31,441 orders and measures each person's lifecycle; individually AI-written mails that a person approves at a review desk; consent, double opt-in and deletion built for German law; an attribution ledger that names how sure each figure is; and loops that turn failed conversations into knowledge and measure whether a change helped. It is about 201,000 lines of source and 46,000 lines of tests, built in about nine months, single-tenant in every layer and configured through 153 environment variables. Most of it is live at the reference shop. How much each part is used and what it earned has not been read from the live system yet.

**The idea.** Shops that sell things people need advice on lose their salesperson when they go online. The product gives them one back: **it advises, remembers every customer, writes back personally with a person's approval, and shows honestly what that earned.** The first market is DACH.

**Why there is room.** A plain AI chat widget has been free in Shopify since mid-2026, and Klaviyo now bundles agents — so the product must not be a chatbot. But no product found combines a consultative advisor, a customer platform, individual outreach that a person reviews, consent handling built for German law, and attribution with a control group. Merchants' two loudest complaints about paid AI tools are unexpected bills and wrong answers; both are design points here. The first target market — advice-heavy DACH shops above €100k revenue — is about 4,200 merchants, of which about 1,400 match the ideal customer (€500k–10M revenue).

**What we would sell.** Seven modules — Advisor, Brain, Customers, Desk, Campaigns, Proof, Trust — in three plans at **€149, €449 and €990 a month** plus enterprise, priced by shop size with allowances instead of per-reply meters, and a free Customer X-ray that shows a merchant their own repurchase curves before they pay. New compared with today: control groups designed so that they can reach a verdict, onboarding by interview and rehearsal instead of developer time, and vertical packs. A hypothesis for later: the merchant's sales knowledge published to external AI agents, if Shopify offers a way in.

**What it would cost and earn.** The estimated cost of goods is between about a sixth and just under half of the price, depending on how fully a shop uses its allowances. That range rests on an advisor conversation costing €0.06–0.10 — a model, not a measurement, and one that assumes a redesigned prompt; the present design costs about twice the planning value. A Grow shop must gain about €1,500 of extra revenue a month to earn its fee back, which is realistic from about €1M revenue. Three scenarios for month 36: 60, 180 or 450 paying shops — €0.2M, €1.0M or €3.2M of annual recurring revenue; the counts are the research's assumptions for a team of two to four people. Shopify takes a 2.9 % processing fee from the first euro, and a further 15 % once lifetime revenue has passed US$1M. In no scenario does the product pay for its own build in the first 12–18 months.

**How we would build it.** From scratch, as a new public Shopify app: multi-tenant from the first table with row-level security, one modular monolith with a web and a worker process on Postgres, the widget as a theme app extension, the prompt in four layers (platform core, vertical pack, the merchant's Brain, session), settings and legal approvals as audited data. The tested rule cores are ported; everything around them is rewritten. Five phases. If Phase 0 starts in January 2027, the targets are: decisions and foundations until mid-February; the advisor live at both pilots between mid-May and mid-June 2027; customers, Desk and Proof at the pilots between late August and mid-October 2027; the public launch between January and March 2028; widening after that. The dates assume that 70 % of the working time goes into the build, and they are re-dated at the first review milestone.

**What this route costs.** Two systems run side by side for a year or more; the reference shop stays on the current one until each part can move. The first pilot goes live about five months after the start. The conservative scenario can be carried by one person; the base scenario cannot.

**What must be settled first.**

1. The route itself (D0), and the rights to what was built — with the current client, and with the freelancer whose Shopify organisation holds today's app (D1).
2. The real numbers from production — cost per consultation, conversion, mail results, time per approved mail — which exist only in the live system (D9).
3. Paid pilots with the two prospects, and their answer to "which part do you want first?", which decides the build order (D16, chapter 13).
4. Written answers from Shopify Partner Support: whether pilots may run on apps of their own, when the data approvals are assessed, and how pilots can pay before the app is approved (D3; chapter 10, Phase 0).
5. Where the money for the build and a second person come from (D15).

Chapter 9.1 turns this into eight actions for the next 30 days.

**Two things to check now, whatever is decided:** whether three signing secrets of the current system are each set to their own value in the hosting configuration, and which Shopify organisation owns today's app and the store — a Shopify rule that starts on 1 January 2027 may apply. Looking takes minutes; both are item 34 of [`ROLLOUT_TODO.md`](./ROLLOUT_TODO.md), and chapter 12 gives the safe order of the change.

## 2. What we have built

One deployment for one shop: Next.js on Vercel (Frankfurt), Neon Postgres, TypeScript around dependency-free tested cores. This chapter is a snapshot of 4 December 2026 and is not maintained. Its status words follow [`ROLLOUT_TODO.md`](./ROLLOUT_TODO.md) as it stood on 26 November 2026 — the entry of 5 December only adds item 34 (chapter 12); that file stays the only owner of live status.

| What | Count |
| --- | --- |
| Built over | About nine months, first quarter to November 2026, by one maintainer with AI pair-building; between September and December the tests grew from 813 to 2,738 and the routes from 108 to 195 |
| Source | ≈ 201,000 lines plus ≈ 46,000 lines of tests; 403 library modules, of which 225 are pure rule cores (≈ 66,000 lines) |
| Tests | 217 test files, 2,738 tests (≈ 46,000 lines) — all on the pure cores; none on the SQL layer, the routes or the interface; no CI pipeline |
| HTTP routes | 195, of which 135 admin routes — each one re-checks authentication itself |
| Database | 83 forward-only migrations run by hand, about 50 tables, no tenant column anywhere |
| Scheduled jobs | 12, all bound by a 300-second function limit |
| Configuration | 153 environment variables (the example file is 1,019 lines) |
| Admin | 13 screens, ≈ 54,000 lines, 43 own interface components, German |
| Documentation | ≈ 29,000 lines of living documents plus an archive |
| Storefront widget | ≈ 6,500 lines in the client's theme repository, copied by hand |
| Shopify connection | A custom app with a client-credentials grant; the rollout list names a freelancer's Shopify organisation as its owner (chapter 12) |
| Data in production | 24,357 customers and 31,441 orders at the first import on 2 October 2026; ≈ 1,000 products |

The capabilities, grouped the way the new product is cut. "Live" means switched on in production at the reference shop — it does not say how much a capability is used or what it achieved; those numbers are not in the repository (decision D9). "Gated" means built and switched off, usually waiting for a legal answer. The complete list with every control is [`FEATURE_INVENTORY.md`](./FEATURE_INVENTORY.md); current production status is [`ROLLOUT_TODO.md`](./ROLLOUT_TODO.md).

### 2.1 Storefront advisor

How it works today: [`frontend/API_CONTRACT.md`](./frontend/API_CONTRACT.md) · [`CATALOG_SYNC.md`](./CATALOG_SYNC.md) · [`PROMPT_CACHING.md`](./PROMPT_CACHING.md) · [`AI_MODELS.md`](./AI_MODELS.md).

| Capability | Status |
| --- | --- |
| Streaming consultation with up to six tool steps per turn; server-opened greeting; page-change notes | Live |
| Silent need profile during the conversation (level, focus, space, budget, housing, noise …) → one of nine personas, or "not yet determined" | Live |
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

How it works today: [`frontend/README.md`](./frontend/README.md) · [`CUSTOMER_ACCOUNT.md`](./CUSTOMER_ACCOUNT.md).

Launcher and panel (docked sidebar, modal, full-screen mobile), safe Markdown, local history, nudges, deep links, product-page button, product Q&A tab with structured data, capture form with served consent copy, sign-in through Shopify customer accounts and recognition of shop logins through a signed proxy, account drawer (history, PDF summary, data export, erase everything), telemetry with 35 event names, the attribution stamp on the cart. All live. Weak spots: manual deployment, no version signal, hooks into one theme, accessibility gaps, 14 open known bugs (of 19 listed).

### 2.3 Customer platform

How it works today: [`CUSTOMERS.md`](./CUSTOMERS.md) · [`REPURCHASE_ANALYSIS.md`](./REPURCHASE_ANALYSIS.md).

| Capability | Status |
| --- | --- |
| Mirror of every Shopify customer; order ledger with refunds and codes; bulk import; 13 webhook topics; nightly reconcile; silence alarm | Live |
| Nightly deterministic facts: recency/frequency/value, lifecycle stage, value tier, churn risk, complements, engagement | Live |
| Lifecycle boundaries measured from the shop's own 28,541 orders: median repurchase after 88 / 81 / 68 days across the value tiers; of the repeat orders placed 7–30 days after a purchase of €150 or more, 38.6 % contain an accessory to something the customer already owns (all windows: 25.5 %, against 13.0 % below €150) | Live, produced by a manual script |
| Customer list with search, 12 filters, 10 preset views; one person with profile, timeline, orders, chats, consent, correspondence | Live |
| AI profile from chats, mails and purchases; question-answering over one person's record with sources | Live for consented people; whole-base profile gated |
| Three levels of identity proof, one-time link codes, deterministic merge over 18 tables | Live (conflict review has no interface) |
| Write-back to Shopify through a target-state outbox: consent | Live; tags and erasure gated |

### 2.4 Consent, deletion, retention

How it works today: [`CONSENT_FLOW.md`](./CONSENT_FLOW.md) · [`DATA_RETENTION.md`](./DATA_RETENTION.md) · [`ANWALTSDOSSIER.md`](./ANWALTSDOSSIER.md).

One marketing consent per person shared with Shopify in both directions, resolved by a pure function and logged as events; versioned consent texts served by the backend and echoed byte for byte; double opt-in; suppression list; one-click unsubscribe; objections to profiling and to postal advertising; a fail-closed gate chain in front of every send; one deletion function with tombstones and a test that parses every migration; export and deletion in the customer's own account; 17 retention windows where 0 means "off", never "delete everything"; a lawyer dossier with data inventory and 51 tracked questions. Live, except the Shopify side of deletion (gated). Weak spots: the client's own basics (processor register, impact assessment, privacy policy) are open; approvals are environment switches; single opt-in is allowed in production while the lawyer's written confirmation is open; consents given in the shop carry no evidence of the text shown; `shop/redact` only raises an alert (a deliberate choice for one tenant).

### 2.5 Campaigns, mail, offers, letters — a third of the repository

How it works today: [`CAMPAIGNS.md`](./CAMPAIGNS.md) · [`EMAIL_TEMPLATES.md`](./EMAIL_TEMPLATES.md) · [`EMAIL_DESIGNS.md`](./EMAIL_DESIGNS.md) · [`DISCOUNTS.md`](./DISCOUNTS.md) · [`BUNDLES.md`](./BUNDLES.md).

| Capability | Status |
| --- | --- |
| Four campaign kinds: lifecycle (re-entry after 180 days), promotion, hand-picked 1:1, bulk | Live |
| Audience builder over customer facts (19 fields, live count, AI filter suggestion), always inside consent | Live |
| One AI-written mail per recipient from profile, purchases and briefing; 2–3 recommended products or one personal Set | Live |
| Review desk: verdict first, precomputed checks, keyboard-driven, scheduling, test contacts, three maximally different samples, cost estimate | Live |
| Bulk engine: one reviewed, frozen content; exactly-once batches; pacing; analytics — used in Black Week 2026 for about 7,860 recipients (the send stopped once at its own send-by time with 2,065 recipients waiting and was resumed by hand in the database) | Live |
| Template block editor (21 block types), three code designs, agentic AI designer, AI hero image per recipient | Live (value of the hero image unproven) |
| Single-use codes scoped to the shown products, minted at send; real unlisted Shopify bundle as a personal Set; countdown; coupon card | Live |
| Click tracking by redirect, no open pixel; anonymous rating; bounce and complaint handling | Live |
| Inbound mail into the operator inbox with AI summary and reply draft | Live |
| Advertising letters on paper with an 11-step gate chain | Built; no letter sent in production; waits for a lawyer's answer |
| Welcome voucher for a newsletter sign-up: texts and measurement | Built, switched off; the part that issues a personal code is not built (the shop still uses one shared code) |

### 2.6 Operator inbox (Eingang)

How it works today: [`ADMIN_DASHBOARD.md`](./ADMIN_DASHBOARD.md).

Fourteen kinds of items ("advised but did not buy", "accessory window open", "repurchase due", "valuable customer going quiet", "offer expiring", "dissatisfied", "delivery problem" …): ten come from hourly deterministic rules, the rest are raised by events such as an incoming mail. Items are ranked and close themselves; an on-demand AI suggestion is re-checked against consent and limits; every decision gets a 14-day outcome. Live. Whether the client's team works it daily is not evidenced; automatic suggestions are still switched off.

### 2.7 Measurement and learning loops

How it works today: [`ORDER_ATTRIBUTION.md`](./ORDER_ATTRIBUTION.md) · [`IMPROVEMENT_LOOP.md`](./IMPROVEMENT_LOOP.md) · [`QA_KNOWLEDGE.md`](./QA_KNOWLEDGE.md) · [`BUSINESS_SNAPSHOT.md`](./BUSINESS_SNAPSHOT.md).

| Capability | Status |
| --- | --- |
| Attribution ledger: token → cart attribute → order webhooks → three named attribution tiers; 30-day window from the last consultation; refunds; unresolved markers counted | Live; a test order through the chat's own checkout link has not yet confirmed that the marker arrives |
| KPI screen with about 100 figures in seven groups, period comparison, release annotations | Live |
| Business snapshot: one versioned, PII-free structure with stable keys for all AI analysis | Live |
| Conversation analysis (category, quality), insights roll-up | Live, on demand — about 36 % of conversations analysed |
| Wissen: gaps from failed conversations → answer queue → published to product page and advisor | Live |
| Verbesserung: suggestions in six lanes, versioned team instructions to the advisor, before/after effect measurement with tested statistics | Live |
| Komplettanalyse: twelve-chapter AI management report with PDF | Live |
| AI cost per call site, cache hit rate, revenue per euro of AI cost | Live |

### 2.8 Built for this client only

How it works today: [`CONFIGURATOR.md`](./CONFIGURATOR.md) · [`GIFT_VOUCHERS.md`](./GIFT_VOUCHERS.md) · [`WELCOME_VOUCHER_TODO.md`](./WELCOME_VOUCHER_TODO.md).

The Home-Gym-Konfigurator (a guided planning page with a media cooperation), gift vouchers with a designer and printed cards (built, not switched on), showroom suggestions, nine fitness personas, euro thresholds for a high-ticket, low-frequency shop. These are the raw material for the guided-selling builder and the fitness pack — not for the platform core.

## 3. What we learned — the part worth more than the code

The code will be rewritten. What must survive are the rules, each paid for by an incident, a rehearsal that failed, a lawyer's question or a wrong number on a screen. The codebase review collected well over a hundred (the full lists are in the ten reports on the code and documents, which are not in the repository — see Appendix A); these twelve principles carry most of them, and each becomes a structural property of the new system rather than a convention.

| # | Principle | Where it came from | What it becomes |
| --- | --- | --- | --- |
| 1 | **The model proposes, code decides.** | Product cards for products that did not exist; a model stating prices; a suggestion proposing a discount to someone without consent | Cards only from tool calls plus a server check; prices, codes and deadlines never from the model; every AI suggestion re-checked against consent and limits; statistics computed by tested code |
| 2 | **One write path per concept.** | Consent, deletion, the customer mirror and merges each had several writers once | One function each, plus a test that parses the schema so a new table cannot escape deletion — extended by "cannot escape tenant isolation" |
| 3 | **Fail closed where the law is, fail soft everywhere else.** | A database error must not send a mail — and must not break a chat answer | Send gates block on any doubt; background work logs and continues; the shop itself never breaks: when our service is down the widget hides (chapter 7.2) |
| 4 | **Exactly-once is designed.** | A rehearsal against a mock mail provider that loses answers showed that a rate-limited retry would send a second mail (found on 11 November 2026, before the first large send) | Atomic claims, an idempotency key that belongs to recipient and content and never changes on retry, the order row before print submission, an approval fingerprint that returns a changed mail to review — and a fault-injecting fake provider in the test suite |
| 5 | **Webhooks are a hint, the reconcile is the truth.** | All 13 subscriptions vanished for six days in October 2026; nobody noticed, and the attribution of orders that carried the cart marker in those days is still missing | Subscriptions declared with the app and checked on a schedule, a nightly reconcile that also re-runs attribution, a silence alarm per shop that reaches a person, monotonic stage ladders for out-of-order events, health on the home screen |
| 6 | **Measure the shop, do not assume it.** | The first lifecycle design assumed that bigger purchases mean longer waits; 28,541 orders showed the opposite (median repurchase after 88 / 81 / 68 days across the three value tiers) and that returning buyers add accessories mostly in days 7–30 | Thresholds from the shop's own order history, computed at onboarding and shown to the merchant |
| 7 | **Honest numbers keep the owner's trust.** | Attribution anchored at the first chat lost returning customers; two sources could count one order twice | Attribution tiers named for what they are, unattributable orders counted, one ledger instead of several approximations, minimum bases, "a KPI changes meaning with a release" as data |
| 8 | **People approve what reaches a customer — so approval must take seconds.** | About 200 mails per operator-day is the only throughput figure so far, and it is an estimate | The Desk: verdict before detail, precomputed checks, one-key fixes; a different guarantee (one reviewed, frozen content) for bulk |
| 9 | **Mandatory elements live outside editable text.** | Gmail clips at 102 KB and hides the unsubscribe link; "Hallo ," for 1,481 recipients without a first name; a web-font link counted as a click | Deterministic blocks, a closed block vocabulary, size budget, lints, inert previews in the admin |
| 10 | **A client you cannot deploy needs a contract.** | The widget lived in a theme we did not control | Additive-only protocol, capability negotiation, version signal — and, now, a theme app extension we do deploy |
| 11 | **Stable prompts, metered calls.** | Cache misses from byte changes. On 24 November 2026, in Black Week, the provider account's monthly spend limit was reached: the limit is account-wide, so every AI call was refused — visibly the mail designer in the admin, by the same rule the storefront chat. The provider's notice mail was not acted on and the system had no alarm of its own; the owner noticed through the failing tool, and the limit was raised by hand | Snapshot-pinned prompt layers; cost per call site; separate provider accounts or workspaces for storefront and back office; budgets per shop; an alarm on the first refused call and on the spend rate |
| 12 | **Configuration by redeploy does not scale past one customer.** | Legal approvals as environment switches; every sender domain a dashboard visit plus a redeploy; migrations by hand | Settings, attestations and flags as audited data; wizards for domains; automatic migrations |

Smaller rules that are easy to lose and expensive to relearn:

- Pin the time zone; never inherit the host's. (It caused hydration errors — and made the model tell a customer the wrong order date.)
- A discount code is minted at send, never at draft; its scope is exactly the products shown; it is never combinable.
- One-click unsubscribe is a POST from the mail client's header (RFC 8058); the visible link opens a page with one confirming button; nothing changes state on GET, and a link never deletes. (The current system still unsubscribes and rates on GET — link scanners unsubscribe people; it is an open item.)
- Lost consent suppresses, it never deletes; deleted people stay on a tombstone list so an import cannot recreate them.
- Never link a session to a customer from an identifier in a URL — only through a redeemed one-time code.
- A deduplication key names the episode (this order, this chat), not a calendar window.
- Long model calls: read the stream to its end, budget from the step's start, lower the effort on retry, make every step claimable.
- Describe needs, not specifications, when embedding products.
- Design every widget change for the oldest version still in the wild.
- A webhook storm (an ERP pushing hundreds of stock updates in minutes) must be absorbed, not answered with errors that trigger redeliveries: acknowledge, coalesce, drain later — per shop.
- Retry reads, never blindly retry writes to Shopify; a timed-out mutation may already have happened.
- Every purpose gets its own signing secret, and none falls back to another value; every encryption key needs an identifier so it can be rotated.
- Every batch queue needs an attempt stamp, or one permanently failing record blocks a slot forever.
- Rehearse every send path against a fake provider that loses answers and returns rate limits.
- Every stop condition needs a resume the operator can use — nobody should need SQL on the biggest day; run pre-send checks over the real audience (empty names, end time against pace, quota).
- Reference products by id, never by handle (a picker silently lost 524 of 965 products).
- A consent written back to Shopify can start the shop's own automations (in the live test it fired the shop's welcome-discount mail within a minute); two systems that both run double opt-in send two confirmation mails unless one checks the other.
- A welcome code is personal: a shared code leaks (the shop's was used by 150 customers), and the first self-issued discount was removed before launch because e-mail aliases could collect it repeatedly. One offer per normalised address.
- Exempt mail links, images and webhooks from bot protection; a spend pause or firewall rule on the platform must never take down unsubscribe links.
- Region is account set-up, not code: scheduled functions once ran in a US region with nothing in the repository saying so. The EU promise must be tested, not configured.
- Code arrives in days; going live takes weeks to months, because it waits for a lawyer, a client decision and Shopify at once. A product for many shops must ship pre-cleared defaults.

What hurt, and therefore shapes chapter 7:

| Pain today | Design answer |
| --- | --- |
| No tenant anywhere: global unique keys, environment as configuration, one shared secret, one admin password | Tenancy, row-level security, named users from Shopify, settings as data |
| Catalog and vectors as two JSON blobs (about 35 MB together) searched in memory; no hybrid search; no test set | Postgres with full-text and vectors; evaluation set per shop |
| One 1,502-line prompt in two languages, a third of it fitness, a third the merchant | Four layers: core, vertical pack, merchant Brain, session |
| Everything heavy inside 300-second scheduled functions; analyses that stop when the browser tab closes | A worker with a transactional queue |
| Widget copied by hand into one theme; no version; no committed tests | Theme app extension, protocol version, contract tests |
| Rate limits keyed by a header the client sends; no spend cap | Server-issued session tokens; budgets |
| Every outage so far was found by a person, late — the webhook gap after six days, the spend limit through a failing tool, the stopped send by the owner | Alarms that reach a person from the first pilot; a capacity register of every vendor limit |
| The builder cannot reach the real shop, mail provider or database, so the first production use is the test | An integration environment (development store, mail sandbox, staging database) that the builder and CI can reach |
| Only 36 % of conversations analysed because analysis is a button | Automatic analysis on the small model for a fraction of a cent |
| Attribution without a control group | Holdouts as a platform feature |

## 4. The market: what changed, who competes, where the gap is

Confidence note for this chapter: every figure is a market figure from web-search extracts collected on 4 and 5 December 2026. The vendor and Shopify pages themselves could not be opened from the research environment. Treat the numbers as planning values and re-read each one at its source before it goes into a pitch deck or a price list. Sources are listed in Appendix A.

### 4.1 Three shifts that define the playing field

1. **A plain AI chat widget is now free.** Shopify Inbox has shipped an opt-in AI sales associate at no charge since about June 2026: it answers questions, recommends products, adds to cart and looks up orders. Shopify also moved the merchant "knowledge base" for AI agents into the admin (the standalone app is retired by 15 January 2027) and made stores discoverable inside ChatGPT, Copilot, Gemini and Perplexity through "agentic storefronts" and the Universal Commerce Protocol (announced January 2026). Consequence: a product whose pitch is "an AI chatbot for your shop" has no price left. Part of shopping will also start in external agents and never see an on-site widget.
2. **Klaviyo is the competitor to plan against.** It sits on roughly 14 % of Shopify stores and about half of Shopify Plus, earns about $600 per customer per month across all its products, sells a Customer Agent at about $0.70 per resolved conversation (published as an introductory price — re-read before quoting) and a marketing agent ("Composer", $20 per 2,000 credits), and has had a German EU data environment in limited availability since September 2026. Leaving Klaviyo reportedly costs a merchant about 80 hours and one to six weeks of domain warm-up (vendor and agency sources). Consequence: the product must work **next to** Klaviyo, not instead of it.
3. **Buyers have been burned.** The two recurring complaints about paid AI chat tools are bills far higher than expected (overages, traffic caps, double metering) and wrong answers that need babysitting. Vendor uplift claims are self-selected; by one vendor's account, no vendor had published a completed test with a control group by mid-2026. The most sober public figure is from Gorgias: orders "influenced" by its AI are 1.9 % of GMV (4 % for considered purchases), and about 14 % of conversations are followed by an order within three days — most of it on the weakest signal. Consequence: predictable pricing and honest measurement are open positions in the market.

### 4.2 Competitors and what they charge

| Product | What it is | Price signal |
| --- | --- | --- |
| Shopify Inbox AI | Free on-site assistant; widget only, not proactive, no e-mail; memory only for shoppers signed in with Shop | Free |
| Shopify Sidekick Pulse, Campaign Autopilot | Recommendation cards for the merchant in the admin; AI-built campaigns (early access). Both overlap with an operator inbox | Part of Shopify |
| Klaviyo Customer Agent / Composer / Customer Hub | Service and marketing agents inside the leading e-mail platform. Composer drafts need a sign-off; holdout groups for messages on accounts above 400,000 profiles | Agent about $0.70 per resolved conversation; Composer $20 per 2,000 credits; plus the e-mail plan: $30 / $100 / $150 / $400 / $720 / $1,380 per month at 1k / 5k / 10k / 25k / 50k / 100k profiles |
| Rep AI | AI sales chat, priced by sessions | $39–46 at 3k sessions up to $578–726 at 80k |
| Zipchat | AI sales chat, priced by replies | $64–960 |
| Alhena | AI shopping assistant | $239–1,199, $1.20 per extra conversation |
| Dialog | AI shopping assistant | $399 / $799 |
| Gorgias AI agent | Helpdesk with AI agent | $0.85–1.00 per automated interaction plus the helpdesk plan |
| Fin for Ecommerce (Intercom) | Service agent | $0.99 per outcome |
| Tidio Lyro | Service agent | $0.70–0.78 per conversation |
| Qualimero (DACH) | German AI product advisor for shops with advice-heavy products; its site lists Shopware, Shopify and JTL; claims a test with a control group without a published method | ≈ €750 per month |
| moinAI (DACH) | German service chatbot | from €475 per month |
| LTV.ai, Retain AI, Needle | AI-written individual e-mails | $500 minimum; $49 per 500; $2,999 |
| Retention / e-mail agencies | People who do by hand what the Desk prepares — partners, if they run the Desk for their clients (decision D18) | $3,000–10,000 per month (agencies' own pages) |

A shop with 50,000 sessions and 1,000 conversations a month pays an estimated $240–1,200 for chat alone, depending on the vendor — a fivefold spread that shows the market has not settled on a meter.

Four of the things this product combines, against the three nearest alternatives, as found on 4–5 December 2026:

| | Shopify (free) | Klaviyo | Qualimero | This product |
| --- | --- | --- | --- | --- |
| Advises on considered purchases | Partly — a general assistant | Partly — a service agent | Yes | Yes |
| Remembers the customer across visits | Partly — signed in with Shop | Yes — profiles | Not found | Yes — for identified visitors who agreed |
| Follows up individually, each mail reviewed by a person | No | Partly — a sign-off per campaign; flows run automatically | No | Yes |
| Measures with a control group | No | Partly — messages, very large accounts | Claimed, no method published | Planned (chapter 7.9); not in operation at the reference shop |

### 4.3 The gap nobody fills

No product found combines these in one tool:

- a **consultative advisor** for considered purchases (not a service bot),
- a **customer platform** that keeps what was learned in the conversation next to the order history,
- **AI-written individual outreach with a human review desk** (the closest vendors either send without review or cost $500–3,000 a month for that alone),
- **consent and deletion handling built for German law**, and
- **attribution with a stated method and a control group**.

Also rare: memory across sessions (1 of 15 agents surveyed), physical mail as a channel, and cost shown next to revenue.

The reference system does most of this for one shop. Live are the advisor, the customer platform, the consent ledger, individual mails with the review desk, cost next to revenue, and attribution with a stated method. Not in operation: no control group has run (the only holdout, for page context, is set to 0 %), and letters are built but none has been sent. Memory works only for identified visitors who agreed, and daily use of the Desk by the shop's team is not evidenced. That is the opening — and the list of what still has to be shown.

### 4.4 Market size

| Segment | Merchants | Annual value if every merchant bought (research prices €99–1,999, average ≈ €260 a month) | Basis |
| --- | --- | --- | --- |
| Live Shopify stores worldwide | ≈ 3.2 million | — | tracker data, ±30 % |
| DACH Shopify stores | ≈ 145,000 (108,000–166,000); Germany about three quarters | — | tracker data, ±30 % |
| DACH above €100k revenue | ≈ 21,000 (13,000–28,000) | ≈ €66M | own estimate of revenue bands |
| DACH above €1M revenue | ≈ 5,000 | — | own estimate |
| **First target market: DACH, advice-heavy verticals, above €100k** | **≈ 4,200 (1,900–7,100)** | **≈ €13M** | 15–25 % of the band |
| **Ideal customers inside it: €500k–10M revenue** | **≈ 1,400 (1,100–1,800)** | ≈ €7.5M at the Grow price | 15–25 % of about 7,200 merchants |
| EU-27 and Switzerland, all verticals above €100k | — | ≈ €242M | extrapolated |
| Worldwide above €100k | — | ≈ €1.4B | extrapolated |

Reading: the first target market is real but small, and the ideal customers inside it are a third of it. So the product must be vertical-neutral from the first day, and sell to all DACH verticals between roughly €500k and €10M revenue — about 7,200 merchants, large enough to pay €300–1,000 a month and too small to staff a CRM team — once two or three references exist. The values in the third column assume that every merchant buys; they show the order of magnitude, nothing more.

Two sobering figures, both modelled by tracker services rather than measured: only about 1.8 % of Shopify stores show detectable app spending above $100 a month, and the top 1 % of apps take an estimated 72 % of app revenue. App Store discovery will not carry this product; references and agencies will.

Tailwind: Shopify's European merchant volume grew 33 % year on year (Q3 2026) while German online retail grew about 4 %. Shopify-only is a sound three-year bet. Shopware still leads the German mid-market, so the data model should not make a second connector impossible later.

### 4.5 Why us

- **A working reference.** One shop with 24,357 customers and 31,441 orders runs the loop in production — advice, customer record, reviewed personal mail, attribution — the customer platform since 2 October 2026, without a control group so far. What it achieved has not been read from the live system yet (decision D9); until then it is a reference for "it runs", not for "it pays".
- **Lessons that cannot be bought.** Well over a hundred documented rules — from "a discount code is minted at send, never at draft" to "anchor the attribution window at the last consultation" — each came from an incident or a legal question. Chapter 3 lists the ones that shape the new product.
- **German legal depth as a feature.** Double opt-in, § 7 UWG, PAngV price rules, GDPR erasure with tombstones, AI Act labelling: US tools treat these as settings; here they are the structure.
- **Timing.** The free chat widget pushes merchants to ask "what does a paid AI tool do that Shopify's does not?" The answer — it knows your customers, follows up personally and shows honestly what that earned — is what this plan builds on.

## 5. The product

Working title in this document: **the product**. "Mo" is the persona of the first shop; whether that name carries over is decision D2 in chapter 12.

### 5.1 Positioning

> **Advice that does not end when the shopper leaves.** The product advises on the storefront like a specialist salesperson, remembers every customer, and writes back personally — approved by a person, and only to people who agreed. Then it shows honestly what that earned.

The second half is the part to lead with. "An AI product advisor for shops with advice-heavy products" is what the nearest German competitor already says about itself; the follow-up with a person's approval, and the honest account of the result, are what no product found offers.

In German the pitch is shorter: *Fachberatung, die sich an jeden Kunden erinnert.* A working label for the category is **clienteling for online shops** — what a good salesperson in a specialist store does: ask, advise, remember, call back when the right thing arrives. On Shopify the word already means tools for store staff, so it is a description to test with five merchants, not a category name to print.

What it is not: a helpdesk, a newsletter tool, a chatbot builder. It replaces the "AI chat" line item and the hand work of individual follow-up — whether the merchant's own team or an agency does that today. It works next to Klaviyo, the helpdesk and Shopify's own AI.

### 5.2 Who it is for

**Ideal customer.** A Shopify merchant in DACH with €500k–€10M revenue whose products need explaining: average order above about €150, a catalog of 200–20,000 products with variants and compatibility questions, accessories or consumables that make a second purchase natural, and a marketing and service team of one to three people. No data team, no CRM specialist. Our estimate: about 1,400 such merchants (1,100–1,800), inside a first target market of about 4,200 (chapter 4.4).

- **Who buys:** the owner or the head of e-commerce.
- **Who uses the Desk every day:** the person who does marketing or customer service today. Whether that person has the minutes is the first thing to confirm with the prospects (chapter 13, question 6).
- **What can be looked up in a store list:** country, category, estimated revenue, product count, Shopify plan, Klaviyo installed.

**Verticals, in order of fit:** sports and fitness equipment (the reference), bikes and e-bikes, outdoor, furniture and mattresses, tools and garden, consumer electronics and hi-fi, coffee and kitchen machines, baby gear, musical instruments, pool and sauna. Regulated advice (supplements, medical devices) only with a dedicated pack and legal review.

**Below the ideal customer:** shops with €100k–500k revenue can use the Start plan as a self-service entry; the product is not built or supported for them first (decision D11).

**Not for:** impulse products under about €50 with nothing to explain, shops under €100k revenue (they cannot carry any paid tool), marketplaces-first sellers, and merchants who want a service bot for "where is my order" — Shopify's free assistant and the helpdesks do that.

### 5.3 The product map

Seven modules. The first three are the entry product; the next three are what makes merchants stay; the seventh runs through all of them.

| Module | German name | What the merchant gets | Comes from (today) |
| --- | --- | --- | --- |
| **Advisor** | Berater | The storefront consultant: asks about needs, recommends real products with real prices, compares, builds the cart, remembers returning customers, hands over to a human. Guided-selling flows for the shop's hero categories | Chat core, widget, Konfigurator |
| **Brain** | Beratungswissen | Everything the advisor knows and how it should behave: catalog understanding, policies, tone, advice rules, answers mined from real questions. Versioned, testable, published with one click | The prompt, the team instructions, the product rules and the answer queue (today's screen "Wissen") |
| **Customers** | Kunden | Every Shopify customer with orders, conversations, mails, measured lifecycle stage and an AI-written profile. Segments from facts, not guesses | Customer platform |
| **Desk** | Eingang | One screen for the daily decisions: the system proposes individual actions (a personal mail, later a letter or a voucher), each as a finished draft with its reason and checks; the operator approves, edits or skips | Today's Eingang (what needs a decision) and the Prüftisch of the Kampagnen screen (the review of each draft), in one |
| **Campaigns** | Kampagnen | Audiences from customer facts; one personal AI mail per recipient; single-use offers; routes to the merchant's own e-mail tool for bulk mail | Campaign subsystem |
| **Proof** | Wirkung | What the product earned and what it cost: the attribution ledger with named attribution tiers, control-group results where they exist, AI and postage cost, a monthly report, and suggestions for what to improve | Attribution, KPIs, Verbesserung, Komplettanalyse |
| **Trust** | Recht & Sicherheit | One consent ledger shared with Shopify, double opt-in, deletion and export, retention, AI disclosure, audit log, roles, the data-processing paperwork | Consent, erasure, retention |

### 5.4 The merchant's week with the product

- **Always on:** the advisor answers shoppers. Every consultation updates the customer's profile and may create a Desk item ("asked about a rack for a low ceiling, did not buy").
- **A few minutes a day:** the operator opens the Desk. Proposals wait, each a finished draft with products, reason and checks. Keys: send, schedule, skip, regenerate. Nothing reaches a customer without this approval — until the merchant chooses, per play, to let proven plays run with sampled review (Phase 4). The target is ten minutes a day on the Grow plan; the real time per approval is not measured yet (chapter 8.2).
- **Once a week:** a digest — what shoppers asked that the shop could not answer, which products were requested but are not in the catalog, which objections came up, which suggested improvement to the Brain is waiting for a yes.
- **Once a month:** the Proof report — revenue by attribution tier, the control-group comparison where one has run, cost, the pay-back calculation of chapter 8.7 with the shop's own numbers, and three decisions the strategist model recommends, each with the number it rests on.

### 5.5 Onboarding: a first result in an afternoon, the advisor in days, outreach in weeks

Today a new shop would need weeks of the developer's time. The target is that a merchant gets from install to a useful result alone. The reference system shows where the time really goes: code arrives in days, the merchant's legal sign-off and the sending domain take weeks. So the three promises are separate — the X-ray the same afternoon; the advisor live within days once the privacy policy is updated and the data-processing agreement accepted; outreach only after the merchant's legal sign-off.

1. **Install** from a link or the App Store. Catalog, customers and orders are imported in the background.
2. **Customer X-ray** (free, before any payment): repurchase curves, lifecycle stages, value tiers and accessory rates **measured from this shop's own orders**, an estimate of high-value customers who have gone quiet, and the share of customers the shop may mail at all — those with a recorded double opt-in. It needs the shop's full order history. For the reference shop these measurements were hand-made analysis; they become the automatic first screen, and the best sales argument, because it is the merchant's own data.
3. **Brain draft.** The system writes the first Brain from the catalog, the shop's policies and its pages, and marks what it could not find.
4. **Einarbeitung** ("training the new colleague", new): a 15-minute interview in which the AI asks the merchant what a new salesperson would need to know — typical questions, what to recommend when, what never to say. The answers become advice rules.
5. **Probeberatung** (rehearsal, new): simulated shoppers, built from the vertical pack and the shop's catalog, hold conversations — ten on the Free plan, fifty in the trial. The merchant reads the transcripts and corrects answers in place; each correction becomes a rule. Go-live needs two things: the deterministic checks pass (card contract, price equality, links), and the merchant signs off the transcripts. A quality score is recorded next to it and becomes a gate only once it agrees with the merchants' own ranking.
6. **Go live:** one click in the theme editor enables the advisor (Shopify does not let an app do this for the merchant; a deep link takes them there). An automatic check confirms that the widget loads. Then the merchant places a guided test order, and the system confirms that it reached the ledger.
7. **What already reacts to a new subscriber** (before the first consent is written to Shopify): the product lists the shop's automations that fire on a new subscriber — in Shopify and in the e-mail tool — so that a welcome discount or a second confirmation mail is not sent twice. At the reference shop a consent written back to Shopify started the shop's own welcome automation.
8. **Sending set-up** (when the Desk is switched on): the merchant adds the DNS records for a sending subdomain — signing key, return path and a policy record. A subdomain, so that the reputation of the shop's main domain stays separate. The system verifies the records, sends a test mail and starts a warm-up schedule; replies go to the merchant's own mailbox. Target: 20–30 minutes at the DNS host, plus waiting.

Steps 4 and 5 have never been built. In Phase 1 they are experiments with the two pilots, and the Brain of each pilot is written with us.

### 5.6 What makes it different

Ten points. The first six are built and running at the reference shop; chapter 2 says for each part whether it is live, live without evidence of daily use, or built and switched off. How much each is used and what it achieved is not in the repository (decision D9) — until those numbers are read, this list is a description, not a proof.

1. **It sells like a specialist, with guarantees in code.** Product cards exist only when a tool call produced them and a server guard confirms the product is real and available; a missing variant is never silently swapped for another (German price law); prices never come from the model. Competitors promise "no hallucinations"; here product, price and availability are enforced by code, whatever the model writes.
2. **It remembers.** A consultation becomes a profile that the next conversation and the next mail use — for visitors whose identity is proven and who agreed, with gates that fail closed.
3. **The Desk: AI drafts, a person decides in seconds.** Every draft arrives with precomputed checks and one-key fixes. The target is under 30 seconds per mail; the time is not measured yet. The mainstream tools either send automatically or have a person sign off a whole campaign; the review of each single personal mail is what we expect German merchants to need before they are comfortable with AI outreach.
4. **Offers that are honest by construction.** Single-use codes scoped to exactly the products shown, minted only at send; real countdowns that can only understate the time left; strike prices only when genuinely lower.
5. **It improves itself, with permission.** Failed conversations become proposed answers (published to the advisor and to the product page in one approval); a strategist model reads the real prompt and the real numbers and proposes short, versioned instructions; their effect is measured by tested statistics, not by the model's opinion. At the reference shop most of these measurements still read "tendency" — the traffic of one shop is small.
6. **Legal by construction.** One consent state shared with Shopify, double opt-in with proof, one deletion path with tombstones, AI labelling, no tracking pixel. In DACH we expect this to be the first objection to AI outreach — to be confirmed with the two prospects (chapter 13, question 9).
7. **Proof, sized honestly** *(new)*. A control group is the only way to separate "the product earned this" from "this customer would have bought anyway" — and a small standing control group cannot reach a verdict at the traffic of the target shops (chapter 7.9). So the product offers a time-boxed test the merchant starts, a pooled comparison across the shops of a vertical, and a control share per play; before a test starts it shows the expected time to a verdict, and it says "no verdict yet" in plain words. Klaviyo offers holdout groups for messages on very large accounts; no on-site assistant found has a built-in control group, and one German vendor claims a test without publishing its method.
8. **Flat pricing, no surprise bills** *(new)*. Plans by shop size with allowances. When an allowance is reached the advisor stops opening conversations on its own and the merchant is asked; the quality of an answer is never reduced to save cost, and nothing is billed that was not approved (chapter 8.1). The AI cost is shown to the merchant.
9. **The Brain travels** *(hypothesis, later)*. The same reviewed knowledge could be published where shoppers' own AI agents look. An app can write product metafields today; for Shopify's knowledge base no write interface was found, and whether external agents read an app's metafields is not verified. Phase 0 asks Shopify; if there is a way in, this is the hedge against shopping moving into ChatGPT and Gemini.
10. **Paper** *(later)*. A personal letter for the best customers and for people without e-mail consent, inside the same campaign, with its own gate chain and postage budget. Unusual; built at the reference shop, where no letter has been sent yet.

A network effect to build towards: with the merchants' opt-in (decision D13), anonymised results are pooled per vertical — benchmark rates, the taxonomy of unmet needs, and above all a **library of advice rules with their measured effect across shops**. A new furniture shop then starts with the rules that worked for the last ten.

### 5.7 Plays: the unit of outreach

A play is a reusable recipe: a **signal** (what happened), an **audience rule**, a **content brief**, a **channel**, a **control share** and **guardrails**. The product ships a library; thresholds are filled from the shop's own measurements.

| Play | Signal | Default channel | Phase |
| --- | --- | --- | --- |
| Consultation without purchase | Advised on a product, no order after 48 hours | Personal mail (consent) | 2 |
| Accessory gap | Bought the main item, not the accessory that returning buyers most often add within 30 days | Personal mail | 2 |
| Second-purchase window | Approaching the median repurchase day of the customer's value tier | Personal mail | 2 |
| Consumable due | Typical reorder interval reached | Personal mail | 3 |
| High-value customer going quiet | Past twice their own usual interval | Personal mail; later a letter | 3 |
| Set-up help | Day 3 after delivery of a product that needs assembly | Service mail (no advertising) | 3 |
| Back in stock / successor arrived | A product the customer asked about is available | Personal mail | 3 |
| Welcome after double opt-in | Consent confirmed | Personal mail with a first-purchase offer | 3, after the automation check of 5.5 |

### 5.8 Vertical packs

A vertical pack is data, not code: need taxonomies and the questions a good salesperson asks, compatibility concepts, safety notes, seasonal plays, simulated shopper personas for the rehearsal, and evaluation conversations. The **fitness pack** is extracted from the reference shop — roughly a third of today's 1,502-line prompt is fitness logic, a third is generic sales behaviour (which becomes the platform core) and a third is merchant facts (which become that merchant's Brain). In Phase 1 one pack is written with each pilot. Later, agencies can author packs and share revenue.

### 5.9 Scope: what is in, what waits, what is out

Chapter 6 is the full list, capability by capability. In short:

- **Pilot versions (Phases 1–2):** the Advisor with cards, cart and hand-over, memory from Phase 2 · the Brain with draft, editor and versions; interview and rehearsal as experiments · Customers with mirror, order ledger, measured lifecycle, profiles and the X-ray · the Desk with three plays, our own sending and double opt-in · Proof with ledger, cost, control groups and the monthly report · Trust with the consent record, write-back, deletion, export and audit log · onboarding done with us, billing as far as Shopify's review requires.
- **Public launch (Phase 3):** the remaining plays and campaigns for audiences · the Klaviyo route · the guided-selling builder (the generalised Konfigurator) · the answer queue (today's "Wissen") with publishing to product pages · the improvement loop with measured effects · order status in chat · a second market and currency · self-service onboarding · accounts for agencies with a view across shops, if decision D18 goes that way.
- **Later (Phase 4 and after):** letters and postcards · inbound mail with reply drafts · voice · personal Sets and AI images per recipient · the agentic template designer · the Brain published to agent channels, if Shopify offers a way · sampled autopilot for proven plays · a staff view in Shopify POS · cross-shop benchmarks · WhatsApp as an advisor channel · a Shopware connector.
- **Not building:** a helpdesk or ticket system · a newsletter editor that competes with Klaviyo · SMS, pop-ups, loyalty, reviews · revenue-share pricing on "influenced" revenue · sending without any human approval in year one · shops under €100k revenue as a target.

The bulk newsletter engine ("Rundmail") is the one deliberate omission although it is live today: it is an extra-large build, it is a commodity next to Klaviyo and Shopify's own e-mail, and the reference shop keeps using the existing system for it until decision D6 is taken.

## 6. Feature map: from Mo to the product

**Keep** = same idea, rewritten with a tenant. **Generalise** = merchant settings replace what is hard-coded. **Redesign** = the idea stays, the mechanism changes. **New** = does not exist today. **Later** = after the public launch (Phase 4 or undecided). **Drop** = not carried over. The phase refers to chapter 10: Phases 1 and 2 are the pilot versions, Phase 3 is the public launch. Nothing here removes a capability from the current system; that would need its own decision.

| Area | Capability today | Verdict | Phase | Note |
| --- | --- | --- | --- | --- |
| Advisor | Streaming consultation, tool loop, tool withholding | Keep | 1 | |
| | Need profile and advice modes | Generalise | 1 | Modes and personas come from the vertical pack |
| | Card, comparison, cart link, hand-over | Keep | 1 | One market and currency per shop first; more in Phase 3 |
| | Variant and availability guards, product rules | Keep | 1 | Rules editable by the merchant in Phase 3 |
| | Catalog sync, product documents, retrieval | Redesign | 1 | Database, hybrid search, evaluation set |
| | System prompt | Redesign | 1 | Four layers |
| | Page context, nudges, deep links | Keep | 1–2 | |
| | Order status in chat | Keep | 3 | Needs the customer-data approval of review gate 2; Shopify's own assistant covers the basic case |
| | Memory for returning customers | Keep | 2 | With the customer platform; only for a proven identity with consent |
| | Voice | Later | 4 | Live at the reference shop: decide with the client before its widget moves (chapter 10) |
| | Showroom suggestion | Generalise | 4 | Shopify locations; same note as voice |
| Widget | Shell, streaming, history, cards | Redesign | 1 | Theme app extension, Shadow DOM, accessibility |
| | Shared secret and origin check | Drop | — | Replaced by the signed bootstrap token |
| | Sign-in, one-time codes, account drawer | Keep | 2–3 | Customer account extension for the account part |
| | Capture form, served consent copy | Keep | 1 | Copy registry per shop and country |
| | Telemetry | Redesign | 1 | Consent-aware, registered event names instead of name patterns |
| | Product Q&A tab | Redesign | 3 | App block and app-owned metafields |
| Customers | Mirror, order ledger, reconcile, silence alarm, outbox | Keep | 2 | Line items as rows, not JSON |
| | Facts, lifecycle, value tiers | Generalise | 2 | Calibrated per shop; the manual analysis script becomes the X-ray |
| | Customer list, detail, timeline | Keep | 2 | |
| | AI profiles, "ask about this customer" | Keep | 2 / 3 | Small model for the base, larger for consented detail |
| | Levels of identity proof, link codes, merge | Keep | 2 | A typed e-mail address is not proof and never unlocks memory; conflict review gets an interface |
| | Tags written to Shopify | Generalise | 3 | Also the hook for Klaviyo and Shopify segments |
| Consent | Resolver, consent events, double opt-in, suppression | Keep | 1 | Needed by the capture form; jurisdiction as policy |
| | Consent write-back to Shopify | Keep | 2 | After the check of what already reacts to a new subscriber (chapter 5.5) |
| | — | New | 2 | Import of consent evidence from the shop's e-mail tool |
| | Legal switches in the environment | Redesign | 1 | Dated attestations |
| | Deletion with tombstones, export, retention | Keep | 1–2 | Phase 1: the two customer compliance webhooks are answered for everything a pilot shop holds about a person by then — conversations, the capture-form address, the consent record — and a whole shop is offboarded. Phase 2: tombstones, the customer mirror and the Shopify side, retention |
| | Lawyer dossier | Generalise | 2–3 | Generated legal centre per shop |
| Outreach | Operator inbox with rule-based items (Eingang) | Generalise | 2 | Becomes the Desk and its plays; thresholds per shop; digest by e-mail; assignee |
| | AI draft per recipient, deterministic blocks | Keep | 2 | Persona, tone and signature from the Brain |
| | Review desk (Prüftisch) | Keep | 2 | Becomes the Desk's review view: a simple list first, the keyboard mode in Phase 3 |
| | Single-use codes, coupon card, countdown | Keep | 2 / 3 | Code prefix per shop |
| | Welcome offer after double opt-in | Redesign | 3 | A personal code per recipient; open at the reference shop |
| | Lifecycle and promotion campaigns, audiences | Keep | 3 | |
| | Personal Sets (unlisted bundle products) | Later | 4 | Creates products in the merchant's catalog — optional module |
| | Bulk engine (Rundmail) | Later / route | D6 | Klaviyo route in Phase 3; the reference shop keeps the current system for it |
| | Block templates | Redesign | 3 | One or two brand-token designs first; the editor later |
| | AI designer, AI hero images | Later | 4 | Costly; value not yet shown |
| | Sender identities | Redesign | 2 | Domain wizard, one subdomain and link host per shop |
| | Conversation summary, hand-over mail, double-opt-in mail | Redesign | 1 | Sent from a platform domain until the shop's own sending subdomain exists (domain wizard, Phase 2) |
| | Inbound mail with reply drafts | Later | 4 | Overlaps helpdesks; until then replies go to the merchant's own mailbox |
| | Letters | Later | 4 | Built today, no letter sent; provider and law differ per country |
| Proof | Attribution ledger | Generalise | 1 | Net and gross amounts with their currency; codes read from the order webhook and the reconcile |
| | KPI screen | Redesign | 1–2 | A home summary and one lean analytics page instead of about 100 figures |
| | Business snapshot | Keep | 2 | Becomes the metric registry |
| | Conversation inspector, answer feedback, mail rating | Keep | 1–2 | |
| | Conversation analysis | Generalise | 1 | Automatic; categories from the pack |
| | Answer queue (today's screen "Wissen") | Generalise | 3 | With publishing to product pages; part of the Brain |
| | Improvement loop, team instructions | Keep | 3 | Change log as data |
| | Management report | Generalise | 2–3 | Monthly Proof report in Phase 2; merged with the improvement loop into one "insights" area in Phase 3 |
| | Holdout for page context (set to 0 % today) | Redesign | 1–2 | Visitor split in the loader in Phase 1; time-boxed tests and the control share per play in Phase 2. The small standing holdout of shops that opted in (D13) collects from the pilots on; a pooled result is shown only once a vertical has the minimum number of shops — not before Phase 3 (chapter 7.9) |
| | AI cost metering | Generalise | 1 | Price frozen at write; budgets per feature |
| Platform | One password, cookie fingerprint audit | Redesign | 1 | Shopify identity, roles, named audit log with a viewer |
| | Settings screen | Redesign | 1 | Brand, advisor, channels, legal, rules, budget, team, plan |
| | — | New | 1 | Install and offboarding, billing as far as the review requires, alarms, ops console as scripts plus one page |
| | Systemstatus and Shopify-Abgleich cards in the settings | Generalise | 2 | Health page per shop; adds sending reputation and budget |
| | — | New | 3 | Self-service onboarding, top-ups; accounts for agencies if decision D18 goes that way |
| Client-specific | Home-Gym-Konfigurator | Redesign | 3 | Guided-selling builder; today's page becomes its first template |
| | Gift vouchers with printed cards | Later / separate | — | Not live yet; own legal questions and a restricted Shopify scope |
| | Legacy 1:1 mail path, retired code scopes, first template format | Drop | — | |

## 7. Architecture of the new system

This chapter is a proposal to argue with, not a specification. Each section names the decision, the reason from our own experience, and the alternative. Shopify platform facts were collected from shopify.dev through search on 4 and 5 December 2026 and must be re-read when the work starts — the platform changed several rules in 2026 alone. The chapter is written for the build; a first reading of the plan can skip to chapter 8.

### 7.1 Principles

1. **Multi-tenant from the first table.** The shop is a column, a row-level policy and a test — never a convention.
2. **One modular monolith, two processes.** A web process (admin, public API, webhooks) and a worker process (everything that takes longer than a request). One codebase, one database. No microservices.
3. **Pure cores stay pure.** Rules live in dependency-free, tested modules; input/output lives around them. This is the house style that made the reference system changeable, and Node now runs TypeScript tests directly, so the cores no longer need to be `.mjs`.
4. **The model proposes, code decides.** Anything with legal or monetary weight — cards, prices, codes, consent, statistics — is enforced in code.
5. **Configuration is data.** Settings, legal attestations and feature switches are rows with an author, a date and a history. No redeploy to change a merchant's behaviour.
6. **Fail closed where the law is, fail soft everywhere else** — unchanged.
7. **Background work must not be able to starve the storefront.** Separate connection pools, database roles and limits for web and worker; heavy jobs throttled per shop.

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
│               every database call runs in a short transaction scoped to one shop      │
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

Two rules that the picture hides:

- **Transactions are short.** Every unit of database work runs in a transaction that sets the shop. No transaction stays open across a model call, a Shopify call or a stream — a chat turn that held one for minutes would exhaust the connection pool.
- **The advisor needs the database** (retrieval, the Brain). If the database is unreachable the widget hides itself and the shop works as before. Today's property "the chat survives a database outage" is given up, on purpose; what is kept is "our outage never breaks the shop". The published Brain is cached per version in the process; a read replica for retrieval is the next step when load demands it, and a separate webhook intake is an option for later, not a requirement.

### 7.3 Tenancy and isolation

- **Model:** organisation → shops → users with roles. A shop is one Shopify store. Agencies and multi-brand merchants are organisations with several shops (which identities exist when: 7.10).
- **Storage:** one database, shared tables, `shop_id` leading every primary and unique key. Today's global unique keys (`shopify_order_id UNIQUE`) become `(shop_id, shopify_order_id)`.
- **Safety net:** Postgres row-level security on every tenant table. Three database roles: a *tenant role* with row-level security forced, used by web requests and by jobs for one shop; a *platform role* for the queue, the scheduler, webhook intake and the ops console, every use audited; a *migrator*. A forgotten `WHERE` under the tenant role returns nothing instead of another merchant's customers.
- **Proof:** two automated checks in the spirit of today's erasure-plan test, which parses every migration: (a) every table has `shop_id` and a policy or is on an explicit allow-list of platform tables; (b) an isolation test runs every repository function as shop A and asserts that no row of shop B can be read or written. Row-level security protects Postgres only, so a checklist covers the rest: caches, object-storage keys, rate-limit keys and log lines all carry the shop.
- **Escape hatch:** a very large or regulated merchant gets a dedicated database with the same schema. Nothing in the code may assume there is only one database.
- **Why not a database per shop from the start:** hundreds of small tenants would mean hundreds of migrations per release and no cross-shop benchmarks. Why not rely on application-level filtering alone: one missed filter is a reportable data breach.
- **Query layer:** a typed, composable query builder with a tenant-scoped transaction helper. The current rule "Neon tagged templates are not composable — spell every query out" produced 100-line queries with predicates repeated six times; it was right for the driver, and the driver choice is what changes.

### 7.4 The Shopify app

**A new public app.** The reference shop is served by a custom app with a client-credentials grant, which works only for stores in the app's own Shopify organisation. According to the rollout list that organisation belongs to a freelancer, not to the client; moving the app is an open item there (`ROLLOUT_TODO.md`, item 5.3). Shopify's documentation limits custom distribution to one store or one Plus organisation, and the distribution type cannot be changed later. A reply in Shopify's developer forum says that duplicating an app per merchant to get around this limit breaks the Partner Program Agreement — a forum source, to be confirmed with Partner Support (decision D3). Serving other merchants therefore means a new public app; it can stay unlisted, installable by direct link, at first. To keep both doors open, the token service, webhook verification and extension deployment take the app (client id and secret) as a field per shop, not as a constant. Requirements that shape the build:

| Requirement (as found) | Consequence |
| --- | --- |
| Token exchange for embedded apps; expiring offline tokens are mandatory for new public apps (access token 1 hour; refresh token reported as 90 days — to verify) | A token service with single-flight refresh across web and worker and a per-shop health state; never a long-lived secret in configuration |
| Review, with separate approval for protected customer data (level 1: order data without identity; level 2: name, e-mail, phone, address, each requested separately) and for `read_all_orders` (default window 60 days) | Search extracts say these requests are assessed together with the app review, not on a clock of their own. Week 1: fill in the forms and ask Partner Support in writing when they are assessed and how fields are added later. Plan two review gates (chapter 10). Without the full order history the X-ray can summarise 60 days but cannot show repurchase curves |
| Mandatory compliance webhooks: `customers/data_request`, `customers/redact`, `shop/redact` (sent 48 hours after uninstall, to be completed within 30 days); declared in the app configuration | Subscriptions declared in the app configuration cannot be lost per shop the way the script-created ones were in October — but a deploy from an outdated configuration file can still remove them. The file lives in the repository, only the pipeline deploys it, a scheduled check compares declared and actual subscriptions per shop and repairs them, and the silence alarm stays. `app/uninstalled` stops all jobs and sends at once and starts the offboarding in 7.10 (today: missing). `shop/redact` starts the 30-day purge deadline (today: alert only) |
| Embedded admin with current App Bridge, no third-party cookies; thin shells are rejected | The admin is built embedded-first (7.11) |
| Network-access declaration for apps on the storefront (deploys rejected without it from 8 December 2026); script tags stop loading 1 March 2027 | The widget ships as a theme app extension; the hosts it talks to are declared |
| An IP allow-list is mandatory for public apps since November 2026: fixed addresses, or the hosting provider's network numbers for serverless platforms | The worker gets fixed egress addresses; the web process is allow-listed by provider network and country. One more reason to keep Shopify API calls in the worker |
| Before approval a public app — also an unlisted one — installs only on development stores (search extracts of shopify.dev and replies by Shopify staff in the forum); developers report about 30 days for a review | A reviewable slice is submitted early (chapter 10); pilots go live on approval. Until then they work on development stores that we create and fill with their catalog |
| Shopify releases an API version every quarter and supports each for at least 12 months; its tooling refuses deploys on unsupported versions (this already blocked a release at the reference shop) | One API version for the whole app, moved forward every quarter; a standing "version and deprecation watch"; upkeep time in every phase |

**Scopes, least first, by phase** (to be verified at build time):

| Phase | Scopes | For |
| --- | --- | --- |
| 1 | Read products, inventory, content and policies; read orders (order data only); app proxy; pixel (`write_pixels`, `read_customer_events`) | Catalog, Brain draft, attribution ledger, bootstrap, consent-aware events |
| 2 | Read and write customers; write discounts; `read_all_orders` | Customer mirror, consent write-back, single-use offers, X-ray |
| 3 | Write products (only if published answers in app-owned metafields need it — to verify); markets and translations; read fulfilments | Published answers on product pages, further markets, the set-up-help play, order status in chat |
| Optional | Write products and publications | Personal Sets — intrusive, therefore an optional module |

**Surfaces**

| Surface | Used for | Replaces today |
| --- | --- | --- |
| Theme app extension — app embed | Loader, widget, attribution stamp, early-parameter script | 6,500 lines hand-copied into one theme |
| Theme app extension — app blocks | "Ask about this product" on product pages, guided-selling flow, product Q&A, newsletter consent block | Theme-specific hooks |
| App Proxy | Signed bootstrap from the shop's own origin, including the logged-in customer id; only pages that need the shop's own origin | Shared secret + origin check |
| A host we control, per shop | Every link in a mail — unsubscribe, deletion request, redirect, offer page. These must work whether the app is installed or not, so they never run through the App Proxy | Routes of the single deployment |
| Web pixel extension | Consent-aware storefront events for the funnel | Ungated widget telemetry |
| Customer account extension | "My advice", preferences, consent, data export and deletion | Widget account screens |
| Admin blocks on customer and order pages | Profile summary and advice history where the merchant already works | — |
| Shopify Flow triggers | "Consultation finished", "customer at risk" for merchants' own automations | — |
| App-owned metafields | Published Q&A and advisor texts on product pages | Merchant namespace `custom.qa` |
| Knowledge base and agent channels | Publishing the Brain outward — a hypothesis: no public interface for writing to Shopify's knowledge base was found; until one is confirmed the outlets are product metafields and the shop's own pages | — |

**Data in:** bulk operations for the first import; webhooks for changes; a nightly reconcile; a silence alarm per shop. All three layers exist today and stay — webhooks are a hint, the reconcile is the truth, and the reconcile runs every re-read order through the same attribution step, so a webhook gap costs time, not revenue figures. Intake acknowledges first: verify the signature over the raw body, store the event, return, process in the worker. Shopify counts a delivery answered after five seconds as failed, and a merchant's ERP can send hundreds of stock updates in minutes; the backpressure gate that today protects one shop's API budget becomes one gate per shop. Reads are retried, mutations never blindly. The webhook inbox is a new store of customer payloads: it keeps them for a stated number of days and is covered by deletion and purge.

**Data out:** one outbox per shop that carries the *target state* (not a list of operations), so retries and reordering are harmless — the pattern of today's `shopify_outbox`.

**Markets.** Money is always an amount plus a currency. A card shows the price and availability of the shopper's market at render time (through the Storefront API with country context, or contextual prices in the sync — decided in the spike). Titles and texts come from Shopify's translations. Codes, value tiers and the ledger keep the order's currency and never add up across currencies. The price guarantees of 5.6 depend on this rule. Phase 1 serves one market and one currency per shop; in other markets the advisor is hidden or shows no prices, and the exit test checks it. DACH alone is two currencies and three VAT regimes, so the second market comes with Phase 3.

### 7.5 The storefront widget, rebuilt

- **Delivery:** a loader of a few kilobytes in the app embed; the panel is loaded on first interaction. Shopify suggests at most 10 KB of compressed script per extension schema; today's widget is about 96 KB. The loader ships with the extension (all shops at once); the panel loads from our host, so a new version can go to a few shops first.
- **Isolation:** Shadow DOM, so chat, cards and consent work in any theme. Two things stay theme-specific: opening the cart drawer and refreshing the cart count go through small adapters per theme family, with the cart page as fallback. Colours and fonts come from the theme's computed styles and can be overridden in the admin.
- **Authentication:** the loader asks the App Proxy for a bootstrap; our server verifies Shopify's signature and returns a token valid for minutes that names shop, session and — when Shopify vouches for it — the customer. The chat then streams directly from our API. No secret ever sits in a theme. Community reports say the proxy's customer id is sometimes empty with new customer accounts; the proof-strength model of today ("token beats shop claim", one-time codes, never a session id from a URL) stays for that reason.
- **Abuse and metering:** the proxy signature proves that a request came through Shopify, not that a person sent it — any script can call the shop's own URL. Bootstrap tokens are therefore rate-limited by the client address Shopify forwards (to confirm in the spike) and by network; each session has a cap on turns and tokens; unusual patterns get a challenge or a block. A conversation counts against the merchant's allowance only when a shopper sent a message and got an answer, and never when it is test traffic or flagged as automated. The merchant and we are warned before a shop's daily safety cap; at the cap the advisor pauses and the widget shows the contact form, as at 120 % of the allowance (chapter 8.1) — the quality of an answer is not reduced.
- **Protocol:** versioned, additive-only, with capability negotiation (`features[]`) and a version signal in every request — the lesson of supporting a widget we could not deploy. From now on we can deploy it; behaviour changes still roll out per shop through flags in the bootstrap response.
- **Accessibility:** focus trap, live regions, keyboard operation, contrast — WCAG 2.1 AA. The German accessibility law (BFSG) applies to online shops since June 2025 (micro-enterprises are exempt); a widget that leads to a purchase is at risk, and the first warning letters are reported.
- **Consent:** telemetry and the cart stamp follow Shopify's Customer Privacy API. Today's telemetry is not consent-gated — an open legal question that must not be inherited.
- **Never break the shop:** every failure of our service leaves the storefront untouched; the loader has a kill switch per shop.
- **Test mode from the first day:** a merchant (and we) can use the advisor, flows and offers on the live theme with traffic flagged as test and excluded from every figure. The reference system has no such flag; test traces before a launch had to be removed with a dedicated deletion script.
- **Looks are settings:** six feedback rounds in ten days on the Konfigurator were almost entirely visual. Colours, seals, images and texts are merchant-editable, never code.
- **Tests:** a contract mock plus headless-browser checks in CI. The earlier suite of 242 checks was never committed to a repository; it is rebuilt as part of the definition of done.

### 7.6 The AI layer

**Prompt in four layers, ordered for caching**

| Layer | Content | Changes | Cached |
| --- | --- | --- | --- |
| 1 Platform core + tools | Sales behaviour, card contract, legal rules, tool definitions | With our releases | Shared across all shops with the same tool list |
| 2 Vertical pack | Need taxonomy, question strategy, safety notes | Rarely | Shared per vertical |
| 3 Merchant Brain | Facts, tone, advice rules, published answers, team instructions | When the merchant publishes | Per shop |
| 4 Session | Customer profile, page, cart, retrieved products, conversation | Every turn | Rolling |

The order is the cost model: layers 1 and 2 are identical for many shops. Each layer is byte-stable and pinned by a snapshot test, as the single prompt is today. English and German are no longer two copies of one prompt: the core is written once and the model answers in the shopper's language. The sharing holds only under conditions that must be designed in:

- one fixed, sorted tool list (per pack, if packs change tool schemas) — features are switched by withholding tools placed after the cache marker, never by changing the list;
- one model per conversation — caches are per model, so a turn routed to the small model cannot read the advisor model's cache, and routing and caching must be measured together;
- one provider workspace for the storefront;
- enough traffic to refresh the cache, whose lifetime is five minutes (one hour at twice the write price). With few shops, and for each small shop's own layer, most conversations start cold;
- per-turn content (retrieved products, page context) lives in layer 4. Today it sits inside the system prompt, which is why the reference system writes the cache again on every turn.

**Retrieval.** Catalog rows, full-text index and vectors live in Postgres (pgvector): hybrid search (keywords + meaning) with structured filters for price, availability and attributes, per shop. Exact vector search per shop avoids the known weakness of a shared approximate index, which finds the nearest rows of all shops and filters afterwards. How far exact search carries is benchmarked in Phase 0 on the reference catalog at one, ten and twenty times its size; beyond that, shorter vectors or a partition per large shop. German full-text needs a language configuration per shop and handles compound words and article numbers poorly, so trigram matching is added for those. Each product gets an "advisor document" that describes needs and uses, not specifications — the reference system's best retrieval lesson — generated by the small model and re-embedded only when its hash changes. A per-shop set of test questions measures retrieval before and after every change; none exists today.

**Guardrails in tools, not in prose.** Cards only from explicit tool calls plus a server check against the live catalog; no silent variant downgrade; business rules inside the tools; cart links built by the server; tool results sanitised before replay; tools withheld (not merely discouraged) when a state forbids them.

**Models by role, not by name.** Advisor, small helper, writer, analyst, strategist. The mapping is central configuration with provider fallbacks; a new model is trialled in shadow on the evaluation set before any shop gets it. Offline work (profiles, analysis, overnight drafts) uses the batch interface at half price.

**Metering and budgets.** Every call writes shop, feature, model, tokens (including cache reads and writes), price **frozen at write time**, and latency. Budgets exist per shop and feature with soft and hard thresholds. Storefront and back office use separate provider accounts or workspaces with their own limits, so an experiment in the back office can never silence a shop. An alarm fires on the first refused provider call and on the spend rate, and one named person owns the account-level limits — on 24 November 2026 nothing of this existed.

**Evaluation and releases.** Three levels of checks: deterministic ones (card contract, price equality, link validity) on every conversation; a golden conversation set per pack and per shop, judged against a rubric; the rehearsal from onboarding as a regression suite. The platform core is versioned: a new version goes to a few canary shops first, each shop can be pinned and rolled back, the golden sets run on a sample of shops per release, and a failing shop stays on the old version. The same machinery runs the improvement loop's before/after measurements — statistics in code, the model only comments. Evaluation runs cost money (chapter 8.4) and are budgeted like any other feature.

**Residency.** The provider's own API offers only "US" or "global" processing; EU-only inference currently means going through a cloud platform's EU region. The AI layer therefore hides the provider behind one interface. A second route means a second cache, quota, model list and evaluation run — so if the EU route passes the Phase-0 spike (which models, prompt caching, batch, price), one route for all shops is the simpler design, and the price difference is then a number in chapter 8.3. Decision D5 is needed in Phase 0, because the data-processing agreement must name where AI processing happens. The embedding model (today a US service, and part of every chat turn) is chosen with the same rule.

### 7.7 Jobs instead of crons

Today twelve scheduled functions with a 300-second limit do everything heavy, some driven by an open browser tab. The replacement:

- **A queue in Postgres**, consumed by the long-running worker. Enqueueing happens in the same transaction as the change that causes it, so nothing is lost between "saved" and "queued".
- **Per-shop fairness and limits:** the queue gives every shop a fair share, so one shop's 200,000-order import does not delay another shop's mail; Shopify's rate limit is tracked per shop. Fairness divides a ceiling without raising it: in Black Week every shop peaks at once, and the mail provider's quota, the AI provider's limits and the database are shared (capacity register, 7.11).
- **Steps with checkpoints:** imports and generations resume where they stopped, and every external effect has an idempotency key. The existing designs carry over — atomic claim for personal mail, batch row as anchor for bulk, order row before print submission. Personal mail additionally gets a provider idempotency key derived from the recipient row and its claim: it has none today, so a function that dies between the provider's accept and the send record returns the mail to review, and a second approval would send it twice.
- **Schedules per shop**, spread over the night by hash, in the shop's time zone.
- **A view of jobs that failed for good** ("dead letters") in the ops console, and a health page per shop the merchant can see: sync lag, last webhook, sending reputation, budget.
- **Machine-facing routes are never challenged:** bot and firewall rules exempt mail pictures, redirects, unsubscribe links and webhooks, and a platform test checks it. (A spend pause at the reference system's host would have taken down unsubscribe links, pictures, webhooks, chat and sending at once.)

Alternative: a hosted durable-workflow service. Less to operate, but another processor of customer data outside the EU by default; revisit if the worker becomes a burden.

### 7.8 Messaging

- **Routes.** *Platform sending* delivers every personal mail from the merchant's own authenticated subdomain. Transactional mail (double opt-in, sign-in codes, summaries, hand-over to the merchant's team) goes out from a platform domain in Phase 1 and from the merchant's subdomain once it has been set up (Phase 2). The *Klaviyo route* carries segments, events and profile properties to the merchant's Klaviyo, whose flows send. Personal mails are not sent through Klaviyo in the first versions: the Desk's guarantees (exactly-once, mandatory blocks, codes minted at send) would not hold there.
- **Consent evidence import.** In a shop that already uses an e-mail tool, the proof of double opt-in lives in that tool. At onboarding we read method, timestamp and opt-in status from Shopify and from the merchant's e-mail tool; the jurisdiction policy says which imported evidence counts, and the merchant attests it. Unsubscribes travel both ways between our system, Shopify and the e-mail tool. Without this step the closed defaults would block most of a new shop's list.
- **Domain onboarding as a wizard:** create the domain through the provider's API; show the records for signing, return path and DMARC; detect a return-path host that another tool already uses; propose a sending subdomain and say why the main domain is not offered; poll, send a test mail, display the authentication result. Today this is dashboard + DNS + environment variable + redeploy. For the merchant the target is 20–30 minutes at the DNS host plus waiting.
- **Replies.** Personal mails invite an answer. In Phase 2 the reply address is the merchant's own mailbox, so the Desk does not see replies; inbound handling with reply drafts comes later (chapter 6).
- **Reputation isolation:** marketing mail only from the merchant's own subdomain with DMARC; tracking links and images served from that subdomain too; transactional and marketing mail on separate provider accounts or sub-accounts; one send queue per provider account with a fair share per shop. A subdomain separates domain reputation, not the provider account — so pause rules matter. At the volumes of small shops they use counts, not rates (for example two complaints or five hard bounces in 30 days), plus the unsubscribe rate, complaint feeds where a mailbox provider offers them and postmaster data where volume allows. One named person owns the runbook for a provider warning or suspension.
- **The gate chain is one function:** master approval → consent read fresh → double opt-in proof where required → suppression → frequency cap; checked at audience refresh, at draft, at approval and at send. Jurisdiction becomes a policy per shop with closed defaults.
- **Rendering:** one or two base designs driven by brand tokens read from the shop's theme; deterministic blocks (products, coupon, unsubscribe, imprint, deletion link) outside editable prose; size budget, Outlook lint and mail-client rendering tests in CI.
- **Legal approvals become attestations:** instead of `CAMPAIGN_SENDS_APPROVED=true` in an environment file, a named person confirms a specific text version on a date. No attestation, no send.

### 7.9 Measurement

- **The ledger** carries over: opaque token per session and source, cart attribute, order webhooks, three honestly named attribution tiers, window anchored at the *last* consultation, unresolved markers counted, a monotonic refund ladder, a parser that cannot read personal data. New: discount codes are read from every order — from the webhook and again in the nightly reconcile — instead of polling the newest 100 codes; amounts are stored net and gross, each with its currency. Open from today: no test order has yet confirmed that the cart attribute survives the checkout link, and accelerated checkout buttons may not carry cart attributes at all; Phase 0 runs that test and plans a line-item fallback.
- **Control groups, sized honestly.** A control group (holdout) is the only way to separate "the advisor earned this" from "this customer would have bought anyway". But a small standing holdout cannot reach a verdict at the traffic of the target shops:

  | Holdout share | Effect to detect on the shop's conversion | Visitors needed | Months at 20,000 / 50,000 / 150,000 visits a month |
  | --- | --- | --- | --- |
  | 5 % | +5 % | ≈ 3.2 million | 162 / 65 / 22 |
  | 5 % | +10 % | ≈ 0.8 million | 41 / 16 / 5 |
  | 5 % | +20 % | ≈ 0.2 million | 10 / 4 / 1 |
  | 20 % | +10 % | ≈ 245,000 | 12 / 5 / 2 |
  | 50 % | +10 % | ≈ 161,000 | 8 / 3 / 1 |
  | 50 % | +20 % | ≈ 42,000 | 2 / 1 / under 1 |

  (Base conversion 2.0 %; at the 1.5 % used in chapter 8.4 every row needs about a third more visitors. Usual test settings: 5 % error, 80 % power. The advisor talks to a small share of visitors, so +5 % on the whole shop's conversion is already a strong effect.) The design follows from the table:

  1. **Per shop, a time-boxed test instead of a standing small holdout:** a large split (20–50 %) for a fixed period, when the merchant chooses to run it. By the table a +10 % effect needs three to five months at 50,000 visits a month and eight to twelve at 20,000; it is a matter of weeks only at about 150,000 visits, or for a +20 % effect from 50,000 visits. Before it starts, the product shows the expected time to a verdict from the shop's own traffic.
  2. **Across shops, a pooled comparison:** shops that opt in keep a small standing holdout (default 5 %); the pooled result per vertical is the main evidence, shown with its interval. It needs decision D13 and enough shops.
  3. **For outreach, a holdout per play:** a share of each audience (10–50 %, larger for small audiences) is not contacted, and the comparison accumulates slowly. With a 10 % holdout, telling a 3 % order rate from 4.5 % needs an audience of about 11,800 (about 10,600 mailed, 1,200 held out); with 50 %, about 5,000 (2,500 mailed). Even if a shop's whole mail allowance went into one play, that is about 27 and 6 months on Grow (400 mails a month), 7 and 2 months on Scale (1,500), and about nine and two years on Start (100). Per shop, a play holdout reaches a verdict within a year only on Scale, or on Grow with a 50 % holdout; for the others the pooled comparison is the route.
  4. **Otherwise the report says what it is:** association by named attribution tier, with "no verdict yet" in plain words.

  Stable assignment of a visitor who never opens the widget needs storage in the browser — a consent question for the lawyer. An anonymous experiment id is stamped on carts in both groups, consent permitting, and the comparison counts everyone assigned to a group, whether or not they used the advisor (intention-to-treat).
- **A billable definition, for later:** direct and assisted attribution tiers only, consulted lines only, net of tax, shipping and refunds, a window in which the fee is taken back when an order is refunded, a cap and a per-order export.
- **Metric registry:** stable keys, one snapshot structure for every AI consumer, change annotations as data (platform changelog + per-shop change log) instead of source code.

### 7.10 Privacy, security, compliance

- **Roles.** The merchant is the controller, we are the processor. A data-processing agreement (accepted at install, before the first customer import), technical measures, a sub-processor list that names the region of each, and a template impact assessment are part of the product — the reference shop still lacks its processor register, and every prospect's lawyer will ask.
- **Identity.** Shop staff sign in through Shopify: the session token proves user and shop, an online access token gives name and e-mail for the audit log. That removes passwords, a second factor and account recovery from the build, and replaces today's single shared admin password with named users. This identity is per shop. Three cases need more: our own ops console (staff accounts at our identity provider with a second factor, from Phase 1); agency and multi-shop users (accounts of our own, passwordless, when the agency console ships); and the merchant after uninstall (a signed, time-limited export link).
- **Deletion and export** keep their single write paths: one function erases a person (tombstone, Shopify side queued), one applies consent changes (state, event, suppression and outbox in one transaction). A new third one purges a shop.
- **Offboarding.** At uninstall all sends and jobs stop and the data becomes read-only. The owner gets a signed export link: consent ledger, double-opt-in proofs, customers, conversations — the ledger is the merchant's legal evidence and must not simply vanish. After a grace period fixed in the data-processing agreement and inside Shopify's 30-day deadline, the shop is purged; before purging we check that the app was not reinstalled. What remains is a shop tombstone without personal data (trial used, billing ids). Whether hashed suppression entries may be kept for a reinstall is a question for the lawyer.
- **Data minimisation rules that carry over:** no e-mail addresses, order totals or raw transcripts to the model where a summary suffices; the attribution parser never touches personal fields; admin previews are inert.
- **AI Act.** Disclosure that the shopper talks to an AI, and marking of AI-generated images, are platform behaviour (the transparency duties apply since 2 August 2026, and a new product has no grace period), not merchant options. Whether an AI-drafted, human-approved mail must be marked is a question for the lawyer's starter kit.
- **Secrets and tokens** encrypted per shop — each shop's key is itself encrypted with a master key — with key identifiers, so keys can be rotated. Every purpose has its own signing secret and none falls back to another. Three design rules follow from today's system: a key that the storefront holds is public by nature and is never the only protection of a route; the credential for Shopify's Admin API is never also a signing key; every encryption key has an identifier, and no key is derived from another.
- **Audit and incidents.** An audit log for every change that affects customers; it must be able to answer "was this used, and for which shops?" for any identity or isolation flaw — both sign-in flaws of 3 October 2026 needed such a query. As processor we must tell each affected merchant without undue delay, so that the merchant can meet its own 72-hour duty. The written incident process and alarms that reach a person therefore exist from the first live pilot, not from the public listing.
- **Region and restore.** An automated check asserts the region of every store and process. Backups have a stated recovery point and recovery time and a deletion horizon; restore is rehearsed; after a restore, deletions, purges and unsubscribes newer than the backup are replayed from the tombstones and the consent log; a single shop can be restored without touching the others.
- **Before the public listing:** an external penetration test. Certification (ISO 27001 / SOC 2) only when enterprise deals ask for it.

### 7.11 The admin

- **Embedded-first**, bilingual (German and English) from day one. Standard screens follow Shopify's design system so the app can qualify for the "Built for Shopify" badge; the specialised workspaces — Desk, transcript view, Brain editor — are our own components. The interaction design of the current dashboard carries over: one screen per request, state in the URL, toolbars that never disappear, explanations behind an info tip, the keyboard-driven Desk. Whether the keyboard-driven Desk works inside Shopify's admin frame is a spike item (decision D7).
- **An ops console for us:** tenants, health, budgets, feature flags, dead letters, impersonation with audit. It is the tool that makes onboarding and support possible without database access; in Phase 1 it may be scripts plus one page.
- **A capacity register** in the ops console: every limit that all shops share (mail quota and rate, AI rate and spend limits, database compute, hosting spend cap), with current headroom, alarm threshold and owner. Before the reference shop's Black Week 2026 this was a manual round through six vendor consoles.
- **A version and deprecation watch:** the Shopify API version in use, its end date, announced platform deadlines.

### 7.12 Stack

| Concern | Proposal | Why | Alternative |
| --- | --- | --- | --- |
| Language | TypeScript everywhere, strict | Team knowledge; cores portable | — |
| Web | Next.js on Vercel (Frankfurt) or Shopify's React Router template | Known platform; to be settled in the Phase-0 spike because Shopify's tooling targets the latter | Single container platform for both processes |
| Worker | Long-running Node process on a container host in Frankfurt | No 300-second limit, fixed egress address | Hosted workflow service |
| Database | Managed Postgres in the EU with pgvector; row-level security | One system of record, transactional queue, vectors next to data | Dedicated database per large tenant |
| Queue | Postgres-based | Transactional enqueue, nothing extra to run | Managed queue when volume demands |
| AI | Provider interface over the current model family, one region policy | 7.6 | — |
| Mail | One provider with EU region, multi-domain API, batch idempotency, inbound | EU region, batch idempotency and inbound are in use today; domains are still created by hand in the provider's dashboard | Second provider behind the same interface |
| Tests | Unit tests on cores, tests against a real database seeded with two shops (isolation, the SQL layer), contract tests for the widget, evaluation sets — run by a CI pipeline from the first commit | Today only the pure cores are tested and nothing runs automatically | — |
| Delivery | Migrations run automatically and forward-only — add the new column first, remove the old one a release later; a staging app and store | Today: by hand before each deploy | — |

**Operations — the services today's system uses and the table above does not show.** Each needs a home, a failure mode and a place in the shop purge:

- *Logs, metrics, traces and error tracking:* an EU vendor, every event tagged with the shop, no personal data in logs. Error tracking is a sub-processor that sees every shop's errors.
- *Rate-limit counters and the per-shop Shopify throttle:* in Postgres or a named store. Today they sit in a key-value service whose outage makes every chat message fail; in the new system the limiter fails open for the storefront.
- *Object storage:* in the EU, keys prefixed by shop. Pictures referenced by sent mails must stay reachable for years; uploads are never swept today.
- *Embeddings for the shopper's question:* an external call inside every chat turn — needs a timeout and a keyword-only fallback.
- *Fixed platform costs* for all of this are listed in chapter 8.4.

### 7.13 What is ported and what is rewritten

**Ported, in three groups.** About 185 of the 225 pure cores do not name the client — but only about 55–70 are also free of German text, euro or Berlin constants, the client's code prefixes and fitness vocabulary. Those port unchanged, with their tests: retention options, Shopify retry, throttle and backpressure planners, the bulk-import core, statistics for effect measurement. About 115–130 port after their texts move to message catalogs and their constants become per-shop parameters; their tests assert the German texts and are rewritten with them: consent resolver, gate chains, audience specification, discount placeholder swap and mismatch detection, mail size and Outlook lints, the price-law checks. About 40 name the client and need their content extracted first.

**Redesigned, with the old tests as specification:** order attribution (code prefixes, the cart attribute key), the facts, signal and repurchase cores (euro thresholds measured for one shop, sums without a currency), and the erasure plan (a map of this schema's tables).

**Content to extract first:** the system prompt core, the Konfigurator vocabulary, consent copy, product rules that match by product name — these mix platform logic with the client's content.

**Rewritten around the same ideas:** every store (tenant scope — and this is where the risk sits: many edge cases live in the untested TypeScript stores, not in the cores), prompt assembly (layers), retrieval (database instead of two JSON blobs of about 35 MB together held in memory), jobs, the widget, the admin, mail rendering (brand tokens instead of five hard-coded imprint blocks), configuration (data instead of 153 environment variables).

**Not carried over:** the legacy 1:1 mail path and its code prefix, three generations of offer logic, the first template format, per-instance caches, browser-driven step loops.

## 8. Pricing and economics

Every figure in this chapter is a planning value. The costs are a model, not measurements (Appendix B); the first task of Phase 0 is to replace them with the reference shop's recorded numbers (decision D9). The model itself is archived with the plan and can be re-run (Appendix A).

### 8.1 Pricing principles

1. **Price by shop size, not by reply.** The market's per-conversation meters cause the unexpected bills merchants complain about. Plans follow the number of customers and the expected consultations a month. A merchant who never had an advisor cannot know the second number, so the product estimates it at install from the shop's sessions.
2. **Allowances, not overages.** Each plan includes a conversation and an AI-mail allowance. At 80 % the merchant is told. At 100 % the advisor stops opening conversations on its own and the merchant is offered a top-up — or has approved in advance that top-ups are added automatically up to a monthly cap. At 120 % without a top-up the advisor pauses and the widget shows the contact form. The quality of an answer is never reduced to save cost, and nothing is billed that was not approved. The allowance sizes in 8.2 are placeholders until the reference shop's conversations per 1,000 sessions are known.
3. **No share of "influenced" revenue.** The attribution chapter of the reference system is honest that its number is association, not proof. A fee on it would poison the trust the Proof module is built to create. A success component can come later, on the narrow definition in chapter 7.9, once control groups have run.
4. **The whole loop in the core plan.** The gap in the market is the combination. Selling the advisor alone puts the product next to a free Shopify feature.
5. **Free insight before payment.** The Customer X-ray costs cents per shop and is the strongest sales argument. The rehearsal does not cost cents — about €5–10 per shop in model calls — so the Free plan gets the X-ray and a short rehearsal (for example ten conversations), and the full rehearsal belongs to the trial.

### 8.2 Plans (planning values, monthly, before VAT)

| | **Free** | **Start** | **Grow** | **Scale** | **Enterprise** |
| --- | --- | --- | --- | --- | --- |
| Price | €0 | **€149** | **€449** | **€990** | from €2,000 |
| Meant for | Evaluation | €100k–500k revenue — below the ideal customer of 5.2, self-service only | €500k–3M (realistic from about €1M, see 8.7) | €3M–15M | Plus, multi-brand |
| Customer profiles | X-ray only | up to 10,000 | up to 50,000 | up to 250,000 | by agreement |
| Advisor conversations / month | Playground, not live | 300 | 1,000 | 3,000 | by agreement |
| AI personal mails / month | — | 100 | 400 | 1,500 | by agreement |
| Advisor, Brain, memory | Brain draft + short rehearsal | ✓ | ✓ | ✓ | ✓ |
| Customers, measured lifecycle | X-ray | ✓ | ✓ | ✓ | ✓ |
| Desk and plays | — | 1 play (consultation follow-up) | all plays | all plays + sampled autopilot (Phase 4) | ✓ |
| Campaigns, single-use offers, Klaviyo route | — | — | ✓ | ✓ | ✓ |
| Guided-selling flows | — | 1 | 5 | unlimited | ✓ |
| Proof | — | ledger with the pay-back figure of 8.7; takes part in the pooled comparison | + monthly report, time-boxed tests | + improvement loop | ✓ |
| Shops / seats | 1 / 1 | 1 / 2 | 1 / 5 | 3 / 15 | by agreement |
| Letters (Phase 4) | — | — | add-on | add-on | ✓ |
| Support | Docs | E-mail | E-mail, onboarding call | Priority, named contact | SLA |
| Dedicated database (by agreement, set up when a tenant needs it — chapter 7.3) · EU-only AI processing (Phase 4, if D5 keeps it an option) | — | — | — | option | ✓ |

Everything in the table exists at the public launch (Phase 3) unless marked; pilots get what exists in their phase. Annual payment: two months free. Trial: Grow with the advisor live, capped at 150 conversations — 14 days cannot show outreach or proof (a sending domain alone needs days), so the trial is 30 days or runs until the first approved mails have gone out (to settle with D11).

What the mail allowance means in working time: at 30 seconds a mail the Grow allowance is about ten minutes a working day and the Scale allowance about 35 minutes. At today's only figure — an estimate of 200 mails per operator-day — they would be about 45 minutes and almost three hours. The time per approval is therefore a number to measure in Phase 0 and at both pilots.

**Add-ons**

| Add-on | Price | Note |
| --- | --- | --- |
| Conversation top-up | €40 per 250 (€0.16 each) | About the level of the cheapest per-conversation vendors and four to six times below per-resolution prices. At the planning cost the top-up leaves 38 % before Shopify's share and about 20 % after it, and a long consultation can cost more than €0.16 — the price is set from measured cost. Start plus three top-ups (1,050 conversations, €269) is cheaper than Grow: limit top-ups per plan |
| Outreach top-up | €75 per 250 AI mails (€0.30 each) | Counted per approved and sent mail, not per draft |
| Letters | cost + about 30 % (≈ €1.40 today, ≈ €1.65 from 2027) | A postage increase for 2027 is announced. Once Shopify's 15 % + 2.9 % apply, a 30 % mark-up leaves about 5 %; break-even is 22 %. Then either 45–50 %, or ask Shopify whether postage may be passed through outside its billing |
| Set-up done with you | €990 once | Brain set-up including the Einarbeitung, rehearsal review, sending domain; waived on annual Grow and above |
| Extra shop | 50 % of the plan price | Same organisation. Shopify bills each shop separately, so this is a discounted plan per shop |

**Agencies.** The proposal: agencies run the Desk for their clients and keep their retainer — the product is their tool, not their replacement. They earn 20 % of the subscription for the first 24 months of each shop they bring (€90 a month on Grow — small next to a retainer, so the real offer is the tool, a view across their shops and seats for their staff). No agency has been asked yet; three interviews in Phase 0 come before anything is built for them (decision D18).

**How the plans sit in the market.** A shop with 1,000 conversations a month pays competitors roughly $240–1,200 for chat alone; a shop with 10,000–50,000 profiles pays Klaviyo about $150–720 a month for e-mail (Klaviyo's revenue per customer across all products, including SMS and enterprise, is about $600); a retention agency is reported at $3,000–10,000. Grow at €449 covers the advisor, the customer platform and reviewed outreach. The research recommends €299 and €799 as anchor prices and warns that €99 is a volume product that needs 842 customers per €1M. The plans here sit 24–50 % above those anchors (€449 against €299, €990 against €799) because they include usage others meter separately. The research attaches a condition: a suite at this price sells only if it **replaces** tools, not if it is added to them. This plan sells next to Klaviyo, so the money must come from the AI-chat line and the labour budget — or be new spend that the product earns back (8.7); an agency budget is not counted on, because under the proposal above agencies keep their retainer (decision D18). That is unproven and is **the first thing the price test with the two prospects must show** (chapter 13).

### 8.3 What a unit costs us

All values are model estimates built on list prices. Only the size of the prompt is estimated from the code (today about 12,000–15,000 tokens per model call; the model uses 18,000); turns per conversation, model calls per turn and output length are assumptions — **not measured usage**. The reference system records every AI call (`ai_usage`, 25 call sites) and shows cost per consultation on its KPI screen; reading those values replaces this table (decision D9). The recorded usage misses aborted streams, so it is a lower bound. Exchange rate as in the repository: 1 USD = 0.92 EUR.

| Unit | Estimate | Assumption |
| --- | --- | --- |
| Average advisor conversation (4 customer turns), **new prompt design** | €0.06 warm, €0.09–0.10 cold | Sonnet-class model, 18k-token prefix written to the cache once per conversation, 1.8 model calls per turn |
| The same conversation with **today's design** | about €0.2 (model: €0.21–0.26 for a prefix of 13,000–18,000 tokens; bottom-up estimate of the code review: €0.11–0.18) | The current system writes the system part of the prompt to the cache again on every turn, because the retrieved products sit inside it |
| Long consultation (8 turns), new design | €0.13–0.22 | same, more output |
| Simple question routed to the small model | < €0.01 | Haiku-class model at current list price |
| Personal mail draft | €0.01–0.02 | one writer call, including regenerations; half that through the batch interface |
| Purchase profile per customer | < €0.001 | small model; 100,000 customers ≈ €40 once. Today this runs on the Sonnet-class model at about $0.01–0.02 each; whether the small model is good enough is to be tested in Phase 2 |
| Full customer profile | €0.01–0.03 | Sonnet-class, batch. Today it runs on the largest model at about $0.10 |
| Conversation analysis | < €0.001 | small model |
| Catalog understanding per 1,000 products | ≈ €0.40 | small model, only changed products afterwards |
| Monthly strategist report | ≈ €0.45 (counted at €1.00 in the plan model) | largest model, one run |
| Evaluation run (50 test conversations); onboarding rehearsal | ≈ €3–5; ≈ €5–10 | at the conversation estimate, plus grading |
| E-mail delivery | €0.10–1.80 per 1,000 | provider list prices |
| Letter | ≈ €1.06 assumed; ≈ €1.26 from 2027 | a default in the code — take the real price from the print provider's invoices; postage €0.95, announced to rise about 21 % |

How sensitive the conversation cost is (new design, warm cache): 4 turns €0.06 · 6 turns €0.10 · 8 turns €0.13 · 4 turns with twice the output per call €0.09. The model contains no thinking tokens; the chat thinks between tool calls today and thinking is billed as output, so the output side is on the low side.

Three observations.

- **The advisor conversation is the cost that matters** — at the planning value it is 60–70 % of a shop's cost. **Planning value: €0.10 per conversation, target €0.06.** The planning value already assumes the new prompt design; today's design costs about twice as much.
- **What the levers are worth.** The prefix shared across shops saves about €0.02 per conversation. A small shop's own prompt layer is cold at the start of most conversations (a Start shop has about ten conversations a day; the cache lives five minutes), so for Start and Grow the €0.06 target depends on routing whole simple conversations to the small model and on compact history instead of full replay.
- **Background work can become almost free** — if quality holds. On the current small model a purchase-profile back-fill for 18,000 people is modelled at under €10, against $200–350 on the model used today. Separately, the current small model's list price is a tenth of the older small model the reference system still uses for bulk work.

### 8.4 Margin per plan

Cost of goods sold = AI + delivery + the shop's share of database and hosting.

| Plan | Price | €0.10 per conversation, full allowance | €0.10, 60 % use | €0.06, full allowance | €0.06, 60 % use |
| --- | --- | --- | --- | --- | --- |
| Start | €149 | €46 → 69 % | €32 → 79 % | €34 → 77 % | €25 → 83 % |
| Grow | €449 | €150 → 67 % | €100 → 78 % | €110 → 76 % | €76 → 83 % |
| Scale | €990 | €463 → 53 % | €304 → 69 % | €343 → 65 % | €232 → 77 % |

If a conversation costs more than planned, full-allowance margins fall to:

| Cost per conversation | Start | Grow | Scale |
| --- | --- | --- | --- |
| €0.14 | 61 % | 58 % | 41 % |
| €0.18 | 53 % | 49 % | 29 % |
| €0.23 | 43 % | 38 % | 14 % |
| €0.30 | 29 % | 22 % | −7 % |

Reading:

- At the planning value and full use the margin is 53–69 %. **This is not a worst case and not today's cost**: with the reference system's present prompt design the second table applies, somewhere between the €0.18 and €0.23 rows. The measured cost (D9) decides which table is true, and the prompt redesign of chapter 7.6 is what moves the product from the second table to the first.
- The planning case (€0.10, 60 % use) gives 69–79 %; around 80 % needs the €0.06 target. The 60 % use is an assumption with no data behind it.
- Scale is the plan to watch: its conversation allowance is the largest cost line, and it is where routing and caching pay first.
- With the research's assumptions (2 % of sessions start a conversation, 1.5 % of sessions order), a shop with an average order of €150–200 uses up the Grow allowance at about €1.4–1.8M revenue and the Scale allowance at about €4–5.4M; at an average order of €500 the Grow allowance holds across its band and the Scale allowance up to about €13.5M.

**Not in these tables:**

- *Evaluation runs:* one run a week would cost about €13–22 per shop a month — as much as a Start shop's whole chat cost — which is why chapter 7.6 runs them on a sample of shops per release, not on every shop.
- *Rehearsal, trial and Free installs:* about €5–10 per rehearsing shop, up to €15 per trial, paying or not.
- *The agency share* (20 % of the price for 24 months) and the annual discount.
- *A full profile on today's largest model* instead of the Sonnet-class model: margins at full use would be 62 / 59 / 45 %.
- *Fixed platform costs:* hosting for web and worker, managed Postgres, monitoring and error tracking, the mail provider's plan, object storage — a few hundred euros a month at pilot scale (an estimate; no quotes yet). *One-off costs:* the lawyer's starter kit, the penetration test before the listing, liability insurance — not priced here.
- Support, payment fees, Shopify's share (8.5) and development.

Guardrails that protect the margin are product features, not afterthoughts: a cost ledger per shop with budgets per feature; separate provider accounts for the storefront advisor and for back-office work (on 24 November 2026 the reference system's single account reached its monthly spend limit, and that limit is shared with the storefront chat); abuse protection on the public chat path and a daily safety cap per shop (chapter 7.5).

### 8.5 What Shopify takes

- As far as the extracts show, **every public app — listed or not — must charge through Shopify's billing**: subscription, top-ups and set-up fee. Shopify keeps **0 % of the first US$1 million of lifetime gross app revenue and 15 % above it**, plus a **2.9 % processing fee on all charges** from the first euro. The share is calculated on gross charges; refunds are not deducted. Open: the currency of billing and payout.
- Consequence for the pilots: before the app is approved there is no Shopify billing. The proposal is a services contract for set-up and for writing the vertical pack until go-live, then Shopify billing with the pilot discount — to be confirmed with Partner Support (decision D3).
- Shopify introduced a new billing model ("Shopify App Pricing") in May 2026 that supports subscription, usage, or both; it is described as the successor of the older Billing API, whose capped usage charge (a cap the merchant approves per 30 days) is exactly the top-up mechanism above. The mechanism is chosen in the Phase-0 spike against four test cases: a euro price (one interface charges in the merchant's billing currency, the other shows US-dollar prices as estimates); an annual plan with a top-up (annual subscriptions cannot carry usage charges, so top-ups there need one-time charges); the second shop of an organisation (Shopify bills each shop separately); the pilot discount. Trial use is recorded per shop on our side and survives a reinstall. The allowance ledger stays on our side either way.

### 8.6 Three scenarios for month 36

The customer counts and the revenue per shop are the research's assumptions — at its own price points of €99–1,999, for a team of two to four people — not a funnel forecast and not derived from the plans in 8.2. The two prospects are the only real demand signal so far. Month 0 is the start of Phase 0.

| | Conservative | Base | Ambitious |
| --- | --- | --- | --- |
| Paying shops | 60 | 180 | 450 |
| Average revenue per shop / month | €300 | €450 | €600 |
| Monthly recurring revenue | €18,000 | €81,000 | €270,000 |
| Annual recurring revenue | €216,000 | €972,000 | €3.24M |
| Gross profit at 70 % | ≈ €151,000 | ≈ €680,000 | ≈ €2.27M |
| Lifetime revenue passes US$1M | not within 36 months | about month 35 | about month 25 |
| After Shopify (2.9 % always; 15 % more once US$1M is passed) | ≈ €145,000 | ≈ €506,000 | ≈ €1.69M |
| Net new shops per month in year 3 | 3 | 9 | 24 |
| Gross new shops per month at 3–5 % monthly churn | 4–5 | 13–15 | 33–39 |

How to read it:

- **Price mix.** 50 % Start, 35 % Grow, 12 % Scale and 3 % Enterprise at €2,000 give about €410 per shop — before the annual discount, pilot and founding prices, the 50 % rate for extra shops and the agency share. The mix is an assumption and is richer than the research's DACH revenue bands (63 / 25 / 10 / 2 % would give about €345). €1M of annual recurring revenue needs about 186 shops on Grow.
- **The agency share is in none of these figures.** For a shop an agency brings, it takes a further 20 points of the price for 24 months.
- **The calendar does not match the research's milestones.** They assume 8 / 20 / 40 paying shops after twelve months; with the roadmap of chapter 10 the public launch is around month 12–14. Only the conservative start is realistic, and the base case then needs faster growth in years 2 and 3 than the table shows.
- **What the scenarios say about the build.** The conservative case is a good freelance income, not a company. The base case carries about five people (about €506,000 after Shopify, assuming about €100,000 per person) and cannot be reached by one person: its year 3 needs about 110 net new shops. Both the base and the ambitious case need **onboarding without the founder** — onboarding done personally caps a small team at 25–50 new shops a year. That is why chapter 5.5 is part of the product and not a later polish.
- **Assumptions still open:** churn (vendor blogs put Shopify apps at 3–5 % of customers a month — weakly sourced; a product that holds the merchant's customer knowledge should do better, but that must be shown), trial-to-paid conversion (25–35 % in the same sources), and acquisition cost through agencies.

### 8.7 What the merchant must get back

The plans are justified above by what competitors charge. The merchant asks a different question: does it pay for itself? At a gross margin of 30 %:

| Plan | Fee | Extra revenue needed per month | As a share of the shop's revenue, low → high end of the band | Extra orders at an average order of €150 / €300 / €500 |
| --- | --- | --- | --- | --- |
| Start | €149 | ≈ €500 | 6.0 % → 1.2 % | 3–4 / 2 / 1 |
| Grow | €449 | ≈ €1,500 | 3.6 % → 0.6 % | 10 / 5 / 3 |
| Scale | €990 | ≈ €3,300 | 1.3 % → 0.3 % | 22 / 11 / 7 |

Reading: the research works with a 2–5 % revenue lift. Its only randomised tests are a few of other AI shopping features (a vendor's compilation — for example +1.2 % conversion and +2.9 % sales for generative search), not of an on-site advisor: for an advisor no randomised study was found (chapter 4.1), and the most sober public figure is Gorgias's 1.9 % of GMV "influenced" (4 % for considered purchases). For this product the range is an assumption. A Start shop at €100k needs +6 %, a Grow shop at €500k needs +3.6 % — at the low end of each band the advisor alone will hardly carry the fee. Three consequences: the realistic floor for Grow is about €1M revenue; the value has to come from both halves, the advisor *and* the approved mails; and the Proof report shows every merchant this calculation with their own numbers. If it does not add up, they will see it — a product that promises honest numbers must be priced so that honest numbers are good news. The reference shop's real figures (D9) are the first test of this table.

### 8.8 The first three years in cash

Revenue per year, if the paying shops grow evenly between the research's milestones:

| | Year 1 | Year 2 | Year 3 |
| --- | --- | --- | --- |
| Conservative | ≈ €16,000 | ≈ €62,000 | ≈ €158,000 |
| Base | ≈ €59,000 | ≈ €254,000 | ≈ €700,000 |
| Ambitious | ≈ €156,000 | ≈ €756,000 | ≈ €2.28M |

These rows keep the research's milestones (8 / 20 / 40 paying shops after twelve months). The roadmap of chapter 10 does not meet them (8.6): before the public launch around month 12–14 only the two pilots pay, so year 1 of the base and ambitious rows is not reachable. Their years 2 and 3, the people they carry and the US$1M month of 8.6 hold only if growth after the launch catches up with the milestones for months 24 and 36 — and the US$1M month then moves about two months later.

Two pilots at half of Grow for six months bring about €2,700. So the first 12–18 months are not financed by the product in any scenario: in the conservative case it carries about one person, and only in year 3; in the base case it carries one to two people in year 2 and four to five in year 3 (gross profit at 70 % after Shopify, about €100,000 per person). Where the money for the build comes from — other income, maintenance for the current client, a partner, an investor — is decision D15, and the stop points in chapter 10 exist so that this money is not spent blindly.

## 9. Go-to-market

### 9.1 The next 30 days

Nothing here needs code. "You" is the maintainer; where it says "prepared", I can prepare the material.

| # | Action | Who | Result |
| --- | --- | --- | --- |
| 1 | Talk with the current client — and with the freelancer whose Shopify organisation holds today's app — about rights, reference use and app ownership (D1) | You | A written agreement, or the plan stops here |
| 2 | Export the production numbers: cost per consultation, conversations and sessions per month, chat-to-order rate, mail click and redemption rates, Desk items acted on, time per approved mail (D9) | You, queries prepared | Chapter 8 with real numbers |
| 3 | First call with both prospects, with the questions of chapter 13 and a one-page pilot offer (9.2) | You, offer prepared | Their vertical, which part they want first, a signed offer |
| 4 | Written questions to Shopify Partner Support (chapter 10, Phase 0) | You, questions prepared | The answers that decide D3 |
| 5 | Check the three signing secrets of the current system (chapter 12) | You | Done the same day |
| 6 | Buy a store-list export for DACH (estimated revenue, category, plan, installed apps) and build a named list of 100 target shops | Either | Replaces most estimates in chapter 4 (price to be checked; such exports are sold by the tracker services) |
| 7 | Three interviews with DACH Shopify agencies that serve advice-heavy brands | You | The agency model of 8.2 confirmed, changed or dropped |
| 8 | Scope and quote for the lawyer's starter kit (chapter 10, Phase 0) | You | A date and a price |

### 9.2 The pilot offer

The two prospects become paid design partners. Paid, because a free pilot validates nothing about price.

- **What they pay.** A set-up fee for the Brain set-up and the writing of their vertical pack, under a services contract, because Shopify's billing is not available before the app is approved. Then half of Grow for six months, counted from the day their advisor goes live — not from signing — through Shopify's billing.
- **What they give.** A weekly feedback call; one named person who works the Desk; their legal sign-off for outreach and their sending domain, requested at the start because both took the longest at the reference shop; the right to publish their results, including unimpressive ones; their opt-in to the pooled comparison (D13).
- **What "success" means,** agreed in writing at the start: the advisor is live after their sign-off of the rehearsal; mails are approved every week; the numbers of chapter 8.7 are measured with their own data.
- **Exit.** Either side, monthly. If the app review slips, their paid time does not start.

### 9.3 The sequence

**Two design partners → the public listing at the end of Phase 3 → ten paying shops → agencies as the channel.**

1. **The two prospects** — as above.
2. **The reference shop becomes the case study** — with its own measured numbers (D9) and, if the owner agrees, a time-boxed test with a control group once the new system serves it (decision D1 covers the commercial arrangement).
3. **The Customer X-ray is the free entry offer.** "Install, and in an hour you see your repurchase curves, how many of your returning buyers add accessories, and how many of your best customers have gone quiet." It costs cents, needs no sales call and shows the merchant their own money. It exists from Phase 2 and needs Shopify's approval for the full order history.
4. **Agencies are the channel — as operators, not as resellers of their own replacement.** App revenue is concentrated in very few apps, so discovery in the App Store will not carry this product. DACH Shopify agencies already sell retention retainers; the product lets them serve more clients with fewer people while they keep the retainer. What they need — a view across shops and seats for their own staff — is built when three agencies have said they want it.
5. **Content with a point of view:** the legal angle ("AI outreach that survives a German lawyer": double opt-in, § 7 UWG, AI Act labelling) and the honesty angle (published control-group results, including the unimpressive ones, and plain words when there is no verdict yet).
6. **The App Store listing** comes at the end of Phase 3: when three shops have installed without a call (chapter 10) and the pilots and the reference shop can be quoted. The "Built for Shopify" badge is a goal for the listing, not for the pilots.
7. **Sell next to Klaviyo, not against it.** The Klaviyo route makes the product an addition to the merchant's stack. The pitch to a Klaviyo shop: keep your flows; we add the advisor, the memory and the personal mails your flows cannot write.

**The size of the funnel.** The base case of chapter 8.6 needs 13–15 new paying shops a month in its third year. At a trial-to-paid rate of 25–35 % that is 40–60 trials a month — the number that agencies and the X-ray have to deliver, and the reason the base case is not a one-person plan.

## 10. Roadmap

Effort is given in **build weeks** for the current way of working: one maintainer with AI pair-building. The reference system grew that way over about nine months. The same history shows the limit: code arrives in days, going live takes weeks to months — the customer platform went live at the start of October 2026, and four of its switches still wait for the lawyer. Build weeks are therefore not calendar weeks. App review, each pilot's legal sign-off, DNS, maintenance of the reference shop, pilot support and selling come on top.

Two honest statements about the numbers below:

- **They are targets, not derived estimates.** The phases of the first draft were not added up from work packages. Our own code review sizes the same blocks at 37–80 build weeks by conventional standards, against 30–36 here. The targets assume the speed at which the reference system was built — without CI, without tests on the SQL layer and without an app review, all of which the rebuild adds.
- **Calendar weeks assume that 70 % of the working time goes into the build** and 30 % into the reference shop, the pilots and everything else. That share is an assumption to set yourself.

The plan is re-dated at the first review milestone in Phase 1, where measured speed replaces the assumption.

### Phases at a glance

| Phase | Name used in this plan | Build weeks (target) | Calendar weeks | Ends, if Phase 0 starts in January 2027 | What a merchant can use at the end |
| --- | --- | --- | --- | --- | --- |
| 0 | Decisions and foundations | — | 5–6 | Mid-February 2027 | Nothing |
| 1 | **Pilot: the advisor** | 10–12 | 14–17 | Mid-May to mid-June 2027 | The advisor, live at both pilots after the first app review |
| 2 | **Pilot with outreach** | 10–12 | 14–17 | Late August to mid-October 2027 | Customers, X-ray, Desk with three plays, Proof — after the second review and each pilot's legal sign-off |
| 3 | **Public launch** | 10–12 | 14–17, plus a freeze in November | January–March 2028 | Self-service install, campaigns, Klaviyo route, guided selling, improvement loop |
| 4 | **Widening** | open | open | 2028 | Letters, autopilot, benchmarks, further channels |

Project weeks are counted from the start of Phase 0. Platform upkeep is part of every phase: Shopify publishes an API version each quarter and supports it for 12 months, its tooling refuses deploys on older versions, and the new app has about six versioned extension types — planning value one week per phase, inside the figures above. No module moves and nothing launches in November: Black Week 2027 runs on what is stable by the end of September.

### Three routes considered

| Route | What it means | First pilot live | Verdict |
| --- | --- | --- | --- |
| **Retrofit** — add a tenant to the current system | Every query gets a shop filter: about 810 SQL statements in 65 files, written in a style that cannot share a common filter; 49 tables, most of them with global unique keys; 95 files that read configuration from the environment; about 20 in-memory caches; the client's name in 98 code files | — | Not recommended. One forgotten filter shows one shop's customers to another, and no test covers the SQL layer today |
| **Silo** — one copy of the current system per shop | Own deployment, own database, own Shopify app in the organisation that holds the merchant's store; no app review | Weeks after the client's content is out of the code — for a shop in a similar vertical on a similar theme. Another vertical first needs the same generalisation of the prompt and the need-profile tool that the rebuild needs, and every theme needs the widget fitted by hand (our estimate, not measured) | At most a bridge with an end date (decision D17). Operations, updates and theme work grow with every shop; no self-service, no listing. Thrown away afterwards: the per-shop deployments and the hand-fitted widgets |
| **Rebuild** — a new multi-tenant system, rule cores ported | This plan | After the first app review: about project week 19–23 | Recommended (decision D0) |

The rebuild is slower to the first live pilot and faster to the tenth shop. The work the silo route needs first — separating the client's knowledge from the platform — is the same work that produces the first vertical pack and the first Brain, so it is not lost either way. If Partner Support allows a custom app per pilot (decision D3), the new system can serve the pilots before the public review.

### Phase 0 — Decisions and foundations (project weeks 1–6)

- **Decisions:** take those marked "Phase 0" in chapter 12. Sign the design partners (9.2). Know the vertical of both prospects, and whether D1 allows a prospect in the reference shop's own vertical.
- **Numbers:** read the real figures from the reference system (action 2 in 9.1), including the time per approved mail and the cache-read share per prompt part.
- **The reference shop:** go through the open list in `ROLLOUT_TODO.md` with the client and close, cancel or freeze each item (welcome voucher, gift vouchers, Konfigurator discount, the lawyer-gated switches, the sender-address move). Settle who owns the current Shopify app. Close the signing-secret item (chapter 12). Run the open test order: does the cart attribute survive "Zur Kasse" and "Buy it now"?
- **Shopify:** open the partner organisation and the public app; fill in the data-access forms. On day 1, ask Partner Support in writing: (a) when the customer-data and `read_all_orders` requests are assessed, and how fields are added after approval; (b) whether each pilot may run on an app created in the pilot's own organisation, or on its own custom-distribution app, pointing at the new system; (c) whether an app can write to the knowledge base or the agent feed; (d) whether pilots may pay through a services contract before the app is approved; (e) in which currency merchants are billed and we are paid.
- **Spikes, two to three weeks, thrown away afterwards, each with a written pass or fail:** (1) row-level security with a pooled driver while a chat streams, plus token exchange and refresh; (2) hybrid retrieval on the reference catalog with German questions, compared with today's, and exact vector search at 1×, 10× and 20× catalog size; (3) a theme app extension that streams one answer through the bootstrap token, including the forwarded client address for rate limits; (4) billing against the four test cases of chapter 8.5; (5) the keyboard-driven Desk inside the admin frame (D7); (6) the EU inference route: models, prompt caching, batch, price (D5); (7) market prices on cards: Storefront API or contextual prices in the sync; (8) the web framework question.
- **An integration environment** that the builder and the CI can reach: a development store, a test domain at the mail provider, a staging database, test keys for the AI provider. Today the builder cannot reach the shop, the production database or the real services, so the first production use is the test.
- **Legal starter kit with a lawyer:** data-processing agreement, sub-processor list with regions, consent texts per country, which imported consent evidence counts; the answers on consent-free telemetry, on storing the control-group assignment in the browser, on marking AI-drafted mails, and on keeping hashed suppression entries after an uninstall.
- **Market:** the store list and the agency interviews (9.1). Name and domain.

*Exit:* decisions written down; signed pilots; spike results; data-access forms and Partner Support questions sent.

*Stop or re-cut before Phase 1 if:* there is no agreement with the client on rights (D1); no prospect signs a paid pilot; the measured cost per consultation is €0.30 or more — the last row of the second table in chapter 8.4, where at full allowance Scale loses money and Grow keeps 22 % before Shopify's charges and about 4 % after them; or the reference shop's team does not work the Desk and no prospect asks for it — then the outreach half is not the product, and the plan is cut to what the prospects do ask for.

### Phase 1 — Pilot: the advisor (target 10–12 build weeks)

Tenancy core with isolation tests · install, token service, declared webhooks with a scheduled check, compliance webhooks with offboarding · catalog import and hybrid retrieval · prompt layers, the fitness pack and one pack per pilot (the need-profile tool becomes pack-driven) · Brain with draft, editor and versions; interview and rehearsal as experiments with both pilots · widget as theme app extension with bootstrap token, abuse limits, accessibility and tests · transactional mail from a platform domain (conversation summary, hand-over to the merchant's team, double-opt-in mail) and the consent record for the capture form (events, double opt-in, suppression) · conversations with automatic analysis · attribution ledger · the visitor split for control groups in the loader (switched on after the lawyer's answer) · cost ledger and budgets · embedded admin (Home, Brain, Conversations, Settings) in German and English · billing as far as the review requires · alarms that reach a person · ops console as scripts plus one page · one market and one currency per shop.

**Review gate 1, about project week 15–17:** a reviewable slice — install, compliance webhooks with offboarding, billing, embedded home, the advisor and the attribution ledger on a development store — is submitted for app review, with order data (level 1) only. As far as the extracts show, an unreviewed public app installs only on development stores, and developers report about a month for a review. Approval therefore arrives at the very end of the phase: there is no slack, and one rejection round moves the pilots' go-live by weeks. Until approval the pilots work on development stores that we create and fill with their catalogs — Brain, interview and rehearsal need no live traffic. **This milestone is also the re-planning point:** the speed measured so far re-dates Phases 1–3.

*Exit, each with a named check:*

- the app is approved (unlisted) — or both pilots are installed on custom apps, if Partner Support allowed that;
- each pilot is live on its own theme once its pack passes the deterministic checks (card contract, price equality, links) and the merchant has read and signed off the rehearsal transcripts. The rehearsal score is recorded and compared with the merchants' own ranking; it becomes a gate only if the two agree;
- the merchant places a guided test order and the system confirms that it reached the ledger;
- the cost per conversation is measured;
- the isolation suite is green;
- a deletion request and a data request for a shopper who used the capture form run end to end;
- alarms reach a person (the AI provider refuses calls, no webhook from a shop for longer than expected, queue age, sync lag) and a named stand-in can switch off a shop's widget.

*Stop or re-cut before Phase 2 if:* the measured cost per conversation is above €0.20 — then prices or allowances change first (chapter 8.4).

### Phase 2 — Pilot with outreach (target 10–12 build weeks)

**Review gate 2 at the start of the phase:** name, e-mail, address and the full order history. Each pilot's legal sign-off for outreach and its sending domain are requested at the same time.

Customer mirror, order ledger, measured lifecycle and the Customer X-ray (first deliverable of the phase) · identity: recognition through the proxy, one-time codes, merge · AI profiles with fail-closed memory gates · consent write-back to Shopify, consent evidence import, deletion and export, retention · the check of what already reacts to a new subscriber in the shop · platform sending with domain wizard and warm-up · the Desk with three plays (consultation without purchase, accessory gap, second-purchase window) · single-use offers · control groups (time-boxed tests, a holdout per play; the standing holdout for the pooled comparison only collects) and the monthly Proof report · health page.

*Exit:*

- at each pilot at least 20 personal mails are approved and sent in each of four consecutive weeks (this depends on each pilot's legal sign-off and sending domain);
- the time per approval is measured at both pilots — on the simple list of Phase 2; the 30-second target of chapter 5.6 is checked again when the keyboard mode ships in Phase 3;
- a control group runs and the product shows its expected time to a verdict;
- a deletion request runs end to end; an alarm fires when a send stops or pauses;
- a load rehearsal with fault injection has run, vendor limits are raised for the fourth quarter and the November freeze is dated — Black Week 2027 falls into Phase 3 and runs on the Phase 2 state;
- "shadow" for the reference shop: 200 recorded conversations of the reference shop are replayed on the new system and cards and cost are compared.

*Stop or re-cut before Phase 3 if:* neither pilot's team works the Desk weekly after a month of availability.

### Phase 3 — Public launch (target 10–12 build weeks)

Remaining plays and audience campaigns · the keyboard mode of the Desk · Klaviyo route · guided-selling builder · the answer queue (today's "Wissen") with product-page publishing · improvement loop with measured effects · further vertical packs · a second market and currency · order status in chat · accounts of our own for agencies and a view across shops, if decision D18 goes that way · self-service onboarding · the welcome play, after the automation check · public listing, penetration test, status page.

*Build exit:* three shops installed without a call; the penetration test is done; the listing is submitted; a load rehearsal has run before the listing; the reference shop has moved the advisor, customers, consent and personal mails, and for every capability that is live or built there today and that the new system lacks there is a recorded decision (below).

*Commercial milestone, not a gate for building:* ten paying shops. From then on churn and trial conversion are reported; with ten shops they cannot be judged yet.

### Phase 4 — Widening (2028)

Letters · inbound mail with reply drafts · voice · personal Sets and AI images · the Brain published to agent channels, if the Phase-0 answer allows it · sampled autopilot for proven plays · admin blocks and POS view · cross-shop benchmarks · an EU-only processing option, if D5 kept two routes · English-language markets · the decisions on a bulk-mail engine and on a second commerce platform.

### The reference shop during all this

It keeps running on the current system, which goes into maintenance: fixes and a written list of exceptions, no other new features (decision D8). Three things make this harder than it sounds, and each needs time in the calendar above:

- **The open list is long.** The welcome voucher, gift vouchers, the Konfigurator discount, four lawyer-gated switches and the sender-address move are half rolled out. In November 2026 alone there were twelve owner requests or reports in 16 days.
- **Forced upkeep does not stop.** The pinned Shopify API version (2026-04) leaves support in spring 2027; the IP allow-list rule of 1 January 2027 may apply (chapter 12).
- **Black Week 2027** will run on the old system for bulk mail, whatever the new system can do by then.

The move itself is a cut-over plan, not "export and import":

- One switch per data domain, in dependency order: catalog and advisor, then customers and orders, then consent, then outreach.
- At any time only one system writes consent to Shopify; during the overlap both systems share one suppression list and one frequency cap.
- The old host keeps answering the links in mails already sent — unsubscribe, deletion, redirects, pictures — for good. Their signatures never expire.
- One sending identity per domain at a time.

| Capability live or built at the shop today | During the move |
| --- | --- |
| Bulk mail with the template editor and the AI designer, inbound mail with reply drafts, the Konfigurator page; also gift vouchers and letters, which are built but not switched on today | Stay on the old system until a successor exists or the capability is dropped by decision |
| Voice and showroom suggestion (in the widget); personal Sets and AI hero images (in personal mails) | Cannot stay behind once the widget or the personal mails have moved — decide with the client: build earlier, move later, or drop |

Running two systems for a year or more is the real cost of "from scratch". It is still cheaper than retrofitting a tenant dimension into 83 migrations, about 400 library modules and 153 environment variables.

## 11. Risks

| Risk | Why it is real | What we do |
| --- | --- | --- |
| Shopify or Klaviyo give away more of this | The free Inbox assistant and Klaviyo's agents arrived within one year; Shopify's admin assistant and its campaign automation already overlap with an operator inbox | Stay on the half that needs depth per vertical, a person's approval of each mail, German law and honest proof. The customer platform and the Desk do not depend on where the conversation happens |
| Shopping moves into external AI agents | Agentic storefronts went live in 2026 | Same answer: customers and Desk are independent of the widget. Publishing the Brain to agent channels is a hypothesis until Shopify confirms an interface |
| Ownership of what was built for the client | The system was developed with and for one client, and the Shopify app sits in a freelancer's organisation | Clarify rights, reference use, app ownership and any exclusivity in writing before the first line (D1) |
| The prospects do not wait | The first live pilot is about five months after the start, outreach eight to nine | Paid pilots that start on development stores; the question to Partner Support about custom apps; the time-boxed bridge as a fallback (D17) |
| One person is builder, operator of two systems, seller and support | The reference shop alone produced twelve requests in 16 days in November 2026 | A stated share of time for non-build work; stop points per phase; a named stand-in from the first live pilot; a second person before the public listing (D15) |
| App review and data approvals take longer than planned | An unreviewed app cannot be installed on a live shop; customer data and order history are assessed with the review; several rounds are normal | Two review gates (chapter 10). The first has no slack — one rejection round moves the pilots' go-live by weeks; the second is requested at the start of Phase 2. Day-1 questions to Partner Support; pilots prepare on development stores |
| AI cost above plan | The dominant unit cost is modelled, not measured; today's prompt design costs about twice the planning value | Measure in Phase 0; the prompt redesign, budgets and routing are in the first version; allowances instead of unlimited; a re-pricing stop point |
| A wrong answer with consequences | Safety in fitness equipment, health claims, prices | Guarantees in code, evaluation sets, the merchant's sign-off before go-live, pack-specific safety notes, liability insurance, clear terms |
| One shop's data shown to another | The largest risk of any multi-tenant system | Row-level security, isolation tests on every repository function, shop-prefixed keys everywhere, an audit log that can answer "who was affected", an incident process from the first pilot |
| A legal mistake multiplied by every tenant | Consent, § 7 UWG, AI Act, accessibility | Closed defaults, dated attestations, lawyer-reviewed country presets, accessibility in the widget's definition of done |
| Too few people a new shop may mail | Under closed defaults only subscribers with a recorded double opt-in count; at the reference shop, sign-ups made in the shop count as single opt-in and are mailed only under a switch | Consent evidence import; the X-ray shows the share before the merchant pays; a re-confirmation mail to single-opt-in subscribers, if the lawyer agrees |
| One shop damages every shop's deliverability, or the shared mail account is suspended | Shared sending infrastructure | Own subdomain and link host per shop, separate accounts for transactional and marketing mail, count-based pause rules, a named owner of the runbook |
| Bots eat a shop's allowance | The chat endpoint is public | Rate limits on the bootstrap, caps per session, automated traffic never counted (chapter 7.5) |
| Control groups never reach a verdict | The arithmetic of chapter 7.9 | Time-boxed tests, pooled comparison across shops, plain words when there is no verdict |
| The storefront depends on us around the clock | One maintainer | The widget fails invisibly; kill switch per shop; alarms and a named stand-in from the first live pilot; status page; second person for on-call before the public listing |
| Running two systems | A year or more of double maintenance, and a cut-over with consent and live links | The cut-over plan above; no moves in November; a decision per capability |
| Rebuilding too much | The inventory is large and all of it was useful to one client | Chapter 6 is the scope; anything else needs a pilot asking for it twice |
| Dependence on one AI provider; a model is retired | Prices, limits, residency; every Brain was validated on one model | Provider interface, fallbacks, EU route; evaluation sets make re-validation a run, not a project |
| Agencies see a threat, not a tool | The first draft of this plan said the product "replaces the retention agency" | Agencies as operators who keep their retainer; three interviews before building for them (D18) |
| The first target market is small | ≈ 4,200 merchants, of which ≈ 1,400 match the ideal customer | Vertical-neutral core, further packs in year one, agencies, English later |

## 12. Decisions needed from you

Each has a recommendation; none is taken. "Needed by" says which phase a decision blocks. The bold ones block the start and are listed first; the numbers are labels, not an order.

| # | Decision | Recommendation | Needed by |
| --- | --- | --- | --- |
| **D0** | **The route.** Rebuild as a new multi-tenant system, copy the current system per shop, or retrofit a tenant into it ([three routes](#three-routes-considered))? | Rebuild. The price is a year or more with two systems, and a first live pilot about five months after the start | Phase 0 |
| **D1** | **Rights and relationships.** Who owns the code, the prompts and the fitness know-how; may the shop be named as a reference; does it get exclusivity in its vertical, a discount, a share? And the freelancer whose Shopify organisation holds today's app, its secret and its configuration | Settle in writing before Phase 1. A fair shape for the client: founding-customer price for life and a say in the roadmap, no exclusivity beyond direct competitors for a limited time. Move the app to the client's organisation before the shop is used as a reference | Phase 0 |
| **D2** | **Name and brand.** One product brand, with the advisor's persona named by each shop — or "Mo" everywhere? | White-label persona per shop (name, tone, avatar), neutral product brand. A merchant's advisor should sound like the merchant | Phase 0 |
| **D3** | **Distribution.** One public app, unlisted at first — or a custom app per pilot? | Public, unlisted. Shopify's documentation limits a custom app to one store or one Plus organisation, and the type cannot be changed later; a forum reply by Shopify says that cloning an app per merchant breaks the partner agreement. The price: pilots cannot go live before the review (about a month). Ask Partner Support in writing whether each pilot may run on an app in its own organisation that points at the new system. If yes, pilots need no review and no data approval, are invoiced directly, and the public app is submitted when it is complete | Phase 0 |
| **D4** | **Isolation model.** Shared database with row-level security, or one database per shop? | Shared with row-level security, and a dedicated-database option for large tenants | Phase 0 |
| **D5** | **The EU promise.** "Stored in the EU, processed under the provider's standard terms" for everyone with EU-only processing as an option — or EU-only for all? | Decide after the Phase-0 spike of the EU route. If it offers the needed models with caching, one EU route for all shops is simpler than two and fits the German positioning; the price difference then goes into chapter 8.3. The data-processing agreement must name the place of processing, so this cannot wait | Phase 0 |
| **D7** | **Admin.** Embedded in the Shopify admin throughout, or embedded home plus a standalone workspace for the Desk and editors? | Embedded-first, with full-screen mode for the Desk and editors; a standalone workspace only if agencies or screen space force it. The codebase review argues for the hybrid — worth a prototype in the spike | Phase 0 |
| **D8** | **The current system.** Maintenance only from now on, or continued feature work for the client in parallel? | Maintenance only, with a written list of exceptions agreed with the client. Candidates: welcome voucher, gift-voucher go-live, the lawyer-gated switches, the signing-secret item (below), Black Week 2027. Forced upkeep comes on top | Phase 0 |
| **D9** | **Read the real numbers.** Cost per consultation, conversations and sessions per month, conversion and mail results exist only in the live system. The time per approved mail is not recorded there as a duration — only the approval and send time of each mail, from which a first figure can be derived | Export them once. They replace every estimate in chapter 8 and are the precondition for showing chapters 4.5 and 5.6 to anyone outside. The recorded AI usage misses aborted streams, so it is a lower bound | Phase 0 |
| **D13** | **Pooled results.** May anonymised results be pooled across shops? | Yes — opt-in in the data-processing agreement, with a minimum number of shops per figure. It is the main route to proof for small shops (chapter 7.9), so it belongs in the first pilot contract | Phase 0 |
| **D15** | **Company, funding, people.** Which company signs the pilots' contracts and data-processing agreements, with which insurance? And the money: the product does not pay for its own build in any scenario for the first 12–18 months (chapter 8.8) | The conservative scenario can be carried by one person with other income; the base scenario is not a one-person plan and needs a second person within the first year. A named stand-in is needed from the first live pilot in every scenario | Phase 0 |
| **D16** | **Build order.** (A) Advisor first, as in chapter 10: visible quickly, needs only order data from Shopify, and produces the conversations that the Desk's best play needs — but it is the part a free Shopify feature also offers, so pilots see "a chat" for months. (B) Customers, X-ray and Desk first: no theme work, runs next to Shopify's free chat and shows the differentiating half first — but it needs the heavier approvals, the sending set-up and each pilot's legal sign-off before anything is visible | A, with the Customer X-ray as the first deliverable of Phase 2 — unless both prospects say they want the follow-up first (chapter 13, question 1). Then B | Phase 0 |
| **D17** | **A bridge for the pilots.** May a pilot start earlier on a separate copy of the current system? | Not by default. Only if a prospect will not wait and is in a similar vertical: one copy, advisor only, with an end date written into the pilot offer. It needs the client's agreement (D1) | Phase 0 |
| D6 | **Bulk newsletters.** Rebuild the bulk engine, or route to Klaviyo and Shopify's e-mail and keep only individual mail? | The working assumption of this plan is: route. Decide again when ten shops are live and we know how many have no e-mail tool | Phase 4 |
| D10 | **Human review.** Is "a person approves every personal mail" a fixed promise or a per-shop policy? | Promise in year one; sampled autopilot per proven play afterwards, as a policy the merchant sets and signs | Phase 2 |
| D11 | **Price points and plan rules.** The three prices; whether Start stays (it is below the ideal customer); the lower limit of Grow (at €449 it hardly pays back below about €1M revenue, chapter 8.7 — the research anchor for €500k–2M is €299); allowance sizes and limits on top-ups; the length of the trial; the billing currency | Test €149 / €449 / €990 and the free X-ray with the two prospects before billing is built. Keep Start as a self-service entry only if support for it stays near zero | Phase 1 |
| D12 | **Control groups.** Time-boxed tests the merchant starts, a small standing holdout that feeds the pooled comparison, or none by default? | Both mechanisms of chapter 7.9, switched on by the merchant; the product shows the expected time to a verdict first. Without a control group the Proof report says "association only" | Phase 1 |
| D14 | **Second commerce platform.** | Not before 30 shops; keep Shopify-specific code in one package so the door stays open | Phase 4 |
| D18 | **Agencies.** Partners who run the Desk for their clients and keep their retainer — or a competitor the product replaces? | Partners (chapter 8.2). Decide after the three interviews of chapter 9.1; build nothing for them before | Phase 3 |

**Proposed defaults that nobody has decided yet.** They are written into the plan as if settled, and each can be changed: the admin in German and English from the first day; a 30-day trial; an agency share of 20 % for 24 months; a pilot price of half of Grow for six months; 70 % of working time for the build; liability insurance before the first live pilot; the allowance rule of chapter 8.1.

### Decided on 10 December 2026

The maintainer answered the questions of this chapter on 10 December 2026. Where the answer was "what you recommend", the recommendation below is now the decision. The table further down keeps the original options and reasons; where it differs from this list, this list wins.

| # | Decision | Consequence for the plan |
| --- | --- | --- |
| D0 | **Rebuild from scratch**, multi-tenant, AI-native. The current system is the specification and the source of the tested rule cores, not the base | Chapter 10 stands |
| D1 | **A joint venture of the maintainer and the client.** Both own what was built. The app and the store sit in the client's own Shopify organisation; the maintainer has admin access. A freelancer's organisation is not involved | Still to do: put ownership, the transfer of the rights into the new company and reference use in writing. The IP allow-list rule of 1 January 2027 does not apply (app and store in one organisation) |
| D2 | **Neutral product brand; each shop names its own advisor** (name, tone, avatar) | The product name is still open and is chosen in Phase 0 with the partner, because domain, app and contracts need it |
| D3 | **One public app, unlisted at first.** The Partner Support questions of Phase 0 are sent | — |
| D4 | **One shared database with row-level security**; a dedicated database only by agreement for large tenants | — |
| D5 | **One EU processing route for all shops**, if the Phase-0 spike finds the needed models with prompt caching there. If not, "stored in the EU, processed under the provider's terms" with EU-only as an option. Decided by the end of Phase 0 | The data-processing agreement names the place of processing |
| D7 | **Embedded in the Shopify admin**, with a full-screen mode for the Desk and the editors | — |
| D8 | **The current system stays with the client as a playground** for new ideas until the new product covers what the shop needs. Ideas that prove themselves there are written down as a requirement for the new system, not ported as code | Changes chapter 10 ("maintenance only"): feature work on the current system is allowed but competes with the build for the same time |
| D9 | **The real numbers are exported** from production | First task of Phase 0; the queries are prepared |
| D15 | **A new company is founded** for the product | It must exist before the pilots sign; the pilots' contracts and data-processing agreements are signed by it. A named stand-in is still needed from the first live pilot |
| D16 | **Advisor first** (route A). In addition, the Customer X-ray is run by hand for both prospects in Phase 0 from their order exports, with the existing repurchase analysis | The prospects see the customer half months before it is built |
| D17 | **No bridge copy of the current system.** Pilots start on the new product once it is production-ready and gives value | — |
| Market | **Germany first, then Austria and Switzerland (DACH, German language).** The GDPR and § 7 UWG depth, the German consent texts and German services such as Pingen are the advantage. The code is multi-language and multi-currency from the first commit (message catalogs, no hard-coded euro or Berlin) so that English-language markets need no rewrite | Chapter 4.4: the first market is small (≈ 1,400 ideal shops), enough for the conservative and the base scenario |
| Stack | **Shopify's React Router app template**, web and worker on one container host in Frankfurt, managed Postgres in the EU with pgvector | Closes spike 8 of Phase 0: Shopify's tooling, token exchange and extensions target this template; one host gives a fixed outbound address and no 300-second limit |
| Pilots | **Two further Shopify shops** have said they would pay for a subscription. They become the paid design partners of chapter 9.2 | — |

**Defaults, now decided:** a 30-day trial; an agency share of 20 % for 24 months; a pilot price of half of Grow for six months; liability insurance before the first live pilot; the allowance rule of chapter 8.1. Changed from the proposal: the admin is built with message catalogs from the first day but ships in German only until Phase 3; the calendar assumes **60 %** of working time for the build instead of 70 %, because the client's playground and the founding of the company take time.

**On "a few weeks until it is perfect".** The maintainer wants to build for a few weeks before showing the prospects one complete system. The plan keeps its phases, because the parts that take longest — Shopify's app review, the data approvals, each pilot's legal sign-off and sending domain — do not get shorter by building more first. What changes: the prospects see a working demo on a development store filled with their own catalog at the end of every phase, not only at the end.

**Still open:** the product name; the written joint-venture agreement; D6, D10, D11, D12, D13, D14, D18 in their phases.

### Two things to check in the current system now

Both are item 34 in the open list of [`ROLLOUT_TODO.md`](./ROLLOUT_TODO.md), which is the owner of such items.

**1. Three signing secrets.** `ADMIN_SESSION_SECRET` (the admin session), `UNSUBSCRIBE_SECRET` (the unsubscribe links and the deletion links in mails, and the countdown pictures) and `SHOPIFY_CUSTOMER_ACCOUNT_STATE_SECRET` (the customer sign-in) each have a documented fallback when their own variable is empty (`.env.example`). Each should be set to its own long random value. Whether they are set cannot be seen from the repository — please look in the hosting configuration. Why this matters was explained to the maintainer directly and is deliberately not spelled out here.

The order of the change matters:

1. Look at the three variables.
2. If `ADMIN_SESSION_SECRET` or `SHOPIFY_CUSTOMER_ACCOUNT_STATE_SECRET` is empty, set it at once. This only ends open admin sessions and sign-ins in progress.
3. If `UNSUBSCRIBE_SECRET` is empty, do **not** simply set it: the unsubscribe link in every mail already sent is signed with the current value and never expires, so all of them would stop working — and so would the deletion links and the countdown pictures in those mails. The code first has to keep accepting the unsubscribe links already sent; for the deletion links and the countdown pictures it is decided first whether the old value stays valid for them or what the recipient gets instead. Then the variable is set.
4. Only then are the fallbacks of the three variables removed from the code. What step 3 added stays for good: the old value is kept as a verify-only key under a name of its own and is never used for signing. Removing a fallback while its variable is empty stops every marketing send (no unsubscribe link can be built), the admin login or the customer sign-in.

The new system gives every purpose its own secret (chapter 7.10).

**2. Who owns the Shopify app.** The rollout list names a freelancer's Shopify organisation as the owner of the app (item 5.3, open). From 1 January 2027 Shopify requires an IP allow-list for custom apps installed on stores outside the owning organisation, and the current system runs on serverless hosting without fixed addresses. The client-credentials grant the system uses works only inside one organisation, which suggests that app and store are in the same one and the rule does not apply. Please confirm in the Dev Dashboard which organisation owns the app and the store. Independent of the rule, the app, its secret and its configuration should not depend on a third person (D1).

## 13. Questions for the two prospects

Their answers decide the build order, the vertical packs, the first plays and the price test.

1. Which part do you want first — the advisor on the storefront, the view of your customers, or the personal follow-up — and by when?
2. What do you sell, at what average order value, with how many products and variants? Which three questions do shoppers ask before buying?
3. How many customers and orders are in Shopify, how many store visits a month, which Shopify plan — and which chat or advice tool do you use today?
4. Which theme do you use, and do you use new customer accounts? Do you sell in more than one country or currency?
5. Which e-mail tool, and how many subscribers with a recorded double opt-in (not only "subscribed")? Which welcome or follow-up automations already run? Would you send personal mails through our system, or only through your tool?
6. Who would approve drafts each day, and how many minutes a day are realistic?
7. What do you pay today for chat, e-mail, an agency? What would this have to replace to be worth €449 a month — and which budget would it come from: apps, agency or staff time?
8. Would you run a test with a control group — the advisor hidden from part of your visitors for several months, depending on your traffic — and may we publish the result?
9. What must be true legally before you switch it on, who signs off, and how long does that take?
10. Do you work with a Shopify agency? Would you want them to run this for you?
11. Would you sign and pay for the set-up before go-live, knowing that Shopify's app review takes about a month — and start with the advisor alone until the follow-up arrives?
12. What would make you cancel after three months?

## Appendix A — Sources and confidence

**The working material.** The three market reports and the cost model are archived next to this plan in [`archive/saas-plan-2026-12/`](./archive/saas-plan-2026-12/README.md). They are a record of 4 and 5 December 2026 and are not maintained; where this plan and a report disagree, the plan is the later and corrected text. The ten reports on the code and documents and the five review reports are **not** in the repository: they assess the weak points of the live system in detail, so the maintainer received them as files and decides where they are kept.

**Repository facts** were read from this repository on 4 December 2026 by ten parallel reviews of the code and documents (chat core, widget, customer platform, consent and legal, campaigns and mail, attribution and analytics, admin, client-specific modules, infrastructure, operations); the counts in chapter 2 were re-counted directly. Production values that exist only in the live system (revenue by attribution tier, cost per consultation, click and redemption rates) are **not** in this document — see decision D9.

**The review of 5 December.** Version 0.2 of this plan was read by five independent critics (accuracy and completeness, numbers and claims, architecture, a founder's and a first reader's view, operations and history). A second reader then tried to refute each of their serious findings; none was refuted, and several were narrowed or corrected. Version 0.3 is the result. What changed most: the calendar, the label of the cost model, the design of the control groups, the ownership of today's Shopify app, and every sentence that called something "proven".

**Market and platform facts** come from web-search extracts of 4 and 5 December 2026. The pages could not be opened from the research environment, so each figure is a planning value. Selected sources by topic:

- *Shopify platform rules:* shopify.dev — [app distribution](https://shopify.dev/docs/apps/launch/distribution), [App Store requirements](https://shopify.dev/docs/apps/launch/shopify-app-store/app-store-requirements), [app security and deadlines](https://shopify.dev/docs/apps/build/security), [protected customer data](https://shopify.dev/docs/apps/launch/protected-customer-data), [privacy law compliance webhooks](https://shopify.dev/docs/apps/build/compliance/privacy-law-compliance), [expiring offline tokens](https://shopify.dev/changelog/posts/expiring-offline-access-tokens-required-for-public-apps-april-1-2026), [theme app extension limits](https://shopify.dev/docs/apps/build/online-store/theme-app-extensions/configuration), [app proxy authentication](https://shopify.dev/docs/apps/build/online-store/app-proxies/authenticate-app-proxies), [access scopes](https://shopify.dev/docs/api/usage/access-scopes), [usage-based billing](https://shopify.dev/docs/apps/launch/billing/subscription-billing/create-usage-based-subscriptions), [Shopify App Pricing](https://shopify.dev/docs/apps/launch/billing/shopify-app-pricing), [revenue share change](https://shopify.dev/changelog/update-to-shopifys-app-developer-revenue-share), [network access declarations](https://shopify.dev/changelog/posts/network-access-declarations-are-now-required-for-apps-that-run-on-the-online-store).
- *Shopify's own AI and agent channels:* [Shopify Inbox](https://apps.shopify.com/inbox), [Knowledge Base](https://help.shopify.com/en/manual/promoting-marketing/knowledge-base), [agentic storefronts](https://www.shopify.com/news/winter-26-edition-agentic-storefronts), [Universal Commerce Protocol](https://shopify.dev/docs/ucp).
- *Competitor pricing:* vendor pricing pages and reviews for [Rep AI](https://www.hellorep.ai/pricing), [Zipchat](https://www.zipchat.ai/pricing), [Alhena](https://alhena.ai/pricing), [Dialog](https://apps.shopify.com/dialog-ai-sales-assistant), [Fin for Ecommerce](https://www.intercom.com/help/en/articles/14997821-fin-for-ecommerce-explained), [Qualimero](https://omr.com/en/reviews/product/qualimero/pricing); Klaviyo's [help centre](https://help.klaviyo.com/hc/en-us/articles/115000976672) and [investor news](https://investors.klaviyo.com/newsroom/news/news-details/2026/Klaviyo-Delivers-Solid-Q3-with-Enterprise-Growth-Multi-Product-Strength-and-Agent-Traction/default.aspx).
- *Evidence on effect:* [Gorgias research on AI-influenced sales](https://www.gorgias.com/research/ai-shopping-assistants-are-now-officially-influencing-sales) and its [methodology](https://www.gorgias.com/state-of-conversational-commerce-2026/research-methodology).
- *Market size:* Shopify's [annual report](https://www.sec.gov/Archives/edgar/data/1594805/000159480526000007/shop-20251231.htm) and [Q3 2026 release](https://www.sec.gov/Archives/edgar/data/0001594805/000159480526000067/exhibit991pressreleaseq320.htm); [Store Leads](https://storeleads.app/reports/shopify) country and category reports; [eightx on Germany](https://eightx.co/blog/germany-shopify-landscape); the Swiss [online retailer survey 2026](https://blog.carpathia.ch/2026/09/10/onlinehaendlerbefragung-2026-viel-ki-wenig-disruption/); the [Shopware merchant survey](https://www.shopware.com/de/presse/pressemitteilungen/shopware-haendler-jahresumfrage-2026-robuste-stimmung-trotz-anspruchsvoller/). Revenue bands and the first target market are our own estimate on top of these.
- *Law:* law-firm notes on the [AI Act transparency duties](https://www.goodwinlaw.com/en/insights/publications/2026/08/alerts-technology-dpc-eu-ai-act-transparency-obligations-now-in-force) and the [Digital Omnibus](https://cms.law/en/deu/legal-updates/digital-omnibus-on-ai-the-european-commission-unveils-a-streamlined-and-more-coherent-approach-to-ai-regulation); Händlerbund on the [accessibility law and warning letters](https://www.haendlerbund.de/de/news/aktuelles/abmahnwelle-bfsg). Summaries of secondary sources — not legal advice.
- *AI prices and residency:* the provider's published model prices as of November 2026 and its [regional compliance page](https://claude.com/regional-compliance).
- *Postage:* [Deutsche Post letter prices](https://www.deutschepost.de/de/b/briefe-in-deutschland.html).

**Known soft spots:**

- Store counts ±30 %; revenue bands estimated; the scenario customer counts are the research's assumptions.
- App churn and trial conversion come from vendor blogs.
- Shopify: the currency of billing and payout; whether pilots may run on apps in their own organisations and pay through a services contract before approval; when customer data and the full order history are assessed; whether an app can write to the knowledge base. All four are questions to Partner Support in Phase 0. That an unreviewed public app installs only on development stores is confirmed by the extracts — re-read at build time.
- The 90-day refresh token for expiring offline tokens is taken from one changelog entry.
- Which models the EU inference routes offer, with caching and batch.
- The time per approved mail, the share of visitors who start a conversation, and the share of customers with a recorded double opt-in: no figure has been read yet (D9). For the time per approved mail the live system records approval and send times but no review duration, so a first figure can only be derived.

## Appendix B — Assumptions of the cost model

The model is the file [`archive/saas-plan-2026-12/model/unit.mjs`](./archive/saas-plan-2026-12/model/unit.mjs); run it with `node` to reproduce the modelled figures in chapters 7.9 and 8; the rest is simple arithmetic on them.

- Exchange rate 1 USD = 0.92 EUR (the repository's default).
- List prices per million tokens: advisor and writer model $2 in / $10 out; small model $0.10 / $0.50; largest routine model $4 / $20; cache reads at a twentieth of the input price for the two large models and a tenth for the small one, cache writes at 1.25 times; batch interface at half price. Cache lifetime five minutes (one hour at twice the write price). Caches are per model.
- Advisor, new prompt design: an 18,000-token prefix (core, pack, Brain, tools — today's prompt is about 12,000–15,000 tokens per call), of which 10,000 are the shop's own part; 1.8 model calls per customer turn; 1,200 new input tokens and 450 output tokens per call; 4 turns in an average conversation, 8 in a long one; no thinking tokens. "Cold" adds one cache write of the shop's part of the prefix, "all cold" of the whole prefix. Only the prefix size has a source; the rest are assumptions.
- Advisor, today's design: the system part of the prompt is written to the cache again on every turn, because the retrieved products sit inside it.
- Sensitivity, warm cache: 4 turns €0.06, 6 turns €0.10, 8 turns €0.13; 4 turns with 900 output tokens per call €0.09. The upper value for a long consultation assumes a cold prefix and 800 output tokens per call.
- Personal mail: 6,000 input tokens (half cacheable), 700 output tokens, 1.4 generations per sent mail.
- Usage per plan: allowances as in 8.2; nightly full profiles 5 / 15 / 40; platform sending of 1,500 / 12,000 / 50,000 mails a month at €1 per 1,000 (deliberately high, to leave room for transactional mail); conversation analysis at €0.001 per conversation; database and hosting share €8 / €15 / €40. The plan model counts a personal mail at €0.03, a full profile at €0.02 and a strategist report at €1.00 — each rounded up from the unit estimates.
- Small-model figures assume that the small model is good enough for purchase profiles and conversation analysis. That is to be tested (Phase 2).
- Not included: evaluation runs; the rehearsal and the Free plan's playground; trial conversations; the agency share and the annual discount; fixed platform and one-off costs (chapter 8.4); support; Shopify's share and processing fee (chapter 8.5); development.
- Control-group arithmetic: two-sided test, 5 % error, 80 % power, base conversion 2.0 % for visitors and 3 % order rate for outreach. Working time is counted at 21 working days a month.

Replace all of it with the recorded usage of the reference shop before fixing prices (decision D9).

## Appendix C — German terms kept from the current system

| Term | Meaning |
| --- | --- |
| Eingang | The operator's inbox of items that need a decision. In the product it is one half of the Desk, and the Desk's German name |
| Prüftisch | The review desk for individual mails; the other half of the Desk |
| Einzelansprache | The built-in campaign for hand-picked one-to-one mails |
| Rundmail | Bulk mail: one reviewed content for a whole audience |
| Vorlagen | E-mail templates built from blocks |
| Wissen | Today's screen for answers mined from conversations the advisor could not handle — "the answer queue" in this plan. It becomes part of the Brain |
| Beratungswissen | New in this plan: the German name of the Brain |
| Verbesserung | The improvement loop: suggestions, team instructions, measured effects |
| Komplettanalyse | The AI-written management report for a period |
| Gespräche | The conversation inspector |
| Konfigurator | The guided planning page built for the reference shop |
| Gutscheine | Gift vouchers |
| Einarbeitung, Probeberatung | New in this plan: the onboarding interview and the rehearsal |
