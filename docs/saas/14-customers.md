# 14 — Customers

> **Owner of:** the customer record — the mirror of Shopify customers and the personal data it holds, the order ledger with line items and refunds, the import and sync handlers for both, nightly facts, shop measurements, lifecycle stages and value tiers, the Customer X-ray, the customer list and detail with its timeline, AI customer profiles, „Fragen zum Kunden“ / "Ask about this customer", which customer row a proven identity maps to, merges and their review, tags and metafields written to Shopify, the content of a returning shopper's memory, and the currency rules of every customer sum.
> **Not here:** sync machinery, scopes, webhooks and the outbox ([`10-shopify-app.md`](./10-shopify-app.md)); the advisor's use of memory ([`11-advisor.md`](./11-advisor.md)); consent, objections, erasure, tombstones and retention windows ([`15-trust.md`](./15-trust.md)); plays, signals, audiences and the route to e-mail tools ([`16-outreach.md`](./16-outreach.md)); attribution ([`18-proof.md`](./18-proof.md)); screens, permissions and shortcuts ([`19-admin-app.md`](./19-admin-app.md)); proof levels, the session exchange and link codes ([`21-auth.md`](./21-auth.md)); plan limits ([`22-billing.md`](./22-billing.md)).

Vendor and legal facts come from the briefs in [`research/`](./research/). What they do not confirm is listed in section 10.

## 1. Purpose and scope

The module keeps a minimal local copy of a shop's customers and orders, and every other module reads a person through it. It measures each shop from its own orders instead of assuming: repurchase rhythm, value tiers and lifecycle bounds are computed per shop.

| Capability | Phase |
| --- | --- |
| Customer rows for linked visitors and captured addresses; visitor links; order ledger of the last 60 days with lines and refunds | P1 |
| Module activation; first import of customers and the full order history; sync handlers | P2 |
| Nightly facts, weekly shop measurements, lifecycle stages, value tiers | P2 |
| Customer X-ray, the first deliverable of Phase 2 (B4) | P2 |
| Customer list, detail with timeline, AI profiles, advisor memory, writer context | P2 |
| Merges and the review screen „Dubletten“ | P2 |
| „Fragen zum Kunden“ / "Ask about this customer" | P3 |
| Tags and metafields written to Shopify; X-ray on Free for every installing shop | P3 |

## 2. Concepts

| Term | Meaning |
| --- | --- |
| Customer (Kunde) | One person known to one shop: one `customers` row. |
| Lead (Interessent) | A customer row without a Shopify customer id, created by a capture of [`15-trust.md`](./15-trust.md). |
| Valid order | An order that is not a test, not cancelled, and has the financial status authorized, paid, partially paid or partially refunded. Authorized counts because many payment methods capture only at shipment. Only valid orders count in figures. |
| Purchase occasion (Kaufvorgang) | One or more valid orders of one customer placed within `customers.occasion_gap_days` (default 7) of the occasion's first order; split and follow-up orders count once. |
| Spend (Umsatz) | Order totals minus refunds over valid orders, in shop currency. "Gross" and "net" always refer to VAT; "after refunds" is always meant. |
| Repurchase gap | Days between the starts of two consecutive purchase occasions of one customer. |
| Fact | A value per customer, computed nightly into `customer_facts`. |
| Measurement | A value per shop, computed weekly into `shop_measurements` with sample size and minimum base. |
| Lifecycle stage (Lebenszyklus) | One of `prospect`, `new`, `repeat`, `at_risk`, `lapsed` (section 4.5). |
| Value tier (Wertklasse) | `a`, `b` or `c` by spend over 24 months; `a` is the top value tier (section 4.5). |
| Customer X-ray (Kundenanalyse) | The report of the shop's measured order history (section 4.6). |
| Link | A `customer_identities` row that ties a visitor or a confirmed capture to a customer. Proof levels are chapter 21's. |

## 3. Requirements

### 3.1 Customer mirror

- **CUS-001** [P1] Every person known to a shop must be exactly one `customers` row, created only by the write functions of section 6.
- **CUS-002** [P1] A row must carry at most one Shopify customer id, unique per shop; rows with different Shopify ids must never be merged (`merge_not_allowed`), because Shopify keeps them apart.
- **CUS-003** [P2] The mirror must store only the columns of section 5, never a phone number, street, postal code, city, note or birthday, because no feature uses them.
- **CUS-004** [P1] `email`, `first_name` and `last_name` must be encrypted with the shop's data key and bound to their row (AUT-050), so no dump or backup holds readable contact data.
- **CUS-005** [P1] An address must be normalised (trimmed, lower-case, at most 320 characters, containing `@`) before `email_hash` is computed with `KEY_EMAIL_HASH`, and queries must match addresses only by `email_hash`.
- **CUS-006** [P2] A shop that has never held the entitlement `customers.list` must store no e-mail address and no name of a Shopify customer, because the X-ray needs neither.
- **CUS-007** [P2] `country_code` must come from the default address, else the latest valid order's shipping address, else the latest linked conversation's market, and `country_source` must record which.
- **CUS-008** [P2] `locale` must be Shopify's customer locale, else the locale of the latest linked conversation, else null.
- **CUS-009** [P2] A field Shopify withholds must leave the stored column unchanged and count in the sync run's `fields_withheld`; the mapper must never write a placeholder.
- **CUS-010** [P2] A customer missing in Shopify must be merged when Shopify now reports its orders under another existing customer, and handed to `trust.erasePerson` (trigger `shopify`) otherwise.

### 3.2 Order ledger

- **CUS-011** [P1] Every order the granted scopes reach must be one `orders` row keyed by `shopify_order_id`, written only by the order resource's `write` of chapter 10.
- **CUS-012** [P1] Every line item must be one `order_lines` row keyed by `shopify_line_item_id` that references products by id, never by handle, because handles change.
- **CUS-013** [P1] Every refund must be one `refunds` row keyed by `shopify_refund_id`, and `orders.refunded_minor` must equal the sum of the order's refunds.
- **CUS-014** [P1] Cancelled, test and unpaid orders must stay in the ledger and count in no figure.
- **CUS-015** [P1] A guest order must be stored with `customer_id` null, counted in shop totals and excluded from every customer fact.
- **CUS-016** [P1] Before the module is activated, orders must come only from order webhooks and the 60-day window of `read_orders`, because Phase 1 needs them only for attribution ([`18-proof.md`](./18-proof.md)).
- **CUS-017** [P1] An order write, the reconcile included, must emit `customers.order.recorded` on insert and on every change of `financial_status`, `cancelled_at`, `refunded_minor`, `customer_id` or `attribution_markers`.

### 3.3 Currency and VAT

- **CUS-018** [P1] Every sum must use Shopify's shop-currency amounts, and an order recorded in a former shop currency must be left out of sums and counted as excluded.
- **CUS-019** [P1] Presentment amounts must be shown only on their own order and never summed or converted.
- **CUS-020** [P2] Every money figure must be labelled gross or net of VAT, and net amounts must be derived per order as section 4.12 says.

### 3.4 Import and sync

- **CUS-021** [P2] Activating the module must require the accepted data-processing agreement (TRU-062) and the optional scopes of SHP-008, and must then start `customers.import.run` once per shop.
- **CUS-022** [P2] `customers.import.run` must run chapter 10's `customers_import`, then `orders_import`, then the measurements, the first facts run and the X-ray, in this order.
- **CUS-023** [P2] The handlers `customers.customer.sync` and `customers.order.sync` must re-read the resource with this chapter's query and mapper and must be idempotent per resource id and `shopify_updated_at`.
- **CUS-024** [P2] Every write that changes an input of a fact must set `customers.facts_dirty_at` in the same transaction.

### 3.5 Facts and measurements

- **CUS-025** [P2] `customers.facts.compute` must run nightly after chapter 10's reconcile, dirty customers first, then every customer with facts older than 20 hours, in batches of 500.
- **CUS-026** [P2] Every fact must be computed by a pure function in `packages/core/customer-facts` with the definition of section 4.3, and each definition must have a fixture test.
- **CUS-027** [P2] `customers.measurements.compute` must run after the first import and weekly, writing every key of section 4.4 with sample size, minimum base, source and version.
- **CUS-028** [P2] Below its minimum base, a measurement must keep the sample's result only in `measured_value` and serve as `value` the fallback section 4.4 lists.
- **CUS-029** [P2] Value-tier bounds and lifecycle bounds must change only in the weekly measurements run, so that a customer's tier cannot change because of another customer's order.
- **CUS-030** [P2] Each facts run must recompute `lifecycle_stage` and `value_tier`, and each change of either must emit `customers.customer.changed` with the changed field names.
- **CUS-031** [P2] Each facts run must set `in_profile_limit` for the most recently active customers up to the plan's `customer_profiles` limit (BIL-045).

### 3.6 Customer X-ray

- **CUS-032** [P2] `customers.xray.compute` must compute the figures of section 4.6 from the ledger and the measurements only, and the X-ray must need no feature key on any plan (BIL-010).
- **CUS-033** [P2] Each figure must show its period and sample size, and below its minimum base must show „Noch zu wenig Daten“ with the count.
- **CUS-034** [P2] Without `read_all_orders`, the X-ray must use the basis `last_60_days` with the figures section 4.6 marks, and must name the missing grant.
- **CUS-035** [P2] On a plan without `customers.list`, every figure must stay visible; only links from a figure to named customers must give way to a plan hint.
- **CUS-036** [P2] The X-ray must be recomputed after each weekly measurements run and on request at most once per 24 hours per shop (`xray_recently_computed`).
- **CUS-037** [P2] An X-ray must be stored as an immutable `xray_reports` row, and its PDF must be rendered from that row and hold no name, address or order number.

### 3.7 List, search and detail

- **CUS-038** [P2] The list search must use `email_hash`, `search_token_hashes`, the order name and the Shopify customer id, and must never scan decrypted data.
- **CUS-039** [P2] The list must page by cursor with 50 rows and sort only by the keys of section 7.1, because encrypted names cannot be sorted.
- **CUS-040** [P2] The detail timeline must merge orders, refunds, conversations, mails, consent events, links and merges into one list, newest first, 50 entries per page.
- **CUS-041** [P2] Contact data must be decrypted only in loaders and exports of principals with `customers.contact.view` (ADM-029).
- **CUS-042** [P2] An erased person must show only the tombstone page, and the id of a merged-away row must redirect to the survivor.

### 3.8 AI profiles and memory

- **CUS-043** [P2] An AI profile must be generated only through `ai.object` at call site `customers.profile` (role `helper`, budget `backoffice`) and only for a customer eligible under section 4.8.
- **CUS-044** [P2] A profile input must hold only the allowed inputs of section 4.8, and a fixture test must prove that none of the excluded data reaches the model.
- **CUS-045** [P2] Code must reject a summary containing an address, URL, five-digit run, currency amount, the customer's name or a term of the special-category word list (SEC-028), and mark the profile `failed` after one retry.
- **CUS-046** [P2] A profile must be regenerated only after its input hash changed, at most once per customer per day and `customers.profiles.nightly_max` times per shop per night.
- **CUS-047** [P2] `customers.dropProfile` must delete the profile in the caller's transaction when chapter 15 records an objection to profiling, and every read must re-check `trust.mayPersonalise` with use `profile`.
- **CUS-048** [P2] `customers.getAdvisorMemory` must return only the fields of section 4.9 of [`11-advisor.md`](./11-advisor.md), read fresh, and nothing for an erased, merged-away or objecting person.
- **CUS-049** [P2] `customers.getWriterContext` must return no name, contact datum, amount, order number, value tier or consent state.

### 3.9 Ask about this customer

- **CUS-050** [P3] „Fragen zum Kunden“ must answer through `ai.call` (call site `customers.ask`) only from the sources of section 4.9, with citations that code checks.
- **CUS-051** [P3] Neither question nor answer must be stored; the audit entry must hold the customer id and the source counts only.
- **CUS-052** [P3] A member must ask at most 20 questions per shop per day (`ask_limit_reached`), and nobody may ask about a person who objected to profiling.

### 3.10 Identity and merges

- **CUS-053** [P1] `customers.linkVisitor` must be the only writer of a visitor link, called only by chapter 21's session exchange inside its transaction.
- **CUS-054** [P1] `linkVisitor` must refuse with `{ linked: false, reason: 'erased' }` when `trust.isErased` holds for the Shopify customer id.
- **CUS-055** [P1] A typed address must never link a visitor, and a capture confirmed by double opt-in must attach its conversation for merchant use only (`kind = 'capture'`).
- **CUS-056** [P2] A lead and a Shopify customer with the same `email_hash` must merge automatically only when the lead's address is confirmed or it holds only consent records.
- **CUS-057** [P2] A merge must handle every column referencing `customers(id)` as the merge plan says, and CI must fail on such a column the plan does not list.
- **CUS-058** [P2] A merge must run in one transaction with chapter 15's consent merge, must be audited as `customers.merged`, and must mark the survivor's facts and profile for recomputation.
- **CUS-059** [P2] A pair decided „Getrennt lassen“ must never be proposed again for the same reason.

### 3.11 Write-back to Shopify

- **CUS-060** [P3] Customer tags must be written only through outbox kind `customer.tags` with the full target set under `customers.shopify_tag_prefix`, so tags without the prefix stay untouched.
- **CUS-061** [P3] Tags and metafields must be written only while chapter 16's route setting is on, and must be cleared when it is switched off, when the person objects to profiling, or when the person's consent is not `subscribed` (unsubscribed, suppressed, or objection `marketing`); such a person gets the empty tag set, and the five metafields are cleared.
- **CUS-062** [P3] Customer metafields must hold only lifecycle stage, value tier, next reorder date, last consultation date and need keys.
- **CUS-063** [P2] For a customer with `profiling_objected_at`, the facts run must set `lifecycle_stage`, `value_tier` and `next_reorder_on` to null and must not derive them; plain order aggregates (count, sums, dates) stay, and the customer page shows „Widerspruch gegen Profilbildung“ / "Objection to profiling".

## 4. Behaviour in detail

### 4.1 Activation and the import chain

Phase 1 needs no activation: rows come from links and captures, orders from the 60-day window of `read_orders`. From Phase 2 an owner or admin activates the module on `/app/customers`.

| Step | What happens |
| --- | --- |
| 1. Activate | Needs the accepted agreement (TRU-062) and the optional scopes chapter 10 requests (SHP-008). |
| 2. Import | `customers.import.run` runs `customers_import`, then `orders_import` (chapter 10). Every Shopify consent passes `trust.applyConsent` (source `import`). A tombstone stops a person from being created (TRU-050). |
| 3. Measure | `customers.measurements.compute` (section 4.4). |
| 4. Facts | `customers.facts.compute` for every customer. |
| 5. X-ray | `customers.xray.compute`; the notification „Kundenanalyse fertig“ / "Customer X-ray ready" (type `customers.xray`, on `customers.xray.ready`) goes to owners and admins. |
| 6. Signals | Chapter 16's detection starts after the first facts run (OUT-004). |

Each step is idempotent and the chain resumes at the first unfinished step. The list shows `not_configured` with the progress of `sync_runs` until step 4 ends. When a shop gains `customers.list`, `customers.import.run` with scope `contacts` (`sync_runs.scope`, [`10-shopify-app.md`](./10-shopify-app.md)) re-reads customers to fill the contact columns that CUS-006 left empty.

### 4.2 Rows, links and captures

| Function | Caller | Behaviour |
| --- | --- | --- |
| `ensureFromShopify(tx, mapped)` | Customer resource `write` | Finds by `shopify_customer_id`; else adopts the lead with the same `email_hash` when CUS-056 allows; else inserts. Skips when the stored `shopify_updated_at` is newer. Refuses an erased person. |
| `findOrCreateByEmail(tx, input)` | Capture of chapter 15 | Returns the Shopify row with this hash, else the lead, else inserts a lead with `origin = 'capture'` and the capture's locale and market country. |
| `linkVisitor(tx, input)` | Session exchange of chapter 21 | Steps below. |
| `unlinkVisitor(tx, input)` | Chapter 21, erasure, merge | Sets `ended_at` and `end_reason`; clears `visitors.customer_id`. |
| `attachCapture(tx, input)` | Chapter 15 on a confirmed double opt-in | Inserts a link of kind `capture` with the conversation id. |
| `getVisitorLink(tx, visitorId)` | `resolveShopperProof` (AUT-036) | The open `visitor` link, or null. |

`linkVisitor(tx, { visitorId, shopifyCustomerId })`:

1. If `trust.isErased` holds for the Shopify id, return `{ linked: false, reason: 'erased' }`.
2. Find the row by `shopify_customer_id`. If none exists, insert a row with `origin = 'storefront_login'`, set `customer_id` on that person's orders, and queue `customers.customer.sync` when the scope is granted.
3. If an open `visitor` link of this visitor to this customer exists, set `proved_at = now()` and return `{ linked: true, renewed: true }`.
4. Insert the link (`kind = 'visitor'`, `proved_at = now()`) and set `visitors.customer_id`.
5. Set `customer_id` on this visitor's conversations that have none.
6. Set `facts_dirty_at`; emit `customers.customer.changed` with field `links`.

A capture conversation serves the merchant's record: timeline, facts, profile input and writer context. It never appears in the shopper's own conversation list or in memory's earlier needs, because the person who typed the address may not be its owner.

### 4.3 Facts

All facts use valid orders, shop-currency amounts and the shop's time zone. Conversations are those linked by visitor or capture and not flagged automated.

| Fact | Definition |
| --- | --- |
| `orders_count`, `occasions_count` | Valid orders; purchase occasions. |
| `first_order_at`, `last_order_at` | `processed_at` of the first and the latest valid order. |
| `spend_gross_minor`, `spend_net_minor` | Lifetime spend gross and net of VAT (section 4.12). |
| `spend_24m_net_minor` | Net spend over valid orders of the last 730 days; basis of the value tier. |
| `orders_12m` | Valid orders of the last 365 days. |
| `aov_gross_minor` | `spend_gross_minor ÷ orders_count`; null without orders. |
| `own_median_gap_days` | Median of the customer's repurchase gaps; only with three or more occasions. |
| `expected_next_order_on` | Start of the latest occasion plus `own_median_gap_days`, else the tier's `repurchase_median_days`, else the shop's; null for `prospect`. |
| `refunded_orders_count`, `last_notable_refund_at` | Orders with a refund; the latest refund of at least 10 % of its order's gross total. |
| `discount_order_share` | Valid orders with a discount code ÷ `orders_count`. |
| `owned_product_ids`, `owned_product_types` | Products of valid lines whose quantity minus refunded quantity is above 0. |
| `next_reorder_on` | Earliest of (last purchase of an owned product + its `reorder_interval_days`); null without that measurement. |
| `lifecycle_stage`, `value_tier` | Section 4.5. |
| `conversations_count`, `last_conversation_at` | Linked conversations. |
| `advised` | At least one linked conversation with two or more shopper messages. |
| `top_need_keys` | Up to three need keys of chapter 11's analyses of linked conversations, most frequent first, newest first on ties. |
| `last_mailed_at`, `last_clicked_at` | Latest sent mail and click (chapter 17); display and pre-filtering only, because caps read live data. |
| `last_activity_at` | Latest of `last_order_at`, `last_conversation_at`, `last_clicked_at` and a link's `proved_at`; only the person's own actions count. |
| `in_profile_limit` | Rank by `last_activity_at` (newest first, ties by id) within the plan's `customer_profiles` limit. |

`days_since_last_order` is not stored: queries derive it from `last_order_at` in the shop's time zone, because a stored day count is stale the next morning. The audience field `total_spent_minor` of chapter 16 reads `spend_gross_minor`. Each row carries `facts_version` and `computed_at`; a changed definition raises the version, and the next run recomputes every row.

### 4.4 Measurements

Gap-based keys use an observation horizon H: 730 days when the order history spans at least 1,095 days, else 365 days when it spans at least 455 days. The gap sample holds consecutive occasion pairs whose earlier occasion started H to H + 730 days before the run, with gaps of at most H. Every pair in it is fully observed, so young cohorts do not shorten the result.

| Key | `by` | Definition | Minimum base | Below the base |
| --- | --- | --- | --- | --- |
| `repurchase_median_days` | `a`, `b`, `c`, `all` | Median, p25 and p75 of the gap sample | 30 gaps per group | Pack, else none |
| `lifecycle_bounds` | — | `at_risk_days` = p75 of the sample, clamped to 30–730; `lapsed_days` = p95, clamped to `at_risk_days` + 30 … 1,095 | 100 gaps | Pack, else platform 180 and 730 |
| `value_tier_bounds` | — | `a_min_minor` = p90 and `b_min_minor` = p60 of `spend_24m_net_minor` over customers with a valid order in 730 days | 100 customers | Pack in the shop currency, else no tiers |
| `repeat_rate_365` | — | Share of customers whose first occasion started 365 to 1,095 days ago with a second occasion within 365 days | 50 customers | None |
| `second_order_curve` | day 30, 60, 90, 180, 365 | The same share within d days, among first occasions at least d days old | 50 per point | None |
| `days_to_second_order` | — | Median days from first to second occasion among the repeaters of `repeat_rate_365` | 30 customers | None |
| `accessory_pairs` | product id | For anchor P: products Q first bought in a later occasion within 365 days of the customer's first P purchase. Q is kept when lift ≥ 2, co-buyers ≥ 5 and its median unit price ≤ half of P's; top 5 by follow rate | 20 P buyers whose first P purchase lies 60–730 days back | Same rule by product type, else none |
| `accessory_window` | — | Over all pair hits: start = max(7, p10 of the days to Q), end = p75 | 30 hits | Pack, else none |
| `reorder_interval_days` | product id | Median days between consecutive purchases of the same product by the same customer | 10 pairs from 5 customers | Same rule by product type, else none |

Follow rate is co-buyers ÷ P buyers; lift is the follow rate ÷ the share of all buyers in the same window who bought Q. "Pack" means the play parameter of the same key in the shop's vertical pack ([`02-product.md`](./02-product.md) §4.4). Plays read `value`; the Desk notice of PRD-010 reads `source`.

### 4.5 Lifecycle stages and value tiers

d is the number of days since `last_order_at`, in the shop's time zone.

| Key | Rule |
| --- | --- |
| `prospect` | No valid order. |
| `new` | One occasion and d ≤ `at_risk_days`. |
| `repeat` | Two or more occasions and d ≤ `at_risk_days`. |
| `at_risk` | `at_risk_days` < d ≤ `lapsed_days`. |
| `lapsed` | d > `lapsed_days`. |

A customer with a valid order in the last 730 days gets tier `a` when `spend_24m_net_minor` ≥ `a_min_minor`, `b` when it is ≥ `b_min_minor`, and `c` otherwise. Everybody else has no tier. Default: tiers use net spend, because VAT rates differ between the countries a shop sells to. Default: the split is 10 / 30 / 60 %, because the top tier must stay small enough to treat personally.

Until its samples reach the minimum base, a young shop gets stage bounds from the pack or platform, and tiers only from pack bounds.

### 4.6 Customer X-ray

Needs: O = `read_orders`; H = `read_all_orders`; C = the customer reference on orders and `read_customers`. Basis `last_60_days` applies while H is missing; the column "60 days" says what it then shows.

| # | Figure | Computation | Needs | 60 days |
| --- | --- | --- | --- | --- |
| 1 | Orders and buyers | Valid orders, customers with one, guest-order share | O, C | Yes |
| 2 | Revenue | Spend gross and net, monthly bars | O | Yes |
| 3 | Order value | Average and quartiles, gross and net | O | Yes |
| 4 | Refunds and cancellations | Refunded amount ÷ gross revenue; cancelled orders | O | Yes |
| 5 | Returning revenue | Share of the last 365 days' gross revenue from occasions that are not a customer's first | O, H, C | No |
| 6 | Repeat rate | `repeat_rate_365` | O, H, C | No |
| 7 | Second-order curve | `second_order_curve` | O, H, C | No |
| 8 | Days to the second order | `days_to_second_order` | O, H, C | No |
| 9 | Rhythm by value tier | `repurchase_median_days` per tier | O, H, C | No |
| 10 | Value tiers | Bounds, customers and share of net revenue per tier | O, H, C | No |
| 11 | Lifecycle | Customers per stage with the bounds behind them | O, H, C | No |
| 12 | High-value customers going quiet | Customers that chapter 16's `high_value_quiet` rule selects today | O, H, C | No |
| 13 | Products | Top 10 by gross revenue; top 5 first-occasion products | O, C | Top 10 only |
| 14 | Follow-up purchases | Accessory pairs and reorder intervals found; top 5 pairs | O, H, C | No |
| 15 | Repeat within 60 days | Buyers with two occasions within the window; never compared with figure 6 | O, C | Only here |
| 16 | Reachability | Buyers by consent state and level (chapter 15) and by served policy country (TRU-022) | O, C | Yes |
| 17 | Data basis | History start, excluded orders by reason, withheld fields, time of computation | O | Yes |

A shop with the full grant but a short history gets basis `full_history`. Figures 5 to 12 and 14 then show „Noch zu wenig Daten“ with the expected date, which is the day the oldest first occasion becomes 365 days old. From Phase 3, figures 6 to 8 show the pooled benchmark of [`18-proof.md`](./18-proof.md) when it exists.

The Free plan shows every figure. Only the links from figures 10 to 12 to named customers become a plan hint, because the list needs `customers.list`.

### 4.7 Advisor memory and writer context

`getAdvisorMemory(tx, customerId)` returns the four fields of chapter 11 §4.9, read fresh:

| Field | Content |
| --- | --- |
| `first_name` | Decrypted, or null |
| `owned_products` | The 10 latest owned products: title, quantity, month and year of purchase |
| `earlier_needs` | Need keys of visitor-linked conversations, with month |
| `profile_summary` | Section 4.8, only while `trust.mayPersonalise` with use `profile` holds |

It returns null for an unknown, erased or merged-away row. Proof level and use `advice` are checked by chapter 11 (ADV-060).

`getWriterContext(tx, customerId)` returns titles and product types of the lines of the last five valid orders with month and year, the profile summary, `top_need_keys` and `locale`.

### 4.8 AI profiles

A customer is eligible when the shop is entitled to `customers.list`, `in_profile_limit` is true, `trust.mayPersonalise` with use `profile` holds, and the customer has a valid order or a linked conversation.

| Input sent | Limit |
| --- | --- |
| Owned and returned products | Title, product type, quantity, month and year; returned lines marked as returned, without amounts; the 20 latest lines |
| Conversation analyses of chapter 11 | Need keys with month, topics, objections, assessment, the summary of at most 140 characters; the 10 latest linked conversations |
| Need-profile constraints | `for_whom`, `experience`, `timing`; never `budget_max` |
| Language | The shop's primary locale, the language of the summary |

Never sent: names, contact data, country and city, order numbers, amounts and prices, value tier, lifecycle stage, consent state, discounts, mails, staff notes, Shopify tags, ids and transcripts. Every text passes `ai.maskPersonalData` first.

| Output field | Rule |
| --- | --- |
| `summary` | 1 to 600 characters; CUS-045 checks it |
| `need_keys` | 0 to 5 keys of the shop's pack; unknown keys are dropped |
| `experience` | A value of chapter 11's `experience` constraint, or null |

`inputs_hash` is the SHA-256 of the canonical input. After each facts run, `customers.profile.generate` takes eligible customers without a profile or with a changed hash, newest `last_activity_at` first, up to `customers.profiles.nightly_max`. „Profil neu erstellen“ on the detail queues one under the same 24-hour rule. At the hard `backoffice` limit the jobs wait as `blocked` (chapter 11). A failed profile is retried at the next input change or after 7 days. Generations are not counted; the plan's `customer_profiles` limit bounds who is eligible (BIL-045).

### 4.9 Ask about this customer [P3]

A member with `customers.person.ask` types a question of 3 to 500 characters on the detail. Code collects the sources newest first, up to 30,000 characters, and numbers each one:

| Source | Content sent |
| --- | --- |
| Orders | Date, products, quantities, refund and cancellation state; no amounts, no order names |
| Conversations | Masked messages, at most 400 characters each |
| Mails | Subject and the first 600 characters of the text, without codes and links |
| Consent events | Date, new state, source |

The `writer` role answers in the member's language in at most 1,200 characters (budget `backoffice`, 60-second timeout). Code drops citations of numbers it did not send and renders each kept one as a chip that opens the timeline entry. An answer without a kept citation shows „Dazu finde ich nichts in den Daten.“ / "I find nothing about this in the data." Amounts stay out, because numbers are never taken from model text. A person with `profiling_objected_at` set answers `409 profiling_objected`.

### 4.10 Merges

| Reason | Raised when | Decision |
| --- | --- | --- |
| `email_collision` | A Shopify customer's new or changed address equals a lead's `email_hash` and CUS-056's conditions fail | Review |
| `shopify_merge` | CUS-010 finds a missing customer's orders under another customer | Automatic |
| `staff` | A member picks „Mit anderem Kunden zusammenführen“ on the detail | The member, in the dialog |

The survivor is the row with a Shopify id; between two leads, the older row. `customers.merge(tx, { survivorId, mergedId, reason, actor })`:

1. Lock both rows in id order. Refuse two Shopify ids (`merge_not_allowed`), an erased side (`erased`) and a row changed since the candidate was shown (`conflict`).
2. Apply the merge plan `packages/modules/customers/merge-plan.ts`. Each (table, column) is `repoint`, `keep_or_drop` (keep the survivor's row; move the other only when the survivor has none) or `drop` (derived data); history columns (`merge_candidates`) keep the merged id. The plan test parses `db/migrations/*.sql`. Further entries: `repoint` for `customer_identities`, `orders`, `exports.subject_id` and the `customer_id` of `desk_items`, `outbound_messages`, `discount_codes`, `integration_outbox` and `inbound_messages`; `keep_or_drop` for `signals`, `campaign_recipients` and `holdout_assignments`. Before repointing, an open play or campaign item of the merged person is resolved with `merged` where the survivor has one (OUT-007).
3. Fill the survivor's empty contact columns from the merged row, encrypted again for the survivor's row.
4. Call chapter 15's consent merge in the same transaction.
5. Delete the merged row, store its id as `merged_customer_id` on the candidate, set `facts_dirty_at` and drop the survivor's profile.
6. Audit `customers.merged`; emit `customers.customer.merged`.

A candidate ends as `merged`, `kept_apart` or `obsolete`, the last when a side is merged elsewhere; an erasure deletes every candidate naming the person.

### 4.11 Write-back to Shopify [P3]

The facts run derives each Shopify customer's target tags from chapter 16's segment list, each with the prefix `customers.shopify_tag_prefix` (default `advisor:`, independent of the product name as in O24). It queues `customer.tags` only when the set's hash differs from `customers.shopify_tags_hash`. Metafields go through `metafield.set` in the app's namespace with keys `lifecycle_stage`, `value_tier`, `next_reorder_on`, `last_consultation_on` and `need_keys`. An erasure also queues the empty set; default: it also clears the five metafields, as an objection to profiling and a consent other than `subscribed` do (CUS-061).

### 4.12 Currency and VAT

| Amount | Rule |
| --- | --- |
| Per order | Shopify's shop-currency `total_minor`, `tax_minor`, `shipping_minor`, `discount_minor`; `presentment_currency` and `presentment_total_minor` for display |
| Gross after refunds | max(0, `total_minor` − `refunded_minor`) |
| Net after refunds | Gross after refunds × (`total_minor` − `tax_minor`) ÷ `total_minor`, 0 when the total is 0, because a refund's tax share is not always itemised |

Rounding is half up at the minor unit, per order, before summing.

**PoC reference.** `docs/CUSTOMERS.md`, `docs/REPURCHASE_ANALYSIS.md`, `docs/CUSTOMER_ACCOUNT.md` §4 and §8, `src/lib/customer-facts-core.mjs`, `src/lib/customer-facts.ts`, `src/lib/repurchase-analysis.mjs`, `src/lib/customer-merge.mjs`, `src/lib/customer-fk-plan.mjs`, `src/lib/customer-timeline.mjs`, `src/lib/customer-ask-core.mjs`, `src/lib/customer-profile-core.mjs`, `src/lib/shopify-customer-map.mjs`.

## 5. Data

Every table has `shop_id`, a uuid v7 `id` unless a primary key is named, `created_at`, `updated_at` and the row-level policy.

| Table | Purpose | Columns (pii) | Keys; retention |
| --- | --- | --- | --- |
| `customers` | One person per shop | `shopify_customer_id` bigint, `email_hash` bytea, `search_token_hashes` bytea[] (identifier); `email`, `first_name`, `last_name` bytea, encrypted (contact); `origin` (`shopify`, `capture`, `storefront_login`), `locale`, `country_code`, `country_source` (`default_address`, `order_shipping`, `conversation_market`), `shopify_tags` text[] (behaviour); `shopify_created_at`, `shopify_updated_at`, `first_seen_at`, `facts_dirty_at`, `shopify_tags_hash`, `is_test` (none); chapter 15's consent columns and `profiling_objected_at` | Unique `(shop_id, shopify_customer_id)` where set; unique `(shop_id, email_hash)` where `shopify_customer_id` is null; GIN on `search_token_hashes`; mirror, leads in class `contact` |
| `customer_identities` | Links | `customer_id`, `kind` (`visitor`, `capture`), `visitor_id`, `conversation_id` (identifier); `proved_at`, `ended_at`, `end_reason` (`shop_logout`, `handover`, `erased`, `merged`) | One open `visitor` link per visitor; class `conversation` |
| `orders` | Ledger | `shopify_order_id`, `shopify_customer_id`, `customer_id`, `name` (identifier); `processed_at`, `cancelled_at`, `financial_status`, `fulfillment_status`, `currency`, the amounts of section 4.12, `taxes_included`, `discount_codes` text[], `shipping_country_code`, `is_test`, `shopify_updated_at` (behaviour), `attribution_markers` jsonb (SHA-256 hashes of the `_adv` and `_adv_link` values found in order attributes and line properties, with their place; identifier; [`18-proof.md`](./18-proof.md)) | Unique `(shop_id, shopify_order_id)`; index `(shop_id, customer_id, processed_at)`; mirror |
| `order_lines` | Line items | `order_id`, `shopify_line_item_id`, `product_id`, `variant_id` (none); `title`, `variant_title`, `product_type`, `quantity`, `refunded_quantity`, `unit_price_minor`, `discounted_total_minor`, `tax_minor` (behaviour) | Unique `(shop_id, shopify_line_item_id)`; mirror |
| `refunds` | Refunds | `order_id`, `shopify_refund_id`, `amount_minor`, `currency`, `refunded_at`, `line_quantities` jsonb (behaviour) | Unique `(shop_id, shopify_refund_id)`; mirror |
| `customer_facts` | Section 4.3 | `customer_id` and the facts (behaviour); `facts_version`, `computed_at` | Primary key `(shop_id, customer_id)`; with the customer |
| `shop_measurements` | Section 4.4 | `key`, `by_value`, `value` jsonb, `measured_value` jsonb, `base_n`, `min_base`, `source` (`measured`, `pack`, `platform`, `none`), `horizon_days`, `version`, `computed_at` (none) | Unique `(shop_id, key, by_value)`; until purge |
| `xray_reports` | Section 4.6 | `basis` (`full_history`, `last_60_days`), `status` (`queued`, `running`, `ready`, `failed`), `figures` jsonb, `schema_version`, `requested_by`, `computed_at` (none) | 24 months |
| `customer_profiles` | Section 4.8 | `customer_id`; `summary` (content); `need_keys`, `experience` (behaviour); `inputs_hash`, `status` (`ready`, `failed`), `failure_code`, `model`, `prompt_version`, `generated_at` | Primary key `(shop_id, customer_id)`; with the customer |
| `merge_candidates` | Section 4.10 | `customer_a_id` < `customer_b_id`, `reason`, `evidence` jsonb (identifier); `status` (`open`, `merged`, `kept_apart`, `obsolete`), `decided_by`, `decided_at`, `survivor_id`, `merged_customer_id` | Unique `(shop_id, customer_a_id, customer_b_id, reason)`; `kept_apart` while both rows exist, others 24 months |

- **Encryption.** XChaCha20-Poly1305 with the shop's data key (`shop_keys`, chapter 21); associated data `shop_id|customers|<column>|<id>`. A merge encrypts moved values again.
- **Search tokens.** First name, last name, the address's local part and its domain are lower-cased, stripped of diacritics, `ß` → `ss`, and split at spaces, dots and hyphens. Each token and each prefix of 3 to 12 characters is stored as HMAC-SHA-256 under `KEY_SEARCH_TOKEN` over `shop_id` and the token. A query token must match one hash.
- **Address hash.** Default: `email_hash` is HMAC-SHA-256 under `KEY_EMAIL_HASH` over `shop_id` and the normalised address (CUS-005), like the search tokens, so one address does not link persons across shops.
- **Mirror.** Mirror rows follow Shopify and erasure ([`15-trust.md`](./15-trust.md) §4.12). `identity_link_codes` belongs to chapter 21.

## 6. Interfaces

- **Public interface of `modules/customers`:** `ensureFromShopify`, `findOrCreateByEmail`, `linkVisitor`, `unlinkVisitor`, `attachCapture`, `getVisitorLink`, `getContact(customerId)` (decrypted address and first name for chapter 17), `getAdvisorMemory`, `getWriterContext`, `measurement(shopId, key, by?)`, `netRevenueSince(shopId, days)` (order totals after refunds and net of VAT, derived per order as section 4.12 says, over valid orders placed in the last `days` days, in minor units of the shop currency, with that currency; [`20-onboarding.md`](./20-onboarding.md)'s `recommendPlan` asks for 60 days), `dropProfile`, `merge`, `erasePersonData`, `purgeShopData`.
- **Calls into other modules:** `trust.applyConsent`, `trust.isErased`, `trust.mayPersonalise`, chapter 15's consent merge (name assumed); `ai.object`, `ai.call`, `ai.maskPersonalData`; `registerResource`, `runImport`, `enqueueOutbox`; `entitled`; `platform.audit`.

| Route | Intents |
| --- | --- |
| `/app/customers` | `activate` |
| `/app/customers/:id` | `regenerate_profile`, `merge_with`, `ask` [P3] |
| `/app/customers/merges` | `merge`, `keep_apart` |
| `/app/customers/xray` | `recompute`, `download_pdf` |

- **Jobs.** Registry: `customers.import.run`, `customers.facts.compute`, `customers.profile.generate`, `customers.xray.compute`; handlers of chapter 10's `customers.customer.sync` and `customers.order.sync`. New: `customers.measurements.compute` (weekly per shop in the night to Monday, after the reconcile).
- **Events emitted.** `customers.customer.changed` (with field names), `customers.order.recorded`; new: `customers.customer.merged`, `customers.xray.ready`.
- **Events consumed.** `advisor.conversation.finished`, `trust.consent.changed`, `outreach.message.sent` and chapter 17's click events mark customers dirty.
- **Settings.** `customers.occasion_gap_days` (7; 1–30), `customers.profiles.nightly_max` (2,000; 0–20,000), `customers.shopify_tag_prefix` (`advisor:`; 2–20 characters ending in `:`).
- **Feature flags.** `customers.module` (P2); `customers.ask`, `customers.writeback` (P3). **Entitlement key** (chapter 22): `customers.list`.
- **Permission asked** (chapter 19): `customers.person.ask` (O A E) [P3].
- **Error codes.** `module_not_active`, `scope_missing`, `merge_not_allowed`, `erased`, `conflict`, `xray_recently_computed`, `profile_rejected`, `ask_limit_reached`, `profiling_objected`.
- **Audit events.** `customers.activated`, `customers.merged`, `customers.kept_apart`, `customers.asked` [P3].

## 7. User interface

Screens, tabs and permissions are chapter 19's. This section gives the keys and the copy.

### 7.1 List keys

| URL key | Values |
| --- | --- |
| `view` | `new` = stage `new`; `top` = tier `a`; `at_risk` = stage `at_risk`; `leads` = no Shopify id; `advised` = fact `advised`; `consented` = consent `subscribed` |
| `stage` | Stage keys, comma-separated |
| `tier` | `a`, `b`, `c`, `none` |
| `consent` | Consent states of chapter 15 |
| `q` | Address, name tokens, order name such as `#1001`, Shopify customer id |
| `sort` | `activity` (default), `spend`, `orders`, `last_order`, `first_seen`; newest or largest first |

### 7.2 Copy

| Element | Deutsch | English |
| --- | --- | --- |
| Stages | Ohne Kauf · Erstkauf · Wiederkauf · Gefährdet · Inaktiv | No purchase · First purchase · Repeat buyer · At risk · Lapsed |
| Value tiers | Wertklasse A · B · C | Value tier A · B · C |
| Stage tip | „Gefährdet: seit mehr als {n} Tagen kein Kauf. In Ihrem Shop kommen 75 % der Wiederkäufe früher.“ | "At risk: no purchase for more than {n} days. In your shop, 75 % of repeat purchases come sooner." |
| Activation | „Kundenmodul aktivieren“ – „Sie geben Zugriff auf Kunden und alle Bestellungen. Zuerst schließen Sie den Auftragsverarbeitungsvertrag ab.“ | "Activate customers" – "You give access to customers and all orders. First accept the data processing agreement." |
| Import | „Kunden werden importiert: {done} von {total}“ | "Importing customers: {done} of {total}" |
| Too little data | „Noch zu wenig Daten ({n} von mindestens {m}). Voraussichtlich ab {date}.“ | "Not enough data yet ({n} of at least {m}). Expected from {date}." |
| 60-day basis | „Ohne Zugriff auf alle Bestellungen zeigt die Analyse nur die letzten 60 Tage.“ | "Without access to all orders, the analysis covers the last 60 days only." |
| Plan hint | „Die Kundenliste ist ab dem Tarif Start enthalten.“ | "The customer list is included from the Start plan." |
| VAT labels | „inkl. MwSt.“ · „ohne MwSt.“ (de-CH „MWST“) | "incl. VAT" · "excl. VAT" |
| Profile | „KI-Profil vom {date}“ · „Profil neu erstellen“ | "AI profile of {date}" · "Rebuild profile" |
| Merge | „Zusammenführen?“ – „Der Eintrag ohne Shopify-Konto geht im anderen auf. Das lässt sich nicht rückgängig machen.“ · „Getrennt lassen“ | "Merge?" – "The entry without a Shopify account is folded into the other. This cannot be undone." · "Keep apart" |
| X-ray | „Kundenanalyse“ · „Neu berechnen“ | "Customer X-ray" · "Recompute" |

The detail's badges are stage, value tier, consent and „{n}× beraten“ / "advised {n}×"; the `overview` tab holds the profile card and the timeline.

## 8. Privacy, security and failure behaviour

- **Minimal record.** The address serves sending and matching, the first name greetings and memory, the last name recognition by staff, locale the mail language, country the jurisdiction gate. Nothing else of Shopify's contact data is stored, and a shop that has never held `customers.list` stores no address and no name of a Shopify customer (CUS-006).
- **Erasure.** `customers.erasePersonData` deletes links, facts, profile and candidates and anonymises the person's orders (clears `customer_id`, `shopify_customer_id` and `name`) before chapter 15 deletes the row, so shop totals stay right. The person's orders are those with its `customer_id`, its Shopify customer id, or a `shopify_order_id` in the erasure's `orderIds`, also when no `customers` row exists ([`15-trust.md`](./15-trust.md) 4.11).
- **Purge.** `purgeShopData` deletes every table; deleting the data key last leaves backups without readable contact data.
- **Logs and models.** Logs carry ids only. Model inputs follow CUS-044 and 11's back-office rules; „Fragen zum Kunden“ stores no text.
- **Failures.** A failed facts, measurement or X-ray run keeps the previous rows and shows their age; chapter 19's health checks „Kundenimport“ and „Rückschreiben“ turn red. A database error in `linkVisitor` returns no link, so the proof level stays below 2.

## 9. Acceptance checks

1. A fixture shop with hand-computed results matches every fact of section 4.3 and every measurement of section 4.4.
2. A gap whose earlier occasion is younger than H never enters the sample.
3. A shop with 99 gaps serves pack lifecycle bounds with `source = 'pack'` and the sample in `measured_value`.
4. Without `read_all_orders` the X-ray has basis `last_60_days`, and figures 5 to 12 and 14 show the grant notice.
5. On Free every X-ray figure renders, no figure links to a customer, and no `customers.email` is filled.
6. A database dump holds no readable address or name; a search for a full address and for a three-letter name prefix each finds the row.
7. The profile fixture's model input holds no forbidden field, and a summary containing „120 €“ is rejected.
8. A migration adding a column that references `customers(id)` without a merge-plan entry fails CI.
9. `linkVisitor` for an erased Shopify id returns `erased` and writes nothing.
10. An order placed in CHF on a euro shop counts with its euro amounts; no presentment amount enters a sum.
11. A Shopify address change onto a confirmed lead's address merges both rows; onto an unconfirmed lead with a conversation it creates a candidate.
12. After an erasure, shop revenue is unchanged and no row references the person.

## 10. Open points

- OPEN (owner): May the app request Shopify's address field to keep only the country code? Default: yes, because recipient countries (B15, TRU-022) are unknown otherwise; chapter 10's review default asks for name and e-mail only.
- OPEN (owner): Encrypting contact columns rules out substring search and sorting by name. Default: encrypt.
- OPEN (owner): Value tiers split 10 / 30 / 60 % on net spend over 24 months. Default as stated.
- To verify at build time: Shopify's shop-currency amount, tax and refund fields; the financial status values; customer locale; the default-address and shipping country under the address grant.
- To verify at build time: whether the customer reference on orders needs `read_customers` or a protected-data level.
- To verify at build time: how Shopify reports a customer merge (topic, deletion of the merged customer).
- To verify at build time: customer metafields in the app namespace and their visibility to Flow and segments.

<!-- status: complete -->
