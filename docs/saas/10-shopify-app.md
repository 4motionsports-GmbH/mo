# 10 — The Shopify app

> **Owner of:** the app as Shopify sees it — configuration, distribution, scopes, installation and tokens, webhooks, the sync machinery (bulk import, reconcile, silence alarm, rate gate, outbox to Shopify), the API version policy, the extension inventory, the App Proxy, app-owned metafields, uninstall, development stores, the two review gates, Shopify's tooling for coding agents.
> **Not here:** widget behaviour ([`12-widget.md`](./12-widget.md)), billing rules ([`22-billing.md`](./22-billing.md)), what is synced into which table ([`13-brain.md`](./13-brain.md), [`14-customers.md`](./14-customers.md)), consent, erasure and purge rules ([`15-trust.md`](./15-trust.md)), sign-in and roles ([`21-auth.md`](./21-auth.md)), servers and egress addresses ([`40-infrastructure.md`](./40-infrastructure.md)).

Vendor facts come from [`research/shopify-platform.md`](./research/shopify-platform.md) (15 December 2026). What that brief does not confirm is listed in section 10.

## 1. Purpose and scope

This chapter fixes how the product installs on a shop, authenticates, exchanges data with Shopify and passes Shopify's reviews. Other chapters decide what is synced and use this machinery.

| Phase | Capability |
| --- | --- |
| P0 | TOML configuration, two app records, CI deploy; managed installation, token service; webhook intake, compliance topics, uninstall; API client with rate gate and version pin |
| P1 | App Proxy, theme extension shell, web pixel, app-data metafields; imports, hints, reconcile, silence alarm, outbox; review gate 1 |
| P2 | Optional customer scopes; customer and order import; outbox kinds for consent and discount codes; review gate 2 |
| P3 | Outbox kinds for tags and erasure, with the scope `write_customer_data_erasure`; customer account extension, admin blocks, Flow, product metafields, public listing |

## 2. Concepts

- **App record** — one app in Shopify's Dev Dashboard with its own client id and secret. There are two: production and staging.
- **Installation** — one shop's link to an app record: tokens, granted scopes, health (`shop_installations`).
- **Hint** — a webhook. It says something changed; the worker re-reads the current state.
- **Target state** — what a `shopify_outbox` row says Shopify must look like afterwards.

## 3. Requirements

### 3.1 App and configuration

- **SHP-001** [P0] There must be one public app, unlisted until the public launch, and one staging app record that is never submitted for review.
- **SHP-002** [P0] Scopes, webhook subscriptions, App Proxy, network access and metafield definitions must be declared only in TOML and deployed only by CI, never with `--allow-deletes`.
- **SHP-003** [P0] The server release that handles a new topic, proxy route or extension endpoint must be live before the app version declaring it is released.
- **SHP-004** [P0] Each installation must store its app record's client id, and only the app registry in `packages/shopify` may resolve secrets (a pilot may need a second app record, O7).
- **SHP-005** [P0] Every Admin API call must be GraphQL, go through `shopify.withAdminClient` from `worker` or `admin`, and leave over IPv4 from an allow-listed address; `edge` must make none.
- **SHP-006** [P0] An Admin API `403` must raise `shopify.admin_api_forbidden`, because it signals a gap in the IP allow-list.

### 3.2 Scopes

- **SHP-007** [P1] An app version must request exactly the scopes that section 4.2 lists for the released phases.
- **SHP-008** [P2] Phase 2's customer scopes must be optional scopes requested when a merchant activates the Customers module, so that an advisor-only shop grants no access to customer data.
- **SHP-009** [P1] Work that needs a scope the shop has not granted must wait as `blocked` instead of failing.

### 3.3 Installation and tokens

- **SHP-010** [P0] Installation must be Shopify's managed installation, with no OAuth callback logic and no field asking for a shop domain.
- **SHP-011** [P0] Every embedded `/app/*` request must carry an ID token verified by Shopify's server package, else answer `401 session_token_invalid`.
- **SHP-012** [P0] The first verified request of a shop without an installation row, or whose token state is `none`, `reauth_required` or `revoked`, must exchange the ID token for an expiring offline pair and enqueue `shop.install` in the storing transaction.
- **SHP-013** [P0] Offline tokens must be stored envelope-encrypted; an online token must be used once to read the staff member and then be discarded.
- **SHP-014** [P0] Token exchange and refresh for one shop must run under one database lease, because Shopify forbids running both at once.
- **SHP-015** [P0] A pair must be refreshed when its access token has under 120 seconds left (AUT-045), and `shopify.token.refresh` must refresh every installed shop every 24 hours.
- **SHP-016** [P0] A refresh whose result was not stored must be repeated with the stored refresh token, because Shopify accepts it until the new one is used.
- **SHP-017** [P0] A rejected refresh token must set token state `reauth_required`, hold the shop's Shopify work without failing it, and notify the shop's owner.

### 3.4 Webhooks

- **SHP-018** [P0] Intake must verify the HMAC over the raw body in constant time before parsing, and answer `401` without storing anything on failure.
- **SHP-019** [P0] Intake must store the delivery in `webhook_inbox`, enqueue `shopify.webhook.process` in the same transaction, and answer `200` within 1 second (99th percentile).
- **SHP-020** [P0] A repeated `X-Shopify-Webhook-Id` must be answered `200` and not processed again.
- **SHP-021** [P0] Intake must answer `503` when the database is unreachable, so that Shopify retries.
- **SHP-022** [P1] Product, order and customer topics must be subscribed with `include_fields` limited to ids and timestamps, so that their inbox rows hold no personal data.
- **SHP-023** [P1] A hint must be processed by re-reading the resource with the owner module's one query and mapper, never by applying the payload.
- **SHP-024** [P1] Hints for the same resource must coalesce into one job (singleton key, 5-second delay).
- **SHP-025** [P1] A mirror write must be skipped when the stored `shopify_updated_at` is newer than the fetched one, because Shopify guarantees no order.
- **SHP-026** [P0] Compliance topics and `app/uninstalled` must be processed for every shop regardless of plan, feature flag, token state or module activation.
- **SHP-027** [P0] `/webhooks/shopify` and `/proxy/*` must be exempt from every bot challenge, proved by a platform test.

### 3.5 Imports, reconcile, silence alarm

- **SHP-028** [P1] An import must use a bulk query, poll its status instead of trusting `bulk_operations/finish`, and resume from its checkpoint after a restart.
- **SHP-029** [P1] Every import must have a paginated fallback producing the same rows, because bulk access can lapse.
- **SHP-030** [P1] Every shop must run one bulk query per week (the full reconcile), and `shopify.bulk_idle` must fire after 21 days without a successful bulk run.
- **SHP-031** [P1] `shopify.reconcile.run` must re-read nightly everything changed since the start of the last complete run minus 1 hour; an incomplete run must not move that floor.
- **SHP-032** [P1] The reconcile must use the mapper and write function of the hint path, so that a webhook gap costs time, never a figure.
- **SHP-033** [P1] The full run must hand ids found in the mirror but not in Shopify to the owner module, because deletions never appear in an `updated_at` query.
- **SHP-034** [P1] `shopify.webhooks_silent` must fire for a shop without any webhook for 48 hours while the reconcile found changes in that period.
- **SHP-035** [P1] A platform alert must fire after 15 minutes without a verified webhook from any of 10 or more active shops, or after 5 signature failures within 10 minutes.

### 3.6 Rate gate and retries

- **SHP-036** [P0] The rate gate must read each shop's bucket from the throttle status of every response, never from hard-coded plan limits.
- **SHP-037** [P0] A `THROTTLED` response must raise a gate shared by all processes for that shop; a job deferred by it must not count an attempt.
- **SHP-038** [P0] `background` calls must wait while the estimated bucket is under 50 % of its maximum, so that interactive and compliance calls find budget.
- **SHP-039** [P0] The client must retry reads on network errors, `408`, `500`, `502`, `503` and `504`, and must never auto-retry a mutation after a transport failure, because it may have taken effect.

### 3.7 Outbox to Shopify

- **SHP-040** [P1] Every write to Shopify outside billing must be a `shopify_outbox` row holding target state and ids only, inserted in the transaction of its cause.
- **SHP-041** [P1] A new target for the same shop, kind and subject must replace a row that is still pending.
- **SHP-042** [P2] A push that creates an object must first read whether it exists, because a blind retry could create it twice.
- **SHP-043** [P1] A failed push must back off 1, 5, 15, 30, 60, 120 and 240 minutes and turn `dead` after 8 attempts or a permanent user error, raising `shopify.outbox_dead`.

### 3.8 API version

- **SHP-044** [P0] One constant in `packages/shopify` must set the API version of the client, both TOML files and every extension; CI must fail when they differ.
- **SHP-045** [P0] A response whose `X-Shopify-API-Version` differs from the requested one must raise `shopify.api_version_mismatch`, because Shopify silently serves the oldest supported version instead.
- **SHP-046** [P1] The version must be raised within 30 days of each quarterly release and before every submission.

### 3.9 App Proxy, metafields, extensions

- **SHP-047** [P1] Every `/proxy/*` request must pass the signature check of section 4.11 with a `timestamp` within 300 seconds of now, else answer `401`.
- **SHP-048** [P1] The only identity taken from a proxy request must be `logged_in_customer_id` when it is a positive integer; a client-supplied customer id must be ignored.
- **SHP-049** [P1] Proxy responses must not stream and must send `Cache-Control: no-store`; storefront links to the proxy must be built from `path_prefix`.
- **SHP-050** [P1] The theme app extension must render only while `$app.widget_enabled` is true, which is the per-shop kill switch.
- **SHP-051** [P1] CI must fail when the widget build contacts a host missing from `[network_access]`.

### 3.10 Uninstall

- **SHP-052** [P0] Within 60 seconds of intake, `app/uninstalled` must mark the installation `uninstalled`, wipe its tokens, cancel the shop's schedules, queued jobs and pending outbox rows, and emit `shop.uninstalled`.
- **SHP-053** [P0] An `app/uninstalled` delivery triggered before the current `installed_at` must be ignored.
- **SHP-054** [P0] `shop/redact` must create the purge order through Trust; a shop uninstalled for 72 hours without one must raise `shopify.purge_trigger_missing` and get the order anyway.

### 3.11 Environments, review, tooling

- **SHP-055** [P0] Development stores and the staging app must never hold data of real customers.
- **SHP-056** [P1] A submission or access request must not be filed before every line of its checklist (section 4.14) is ticked in the preparing pull request.
- **SHP-057** [P0] `pnpm check` must run `shopify app security check` and validate every GraphQL document against the pinned Admin schema.
- **SHP-058** [P0] Shopify's CLI and Dev MCP server must run at pinned versions with `OPT_OUT_INSTRUMENTATION=true`.
- **SHP-059** [P2] An `operator_admin` must be able to suspend a shop for a breach of the terms and to reinstate it, each with a typed reason and a notice to the owners; while the shop is `suspended`, its jobs must end `skipped` except those [`04-api.md`](./04-api.md) section 12.1 names, the widget must offer only the hand-over form, and export, data requests, erasure and billing sync must keep working (section 5).

## 4. Behaviour in detail

### 4.1 The configuration file

`shopify.app.toml` is the production file; `shopify.app.staging.toml` differs only in `client_id`, `name`, `handle` and hosts (`app.staging.{{domain}}`, `api.staging.{{domain}}`). The IP allow-list and the bulk-operation switch are set in the Dev Dashboard.

```toml
client_id = "{{shopify_client_id}}"
name = "{{product_name}}"
handle = "{{app_handle}}"
application_url = "https://app.{{domain}}/app"
embedded = true

[access_scopes]
scopes = "read_products,read_inventory,read_content,read_legal_policies,read_markets,read_orders,write_app_proxy,write_pixels,read_customer_events"
optional_scopes = ["read_customers", "write_customers", "write_discounts", "read_all_orders"]   # P2; "write_customer_data_erasure" joins in P3

[access.admin]
embedded_app_direct_api_access = false   # browser calls would bypass rate gate and audit

[auth]
redirect_urls = ["https://app.{{domain}}/auth/shopify/callback"]   # unused with managed installation

[webhooks]
api_version = "2026-10"   # the constant of SHP-044

[[webhooks.subscriptions]]
compliance_topics = ["customers/data_request", "customers/redact", "shop/redact"]
uri = "https://api.{{domain}}/webhooks/shopify"

[[webhooks.subscriptions]]
topics = ["app/uninstalled", "app/scopes_update", "shop/update", "bulk_operations/finish",
          "app_subscriptions/update", "app_subscriptions/approaching_capped_amount",
          "inventory_levels/update"]
uri = "https://api.{{domain}}/webhooks/shopify"

[[webhooks.subscriptions]]
topics = ["products/create", "products/update", "products/delete",
          "collections/create", "collections/update", "collections/delete",
          "orders/create", "orders/updated", "orders/paid", "orders/cancelled",
          "customers/create", "customers/update", "customers/delete"]   # customers: P2
uri = "https://api.{{domain}}/webhooks/shopify"
include_fields = ["id", "updated_at"]

[[webhooks.subscriptions]]
topics = ["customers_email_marketing_consent/update"]   # P2
uri = "https://api.{{domain}}/webhooks/shopify"
include_fields = ["customer_id"]

[app_proxy]
url = "https://api.{{domain}}/proxy"
prefix = "apps"
subpath = "{{app_handle}}"

[network_access]
allowed_sources = ["https://api.{{domain}}"]
allowed_navigation_hosts = ["www.{{domain}}"]   # the product mark (WGT-034); exact key and form to verify

[product.metafields.app.advisor_answers]   # P3
type = "json"
name = "Advisor answers"
access.storefront = "PUBLIC_READ"

# P3, written only while the tag and metafield route of chapter 16 is on (CUS-061, CUS-062);
# one block each for lifecycle_stage, value_tier, next_reorder_on, last_consultation_on, need_keys
[customer.metafields.app.lifecycle_stage]
type = "single_line_text_field"
name = "Lifecycle stage"
```

### 4.2 Scopes by phase

| Scope | From | Reason |
| --- | --- | --- |
| `read_products` | P1 | Catalog mirror: products, variants, collections |
| `read_inventory` | P1 | Availability; Shopify refuses the `inventory_levels/update` subscription without it |
| `read_content` | P1 | Shop pages as a Brain source |
| `read_legal_policies` | P1 | Shipping and return policies the advisor quotes |
| `read_markets` | P1 | Markets and currencies, to hide prices outside the served market |
| `read_orders` | P1 | Orders of the last 60 days, for attribution |
| `write_app_proxy` | P1 | The App Proxy |
| `write_pixels`, `read_customer_events` | P1 | The web pixel |
| `read_customers`, `write_customers` | P2, optional | Customer mirror; consent, tags and customer creation |
| `write_customer_data_erasure` | P3, optional | Forwarding an erasure to Shopify (TRU-051) |
| `write_discounts` | P2, optional | Single-use discount codes |
| `read_all_orders` | P2, optional | Orders older than 60 days for the X-ray; granted by Shopify on request |
| `read_translations` | P3 | Product texts in further languages |
| `read_fulfillments` | P3, optional | Order status in the chat |
| `write_products` | P3, optional | Only if app-owned product metafields need it |

The app never requests `write_orders`, `read_themes` or `write_themes`.

### 4.3 Installation and tokens

1. The merchant opens the install link; Shopify shows the released version's scopes and installs.
2. Shopify loads `application_url` in the admin; `admin` verifies the ID token and takes the shop from `dest`.
3. No installation row, or token state `none`, `reauth_required` or `revoked`: (a) one short transaction through `db.asPlatform('shopify.install')` upserts `shops` by `myshopify_domain` (status `installing` until `shop.install` ran; an `organizations` row is inserted only when the `shops` row is new), inserts a `shop_keys` row when the shop has no active key, and upserts `shop_installations` (`app_client_id`, status `active`; a new row starts with token state `none` and no tokens, an existing row keeps its pair); concurrent requests converge on the same rows through the unique keys. (b) The token service ([`21-auth.md`](./21-auth.md) 4.8, called with the session token) claims the lease on that row; a request that loses waits there and then uses the stored pair. (c) The winner exchanges the ID token (`expiring=1`) outside any transaction. (d) One transaction stores the pair under the shop's data key, sets token state `ok`, releases the lease and enqueues `shop.install`.
4. `admin` exchanges the ID token for an online token, hands the staff member to [`21-auth.md`](./21-auth.md) and discards it. The onboarding ([`20-onboarding.md`](./20-onboarding.md)) appears without waiting for `shop.install`.
5. `shop.install` (idempotent) fills the Shopify-derived columns of `shops` (section 5), stores granted scopes, queues `metafield.set` (`$app.widget_enabled = false`) and `pixel.ensure`, and emits `shop.installed`. A shop whose country is not served (`trust.isCountryServed`) gets the state `country_not_served`: no import starts (PRD-025), and `shop/update` re-evaluates the state.

A reinstall before the purge runs the same flow on the existing `shops` row; after the purge the upsert creates a new row, because the purge nulls `myshopify_domain` ([`21-auth.md`](./21-auth.md) 4.2 step 2).

**Token service.** `shopify.withAdminClient(shopId, callClass, fn)` supplies a valid access token and applies rate gate, retry rules, version pin and an audit entry for mutations (`shopify.mutation.sent`, [`04-api.md`](./04-api.md) section 19). Refresh ([`21-auth.md`](./21-auth.md) 4.8 owns this behaviour):

1. Claim the lease with one conditional update: `token_lease_until = now() + 30 s` where it is free or expired.
2. Won: call the token endpoint (timeout 10 seconds) with the stored refresh token; store the pair and clear the lease in one transaction.
3. Lost: re-read every 200 ms for at most 10 seconds, then fail with `shopify_token_busy` (retryable).

Token states besides `ok`:

- `none` — the row exists, no pair is stored yet (step 3); Shopify work waits.
- `refresh_failing` — 3 consecutive refresh failures by network or `5xx`; work continues while the access token lives; alert `shopify.token_degraded` after 60 minutes.
- `reauth_required` — refresh token rejected or expired; jobs and outbox rows wait; the storefront keeps reading the mirror; the next opening of the app repeats step 3.
- `revoked` — after `app/uninstalled`.

### 4.4 Webhook topics and dispatch

Default: classic webhooks over HTTPS, declared in TOML (B23). `shopify.webhook.process` routes by topic and never calls Shopify. `x/*` stands for the topics of section 4.1.

| Topics | From | Stored payload | Routed to |
| --- | --- | --- | --- |
| `customers/data_request`; `customers/redact`; `shop/redact` | P0 | Full | `trust.dsr.process`; `trust.erasePerson`; the purge order (SHP-054) |
| `app/uninstalled` | P0 | Full | `shop.offboard` |
| `app/scopes_update` | P0 | Full | Store granted scopes; release `blocked` work |
| `shop/update` | P0 | None | Re-read the shop fields |
| `app_subscriptions/*` | P1 | Full | Billing ([`22-billing.md`](./22-billing.md)) |
| `bulk_operations/finish` | P1 | Full | Wake the import's poll |
| `products/*` | P1 | Id, `updated_at` | `catalog.product.sync` |
| `collections/create`, `collections/update`, `collections/delete` | P1 | Id, `updated_at` | `catalog.collection.sync` (membership changes of automated collections have no topic and stay with the reconcile) |
| `inventory_levels/update` | P1 | Full (no personal data) | Find the item's product in the mirror, then `catalog.product.sync` |
| `orders/*` | P1 | Id, `updated_at` | `customers.order.sync` |
| `customers/create`, `customers/update` | P2 | Id, `updated_at` | `customers.customer.sync` |
| `customers_email_marketing_consent/update` | P2 | Customer id | `customers.customer.sync`, which reads the consent and calls `trust.applyConsent` |
| `customers/delete` | P2 | Id | The merge check of CUS-010 first (Shopify may delete a customer it merged into another); otherwise `trust.erasePerson` (trigger `shopify`; nothing goes back to Shopify) |

A resource a sync job no longer finds in Shopify is handed to its module as deleted. More than 20 Shopify-started erasures per shop and hour raise `shopify.erasure_burst`; they are still processed.

### 4.5 Intake and processing

- Body limit: 5 MB. The HMAC is verified with the current and previous secret of the shop's own app record only (AUT-067); the registry keeps the previous secret for 24 hours after a rotation.
- The shop is found by `X-Shopify-Shop-Domain` inside `db.asPlatform('shopify_webhook_intake')`; an unknown shop is answered `200` and logged. Stored headers: topic, webhook id (the deduplication key), `X-Shopify-Triggered-At`, API version.
- The handler's own timeout is 3 seconds. The worker marks a row `processed`, `ignored` (unknown topic) or, after 5 failed attempts, `failed` (dead-letter view).
- **Ordering.** Payload-applied topics are terminal (deletes, redactions) or compared by `X-Shopify-Triggered-At` (uninstall, scopes). Our own writes return as hints; handlers compare state, so an echo changes nothing.

### 4.6 Imports with bulk operations

`packages/shopify` runs the import; the owner module supplies query, mapper and write function. Kinds: `catalog_import` (P1); `customers_import`, then `orders_import` (P2, only after the processing agreement is signed, see [`15-trust.md`](./15-trust.md)).

1. **Start.** One unfinished `sync_runs` row per shop and kind; queries stay within 5 connections and 2 nesting levels.
2. **Wait.** Poll every 30 seconds for 10 minutes, then every 5 minutes.
3. **Download.** Stream the result to `shops/<shop_id>/imports/<run_id>.jsonl` in the private bucket; Shopify's URL expires after a week.
4. **Apply.** 4 MB chunks, cut at the last newline; a chunk's upserts and the new byte offset commit in one transaction. A child line (`__parentId`) may arrive in a later chunk than its parent.
5. **Finish.** The run's `started_at` becomes the first reconcile floor; the file is deleted within 24 hours.
6. **Fallback.** Bulk start refused, operation failed, no result after 24 hours, or the download refused or failing three times: the run continues paginated, sorted by `UPDATED_AT` (100 products or customers, 25 orders per page). Before 25,000 objects, where Shopify's pagination ends, a new query starts from the last seen `updated_at`.

### 4.7 Nightly reconcile

Each shop runs between 01:00 and 05:00 shop time, at a minute derived from its id; one night per week the run is `full`. Modules register resource types; a type is skipped while its scope is missing. The run also repairs drift through the outbox: web pixel, app-data metafields, granted scopes. Its `sync_runs` row records `read`, `changed` and `missing`; `changed > 0` means a hint was lost or late. A run that fails or exceeds 30 minutes ends `incomplete`. `shopify.reconcile_late` fires after 36 hours without a complete run.

### 4.8 Rate gate and retries

| Parameter | Value |
| --- | --- |
| Call classes | `interactive` (a person waits), `priority` (compliance, uninstall, consent and erasure pushes), `background` (everything else) |
| Wait on `THROTTLED` or `429` | (requested cost − available) ÷ restore rate + 250 ms, clamped to 0.5–20 seconds; without a throttle status 1, 2, 4, 8, 16 seconds |
| Throttle retries | 5 per call; safe for mutations, because a throttled request never ran |
| Shared gate | `shop_installations.throttled_until` = now + the wait (at least 1 second; 30 seconds once retries are exhausted); deferred jobs restart then, plus 0–5 seconds of jitter |
| Transient retries (reads) | 3, after 0.5, 1 and 2 seconds |
| Timeouts | 10 seconds per read, 15 per mutation |
| Concurrency | At most 2 `background` jobs per shop (queue group = shop id) |

### 4.9 The outbox to Shopify

| Kind | From | Target state | Read before writing |
| --- | --- | --- | --- |
| `metafield.set` | P1 | The value of one app-owned metafield | — (the mutation is an upsert) |
| `pixel.ensure` | P1 | The web pixel exists with these settings (the shop's id and the ingest host of `POST /v1/pixel/events`); its extension declares `[customer_privacy]` with analytics, so Shopify delivers session and checkout events only under the shopper's analytics consent | The current pixel |
| `customer.consent` | P2 | State, opt-in level, consent time | — |
| `customer.ensure` | P2 | A Shopify customer exists for this person | Customer by e-mail; link it if found |
| `customer.tags` | P3 | The full set of tags with our prefix | Current tags; add and remove the difference |
| `customer.erasure` | P3 | Erasure requested at Shopify (TRU-051) | — |
| `discount.code` | P2 | The code exists with these limits | The code |
| `flow.trigger` | P3 | One firing of a Flow trigger, `{ handle, properties }`; `subject_key` is the outbox event id, so two events never collapse into one target state ([`04-api.md`](./04-api.md) section 10) | — (sent once with Shopify's trigger mutation) |

`shopify.outbox.push` runs per shop, enqueued with each row and by a sweep every 5 minutes; it pushes due rows oldest first, one per subject at a time. Personal data is read at push time; if the person was erased meanwhile, the row is `cancelled`, unless the erasure queued it (section 5). Permanent user errors are `NOT_FOUND`, `INVALID` and "has been taken"; a target already reached or an object already gone counts as `done`.

### 4.10 Extensions

All extensions ship with the configuration as one app version. Shopify's size limits: research brief, sections 6 and 7.

| Extension (folder under `extensions/`) | Phase | Owner |
| --- | --- | --- |
| `theme`: app embed (target `body`) with the loader; app blocks | P1 | [`12-widget.md`](./12-widget.md) |
| `pixel`: consent-aware storefront events | P1 | [`18-proof.md`](./18-proof.md); activation here (`pixel.ensure`) |
| `customer-account`: preferences, consent, data requests; no advice history, because a signed-in shopper sees only the open conversation (O44 a) | P3 | [`14-customers.md`](./14-customers.md), [`15-trust.md`](./15-trust.md) |
| `admin-blocks`: profile summary on customer and order pages | P3 | [`19-admin-app.md`](./19-admin-app.md) |
| `flow`: triggers for merchants' automations | P3 | [`16-outreach.md`](./16-outreach.md) |

Not built: Sidekick, checkout and POS extensions, Functions.

### 4.11 App Proxy and app-owned metafields

Routes: `<path_prefix>/bootstrap` → `GET /proxy/bootstrap` (bootstrap token, [`12-widget.md`](./12-widget.md)); `<path_prefix>/ping` → `GET /proxy/ping` (`{ "ok": true }`; the onboarding proves the proxy with it).

Signature check, a pure function:

1. Take every query parameter except `signature`; join repeated values with `,`.
2. Sort by key; concatenate the `key=value` pairs without a separator.
3. Compute HMAC-SHA256 with the client secret of the app record of `shop`'s installation (AUT-067), lower-case hex; compare with `signature` in constant time.
4. Check `timestamp`, then that `shop` has an active installation.

Errors: `401 proxy_signature_invalid`, `401 proxy_timestamp_stale`, `404 shop_not_installed`; the loader hides the widget on each. Shopify strips cookies; no route uses one. A valid bootstrap sets `last_bootstrap_at`, which proves the embed is active without a theme scope.

Metafields in the app's namespace `$app`, written through the outbox:

- `widget_enabled` (boolean, app installation, P1): `available_if` of embed and blocks; false until the onboarding switches it on.
- `widget_config` (json, app installation, P1): loader settings without a network call ([`12-widget.md`](./12-widget.md)).
- `advisor_answers` (json, product, storefront `PUBLIC_READ`, P3): published answers ([`13-brain.md`](./13-brain.md)).

### 4.12 Uninstall

`shop.offboard` runs in the `priority` class and does SHP-052 in one transaction. Running jobs stop at their next step, because the job wrapper checks the shop's status. The bootstrap answers `404`; link hosts keep answering until the purge. `shop/redact` arrives 48 hours after the uninstall; Shopify's API terms require deletion within 30 days. The purge order is `shops.purge_due_at` (SHP-054); purge timing and a reinstall before the purge: [`15-trust.md`](./15-trust.md).

### 4.13 Environments and development stores

- **Preview:** `shopify app dev` with a developer's own, uncommitted configuration and development store. Local work uses the fake Shopify of `packages/testing`.
- **Staging:** the staging app; the store `staging-e2e` runs the nightly end-to-end suite against real Shopify.
- **Production:** the production app; `review-demo` (seeded, for reviewers, the screencast and the production smoke tests of [`42-quality.md`](./42-quality.md)); one preview store per pilot with the pilot's catalog and generated customers; after gate 1 the merchants.

Stores are created with `shopify store create dev`. A shop on a development plan is flagged `shops.is_development`: excluded from pooled figures ([`18-proof.md`](./18-proof.md)), billed in test mode ([`22-billing.md`](./22-billing.md)). Before gate 1 a public app installs on development stores only.

### 4.14 The two review gates

**Gate 1 — App Store review, before the Phase 1 go-live.** Plan about 30 days; rejections add cooldowns. Shopify requires:

1. A verified organisation with no other new app in review.
2. An enforced IP allow-list (at most 250 addresses or ranges).
3. "Allow bulk queries" switched on.
4. The protected-customer-data form submitted before the app; level 1's nine written requirements met ([`41-privacy-security.md`](./41-privacy-security.md)).
5. GraphQL only; no API deprecated within 90 days; expiring offline tokens.
6. Embedded: `app-bridge.js` as first script, ID tokens, works in Chrome incognito, `frame-ancestors` per shop without wildcard, no own sidebar, top bar or search ([`19-admin-app.md`](./19-admin-app.md)).
7. No shop-domain entry; authentication right after install and reinstall.
8. Compliance webhooks answering `2xx`, and `401` on a bad HMAC; merchant data deleted within 30 days of uninstall.
9. Declared network access.
10. Storefront: a deep link that switches on the app embed; attribution of at most 24 × 24 px; storefront-collected customer data returned to the merchant's admin (the list `/app/customers?view=leads`, [`19-admin-app.md`](./19-admin-app.md) 7.2); a Lighthouse drop of at most 10 points ([`12-widget.md`](./12-widget.md), [`20-onboarding.md`](./20-onboarding.md)).
11. Billing through Shopify; plan changes without support ([`22-billing.md`](./22-billing.md)).
12. Test credentials without two-factor sign-in; an English screencast.
13. A listing claiming only fully supported languages (German, English); install eligibility limited to the served countries (B15). Its text lives in `apps/site/src/content/listing/{en,de}.md` ([`30-site.md`](./30-site.md) 4.16); its address `https://apps.shopify.com/{{app_handle}}` becomes the site's `install_url` (WEB-008).
14. A clean `shopify app security check` and App Store self-review.

**Gate 2 — access requests (Dev Dashboard → Settings → Access requests), before the Phase 2 go-live.** Shopify requires:

1. No request while the app is under review: file after gate 1 is granted.
2. A stated reason per level 2 field. Default: name, e-mail and the address field, of which the mapper keeps only the country code, because the served-country gate needs each recipient's country (CUS-007, B15); no phone (owner question O34).
3. Level 2's seven written requirements, among them encrypted backups, separate test and production data, an access log ([`41-privacy-security.md`](./41-privacy-security.md)).
4. `read_all_orders` requested before the scope is declared, with demonstrated need (the X-ray on `review-demo`).

Unapproved fields return `null` plus an error; mappers treat that as "not granted", never as empty. Development stores work once the form is saved, so Phase 2 is built and tested before the approval.

### 4.15 Shopify's tooling for coding agents

- **CLI** (`@shopify/cli` 5.x): CI deploys with `app deploy --config <name> --allow-updates` and `SHOPIFY_SERVICE_ACCOUNT_TOKEN`. Production adds `--no-release`; a person runs `app release` after the server deploy.
- **Dev MCP server** (`@shopify/dev-mcp`) and **AI Toolkit plugin:** an agent validates every GraphQL document, Liquid file and extension before committing and writes no API call from memory. The toolkit's App Store self-review runs before each gate.
- **Schema validation:** GraphQL documents are `.graphql` files in `packages/shopify/operations/`; types are generated from the pinned schema; CI fails on unknown or deprecated fields.
- **Documentation:** every shopify.dev page answers as Markdown at `<url>.md`.

### 4.16 PoC reference

Read for edge cases, never for code: `src/lib/shopify-throttle.mjs`, `shopify-retry.mjs`, `shopify-backpressure.mjs`, `shopify-webhook.mjs`, `shopify-app-proxy.mjs`, `shopify-bulk-core.mjs`, `shopify-sync.ts`, `outbox-core.mjs`, `shopify-sync-health.mjs`; `docs/CATALOG_SYNC.md`, `docs/CUSTOMERS.md`.

## 5. Data

Four tenant tables with the standard policy. Timestamps are `timestamptz`; columns are `pii:none` unless marked. Consolidated definitions: [`03-data-model.md`](./03-data-model.md).

- **`shop_installations`** — one row per shop (primary key `shop_id`). `app_client_id text`, `status text` (`active`, `uninstalled`), `granted_scopes text[]`, `access_token_enc bytea`, `refresh_token_enc bytea`, `key_id uuid` (the `shop_keys.id` of both envelopes), `access_token_expires_at`, `refresh_token_expires_at`, `token_state text` (`none`, the default, `ok`, `refresh_failing`, `reauth_required`, `revoked`), `consecutive_failures int`, `token_lease_until`, `token_lease_owner text`, `throttled_until`, `installed_at`, `uninstalled_at`, `last_webhook_at`, `last_bootstrap_at`. Retention: life of the shop; tokens nulled at uninstall.
- **`webhook_inbox`** — one row per delivery; unique `(shop_id, vendor, vendor_event_id)`. `id`, `vendor text`, `vendor_event_id text`, `topic text`, `shopify_resource_id bigint` (`pii:identifier`), `triggered_at`, `api_version text`, `payload jsonb` (`pii:contact` for compliance topics and mail-provider events), `status text` (`pending`, `processed`, `ignored`, `failed`), `attempts int`, `received_at`, `processed_at`. Retention: payload nulled 7 days after processing, row deleted after 30 days; a compliance payload lives until its request is closed. A mail-provider event is stored under the shop of its echoed message id, resolved at intake ([`17-messaging.md`](./17-messaging.md) 4.10); an event of a `platform_messages` row or an unmatched event under the internal shop.
- **`shopify_outbox`** — unique `(shop_id, kind, subject_key)` where status is `pending` or `blocked`. `id`, `kind text`, `subject_key text` (`pii:identifier`), `target jsonb` (`pii:identifier`), `status text` (`pending`, `blocked`, `done`, `dead`, `cancelled`), `attempts int`, `next_attempt_at`, `last_error_code text`, `created_at`, `done_at`. Retention: 90 days after `done` or `cancelled`; `dead` rows until resolved.
- **`sync_runs`** — unique `(shop_id, kind)` where status is `running`. `id`, `kind text` (`catalog_import`, `customers_import`, `orders_import`, `reconcile`, `reconcile_full`), `mode text` (`bulk`, `paginated`), `scope text` (`full`; `contacts` for a `customers_import` that only refills the contact columns after a plan upgrade, [`14-customers.md`](./14-customers.md)), `status text` (`running`, `done`, `incomplete`, `failed`), `shopify_bulk_operation_id bigint`, `floor_at`, `checkpoint jsonb`, `counts jsonb` (including `fields_withheld`, the fields Shopify withheld, CUS-009), `started_at`, `finished_at`, `error_code text`. Retention: 90 days; the newest `done` run per shop and kind is kept.

`shop.install` and `shop/update` write these columns of `shops`: `shopify_shop_id`, `myshopify_domain`, `primary_domain`, `name`, `contact_email` (`pii:contact`, the shop's contact address), `storefront_origins` (the `https://` origins of its storefront domains, AUT-059), `currency`, `iana_timezone`, `primary_locale`, `country_code`, `shopify_plan`, `is_development`, `status`. `shop.install` also sets `shops.slug` once: the myshopify subdomain, lowercased, reduced to `[a-z0-9-]`, at most 30 characters, a number appended on collision; the reserved slugs `acme`, `api`, `app`, `dns`, `ingress`, `mail`, `mx`, `ops`, `staging`, `status` and `www` are refused, because the slug names the shop's link host `<slug>.{{link_domain}}` ([`40-infrastructure.md`](./40-infrastructure.md)). A purged shop's slug may be taken by a later shop, because every link token names its shop and a purged shop answers 410 `shop_gone` (TRU-061). `shops.status` is `installing` from the first upsert until `shop.install`, then `active` or `country_not_served`; `switching` from a Data Act switching notice (`shops.switching_notice_at`) until a withdrawal or the uninstall, counted as `active` until `shops.switching_transition_ends_at` and read-only after it ([`41-privacy-security.md`](./41-privacy-security.md) 4.17); `suspended` [P2] while an operator has suspended the shop (below); `offboarding` after the uninstall; `purged` ([`15-trust.md`](./15-trust.md) 4.14).

**Suspension** [P2] (SHP-059). An `operator_admin` suspends a shop that breaches the terms ([`30-site.md`](./30-site.md) 4.7) with the console intent `suspend_shop` and ends the suspension with `reinstate_shop`, each with a typed reason (ADM-046), audited as `platform.shop.suspended` and `platform.shop.reinstated`; the owners get the notification `platform.restriction` ([`19-admin-app.md`](./19-admin-app.md) 4.7), whose banner names the reason and the support address. A shop in `active`, `country_not_served` or `switching` can be suspended. While it is `suspended`, its jobs end `skipped` except those [`04-api.md`](./04-api.md) section 12.1 names, so imports, plays, sends and back-office AI stop; the widget offers only the hand-over form ([`11-advisor.md`](./11-advisor.md) 4.12); the merchant app stays open, and export, data requests, erasure, retention and billing sync continue. The uninstall turns a suspended shop into `offboarding`, and the purge follows as for any shop. A suspended shop may still announce or withdraw a Data Act switch ([`41-privacy-security.md`](./41-privacy-security.md) 4.17): the switching columns change and the status stays `suspended`. `reinstate_shop` sets `switching` while `switching_notice_at` is set, else `active` or `country_not_served` as `trust.isCountryServed` answers.

Erasure plan: `trust.erasePerson` deletes inbox rows that carry the person's Shopify id; a mail-provider payload holds no address once processed ([`17-messaging.md`](./17-messaging.md) 4.10). It first cancels the person's pending outbox rows, then queues its own target-state rows ([`14-customers.md`](./14-customers.md) 4.11, [`15-trust.md`](./15-trust.md) 4.11, [`16-outreach.md`](./16-outreach.md) §5), which the push delivers. Purge plan: every row of the shop in the four tables.

## 6. Interfaces

- **Routes:** `POST api.{{domain}}/webhooks/shopify`; `GET /proxy/bootstrap`; `GET /proxy/ping`.
- **Jobs:** `shop.install`, `shop.offboard`, `shopify.webhook.process`, `shopify.outbox.push`, `shopify.token.refresh`, `shopify.reconcile.run`. New in the registry: `customers.customer.sync`, `customers.order.sync` (handlers in [`14-customers.md`](./14-customers.md)).
- **Events:** `shop.installed`, `shop.uninstalled`.
- **Public interface of `packages/shopify`:** `withAdminClient`, `registerResource({ type, scopes, query, map, write, handleMissing })`, `runImport(shopId, kind)`, `enqueueOutbox(tx, kind, subjectKey, target)`, `verifyWebhook`, `verifyProxy`, `getShopHealth(shopId)`.
- **Alert codes:** `shopify.admin_api_forbidden`, `shopify.api_version_mismatch`, `shopify.token_degraded`, `shopify.token_reauth_required`, `shopify.webhooks_silent`, `shopify.webhooks_platform_silent`, `shopify.webhook_signature_failures`, `shopify.reconcile_late`, `shopify.bulk_idle`, `shopify.outbox_dead`, `shopify.erasure_burst`, `shopify.purge_trigger_missing`.
- **Error codes:** `session_token_invalid` (owned by [`21-auth.md`](./21-auth.md)), `webhook_signature_invalid`, `proxy_signature_invalid`, `proxy_timestamp_stale`, `shop_not_installed`, `shopify_token_busy`, `scope_missing` (409, `details.scopes`).
- **Feature flag:** `shopify.events_subscriptions` (off, section 10). Settings and entitlement keys: none.

## 7. User interface

This chapter owns no screen. `getShopHealth` returns the conditions `import_running`, `reauth_required`, `webhooks_silent`, `reconcile_late`, `outbox_dead` and `scope_missing` to the card "Shopify-Verbindung" / "Shopify connection" of [`19-admin-app.md`](./19-admin-app.md), which owns the copy. One message is fixed here, for the standalone console and the mail of SHP-017:

- German: „Die Verbindung zu Shopify muss erneuert werden. Bitte öffnen Sie die App einmal in Ihrem Shopify-Admin.“
- English: "The connection to Shopify must be renewed. Please open the app once in your Shopify admin."

## 8. Privacy, security and failure behaviour

- **Minimisation.** Hints, outbox rows and job payloads carry ids only; personal data enters through the owner modules' queries. Webhook payloads are never logged. Import files are deleted within 24 hours.
- **Shop identity.** Server code takes the shop only from a verified ID token, proxy signature or webhook, never from an unsigned parameter.
- **Database down.** Intake answers `503`; Shopify retries for 4 hours; the reconcile repairs the rest.
- **Shopify down or throttling.** Reads retry, jobs defer, the outbox holds; the storefront reads the mirror (staleness rules: [`13-brain.md`](./13-brain.md)).
- **Wrong configuration.** A contract test asserts that the scopes and topics of both TOML files equal those of sections 4.2 and 4.4 whose phase is at most the constant `RELEASED_PHASE` in `packages/shopify` (required scopes in `scopes`, optional ones in `optional_scopes`), and that nothing else is declared.

**Runbook** (template of [`31-docs.md`](./31-docs.md) 4.10; codes in [`04-api.md`](./04-api.md) section 18.4):

| Runbook | Trigger | First five steps |
| --- | --- | --- |
| `shopify-sync` | The Shopify sync and token codes of [`04-api.md`](./04-api.md) section 18.4 | Open `/tenants/:shopId` (installation, token state, sync runs, errors by code) and Shopify's status page; token codes (`shopify.token_*`, `auth.token_exchange_rejected`, `auth.refresh_expiring`): check the app record and its secret (AUT-067), and leave a `reauth_required` shop to the owners' next embedded visit (SHP-017); sync codes (`shopify.reconcile_late`, `shopify.bulk_idle`, `advisor.mirror_stale`, `catalog.import_failed`, `customers.import_failed`): `rerun_job` a full `shopify.reconcile.run` or the import and read `/dead-letters` for the shop; `widget.not_visible`: check `last_bootstrap_at` and the theme embed with the merchant (ONB-047), and `shopify.api_version_mismatch`: compare the pinned version on `/versions` and plan the upgrade; `shopify.purge_trigger_missing`, `shopify.erasure_burst`: confirm the purge order (`shops.purge_due_at`) or the erasures in the shop's audit log, then record the cause |

## 9. Acceptance checks

1. A fresh development store installs, sees the onboarding and has token state `ok`; a reinstall behaves the same.
2. Ten parallel calls on an expired token cause one request to the fake token endpoint; after a crash before storage, the next refresh succeeds with the old refresh token.
3. A delivery with a wrong HMAC gets `401` and leaves no row; a delivery sent twice leaves one row and one job.
4. While the fake Shopify throttles, 500 `products/update` deliveries for 20 products in 60 seconds are each answered within 1 second and produce at most 20 sync jobs, none failed.
5. A dropped hint is repaired by the next reconcile with the result of the webhook path; a product deleted without a webhook disappears after the full run.
6. A worker killed mid-import resumes at the stored byte offset without duplicates; a refused bulk start finishes paginated with equal rows.
7. Two targets for one subject push once, with the later target; a transport failure after a create never creates a second object.
8. Proxy: a tampered parameter and a stale timestamp get `401`, an unknown shop `404`; a forged customer id is ignored.
9. After an uninstall no job of the shop runs and its tokens are null; a late `app/uninstalled` after a reinstall changes nothing.
10. CI fails on a version mismatch, a missing topic and a host missing from `[network_access]`.

## 10. Open points

- **OPEN (owner):** Partner Support's written answers (O7 a–d). Default: one public app; pilots work on development stores until gate 1.
- **OPEN (owner):** add to O7 — does showing e-mail addresses collected in the chat inside the embedded app satisfy gate 1, item 10? Default: yes; Phase 1 writes nothing to Shopify customers. If no, `write_customers` and the level 2 e-mail field move into gate 1.

To verify at build time, besides the research brief's own list (token expiry, Events retries, App Proxy limits, `PENDING` consent, installs before approval, patched package versions):

1. Scope names `read_content` and `read_fulfillments`; whether `read_all_orders` can be optional; the scope for app-owned product metafields.
2. Whether a TOML subscription whose topic needs an optional scope deploys and delivers only for shops that granted it. Fallback: required scopes in Phase 2.
3. Topic names `app/scopes_update`, `app_subscriptions/*` and `collections/*` (with the Dev MCP); `include_fields` names per topic; the keys under `[access.admin]` and `[auth]`; the key `allowed_navigation_hosts` of `[network_access]` and its value form.
4. How the server package refreshes tokens with a custom session storage (it must use the lease); whether token calls fall under the IP allow-list.
5. Whether TOML-declared subscriptions can be listed per shop, and whether Shopify removes them after repeated failures.
6. Whether bulk access lapses (31 days without a run) per app or per shop.
7. The API version at build start: `2027-01` once stable, else `2026-10`.

Events subscriptions stay off (`shopify.events_subscriptions`) until a spike has measured their retries (B23).
