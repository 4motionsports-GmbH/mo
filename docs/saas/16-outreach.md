# 16 — Desk and Campaigns

> **Owner of:** personal outreach from signal to sent mail — plays as data and the definition of each play, signal detection, Desk items, draft generation, the precomputed checks and their fixes, the review flow and its time measurement, approval and the send pipeline up to `mail.deliver`, scheduling and the frequency-cap settings, single-use discount codes, honest-offer rules, campaigns and the audience specification, the mechanics of the control share, the content of the outreach digests, replies, the route to the merchant's e-mail tool, the autopilot policy.
> **Not here:** play names and phases ([`02-product.md`](./02-product.md)), facts, measurements and profiles ([`14-customers.md`](./14-customers.md)), consent, the inside of the gate chain, attestations, retention windows ([`15-trust.md`](./15-trust.md)), the mail document's blocks, rendering, delivery, the send window, link hosts, delivery events, warm-up and pause rules ([`17-messaging.md`](./17-messaging.md)), attribution and the statistics of control groups ([`18-proof.md`](./18-proof.md)), screens, shortcut registry, permissions ([`19-admin-app.md`](./19-admin-app.md)), allowances ([`22-billing.md`](./22-billing.md)).

Vendor and legal facts come from the briefs in [`research/`](./research/). What they do not confirm is listed in section 10.

## 1. Purpose and scope

The module turns what a shop knows about a customer into one personal mail that a staff member approves in seconds. A play detects the moment, the writer model drafts the prose, code adds everything with legal or monetary weight, a person decides, and one pipeline sends exactly once.

| Capability | Phase |
| --- | --- |
| Plays as data; three plays; hourly detection; Desk items; drafts with checks and fixes; review as a list; approve, schedule, skip, snooze, regenerate, edit; the send pipeline; scheduling and frequency caps; single-use codes and the offer page; control share per play; manual mail; test send; Desk digest; replies to the merchant's mailbox | P2 |
| The other five plays; keyboard mode and bulk actions; campaigns; the route to the merchant's e-mail tool | P3 |
| Autopilot with sampled review; replies as Desk items; letters as a channel; pack plays | P4 |

## 2. Concepts

The glossary of chapter 02 defines play, signal, play run, Desk item, approval and offer. This chapter adds:

- **Rule** — a pure function that decides whether a play fires for one customer. Rules are code; their parameters are data.
- **Candidate** — a rule result before gates, caps and the control-share draw.
- **Episode key** — the record that triggered a run: an order, a conversation, a product in a conversation, a consent event.
- **Mail document** — the ordered blocks of chapter 17 that make up one mail. Code fills every block except the prose.
- **Check, verdict, fix** — a precomputed test of a draft; the worst check result; one action that repairs a check.
- **Fingerprint** — a hash of what a member approved. A different hash at send returns the mail to review.
- **Held-out run** — a play run or campaign recipient that the control share keeps without a mail.

## 3. Requirements

### 3.1 Plays and signals

- **OUT-001** [P2] Every play must be a `plays` row whose `definition` passes the `PlayDefinition` schema of section 4.1 in CI and on load.
- **OUT-002** [P2] A signal rule must be a pure function in `packages/core` over facts, parameters and an injected time.
- **OUT-003** [P2] Switching a play on must fail with `play_not_ready` and name the first missing precondition of section 4.3.
- **OUT-004** [P2] `outreach.signals.detect` must run per shop every 60 minutes and after each `customers.facts.compute`; a repeated run must create no second `signals` row.
- **OUT-005** [P2] A candidate that the gate chain refuses permanently must become `blocked` with the gate's code, without a Desk item, a draft or a model call.
- **OUT-006** [P2] A candidate refused only temporarily (frequency cap, allowance, daily item cap, another open item) must stay `detected` until it passes or its window closes (`window_closed`).
- **OUT-007** [P2] A person must have at most one play or campaign item in `open`, `snoozed` or `scheduled`.
- **OUT-008** [P2] `signals.evidence` must name every threshold with its source: `measured` with the base size, `pack_default` or `param`.

### 3.2 Desk items

- **OUT-009** [P2] A candidate that passes the gates and the draw must create one `desk_items` row, set the outcome `proposed` and enqueue `outreach.draft.generate` in one transaction.
- **OUT-010** [P2] A Desk item must change state only by the transitions of section 4.4; any other request must answer `409 already_decided`.
- **OUT-011** [P2] `outreach.desk.sweep` must reopen due snoozes, expire items past `expires_at` and resolve items whose reason is gone; no read path may write.
- **OUT-012** [P2] An item's reason must be rendered from `reason_key` and `evidence` by a catalog template, never written by a model.
- **OUT-013** [P2] Opening an item for review must lock it for that member for 2 minutes, renewed while open.

### 3.3 Drafts

- **OUT-014** [P2] The writer prompt must contain only the inputs of section 4.5 and never a name, an address, a phone number, an order number, an amount or a Shopify id.
- **OUT-015** [P2] The writer's answer must pass the strict JSON schema of section 4.5; a failing answer must be retried once, then the draft is `failed`.
- **OUT-016** [P2] Greeting, product cards, prices, offer, button, signature and legal footer must be blocks that code fills and no edit can change or remove.
- **OUT-017** [P2] A regeneration must keep the stored products and offer unless the member changed them, so that prose, cards and checks cannot drift apart.
- **OUT-018** [P2] An item must accept at most 5 regenerations (`regenerate_limit`).
- **OUT-019** [P2] No draft must be generated once open drafts plus mails sent in the period reach the allowance.
- **OUT-020** [P2] Every draft must store the model call id, prompt version, Brain version and a hash of its inputs.

### 3.4 Checks

- **OUT-021** [P2] All checks must come from one pure function `evaluateChecks`, used for the screen, at approval and at send.
- **OUT-022** [P2] Every check must return `ok`, `hint` or `blocked`, a message key with values, and at most one fix.
- **OUT-023** [P2] Checks older than 15 minutes must be recomputed before a draft is shown or approved.
- **OUT-024** [P2] A fix must be one idempotent server action that changes the draft, raises its version and re-runs every check.

### 3.5 Review and approval

- **OUT-025** [P2] An approval must name the draft version the member saw; a different current version must answer `409 conflict`.
- **OUT-026** [P2] An approval must answer `check_failed` or `gate_refused` while a check is `blocked` or the gate chain refuses.
- **OUT-027** [P2] Approve and schedule must act on exactly one item per request in every phase, because an approval is one person's decision about one mail.
- **OUT-028** [P2] An approval must be withdrawable while its message is `queued`; an immediate send must wait 10 seconds for that.
- **OUT-029** [P2] Every approval must store `review_ms` as section 4.8 defines.
- **OUT-030** [P3] In keyboard mode every review action must have a single key that is inactive in text fields, in dialogs and with a modifier.
- **OUT-031** [P3] Bulk actions must be limited to skip, snooze, assign and regenerate.

### 3.6 Sending

- **OUT-032** [P2] Every non-transactional mail to a customer must reach `mail.deliver` only through `outreach.send`.
- **OUT-033** [P2] The send job must be safe to run twice for one message: at most one discount code and one accepted delivery may result.
- **OUT-034** [P2] Before `mail.deliver`, the job must re-check approval, blocking checks and the gate chain with consent read fresh, and stop on any refusal or error.
- **OUT-035** [P2] A retry must reuse the approval's `outbound_messages` row and a new approval must create a new row, because chapter 17 derives the provider's idempotency key from its id.
- **OUT-036** [P2] A message that is `sending`, `uncertain` or accepted must never return to review; only the reconcile job of chapter 17 settles an open outcome.
- **OUT-037** [P2] The send job must write the customer's current address to the message before delivery.
- **OUT-038** [P2] Acceptance must mark the item `sent`, raise the signal outcome, call `billing.count` and insert `outreach.message.sent` in one transaction, exactly once per message.

### 3.7 Scheduling and caps

- **OUT-039** [P2] A send time outside the send window of chapter 17 must move to the window's next opening and be shown to the member before the approval.
- **OUT-040** [P2] A send time must lie at most 30 days ahead, before the item's expiry and at least 48 hours before a fixed offer end.
- **OUT-041** [P2] The frequency count must include every non-test marketing message that is `queued`, `sending`, `uncertain` or accepted, across plays, campaigns and manual mails.
- **OUT-042** [P2] A cap value of `0` must switch that cap off and never block every send.

### 3.8 Offers

- **OUT-043** [P2] A discount code must be created only by the send job, never at draft, preview, test send or approval.
- **OUT-044** [P2] A code must be single-use, not combinable, limited to its Shopify customer where one exists, and scoped to exactly the mail's products and variants.
- **OUT-045** [P2] A mail with an offer must not reach `mail.deliver` before the code's `shopify_outbox` row is `done`; after 30 minutes the item must return with `offer_not_created`.
- **OUT-046** [P2] Offer value, code and deadline must be printed only by the offer block, from the `discount_codes` row.
- **OUT-047** [P2] An offer's value must be the play's or campaign's value for all its recipients, at most `outreach.offer.max_percent`; no model and no score may set it per person.
- **OUT-048** [P2] A remaining time must appear only on the offer page, computed per request and rounded down to whole hours; a mail must state only the deadline.
- **OUT-049** [P2] A struck-through price must appear only where `advisor.priceReduction` of [`11-advisor.md`](./11-advisor.md) reports a reduction.
- **OUT-050** [P2] An order carrying a code of `discount_codes` must set it `redeemed`; the nightly sweep must re-match the orders of the last 35 days.
- **OUT-051** [P3] The `welcome` play must issue at most one offer per shop and normalised e-mail address, enforced by a unique index.

### 3.9 Control share

- **OUT-052** [P2] The draw must happen after the gate chain passed and before any model call, by a keyed hash of scope and customer.
- **OUT-053** [P2] An assignment must be stored and reused for the same customer and scope; a changed share must apply to unassigned customers only.
- **OUT-054** [P2] A held-out run must create no Desk item, draft, mail, usage count or push to another tool.

### 3.10 Campaigns

- **OUT-055** [P3] An audience specification with an unknown field, operator or value must be rejected with `audience_invalid`.
- **OUT-056** [P3] Audience matching must apply the gate chain to every person, so that a specification narrows an audience and never widens it.
- **OUT-057** [P3] The audience preview must return the funnel of section 4.12 without a model call and without storing recipients.
- **OUT-058** [P3] Starting a campaign must materialise one `campaign_recipients` row per customer, once, and every recipient must get an own draft and Desk item.
- **OUT-059** [P3] A campaign must create at most `daily_draft_limit` drafts per day; the start dialog must state recipients, days of review and allowance use.

### 3.11 Digests and replies

- **OUT-060** [P2] The Desk digest must hold counts and links only, no customer name, address or mail text, and must not be sent when nothing waits.
- **OUT-061** [P2] A play must not be switched on while the shop's default sender identity has no confirmed reply address.

### 3.12 Route to the e-mail tool

- **OUT-062** [P3] A push must cover only persons whose consent is `subscribed`; a consent change must remove the person's pushed values.
- **OUT-063** [P3] A push must never contain conversation text, mail text, profile text, an amount or a discount code.
- **OUT-064** [P3] Every push to an e-mail tool must be a target-state row in `integration_outbox` with the retry policy of the Shopify outbox.

### 3.13 Autopilot

- **OUT-065** [P4] Autopilot must be switchable only per play, by an owner or admin with an attestation, and only while the play qualifies by section 4.16.
- **OUT-066** [P4] Autopilot must approve only an unedited draft whose every check is `ok`, and record `mode = autopilot` with the policy version.
- **OUT-067** [P4] At least 10 % of the drafts autopilot could approve, drawn by a keyed hash, must go to manual review.
- **OUT-068** [P4] Autopilot must switch itself off on a breaker of section 4.16 and notify owners and admins.

## 4. Behaviour in detail

### 4.1 Plays as data

`plays.definition` is JSON; the Zod schema `PlayDefinition` in `packages/contracts` is its binding form. One released version exists per key and is immutable. A shop's choices live in `shop_plays`.

```json
{
  "key": "second_purchase", "version": 1, "kind": "marketing", "phase": 2, "channel": "email",
  "signal": {
    "rule": "second_purchase_window", "triggers": ["schedule"], "episode": "order",
    "params": {
      "median_days": { "from": "measurement", "key": "repurchase_median_days", "by": "value_tier" },
      "lead_days":   { "from": "param", "default": 7,  "min": 0, "max": 30 },
      "tail_days":   { "from": "param", "default": 14, "min": 7, "max": 60 }
    }
  },
  "audience": { "version": 1, "orders_count": { "min": 1, "max": 1 } },
  "content": { "brief": "plays.second_purchase.brief",
               "products": { "strategy": "next_purchase", "max": 3 }, "cta": "shop", "length": "standard" },
  "offer": { "allowed": true,
             "percent":    { "from": "param", "default": 0, "min": 0, "max": 50 },
             "valid_days": { "from": "param", "default": 7, "min": 3, "max": 30 } },
  "control_share": { "default": 0.2, "min": 0, "max": 0.5 },
  "guardrails": { "forbid": [], "daily_item_cap": 25, "priority": 55, "item_ttl": "window_end" }
}
```

| Field | Rule |
| --- | --- |
| `kind` · `channel` | `marketing` or `service` · `email` (`letter` reserved for P4) |
| `signal.rule` | A rule function in `packages/core/outreach/rules`; a closed set |
| `signal.triggers` | `schedule`, plus events that enqueue an early detection for one customer or product |
| `signal.episode` | `order`, `order_product`, `conversation`, `conversation_product` or `consent` |
| `signal.params.*` | `{ from: "measurement", key, by? }` reads `shop_measurements`; `{ from: "param", default, min, max }` may be changed in `shop_plays.params` |
| `audience` | An audience specification (section 4.12), applied in addition to the rule |
| `content.brief` | Key of a versioned platform prompt text: goal, must mention, must not mention |
| `content.products` | `strategy`: `as_recommended`, `accessories`, `next_purchase`, `reorder`, `named`, `none`; `max` 0 to 3 |
| `content.cta` · `length` | `advisor` (the advisor deep link of chapter 12), `product`, `shop`, `none` · `short` (at most 90 words) or `standard` (at most 180) |
| `offer` | Default 0 %, because a discount is a deliberate choice |
| `guardrails` | `forbid` (`recommendations`, `offer`, `product_links`), `daily_item_cap`, `priority` 0 to 100, `item_ttl` |

A measurement that chapter 14 marks as below its minimum base is replaced by the pack's play parameter of the same key (PRD-010). A pack play (P4) may only combine existing rules with other parameters and briefs.

### 4.2 The play library

Figures in brackets are parameter defaults stored in the definition. Measurement keys are owned by chapter 14.

| Play | The rule fires when | Episode key | Products · button | Item ends | Priority |
| --- | --- | --- | --- | --- | --- |
| `consultation_followup` | A finished conversation of an identified customer has a recommendation; `wait_hours` (48; 24–168) have passed; no order since; no open handover; the assessment is not `not_a_consultation` | `conversation:<id>` | The recommended variants, last mentioned first, at most 3 · `advisor` | `window_days` (10) after the conversation | 80 |
| `accessory_gap` | The last order holds a product with measured accessories (`accessory_pairs`) the customer does not own; days since the order lie inside `accessory_window` | `order:<id>` | Accessories by measured attach rate, at most 3 · `product` | End of the window | 60 |
| `second_purchase` | Exactly one valid order; days since it lie between `repurchase_median_days` of the value tier minus `lead_days` (7) and plus `tail_days` (14) | `order:<id>` | `next_purchase`, at most 3 · `shop` | Median plus tail | 55 |
| `consumable_due` | A bought product has a measured `reorder_interval_days`; days since that purchase lie between 0.9 and 1.5 times the interval; not bought again | `order_product:<order>:<product>` | The same variant · `product` | 1.5 times the interval | 60 |
| `high_value_quiet` | Top value tier; days since the last order exceed twice the customer's own median interval (`own_median_gap_days`, three purchase occasions or more), else twice the tier median (`repurchase_median_days` of the tier); at most `max_days` (730) | `order:<id>` | `next_purchase`, at most 3 · `advisor` | 30 days | 70 |
| `setup_help` | `delay_days` (3) after delivery of a product flagged as needing set-up; without a delivery event, fulfilment plus `transit_days` (3) | `order:<id>` | None · `none` | Day 10 after delivery | 65 |
| `back_in_stock` | A variant the customer asked about while it was unavailable, in a conversation of the last `lookback_days` (90), is available again with at least `min_stock` (3) units where stock is tracked, or its successor is listed; not bought since | `conversation_product:<conversation>:<product>` | That variant, or the successor named as such · `product` | 7 days, or when unavailable again | 75 |
| `welcome` | Double opt-in confirmed at least `delay_hours` (2) ago; no order; the automation check of [`20-onboarding.md`](./20-onboarding.md) passed | `consent:<consent event id>` | Products of the need profile from the opt-in conversation, else none · `shop` | 14 days | 50 |

1. An order placed after detection resolves the open item of a marketing play.
2. `setup_help` is `service`: control share 0, no recommendation, offer or product link, full gate chain (PRD-012).
3. `welcome` has no default offer value. The merchant sets one, or 0, when switching it on.
4. Default: `back_in_stock` finds the variants a customer asked about while unavailable through `advisor.askedUnavailable` ([`11-advisor.md`](./11-advisor.md) §6).

### 4.3 Activation and detection

A play is switched on with `outreach.plays.configure`. The first failing precondition is `details.precondition` of `play_not_ready`.

| Precondition | Owner |
| --- | --- |
| `phase` (else `play_not_available`, PRD-008) · `entitlement` | Chapters 02, 22 |
| `master_approval` — the outreach attestation exists | Chapter 15 |
| `sending` — sending domain `ready`, default sender identity with a confirmed reply address | Chapter 17 |
| `facts` — the first `customers.facts.compute` has finished | Chapter 14 |
| `scope` — `write_discounts` for an offer above 0 %; fulfilment data for `setup_help` | Chapter 10 |
| `automation_check`, `offer_value` — `welcome` only | Chapter 20, `shop_plays.offer` |

One run of `outreach.signals.detect` for a shop:

1. Stop if the shop is not active, the master approval is missing or the plan lacks `desk.enabled`. No signal is created while outreach is not live.
2. For each play that is on and entitled (`desk.play.<play_key>`), a prefilter query selects customers in batches of 500, skipping customers whose `customer_facts.in_profile_limit` is false (BIL-045, [`14-customers.md`](./14-customers.md)); the rule decides per customer.
3. Each candidate is inserted into `signals` as `detected` with `on conflict do nothing`; a new row emits `outreach.signal.detected`.
4. Every `detected` row, highest priority first, passes the gate chain at stage `audience`. A permanent refusal sets `blocked`; a temporary one leaves the row.
5. Rows beyond the play's `daily_item_cap` for the shop's calendar day wait.
6. The draw sets `held_out`, or the row becomes `proposed` with a Desk item (`outreach.desk_item.created`).

`advisor.conversation.finished`, `catalog.product.changed`, `trust.consent.changed` and `customers.order.recorded` enqueue a detection for the affected customer or product. The hourly run remains the truth. "Jetzt prüfen" enqueues a run at most once per 5 minutes.

### 4.4 Desk items

| Kind | Source | Phase |
| --- | --- | --- |
| `play_mail` | A proposed play run | P2 |
| `manual_mail` | A member starts one mail to one customer in the composer, with a note of at most 1,000 characters. No draw; OUT-007 does not apply | P2 |
| `campaign_mail` | One campaign recipient | P3 |
| `reply` | A customer's reply that chapter 17 matched to its outbound message | P4 |

| From | Event | To |
| --- | --- | --- |
| `open` | Approve, now or for a chosen time | `scheduled` |
| `open` | Skip; optional reason `not_fitting`, `already_handled`, `wrong_time`, `other` | `skipped` |
| `open` | Snooze for 1 to 30 days (default 3) | `snoozed` |
| `snoozed`, `skipped` | Time reached (sweep) or reopened before `expires_at` | `open` |
| `scheduled` | Withdrawn while the message is `queued` | `open` |
| `scheduled` | The send pipeline refuses, or the content changed | `open` with `returned_reason` |
| `scheduled` | The provider accepted the mail | `sent` |
| `open`, `snoozed` | `expires_at` reached | `expired` |
| `open`, `snoozed`, `scheduled` | The reason is gone: order placed, product unavailable, play switched off, campaign ended | `resolved` |
| any of the above | Permanent gate refusal: consent withdrawn, suppression, objection | `blocked` |

- `sent`, `expired`, `resolved` and `blocked` are final. An item whose message is `sending` or `uncertain` stays `scheduled` and cannot be withdrawn.
- Desk views of chapter 19: open = `open`; later = `snoozed`, `scheduled`; done = the rest.
- Signal outcome: `skipped` gives `skipped`; `expired`, `resolved` and `blocked` give `expired` with `outcome_reason`; `sent` gives `sent`.
- **Priority:** the play's value, plus 10 for the top value tier, plus 3 for an item younger than 2 days, at most 100.
- **Groups:** Now = returned, or expiring within 48 hours, or priority from 80. This week = expiring within 7 days. Later = the rest.
- **Assignment:** empty unless `shop_plays.default_assignee` is set. Every member with `outreach.desk.decide` may decide every item (PRD-006).

### 4.5 Draft generation

`outreach.draft.generate` runs when an item is created, on "regenerate" and after a product change.

1. Gate chain at stage `draft`; a refusal is handled as in section 4.3.
2. Products are chosen by the play's strategy from sellable products of the recipient's market. Owned products are excluded, except for `reorder`. A play that needs products and finds none resolves the item with `no_products`.
3. The prompt has four layers: platform writer rules; the pack's safety notes and forbidden claims; the shop's voice (persona, `brand.address_form`, `shop_plays.brief_note`, campaign brief); the recipient context. The first three are byte-stable per shop, for the prompt cache.
4. `ai.call` with role `writer`, call site `outreach.draft`, strict JSON schema, 60-second timeout.
5. The draft is stored as `ready`, and the checks run.

| Input the writer gets | Form |
| --- | --- |
| Brief | Goal, must mention, must not mention |
| Reason | The rule's evidence in words: product titles, whole days, month and year |
| Products to present | Title, short description, need keys. No price, no stock |
| Purchase history | Titles and product types of the last 5 orders, with month and year |
| Conversation (`consultation_followup`, `back_in_stock`, `welcome`) | The need profile: need keys, constraints, the open objection. No transcript |
| Customer profile | The summary of chapter 14, when one exists |
| Language, form of address, persona voice | PRD-023 and the brand settings |
| Offer flag | "An offer block follows", without its value |
| Staff note | Composer note or regeneration hint, at most 1,000 characters |

The answer is `{ "subject": string ≤ 90, "preheader": string ≤ 110, "paragraphs": string[1..5] }`, together at most 2,500 characters. Paragraphs use the restricted Markdown of chapter 17's `prose` block; `{{product:N}}` becomes the linked title of product N.

- **The writer may write:** an opening tied to the reason, why each product fits the person's need, one invitation to reply or to continue with the advisor.
- **The writer must not write:** a greeting or sign-off, a price, amount or percentage, a code, a date or deadline, a stock or delivery statement, a URL or address, legal text, urgency or scarcity, a claim on the pack's forbidden list, a comparison with a competitor, or anything the inputs do not contain.

The mail document uses the blocks of chapter 17 in this order: `header`, `greeting`, `prose`, `products`, `offer`, `button` or `advisor_link`, `signature`, `legal_footer`. Code fills all but `prose`. The product block of a draft always shows the mirror's current price.

A member may edit subject, preheader, prose and the button label, replace or remove a product, remove the offer and switch the language. An inline link is allowed only to the hosts chapter 17 allows. Every change raises `drafts.version`.

### 4.6 Checks and fixes

`evaluateChecks` takes facts loaded by the module. The verdict is `blocked` if any check is, else `hints`, else `ready`. Only `blocked` prevents an approval.

| Key | `blocked` when | `hint` when | Fix |
| --- | --- | --- | --- |
| `gate` | The gate chain refuses; the message names the gate: master approval, consent read fresh, proof of double opt-in, suppression, objection, allowance | — | Skip |
| `frequency` | A frequency cap refuses | One mail below the 30-day cap | Schedule for the first allowed day |
| `sender` | Sending domain not `ready` or paused; sender identity not active | — | — (link to the sending settings) |
| `price` | The catalog mirror is staler than chapter 13 allows for prices | A price changed since the member last saw the draft, or since a returned approval | None needed: the card shows the current price |
| `availability` | A shown product is unpublished, not sold in the market or out of stock | — | Replace it with the strategy's next product, else remove it |
| `offer` | Value above the shop's maximum; scope not resolvable; the play forbids offers; a fixed end under 48 hours after the send time | — | Remove the offer |
| `claims` | The prose holds a percentage from 1 to 99, an amount with a currency, a code-like token, a date, a term of the platform's urgency list or a forbidden claim of the pack | — | Regenerate, naming the broken rule |
| `moderation` | The `moderate` role of chapter 11 flags subject or prose, or gives no answer | — | Regenerate |
| `language` | The detected language is not the mail's language; wrong form of address | — | Regenerate in the right language |
| `links` | The prose holds a bare URL or address; an inline link leaves the allowed hosts or does not load | — | Remove the link |
| `length` | Empty subject; a lint error of chapter 17 | Subject over 60 characters; body outside 40 to 180 words | Shorten |
| `freshness` | — | Draft older than 14 days; a new order or conversation since | Regenerate |
| `selection` | The play needs products and none is left | Products came from a fallback strategy | Choose products |

- Notes without effect on the verdict: edited by hand, neutral greeting, pack default used.
- `moderation` runs once per draft version (call site `outreach.moderate`); the other checks make no model call.
- The language test compares stop-word shares per supported language in `packages/core`.
- At send, chapter 17 reads the catalog again. A changed price or a sold-out product changes the content hash and returns the mail to review.

### 4.7 The review flow

**P2, list.** A row of `/desk` opens the review workspace. Decisions and fixes are buttons. After a decision the next item opens.

**P3, keyboard mode** (flag `admin.keyboard_mode`). The keys are those of chapter 19; this chapter adds `F`.

1. "Prüfen starten (n)" opens the first item of the filtered, sorted queue. Items locked by a colleague are passed over.
2. The verdict line is read first. While it is `blocked`, `S` and `A` do nothing and focus moves to the blocking check.
3. `F` applies the fix of the first check that is not `ok`.
4. A decision shows a toast with "undo" for 10 seconds and the next item, whose preview was prefetched.
5. `E` edits; `Mod+Enter` saves; `Esc` leaves; the checks re-run.
6. The end of the queue shows the decisions and the median seconds per approval.

**Bulk (P3, list only).** Skip, snooze and assign up to 200 items; regenerate up to 50 after a confirmation with the count. Mutations are keyed by item id, so a changed filter never hits the wrong item.

### 4.8 Time per approval

- The browser counts the milliseconds an item is displayed in review while the tab is visible and an input happened in the last 60 seconds. It sends the sum with the decision.
- The server stores `approvals.review_ms`, capped at the time since the member's first lock and at 30 minutes.
- The metric `desk.time_per_approval` is the median and 90th percentile of `review_ms` over manual approvals, per shop, play and ISO week, split into edited and unedited.
- Target: a median of at most 30,000 ms for unedited approvals. It is reported in the weekly digest and in Proof from the first pilot, and never enforced.

### 4.9 From approval to sent mail

**Approval** is one transaction without an external call:

1. Check the permission, that the session is no support view (AUT-023), item `open`, draft `ready`, version as seen.
2. Recompute stale checks; run the gate chain at stage `approval`.
3. Plan the send time: the chosen time, or now plus 10 seconds, moved into the send window and behind the frequency gap.
4. Build the mail document from the draft and compute its content hash as chapter 17 defines it.
5. Insert `approvals` and `outbound_messages` (`queued`, `not_before`, stream `marketing`, document, content hash); set the item `scheduled`; insert `outreach.draft.approved`; enqueue `outreach.message.send`.

The **fingerprint** is the content hash plus the sender identity's address, display name and reply address. The hash covers the document with code and link tokens blanked. Products and prices are part of it.

**`outreach.message.send`** runs `outreach.send(messageId)` at `not_before`:

1. Stop unless the message is `queued` and its approval `active`.
2. Read fresh: shop active, play on or campaign running, customer, draft version, sender identity. A paused campaign re-enqueues the job. Write the customer's current address to `recipient`.
3. Run the blocking checks and the gate chain at stage `send`; stamp `gate_checked_at`. A refusal sets the message `cancelled` and returns the item, or blocks it when the refusal is permanent.
4. With an offer: insert the `discount_codes` row (`creating`, unique per message) and the `shopify_outbox` row `discount.code` in one transaction. The job re-enqueues itself every 15 seconds until that row is `done`. It then writes the code into the document and repeats step 3.
5. Call `mail.deliver(shopId, messageId)`. Chapter 17 claims the row, creates the links, renders, sends and records the outcome.

| Result of `mail.deliver` | This module |
| --- | --- |
| `accepted` | The acceptance transaction of OUT-038, guarded by the item's change from `scheduled` to `sent` |
| `held` with a time (pause, send window, warm-up cap) | Re-enqueue the job for that time; the item stays `scheduled` |
| `refused` with a code such as `mail_content_changed` or `recipient_suppressed`; a provider rejection | Return the item with `mail:<code>`, or block it for a suppression; revoke the code. `gate_stale` repeats step 3 once |
| `uncertain`, or no answer | The item stays `scheduled` and reads "Versand unklar"; the reconcile job of chapter 17 decides |

`outreach.desk.sweep` runs the acceptance transaction for every `scheduled` item whose message was accepted meanwhile, so a crash after delivery loses nothing. A code whose mail is not sent is revoked.

### 4.10 Scheduling and frequency caps

The send window is `mail.send_window` of chapter 17: by default Monday to Saturday, 08:00 to 20:00 in `shops.iana_timezone`. The time outside it is the quiet time. This chapter plans against the window; chapter 17 holds a message that arrives late.

- The approval control shows the planned time before the decision, for example "Senden: Montag, 08:00".
- Planning uses the injected clock and the shop's time zone, so a daylight-saving change moves no mail into the quiet time.
- While the sending domain is in warm-up stage 1 or 2, items of recipients with a purchase or opt-in in the last 90 days get 5 priority points.
- The caps are gates of chapter 15; this chapter owns the two settings and the count of OUT-041. Default: both caps are hard, because a pre-cleared default must be the cautious one.
- The service play counts like marketing until the lawyer's answer (PRD-012).

| Setting | Default | Range |
| --- | --- | --- |
| `outreach.frequency.min_gap_days` | 7 | 0 to 90 |
| `outreach.frequency.max_per_30_days` | 3 | 0 to 10 |
| `outreach.offer.max_percent` | 20 | 0 to 50 |
| `outreach.offer.code_prefix` | First four letters or digits of the shop slug, upper case | 2 to 8 of `A–Z`, `0–9` |
| `outreach.route.shopify_tags` | `false` | Boolean; changed with `platform.integrations.manage` |

### 4.11 Offers and codes

| Property | Rule |
| --- | --- |
| Code | Prefix, a hyphen and 10 characters of a 32-letter alphabet without look-alikes, from a cryptographic random source; unique per shop |
| Value | A percentage, the same for all recipients of the play or campaign. A member may remove an offer from one mail, not change its value |
| Scope | Product ids (shown with all variants) and variant ids (pinned variant) of the product block; never the whole order |
| Limits | OUT-044 |
| Validity | From creation to 23:59:59 shop time on day `valid_days` after the send; a campaign may set one fixed end for all its codes |
| Title at Shopify | `{{product_name}} · <play or campaign> · <date>`, so that the merchant can filter the discount list |
| Clean-up | 30 days after its end an unredeemed code gets the outbox target "absent" |
| `welcome` | One code per `offer_identity_hash`: the keyed hash of the address without its `+tag` |

States: `creating` → `active` → `redeemed`, `expired` or `revoked`.

Honest-offer rules:

1. The offer block names the code as personal and states value, scope, single use and "not combinable".
2. The printed deadline is the code's real end. A code's life is never shortened after the send.
3. A mail states the deadline as a date and carries no countdown (chapter 17).
4. A remaining time appears only on the offer page. It is computed per request and rounded down to whole hours, so it can only understate.
5. The mail shows no price "with code", because Shopify computes the amount at checkout.
6. A struck-through price shows only a reduction the shop itself made, under the 30-day rule (OUT-049).
7. No block prints a stock count; the `claims` check refuses urgency in prose.

The offer button leads to the offer page `/o/<token>`, a stored random token (chapter 21). The page's button applies the code through the storefront's discount path (`/discount/<code>` with `redirect` to the offer's target, [`04-api.md`](./04-api.md) section 4) and opens the shop. For an expired or redeemed code it says so, applies nothing and links to the shop.

### 4.12 Campaigns

A campaign is an audience, a brief of at most 4,000 characters, an optional offer, a control share and a schedule. States: `draft` → `running` ⇄ `paused` → `ended`, and `ended` → `running` once through `resume` after an end at `ends_at` (section 4.12, step 8). Default: the audience is fixed at the start, because recurring audiences are plays. Bulk newsletters are not built (B13).

The **audience specification** is versioned JSON. Fields are optional and combined with AND; values inside a list with OR.

| Field | Type |
| --- | --- |
| `lifecycle_stage`, `value_tier`, `locale`, `country` | List of keys |
| `orders_count`, `days_since_last_order`, `total_spent_minor` | `{ "min"?, "max"? }`; money in shop currency; `total_spent_minor` is `customer_facts.spend_gross_minor` |
| `bought_any`, `bought_none` · `bought_collection_any` | Product ids, at most 50 · collection ids, at most 20 |
| `need_any` · `advised` | Need keys of the shop's pack · boolean: has a conversation |
| `tags_any`, `tags_none` | Shopify customer tags |
| `not_mailed_within_days`, `clicked_within_days` | 1 to 365 |
| `received_campaign` · `exclude_campaigns` | `{ "id", "not_clicked"? }` · campaign ids |
| `customer_ids` | At most 50; a test group |

The **preview** returns four counts: `matched`, `with_consent`, `sendable`, and `recipients` beside `held_out`. `sendable` is what remains after proof of double opt-in, suppression, objection, caps and served country. It adds the split by language and the count without a first name. It is SQL only; a failed query matches nobody.

1. "Beispiele" writes three sample drafts for the three matched people who differ most in language, lifecycle stage and `advised`. They are metered and not stored.
2. "Start" (`outreach.campaigns.run`) confirms recipients, days of review (recipients divided by `daily_draft_limit`) and allowance use against what is left.
3. The start materialises `campaign_recipients` as `pending` and draws the control share.
4. Each night `outreach.campaign.refresh` re-checks the gates and marks lost recipients `excluded` with the reason.
5. It then creates Desk items for the next `daily_draft_limit` (default 50; 1 to 500) recipients, top value tier first. Each item passes sections 4.5 to 4.9 like a play item.
6. Pause keeps scheduled mails waiting. The end, by hand or at `ends_at`, resolves open items and withdraws scheduled ones.
7. `update` may move `ends_at` of a `running` or `paused` campaign, to a later time or to an earlier one not before now; the end follows the new time.
8. `resume` also re-opens a campaign that ended at `ends_at` (not by hand) within 14 days, when it carries a new `ends_at` in the future: step 4's re-check runs first over the remaining `pending` recipients, then step 5 continues. A campaign ended by hand stays ended; nothing is resumed by editing the database.

### 4.13 Control share

- The scope is `play:<key>` or `campaign:<id>`. The bucket is the first four bytes of HMAC-SHA-256 over scope and customer id with `shops.holdout_salt`, modulo 10,000. A bucket below share × 10,000 is held out.
- The first draw writes `holdout_assignments`, so one person is never in both groups of a play.
- Default: 0.2 for marketing plays and campaigns, in steps of 0.05; 0 for `service`. Chapter 18 shows the expected time to a verdict beside the control and compares the orders of both groups.
- Manual mails and test sends are never drawn.

### 4.14 Digests, replies and test sends

- **Desk digest** (`digest_desk`; time and recipients in chapter 19): open items per play, items expiring today, returned items, mails scheduled for today, one link to the Desk.
- **Weekly digest**, outreach section: mails sent, skipped and expired; median time per approval; clicks; offers redeemed; unsubscribes and complaints; per play the comparison state from chapter 18, or "no verdict yet". Code computes every figure.
- **Replies.** A reply goes to the identity's reply address in the merchant's mailbox (chapter 17). The Desk sees no replies before P4. A person who asks by reply to stop is unsubscribed by a member through `trust.applyConsent`.
- **Test send.** "An mich senden" sends the draft as a test mail of chapter 17: to the member's own address, flagged `is_test`, links inert, sample code `TEST-0000`. It skips consent and caps and counts toward nothing.
- **Previews** use the preview mode of `mail.render`: no link unsubscribes, deletes or counts a click, and no code is created.

### 4.15 The route to the merchant's e-mail tool [P3]

The merchant's own tool keeps sending the bulk mail; the route gives it what this product knows. Personal mails never go through it, because exactly-once delivery, code-built blocks and codes created at send cannot be guaranteed there.

| Path | Carries | Mechanism |
| --- | --- | --- |
| Shopify (works for every tool that reads Shopify) | Segments as customer tags with the product's prefix; events as Flow triggers | Outbox kinds `customer.tags` and `flow.trigger` (one row per event); `extensions/flow` |
| Klaviyo adapter | Profile properties and events | `packages/integrations`, `integration_outbox` |

| Pushed | Values |
| --- | --- |
| Segments | `lifecycle:<stage>`, `tier:<value tier>`, `advised`, `need:<key>` for the three most frequent need keys, `audience:<slug>` for a campaign audience marked for export |
| Events | `consultation_finished` (need keys, recommended product ids), `signal_detected` (play key), `personal_mail_sent` (play or campaign), `offer_redeemed` |
| Profile properties | Lifecycle stage, value tier, date of the last consultation, need keys, next reorder date, mail language |

- Both paths are off until an owner or admin switches them on, because tags are visible to every app the merchant gave customer access.
- `personal_mail_sent` lets the tool's own flows pause. `signal_detected` is not pushed for a held-out run.
- A Flow trigger carries ids and keys only and stays under Shopify's limit of 50,000 bytes. The app defines no Flow actions; the developer docs document the triggers only ([`31-docs.md`](./31-docs.md)).
- The Klaviyo connection needs a key stored envelope-encrypted in `integration_connections` and an attestation that names Klaviyo as the merchant's own processor outside the EU.

### 4.16 Autopilot [P4]

The policy is `shop_plays.autopilot`: `{ "enabled": false, "sample_share": 0.2, "delay_minutes": 120, "max_per_day": 50, "version": 1 }`.

A marketing play **qualifies** while all of this holds for the last 90 days; a `service` play never qualifies:

- 200 manual approvals in this shop, 90 % of them unedited;
- at most 10 % of decided items skipped as `not_fitting`;
- no complaint after its mails, and unsubscribes at most 1 % of its last 200 delivered mails;
- no pause of the shop by chapter 17.

1. A draft qualifies when all its checks are `ok` and the sample draw does not pick it. It gets an `approvals` row with `mode = autopilot`, no member and the policy version.
2. Its send time is at least `delay_minutes` ahead. Until then it is listed as "Automatisch eingeplant" and can be withdrawn.
3. Sampled drafts and drafts with a hint go to normal review. The send pipeline is the same.

**Breakers:** 3 of the last 20 sampled drafts skipped or edited; one complaint; unsubscribes above 1 % of the last 200 delivered; sampled items undecided for more than 3 days; a pause by chapter 17; a newly published Brain or pack version. After a new version, 20 manual approvals re-qualify the play.

PoC reference (rules only): `docs/CAMPAIGNS.md` (gates, review checks, release, audiences, lifecycle segments), `docs/DISCOUNTS.md`, `docs/ADMIN_DASHBOARD.md` §3.1; `src/lib/customer-signals.mjs`, `campaign-gates.mjs`, `campaign-review-checks.mjs`, `campaign-release-core.mjs`, `campaign-segments.mjs`, `campaign-def.mjs`, `audience-spec.mjs`, `contact-frequency.mjs`, `discount-scope.mjs`, `discount-swap.mjs`, `discount-validation.mjs`, `offer-countdown.mjs`.

## 5. Data

All tables are tenant tables with `shop_id` and the policy, except `plays`. Each has `id` and timestamps. Columns without a class are `pii:none`. Retention values are the defaults proposed to `retention_policies` ([`15-trust.md`](./15-trust.md)).

| Table | Columns beyond ids and timestamps (pii class) | Keys | Retention |
| --- | --- | --- | --- |
| `plays` (platform) | `key`, `version`, `kind`, `phase`, `state` (`released`, `retired`), `definition` | PK `(key, version)`; one `released` version per key | Kept |
| `shop_plays` | `play_key`, `state` (`off`, `on`), `params`, `offer`, `control_share`, `brief_note` (`content`), `default_assignee`, `autopilot`, `changed_by` | PK `(shop_id, play_key)` | Life of the shop |
| `signals` | `play_key`, `play_version`, `customer_id` (`identifier`), `episode_key` (`identifier`), `outcome`, `outcome_reason`, `drawn_at` (time of the control-share draw, kept for held-out and sent runs alike, so [`18-proof.md`](./18-proof.md) compares by intention to treat), `priority`, `evidence` (`behaviour`), `window_ends_at`, `is_test` | Unique `(shop_id, play_key, customer_id, episode_key)` | 24 months |
| `desk_items` | `kind`, `state`, `customer_id` (`identifier`), `signal_id`, `campaign_recipient_id`, `priority`, `reason_key`, `evidence` (`behaviour`), `expires_at`, `snoozed_until`, `assignee_membership_id`, `locked_by`, `locked_until`, `current_draft_id`, `regenerations`, `returned_reason`, `decision_reason` (skip: `not_fitting`, `already_handled`, `wrong_time`, `other`; resolve: `ordered`, `product_unavailable`, `play_off`, `campaign_ended`, `no_products`, `merged`; block: `gate:<code>`), `decided_by`, `decided_at`, `is_test` | Index `(shop_id, state, priority)`; unique `(shop_id, signal_id)` | 12 months after the final state |
| `drafts` | `desk_item_id`, `seq`, `version`, `state` (`queued`, `generating`, `ready`, `failed`), `language`, `content`, `generated_content`, `staff_note` (all `content`), `product_refs`, `offer`, `checks`, `checked_at`, `ai_call_id`, `prompt_version`, `brain_version_id`, `inputs_hash`, `edited_by` | Unique `(shop_id, desk_item_id, seq)` | With the item |
| `approvals` | `desk_item_id`, `draft_id`, `draft_version`, `mode` (`manual`, `autopilot`), `approved_by`, `policy_version`, `fingerprint`, `checks`, `edited`, `review_ms`, `state` (`active`, `withdrawn`, `used`, `returned`) | Index `(shop_id, desk_item_id)` | With the message |
| `outbound_messages` | Own columns: `desk_item_id`, `approval_id`, `customer_id` (`identifier`; the person the mail is to or about, so a `handover_team` mail names its shopper), `kind` (`marketing`, `service`, `transactional`), `source` (`play`, `campaign`, `manual`), `play_key`, `campaign_id`, `signal_id`, `discount_code_id`, `ai_generated`. Delivery columns, among them `status`, `recipient`, `document`, `content_hash` and `not_before`: chapter 17 | Index `(shop_id, customer_id, accepted_at)` | 12 months after the send |
| `discount_codes` | `code` (`identifier`), `customer_id` (`identifier`), `outbound_message_id`, `play_key`, `campaign_id`, `percent`, `product_ids`, `variant_ids`, `starts_at`, `ends_at`, `state`, `shopify_discount_id`, `offer_token_hash`, `offer_identity_hash` (`identifier`), `redeemed_order_id`, `redeemed_at`, `is_test` | Unique `(shop_id, code)`, `(shop_id, outbound_message_id)`; unique `(shop_id, offer_identity_hash)` where `play_key = 'welcome'` | 24 months after the end |
| `holdout_assignments` | `scope`, `customer_id` (`identifier`), `bucket`, `held_out`, `share` | PK `(shop_id, scope, customer_id)` | 24 months after the scope's last run |
| `campaigns` | `name`, `slug`, `state`, `audience`, `brief` (`content`), `offer`, `control_share`, `button`, `sender_identity_id`, `starts_at`, `ends_at`, `daily_draft_limit`, `export_audience`, `created_by`, `started_by`, `ended_at`, `end_kind` (by hand or at `ends_at`), `resumed_at` (the one resume of section 4.12, step 8) | Unique `(shop_id, slug)` | Until the merchant deletes it |
| `campaign_recipients` | `campaign_id`, `customer_id` (`identifier`), `state` (`pending`, `held_out`, `excluded`, `proposed`, `sent`, `skipped`, `expired`), `excluded_reason`, `desk_item_id` | Unique `(shop_id, campaign_id, customer_id)` | 12 months after the campaign's end |
| `integration_connections` (new, P3) | `provider`, `state`, `credentials_enc`, `key_id`, `attestation_id`, `connected_by` | PK `(shop_id, provider)` | Until disconnected |
| `integration_outbox` (new, P3) | `provider`, `kind`, `customer_id` (`identifier`), `subject_key` (`identifier`), `target` (`behaviour`), `status`, `attempts`, `next_attempt_at` | Unique `(shop_id, provider, kind, subject_key)` while pending | 90 days after `done` |

- `message_events` and `links` are in the registry of this module; chapter 17 defines and writes them.
- New column: `shops.holdout_salt bytea`, random at installation.
- **Erasure plan.** `trust.erasePerson` calls `outreach.erasePersonData`. It deletes every row of these tables that carries the person's `customer_id`, `integration_outbox` rows included, and removes the person's id from a campaign's `audience.customer_ids`. Active codes get the outbox target "absent".
- **Purge plan.** Every row of the shop in these tables.

## 6. Interfaces

- **Public interface of `modules/outreach`:** `send(messageId)`, `detect(shopId, scope?)`, `decide(itemId, decision, actor)`, `generateDraft(itemId)`, `evaluateChecks(draftId)`, `previewAudience(spec)`, `deskCounts(shopId)` (read only), `listMessagesForCustomer(customerId)`, `erasePersonData`, `purgeShopData`.
- **Calls into other modules** (as their owner chapters define them): `trust.checkGates({ customerId, kind, stage })` → `{ ok, code, permanent }`; `catalog.getSellable(ids, market)`; `customers.getWriterContext(customerId)`; `ai.call` (roles `writer`, `moderate`); `mail.deliver`, `mail.render`; `shopify.enqueueOutbox`; `billing.count(tx, { shopId, meter: 'ai_mails', subjectId, isTest, flaggedAutomated: false, aiGenerated })` once per accepted mail (the meter counts only mails with `ai_generated = true`); `billing.checkAllowance(tx, shopId, 'ai_mails', { pending })`, where `pending` is the approved, not yet accepted AI mails plus the open drafts of OUT-019 ([`22-billing.md`](./22-billing.md) 4.5).

Writes are actions of the screens of chapter 19, selected by the field `intent`:

| Route | Intents |
| --- | --- |
| `/app/desk` | `check_now`, `bulk_skip`, `bulk_snooze`, `bulk_assign`, `bulk_regenerate` |
| `/app/desk/review` | `lock`, `approve`, `schedule`, `withdraw`, `skip`, `snooze`, `reopen`, `regenerate`, `edit`, `fix`, `assign`, `send_test` |
| `/app/desk/compose` · `/app/desk/plays` | `create` · `switch`, `update` |
| `/app/campaigns`, `/app/campaigns/:id` | `create`, `update`, `preview`, `samples`, `start`, `pause`, `resume`, `end` |
| `GET /o/<token>` on the link hosts | The offer page of section 4.11; served by `edge` |

- **Jobs.** Registry: `outreach.signals.detect`, `outreach.draft.generate`, `outreach.message.send`, `outreach.digest.send`. New: `outreach.desk.sweep` (every 10 minutes per shop), `outreach.campaign.refresh` (nightly, P3), `outreach.integration.push` (P3).
- **Events emitted.** `outreach.signal.detected`, `outreach.desk_item.created`, `outreach.draft.approved`, `outreach.message.sent`; new: `outreach.offer.redeemed`.
- **Events consumed.** `advisor.conversation.finished`, `catalog.product.changed`, `trust.consent.changed`, `customers.order.recorded`, `mail.message.bounced`, `mail.message.complained`, `shop.uninstalled` (cancels every `queued` message), `proof.order.attributed` (sets the signal outcome `ordered`), `billing.plan.changed` (when `desk.enabled` is lost: detection stops, open items expire and `queued` messages return with reason `plan_changed`; when `campaigns.enabled` is lost, running campaigns pause — [`22-billing.md`](./22-billing.md) 4.9).
- **Settings.** Section 4.10; read from chapter 17: `mail.send_window`. **Feature flags.** `outreach.desk`, `outreach.offers` (P2); `outreach.campaigns`, `outreach.email_tool_route`, `outreach.klaviyo` (P3); `outreach.autopilot` (P4).
- **Entitlement keys asked** (chapter 22, through `entitled(ctx, key)`): `desk.enabled`, `desk.play.<play_key>` (one key per play), `desk.offers` (an offer above 0 % in a play, a campaign or a composed mail), `campaigns.enabled`, `desk.autopilot`. **Attestation kinds asked** (chapter 15): `outreach_master`, `email_tool_klaviyo`, `autopilot_policy`.
- **Error codes.** `play_not_available`, `play_not_ready`, `already_decided`, `conflict`, `check_failed`, `gate_refused`, `regenerate_limit`, `schedule_out_of_range`, `offer_out_of_range`, `audience_invalid`, `campaign_closed`.
- **Returned reasons** (closed list): `changed_after_approval`, `check:<key>`, `gate:<code>`, `mail:<code>`, `offer_not_created`, `campaign_ended`, `plan_changed`.

## 7. User interface

Screens, layout and keys are owned by chapter 19. This chapter fixes what they show.

- **Desk row:** play name, customer (masked without `customers.contact.view`), reason sentence, age, expiry, verdict.
- **Review column, top to bottom:** verdict; reason with evidence and the source of each threshold; checks, each with its fix; products with price and availability; offer; customer card.
- **Plays screen, per play:** state, measured thresholds with their base, parameters, offer, control share, missing preconditions.

| Element | German | English |
| --- | --- | --- |
| Verdict | Bereit zum Senden · {n} Hinweise · Gesperrt: {check} | Ready to send · {n} hints · Blocked: {check} |
| Reason, `consultation_followup` | Beratung vor {n} Tagen zu „{product}“, seitdem keine Bestellung. | Consultation {n} days ago about "{product}", no order since. |
| Threshold note | Schwellenwert aus dem Branchenpaket, weil die eigene Datenbasis noch zu klein ist. | Threshold from the vertical pack, because the shop's own data is still too thin. |
| Check `frequency` | Schon {n} Mails in {d} Tagen — frühestens am {date} | Already {n} mails in {d} days — earliest on {date} |
| Check `claims` | Der Text nennt einen Betrag, Rabatt oder Termin | The text states an amount, a discount or a date |
| Fixes | Produkt ersetzen · Angebot entfernen · Kürzen · Link entfernen | Replace product · Remove offer · Shorten · Remove link |
| Toast after approval | Freigegeben — wird gesendet. Rückgängig | Approved — sending. Undo |
| Returned item | Zurück aus dem Versand: {reason} | Returned from sending: {reason} |
| Offer page, remaining time | Noch {h} Stunden gültig · Dieser Code ist abgelaufen | Valid for {h} more hours · This code has expired |
| Digest subject | {n} Vorschläge warten im Eingang | {n} proposals are waiting in the Desk |

The offer block's wording belongs to chapter 17.

## 8. Privacy, security and failure behaviour

- **Minimisation.** The writer sees no identifier of the person (OUT-014). Job payloads and events carry ids. Logs carry ids, check keys and refusal codes, never subject or prose.
- **Human decision.** Until P4 a named member approves every mail; `approvals` records who, which version and which check results. No offer value is set per person (OUT-047).
- **Provenance.** Each draft records model, prompt and Brain version. The message carries `ai_generated`, also when a member edited the text.
- **Consent change.** The handler of `trust.consent.changed` (a withdrawal, or an `objection` to profiling or marketing) blocks the person's open items, cancels `queued` messages and removes pushed values (OUT-062).

| Failure | Behaviour |
| --- | --- |
| Gate chain or database error | Nothing is approved or sent; the item keeps its state |
| AI provider down | The draft stays `queued` and retries with back-off for 6 hours, then `failed`; the item offers "Neu erzeugen" |
| Moderation gives no answer | The `moderation` check blocks; nothing is approved |
| Shopify down while a code is created | The mail waits up to 30 minutes, then returns (OUT-045) |
| Mail provider down or outcome open | Chapter 17 holds or reconciles; the item stays `scheduled` (OUT-036) |
| Worker restart during a send | The job runs again safely (OUT-033); the sweep completes an accepted message |
| Catalog mirror stale | The `price` check blocks approvals and sends |
| Sending paused by chapter 17 | The `sender` check blocks; scheduled mails are held |
| Allowance used up | Candidates stay `detected`, open items get no new draft, approvals answer `gate_refused`; nothing is billed without a top-up |

## 9. Acceptance checks

1. Unit tests run every rule of section 4.2 with a fixed clock: it fires inside its window, not outside, and uses the pack default below the minimum base.
2. Two detection runs on the seeded shop create each signal once; a skipped item is not recreated on a later day.
3. A person without consent yields `blocked` and no `ai_calls` row; a person inside the frequency gap stays `detected` and is proposed after it.
4. With a control share of 0.2 and 10,000 seeded customers, 19 % to 21 % are held out; a second run and a raised share change no stored row.
5. The stored prompt of a draft for the fixture customer contains no name, address, order number or amount.
6. A writer answer with "10 %" or a date gets `claims: blocked`; its approval answers `check_failed`.
7. A draft edited after approval returns with `changed_after_approval`; a price changed after approval returns with `mail:mail_content_changed`. Nothing is sent, and no code stays active.
8. The mail fake loses the answer of an accepted send: one mail exists at the fake, the item becomes `sent` after the reconcile, and it never reappears in review.
9. Two workers run the send job for one message: one code exists at the Shopify fake and one delivery is accepted.
10. Consent withdrawn between approval and send: no mail, item `blocked`, no code at the Shopify fake.
11. An approval at 21:30 shop time plans the send at or after 08:00 on the next day of the send window, also across a daylight-saving change.
12. A sent offer exists at the Shopify fake with one use, the customer restriction, no combination and exactly the shown product and variant ids; preview and test send create none.
13. An order with the code sets `redeemed` and emits `outreach.offer.redeemed`; a second `welcome` offer for `name+x@…` is refused by the index.
14. The offer page for a deadline 49.9 hours away reads 49 hours; after the deadline it reads "expired" and applies no code.
15. A campaign of 120 matched people shows the funnel, creates 50 Desk items on the first night, and no two drafts share their prose.
16. In a support view the approve control is absent and the action answers `forbidden`.
17. (P4) With autopilot on, 100 clean drafts give 10 to 30 manual reviews; one complaint switches autopilot off and notifies the owners.

## 10. Open points

- OPEN (owner): the default control share. In use: 20 % per marketing play and campaign.
- OPEN (owner): the default frequency caps. In use: one mail per 7 days and three per 30 days per person, both hard.
- OPEN (owner): may a member change the offer value of a single mail? In use: no; remove only.
- OPEN (owner): the Klaviyo adapter sends personal data to a US company on the merchant's instruction. In use: built in P3 behind `outreach.klaviyo`, off, with an attestation. It needs an entry in [`00-decisions.md`](./00-decisions.md) and in the data flows of [`41-privacy-security.md`](./41-privacy-security.md).
- OPEN (owner): the autopilot thresholds of section 4.16. In use: as written, revisited with pilot data before P4.
- OPEN (owner): what an erasure removes from the merchant's e-mail tool. Default: as with Shopify tags, after deleting the person's rows it queues one `profile` row that clears every property this product pushed; events already sent and the profile itself stay in the tool the merchant controls.
- OPEN (owner): how a campaign is deleted (section 5 keeps one until the merchant deletes it, but no intent deletes it). Default: intent `delete` on `/app/campaigns/:id` for a `draft` or `ended` campaign.
- Quiet hours are one setting, `mail.send_window`, owned by chapter 17. This chapter adds none, so that two settings cannot disagree.
- To verify with the lawyer ([`41-privacy-security.md`](./41-privacy-security.md)): § 11 PAngV and the notice of Art. 246a EGBGB for personal codes; a service mail without marketing consent; whether the AI marker must stay on an edited, approved mail; autopilot under Art. 22 GDPR; whether `offer_identity_hash` may outlive an erasure (in use: it is deleted).
- To verify at build time: the input fields of `discountCodeBasicCreate` for product and variant scope and for "not combinable" (the brief confirms `usageLimit`, `appliesOncePerCustomer`, `context.customers`); the mutation that removes a code; Shopify's link that applies a code; the delivery event behind `setup_help`.
- To verify at build time: how the send job learns that a `discount.code` outbox row is `done`, and that the push happens within seconds (chapter 10).
- To verify at build time: Klaviyo's API (endpoints, limits, data location); no research brief covers it.
- To verify at build time: the stop-word language test on 200 drafts per language; a small-model classifier replaces it if it errs above 1 %.
- To verify at build time: whether the key `F` reaches the app inside Shopify's frame (spike of chapter 19).

<!-- status: complete -->
