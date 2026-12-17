# 18 — Proof: attribution, experiments and reporting

> **Owner of:** every figure the merchant sees about effect and cost — attribution tokens, the cart stamp's key and mode and its fallback, order processing into the attribution ledger, tiers, the window, offer-code attribution, refunds and amounts, unresolved markers; storefront counts; experiments, their statistics and designs, assignment storage, the expected time to a verdict; before-and-after measurement of changes; the pooled comparison and benchmarks; the metric registry; usage and AI cost as shown; the Home figures, the Proof page, the monthly Proof report; the inspector's Proof panel, answer and mail ratings, change annotations, improvement suggestions.
> **Not here:** allowances, prices and charges ([`22-billing.md`](./22-billing.md)); plays and the control-share draw ([`16-outreach.md`](./16-outreach.md)); the order ledger and per-order money rules ([`14-customers.md`](./14-customers.md)); stamp moments and device storage ([`12-widget.md`](./12-widget.md)); conversations, recommendations and AI call metering ([`11-advisor.md`](./11-advisor.md)); the change log and proposals ([`13-brain.md`](./13-brain.md)); consent, the processing agreement, retention and erasure ([`15-trust.md`](./15-trust.md)); links and click counting ([`17-messaging.md`](./17-messaging.md)); screens, permissions and notifications ([`19-admin-app.md`](./19-admin-app.md)); webhooks and the pixel's activation ([`10-shopify-app.md`](./10-shopify-app.md)).

Vendor and legal facts come from the briefs in [`research/`](./research/). What they do not confirm is listed in section 10.

## 1. Purpose and scope

The module answers two questions with numbers a merchant can check: what did the product bring, and what did it cost. Attribution says which orders followed advice or a mail. Experiments say whether the product caused more orders. Code computes every figure; a model only writes words around numbers that code inserts.

| Capability | Phase |
| --- | --- |
| Widget and cart-link tokens; the attribution ledger with tiers, window, refunds and unresolved markers; storefront counts from widget events and the web pixel; the metric registry and nightly snapshots; Home figures and the Proof page for the advisor; AI cost by area; the inspector's Proof panel and answer ratings; change annotations | P1 |
| Mail tokens and offer-code attribution; cross-device match; customer and outreach figures; comparison per play and campaign; time-boxed launcher test; standing holdout; expected time to a verdict; monthly Proof report with pay-back and PDF; mail ratings; pooled contributions once cleared | P2 |
| Three recommended decisions in the report; benchmarks; before-and-after measurement; improvement suggestions; effects of library rules | P3 |
| Pooled effects of library rules across shops | P4 |

## 2. Concepts

The glossary of chapter 02 defines Proof, attribution tier, control group, verdict, outcome label, pooled comparison, benchmark and improvement suggestion. This chapter adds:

- **Token** — a random opaque value that names one source and subject: an advised visitor, a cart link, a sent mail. It carries no identity.
- **Stamp** — the widget's token in the cart attribute `_adv` and, as fallback, in the line property `_adv` of lines the widget adds. Cart links carry their token in the attribute `_adv_link`.
- **Consultation** — an advisor answer that showed at least one product card, that is, created a `recommendations` row. A service answer without a card is none.
- **Anchor** — the moment a window starts: the latest consultation, cart link or person-level mail click of the token's subject at or before the order.
- **Path** — how an order was linked: `offer_code`, `advisor_cart`, `mail_cart`, `mail_click`, `widget_stamp`, `widget_line`, `customer_match`.
- **Unresolved marker** — a token on an order that the ledger could not use. It is counted, never revenue.
- **Credited revenue** — the net after refunds of the order lines that the path had shown, for `direct` and `assisted` orders.
- **Unit and arm** — what an experiment randomises (a browser or a play run) and its group: `treatment` or `control`.
- **Intention-to-treat** — every unit counts in its assigned arm, whether or not it used the advisor or received the mail.
- **Look** — one evaluation of a running experiment.
- **Measurement annotation** — a dated change to how a figure is counted. No comparison is shown across it.
- **Snapshot** — the frozen figures a report or a suggestion rests on.

## 3. Requirements

### 3.1 Tokens and stamps

- **PRF-001** [P1] A token must hold 128 random bits in base64url and be stored only as its SHA-256 hash, because a table copy must not yield usable stamps.
- **PRF-002** [P1] A token must name one source (`widget`, `advisor_cart`, `mail`) and one subject, and be reused for that pair, because one subject's orders must resolve to one record.
- **PRF-003** [P1] The stamp mode must default to `consent_or_requested_cart` and be `consent` in every shop while the platform flag `proof.stamp_requested_cart` is off, because counsel may reject the brief's reading.
- **PRF-004** [P1] `proof.mintToken` must return no token when the mode needs the analytics signal and the request lacks it, because the legal brief requires it.
- **PRF-005** [P2] A mail token must be minted only for a message whose click measurement is `person`, because a per-recipient link parameter measures a person ([`15-trust.md`](./15-trust.md)).
- **PRF-006** [P1] A test-mode token must carry `is_test`; an order carrying it must be listed as a test and counted nowhere, because staff test with real orders.
- **PRF-007** [P1] A token must be deleted 67 days after its last anchor, the longest window plus seven days, because it can no longer attribute.

### 3.2 Order processing

- **PRF-008** [P1] `proof.attributeOrder` must be the only writer of `attributions` and run on every recorded order change, because one write path gives one answer per order.
- **PRF-009** [P1] Running it twice on the same order state must leave the same row, because Shopify delivers webhooks at least once and out of order.
- **PRF-010** [P1] A token must attribute an order only when its anchor lies inside the window before `processed_at`, because advice given after an order caused nothing.
- **PRF-011** [P1] An unusable token must become an unresolved marker with reason `unknown_token` or `outside_window`, counted once per order, because silent losses hide a broken stamp.
- **PRF-012** [P1] When several paths apply, the highest tier must win, then the latest anchor, and the others must be kept as secondary evidence, because every order counts once.
- **PRF-013** [P1] A tier must never move down, while validity and amounts follow the latest order state, because a refund changes the money, not the path to the order.
- **PRF-014** [P2] An order carrying a single-use offer code of [`16-outreach.md`](./16-outreach.md) must be attributed with path `offer_code` whatever its tokens, because a code survives every checkout path.
- **PRF-015** [P1] The ledger must read no name, address, e-mail address or note from an order, because attribution needs ids, tokens, codes, lines and money only.

### 3.3 Tiers, window and money

- **PRF-016** [P1] Tiers must be assigned exactly by the table of section 4.3, because merchants compare tiers across months.
- **PRF-017** [P1] The window must default to 30 days, accept 7 to 60, and be stored on each row at first attribution, because an order keeps its rule.
- **PRF-018** [P1] Amounts must be valid-order amounts in the shop currency, after refunds, net and gross apart, by [`14-customers.md`](./14-customers.md); a former-currency order is excluded and counted, because currencies are never converted.
- **PRF-019** [P1] Credited revenue must count only `direct` and `assisted` orders and only the lines whose products the path had shown, because `influenced` orders show reach, not effect.

### 3.4 Experiments

- **PRF-020** [P2] Every comparison of groups must count each unit in the arm it was assigned to, because counting only users or recipients favours the treated group.
- **PRF-021** [P2] A verdict other than `collecting` must require the minimum counts and the critical value of section 4.7 for its look, because repeated looks inflate false findings.
- **PRF-022** [P2] Before a test starts, its expected time to a verdict must be shown from the shop's own traffic, because many shops cannot reach one in useful time.
- **PRF-023** [P2] A browser must join a launcher experiment only under the analytics signal, its arm stored only in `adv.x`, because the brief allows pre-interaction storage only with consent.
- **PRF-024** [P2] A running experiment's share, duration and outcome must stay fixed; a change ends it as `inconclusive`, because only a fixed design yields a valid verdict.
- **PRF-025** [P2] The standing holdout must be off by default, offer 5 or 10 %, and pause while a time-boxed test runs, because it withholds advice from real shoppers.
- **PRF-026** [P2] A shop must have at most one running launcher test, because two splits of the same browsers confound each other.
- **PRF-027** [P2] A play or campaign comparison must use the draws of [`16-outreach.md`](./16-outreach.md) and, as outcome, a valid order within 30 days, because the draw is the randomisation.

### 3.5 Before and after

- **PRF-028** [P3] A Brain change must be measured over the windows of [`13-brain.md`](./13-brain.md) by section 4.9 and read "fits with", never as a cause, because no control group exists.
- **PRF-029** [P3] A before-and-after result must be `not_comparable` when a measurement annotation falls inside either window, because the windows then count differently.

### 3.6 Pooling and benchmarks

- **PRF-030** [P2] Pooling must follow PRD-035 to PRD-039 ([`02-product.md`](./02-product.md)) and SEC-051 ([`41-privacy-security.md`](./41-privacy-security.md)), and exclude development stores, test data and denominators below 30, because such bases distort shared figures.
- **PRF-031** [P2] Turning the opt-in on must require an accepted processing agreement with the pooling clause, because the clause is the shop's instruction to pool ([`15-trust.md`](./15-trust.md)).
- **PRF-032** [P3] A benchmark must cover the last three complete months and store its shop count, interval and interval kind, because a merchant must see how solid it is.

### 3.7 Figures

- **PRF-033** [P1] Every figure shown or mailed must be a registry key of section 4.12 with its definition at hand, because one definition per number keeps surfaces consistent.
- **PRF-034** [P1] A metric key must never be renamed or redefined; a new definition needs a new key or version plus a measurement annotation, because frozen snapshots must stay readable.
- **PRF-035** [P1] A period comparison must use an equal-length range and percentage points, and be hidden below base 30 or across a measurement annotation, because those produce false trends.
- **PRF-036** [P1] Test data and development stores must be excluded from every figure, because staff testing is not shop activity.
- **PRF-037** [P1] A model must never compute, compare or estimate a number the merchant sees; model text holds numbers only as placeholders, because principle 5 of [`01-foundation.md`](./01-foundation.md) forbids it.
- **PRF-038** [P1] AI cost must be shown per area and period from `ai_calls` in euros, because the merchant should see what the product consumes.

### 3.8 Report, inspector and feedback

- **PRF-039** [P2] The monthly report must be generated for the previous calendar month from a frozen snapshot and never change afterwards, because a report is a record.
- **PRF-040** [P2] Pay-back must use credited revenue, the shop's gross-margin setting and the period's charges, be labelled as based on attribution, and show "—" without charges.
- **PRF-041** [P3] Each of the report's three recommendations must cite one metric key of its snapshot, and the model's text must contain no digit, because code inserts every number.
- **PRF-042** [P1] The conversation inspector must show the conversation's attributed orders with tier and credited net, its recommendations with outcome, and its AI cost.
- **PRF-043** [P1] Staff must be able to rate each advisor answer with a reason from a closed list, and a rating must never change an outcome label.
- **PRF-044** [P2] Staff must be able to rate each sent personal mail on the same scale.
- **PRF-045** [P1] Every chart over time must mark the annotations inside its range, because a bend in a line needs its cause beside it.
- **PRF-046** [P3] An improvement suggestion must freeze the figures it rests on and take effect only through acceptance and a publish ([`13-brain.md`](./13-brain.md)).

## 4. Behaviour in detail

### 4.1 Tokens and the stamp

| Source | Subject | Minted by | Carried as | Anchor |
| --- | --- | --- | --- | --- |
| `widget` | Visitor | `POST /v1/widget/attribution` | Cart attribute `_adv`; line property `_adv` on lines the widget adds | Latest consultation of the visitor |
| `advisor_cart` | Visitor | `build_cart`, which passes it to `core.buildCartLink`; also the summary mail's cart link | `attributes[_adv_link]` in the cart link | Latest cart link built for the visitor |
| `mail` [P2] | Sent message | Rendering at click measurement `person` | `_adv_link` in the mail's cart links; `advisor_ref` on other storefront targets | Latest person-level click on the message |

1. `proof.mintToken(tx, { source, visitorId | messageId, analyticsAllowed, isTest })` returns the live token of the pair or a new one. For `advisor_cart` it adds the link's product ids to the token.
2. Mode `consent_or_requested_cart`: a `widget` token after a widget cart action, an `advisor_cart` token always, because the shopper asked for that cart; otherwise only with the analytics signal. Mode `consent`: every token only with the signal. Mail tokens follow PRF-005.
3. `POST /v1/widget/attribution` returns `{ cart_attributes: { "_adv": "<token>" }, line_properties: { "_adv": "<token>" }, mode }`, or `204` when no token may be minted. Blanking is chapter 12's.
4. A turn's `ref` is resolved by `proof.resolveRef(tx, ref)` to `{ outboundMessageId, playKey }` or null, so a conversation started from a mail counts under that mail.
5. Tokens of test sessions, the Try-it screen, `build_cart` in test mode and test sends carry `is_test` ([`11-advisor.md`](./11-advisor.md)).
6. `last_anchor_at` moves with each consultation, link or click; retention deletes the token 67 days later (PRF-007).

### 4.2 Order processing

1. Chapter 14 records an order insert or change. It stores the SHA-256 hashes of `_adv` and `_adv_link` values found in the order attributes and line properties, with their place, in `orders.attribution_markers`, and emits `customers.order.recorded`.
2. The event enqueues `proof.order.attribute`, keyed by order id. The job runs `proof.attributeOrder(tx, orderId)` under `db.withShop`.
3. An order that is `is_test` or carries only test tokens gets status `test`. `proof.testOrdersSince(shopId, testToken, since)` returns the count and latest `processed_at` of such rows carrying that token, for the test-order check of [`20-onboarding.md`](./20-onboarding.md). Consumers of step 9's event ignore status `test`.
4. Each marker is looked up by hash. An unknown hash becomes marker `unknown_token`; a token whose anchor lies outside the window becomes `outside_window`.
5. [P2] Order discount codes are matched, ignoring case, against `discount_codes.code`: candidate path `offer_code`.
6. [P2] Person-level clicks of the ordering customer on mails inside the window give candidate `mail_click`. Visitors linked to the customer ([`14-customers.md`](./14-customers.md)) give candidate `customer_match`, only where `trust.mayPersonalise({ customerId, use: 'measure' })` is true.
7. Every candidate gets a tier by section 4.3. The winner follows PRF-012; the others are stored in `secondary`.
8. Amounts follow section 4.4. The row is upserted; tier and money state never move down.
9. When status, tier, path or money state changed, `proof.order.attributed` is written through the outbox. Chapter 11 sets `purchased` on the conversations and recommendations it names; chapter 16 sets `signals.outcome = ordered`.
10. `proof.orders.sweep` re-runs, nightly, every order of the last 35 days that carries a marker or code, to repair missed events.

Unresolved markers are counted per reason under „ohne Zuordnung“ / "not attributed". An order with no marker, code or match gets no row. Orders placed before installation have no token; Proof shows an empty state until the first attributed order.

### 4.3 Tiers and window

| Tier | Label (de · en) | Paths | Condition |
| --- | --- | --- | --- |
| `direct` | Direkt · Direct | `offer_code` | The order redeemed a single-use code of an outreach offer |
| `direct` | Direkt · Direct | `advisor_cart`, `mail_cart` | The order carries a cart link's token, and at least one ordered product was in a link of that token |
| `assisted` | Beraten & gekauft · Advised and bought | `widget_stamp`, `widget_line`, `customer_match`, `mail_click`; cart-link paths without overlap | At least one ordered product was shown to the subject inside the window: as a card in a consultation, or in the mail's product block or offer |
| `influenced` | Beraten, anderes gekauft · Advised, bought other | Same as `assisted` | No ordered product was shown |

- A product matches by product id; a variant counts as its product; a line without a product id never matches.
- The window is the setting `proof.attribution.window_days` at first attribution. It runs back from `processed_at` to the anchor. Anything after `processed_at` never counts, with one tolerance: an anchor at most 60 minutes after `processed_at` still counts, because Shopify's clock and ours differ and a consultation can go on while the order is placed (the PoC's tolerance).
- An offer code needs no window: its validity bounds it.

### 4.4 Money

- **Money state** `pending` → `valid` → `partially_refunded` → `refunded`, or `cancelled`, derived from the order's validity and refunds by [`14-customers.md`](./14-customers.md). It never moves back; a contradicting later state is logged and ignored.
- **Order amounts** `order_net_minor` and `order_gross_minor`: the order's net and gross after refunds by chapter 14's section 4.12, in the shop currency.
- **Credited amounts** for `direct` and `assisted` rows sum the matched lines. Line gross = `discounted_total_minor` × (quantity − refunded quantity) ÷ quantity; line net subtracts the same share of line `tax_minor` where taxes are included. A code without product restriction matches every line. Rounding is half up, once per order.
- An order in a former shop currency gets money state `excluded` and is counted, never converted.

### 4.5 Storefront counts

`POST /v1/widget/events` takes the closed list and payload of chapter 12 (4.10). Unknown names are dropped and counted; a repeated `event_id` within 24 hours is ignored (`storefront_event_receipts`); events of test visitors are not counted; time is the server's.

| Event | Effect |
| --- | --- |
| `cart.added` | Recommendation `carted`, conversation `cart_built` (ladders of chapter 11); counter |
| `card.clicked` | Recommendation `clicked`; counter |
| `form.declined` | `conversations.capture_state = 'declined'`, so no further contact card is offered (ADV-045); counter |
| Every other event | Counter in `storefront_daily` |

The web pixel [P1] runs only after analytics consent and sends to `POST /v1/pixel/events` one `session` event per browser session and one `checkout` event per completed checkout, without identifier. They feed `storefront_daily.sessions` and `checkouts`. From P2, during a launcher experiment, both carry the experiment key, arm and unit id from `adv.x`, and `checkout` carries the order id (section 4.6).

### 4.6 Experiment designs

| Design | `kind` | Unit | Control arm | Share | Runs |
| --- | --- | --- | --- | --- | --- |
| Time-boxed test | `launcher_test` | Browser | No launcher, nudge or entry block; a deep link still opens the panel | 20, 35 or 50 % | Planned from section 4.8, 14 to 120 days, then 7 outcome days |
| Standing holdout | `standing_holdout` | Browser | As above | 5 or 10 %; off by default | Keys of 90 days, renewed; paused during a test |
| Control share | `play_control`, `campaign_control` | Play run or campaign recipient that reached the draw | No mail | [`16-outreach.md`](./16-outreach.md), default 20 % | While the scope runs; a new row when the share changes |

Browser assignment:

1. The widget configuration carries the running experiment's key, control share and end date (`$app.widget_config.experiment`, [`12-widget.md`](./12-widget.md) 5.3). Starting, pausing or ending an experiment rebuilds `widget_config` with `buildWidgetConfig` and writes it through a `shopify_outbox` row in the same transaction.
2. At the first page view with `analyticsProcessingAllowed()` true and no `adv.v`, the loader draws with `crypto.getRandomValues`. It writes `adv.x = { k, a, u, s }`: key, arm, a random 128-bit unit id, start day.
3. Without the signal the browser stays outside the experiment and sees the normal widget. A unit never changes arm.
4. The pixel's first `session` event of a unit creates its `experiment_assignments` row, keyed by `unit_hash`, the SHA-256 of the unit id `adv.x.u`.
5. A pixel `checkout` is the unit's outcome when its order is valid, processed within 30 minutes of the event, inside the outcome window, and unclaimed by another unit.

Play and campaign units come from `holdout_assignments`, `signals` and `campaign_recipients`. `held_out` is the control arm; every other run that reached the draw is treatment, whether proposed, skipped, expired or sent. The outcome is a valid order of the customer within 30 days of the draw. A later run of the same scope for the customer inside those 30 days is no new unit. The order rate of sent mails alone appears only as a secondary figure labelled „kein Vergleich“ / "not a comparison".

### 4.7 Statistics

All functions are pure, live in `packages/core/proof/stats.ts` and use 95 % two-sided intervals.

```
p_t = x_t/n_t   p_c = x_c/n_c   p = (x_t + x_c)/(n_t + n_c)
z = (p_t − p_c) / sqrt(p(1 − p)(1/n_t + 1/n_c))        p-value = 2(1 − Φ(|z|))
d = p_t − p_c, Newcombe hybrid score interval from each arm's Wilson interval (l, u):
  low = d − sqrt((p_t − l_t)² + (u_c − p_c)²)    high = d + sqrt((u_t − p_t)² + (p_c − l_c)²)
lift = p_t/p_c − 1, interval exp(ln(p_t/p_c) ± 1.96·sqrt(1/x_t − 1/n_t + 1/x_c − 1/n_c)) − 1
```

- **Minimum for any verdict:** 20 units with an order across both arms, and n·p ≥ 5 in each arm.
- **Time-boxed test:** weekly looks, where |z| ≥ 3.0 ends it early; a final look after the outcome days with |z| ≥ 1.96.
- **Standing holdout and control share:** monthly looks on cumulative counts with |z| ≥ 3.0 at every look.
- **Verdicts:** `collecting` (no interval, no direction), `better`, `worse`, `no_difference` (final look below 1.96, with its interval), `inconclusive` (stopped by a member or by PRF-024, or ended below the minimum).

| Treatment | Control | z | p | Difference | Lift |
| --- | --- | --- | --- | --- | --- |
| 230 / 10,000 | 200 / 10,000 | 1.463 | 0.144 | −0.10 to +0.70 pp | −4.7 % to +38.7 % |
| 260 / 10,000 | 200 / 10,000 | 2.830 | 0.005 | +0.18 to +1.02 pp | +8.3 % to +56.0 % |
| 150 / 5,000 | 100 / 5,000 | 3.203 | 0.001 | +0.39 to +1.62 pp | +16.8 % to +92.6 % |

These golden values are unit tests. Row 2 is `better` at a final look and `collecting` at an interim one; row 3 ends a test early.

The pooled comparison treats each shop-month as a stratum (a, c: units with an order; n1, n0: units per arm; N = n1 + n0):

```
RR = Σ(a·n0/N) / Σ(c·n1/N)
Var(ln RR) = Σ((n1·n0·(a + c) − a·c·N)/N²) / (Σ(a·n0/N) · Σ(c·n1/N))      (Greenland–Robins)
```

### 4.8 Expected time to a verdict

```
N = [z_0.975·sqrt(p̄(1 − p̄)(1/q_t + 1/q_c)) + z_0.80·sqrt(p_t(1 − p_t)/q_t + p_c(1 − p_c)/q_c)]² / (p_t − p_c)²
p_t = p_c·(1 + lift)   p̄ = q_t·p_t + q_c·p_c   q_c = control share   q_t = 1 − q_c
days = ⌈N ÷ units per day⌉ + outcome days
```

| Input | Launcher experiments | Control share |
| --- | --- | --- |
| Units per day | Median daily pixel `session` count, last 28 complete days | Median daily runs reaching the draw, last 90 days |
| Base rate p_c | Pixel `checkout` ÷ `session` over the same days | 30-day order rate of customers with an order in 365 days; the control arm's rate once it holds 100 units |

The dialog shows weeks for minimum lifts of 10, 20 and 30 %. Above 180 days it reads „Hier nicht in sinnvoller Zeit messbar“ and points to the pooled comparison. Sessions overstate new browsers and understate a browser's order rate, so `proof.experiment.evaluate` replaces both inputs weekly with observed values. Golden values: p_c 2 %, lift 10 %, q_c 20 % gives N = 254,899; p_c 3 %, p_t 4.5 %, q_c 20 % gives N = 8,203.

### 4.9 Before and after [P3]

- Windows and limits are those of [`13-brain.md`](./13-brain.md) section 4.15. The suggestion's success metric is measured, else `advisor.recommendation_rate`, `advisor.need_unmet_rate` and `advisor.purchase_rate`.
- Rates use the two-proportion z; counts use z = (c_after − c_before) ÷ sqrt(c_after + c_before); amounts are shown with their order count, untested.
- Results, checked in this order: `too_early` (under 7 complete days); `not_comparable` (measurement annotation in a window); `not_measurable` (base under 30, or under 20 events); `fits_better` or `fits_worse` (|z| ≥ 1.96 and a move of at least 1 percentage point or 5 % of a count); `no_change`.
- Confidence is `high` without another publish or behaviour annotation in either window, `medium` with one, `low` with more or a window under 14 days.
- The result of a change made from a suggestion is stored in `improvement_suggestions.result`; `proof.change.measure` stores the result of a change without one on its change record, `change_log.measurement`, in the same shape.

### 4.10 Pooling and benchmarks

The table `pooled_contributions`, the opt-in `proof.pooling_opt_in` (on `/app/trust/agreement`) and the switch `proof.pooling` are built in Phase 1 with `proof.pooling` off (PRD-035 to PRD-037 apply from then); rows are written from Phase 2.

1. A member with `proof.pooling.decide` turns on `proof.pooling_opt_in`. Without an accepted agreement carrying the pooling clause this fails with `pooling_agreement_missing`.
2. On day 4 of each month `proof.metrics.snapshot` writes the closed month's `pooled_contributions` for every poolable key while PRD-035 holds. Rows below a denominator of 30, or below the measurement's own minimum base, are skipped; earlier months are never back-filled.
3. On day 5 `proof.benchmarks.compute` runs under `db.asPlatform('benchmarks')` over the last three complete months, per pack, key and dimension, when five shops contributed and none holds over half the summed denominators.
4. Both jobs first check for a `cleared` `legal_clearances` row for `pooling.anonymisation` (SEC-051) and do nothing without it.
5. Rates: the median of shop rates with the 25th to 75th percentile (`interval_kind` `spread`). Day values: the median of shop medians, same interval. Comparisons of arms: the Mantel–Haenszel lift with its 95 % interval (`confidence`).
6. P2 only collects. From P3 the flag `proof.benchmarks` shows benchmarks and the pooled comparison to shops that contributed in one of the three months. Below the thresholds a figure reads „Noch zu wenige Shops“ / "Not enough shops yet".

The first set: `advisor.purchase_rate`, `advisor.need_unmet_rate`, `advisor.unmet_need_share` (five most frequent need keys), `consent.doi_confirm_rate`, `play.contact_order_rate` against `play.holdout_order_rate` per play, and the Customer X-ray figures 6 to 8 of [`14-customers.md`](./14-customers.md).

### 4.11 Annotations

| Source | Kind | Where |
| --- | --- | --- |
| Definition and pipeline changes of the platform | `measurement` or `behaviour` | `packages/core/proof/annotations.json`: date, kind, affected key prefixes, title in German and English. CI rejects a definition change without an entry |
| Brain publishes, experiment starts and ends, plays switched, advisor paused or live; window changes (`measurement`) | `behaviour` unless stated | Derived from `change_log`, settings history and module rows |
| Merchant notes | `behaviour` | `shop_annotations` |

### 4.12 Metric registry

`packages/core/proof/metrics.ts` holds each key with definition in German and English, unit (`count`, `rate`, `eur`, `days`, `seconds`, `ratio`), source, good direction, minimum base and the flags `additive` and `poolable`. Nightly day rows cover additive keys (the last 35 days recomputed); month rows are written on day 4; other keys are computed live. "Valid" is chapter 14's definition.

| Key | Unit | Definition | Source |
| --- | --- | --- | --- |
| `storefront.sessions` | count | Consented storefront sessions | `storefront_daily` |
| `advisor.conversations` · `advisor.reach` | count · rate | Conversations with a shopper turn · ÷ sessions | `conversations` |
| `advisor.recommendation_rate` · `advisor.cart_rate` · `advisor.purchase_rate` | rate | Conversations at `recommended`, `cart_built`, `purchased` or higher ÷ conversations | `conversations` |
| `advisor.click_rate` | rate | Recommendations `clicked` or higher ÷ recommendations | `recommendations` |
| `advisor.need_unmet_rate` · `advisor.unmet_need_share` | rate | Assessed `need_unmet` ÷ analysed · per need key, share of `need_unmet` | `conversation_analyses` |
| `advisor.handover_rate` | rate | Conversations with a handover ÷ conversations | `handovers` |
| `advisor.helpful_share` | rate | Positive ÷ all ratings, per source | `conversation_feedback`, `mail_ratings` |
| `revenue.attributed_orders` · `revenue.unresolved_orders` | count | Valid attributed orders per tier · orders not counted, per reason (`unknown_token`, `outside_window`, `former_currency`) | `attributions` |
| `revenue.attributed_net` · `revenue.attributed_gross` · `revenue.credited_net` | eur | Order amounts after refunds per tier · credited net | `attributions` |
| `revenue.shop_net` · `revenue.attributed_share` | eur · rate | Net after refunds of all valid orders · attributed net ÷ shop net | `orders` |
| `outreach.mails_sent` · `outreach.offers_redeemed` | count | Personal mails sent · codes redeemed on valid orders, per play | `outbound_messages`, `discount_codes` |
| `outreach.click_rate` | rate | Messages with a person-level click ÷ messages at level `person` | `links` |
| `outreach.unsubscribe_rate` · `outreach.complaint_rate` | rate | ÷ delivered mails | `message_events` |
| `outreach.approval_seconds` | seconds | Median review time of unedited approvals | `approvals` |
| `play.contact_order_rate` · `play.holdout_order_rate` | rate | Units with an order ÷ units, per play and arm | `holdout_assignments`, `signals`, `orders` |
| `holdout.treatment_order_rate` · `holdout.control_order_rate` | rate | The same for the standing holdout | `experiment_assignments` |
| `customers.new_buyers` · `customers.returning_buyers` | count | Customers with a first, or a later, valid order in the range | `orders` |
| `customers.repeat_rate_365` · `customers.second_order_curve` · `customers.days_to_second_order` | rate · rate per day 30 to 365 · days | Chapter 14's measurements of these names, with their minimum bases | `shop_measurements` |
| `consent.doi_confirm_rate` | rate | Confirmed ÷ started double opt-ins | `doi_requests` |
| `cost.ai_eur` · `cost.ai_per_conversation` | eur | AI cost per area · advice and analysis cost ÷ conversations | `ai_calls` |
| `cost.charges_net` · `payback.ratio` · `payback.break_even_net` | eur · ratio · eur | Section 4.13 | Chapter 22; computed |

### 4.13 Cost, usage and pay-back

- `cost.ai_eur` sums every `ai_calls.cost_micro_eur`, test calls included, because they cost money although they are no shop activity (the one exception to PRF-036): the other calls per area `advice`, `analysis`, `mails`, `knowledge`, `reports`, and the `is_test` calls (rehearsal, „Ausprobieren“ / "Try it", test sends) in the area `tests`, shown separately. `cost.ai_per_conversation` uses only `advice` and `analysis`. Each call site names its area in `packages/ai/call-sites.ts`. Rounding to cents is half up, once per figure.
- Allowances and their use are read from `billing.getAllowance` and shown unchanged ([`22-billing.md`](./22-billing.md)). `cost.charges_net` comes from `billing.chargesForPeriod(shopId, from, to)`.
- `payback.ratio` = `proof.gross_margin` × `revenue.credited_net` ÷ `cost.charges_net`; `payback.break_even_net` = charges ÷ margin. The margin defaults to 0.30 (0.05 to 0.90); at a €449 plan that gives €1,497.
- Both read „berechnet aus der Zuordnung, nicht gemessen“ / "computed from attribution, not measured", with the verdicts of the shop's experiments beside them.

### 4.14 The monthly report [P2]

1. On day 3 of each month at 06:00 shop time, `proof.report.generate` freezes the previous calendar month for shops entitled to `proof.reports`: figures, definitions, annotations.
2. Sections: At a glance · Advice · Personal mails · Control groups and tests · Customers · Cost and pay-back · Recommended decisions [P3] · Data quality (unresolved markers, sync gaps, excluded orders) · Definitions.
3. HTML renders from the snapshot in each member's language. Gotenberg makes the PDF on first download, stored at `shops/<shop_id>/reports/<id>.<locale>.pdf`.
4. `proof.report.ready` triggers chapter 19's notification `proof.report`.
5. [P3] One `analyst` call, site `proof.report`, returns exactly three items `{ metric_key, title, text, action }` in German and English. Code rejects output whose key is not in the snapshot, whose text holds a digit, or with a placeholder other than `{value}`, `{previous}`, `{base}`. After one retry the section reads „Diesen Monat keine Empfehlungen“.

### 4.15 Inspector and ratings

- The Proof panel of a conversation shows its attributed orders (date, tier, path, credited net), recommendations with outcome, AI cost and ratings.
- Staff rate an answer 1 or −1; −1 asks for a reason: `wrong_fact`, `wrong_product`, `missed_question`, `tone`, `too_long`, `policy`, `other`. Rows go to `conversation_feedback` with `source = 'staff'` and a new column `reason`.
- [P2] Sent personal mails are rated the same way in `mail_ratings`, without `missed_question`, from the customer page (`/customers/:id`, intent `rate`).

### 4.16 Improvement suggestions [P3]

- `proof.suggestions.generate` runs weekly for shops entitled to `brain.suggestions`. Code picks candidates: frequent unmet need keys, answer-queue questions asked three times or more, answers rated −1.
- The `analyst` drafts title, reason, proposed item and expected effect in words, and rates impact, effort, confidence and risk as `low`, `medium` or `high`. Code copies the evidence figures from the snapshot. The texts are written in the shop's primary admin language: the language of the store owner's account (`memberships.locale` where `is_shopify_owner`) when it is German or English, else German. The proposed item keeps its own `proposal.locale`.
- At most five are open; each expires after 30 days. Acceptance follows BRN-067; measurement follows section 4.9.

**PoC reference.** `docs/ORDER_ATTRIBUTION.md`, `docs/BUSINESS_SNAPSHOT.md`, `docs/ADMIN_DASHBOARD.md` §5, `src/lib/order-attribution.mjs`, `src/lib/improvement-effects.mjs`, `src/lib/page-context.mjs` (experiment arms and sample size), `src/lib/business-snapshot-core.mjs`, `src/lib/kpi-releases.mjs`.

## 5. Data

Tenant tables with `shop_id` and the policy, except `benchmarks`. Each has `id` and timestamps, except `storefront_daily` and `storefront_event_receipts`, whose primary keys are named below. Columns without a class are `pii:none`. Retention values are defaults proposed to `retention_policies` ([`15-trust.md`](./15-trust.md)).

| Table | Columns beyond ids and timestamps (pii class) | Keys | Retention |
| --- | --- | --- | --- |
| `attribution_tokens` | `token_hash` (`identifier`), `source`, `visitor_id` (`identifier`), `outbound_message_id` (`identifier`), `product_ids`, `last_anchor_at`, `is_test` | Unique `(shop_id, token_hash)`, `(shop_id, source, visitor_id)`, `(shop_id, outbound_message_id)` | 67 days after `last_anchor_at`, or after creation while no anchor exists |
| `attributions` | `order_id`, `processed_at`, `status` (`attributed`, `unresolved`, `test`), `tier` (`behaviour`), `path` (`behaviour`), `money_state`, `window_days`, `anchor_at`, `token_id`, `visitor_id` (`identifier`), `conversation_ids` (`identifier`), `recommendation_ids` (`identifier`), `outbound_message_id` (`identifier`), `signal_id` (`identifier`), `discount_code_id`, `matched_product_ids`, `unresolved` (reason counts), `secondary`, `order_net_minor`, `order_gross_minor`, `credited_net_minor`, `credited_gross_minor`, `currency` | Unique `(shop_id, order_id)` | 25 months |
| `storefront_daily` (new) | `day`, `sessions`, `checkouts`, `counts` (per event name), `events_dropped` | PK `(shop_id, day)` | 25 months |
| `storefront_event_receipts` (new) | `event_id` of each accepted widget or pixel event | PK `(shop_id, event_id)` | 24 hours |
| `experiments` | `kind`, `key`, `scope` (`launcher` for browser experiments; `play:<play_key>`, `campaign:<campaign id>`), `state` (`planned`, `running`, `paused`, `concluded`), `control_share`, `min_lift`, `planned_days`, `outcome_days`, `starts_at`, `ends_at`, `expected`, `verdict`, `started_by` (`identifier`), `stop_reason` (`final_look`, `early_stop`, `member`, `design_change`), `concluded_at` | Unique `(shop_id, key)` | Life of the shop |
| `experiment_assignments` | `experiment_id`, `unit_hash` (`identifier`), `arm`, `first_seen_at`, `order_id`, `outcome_at` | Unique `(shop_id, experiment_id, unit_hash)`, `(shop_id, experiment_id, order_id)` | 30 days after `experiments.concluded_at` |
| `experiment_results` | `experiment_id`, `look`, `n_t`, `x_t`, `n_c`, `x_c`, `z`, `p_value`, `diff_low`, `diff_high`, `lift`, `lift_low`, `lift_high`, `verdict` | Unique `(shop_id, experiment_id, look)` | Life of the shop |
| `metric_snapshots` | `grain` (`day`, `month`), `period_start`, `metric_key`, `dimension`, `numerator`, `denominator`, `value` (in minor units of `currency` for unit `eur`), `currency`, `definition_version` | Unique `(shop_id, grain, period_start, metric_key, dimension)` | Day rows 25 months; month rows life of the shop |
| `reports` | `period_start`, `state` (`ready`, `failed`), `snapshot`, `recommendations`, `pdf_keys` | Unique `(shop_id, period_start)` | Life of the shop |
| `pooled_contributions` | Chapter 02's columns and `dimension` | Unique `(shop_id, pack_key, metric_key, dimension, period_start)` | Until opt-out or purge |
| `benchmarks` (platform) | Chapter 02's columns, `dimension`, `interval_kind` | Unique `(pack_key, metric_key, dimension, period_start)` | Kept |
| `improvement_suggestions` | `state` (`open`, `accepted`, `dismissed`, `expired`), `title`, `reason`, `proposal` (`content`), `evidence`, `expected_effect`, `success_metric`, `impact`, `effort`, `confidence`, `risk`, `ai_call_id`, `decided_by` (`identifier`), `decided_at`, `expires_at`, `result` | Index `(shop_id, state)` | One year after `decided_at`, or after `expires_at` for an expired row |
| `mail_ratings` (new, P2) | `outbound_message_id`, `rating`, `reason`, `comment` (`content`), `created_by` (`identifier`), `is_test` (copied from the message) | Unique `(shop_id, outbound_message_id, created_by)` | With the message |
| `shop_annotations` (new) | `day`, `text` (`content`), `created_by` (`identifier`) | Index `(shop_id, day)` | Life of the shop |

- New columns elsewhere: `orders.attribution_markers` (chapter 14), `conversation_feedback.reason` and `conversations.source_message_id` (chapter 11).
- **Erasure plan.** `proof.erasePersonData` deletes the person's tokens and sets `visitor_id`, `conversation_ids`, `recommendation_ids`, `outbound_message_id`, `signal_id` and `discount_code_id` of their `attributions` to null (Outreach deletes those rows); tier and amounts stay, as chapter 14 anonymises the order. Their attributions include those of the orders that an erasure without a `customers` row names by Shopify id or order id ([`15-trust.md`](./15-trust.md) 4.11).
- **Purge plan.** Every row of the shop in these tables, `pooled_contributions` included. Benchmarks name no shop and stay.

## 6. Interfaces

- **Public interface of `modules/proof`:** `attributeOrder(tx, orderId)`, `mintToken(tx, args)`, `resolveRef(tx, ref)`, `testOrdersSince(shopId, testToken, since)`, `figures(shopId, keys, range)`, `expectedTime(shopId, design, share)`, `conversationPanel(conversationId)`, `erasePersonData`, `purgeShopData`.
- **Calls into other modules:** `billing.getAllowance`, `billing.chargesForPeriod` (requested from chapter 22), `entitled(ctx, key)`; `trust.mayPersonalise`; `ai.call` with role `analyst` at sites `proof.report` and `proof.suggestions`; the PDF port.
- **Public routes** on `edge`: `POST /v1/widget/attribution` (section 4.1); `POST /v1/widget/events` (effects of section 4.5); new `POST /v1/pixel/events`, at most 20 events of `session` or `checkout`, shop named by the pixel's settings, limited per shop and IP hash.
- **Screen actions** (field `intent`, screens of chapter 19): `/proof` `annotate`; `/proof/tests` `plan`, `start`, `stop`; `/proof/reports` `download`; `/conversations/:id` `rate`; `/customers/:id` `rate` (a sent personal mail, 4.15) [P2]; `/brain/suggestions` `accept`, `dismiss`; the settings `window`, `margin` on `/proof` and `pooling`, `holdout` on `/trust/agreement` with the agreement's pooling clause (O38 c).
- **Jobs.** Registry: `proof.order.attribute`; `proof.experiment.evaluate` (weekly per time-boxed test, monthly otherwise); `proof.report.generate` (day 3); `proof.metrics.snapshot` (nightly at 02:30 shop time, month rows on day 4); `proof.benchmarks.compute` (day 5, platform). New: `proof.orders.sweep` (nightly), `proof.suggestions.generate` (weekly, P3), `proof.change.measure` (nightly, P3).
- **Events emitted.** `proof.order.attributed`, `proof.experiment.concluded`; new: `proof.report.ready`. **Consumed.** `customers.order.recorded`, `brain.version.published`, `billing.plan.changed`.
- **Settings.** `proof.attribution.window_days` (30; 7–60), `proof.gross_margin` (0.30; 0.05–0.90), `proof.pooling_opt_in` (false), `proof.standing_holdout_share` (0; 0, 0.05 or 0.10).
- **Feature flags.** `proof.stamp_requested_cart` (on), `proof.experiments` (P2), `proof.pooling` (off; refuses to turn on without a `cleared` `legal_clearances` row for `pooling.anonymisation`, SEC-051 of [`41-privacy-security.md`](./41-privacy-security.md)), `proof.benchmarks`, `proof.recommendations`, `proof.suggestions` (P3).
- **Entitlement keys asked.** `proof.reports` at report generation and its loader; `proof.tests` at the start of a time-boxed test and its loader; `brain.suggestions` at the suggestion job and screen. A lost `proof.tests` lets running tests finish.
- **Error codes.** `experiment_running` (409), `experiment_invalid` (422), `pooling_agreement_missing` (409), `not_entitled`.

## 7. User interface

Screens, routes, permissions and notifications are chapter 19's. This chapter fixes what they show.

| Screen | Shows |
| --- | --- |
| Home | P1 tiles from `advisor.conversations`, `advisor.recommendation_rate`, `advisor.cart_rate`; P2 adds `revenue.attributed_net` per tier |
| `/proof` | Headline `revenue.credited_net`, AI cost, pay-back, the verdict sentence, one trend chart with annotations; groups Advice, Revenue, Outreach, Customers, Cost, Data quality; a freshness notice when chapter 10 reports `webhooks_silent` or `reconcile_late` |
| `/proof/orders` | Date, order, tier, path, net, gross, money state, badge „Test“; filters by tier, path and state; unresolved markers per reason |
| `/proof/tests` | Design, share, state, expected weeks, looks with counts, verdict; the start dialog with section 4.8's calculator |
| `/proof/reports` | Months, the report, PDF in German or English |
| `/conversations/:id`, `/brain/suggestions` | Section 4.15's panel and ratings; suggestions with frozen figures and their before-and-after result |

| Key | Deutsch | English |
| --- | --- | --- |
| `verdict.collecting` | Noch kein Urteil — voraussichtlich in {weeks} Wochen | No verdict yet — expected in {weeks} weeks |
| `verdict.better` · `verdict.worse` | Mehr Bestellungen: {lift} ({low} bis {high}) · Weniger Bestellungen: {lift} ({low} bis {high}) | More orders: {lift} ({low} to {high}) · Fewer orders: {lift} ({low} to {high}) |
| `verdict.no_difference` · `verdict.inconclusive` | Kein messbarer Unterschied ({low} bis {high}) · Beendet ohne Urteil | No measurable difference ({low} to {high}) · Ended without a verdict |
| `expected.too_long` | Hier nicht in sinnvoller Zeit messbar | Not measurable here in useful time |
| `orders.empty` · `orders.unresolved` | Noch keine zugeordnete Bestellung · {count} Bestellungen ohne Zuordnung | No attributed order yet · {count} orders not attributed |
| `payback.label` | berechnet aus der Zuordnung, nicht gemessen | computed from attribution, not measured |
| `pooling.too_few` | Noch zu wenige Shops | Not enough shops yet |
| `change.*` | Passt zu einer Verbesserung · Passt zu einer Verschlechterung · Keine messbare Veränderung · Zu früh · Nicht vergleichbar · Nicht messbar | Fits with an improvement · Fits with a decline · No measurable change · Too early · Not comparable · Not measurable |
| `freshness` | Bestelldaten seit {hours} Stunden nicht aktualisiert | Order data not updated for {hours} hours |

## 8. Privacy, security and failure behaviour

- **Data.** Tokens are random and stored hashed; the ledger and assignments hold ids and hashes only; pooled rows hold counts and day values only (PRD-036); benchmarks name no shop. `db.asPlatform('benchmarks')` reads only `pooled_contributions`.
- **Consent.** Stamps, browser assignment and pixel events need the analytics signal, except the requested-cart stamp. `mail_click` and `customer_match` need person-level measurement and `trust.mayPersonalise` with use `measure`.
- **Forgery.** Forged events can move counts, never money: revenue comes only from Shopify orders, and a pixel outcome needs a matching valid order.
- **Failures.** A failed attribution job retries and never blocks order recording. A failing `mintToken` returns no token (WGT-051). Without pixel data a launcher experiment cannot start (`experiment_invalid`). A failed report retries hourly for 24 hours, then stays `failed` and raises `proof.report_failed` (warning, operator). A model failure drops only the recommendations.

## 9. Acceptance checks

1. A minted token has 22 characters and only its hash is stored; mode `consent` without the signal returns `204` (PRF-001 to PRF-004).
2. A replayed and reordered webhook sequence leaves one identical row; a refund lowers credited net, never the tier (PRF-008 to PRF-013).
3. A consultation 31 days before the order gives `outside_window`; a chat after the order changes nothing.
4. An ordered card product gives `assisted`, another product `influenced`, a redeemed offer code `direct` (section 4.3).
5. A former-currency order is excluded and counted; a test-token order shows „Test“, counts nowhere, and `proof.testOrdersSince` finds it.
6. The golden values of sections 4.7 and 4.8 pass. Five shop-month strata (230/9,500 against 10/500; 400/19,000 against 16/1,000; 50/2,850 against 2/150; 90/4,750 against 3/250; 70/3,800 against 3/200) give a pooled ratio of 1.300 with interval 0.926 to 1.827.
7. Without the analytics signal no `adv.x` is written; the control arm shows no launcher; a deep link opens the panel and the unit stays in control.
8. Skipped and expired play runs count in the treatment arm.
9. Chapter 02's pooling check passes; without a cleared `pooling.anonymisation` row nothing is contributed.
10. A generated report never changes; a recommendation containing a digit is rejected.
11. A measurement annotation hides the period comparison across it.
12. Erasure deletes the person's tokens and unlinks their attributions, keeping tier and amounts.

## 10. Open points

- OPEN (owner, lawyer question L3 of [`41-privacy-security.md`](./41-privacy-security.md)): stamp mode `consent_or_requested_cart` without consent. Default: allowed, switchable off platform-wide by `proof.stamp_requested_cart`.
- OPEN (owner): gross margin for pay-back. Default: 30 %, the business plan's figure.
- OPEN (owner): standing holdout. Default: off, 5 or 10 % offered with the pooling opt-in.
- OPEN (owner): attribution window. Default: 30 days, as in the PoC.
- Deviations: chapter 02 places the visitor split in P1; chapter 12 ships `adv.x` in P2, so it is P2 here. WGT-003 forbids writes before interaction, yet `adv.x` is written at page load under the analytics signal: chapter 12 needs that exception. Chapter 02's benchmark "`sent` against `held_out`" is replaced by intention-to-treat. Chapter 19's example „Noch kein Ergebnis“ should read „Noch kein Urteil“.
- Needed from other chapters:
  - 12: `line_properties` on cart adds; the experiment configuration and the control arm.
  - 14: `orders.attribution_markers`. 16: `signals.outcome = ordered`. 22: `billing.chargesForPeriod`.
  - 11: `conversations.source_message_id`, `conversation_feedback.reason`, consuming `proof.order.attributed`.
  - 17: tokens on links at level `person`; product ids of mail blocks.
  - 19: a permission for merchant notes (default: `proof.tests.manage`).
- To verify at build time:
  - Which checkout paths keep the cart attribute and the line property (cart page, drawer, cart link, wallet, „Buy it now“), by Phase 0 test orders on a development store.
  - That cart links keep `attributes[_adv_link]`, and that underscore keys stay hidden from shoppers.
  - The pixel's event names, how it detects a session start, its access to `adv.x`, and the order id at checkout.
  - Whether `discounted_total_minor` includes order-level discounts.

<!-- status: complete -->
