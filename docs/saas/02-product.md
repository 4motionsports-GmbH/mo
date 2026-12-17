# 02 — Product definition

> **Owner of:** what the product is and for whom; the seven modules and their scope per phase; roles and their jobs; the merchant's rhythm; the play library; vertical packs as a concept; the EU localisation scope; non-goals; the glossary; the defensibility hooks.
> **Not here:** how a module works (chapters 10 to 22); plans and prices ([`22-billing.md`](./22-billing.md)); table and contract shapes ([`03-data-model.md`](./03-data-model.md), [`04-api.md`](./04-api.md)); market and money reasoning ([`../SAAS_PLAN.md`](../SAAS_PLAN.md)).

## 1. Purpose and scope

`{{product_name}}` gives an online specialist shop its salesperson back. It advises shoppers in the storefront, remembers the shop's returning customers when they agree, writes back personally after a staff member approved the message, and reports honestly what that earned. The platform and its sub-processors process personal data only in the EU and the EFTA states ([`41-privacy-security.md`](./41-privacy-security.md) 4.4).

Claim: „Fachberatung, die sich an Ihre Stammkunden erinnert – wenn sie zustimmen.“ / "Specialist advice that remembers your returning customers – when they agree."

It replaces the "AI chat" line item and the hand work of individual follow-up. It works next to the merchant's e-mail tool, helpdesk and Shopify's own assistant.

| Attribute | Ideal customer |
| --- | --- |
| Platform and seat | A Shopify shop whose company sits in a served country (section 4.5) |
| Revenue | €500k to €10M a year; €100k to €500k by self-service only |
| Products | Need explaining: average order above about €150; 200 to 20,000 products with compatibility questions; accessories or consumables |
| Team | One to three people for marketing and service; no data team, no developer |
| Buyer | The owner or the head of e-commerce |

- **Verticals, in order of fit:** sports and fitness equipment, bikes and e-bikes, outdoor, furniture and mattresses, tools and garden, consumer electronics and hi-fi, coffee and kitchen machines, baby gear, musical instruments, pool and sauna.
- **Not for:** impulse products under about €50; shops under €100k revenue; marketplace-first sellers; merchants who want an order-status bot; regulated advice (food supplements, medical devices) without a dedicated, legally reviewed pack.

Section 7 is the capability-by-phase table. Every other chapter's own table must agree with it.

## 2. Concepts — the glossary

The English term is used in the specification and in code. The German term is the only word the `de` catalog uses for the concept. A dash means the term never appears in the user interface. A new cross-chapter term is added here first.

| English term | German UI term | Definition |
| --- | --- | --- |
| **People** | | |
| Merchant | Händler | Runs a shop; the data controller |
| Staff member | Teammitglied | Has a membership in a shop |
| Shopper | Besucher | A person in the storefront, identified or not |
| Customer | Kunde | Has a Shopify customer record |
| Lead | Interessent | Known by e-mail address, without an order; for example from a chat capture |
| **Advising** | | |
| Advisor | Berater | Module: the AI sales consultant in the storefront |
| Persona | Beraterprofil | The advisor's name, voice and form of address |
| Conversation | Gespräch | One thread between shopper and advisor |
| Recommendation | Empfehlung | One product shown as a card |
| Handover | Übergabe | The shopper asks for a person |
| Need | Bedarf | What a shopper wants to solve; a taxonomy key |
| Need profile | Bedarfsprofil | Needs and constraints collected in one conversation |
| Need taxonomy | Bedarfskatalog | The stable need keys of a vertical pack |
| Brain | Beratungswissen | Module: what the advisor knows and how it behaves |
| Advice rule | Beratungsregel | A Brain item: what to do in a situation |
| Interview | Einarbeitung | The merchant teaches the advisor in a guided dialogue |
| Rehearsal | Probeberatung | Simulated shoppers test a Brain version |
| Sign-off | Abnahme | An owner's or admin's decision that a rehearsal run counts for the go-live gate („Probeberatung abnehmen“) |
| Answer queue | Offene Fragen | Questions the advisor could not answer |
| Guided selling | Produktfinder | A fixed question flow ending in a recommendation |
| Vertical pack | Branchenpaket | One industry's knowledge as versioned data |
| **Customers** | | |
| Customers | Kunden | Module: every customer with orders, conversations, mails, facts |
| Lifecycle stage | Lebenszyklus | Position between first order and loss, measured per shop: Ohne Kauf, Erstkauf, Wiederkauf, Gefährdet, Inaktiv |
| Purchase occasion | Kaufvorgang | Orders of one customer close together in time, counted as one purchase ([`14-customers.md`](./14-customers.md)) |
| Value tier | Wertklasse | Group by spend, measured per shop |
| Customer X-ray | Kundenanalyse | First analysis of the shop's own order history |
| **Outreach** | | |
| Desk | Eingang | Module: a person decides each proposed message |
| Campaigns | Kampagnen | Module: one personal mail per recipient of an audience |
| Play | Anlass | Recipe: signal, audience rule, content brief, channel, control share, guardrails |
| Signal | Auslöser | The event or state that starts a play |
| Play run | — | One signal of one play for one customer and episode |
| Desk item | Vorschlag | One proposed action awaiting a decision |
| Approval | Freigabe | A named staff member's decision to send a draft |
| Offer | Angebot | A single-use code limited to the products shown |
| E-mail tool | Newsletter-Tool | The merchant's own e-mail marketing service, such as Klaviyo or Shopify Email |
| **Trust** | | |
| Trust | Recht & Sicherheit | Module: consent, deletion, retention, audit; its screen is the legal centre |
| Consent | Einwilligung | Agreement to e-mail marketing; one state, shared with Shopify |
| Consent ledger | Einwilligungsnachweis | Every consent change with text version, source, proof |
| Suppression | Sperrliste | An address that must not be mailed |
| Gate chain | Versandprüfung | The one function that allows or refuses a send |
| Attestation | Bestätigung | A named person confirms a legal text version |
| **Proof** | | |
| Proof | Wirkung | Module: what the product earned and cost |
| Attribution tier | Zuordnungsstufe | How sure the link between order and product is |
| Control group | Kontrollgruppe | People who deliberately get no advisor or mail |
| Verdict | Urteil | An experiment's conclusion; before it "Noch kein Urteil" / "No verdict yet" |
| Outcome label | — | Closed-list value: how a conversation, recommendation or play run ended |
| Pooled comparison | Shop-Vergleich | Aggregates of the opted-in shops of a pack |
| Benchmark | Branchenwert | A pooled figure next to the shop's own |
| Improvement suggestion | Verbesserungsvorschlag | A proposed Brain change with the number it rests on |
| Weekly digest | Wochenbericht | The Monday mail to staff of section 4.2 |
| **Plans** | | |
| Plan | Tarif | Free, Start, Grow, Scale, Enterprise |
| Allowance | Kontingent | Conversations and AI mails included per period |
| Top-up | Aufstockung | An approved extra block of allowance |
| Plan offer | Tarifangebot | Terms an operator prepares for one shop („Tarifangebot annehmen und live schalten“) |

"Tier" is never used alone. "Persona" means the advisor's persona only: section 4.1 has "roles", the rehearsal "simulated shoppers".

## 3. Requirements

### 3.1 Scope and vocabulary

- **PRD-001** [P1] The glossary must exist as `packages/i18n/glossary.json` with forbidden synonyms per term, and CI must fail when a catalog text contains one.
- **PRD-002** [P1] A capability whose phase has not ended must be behind a feature flag that is off for every production shop.
- **PRD-003** [P1] A capability in the row "Not in the product" of section 7 must not be built before [`00-decisions.md`](./00-decisions.md) records a new decision.
- **PRD-004** [P1] No content of a shop (conversations, mails, customer records, Brain) must be used to train or fine-tune a model.
- **PRD-005** [P1] Staff must receive no unsolicited mail except Desk digest, weekly digest, monthly report and event notices, each switchable per person unless legal or billing.
- **PRD-006** [P1] No workflow must require two different staff members, because a team can be one person.

### 3.2 Plays

- **PRD-007** [P2] `plays` must contain exactly the eight keys of section 4.3 with their kind and phase.
- **PRD-008** [P2] Activating a play before its phase must fail with `play_not_available`.
- **PRD-009** [P2] Every numeric threshold of a play must come from `shop_measurements` or a `shop_plays` parameter, never from a constant in code.
- **PRD-010** [P2] Below the minimum base of a measurement a play must use the pack default, and the Desk item must say so.
- **PRD-011** [P2] Every detected signal must create one `signals` row whose `episode_key` names the triggering order, conversation or product, never a calendar window.
- **PRD-012** [P3] A `service` play must forbid recommendations, offers and product links, and must pass the full gate chain until [`15-trust.md`](./15-trust.md) records a lawyer's answer.

### 3.3 Vertical packs

- **PRD-013** [P1] Every shop must have exactly one active `shop_packs` row; `general` must be assigned when the merchant picks no vertical.
- **PRD-014** [P1] A released pack version must be immutable; a change must be a new `packs` row.
- **PRD-015** [P1] The pack check in CI must fail when a pack lacks a part of section 4.4 or a German or English text.
- **PRD-016** [P1] The pack check must reject URLs, e-mail addresses, prices and Shopify ids, because a pack holds no merchant fact.
- **PRD-017** [P1] A need key must be `<dimension>.<slug>` with a dimension of section 4.4, and a released key must never be renamed or reused.
- **PRD-018** [P1] A shop must change pack or pack version only through a Brain publish; `brain_versions` must record `pack_key` and `pack_version`.

### 3.4 Localisation

- **PRD-019** [P1] Admin, widget, shopper-facing mails, website and help centre must be complete in `de` and `en`; CI must fail on a missing key.
- **PRD-020** [P1] A text missing at run time must fall back to `en`, never to a message key.
- **PRD-021** [P1] The widget must render only on storefront locales whose language is in `advisor.locales`, a subset of the supported shopper languages.
- **PRD-022** [P1] The advisor must answer in the language of the shopper's last message if supported, else in the storefront locale's language.
- **PRD-023** [P1] A shopper-facing mail must use the language of its conversation, else `customers.locale`, else the shop's primary locale, each only if supported.
- **PRD-024** [P1] Shopper-facing texts must exist in informal and formal form where the language distinguishes them, selected by `brand.address_form`.
- **PRD-025** [P1] A shop in a country that is not served must see only the screen "not available in your country" (`country_not_served`); no import must start.
- **PRD-026** [P1] A price shown to a shopper must be the amount and currency Shopify returns for that shopper's market, with the shop's price note.
- **PRD-027** [P1] The widget must stay hidden in a market whose country or currency the phase does not support, because a wrong-currency price breaks price law.
- **PRD-028** [P3] Text rendered for `de-CH` must contain no "ß" and must format amounts in the Swiss style.
- **PRD-029** [P4] A shopper language must be switched on by `i18n.shopper.<lang>` only when its catalogs, consent texts, pack translation and evaluation set exist.

### 3.5 Defensibility hooks

- **PRD-030** [P1] Every conversation must carry `conversations.outcome` from the list of section 4.6.
- **PRD-031** [P1] Every finished conversation must be analysed and carry an assessment, need keys of its Brain version's pack and, when `need_unmet`, a reason.
- **PRD-032** [P1] Every product card shown must create one `recommendations` row with the need keys of that moment and an `outcome`.
- **PRD-033** [P2] Every play run must carry `signals.outcome`, including runs held out, blocked or skipped.
- **PRD-034** [P1] An outcome label must be set by code from recorded facts and must only move up its ladder, so late events cannot downgrade it.
- **PRD-035** [P1] A shop must contribute to pooled results only while the platform flag `proof.pooling` is on, its setting `proof.pooling_opt_in` is true and its accepted agreement contains the pooling clause.
- **PRD-036** [P1] A `pooled_contributions` row must hold only counts and day values per pack, metric and month: no customer, product, text or money amount.
- **PRD-037** [P1] Switching the opt-in off must delete the shop's `pooled_contributions` and exclude it from the next benchmark run.
- **PRD-038** [P3] A benchmark must be shown only when at least five shops contributed and none supplied more than half of the observations.
- **PRD-039** [P3] Benchmarks must be shown only to contributing shops.
- **PRD-040** [P1] Every Brain publish must write a `change_log` row naming the items added, changed and removed.
- **PRD-041** [P3] The effect of a play or library rule must be computed by `packages/core` statistics and shown with base and interval, or as "no verdict yet".
- **PRD-042** [P1] A merchant's Brain items, answers and mail texts must never reach another shop or a pack without a contribution recorded per item.
- **PRD-043** [P1] The consent ledger must be exportable as an evidence file, per person and per shop, on every plan and during the offboarding grace period.
- **PRD-044** [P1] All of a shop's own data must be exportable in documented open formats, free of charge and without contacting support, on every plan.
- **PRD-045** [P1] An export must contain no pack content, no platform core text and no data of another shop.

## 4. Behaviour in detail

### 4.1 Roles and their jobs

Roles describe jobs, not permissions ([`21-auth.md`](./21-auth.md)). In a small team one person holds the first three.

| Role | Jobs | From |
| --- | --- | --- |
| Owner or head of e-commerce (the buyer) | Choose the plan; give the legal sign-off; see earnings and cost; start a test | P1 |
| Product expert | Teach the advisor; correct rehearsal transcripts; answer the answer queue | P1 |
| Desk operator (marketing or service) | Decide each proposed mail in seconds; read a customer's history | P2 |
| Shopper | Get advice; ask for a person; give or withdraw consent; ask for their data | P1 |
| Legal reviewer (the merchant's lawyer) | Check agreements, texts, sub-processors; get one person's evidence | P1 |
| Agency user | Work the Desk of several client shops | P3, if O17 confirms demand |
| Developer | Read data and events by API, webhooks, Shopify Flow | P3 |
| Platform operator (our team) | Support, alarms, incidents | P1 |

### 4.2 The merchant's day, week and month

| Rhythm | What happens | Role | From |
| --- | --- | --- | --- |
| Daily | The Desk: decide the waiting drafts. Target: ten minutes a day on the Grow allowance. A digest mail goes out only when items wait | Desk operator | P2 |
| Weekly | The digest: unmet needs by need key, products asked for but not in the catalog, objections, open answer-queue items; from P3 suggested Brain improvements | Product expert | P1 |
| Monthly | The Proof report: revenue by attribution tier, control-group results or "no verdict yet", cost, pay-back; from P3 three recommended decisions, each with its number | Owner | P2 |
| On event | Allowance at 80 % and 100 %; a new pack version; a legal text that needs a new attestation; a failed sending-domain check; a sync alarm | Owner | P1 |

Three separate promises replace one go-live date ([`20-onboarding.md`](./20-onboarding.md)). The Customer X-ray comes on the day of installation (P2). The advisor is live within days. Outreach starts after legal sign-off and sending domain.

The time per approval is unproven: the PoC has one estimate, 200 mails per operator-day. It is measured from the first pilot ([`16-outreach.md`](./16-outreach.md)).

### 4.3 The play library

A play is platform data in `plays`; a shop switches it on in `shop_plays`. Mechanics: [`16-outreach.md`](./16-outreach.md). Control share: [`18-proof.md`](./18-proof.md).

| Key | German / English name | Signal with default parameters | Kind | Phase |
| --- | --- | --- | --- | --- |
| `consultation_followup` | Beratung ohne Kauf / Consultation without purchase | A conversation with a recommendation and no order within 48 hours | marketing | P2 |
| `accessory_gap` | Zubehör fehlt / Accessory gap | Bought a main product, not the accessory its returning buyers most often add; inside the measured accessory window | marketing | P2 |
| `second_purchase` | Zweitkauf-Fenster / Second-purchase window | One order so far; seven days before the median repurchase day of the value tier | marketing | P2 |
| `consumable_due` | Nachkauf fällig / Consumable due | The measured reorder interval of a bought consumable is reached | marketing | P3 |
| `high_value_quiet` | Top-Kunde wird still / High-value customer going quiet | Top value tier; twice the customer's own median order interval has passed | marketing | P3; letter P4 |
| `setup_help` | Starthilfe nach Lieferung / Set-up help | Day 3 after delivery of a product flagged as needing set-up | service | P3 |
| `back_in_stock` | Wieder da / Back in stock | A product the customer asked about is available again, or its successor is listed | marketing | P3 |
| `welcome` | Willkommen / Welcome | Double opt-in confirmed, no order yet; with a personal first-purchase offer | marketing | P3 |

Rules, each learned in the PoC:

1. **Measure, do not assume.** The PoC assumed larger purchases mean longer waits; the orders showed the opposite (PRD-009, PRD-010).
2. **The key names the episode.** A weekly key recreates items the operator already skipped (PRD-011).
3. **Personal mail only** through P3. No play sends by itself before the autopilot of P4.
4. **`welcome` waits for the automation check** of [`20-onboarding.md`](./20-onboarding.md). In the PoC a consent written to Shopify started the shop's own welcome mail, and a shared code leaked. The offer is one personal code per normalised address, in a mail of its own: the confirmation mail carries no advertising.

### 4.4 Vertical packs

A pack is data, not code: a file `packs/<pack_key>/<version>.json`, released as an immutable row in `packs`. Format and publish flow: [`13-brain.md`](./13-brain.md). A pack has ten parts.

| Part | Content |
| --- | --- |
| Need taxonomy | Need keys in five fixed dimensions, with labels and synonyms |
| Discovery questions | What a good salesperson asks per need, and when to stop |
| Compatibility concepts | What must fit what: sizes, standards, connectors |
| Safety and care notes | What the advisor must add or must never say, including health and healing claims |
| Advice modes | First purchase, upgrade, replacement, gift |
| Simulated shoppers | Shoppers with a need profile and a goal, for the rehearsal |
| Evaluation conversations | Scripted cases with the expected behaviour |
| Analysis categories | Topic and objection lists for conversation analysis |
| Play parameters | Default thresholds for shops with little history; from P4 pack plays and a seasonal calendar |
| Measurement fallbacks | Values for the shop measurements of [`14-customers.md`](./14-customers.md) while a shop's own history is below the minimum base |

The five need dimensions are the same in every pack, so shops of different packs stay comparable.

| Dimension | Meaning | Example key in a bike pack |
| --- | --- | --- |
| `goal` | What the shopper wants to achieve | `goal.daily_commute` |
| `user` | Who it is for: experience, body, age | `user.beginner` |
| `constraint` | Space, budget, time, fit with things owned | `constraint.budget_limit` |
| `concern` | A risk or objection: safety, durability, delivery | `concern.theft` |
| `occasion` | Why now: gift, season, replacement | `occasion.replacement` |

1. **One pack per shop** through P3; `general` when none fits, because every shop needs a pooling group.
2. **Four layers:** platform core, pack, the merchant's Brain, session. A merchant's change is a Brain item, never a pack edit.
3. **Versions:** an integer per pack; states `draft`, `released`, `retired`. A new version creates a Brain draft in every shop on the pack.
4. **Stable keys:** added, or retired with `retired_in` and an optional `merged_into`. A need outside the taxonomy is `other`, with a note that stays in the shop.
5. **Size.** Default: at most 150 need keys, because the small model classifies against the whole list in one call.
6. **Per phase.** P1: `general` and one pack per pilot, written by the platform team with the pilot. P3: further packs. No PoC-derived pack content before O1 is answered.

### 4.5 Localisation scope

**Languages**

| Surface | P1 to P3 | P4 |
| --- | --- | --- |
| Merchant app and mails to staff | de, en | de, en |
| Widget, advisor, shopper-facing mails, link pages | de, en | + fr, nl, it, es, pl |
| Consent and legal texts for shoppers ([`15-trust.md`](./15-trust.md)) | de, en per served country | per added country and language |
| Vertical packs | de, en | translated before a language is switched on |
| Website, pricing page, help centre | de, en | de, en |
| Developer documentation | en | en |
| App Store listing, from P3 | en, de | en, de |

- Staff language: the Shopify or account setting. German variants give `de`, all others `en`.
- The supported shopper languages are one constant in `packages/i18n`. `de-AT` and `de-CH` fall back to `de`, any `en-*` to `en`.
- German admin, website, help centre and agreements say "Sie". Default, because it is the safe form for business software. Shopper-facing copy follows `brand.address_form`.
- A missing first name gives a neutral greeting ("Guten Tag," / "Hello,"). In the PoC 1,481 such recipients read the gap in a bulk mail that had already gone out.

**Countries.** A country is served when `jurisdiction_policies` holds an active row for it ([`15-trust.md`](./15-trust.md)). The legal brief covers ten EU countries; Swiss law is not researched.

| | P1 and P2 | P3 and P4 |
| --- | --- | --- |
| Merchant's country (`shops.country_code`) | Germany, Austria | Target: all EU and EEA countries and Switzerland, each once its row is active |
| Recipients of outreach | Germany, Austria | Every served country |
| Shoppers the advisor serves | Everyone on a supported locale and market | The same |

**Currencies, prices and VAT**

| Topic | Rule |
| --- | --- |
| Storefront currency | P1 and P2: the shop's primary market only. P3: every market of a served country, from Shopify's contextual prices |
| Price shown to a shopper | Shopify's amount for the market; never converted, rounded or computed by us |
| VAT | The total price including VAT, as on the product page, with the note "inkl. MwSt., zzgl. Versand" / "incl. VAT, plus shipping". Tax-exclusive shop: "zzgl. MwSt. und Versand" / "plus VAT and shipping". Stored in `brand.price_note` |
| Base price | Shown as on the product page, when Shopify supplies a unit price for the variant |
| Reduced price | "Was / now" or a percentage only against the lowest price of the last 30 days, from `variant_prices` ([`11-advisor.md`](./11-advisor.md)) |
| Figures for the merchant | Shop currency; net and gross apart and labelled; an order in another currency counts with Shopify's shop-currency amount |
| Benchmarks | Rates and day values only. The product never converts a currency |

### 4.6 Outcome labels

| Unit | Column | Values, lowest to highest | Set from |
| --- | --- | --- | --- |
| Conversation | `conversations.outcome` | `no_recommendation`, `recommended`, `contact_captured`, `handed_over`, `cart_built`, `purchased` | Conversation events; `purchased` when `proof.attributeOrder` links an order |
| Recommendation | `recommendations.outcome` | `shown`, `clicked`, `carted`, `purchased` | Widget events and order lines |
| Play run | `signals.outcome` | `detected`; then `held_out`, `blocked` or `proposed`; then `skipped`, `expired` or `sent`; then `clicked`; then `ordered` | Gate chain, approvals, message events, orders |

- The highest value reached wins. A held-out run stays `held_out`; Proof compares its orders with the contacted group.
- Unsubscribes, complaints, bounces and refunds are facts in `message_events` and `refunds`. They never overwrite a label.
- The **assessment** is not an outcome label. The small model classifies against a closed list: `need_met`, `need_unmet`, `dropped_off`, `not_a_consultation`, `unclear`. Code counts.
- `need_unmet` carries a reason: `not_in_catalog`, `out_of_stock`, `knowledge_gap`, `price`, `policy`, `needs_person`, `other`.
- Analysis runs for every finished conversation. In the PoC it was a button, and 36 % were analysed.

### 4.7 Defensibility hooks

The product becomes harder to replace because it holds history a competitor cannot recreate, never because data is held back. Seven structures exist from the first version.

| # | Hook | What accumulates | Tables | Events and jobs | Collects from | Visible from |
| --- | --- | --- | --- | --- | --- | --- |
| H1 | Need taxonomy | A demand map by need key | `packs`, `shop_packs`, `need_profiles`, `conversation_analyses`, `answer_queue_items`, `recommendations` | `advisor.conversation.finished`; job `advisor.conversation.analyze` | P1 | P1, weekly digest |
| H2 | Outcome labels | What each conversation, recommendation and play run led to | `conversations`, `recommendations`, `signals`; sources `attributions`, `handovers`, `approvals`, `message_events` | `advisor.conversation.finished`, `proof.order.attributed`, `outreach.signal.detected`, `outreach.message.sent` | P1; play runs P2 | P1 |
| H3 | Pooled results and benchmarks | Aggregates of the opted-in shops of a pack | `metric_snapshots`, `pooled_contributions`, `benchmarks`, `holdout_assignments`, `experiment_results`, `processing_agreements` | Jobs `proof.metrics.snapshot`, `proof.benchmarks.compute`; `proof.experiment.concluded` | P1 per shop; pooled once cleared | P3 |
| H4 | Play and rule library with measured effect | Which plays and rules worked | `plays`, `shop_plays`, `signals`, `brain_items`, `change_log`, `improvement_suggestions`, `experiments`, `experiment_results` | `brain.version.published`, `proof.experiment.concluded` | P1 change log; P2 plays | P3 per shop; P4 across shops |
| H5 | Pack versions | The lineage of Brain versions, conversations and evaluation runs | `packs`, `shop_packs`, `brain_versions`, `eval_sets`, `eval_runs` | `brain.version.published` | P1 | P1 |
| H6 | Consent ledger | The merchant's legal evidence per address | `consent_events`, `consent_texts`, `doi_requests`, `suppressions`, `attestations` | `trust.consent.changed` | P1 | P1 |
| H7 | Full export | Nothing: it proves that staying is a choice | `exports` | Job `trust.export.build` | P1 | P1 |

**H3.** The legal brief allows pooled data only if it is anonymous and cleared by the lawyer. Until [`41-privacy-security.md`](./41-privacy-security.md) records that answer, `proof.pooling` stays off and figures stay inside each shop. The pooling group is the `pack_key`, across versions. `proof.metrics.snapshot` writes a shop's contribution per metric and month. `proof.benchmarks.compute`, a monthly platform job, applies PRD-038. Metric keys, intervals and the standing holdout: [`18-proof.md`](./18-proof.md). The first benchmark set:

- share of conversations with outcome `purchased`, and share with assessment `need_unmet`;
- the five most frequent unmet need keys;
- double-opt-in confirmation rate;
- order rate of every run that reached the draw against `held_out` per play (intention to treat); the rate of `sent` runs alone is a secondary figure ([`18-proof.md`](./18-proof.md));
- median days to the second order.

**H4.** A Brain item carries `origin` (`pack`, `draft`, `interview`, `rehearsal`, `answer_queue`, `suggestion`, `manual`) and, when it stems from a pack, a `library_key`. Only items with a `library_key` are compared across shops. From P4 a merchant may contribute a rule; after review it enters the next pack version.

**H7.** One ZIP file with CSV and JSON Lines files and a schema file. The EU Data Act requires switching without an exit fee; periods, link and retention: [`15-trust.md`](./15-trust.md).

- P1: the Brain in all versions, conversations with messages and labels, recommendations, the consent ledger with proofs, settings, the audit log.
- P2 adds customers with facts and profiles, mirrored orders, play settings, mail templates, drafts, sent messages with events, attributions, experiments, metrics, reports.
- P3 offers the same data through the public API.

**PoC reference** (rules, not code): `src/lib/customer-signals.mjs` · `docs/REPURCHASE_ANALYSIS.md` · `docs/ORDER_ATTRIBUTION.md` · `docs/IMPROVEMENT_LOOP.md` · `docs/CONSENT_FLOW.md` · `docs/FEATURE_INVENTORY.md` (for the sign-off of section 7).

## 5. Data

This chapter owns no table. It fixes what the hooks need; the owner chapters and [`03-data-model.md`](./03-data-model.md) define shapes, retention and erasure.

| Table | Owner | Required by this chapter | pii |
| --- | --- | --- | --- |
| `packs` (platform) | 13 | One row per `(pack_key, version)`; `status`; `content jsonb` with the ten parts | none |
| `shop_packs` | 13 | `pack_key`, `pack_version`, `active`; one active row per shop | none |
| `brain_versions` | 13 | `pack_key`, `pack_version` | none |
| `brain_items` | 13 | `origin`, `library_key` (nullable) | none |
| `change_log` | 13 | Per publish: `brain_version_id`, `items_added`, `items_changed`, `items_removed`, actor | identifier |
| `conversations` | 11 | `outcome`, `brain_version_id` | behaviour |
| `conversation_analyses` | 11 | `assessment`, `need_keys text[]`, `unmet_need_key`, `unmet_reason` | behaviour |
| `need_profiles` | 11 | `need_keys text[]` | behaviour |
| `recommendations` (new) | 11 | Per product shown in a card: `conversation_id`, `message_id`, `product_id` and `variant_id` (nullable, set to null when the product or variant is deleted), `need_keys text[]`, `position`, `outcome`, `is_test` | behaviour |
| `signals` | 16 | `play_key`, `customer_id`, `episode_key`, `outcome`; unique on `(shop_id, play_key, customer_id, episode_key)` | behaviour |
| `pooled_contributions` | 18 | `pack_key`, `metric_key`, `period_start`, `numerator`, `denominator`, `value_days` | none |
| `benchmarks` (platform) | 18 | `pack_key`, `metric_key`, `period_start`, `shop_count`, `value`, `interval_low`, `interval_high` | none |

## 6. Interfaces

| Kind | Name | Meaning |
| --- | --- | --- |
| Setting | `brand.address_form` | `formal` (default) or `informal`; the onboarding asks |
| Setting | `brand.price_note` | Price note per language; defaults in section 4.5 |
| Setting | `advisor.locales` | Languages on which the widget renders; default: the shop's primary locale if supported |
| Setting | `proof.pooling_opt_in` | Boolean, default `false` |
| Feature flag | `i18n.shopper.<lang>` | Switches on one P4 shopper language |
| Feature flag | `proof.pooling` | Allows contributions; off until the lawyer's clearance is recorded |
| Feature flag | `proof.benchmarks` | Shows benchmarks; off until P3 |
| Job (new) | `proof.benchmarks.compute` | Monthly, platform role: reads `pooled_contributions`, writes `benchmarks` |
| Error codes | `country_not_served`, `play_not_available` | PRD-025, PRD-008 |
| File | `packages/i18n/glossary.json` | PRD-001 |

No entitlement key may gate the export or the consent ledger. All other keys: [`22-billing.md`](./22-billing.md). This chapter adds no event.

## 7. Scope by phase

Advisor, Brain and Customers are the entry product; Desk, Campaigns and Proof are why merchants stay; Trust runs through all. ● means complete for the phase; text names the part that exists. † marks a capability the PoC had and the product postpones or drops: the list the owner signs off (O13). Languages, countries and currencies per phase are in section 4.5. P1 and P2 swap if both prospects want outreach first (O3).

| Module | Capability | P1 | P2 | P3 | P4 |
| --- | --- | --- | --- | --- | --- |
| Advisor | Consultation: streaming, need profile, cards, comparison, cart link, handover | ● | ● | ● | ● |
| | Page context and proactive nudges | context | + nudges | ● | ● |
| | Memory for returning customers (proven identity and consent) | – | ● | ● | ● |
| | Order status in chat †; guided selling flows † | – | – | ● | ● |
| | Voice †; suggestion of a physical store † | – | – | – | ● |
| Brain | Catalog mirror, Brain draft, editor, versions, publish | ● | ● | ● | ● |
| | Interview and rehearsal | with us | with us | self-service | ● |
| | Vertical packs | `general`, pilot packs | same | further packs | pack plays, contributed rules |
| | Answer queue with publishing to product pages †; improvement suggestions with measured effect † | – | – | ● | ● |
| | Brain published to external agent channels | – | – | – | if Shopify offers a way |
| Customers | Mirror, order ledger, facts, lifecycle stage, value tier | customer rows for linked visitors and captured addresses; order ledger of the last 60 days | ● | ● | ● |
| | Customer X-ray | – | ● | free before payment | ● |
| | List, detail, timeline, AI profile | – | ● | + questions about a customer | ● |
| | Identity: link codes, merge | visitor links through the sign-in grant | ● | + customer account extension | ● |
| | Tags and segments written to Shopify | – | – | ● | ● |
| Desk | Drafts with checks; approve, edit, skip, schedule | – | list | + keyboard mode | + autopilot |
| | Plays | – | 3 | 8 | + pack plays |
| | Offers | – | ● | + welcome offer | ● |
| | Letters †; inbound mail with reply drafts † | – | – | – | ● |
| Campaigns | Audience campaigns with one personal mail per recipient † | – | – | ● | ● |
| | Route to the merchant's e-mail tool: segments and events | – | – | ● | ● |
| | Mail designs from brand tokens | 1 | 1 | 2 | 2 |
| Proof | Attribution ledger with tiers; AI cost shown | ● | ● | ● | ● |
| | Conversation inspector, feedback, automatic analysis, weekly digest | ● | + mail rating | ● | ● |
| | Home summary and one analytics page | advisor | + customers, outreach | ● | ● |
| | Control groups | – | visitor split, time-boxed tests, control share per play | ● | ● |
| | Monthly report with pay-back | – | ● | + recommended decisions | ● |
| | Pooled contributions and benchmarks | per-shop figures | pooled, once cleared | benchmarks | + rule library across shops |
| Trust | Consent ledger, double opt-in, suppression | capture form | + write-back to Shopify, evidence import | ● | ● |
| | Erasure, data requests, retention, offboarding | what the shop holds, tombstones | + mirror | + Shopify side | ● |
| | Export | P1 set | P2 set | + public API | ● |
| | Legal centre, attestations, audit log, AI disclosure | ● | ● | ● | ● |
| Platform | Onboarding | with us | with us | self-service | ● |
| | Agency view across shops | – | – | only if O17 | – |
| Later, undecided | Per-recipient AI images †; per-recipient product bundles †; gift vouchers †; AI mail designer †; mail block editor †; products likely next and similar customers on the customer page †; a per-customer override of the mail language †; staff view at the point of sale; WhatsApp channel; a second shop platform (not before 30 paying shops) | – | – | – | undecided |
| Not in the product | Helpdesk or ticket system; newsletter editor and bulk newsletters †; live countdown images in mails † (a deadline is a date, [`17-messaging.md`](./17-messaging.md)); copying a draft to send it outside the product †; SMS; pop-ups; loyalty; reviews; revenue-share pricing; sending without human approval in the first year; prices computed per person; model training on merchant data; merchants outside the served countries | – | – | – | – |

## 8. Privacy, security and failure behaviour

- Need keys, outcome labels and assessments describe a person's behaviour. They inherit class, retention and erasure of their row.
- Pooled data is aggregate only. Opt-in, the five-shop rule, the half-share rule and the absence of money amounts keep a merchant from reading a competitor's figure. Pooling for our own purposes would make `{{company}}` a controller unless the data is anonymous; the lawyer answers first.
- A merchant's Brain, answers and mail texts are confidential. They enter no other shop's prompt, no pack and no benchmark (PRD-042).
- Unsupported country, locale, market or currency: the product refuses (blocked screen, hidden widget) and never guesses.
- A failed analysis, benchmark or export job retries and changes nothing. Outcomes stay; the last benchmarks stay, shown with their date; the merchant sees the export's state in plain language.

## 9. Acceptance checks

1. A `de` catalog that calls the Desk "Posteingang" fails CI.
2. `plays` holds the eight keys; activating `welcome` in a P2 build returns `play_not_available`.
3. A pack with a URL, a missing German label or a renamed released key fails the pack check.
4. An order event arriving before the cart event ends in `purchased`; a later `clicked` does not downgrade it.
5. In P1 a shop with locales `de` and `fr` shows the widget on `de` only.
6. A shop in the `US` sees the blocked screen; no import job is enqueued.
7. A tax-exclusive shop shows the net price note; the card price equals the fixture's contextual price.
8. Pooling: with `proof.pooling` off nothing is contributed. Four shops give "not enough shops yet"; five with one at 60 % stay hidden; five balanced show to contributors only. Opt-out deletes the contributions.
9. Shop A's export holds no row of shop B and no pack text, and works on the Free plan.
10. One user alone completes interview, rehearsal sign-off, approval and send.

## 10. Open points

- OPEN (owner): the verticals of the pilot packs (O1, O3) and the further packs of P3. Default: `general` plus one pack per pilot; P3 packs chosen from the waiting list.
- OPEN (owner): the new German terms Anlass, Kundenanalyse, Branchenwert, Urteil. Default: as in section 2, tested with five merchants.
- OPEN (owner): "Sie" or "du" in admin, website and help centre; the PoC's admin said "du". Default: "Sie".
- OPEN (owner): the pooling rule: five shops, half share, contributors only (O16). Default: as written.
- OPEN (owner): sign-off of every † row of section 7 (O13).
- To verify at build time: the Shopify fields for tax-inclusive prices, unit price, customer locale and shop-currency order amounts. The Shopify brief confirms only contextual prices per market.
- To verify at build time: the EU model's quality in fr, nl, it, es and pl; Swiss law before Switzerland is served.
- To verify with the lawyer ([`41-privacy-security.md`](./41-privacy-security.md)): the price note of tax-exclusive shops; a service play without marketing consent. For pooled data: the anonymisation standard and our role (question 14 of the legal brief).
