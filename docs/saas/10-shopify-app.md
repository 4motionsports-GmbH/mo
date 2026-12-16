# 10 — The Shopify app

> **Owner of:** the app as Shopify sees it — configuration, distribution, scopes, installation and tokens, webhooks, the sync machinery (bulk import, reconcile, silence alarm, rate gate, outbox to Shopify), the API version policy, the extension inventory, the App Proxy, app-owned metafields, uninstall, development stores, the two review gates, Shopify's tooling for coding agents.
> **Not here:** widget behaviour ([`12-widget.md`](./12-widget.md)), billing rules ([`22-billing.md`](./22-billing.md)), what is synced into which table ([`13-brain.md`](./13-brain.md), [`14-customers.md`](./14-customers.md)), consent, erasure and purge rules ([`15-trust.md`](./15-trust.md)), sign-in and roles ([`21-auth.md`](./21-auth.md)), servers and egress addresses ([`40-infrastructure.md`](./40-infrastructure.md)).

Vendor facts come from [`research/shopify-platform.md`](./research/shopify-platform.md) (15 December 2026). What that brief does not confirm is listed in section 10.

## 1. Purpose and scope

This chapter fixes how the product installs on a shop, authenticates, receives changes, reads and writes Shopify data, and passes Shopify's reviews. Other chapters decide what is synced; they use the machinery defined here.

| Phase | Capability |
| --- | --- |
| P0 | Configuration in TOML, two app records, deploy by CI; managed installation and token service; webhook intake, compliance topics, uninstall; Admin API client with rate gate and version pin |
| P1 | App Proxy, theme extension shell, web pixel, app-data metafields; imports, hints, nightly reconcile, silence alarm; outbox; review gate 1 |
| P2 | Optional customer scopes; customer and order import; outbox kinds for consent, tags, erasure, discount codes; review gate 2 |
| P3 | Customer account extension, admin blocks, Flow, product metafields, public listing |

## 2. Concepts

- **App record** — one app in Shopify's Dev Dashboard with its own client id and secret. There are two: production and staging.
- **Installation** — one shop's link to an app record: tokens, granted scopes, health (`shop_installations`).
- **Lease** — a 30-second claim on a shop's token row; only its holder calls Shopify's token endpoint.
- **Hint** — a webhook. It says something changed; the worker re-reads the current state.
- **Sync run** — one import or reconcile with a checkpoint (`sync_runs`).
- **Target state** — what a `shopify_outbox` row says Shopify must look like afterwards.

## 3. Requirements

### 3.1 App and configuration

- **SHP-001** [P0] The product must be one public app with limited visibility until the public launch, plus a staging app record that is never submitted for review.
- **SHP-002** [P0] Scopes, webhook subscriptions, App Proxy, network access and metafield definitions must be declared only in the TOML files of section 4.1 and deployed only by CI, never with `--allow-deletes`.
- **SHP-003** [P0] The server release that handles a new topic, proxy route or extension endpoint must be live before the app version that declares it is released.
- **SHP-004** [P0] Each installation must store its app record's client id, and only the app registry in `packages/shopify` may resolve the secret, because a pilot may run on a second app record (O7).
- **SHP-005** [P0] Every Admin API call must be GraphQL, go through `shopify.withAdminClient` from `worker` or `admin`, and leave over IPv4 from an allow-listed address; `edge` must make none.
- **SHP-006** [P0] An Admin API response `403` must raise `shopify.admin_api_forbidden`, because it signals a gap in the IP allow-list.

### 3.2 Scopes

- **SHP-007** [P1] An app version must request exactly the scopes that section 4.2 lists for the phases released so far.
- **SHP-008** [P2] The customer scopes of Phase 2 must be optional scopes requested when a merchant activates the Customers module, because an advisor-only shop must not grant access to customer data.
- **SHP-009** [P1] A job or outbox row that needs a scope the shop has not granted must wait as `blocked` instead of failing.

### 3.3 Installation and tokens

- **SHP-010** [P0] Installation must be Shopify's managed installation: no OAuth callback logic and no field that asks for a shop domain.
- **SHP-011** [P0] Every embedded `/app/*` request must carry an ID token verified by Shopify's server package (`exp`, `nbf`, `aud`, `iss`, `dest`), else answer `401 shopify_session_invalid`.
- **SHP-012** [P0] The first verified request of a shop whose token state is not `ok` must exchange the ID token for an expiring offline pair and enqueue `shop.install` in the storing transaction.
- **SHP-013** [P0] Offline tokens must be stored envelope-encrypted; an online token must be used once to read the staff member and then be discarded.
- **SHP-014** [P0] Token exchange and refresh for one shop must run under one database lease, because Shopify forbids doing both at once for the same store.
- **SHP-015** [P0] A pair must be refreshed when its access token has under 5 minutes left, and `shopify.token.refresh` must refresh every installed shop every 24 hours.
- **SHP-016** [P0] A refresh whose result was not stored must be repeated with the stored refresh token, because Shopify accepts the previous token until the new one is used.
- **SHP-017** [P0] A rejected refresh token must set token state `reauth_required`, hold the shop's Shopify jobs without failing them, and notify the shop's owner.

### 3.4 Webhooks

- **SHP-018** [P0] Intake must verify the HMAC over the raw body in constant time before parsing, and answer `401` without storing anything on failure.
- **SHP-019** [P0] Intake must store the delivery in `webhook_inbox`, enqueue `shopify.webhook.process` in the same transaction, and answer `200` within 1 second at the 99th percentile.
- **SHP-020** [P0] A delivery whose `X-Shopify-Webhook-Id` is already stored for the shop must be answered `200` and not processed again.
- **SHP-021** [P0] Intake must answer `503` when the database is unreachable, so that Shopify retries.
- **SHP-022** [P1] Product, order and customer topics must be subscribed with `include_fields` limited to ids and timestamps, so that the inbox holds no personal data for them.
- **SHP-023** [P1] A hint must be processed by re-reading the resource with the owner module's one query and mapper, never by applying the payload.
- **SHP-024** [P1] Hints for the same resource must coalesce into one job (singleton key, 5-second delay).
- **SHP-025** [P1] A mirror write must be skipped when the stored `shopify_updated_at` is newer than the fetched one, because Shopify guarantees no delivery order.
- **SHP-026** [P0] Compliance topics and `app/uninstalled` must be processed for every shop regardless of plan, feature flag, token state or module activation.
- **SHP-027** [P0] `/webhooks/shopify` and `/proxy/*` must be exempt from every bot challenge, proved by a platform test.

### 3.5 Imports, reconcile, silence alarm

- **SHP-028** [P1] An import must use a bulk query, poll its status instead of trusting `bulk_operations/finish`, and resume from its checkpoint after a restart.
- **SHP-029** [P1] Every import must have a paginated fallback that produces the same rows, because bulk access can lapse.
- **SHP-030** [P1] Every shop must run one bulk query per week (the full reconcile), and `shopify.bulk_idle` must fire after 21 days without a successful bulk run on the platform.
- **SHP-031** [P1] `shopify.reconcile.run` must re-read nightly everything changed since the start of the last complete run minus 1 hour; an incomplete run must leave that floor unchanged.
- **SHP-032** [P1] The reconcile must use the mapper and write function of the hint path, so that a webhook gap costs time and never changes a figure.
- **SHP-033** [P1] The full run must hand ids that exist in the mirror but not in Shopify to the owner module, because deletions never appear in an `updated_at` query.
- **SHP-034** [P1] `shopify.webhooks_silent` must fire for a shop without any webhook for 48 hours while the reconcile found changes in that period.
- **SHP-035** [P1] A platform alert must fire after 15 minutes without a verified webhook from any of 10 or more active shops, or after 5 signature failures within 10 minutes.

### 3.6 Rate gate and retries

- **SHP-036** [P0] The rate gate must read each shop's bucket from the throttle status of every response, never from hard-coded plan limits.
- **SHP-037** [P0] A `THROTTLED` response must raise a gate shared by all processes for that shop; a job deferred by the gate must not count an attempt.
- **SHP-038** [P0] `background` calls must wait while the estimated bucket is under 50 % of its maximum, so that interactive and compliance calls find budget.
- **SHP-039** [P0] The client must retry reads on network errors and on `408`, `500`, `502`, `503`, `504`, and must never auto-retry a mutation after a transport failure, because it may have taken effect.

### 3.7 Outbox to Shopify

- **SHP-040** [P1] Every write to Shopify outside billing must be a `shopify_outbox` row holding the target state and ids only, inserted in the transaction of its cause.
- **SHP-041** [P1] A new target for the same shop, kind and subject must replace a row that is still pending.
- **SHP-042** [P2] A push that creates an object must first read whether it exists, because a blind retry could create it twice.
- **SHP-043** [P1] A failed push must back off 1, 5, 15, 30, 60, 120 and 240 minutes and turn `dead` after 8 attempts or a permanent user error, raising `shopify.outbox_dead`.

### 3.8 API version

- **SHP-044** [P0] One constant in `packages/shopify` must set the API version of the client, both TOML files and every extension; CI must fail when they differ.
- **SHP-045** [P0] A response whose `X-Shopify-API-Version` differs from the requested one must raise `shopify.api_version_mismatch`, because Shopify silently serves an unsupported version with the oldest supported one.
- **SHP-046** [P1] A scheduled work package must raise the version within 30 days of each quarterly release and before every submission.

### 3.9 App Proxy, metafields, extensions

- **SHP-047** [P1] Every `/proxy/*` request must pass the signature check of section 4.11 with a `timestamp` within 300 seconds of now, else answer `401`.
- **SHP-048** [P1] The only identity taken from a proxy request must be `logged_in_customer_id` when it is a positive integer; a customer id supplied by the client must be ignored.
- **SHP-049** [P1] Proxy responses must not stream and must send `Cache-Control: no-store`; storefront links to the proxy must be built from `path_prefix`.
- **SHP-050** [P1] The theme app extension must render only while `$app.widget_enabled` is true, which is the per-shop kill switch.
- **SHP-051** [P1] CI must fail when the widget build contacts a host that is missing from `[network_access]`.

### 3.10 Uninstall

- **SHP-052** [P0] Within 60 seconds of intake, `app/uninstalled` must mark the installation `uninstalled`, wipe its tokens, cancel the shop's schedules, queued jobs and pending outbox rows, and emit `shop.uninstalled`.
- **SHP-053** [P0] An `app/uninstalled` delivery triggered before the current `installed_at` must be ignored, because it belongs to an earlier installation.
- **SHP-054** [P0] `shop/redact` must create the purge order through Trust; a shop uninstalled for 72 hours without one must raise `shopify.purge_trigger_missing` and get the order anyway.

### 3.11 Environments, review, tooling

- **SHP-055** [P0] Development stores and the staging app must never hold data of real customers.
- **SHP-056** [P1] A submission or access request must not be filed before every line of its checklist in section 4.14 is ticked in the preparing pull request.
- **SHP-057** [P0] `pnpm check` must run `shopify app security check` and validate every GraphQL document against the pinned Admin schema.
- **SHP-058** [P0] Shopify's CLI and Dev MCP server must run at pinned versions with `OPT_OUT_INSTRUMENTATION=true`.

## 4. Behaviour in detail

### 4.1 The configuration file

`shopify.app.toml` is the production file. `shopify.app.staging.toml` differs only in `client_id`, `name`, `handle` and hosts (`app.staging.{{domain}}`, `api.staging.{{domain}}`). The IP allow-list and the bulk-operation switch are set in the Dev Dashboard, not here.

```toml
client_id = "{{shopify_client_id}}"
name = "{{product_name}}"
handle = "{{app_handle}}"
application_url = "https://app.{{domain}}/app"
embedded = true

[access_scopes]
scopes = "read_products,read_inventory,read_content,read_legal_policies,read_markets,read_orders,write_app_proxy,write_pixels,read_customer_events"
optional_scopes = ["read_customers", "write_customers", "write_customer_data_erasure", "write_discounts", "read_all_orders"]   # P2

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

[product.metafields.app.advisor_answers]   # P3
type = "json"
name = "Advisor answers"
access.storefront = "PUBLIC_READ"
```

### 4.2 Scopes by phase

| Scope | From | Reason |
| --- | --- | --- |
| `read_products` | P1 | Products, variants and collections for the catalog mirror |
| `read_inventory` | P1 | Availability; Shopify refuses the `inventory_levels/update` subscription without it |
| `read_content` | P1 | Shop pages as a source for the Brain |
| `read_legal_policies` | P1 | Shipping and return policies the advisor quotes |
| `read_markets` | P1 | Markets and currencies, to hide prices outside the served market |
| `read_orders` | P1 | Orders of the last 60 days for attribution |
| `write_app_proxy` | P1 | The App Proxy |
| `write_pixels`, `read_customer_events` | P1 | The web pixel |
| `read_customers`, `write_customers` | P2, optional | Customer mirror; consent, tags and customer creation through the outbox |
| `write_customer_data_erasure` | P2, optional | Forwarding an erasure to Shopify |
| `write_discounts` | P2, optional | Single-use discount codes |
| `read_all_orders` | P2, optional | Orders older than 60 days for the X-ray; Shopify must grant the request first |
| `read_translations` | P3 | Product texts in further storefront languages |
| `read_fulfillments` | P3, optional | Order status in the chat |
| `write_products` | P3, optional | Only if app-owned product metafields need it |

The app never requests `write_orders`, `read_themes` or `write_themes`.

### 4.3 Installation and tokens

1. The merchant opens the install link; Shopify shows the scopes of the released app version and installs.
2. Shopify loads `https://app.{{domain}}/app` in the admin. `admin` verifies the ID token and takes the shop from `dest`.
3. Token state not `ok`: the token service takes the lease and exchanges the ID token. One transaction upserts `organizations`, `shops` and `shop_installations` and enqueues `shop.install`.
4. `admin` exchanges the ID token for an online token, hands the staff member to [`21-auth.md`](./21-auth.md) and discards the token.
5. The onboarding ([`20-onboarding.md`](./20-onboarding.md)) is shown at once. No screen waits for `shop.install`.
6. `shop.install` (idempotent) reads name, domains, currency, time zone, primary locale, country and Shopify plan into `shops`, flags development stores, stores granted scopes, queues `metafield.set` (`$app.widget_enabled = false`) and `pixel.ensure`, and emits `shop.installed`.

A reinstall runs the same flow on the existing `shops` row and sets `installed_at` anew.

**Token service.** `shopify.withAdminClient(shopId, callClass, fn)` supplies a valid access token and applies the rate gate, the retry rules, the version pin and an audit entry for mutations.

1. Claim the lease with one conditional update (`lease_until = now() + 30 s` where it is free or expired).
2. Won: call the token endpoint (timeout 10 seconds) with the stored refresh token; store the new pair and clear the lease in one transaction.
3. Lost: re-read every 250 ms for at most 12 seconds, then throw `shopify_token_unavailable` (retryable).

| Token state | Entered when | Effect |
| --- | --- | --- |
| `ok` | Exchange or refresh succeeded | — |
| `degraded` | 3 consecutive refresh failures by network or `5xx` | Work continues while the access token lives; alert after 60 minutes |
| `reauth_required` | Shopify rejects the refresh token, or it expired | Jobs and outbox rows wait; the storefront keeps reading the mirror; the next opening of the app repeats step 3 |
| `revoked` | `app/uninstalled` | Section 4.12 |

### 4.4 Webhook topics and dispatch

Default: classic webhooks over HTTPS, declared in TOML (B23). `shopify.webhook.process` routes by topic and never calls Shopify itself.

| Topics | From | Stored payload | Routed to |
| --- | --- | --- | --- |
| `customers/data_request`, `customers/redact`, `shop/redact` | P0 | Full | `trust.dsr.process`; `trust.erasePerson`; the purge order |
| `app/uninstalled` | P0 | Full | `shop.offboard` |
| `app/scopes_update` | P0 | Full | Store granted scopes; release `blocked` work |
| `shop/update` | P0 | None | Re-read the shop fields into `shops` |
| `app_subscriptions/update`, `app_subscriptions/approaching_capped_amount` | P1 | Full | Billing ([`22-billing.md`](./22-billing.md)) |
| `bulk_operations/finish` | P1 | Full | Wake the import's poll |
| `products/create`, `products/update`, `products/delete` | P1 | Id, `updated_at` | `catalog.product.sync` |
| `inventory_levels/update` | P1 | Full (no personal data) | Resolve the inventory item to its product in the mirror, then `catalog.product.sync` |
| `orders/create`, `orders/updated`, `orders/paid`, `orders/cancelled` | P1 | Id, `updated_at` | `customers.order.sync` |
| `customers/create`, `customers/update` | P2 | Id, `updated_at` | `customers.customer.sync` |
| `customers_email_marketing_consent/update` | P2 | Customer id | `customers.customer.sync`, which reads the consent and calls `trust.applyConsent` |
| `customers/delete` | P2 | Id | `trust.erasePerson`, trigger `shopify`; nothing is sent back to Shopify |

Collections have no topic; the reconcile refreshes them. A resource that a sync job no longer finds in Shopify is handed to its module as deleted. More than 20 Shopify-started erasures per shop in one hour raise `shopify.erasure_burst`; they are still processed.

### 4.5 Intake and processing

- The body limit is 5 MB. The HMAC is tried with the secret of each registered app record; the registry keeps the previous secret for 24 hours after a rotation.
- Stored headers: `X-Shopify-Topic`, `X-Shopify-Webhook-Id` (the deduplication key), `X-Shopify-Triggered-At`, `X-Shopify-API-Version`. The shop is found by `X-Shopify-Shop-Domain` inside `db.asPlatform('shopify_webhook_intake')`; an unknown shop is answered `200` and logged.
- The insert uses `on conflict (shop_id, vendor, vendor_event_id) do nothing` and sets `last_webhook_at`. The handler's own timeout is 3 seconds.
- The worker marks a row `processed`, `ignored` (unknown topic) or, after 5 failed attempts, `failed` (dead-letter view).
- **Ordering.** Hints re-read current state; stale reads are skipped; topics applied from their payload are terminal (deletes, redactions) or compared by `X-Shopify-Triggered-At` (uninstall, scopes). Our own writes return as hints; handlers compare state, so an echo changes nothing.

### 4.6 Imports with bulk operations

`packages/shopify` runs the import; the owner module supplies query, mapper and write function. Kinds: `catalog_import` (P1), then `customers_import` and `orders_import` (P2, only after the processing agreement is signed, see [`15-trust.md`](./15-trust.md)).

1. **Start.** One unfinished `sync_runs` row per shop and kind. Queries respect Shopify's limits of 5 connections and 2 nesting levels.
2. **Wait.** Poll every 30 seconds for 10 minutes, then every 5 minutes.
3. **Download.** Stream the result to `shops/<shop_id>/imports/<run_id>.jsonl` in the private bucket, because Shopify's URL expires after one week.
4. **Apply.** Chunks of 4 MB, cut at the last newline. A chunk's upserts and the new byte offset commit in one transaction. A child line (`__parentId`) may arrive in a later chunk than its parent.
5. **Finish.** The run's `started_at` becomes the first reconcile floor; the file is deleted within 24 hours.
6. **Fallback.** Bulk start refused, operation failed, or no result after 24 hours: the run continues with `mode = 'paginated'`. Pages are sorted by `UPDATED_AT` (100 products or customers, 25 orders with lines). A new query starts from the last seen `updated_at` before 25,000 objects, where Shopify's pagination ends.

### 4.7 Nightly reconcile

Each shop runs between 01:00 and 05:00 shop time, at a minute derived from the shop id; one night per week the run is `full`. Modules register resource types; a type is skipped while its scope is missing. Besides SHP-031 to SHP-033 the run checks drift: the web pixel exists, the app-data metafields match, granted scopes are re-read; repairs go through the outbox. The `sync_runs` row records `read`, `changed` and `missing`; `changed > 0` means a hint was lost or late. A run that fails or exceeds 30 minutes ends `incomplete`. `shopify.reconcile_late` fires after 36 hours without a complete run.

### 4.8 Rate gate and retries

| Parameter | Value |
| --- | --- |
| Call classes | `interactive` (a person waits), `priority` (compliance, uninstall, consent and erasure pushes), `background` (imports, reconcile, sync jobs, tags) |
| Wait on `THROTTLED` or `429` | (requested cost − available) ÷ restore rate, plus 250 ms, clamped to 0.5–20 seconds; without a throttle status 1, 2, 4, 8, 16 seconds |
| Throttle retries | 5 per call; safe for mutations, because a throttled request is rejected before it runs |
| Shared gate | `shop_installations.throttled_until` = now + the wait, at least 1 second; 30 seconds once retries are exhausted |
| Deferred job | Rescheduled to `throttled_until` plus 0–5 seconds of jitter |
| Transient retries (reads) | 3, after 0.5, 1 and 2 seconds |
| Timeouts | 10 seconds per read, 15 per mutation |
| Concurrency | At most 2 `background` jobs per shop (queue group = shop id) |
| Query size | Under 1,000 cost points per document; input arrays of at most 250 items |

### 4.9 The outbox to Shopify

| Kind | From | Target state | Read before writing |
| --- | --- | --- | --- |
| `metafield.set` | P1 | The value of one app-owned metafield | — (the mutation is an upsert) |
| `pixel.ensure` | P1 | The web pixel exists with these settings | The current pixel |
| `customer.consent` | P2 | State, opt-in level, consent time | — |
| `customer.ensure` | P2 | A Shopify customer exists for this person | Customer by e-mail; link it if found |
| `customer.tags` | P2 | The full set of tags with our prefix | Current tags; add and remove the difference |
| `customer.erasure` | P2 | Erasure requested at Shopify | — |
| `discount.code` | P2 | The code exists with these limits | The code |

`shopify.outbox.push` runs per shop, enqueued with each row and by a sweep every 5 minutes. It pushes due rows oldest first, one at a time per subject. Personal data is read at push time; if the person was erased meanwhile, the row is `cancelled`. Permanent user errors are `NOT_FOUND`, `INVALID` and "has been taken"; a target already reached or an object already gone counts as `done`. Rows wait while the token state is `reauth_required`.

### 4.10 Extensions

All extensions and the configuration ship as one app version (`shopify app deploy`).

| Extension (folder under `extensions/`) | Phase | Shopify's limits | Owner |
| --- | --- | --- | --- |
| `theme`: app embed (target `body`) with the loader; app blocks | P1 | 10 MB, 30 blocks, 100 KB Liquid; suggested 10 KB compressed script | [`12-widget.md`](./12-widget.md) |
| `pixel`: consent-aware storefront events | P1 | `runtime_context = "strict"`; purposes under `[customer_privacy]` | [`18-proof.md`](./18-proof.md); activation here |
| `customer-account`: advice history, preferences, consent, data requests | P3 | 64 KB (128 KB full page); protected-data approval first | [`14-customers.md`](./14-customers.md), [`15-trust.md`](./15-trust.md) |
| `admin-blocks`: profile summary on customer and order pages | P3 | 64 KB; feature-complete, no promotion | [`19-admin-app.md`](./19-admin-app.md) |
| `flow`: triggers for merchants' automations | P3 | Payload under 50,000 bytes | [`16-outreach.md`](./16-outreach.md) |

Not built: Sidekick app extensions, checkout UI extensions, Functions, POS. A customer segment action extension is decided with the public listing, because the "Built for Shopify" criteria for e-mail marketing ask for one.

### 4.11 App Proxy and app-owned metafields

Routes: `<path_prefix>/bootstrap` → `GET /proxy/bootstrap` (the widget's bootstrap token, [`12-widget.md`](./12-widget.md)); `<path_prefix>/ping` → `GET /proxy/ping` (`{ "ok": true }`, used by the onboarding to prove the proxy works).

Signature check, a pure function:

1. Take every query parameter except `signature`; join repeated values with `,`.
2. Sort by key; concatenate the `key=value` pairs without a separator.
3. Compute HMAC-SHA256 with the client secret as lower-case hex; compare with `signature` in constant time.
4. Check `timestamp`, then that `shop` has an active installation.

Errors: `401 proxy_signature_invalid`, `401 proxy_timestamp_stale`, `404 shop_not_installed`; the loader hides the widget on each. Shopify strips cookies, so no route uses one. A valid bootstrap sets `last_bootstrap_at`, which proves the app embed is active without a theme scope.

Metafields in the app's reserved namespace `$app`, written through the outbox:

- `widget_enabled` (boolean, on the app installation, P1): `available_if` of embed and blocks; false until the onboarding switches it on.
- `widget_config` (json, on the app installation, P1): loader settings without a network call; content in [`12-widget.md`](./12-widget.md).
- `advisor_answers` (json, on products, storefront `PUBLIC_READ`, P3): published answers; content in [`13-brain.md`](./13-brain.md).

### 4.12 Uninstall

`shop.offboard` runs in the `priority` class and does SHP-052 in one transaction. Running jobs stop at their next step, because the job wrapper checks the shop's status; sends stop through the subscribers of `shop.uninstalled`. The bootstrap answers `404`; Shopify removes the theme extension and the pixel itself. Link hosts keep answering until the purge. `shop/redact` arrives 48 hours after the uninstall; Shopify's API terms require deletion within 30 days of it. Purge timing and a reinstall before the purge are owned by [`15-trust.md`](./15-trust.md).

### 4.13 Environments and development stores

- **Local:** no app record; `pnpm dev` with the fake Shopify of `packages/testing`.
- **Preview:** a developer's own `shopify.app.dev.toml` (not committed), the tunnel of `shopify app dev`, a personal development store.
- **Staging:** the staging app; the store `staging-e2e` runs the nightly end-to-end suite against real Shopify.
- **Production:** the production app; `review-demo` (seeded, for reviewers and the screencast); one preview store per pilot with the pilot's catalog and generated customers; after gate 1 the merchants.

Stores are created with `shopify store create dev` and filled by a seed script with generated data of a neutral vertical. A shop on a development plan is flagged `shops.is_development`: excluded from pooled figures ([`18-proof.md`](./18-proof.md)), billed in test mode ([`22-billing.md`](./22-billing.md)). Before gate 1 a public app installs on development stores only.

### 4.14 The two review gates

**Gate 1 — App Store review, before the Phase 1 go-live.** Plan about 30 days; rejections add growing cooldowns. Shopify requires:

1. A verified organisation with no other new app in review (SHP-001).
2. An IP allow-list, set and enforced, of at most 250 addresses or ranges (SHP-005).
3. "Allow bulk queries" switched on in the dashboard.
4. The protected-customer-data form submitted before the app, with level 1's nine written requirements met ([`41-privacy-security.md`](./41-privacy-security.md)).
5. GraphQL only, no API deprecated within 90 days, expiring offline tokens (SHP-005, SHP-046, SHP-012).
6. Embedded rules: `app-bridge.js` as first script, ID tokens, works in Chrome incognito, `frame-ancestors` per shop without wildcard, no own sidebar, top bar or search ([`19-admin-app.md`](./19-admin-app.md)).
7. No shop-domain entry; authentication right after install and reinstall, then the app UI (SHP-010, SHP-012).
8. Compliance webhooks answering `2xx`, and `401` on a bad HMAC; merchant data deleted within 30 days of uninstall (SHP-018, SHP-026, SHP-054).
9. Declared network access (SHP-051).
10. Storefront: a deep link that switches on the app embed; attribution of at most 24 × 24 px; customer data collected on the storefront returned to the merchant's admin; a Lighthouse score that drops by at most 10 points ([`12-widget.md`](./12-widget.md), [`20-onboarding.md`](./20-onboarding.md)).
11. Billing through Shopify, plan changes without contacting support ([`22-billing.md`](./22-billing.md)).
12. Test credentials without two-factor sign-in and a screencast in English (`review-demo`).
13. A listing that claims only fully supported UI languages (German, English), with install eligibility limited to the served countries (B15).
14. A clean `shopify app security check` and App Store self-review (SHP-057).

**Gate 2 — access requests, before the Phase 2 go-live.** Filed in the Dev Dashboard under Settings → Access requests. Shopify requires:

1. No request while the app is under review, so gate 2 is filed after gate 1 is granted.
2. A stated reason per level 2 field. Default: name and e-mail; no phone, no address.
3. Level 2's seven written requirements: encrypted backups, separate test and production data, a data-loss-prevention strategy, limited staff access, strong staff passwords, an access log for protected customer data, an incident response policy ([`41-privacy-security.md`](./41-privacy-security.md)).
4. `read_all_orders` requested before the scope is declared, with demonstrated need (the X-ray on `review-demo`).

Unapproved fields return `null` plus an error; mappers must treat that as "not granted", never as empty. Development stores work once the form is saved, so Phase 2 is built and tested before the approval.

### 4.15 Shopify's tooling for coding agents

- **CLI** (`@shopify/cli` 5.x, exact pin): `app dev` for previews. CI deploys with `app deploy --config <name> --allow-updates` and `SHOPIFY_SERVICE_ACCOUNT_TOKEN`. Production uses `--no-release`; a person runs `app release` after the server deploy.
- **Dev MCP server** (`@shopify/dev-mcp`, exact pin): an agent validates every GraphQL document, Liquid file and extension before committing. No API call is written from memory.
- **AI Toolkit plugin:** installed in agent sessions; its App Store self-review runs before each gate.
- **Security check:** 37 checks, among them unverified proxy signatures, missing tenant isolation, a shop taken from the request, missing compliance webhooks, an end-of-life API version.
- **Schema validation:** GraphQL documents are `.graphql` files in `packages/shopify/operations/`; types are generated from the pinned schema; CI fails on unknown or deprecated fields.
- **Documentation:** every shopify.dev page answers as Markdown at `<url>.md`.

### 4.16 PoC reference

Read for edge cases, never for code: `src/lib/shopify-throttle.mjs`, `shopify-retry.mjs`, `shopify-backpressure.mjs` (wait formula, retry classes, the gate after a webhook storm); `shopify-webhook.mjs`, `shopify-app-proxy.mjs` (signature checks); `shopify-bulk-core.mjs`, `shopify-sync.ts` (chunked JSONL, reconcile floor); `outbox-core.mjs` (backoff, permanent errors); `shopify-sync-health.mjs`; `docs/CATALOG_SYNC.md`, `docs/CUSTOMERS.md`.

## 5. Data

_(written next)_
