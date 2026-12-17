# 04 — Interfaces

> **Owner of:** every contract between processes and with the outside: HTTP routes, the streaming protocol, webhooks in and out, jobs, events, settings, flags, entitlement keys, error codes.
> **Not here:** behaviour — the owner chapters named at each route. The Zod schemas in `packages/contracts` are generated from and checked against this chapter.

Sections 1 to 11 define the HTTP surfaces. Jobs, events, settings, flags, entitlement keys, error codes, alert codes, audit events and environment variables follow from section 12. Each route names the error codes it returns with their HTTP status; meaning and audience of every code are in section 17.

## 1. Conventions

| Topic | Rule |
| --- | --- |
| Hosts | `api.{{domain}}` → `edge`: widget API `/v1/widget/*`, App Proxy target `/proxy/*`, webhooks `/webhooks/*`, website forms `/v1/site/*`, pixel `/v1/pixel/events`, public API `/v1/*` [P3], panel files `/widget/*`. Link hosts `<shop-slug>.{{link_domain}}` and `link.post.<merchant domain>` → `edge`. `app.{{domain}}` → `admin` (`ADMIN_SURFACE=app`): merchant app `/app/*`, own sign-in `/auth/*`. `ops.{{domain}}` → `admin-ops` (`ADMIN_SURFACE=ops`), reachable only inside the operator VPN. `www.{{domain}}` → `site` (static). Registry: foundation 9.2; network: [`40-infrastructure.md`](./40-infrastructure.md). |
| Encoding | JSON in UTF-8, in and out, unless a route says HTML page, form post or event stream. Member names are `snake_case`. Our ids are uuid v7 strings; Shopify ids are JSON integers (the numeric part); money is `<name>_minor` (integer) with `currency` (ISO 4217); times are RFC 3339 in UTC; languages BCP 47; countries ISO 3166-1 alpha-2. A client ignores members, events and enum values it does not know (foundation 7; [`31-docs.md`](./31-docs.md) 4.9). |
| Resources and lists | A resource is returned directly. A list is `{ "data": [...], "next_cursor": string \| null }`; the cursor is opaque and `null` on the last page; there is no offset paging. Where a list is offered, the query takes `cursor` and `limit` (1–100, default 50). |
| Errors | `{ "error": { "code", "message", "request_id", "details"? } }`. `code` is a stable `snake_case` code; `message` is localised and safe to show. `details` shapes: `validation_failed` → `{ "fields": [{ "path", "code" }] }`; `challenge_required` → `{ "challenge": <ALTCHA challenge> }`; `go_live_blocked` → `{ "missing": [{ "code", "step" }] }` (the codes of section 17.2). Every response carries the header `X-Request-Id`, equal to `request_id` and to the log field `request_id`. Refusals of the ingress (`413`, the maintenance `503`) come from Caddy without the envelope. |
| Rate limits | Buckets of [`21-auth.md`](./21-auth.md) 4.10 and the buckets this chapter adds (section 22). Beyond a limit: `429 rate_limited` with `Retry-After` in seconds, or `challenge_required` where the route says so. A fault of the limiter lets the request pass and alerts (AUT-055). Link hosts and webhook routes carry no limit that could block a mailbox provider's one-click request ([`17-messaging.md`](./17-messaging.md) 8). |
| Idempotency | A write that a client may repeat names its key at the route: the header `Idempotency-Key` (widget turns: equal to `client_message_id`) or a natural key (`event_id`, `X-Shopify-Webhook-Id`, the provider event id, the token of a link). A repeat returns the first result and changes nothing. |
| Body size | 1 MB; 5 MB on `/webhooks/*`; 25 MB on the upload route `POST /app/api/brain/sources` [P3]. A larger body gets `413` at the ingress (40). |
| Headers | `Cache-Control: no-store` on every authenticated, token-bearing or personal response; `X-Content-Type-Options: nosniff` everywhere; `Content-Security-Policy`, HSTS, `Referrer-Policy` and `Permissions-Policy` per surface as in 21 4.11. Panel files and `/m/` images: `Cache-Control: public, max-age=31536000, immutable`. |
| CORS and CSRF | Widget API: preflight answered for any `https` origin (methods `GET, POST`; headers `Authorization, Content-Type, Idempotency-Key, Last-Event-ID`; max age 600); the real request must come from an origin in `shops.storefront_origins` of the token's shop, else `403 origin_not_allowed`; the answer names that one origin with `Vary: Origin` and never `Access-Control-Allow-Credentials` (AUT-059). `/v1/site/*`: preflight and request only for `https://www.{{domain}}` (`GET, POST`; `Content-Type`; 600; `Vary: Origin`). Panel files: any origin. No other surface sends CORS headers. Cookie surfaces refuse a request other than `GET` or `HEAD` whose `Origin` is not their own (`403 csrf_origin_mismatch`, AUT-058) or whose `Sec-Fetch-Site` is `cross-site`. A `GET` never changes state. |
| Credentials | No credential of ours travels in a query string; link tokens travel in the path (AUT-006). The one exception is the widget test token (section 3). Access logs redact the query strings of `/auth/*`, token path segments and the parameters `test` and `advisor_test`. |
| Versioning | Widget: the integer `protocol` in the turn body (the server serves the current and the previous protocol) and semantic versions of loader and panel; unsupported → `426 client_outdated`. Public API and outgoing webhooks: the path version `/v1/`; inside it only compatible changes (new optional members, events, enum values, endpoints); a breaking change ships as `/v2/` beside `/v1/` for 12 months, and `/v1/` responses then carry `Deprecation` and `Sunset` headers. Flow triggers: a new handle `<handle>_v2`, the old one fires 12 months more. Export files: `schema_version`. Shopify Admin API: the pinned version of [`10-shopify-app.md`](./10-shopify-app.md) (SHP-044). Rules: [`31-docs.md`](./31-docs.md) 4.9. |
| Phases | A route tagged `[Pn]` exists from that phase. Before it, the module flag is off and the route answers `404 not_found` (PRD-002). |
| Latency budgets | p95 / p99 at load-profile rates ([`42-quality.md`](./42-quality.md)): bootstrap 150 / 400 ms; widget reads 200 / 500; widget writes and turn start 300 / 800; pixel 100 / 300; link hosts 150 / 400; mail webhooks 250 / 1,000; admin actions 600 / 1,500; public API 300 / 800. |
| Database unreachable | Widget and public API routes: `503 service_unavailable`, and the widget hides. Proxy bootstrap: `200 { "enabled": false }`. Link hosts: a static page; a verified unsubscribe goes to the inbound trust journal (15 4.13); `/m/` keeps serving from the host-to-shop cache. Webhook intake: `503`, so the sender retries. `app` and `ops`: an error page with status 503 linking `status.{{domain}}`. |

### Authentication per surface

| Surface | Credential | Checks | On failure | Owner |
| --- | --- | --- | --- | --- |
| Widget API | `Authorization: Bearer <bootstrap token>`: JWT, EdDSA, purpose `BOOTSTRAP`, 10 minutes, held in widget memory only | Signature by `kid`; `aud = widget.api`; `exp` with 30 s leeway; shop active; `ep = shops.token_epoch` (cached 30 s); origin; limits. A running stream is not cut at expiry | `401 unauthenticated`; `401 token_expired` (bootstrap again); `403 shop_inactive`; `403 origin_not_allowed` | 21 4.6 |
| Session exchange | The bootstrap grant (JWT, EdDSA, purpose `PROXY_GRANT`, 120 s) in the body | Signature; `aud = widget.session`; `exp`; one redemption of `jti` for every grant that carries `sc` (21 4.6) | `401 grant_invalid`; `409 grant_used` | 21 4.6 |
| App Proxy | Shopify's query signature with `timestamp` | HMAC-SHA256 over the sorted parameters with the secret of the installation's app record (AUT-067); ±300 s; active installation | `401 proxy_signature_invalid`; `401 proxy_timestamp_stale`; `404 shop_not_installed` | 10 4.11 |
| Shopify webhooks | `X-Shopify-Hmac-Sha256` over the raw body | Constant-time HMAC with the current and previous secret (24 hours after a rotation) of the shop's own app record only (AUT-067) | `401 webhook_signature_invalid`, nothing stored | 10 4.5; 21 4.7 |
| Mail-provider webhooks | The provider's signature (`MAIL_WEBHOOK_SECRET_<PROVIDER>`) | Adapter's verification; a signed timestamp older than 5 minutes is refused | `401 webhook_signature_invalid` | 17 4.10; 21 4.7 |
| Website forms; web pixel | None | Proof-of-work (forms); CORS (forms); origin (pixel); rate limits | `challenge_required`; `rate_limited` | 30; 18 |
| Link hosts | Signed token `v1.<kid>.<payload>.<mac>` in the path; `/o/` and `/m/` carry stored random tokens | HMAC-SHA-256 for the path's purpose; expiry; row state | Static page `link_invalid` (410); after the purge `shop_gone` (410) | 21 4.7 |
| Merchant app, embedded | Shopify session token (JWT, HS256, 1 minute) as Shopify's package expects | Shopify's package (AUT-007); `aud` = the app record of `dest`'s installation (AUT-067); `dest` → shop (no row, or an uninstalled or purged shop: the install flow of 10 4.3 runs first); membership | `401 session_token_invalid`; `403 shop_inactive` (Shopify refused the token exchange for this shop); page `auth.blocked` (403) for a suspended member | 21 4.2 |
| Merchant app, standalone [P2] | Cookie `__Host-session` (idle 7 days, absolute 30 days) | `requireAccountSession`: realm, expiry, user not disabled, assurance `strong`, active shop, active membership | Redirect to `/auth/sign-in`; fetch: `401 unauthenticated`; `403 membership_suspended` | 21 4.3 |
| Every merchant-app action | The principal above | `can(principal, permission)`; step-up within 12 hours for a `sensitive` key; `entitled(ctx, key)` | `403 forbidden`; `403 stepup_required`; `403 not_entitled` | 19 4.6; 21; 22 |
| Own sign-in | None; then link tokens and the library's factors | Buckets `auth.link.request`, `auth.factor.fail` | Pages that answer identically; `429 rate_limited` | 21 4.3 |
| Ops console | Cookie `__Host-ops_session` (passkey and TOTP; idle 30 minutes, absolute 12 hours); operator VPN | Session row of realm `ops`; `operator` or `operator_admin` | Redirect to sign-in; `401 unauthenticated`; `403 forbidden` | 21 4.4 |
| Public API [P3] | `Authorization: Bearer shk_<live\|test>_<key id>_<secret>` on a request without `Origin` | Key id lookup through `db.asPlatform('auth.api_key_lookup')`; SHA-256 of the secret in constant time; not revoked, not expired; scope | `401 api_key_invalid`; `403 origin_not_allowed` (request with `Origin`); `403 forbidden` (scope) | 21 4.7 |
| Admin blocks [P3] | Shopify ID token | Shopify's package | `401 session_token_invalid` | 21 4.1 |
| Health | None | — | — | 40 |

## 2. Widget API

Base `https://api.{{domain}}/v1/widget`, process `edge`; the browser side is owned by [`12-widget.md`](./12-widget.md). Every route takes the bootstrap token unless it says otherwise, counts against the bucket `widget.api` (visitor, 60 requests per minute) and can answer these common errors:

| Code | Status | When |
| --- | --- | --- |
| `unauthenticated` | 401 | No token, a bad signature or a wrong `aud`; the widget hides |
| `token_expired` | 401 | `exp` passed or `ep` differs from `shops.token_epoch`; the widget bootstraps, exchanges and repeats once (WGT-024) |
| `shop_inactive` | 403 | The token's shop is not active |
| `origin_not_allowed` | 403 | `Origin` is no storefront origin of the token's shop; the widget removes itself |
| `not_found` | 404 | A named conversation, turn, message or form is not this visitor's |
| `validation_failed` | 422 | The body breaks the contract; `details.fields` |
| `rate_limited` | 429 | A bucket is exhausted; `Retry-After` (the widget waits 30 s when absent, WGT-031) |
| `service_unavailable` | 503 | Database unreachable or maintenance; the widget hides |

| Method and path | Purpose | Calls | Further limit | Phase | Owner |
| --- | --- | --- | --- | --- | --- |
| `POST /session` | Exchange the grant for a bootstrap token | `decideShopperLink`, `customers.linkVisitor` | `widget.session`, `widget.session.shop` | P1 | 21 |
| `GET /challenge` | Proof-of-work challenge for the forms | — | — | P1 | 21 |
| `POST /turns` | Run one turn; answer as an event stream | `advisor.runTurn` | Turn caps of ADV-021 | P1 | 11, 12 |
| `POST /turns/{turn_id}/stop` | Stop a running turn | `advisor.stopTurn` | — | P1 | 11 |
| `GET /conversation` | The visitor's open conversation, or `null` | `advisor.getConversation` | — | P1 | 11, 12 |
| `POST /conversation/finish` | End the open conversation | `advisor.finishConversation` | — | P1 | 11 |
| `GET /consent-texts` | The served consent text of a surface | `trust` | — | P1 | 15 |
| `POST /consent` | Answer of the consent card | `trust.applyConsent` | — | P2 | 15 |
| `POST /captures` | Address for summary or contact, with optional marketing consent | `trust`, `customers.findOrCreateByEmail` | Caps of TRU-013 | P1 | 15 |
| `POST /handovers` | Hand-over form | `advisor.submitHandover` | — | P1 | 11 |
| `POST /feedback` | Thumbs on an answer | `conversation_feedback` | — | P1 | 18 |
| `POST /events` | Service and measurement events | Counters of 18 4.5 | — | P1 | 18 |
| `POST /attribution` | Attribution token for the cart stamp | `proof.mintToken` | — | P1 | 18 |
| `DELETE /visitor` | "Forget this device" | — | — | P1 | 21 |
| `POST /brand-probe` | Computed theme styles from a test session | `brand_tokens` | — | P1 | 17 |
| `POST /errors` | Error beacon; no token | Metric `widget.error_beacons` | `widget.errors` | P1 | 12, 42 |
| `GET /flows/{key}` | A guided-selling flow | `brain.flowFor` | — | P3 | 13 |
| `GET api.{{domain}}/widget/<version>/<file>` | Panel, adapters and locale catalogs; no token | — | — | P1 | 12 |

### `POST /v1/widget/session`

Authentication: the grant in the body, no bearer token. Limits: `widget.session` (shop + `ip_hash`: 20 per minute → `429`; 3 new visitors per 10 minutes → `challenge_required`) and `widget.session.shop` (5 times the shop's median hour of new visitors → `challenge_required` for every exchange, and an alert). A missing or automation user agent always gets a challenge, and the exchange sets `visitors.flagged_automated` (AUT-066). Without a stored visitor key the widget exchanges only at the first send or form submit, except in a test session (WGT-014).

| Part | Contract |
| --- | --- |
| Request | `grant` string (JWT `PROXY_GRANT`); `visitor_key?` string (base64url of 128 bits, 22 characters); `challenge?` string (ALTCHA solution, only in the retry after `challenge_required`) |
| Response `200` | `token` string (JWT `BOOTSTRAP`: `aud: "widget.api"`, `sub` visitor id, `shop`, `pl`, `sc?`, `ep`, `tst`, `iat`, `exp`); `expires_in` `600`; `proof_level` integer `0` `anonymous`, `1` `email_claimed`, `2` `shop_session`, `3` `customer_account` [P3]; `visitor_key?` (only when a new key was issued); `visitor_rotated` boolean (the key was replaced: WGT-016); `consent_card_due` boolean [P2] (`trust.consentCardDue`, only at level 2) |
| Effects | The visitor is found by `sha256(visitor_key)` in the grant's shop, else created with a new key. A grant with `tt` creates an `is_test` visitor carrying that `test_token_id`. A grant with `sc` first inserts its `identity_link_codes` row (a conflict: `409 grant_used`, nothing changed); `decideShopperLink` (21 4.6) then keeps, renews, links (`customers.linkVisitor`), ends (`shop_logout`) or hands over (key revoked, new visitor) |
| Errors | `401 grant_invalid`; `409 grant_used` (fetch one new grant, retry once); `409 challenge_required` with `details.challenge` (solve in a worker, retry once); `403 origin_not_allowed`; `403 shop_inactive`; `422 validation_failed`; `429 rate_limited`; `503 service_unavailable` |

### `GET /v1/widget/challenge`

Proof-of-work for the capture and hand-over forms: fetched when a form opens and solved in a worker without user action. Response `200`: an ALTCHA challenge (`algorithm` `SHA-256`, `challenge`, `maxnumber`, `salt` with an expiry of 10 minutes and the scope `shop:<shop_id>`, `signature` with the `CHALLENGE` key). The solution goes into the form's `pow` member and is accepted once (21 4.10).

### `POST /v1/widget/turns`

Headers: `Authorization`, `Content-Type: application/json`, `Accept: text/event-stream`, `Idempotency-Key` equal to `client_message_id`. A turn sends only the new message, never the history (WGT-019).

| Member | Type and constraints |
| --- | --- |
| `protocol` | Integer; `1` |
| `client` | `{ "loader", "panel" }`, semantic versions; a panel older than 30 days gets `426 client_outdated` |
| `features` | String array, at most 32: the card kinds this panel renders, `card.<kind>.<version>`; today `card.product.1`, `card.comparison.1`, `card.cart.1`, `card.suggestions.1`, `card.contact.1`, `card.handover.1` |
| `conversation_id` | uuid or `null`; `null` joins the visitor's open conversation, else starts one. A message to a `finished` conversation starts a new one with `continues_conversation_id` (11 4.3) |
| `client_message_id` | uuid, unique per conversation |
| `message` | `{ "text" }`, 1 to 2,000 characters (ADV-021) |
| `locale` | One of `advisor.locales` |
| `country`, `currency` | Storefront market country (alpha-2) and currency (ISO 4217) |
| `entry` | `launcher`, `ask_product`, `deep_link`, `api` (`ShopAdvisor.open`), `nudge` [P2], `finder` [P3] |
| `context` | `{ page_type, product_id?, variant_id?, collection_id?, template }`; `page_type` is `home`, `product`, `collection`, `search`, `page` or `other`; ids are numeric Shopify ids; `template` is the theme template name, at most 64 characters |
| `analytics` | Boolean: `analyticsProcessingAllowed()` at send; decides the `advisor_cart` token of `build_cart` in mode `consent` (18 4.1) |
| `ref` [P2] | `advisor_ref` of a mail link, `^[A-Za-z0-9_-]{16,64}$`, sent once with the next turn; resolved by `proof.resolveRef` |
| `finder` [P3] | `{ key, rev, answers: [{ question_key, option_keys[] }] }` from the `product-finder` block |

Response: `200` with the event stream below. Errors before the stream opens, as JSON envelope: `401 unauthenticated`, `401 token_expired`, `403 origin_not_allowed`, `403 shop_inactive`, `404 not_found` (`conversation_id`), `409 turn_in_progress` (a turn of this conversation runs, ADV-014), `409 conversation_limit_reached` (30 shopper turns), `422 validation_failed` (also more than 2,000 characters), `426 client_outdated`, `429 rate_limited` (6 turns a minute, 60 a day per visitor), `503 advisor_unavailable` (admission refused: `advisor.state` neither `live` nor `test` with a test visitor, `advisor.live` not entitled for a non-test visitor, `billing.checkAllowance` `refuse` or a `hard` storefront budget for a new conversation), `503 service_unavailable`.

A repeated `client_message_id` never calls the model (ADV-013); Admit finds it among the visitor's conversations of the last 24 hours, also when the request names no `conversation_id` (11 4.3). While its turn runs the answer is `409 turn_in_progress`; once it finished, the stored turn is streamed again — `turn.started` with the stored ids, one `text` with the stored text, the stored `card` events, `turn.finished` with the stored reason. A turn whose lease expired without Finish counts as finished with reason `error`: its repeat streams `turn.started`, `error` (`retryable: true`) and `turn.finished` `reason: "error"`, and `GET /v1/widget/conversation` shows its shopper message as `failed`.

### The streaming protocol

**Format.** `Content-Type: text/event-stream; charset=utf-8`, read with `fetch` and a stream reader. Each event is `event: <type>`, one `data:` line with one JSON object, and a blank line. No `id:` field is sent. A comment line `:` is sent at least every 15 seconds; 30 seconds without a line count as a broken stream. The browser splits on `\n`, strips `\r`, and skips comment lines and lines that do not parse. `edge` maps the `TurnEvent`s of `advisor.runTurn` (11 4.3) one to one, with `snake_case` member names.

| Event | Data | Sent | Browser action |
| --- | --- | --- | --- |
| `turn.started` | `turn_id` (uuid of the shopper message), `conversation_id`, `message_id` (uuid of the advisor message this turn writes; feedback names it) | Exactly once, first, after the admission committed | Bind the stream; store the visitor key if not stored yet |
| `status` | `code`: `thinking` (right after `turn.started`), `searching` (a data tool runs), `checking` (a display tool runs) | Any number | The catalog line of the code in the activity row |
| `text` | `delta` string | Any number | Append to the current text part |
| `card` | `tool_call_id`, `kind`, `feature` (`card.<kind>.<version>`), `payload` | Only for kinds in `features[]` and switched on for the shop; a display tool's card as soon as its check passed | Close the current text part; render, or ignore an unlisted kind |
| `error` | `code` (`advisor_unavailable`, or another code of section 17), `retryable` boolean (`true` when visible text was stored as `partial`) | At most once, followed by `turn.finished` with `reason: "error"` | WGT-030: keep what is shown, add an error row; „Erneut versuchen“ only if `retryable` |
| `turn.finished` | `reason`: `complete`, `stopped`, `limit` (the conversation reached its cap), `error`; `ai_generated: true` | Exactly once, last; then the server closes the stream | Render in full, enable sending; `limit` shows the conversation-limit state |
| Comment `:` | — | Keep-alive | None |

**Order.** `turn.started` → `status` `thinking` → any sequence of `status`, `text` and `card` → optionally `error` → `turn.finished`. A failure before admission is an HTTP error with the envelope, never a stream. Cards follow the model's call order within a round. A moderation block ends the turn with its fixed text and `turn.finished` (11 4.10).

**Reconnection.** No event is replayed; a closed connection aborts nothing, and the turn runs to its end on the server. The widget calls `GET /v1/widget/conversation` after 1, 2 and 4 seconds and renders the stored answer once `turn_running` is false; after the third try it shows an error row with „Neu laden“. It never re-sends a message by itself (WGT-021). A send that got no `turn.started` is repeated once under the same `Idempotency-Key` (WGT-022); a retry after an `error` event is a new turn with a new `client_message_id`. `Last-Event-ID` is allowed by CORS and ignored.

**Stop.** The widget aborts the request, calls `POST /v1/widget/turns/{turn_id}/stop` and keeps the partial text.

**Versions and capabilities.** Inside `protocol: 1` events, members and card kinds are only added; a breaking change is `protocol: 2`, and the server serves the current and the previous protocol. `features[]` says what the panel can render; the shop's switches say what is on. A card is emitted only for a kind in both; a display tool whose kind is unavailable answers the model `tool_not_available`. A new card kind ships in the panel first and is switched on per shop afterwards. The widget logs only the type of an unknown event or member (WGT-020).

| Card `kind` | Payload |
| --- | --- |
| `product` | `recommendation_id`, `product_id`, `variant_id`, `title`, `variant_title`, `url` (shop origin), `image` (`url` on Shopify's CDN, `width`, `height`, `alt`), `price` (`amount_minor`, `currency`), `price_note`, `unit_price?`, `reduction?` (`was_minor`, `percent`), `available`, `reason` |
| `comparison` | `products` (2 or 3 product payloads), `rows[]` (`label`, `values[]` with one value per product) |
| `cart` | `lines[]` (`recommendation_id`, `variant_id`, `quantity`, `title`, `price`), `total`, `cart_url` (built by `core.buildCartLink`; fallback when the cart endpoints fail) |
| `suggestions` | `replies[]`: up to 3 texts of at most 60 characters |
| `contact`, `handover` | `form_id`, `surface` (`capture_marketing` for the contact form, `capture_service` for the hand-over form), `state` (`open`, `sending`, `submitted`, `declined`, `error`) |

Links outside the shop's origin and images outside Shopify's CDN are dropped by the widget. The widget formats amounts and computes nothing (WGT-026).

**Codes the widget handles** (its own catalog text per code; `error.generic` for others, 12 6.2):

| Code | Behaviour |
| --- | --- |
| `token_expired`, `client_outdated` | WGT-024: bootstrap and repeat once; load the panel of a fresh bootstrap once |
| `origin_not_allowed`, `proxy_signature_invalid`, `proxy_timestamp_stale`, `shop_not_installed`, `service_unavailable`; `503` on the bootstrap | Remove itself |
| `proof_required` | A link to the shop's own login page with a return to the current page |
| `challenge_required`, `grant_used` | Solve and retry once; one new grant and one retry |
| `rate_limited` | Lock sending for `Retry-After` (30 s if absent), show a countdown |
| `turn_in_progress` | Another tab is sending; reload the conversation |
| `conversation_limit_reached` | Conversation-limit state |
| `advisor_unavailable` | WGT-032: the hand-over form; the typed text moves into its message |
| `consent_text_stale` | Fetch the text again; the form stays filled |
| `validation_failed` | Field errors from `details.fields` |

### `POST /v1/widget/turns/{turn_id}/stop`

No body. Response `204`, also when the turn already finished. `advisor.stopTurn` records the stop on the conversation while this turn runs, else changes nothing; the running turn sees it within 500 ms on any instance, stops the model call and stores the text so far as `partial`, and the open stream ends with `turn.finished` `reason: "stopped"` (11 4.3). Errors: common (`404 not_found` for a turn that is not this visitor's).

### `GET /v1/widget/conversation`

Response `200`: `null`, or the visitor's open conversation in the shapes of the stream, so one renderer serves stream and restore.

| Member | Content |
| --- | --- |
| `id`, `started_at` | Conversation |
| `limit_reached` | Boolean |
| `turn_running` | Boolean: a turn lease is held |
| `messages[]` | `id`, `role` (`shopper`, `advisor`), `created_at`, `status` (`complete`, `partial`, `blocked`, `failed`), `parts[]` (`{ "type": "text", "text" }` or `{ "type": "card", "tool_call_id", "kind", "feature", "payload" }`), `ai_generated` (advisor messages), `rating?` (`1`, `-1`, the shopper's own) |

Tool messages and context blocks are never returned. A `contact` or `handover` card's `payload.state` is the form's current state. A level-2 visitor gets the same: earlier conversations are not served by this route.

### `POST /v1/widget/conversation/finish`

Request `{ "conversation_id" }`. Response `204`. The next turn starts a new conversation. Errors: common.

### `GET /v1/widget/consent-texts`

Query: `surface` (`capture_marketing`, `capture_service`, `consent_card` [P2]); `locale`; `country?` (the storefront market country; default the shop's country). `de-AT` and `de-CH` use `de`.

Response `200`: `consent_text_id` (uuid), `surface`, `locale`, `version` (integer), `labels` (the display strings of the attested text, keyed by element, verbatim), `footer` (string), `links` (`privacy_url`, `imprint_url`); for `capture_service` also `period` (the filled-in retention period of 15 4.4, or null for a window of 0). Errors: `404 consent_text_missing` (no attested text: the form shows no consent control, never a default, TRU-018); `403 country_not_served`; common.

### `POST /v1/widget/captures`

| Part | Contract |
| --- | --- |
| Request | `address` (e-mail, at most 254 characters; stored normalised with `email_hash`); `purpose` (`contact`, `summary`); `marketing` (boolean; only the literal `true` counts); `consent_text_id` (uuid of the served `capture_marketing` text; required with `marketing: true`); `locale`; `country`; `conversation_id` (uuid); `form_id?` (the card's form; absent for the menu's summary form); `pow` (ALTCHA solution) |
| Response `200` | `{ "marketing": { "status": "pending" \| "confirmed" \| "none" } }` |
| Effects | 15 4.3: customer found or created by `email_hash`; `summary` and `contact` are served under the contract and change no consent; with `marketing: true` a suppression answers `none`, `subscribed` answers `confirmed`, the caps of TRU-013 and a fresh Shopify `pending` answer `pending` and send nothing, otherwise a `doi_requests` row and `doi_confirm` are queued and the answer is `pending`. A test visitor stores test rows and sends nothing |
| Errors | `409 consent_text_stale` (TRU-007); `403 country_not_served`; `409 challenge_required`; `422 validation_failed`; common |

### `POST /v1/widget/consent` [P2]

Request `{ "consent_text_id", "answer": "yes" | "no" }`; needs proof level 2. Response `200 { "marketing": { "status" } }`: „Ja“ starts a double opt-in (`pending`), because a shop session proves the account, not the mailbox; „Nein“ writes a `declined` row and changes nothing (`none`). Errors: `403 proof_required`, `409 consent_text_stale`, `403 country_not_served`, common.

### `POST /v1/widget/handovers`

| Part | Contract |
| --- | --- |
| Request | `conversation_id?` (null in `handover_only` without an open conversation); `form_id?`; `name?` (at most 100 characters); `address` (e-mail, required); `phone?` (at most 32 characters); `message` (1 to 2,000 characters); `locale`; `country`; `consent_text_id?` (the served `capture_service` text of the information line); `website` (honeypot, must be empty); `pow` |
| Response `200` | `{ "handover_id" }`. A filled honeypot gets the same answer and stores nothing |
| Effects | `advisor.submitHandover`; event `advisor.handover.requested`. A test visitor stores a test row and sends nothing |
| Errors | `409 consent_text_stale`; `409 challenge_required`; `422 validation_failed`; common |

### `POST /v1/widget/feedback`

Request: `message_id` (an advisor message of this visitor), `rating` (`1` or `-1`), `comment?` (at most 300 characters). Response `204`. A repeat for the same message replaces the earlier rating (`conversation_feedback`, `source = 'shopper'`). Errors: common.

### `POST /v1/widget/events`

Request `{ "events": [...] }`, 1 to 20 items, each `event_id` (uuid), `name` and the members of its name (12 4.10; `cart.added` and `cart.add_failed` once per cart line). Response `204`. Unknown names are dropped and counted; a repeated `event_id` within 24 hours is ignored; the time is the server's. Measurement events are sent only under `analyticsProcessingAllowed()`; service events always (12 4.10). Events of a page view without a session exchange wait in memory (at most 20) until the first exchange of that page view and are dropped if none follows (WGT-014).

| Name | Kind | Members | Effect (18 4.5) |
| --- | --- | --- | --- |
| `cart.added` | service | `conversation_id`, `recommendation_id?`, `variant_id`, `quantity` | Recommendation `carted`, conversation `cart_built`; counter |
| `cart.add_failed` | service | `conversation_id`, `recommendation_id?`, `variant_id` | Counter |
| `form.declined` | service | `conversation_id`, `form_id` | Form `declined`; counter |
| `panel.opened` · `panel.closed` | measurement | `entry`, `page_type` · — | Counter in `storefront_daily` |
| `entry.used` | measurement | `entry`, `page_type`, `product_id?` | Counter |
| `card.clicked` | measurement | `recommendation_id` | Recommendation `clicked`; counter |
| `link.clicked` | measurement | `message_id`, `same_origin` (boolean) | Counter |
| `nudge.shown` · `nudge.clicked` · `nudge.dismissed` [P2] | measurement | `page_type` | Counter |

### `POST /v1/widget/attribution`

Request: `moment` (`cart_action`, moment A after a widget cart action; `card_shown`, moment B once per page view after a product card was shown) and `analytics` (boolean). Response `200 { "cart_attributes": { "_adv": "<token>" }, "line_properties": { "_adv": "<token>" }, "mode": "consent_or_requested_cart" | "consent" }`, or `204` when no token may be minted (18 4.1). No token is cached on the device; blanking is the widget's. A failure never delays the cart action (WGT-051). Errors: common.

### `DELETE /v1/widget/visitor`

No body. Response `204`. Sets `visitors.key_revoked_at`; the widget deletes every widget key, blanks the stamp and shows the greeting (WGT-018). The next exchange without a key creates a new visitor. Stored conversations stay; erasure is a data request (15).

### `POST /v1/widget/brand-probe`

Authentication: a bootstrap token with `tst` whose shop has a probe due (the bootstrap said `brand_probe: true`); once per page view, in idle time (WGT-063). Request, computed CSS values as strings and no personal data: `body` (`color`, `background_color`, `font_family`), `heading` (`color`, `font_family`), `button` (`color`, `background_color`, `border_radius`), `link` (`color`), `logo_url?`. Response `204`. The server validates format and contrast (MSG-027), writes `brand_tokens` with `sources`, never overwrites a value a person set, and for a `logo_url` enqueues `brand.logo.fetch`: `edge` makes no outbound request; the worker fetches and re-encodes the logo under the rules of 17 4.7. Errors: `403 forbidden` (no test visitor, or no probe due), `422 validation_failed`, common.

### `POST /v1/widget/errors`

No token; sent by `navigator.sendBeacon`, so the JSON body arrives as `text/plain`. Request: `shop` (myshopify domain), `loader`, `panel` (or `null`), `code` (at most 64 characters), `page_type`. Response `204` always; an invalid body is dropped. Feeds the metric `widget.error_beacons` (labels `ring`, `release`) that the release promotion of 42 reads. A beacon counts only when the shop is active, `Origin` is one of the shop's `storefront_origins`, and the same `ip_hash` received a bootstrap for that shop in the last 30 minutes (a marker in `rate_limit_buckets`, key `bootstrap.seen:<shop_id>:<ip_hash>`, set at bootstrap); at most 3 counted beacons per `ip_hash`, shop and release per hour. Others are dropped and counted as `widget.error_beacons_rejected`. `edge` keeps the number of distinct `ip_hash` values per release and hour beside these markers, never as a metric label (SEC-026). Bucket `widget.errors` (`ip_hash`, 30 per minute); beyond it beacons are dropped silently.

### `GET /v1/widget/flows/{key}` [P3]

Query `locale`. Response `200 { "key", "rev", "questions": [{ "key", "label", "options": [{ "key", "label" }] }] }`, labels in the shopper's language. Only a flow that is switched on and passes the flow check is served (BRN-066); otherwise `404 not_found`. Owner 13.

### Panel files

`GET https://api.{{domain}}/widget/<version>/<file>`: panel, adapters and locale catalogs of a release; no token; immutable; readable from any origin (`Access-Control-Allow-Origin: *`); loaded with the `integrity` of the bootstrap's `panel`. `GET https://api.{{domain}}/widget/assets/<shop_id>/<sha256>.png` serves the shop's avatar image (12 5.3), the re-encoded copy of 17 4.7: no token, no cookie, `Content-Type: image/png`, `X-Content-Type-Options: nosniff`, `Cache-Control: public, max-age=31536000, immutable`; an unknown key answers `404`; the purge deletes it. The bootstrap serves the newest `active` release of the shop's ring whose `min_loader` is not above `lv`; panel versions of the last 30 days stay accepted (12 4.2).

### Web pixel events

`POST https://api.{{domain}}/v1/pixel/events` — P1 (experiment members P2); owner [`18-proof.md`](./18-proof.md); activation `pixel.ensure` of [`10-shopify-app.md`](./10-shopify-app.md) 4.9.

| Part | Contract |
| --- | --- |
| Authentication | None. The shop is the `shop_id` of the pixel's settings; origin and limits are checked |
| Request | Sent by the pixel with `browser.sendBeacon` (JSON as `text/plain`): `shop_id` (uuid); `events[]`, 1 to 20, each `event_id` (uuid), `name` (`session` once per browser session, `checkout` once per completed checkout), `experiment?` [P2] (`key`, `arm` `treatment` or `control`, `unit_id` from `adv.x`), `order_id?` [P2] (numeric Shopify order id, `checkout` only). No visitor or customer identifier |
| Response | `204` always: an unknown or inactive shop, a foreign origin or an invalid event is dropped and counted |
| Limit | Bucket `pixel.events` (shop + `ip_hash`, 60 per minute) → `429 rate_limited`; the pixel does not retry |
| Effects | `storefront_daily.sessions` and `checkouts` (a repeated `event_id` within 24 hours counts once). [P2] The first `session` of a unit creates its `experiment_assignments` row; a `checkout` is the unit's outcome under the rules of 18 4.6 |
| Consent | The extension declares `[customer_privacy]` with analytics, so Shopify delivers its events only under the shopper's analytics consent |

### Website forms

Owner [`30-site.md`](./30-site.md) 4.8 and 6; no token; CORS only for `https://www.{{domain}}`; P1.

`GET https://api.{{domain}}/v1/site/challenge` — fetched at the form's first focus and solved in a worker. Response `200`: an ALTCHA challenge (`algorithm`, `challenge`, `maxnumber`, `salt` with an expiry of 10 minutes and the scope `site`, `signature` with the `CHALLENGE` key; a solution is accepted once, 21 4.10). Bucket `site.challenge` (`ip_hash`, 30 per hour) → `429 rate_limited`.

`POST https://api.{{domain}}/v1/site/requests` — contract `SiteRequest`:

| Member | Demo | Contact | Type and constraints |
| --- | --- | --- | --- |
| `kind` | `demo` | `contact` | Enum |
| `locale` | required | required | `de`, `en`: the page's language |
| `name` | required | required | 1 to 100 characters |
| `email` | required | required | Business e-mail, at most 254 characters |
| `shop_url` | required | optional | `https` URL, at most 200 characters |
| `country_code` | required | — | Alpha-2 of a served country, or `other` for „Anderes Land“ / "Other country" |
| `revenue_band` | optional | — | A revenue band of `plans.json` |
| `sells`, `email_tool`, `preferred_times` | optional | — | At most 200, 100, 200 characters |
| `interest` | required | — | `advisor`, `follow_up` (follow-up mails), `both`, `unsure` |
| `call_language` | required | — | `de`, `en` |
| `topic` | — | required | `sales`, `enterprise`, `privacy`, `security`, `press`, `partnership`, `other` |
| `message` | optional | required | At most 2,000 characters |
| `website` | empty | empty | Honeypot, hidden from people and assistive technology |
| `altcha` | required | required | The ALTCHA solution |

Response `202 { "ref" }` (8 characters); the thank-you path carries no personal data. A filled honeypot gets `202` and nothing is stored. Effects: `site.submitRequest` under the internal shop (`shops.is_internal`) encrypts the personal fields, stores `email_hash`, enqueues `site.request.notify` and emits `site.request.received` (`kind`, `locale`, `country_code`). Errors: `422 validation_failed`; `409 challenge_required` (missing, invalid, expired or reused solution); `429 rate_limited` (buckets `site.request`, `ip_hash` 5 per hour and 20 per day; `site.request.email`, `email_hash` 3 per day).

## 3. App Proxy routes

Shopify forwards `https://<shop domain>/apps/{{app_handle}}/<path>` to `https://api.{{domain}}/proxy/<path>` and adds `shop`, `logged_in_customer_id`, `path_prefix`, `timestamp` and `signature`. Owner [`10-shopify-app.md`](./10-shopify-app.md) 4.11; shopper identity [`21-auth.md`](./21-auth.md) 4.6.

Rules for both routes:

1. The signature check runs before any other work (AUT-031, SHP-047): every query parameter except `signature`, repeated values joined with `,`, sorted by key, `key=value` pairs concatenated without separator, HMAC-SHA256 with the client secret of the installation's app record (AUT-067) in lower-case hex, compared in constant time; then `timestamp` within ±300 seconds; then an active installation of `shop`.
2. Only `logged_in_customer_id` as a positive integer is read as identity; any other value means nobody is logged in.
3. Shopify strips cookies; no route uses one. No streaming, no CORS header, `Cache-Control: no-store`. The routes are exempt from the proof-of-work challenge (SHP-027).
4. Bucket `proxy.bootstrap` (shop + `ip_hash` of the address Shopify forwards): 30 per minute, 300 per hour → `429 rate_limited`; the loader waits for `Retry-After` and removes the widget after 3 failures.
5. Errors: `401 proxy_signature_invalid`, `401 proxy_timestamp_stale`, `404 shop_not_installed` (no active installation), `429 rate_limited`. The loader hides the widget on each.

### `GET /proxy/bootstrap` (`<proxy_path>/bootstrap`)

P1. Called by the loader at the first interaction, every 8 minutes while the panel is open, when a grant older than 90 seconds is needed, and on `401 token_expired`. A closed panel never polls. A valid bootstrap sets `last_bootstrap_at` (at most once per 10 minutes per shop, AUT-032) and the 30-minute marker `bootstrap.seen:<shop_id>:<ip_hash>` that lets the error beacons of section 2 count.

| Part | Contract |
| --- | --- |
| Query from the loader | `lv` (loader version), `locale` (BCP 47), `test?` (the `WIDGET_TEST` token from `adv.test`) |
| Response `200 { "enabled": false }` | The widget may not run: `advisor.state` is `off`; state `test` without a valid test token; flag `widget.kill`; the shop's country is not served; the database is unreachable |
| Response `200` otherwise | The members below |

| Member | Content | Owner |
| --- | --- | --- |
| `enabled` | `true` | 21 |
| `grant` | JWT, EdDSA, purpose `PROXY_GRANT`: `aud: "widget.session"`, `shop`, `sc?` (the Shopify customer id; absent when nobody is logged in), `tt?` (the test token's id; only with a valid test token), `jti`, `iat`, `exp` | 21 4.6 |
| `expires_in` | `120`; the widget relies on it, never on the device clock | 21 |
| `api_base` | `https://api.{{domain}}/v1/widget`; every later call goes there directly (SHP-049) | 12 |
| `flags` | `proactive` (true only while `billing.serviceState` allows new conversations), `nudges` [P2] (flag `widget.nudges`) | 12; 22 |
| `panel` | `version`, `url`, `integrity`, `catalog_url` | 12 4.2 |
| `service` | `advice` or `handover_only` (`advisor.serviceMode`: advisor paused, every route skipped, or no new conversation allowed and none open) | 11 4.12 |
| `test` | `true` for a valid test token | 12 4.10 |
| `config` | For the request's locale: `shop_name`; `persona` (`name`, `avatar_url`); `greeting`; `starters[]` (at most 4 texts of 60 characters); `address_form` (`formal`, `informal`); `legal` (`privacy_url`, `imprint_url`); `limits.message_chars` (2,000); `branding` (boolean: show the product mark, false under `widget.branding.removable`); `tokens` (brand tokens with derived shades for hover, border and muted text) | 12 5.3 |
| `brand_probe` | `true` only in a test bootstrap while a probe is due: none yet, the last one 30 days old, or „Erneut auslesen“ requested | 17 |

The test token travels in the query (`?advisor_test=<token>` on the storefront address, then `test=<token>` here): the storefront address and the proxy carry nothing else reliably, the token grants no data (it only marks the visitor as test, 8 hours, signed with `WIDGET_TEST`), and access logs redact it. The loader removes it from the address bar at once.

### `GET /proxy/ping` (`<proxy_path>/ping`)

P1. Response `200 { "ok": true }`. The onboarding fetches it through the storefront to prove the proxy end to end; its readings `ok`, `password_page` and `failed` belong to [`20-onboarding.md`](./20-onboarding.md). Writes nothing.

### App-owned metafields read by the theme

Written through the Shopify outbox in the transaction of the setting change; read by Liquid and the loader without a network call.

| Metafield (`$app`) | Type, owner | Content | Phase |
| --- | --- | --- | --- |
| `widget_enabled` | boolean, app installation | `available_if` of embed and blocks; true in the `advisor.state` values `test`, `live`, `paused`; false until the onboarding switches it on | P1 |
| `widget_config` | json, at most 4 KB, built by `buildWidgetConfig` | `rev`; `state` (`test`, `live`); `proxy_path`; `locales`; `markets`; `templates_excluded`; `launcher` (`position`, `offset_x`, `offset_y`, `icon`, `label` per locale); `tokens` (`primary`, `on_primary`, `surface`, `on_surface`, `radius`, `font`, `scheme`); `nudge` [P2] (`delay_s`, text per locale, or `null`); `experiment` [P2] (`{ key, control_share, ends_at }` of the running `launcher_test` or `standing_holdout`, or `null`; in the control arm the loader shows no launcher, nudge or entry block, while deep links still open the panel; 18 4.6) | P1 |
| `advisor_answers` | json, product, storefront `PUBLIC_READ` | Published answers of [`13-brain.md`](./13-brain.md) | P3 |

## 4. Link-host routes

Hosts: `<shop-slug>.{{link_domain}}` (every shop; always used by transactional mail) and `link.post.<merchant domain>` (a `link_hosts` row of kind `merchant`, used by marketing mail once `active`, [`17-messaging.md`](./17-messaging.md) 4.3). Process `edge`. Tokens: [`21-auth.md`](./21-auth.md) 4.7.

Rules for every link-host route:

| Rule | Content |
| --- | --- |
| Pages | Server-rendered HTML in the mail's language and the shop's `brand.address_form`; no script; one form posting to the same path |
| Headers | `Content-Security-Policy: default-src 'self'; img-src 'self' data:; form-action 'self'`; `Strict-Transport-Security: max-age=63072000`; `Referrer-Policy: no-referrer`; no cookies; `Cache-Control: no-store` (except `/m/`) |
| Tokens | Signed `v1.<kid>.<payload>.<mac>`: `payload` = base64url of `shop_id` (16 bytes) ‖ `ref` (16 bytes) ‖ `exp` (u32, 0 = none); `mac` = base64url HMAC-SHA-256 over `v1.<kid>.<payload>` with the key of the path's purpose. The token's shop must be the host's shop |
| State | A `GET` never changes state (AUT-040); the change happens on a `POST` from the page or the mailbox provider's one-click request |
| Invalid | An unverifiable token, a foreign shop or an unknown stored token: static page `link_invalid`, status `410`. Bucket `link.invalid` (`ip_hash`, 30 invalid tokens per 10 minutes) → `429` for 10 minutes and an alert |
| Shop states | Links keep working after an uninstall until the purge (an unsubscribe also during offboarding); after the purge every link answers the static page `shop_gone`, status `410` (TRU-061) |
| Gates | A data request, an erasure and an unsubscribe proceed whatever plan, flags, entitlements, token state or shop state before the purge (TRU-044). No route carries a proof-of-work challenge |
| Database unreachable | Confirm and data-request pages: a static page; unsubscribe: the edge writes the verified request to `platform/trust-journal/inbound/` and shows the unsubscribed page (`trust.journal.replay` applies it within 5 minutes); `/r/`: a static page linking to the storefront; `/m/`: served from the host-to-shop cache |

| Route | Token, expiry | `GET` | `POST` | Phase | Owner |
| --- | --- | --- | --- | --- | --- |
| `/c/<token>` | `LINK_CONFIRM`; `ref` = `doi_requests` row; expires with the row (7 days after the mail) | Shop name as text, the consent text verbatim, one button „Anmeldung bestätigen“. Expired or cancelled request: `confirm.expired`; already confirmed or superseded: `confirm.done`; shop offboarding: no more sign-ups | Conditional `sent` → `confirmed`: stores time, encrypted IP and token hash; `applyConsent(subscribed, confirmed_opt_in)`; `customers.attachCapture`; other open requests of the address turn `superseded`. Idempotent; never subscribes a person who unsubscribed, was suppressed or erased after the request (TRU-011). Answer: the page `confirm.done` | P1 | 15 4.3 |
| `/u/<token>` | `LINK_UNSUBSCRIBE`; `ref` = `outbound_messages` row; no expiry | The shop and one button „Abmelden“ | From the page, or the one-click request of RFC 8058 (body `List-Unsubscribe=One-Click`, the target of the mail's `List-Unsubscribe` and `List-Unsubscribe-Post` headers): applies `unsubscribed` at once, also during offboarding; no confirming mail. A token whose message is gone answers the unsubscribed page. Answer `200` with `unsubscribe.done` | P2 (first marketing mail, MSG-021) | 15 4.10; 17 |
| `/d/<token>` | `LINK_DATA_REQUEST`; `ref` = `outbound_messages` row (every mail carries one) or `dsr_requests` row (export download); no expiry | Message ref: the options „Meine Daten anfordern · Keine Werbung mehr · Keine persönlichen Empfehlungen mehr · Meine Daten löschen“; `?choice=objection_marketing` (the objection line of 17 7) preselects „Keine Werbung mehr“. Request ref: the export's size and expiry and one download button | Message ref: form field `choice` (`access`, `objection_marketing`, `objection_profiling`, `erasure`) creates the `dsr_requests` row (source `page`), processed per `trust.requests.mode`; `erasure` first shows `data.erase_confirm` and needs a second `POST` with `confirm=yes`, then finishes within an hour. Acts only for the address the mail went to (TRU-043). Request ref: streams the export (JSON Lines with an HTML index and `schema.json`) while it is at most 7 days old and downloaded fewer than 3 times | P1 | 15 4.10 |
| `/d` | None | A form taking one address | Field `address`: mails `data_request_notice` with a `/d/<token>` link (ref: that notice's `outbound_messages` row) when the shop holds data for it. Always the same answer: „Falls wir Daten zu dieser Adresse haben, erhalten Sie eine E-Mail.“ Bucket `link.data_request`: 3 per `email_hash` a day, 10 per `ip_hash` an hour; beyond it the same answer and no mail | P1 | 15 4.10, 8 |
| `/r/<token>` | `LINK_REDIRECT`; `ref` = `links` row; no expiry | `302` to the row's `target_url` plus `utm_source=<sender id>`, `utm_medium=email`, `utm_campaign=<play or campaign key>`; no person or message id. The attribution parameter of 18 is part of the stored target only at click measurement `person`. `Referrer-Policy: no-referrer`; `Cache-Control: no-store`. A valid token whose row is gone: `302` to the storefront's home page. Counting: per person or shared counter (MSG-031); no count for `HEAD`, a listed scanner user agent, or three different links of one message within 5 seconds (MSG-033) | — | P2 | 17 4.9 |
| `/o/<token>` | Stored random token, `discount_codes.offer_token_hash`; valid while the code is | The offer page: value, scope, single use, „nicht kombinierbar“, the deadline as a date and the remaining time rounded down to whole hours; a button to the storefront's discount path for the code (`/discount/<code>` with `redirect` to the offer's target), so Shopify applies the code. Expired or redeemed: says so, applies nothing, links to the shop | — | P2 | 16 4.11 |
| `/m/<key>` | Content hash of the image | The image bytes with `Cache-Control: public, max-age=31536000, immutable`; no cookie; IP address and user agent not logged. Class `brand` served until the purge; `product` until 24 months after the last referencing mail, then `404` | — | P1 | 17 4.9 |

`utm_source` is the constant `<sender id>` of 17 4.5, the product name in lower case.

**Internal route.** `GET http://edge.internal:8080/internal/tls/allow?domain=<host>` (`host` accepted as an alias): Caddy's on-demand TLS ask before issuing a certificate for a merchant link host. Private network only; Caddy answers every public `/internal/*` request with `404`. Answer `200` for a host with a `link_hosts` row, else `404`. P2; owner 17, ingress 40.

## 5. Webhook intake

### `POST https://api.{{domain}}/webhooks/shopify`

One endpoint for every topic; classic HTTPS webhooks declared in `shopify.app.toml` (B23). Owner [`10-shopify-app.md`](./10-shopify-app.md) 4.4 and 4.5. P0.

| Step | Rule |
| --- | --- |
| Verify | HMAC-SHA256 over the raw body against `X-Shopify-Hmac-Sha256`, in constant time, with the current and previous secret (24 hours after a rotation) of the shop's own app record only (AUT-067; the shop is looked up first). Failure: `401 webhook_signature_invalid`, nothing stored; bucket `webhook.invalid` (`ip_hash`, 20 invalid signatures per minute → `429` for 10 minutes and an alert) |
| Size | At most 5 MB, enforced at the ingress (`413`) |
| Shop | `X-Shopify-Shop-Domain`, looked up inside `db.asPlatform('shopify_webhook_intake')`; an unknown shop is answered `200` and logged |
| Store | Insert into `webhook_inbox` with topic, webhook id, `X-Shopify-Triggered-At` and API version, and enqueue `shopify.webhook.process` in the same transaction. `X-Shopify-Webhook-Id` deduplicates; a repeat is answered `200` and changes nothing. Hints for one resource coalesce (singleton key, 5 seconds) |
| Answer | `200` with an empty body within 1 second at p99; the handler's own timeout is 3 seconds. Database unreachable: `503`, so Shopify retries (SHP-021) |
| Process | `shopify.webhook.process` routes by topic and never calls Shopify; rows end `processed`, `ignored` (unknown topic) or, after 5 failed attempts, `failed` (dead letters). Payload-applied topics are terminal or compared by `X-Shopify-Triggered-At`; handlers compare state, so an echo of our own write changes nothing |

| Topic | Phase | Stored payload | Triggers |
| --- | --- | --- | --- |
| `customers/data_request` (compliance) | P0 | Full | `trust.dsr.process`: an access request, the person's export built at once, the merchant notified to hand it over |
| `customers/redact` (compliance) | P0 | Full | `trust.erasePerson` at once (trigger `shopify`) |
| `shop/redact` (compliance) | P0 | Full | The purge order (SHP-054; `shop.purge`, 15 4.14); arrives 48 hours after the uninstall |
| `app/uninstalled` | P0 | Full | `shop.offboard` in the `priority` class within 60 seconds (SHP-052); ignored when triggered before the current `installed_at` |
| `app/scopes_update` | P0 | Full | Store the granted scopes; release `blocked` work |
| `shop/update` | P0 | None | Re-read the shop's fields; re-evaluate `country_not_served` |
| `app_subscriptions/update` | P1 | Full | `billing.subscription.sync` (22 4.6) |
| `app_subscriptions/approaching_capped_amount` | P1 | Full | A sync; `billing.subscription_mismatch` when our top-up spend differs |
| `bulk_operations/finish` | P1 | Full | Wake the import's poll (10 4.6) |
| `products/create`, `products/update`, `products/delete` | P1 | `id`, `updated_at` | `catalog.product.sync` |
| `collections/create`, `collections/update`, `collections/delete` | P1 | `id`, `updated_at` | `catalog.collection.sync`; membership changes of automated collections have no topic and stay with the reconcile |
| `inventory_levels/update` | P1 | Full (no personal data) | Find the item's product in the mirror, then `catalog.product.sync` |
| `orders/create`, `orders/updated`, `orders/paid`, `orders/cancelled` | P1 | `id`, `updated_at` | `customers.order.sync` |
| `customers/create`, `customers/update` | P2 | `id`, `updated_at` | `customers.customer.sync` |
| `customers_email_marketing_consent/update` | P2 | `customer_id` | `customers.customer.sync`, which reads the consent and calls `trust.applyConsent` |
| `customers/delete` | P2 | `id` | The merge check of CUS-010, else `trust.erasePerson` (trigger `shopify`; nothing goes back to Shopify) |

Product, collection, order and customer topics are subscribed with `include_fields` limited to ids and timestamps (SHP-022). More than 20 Shopify-started erasures per shop and hour raise `shopify.erasure_burst` and are still processed.

### `POST https://api.{{domain}}/webhooks/mail/<provider>`

`<provider>`: `scaleway`, `lettermint`, `ahasend`; `fake` outside production. Owner [`17-messaging.md`](./17-messaging.md) 4.10. P1.

| Step | Rule |
| --- | --- |
| Verify | The adapter's signature check with `MAIL_WEBHOOK_SECRET_<PROVIDER>`; a signed timestamp older than 5 minutes is refused: `401 webhook_signature_invalid`; bucket `webhook.invalid` as above |
| Store | Insert into `webhook_inbox` with key `<provider>:<event id>` (a body hash when the provider sends no id); a repeat changes nothing; enqueue `mail.event.process` |
| Answer | `200`; database unreachable: `503` |
| Match | By the message id we echo to the provider, else the provider message id, never by address; an unmatched event is kept 30 days and counted |

| Normalised event | On `outbound_messages` | Further effect |
| --- | --- | --- |
| `accepted` | The provider's acceptance, when reported by webhook | — |
| `delivered` | `delivered_at`; status `delivered` | — |
| `deferred` | `first_deferred_at` | Counter per mailbox group |
| `bounced`, class `hard` | `bounced_at`; status `bounced` | Suppress, reason `hard_bounce`; event `mail.message.bounced` |
| `bounced`, class `soft` | The same | The third within 30 days on different days: suppress 90 days, reason `soft_bounce_repeated` |
| `bounced`, class `policy` | The same | No suppression; feeds the pause rules (17 4.11) |
| `complained` | `complained_at` | Suppress for good, reason `complaint`; event `mail.message.complained`, on which 15 withdraws the consent |
| `unsubscribed` (a provider-hosted link that cannot be switched off) | — | `trust.applyConsent`, source `provider` |
| `suppressed` (the provider's own list) | Status `failed` | Suppress for marketing, reason `provider_block` |
| `failed` | Status `failed` | — |
| `inbound` [P2] | — | A message to a sending domain: `mail.inbound.forward` re-wraps it for the identity's reply address under the forwarding rules of 17 4.13 (aligned SPF or DKIM, no spam or virus verdict, attachments removed, sent from `fwd.notify.{{domain}}`), at most 50 a day per shop, and nulls the stored payload once the forward is accepted (17 4.13); a probe to `probe.{{link_domain}}`: the loopback check of the sending-domain wizard (17 4.4 step 10) |

Status ladder: `queued` < `sending` < `accepted` < `delivered` < `bounced`; `refused`, `failed`, `uncertain` and `cancelled` are final. Silence for 24 hours after accepted mails raises `mail.webhook_silent`.

## 6. Merchant app routes

Host `app.{{domain}}`, process `admin` (React Router 7); the same routes render embedded in the Shopify admin and, from P2, in the standalone shell. Screens and where options sit: [`19-admin-app.md`](./19-admin-app.md) 7.2 and 7.4; URL state: 19 4.4; permission matrix: 19 4.6.

- Reads are loaders (`GET`). Writes are actions of the same route: `POST` with the field `intent` and its fields. An action answers what the screen needs, or the error envelope. A job-backed action answers `{ "job_id" }`, and the screen polls `GET /app/api/jobs/:id`.
- Every action checks in order: the principal (section 1); the module flag (`404 not_found` when off); the permission (`403 forbidden`); step-up for a `sensitive` key (S) older than 12 hours (`403 stepup_required`); the entitlement (`403 not_entitled`); then the module's own rules. A support view (`ops.{{domain}}/support/app/*`) offers no control for an act that AUT-023 refuses.
- Every action that saves a form over a stored row sends the `updated_at` its loader returned (or the row's `version` or `rev` where it has one) as `expected`; the action updates only where it still matches, in the same transaction, and otherwise answers `409 conflict` with the current row. A row with its own code keeps it (`brain_conflict`, `version_conflict`, `step_changed`). State changes guarded by their own state check (approve, skip, pause, publish) are exempt.
- A loader that shows one person's stored data writes `data.personal.read`, at most once per actor, subject and hour (21, 41).
- Workspaces (W) open in `<s-app-window>` embedded and as a full page standalone.
- An intent or permission marked † is defined in this chapter (section 22), because the owner chapter names only the behaviour.

| Route (below `app.{{domain}}`) | Screen | Phase | Read permission; entitlement | Loader data | Actions: `intent` (permission) | Owner |
| --- | --- | --- | --- | --- | --- | --- |
| `/app` | Home · Übersicht | P1 | `home.screen.view` | Set-up progress; status line (advisor `live`, `paused` or `test`, plan, trial days left); attention items (`notifications`, shop-scoped `alerts`); figure tiles (P1: conversations, share with a recommendation, carts started, open handovers, allowance used; P2: drafts waiting, mails sent, attributed revenue by tier); weekly insights; banners of `security.incident` and `platform.incident` | `acknowledge_notice`† (the „Gelesen“ of a `security.incident` banner; any member) | 19, 18 |
| `/app/setup` | Set-up · Einrichtung (a page, not a workspace; 20 7.1) | P1 | Any member; a viewer reads only | Onboarding state and steps with their checks; detected facts (storefront scan, policies, imprint); pack proposal; test-link state (`widget.testBootstrapSeen`, `proof.testOrdersSince`); `onboarding.goLiveCheck` | `continue`, `skip`, `correct_detection`, `choose_pack`, `mint_test_link`, `recheck`, `answer_automation`, `notify_owner`, `hide_checklist` (also posted from Home), `request_go_live` (permissions of the acting module) | 20 |
| `/app/setup/outreach` | Outreach set-up · Einrichtung Mailversand | P2 | Any member | The sending-domain wizard's state, shared with `/app/settings/sending`; sender identity; first play | `continue`, `recheck`; the wizard's intents of `/app/settings/sending` | 20, 17 |
| `/app/desk` | Desk · Eingang | P2 | `outreach.desk.view`; `desk.enabled` | Desk items grouped Now, This week, Later (play, customer, reason, age, expiry, verdict); view counts; `not_configured` while the sending domain or a confirmation is missing | `check_now`, `bulk_skip`, `bulk_snooze`, `bulk_assign`, `bulk_regenerate` (`outreach.desk.decide`) | 16 |
| `/app/desk/review` (W) | Desk review · Prüfen | P2 | `outreach.desk.view`; `desk.enabled` | Queue; draft (subject, rendered preview, editor); reason with evidence; checks with one fix each; products with price and availability; offer; customer card; the next item prefetched | `lock`, `approve`, `schedule`, `withdraw`, `skip`, `snooze`, `reopen`, `regenerate`, `edit`, `fix`, `assign`, `send_test` (`outreach.desk.decide`) | 16 |
| `/app/desk/compose` (W) | Mail composer · Persönliche Mail | P2 | `outreach.desk.view`; `desk.enabled` | The customer (`customer`), gate state, products | `create` (`outreach.desk.decide`); the draft then takes the review intents | 16 |
| `/app/desk/plays` | Plays · Anlässe | P2 | `outreach.desk.view` | Plays with state, thresholds, control share and entitlement per play | `switch`, `update` (`outreach.plays.configure`; `desk.play.<play_key>`; an offer above 0 % needs `desk.offers`) | 16 |
| `/app/customers?view=leads` | Sign-ups · Erfasste Kontakte | P1 | `customers.list.view`; no entitlement (Shopify requirement 5.1.5, every plan) | The captured addresses (`customers` rows without a Shopify id): address (masked without `customers.contact.view`), consent state, first seen, linked conversation; in P1 the only view of `/app/customers` that answers; from P2 the `leads` view of the row below | — | 19, 14 |
| `/app/customers` | Customers · Kunden | P2 | `customers.list.view`; `customers.list` (not for the view `leads`) | Summary line (customers, advised, with consent, with open items); rows with name, e-mail (masked without `customers.contact.view`), last activity, orders and revenue, badges; `not_configured` during the first import (`sync_runs`) | `activate` (owner or admin, `platform.settings.edit`) | 14 |
| `/app/customers/:id` | Customer · Kunde | P2 | `customers.list.view` | Header with badges; tabs `overview`, `orders`, `conversations`, `messages`, `consent` (state, level, source, date, text version, ledger timeline); a tombstone page for an erased person | `regenerate_profile` (`platform.health.repair`†), `merge_with` (`customers.merge.decide`), `ask` [P3] (`customers.person.ask`); `record_optout`† with a reason (`trust.consent.record`), `lift_suppression`† (a bounce suppression, with a reason; `trust.consent.record`), `download_evidence`† (PDF; `trust.legal.view`), `export_person`† (`customers.person.export` S), `erase_person`† (`customers.person.erase` S); `rate`† a sent personal mail (18 4.15; `outreach.desk.decide`); "write personally" opens `/app/desk/compose` | 14, 15, 18 |
| `/app/customers/merges` | Merge candidates · Dubletten | P2 | `customers.list.view` | Pairs that may be one person, with the evidence | `merge`, `keep_apart` (`customers.merge.decide`) | 14 |
| `/app/customers/xray` | Customer X-ray · Kundenanalyse | P2 | `customers.list.view`; never `not_entitled` | One section per measurement with chart and sentence | `recompute` (once per 24 hours, else `xray_recently_computed`; `platform.health.repair`†), `download_pdf` | 14 |
| `/app/conversations` | Conversations · Gespräche | P1 | `advisor.conversations.view` | Rows: start, turns, language, outcome, assessment, one-line summary, proof level; no names | — | 11 |
| `/app/conversations/:id` | Conversation · Gespräch | P1 | `advisor.conversations.view` | Transcript (turns with time, cards as shown, tool steps collapsed); analysis; need profile; outcome; shopper feedback; Proof panel (attributed orders, recommendations with outcome, AI cost, ratings) | `rate` (`1` or `-1`; `-1` with `reason`: `wrong_fact`, `wrong_product`, `missed_question`, `tone`, `too_long`, `policy`, `other`; `advisor.conversations.annotate`); „Antwort verbessern“ opens `/app/brain/edit` prefilled | 11, 18 |
| `/app/conversations/handovers` | Handovers · Übergaben | P1 | `advisor.conversations.view` | Open and done handovers | `resolve`† (`advisor.handovers.resolve`) | 11 |
| `/app/brain` | Brain · Beratungswissen | P1 | `brain.items.view` | Banner (unpublished changes, published version); items by kind with counts; gaps; open questions; last rehearsal | `accept`, `reject`, `accept_section`, `save`, `create`, `delete`, `add_text`, `test` (`brain.items.edit`); `publish` (`brain.versions.publish`; dialog with change summary and the deterministic checks) | 13 |
| `/app/brain/edit` (W) | Brain editor · Bearbeiten | P1 | `brain.items.view` | Item tree with search; item form; test panel (question, answer, items used); difference to the published version | As `/app/brain`; `upload` [P3] posts the file to `POST /app/api/brain/sources` | 13 |
| `/app/brain/try` | Try it · Ausprobieren | P1 | `brain.items.view` | A chat against the draft in test mode, streamed by `POST /app/api/try/turns` | Correcting an answer opens `/app/brain/edit` prefilled | 11, 13 |
| `/app/brain/interview` | Interview · Einarbeitung | P1 | `brain.items.view` | Interview sessions and answers | `start`, `answer`, `skip`, `finish` (`brain.items.edit`) | 13 |
| `/app/brain/rehearsal` | Rehearsal · Probeberatung | P1 | `brain.items.view` | Rehearsal runs with conversations, flags and score; progress through `GET /app/api/jobs/:id` | `start`, `replay` (`brain.rehearsal.run`; allowance `rehearsal_conversations`); `verdict`, `correct`, `confirm_question` (`brain.items.edit`); `sign_off` (`brain.versions.publish`) | 13 |
| `/app/brain/versions` | Versions · Versionen | P1 | `brain.items.view` | Published versions with author and note; a comparison (`version`, `compare`) | `rollback` (`brain.versions.publish`) | 13 |
| `/app/brain/catalog` | Catalog · Katalog | P1 | `brain.items.view` | Sync state per resource, counts, excluded products | `resync` (`platform.health.repair`); `exclude`, `include`, `set_successor` [P3], `mark_setup` [P3] (`brain.versions.publish`) | 13 |
| `/app/brain/questions` | Open questions · Offene Fragen | P3 | `brain.items.view` | The answer queue | `answer`, `dismiss`, `restore` (`brain.items.edit`); `publish`, `unpublish` (`brain.versions.publish`) | 13 |
| `/app/brain/suggestions` | Suggestions · Verbesserungen | P3 | `brain.items.view`; `brain.suggestions` | Improvement suggestions with the number each rests on | `accept`, `dismiss` (`brain.items.edit`†) | 18 |
| `/app/brain/finders` | Guided selling · Produktfinder | P3 | `brain.items.view` | Question flows per category with check errors | `create`, `update`, `switch` (`brain.items.edit`; switching on asks `advisor.finders` and the limit `guided_selling_flows`) | 13 |
| `/app/campaigns` · `/app/campaigns/:id` | Campaigns · Kampagnen | P3 | `outreach.campaigns.view`; `campaigns.enabled` | List by `status`; detail: audience rule with funnel, brief, offer, schedule, results | `create`, `update`, `preview`, `samples` (`outreach.campaigns.edit`); `start` (confirms recipient count and allowance use), `pause`, `resume`, `end` (`outreach.campaigns.run`) | 16 |
| `/app/proof` | Proof · Wirkung | P1 | `proof.figures.view` | Headline figure, cost, pay-back, the running test's verdict in words, one trend chart; from P2 customers and outreach; each figure with its definition | `annotate` (`proof.tests.manage`); `window`, `margin` (`proof.attribution.window_days`, `proof.gross_margin`; `platform.settings.edit`) | 18 |
| `/app/proof/orders` | Attributed orders · Zugeordnete Bestellungen | P1 | `proof.figures.view` | Orders with tier, path and credited net; unresolved markers by reason | — | 18 |
| `/app/proof/tests` · `/app/proof/tests/:id` | Tests | P2 | `proof.figures.view` | Tests with state, verdict and the expected time to a verdict | `plan`, `start`, `stop` (`proof.tests.manage`; starting asks `proof.tests`) | 18 |
| `/app/proof/reports` | Reports · Berichte | P2 | `proof.figures.view`; `proof.reports` | Monthly reports (`report`) | `download` (the PDF, made at the first download) | 18 |
| `/app/trust` | Trust · Recht & Sicherheit | P1 | `trust.legal.view` | Checklist: obligation, state, the gate it keeps closed | `attest`† of the kinds without a page of their own: `privacy_notice` (P1), `evidence_import`, `outreach_master`, `dpia` (P2), `email_tool_klaviyo`, `soft_opt_in` (P3); who may: 15 4.15 (`trust.texts.attest` S, owner where 15 says owner) | 15 |
| `/app/trust/agreement` | Agreement · Auftragsverarbeitung | P1 | `trust.legal.view` | Agreement version, acceptance, PDF, sub-processors; the accepted terms version and a newer one waiting for acceptance (31 4.13); an announced agreement version or sub-processor change with its `effective_on`, summary and objection; the pooling clause and, with it, the standing-holdout offer | `accept`† (`trust.agreement.accept` S; an admin with the authority confirmation; takes the current terms and the current agreement in one act, or a newer terms version alone; `trust.terms.accepted`, `trust.agreement.accepted`; TRU-062); `object`† (the same; only while an announced change has not taken effect; an optional note of at most 1,000 characters; sets `processing_agreements.objected_at`, writes `trust.agreement.objected`, raises `trust.agreement_objected`; TRU-071) and `withdraw_objection`† (the same; clears it; `trust.agreement.objection_withdrawn`); `pooling` (`proof.pooling.decide`; without the accepted clause `409 pooling_agreement_missing`); `holdout` (0, 5 or 10 %; `proof.tests.manage`) | 15, 18 |
| `/app/trust/texts` | Legal texts · Rechtstexte | P1 | `trust.legal.view` | Surface × country × language with version, state, attestation and the difference to the platform default | `attest`† („Bestätigen“), `edit_description`† („Beschreibung bearbeiten“), `revoke_attestation`† (all `trust.texts.attest` S) | 15 |
| `/app/trust/ai` | AI notice · KI-Hinweis | P1 | `trust.legal.view` | What shoppers are told about the AI; read only | — | 15, 41 |
| `/app/trust/requests` | Data requests · Datenanfragen | P1 | `trust.legal.view` | Data requests with deadline, kind, source, state | `build_export`† („Export erstellen“), `close`† („Als erledigt markieren“), `record_request`† („Anfrage erfassen“, with the identity check) (`trust.requests.process`); `erase`† („Löschen“; `customers.person.erase` S) | 15 |
| `/app/trust/retention` | Retention · Aufbewahrung | P1 | `trust.legal.view` | One row per retention class with window and anchor; the number of rows a shorter window deletes | `save`† (`trust.retention.edit`; `0` disables a step) | 15 |
| `/app/trust/audit` | Audit log · Protokoll | P1 | `platform.audit.view` | The shop's audit log filtered by `actor`, `event`, `range`; support actions as "Support" | — | 21 |
| `/app/trust/data` | Shop data · Shop-Daten | P1 | `trust.legal.view` | Export state; what happens after an uninstall (15 4.14); a Data Act switch with notice time, transition end and retrieval period (41 4.17) | `export_shop`† („Alle Daten exportieren“; `trust.shop.export` S); `announce_switch` („Anbieterwechsel ankündigen“, with a transition end at most 30 days ahead) and `withdraw_switch` („Wechsel zurücknehmen“, only before the transition end) (both `trust.shop.export` S, owner only) | 15, 41 |
| `/app/settings` | Settings · Einstellungen | P1 | `platform.settings.view` | Index of the settings pages | — | 19 |
| `/app/settings/general` | General · Allgemein | P1 | `platform.settings.view` | Shop name, time zone and currency (from Shopify), advisor languages, show test data (the member's own, through `POST /app/api/preferences`) | `save`† (`platform.settings.edit`) | 19 |
| `/app/settings/brand` | Brand · Marke | P1 | `platform.settings.view` | Logo, colours, signature, form of address, price note; brand tokens with their sources | `save`† (`platform.settings.edit`); `request_probe`† („Erneut auslesen“: the next test bootstrap carries `brand_probe: true`; `platform.settings.edit`) | 17, 02 |
| `/app/settings/advisor` | Advisor · Berater | P1 | `platform.settings.view` | `advisor.state`, persona, greeting, starters, widget look and position, `widget.templates_excluded`, handover channel, capture asks | `set_state`† (`live` or `paused`; `advisor.widget.pause`; `live` runs `onboarding.goLiveCheck`, else `409 go_live_blocked`); `save`† (`platform.settings.edit`) | 11, 12 |
| `/app/settings/team` | Team | P1 | `platform.settings.view` | Members with role and state; `auth.staff_default_role`; invitations [P2] | `change_role`†, `suspend`†, `reactivate`†, `remove`† (invited accounts; staff leave through Shopify), `set_default_role`†, `invite`† [P2], `revoke_invitation`† [P2], `reset_access`† [P2] (all `platform.team.manage` S; an admin grants neither `owner` nor `admin`) | 21 |
| `/app/settings/notifications` | Notifications · Benachrichtigungen | P1 | Any member | The member's mail types, colour scheme and shortcuts; the shop's digest time and weekdays | The member's own choices through `POST /app/api/preferences`; `save`† for `notifications.digest_time` and `notifications.digest_weekdays` (`platform.settings.edit`) | 19 |
| `/app/settings/sending` | Sending · Versand | P2 | `platform.settings.view` | Sending domain with records expected and found and the DNS host's steps; sender identities; link host; quiet hours; frequency cap; warm-up stage and pauses | `create_domain`†, `check_now`†, `send_handoff`† (`dns_handoff` to the IT contact), `save_identity`†, `set_default_identity`†, `archive_identity`†, `send_test`†, `lift_pause`† (MSG-052; a second pause within 30 days only by an operator, a pause with reason `operator` only by an `operator_admin`), `remove_domain`†, `save`† (`mail.send_window`, frequency cap, `mail.link_allowed_hosts`, `mail.reply_to`, `mail.design`) (all `mail.sending.manage` S) | 17 |
| `/app/settings/integrations` | Integrations · Integrationen | P3 | `platform.settings.view` | Route to the e-mail tool (Shopify tags and Flow; Klaviyo); API keys (name, scopes, last use, expiry; never the secret); webhook endpoints with recent deliveries | `switch_route`†, `connect_klaviyo`†, `disconnect_klaviyo`†, `create_api_key`† (the key shown once), `revoke_api_key`†, `create_endpoint`† (the signing secret shown once), `update_endpoint`†, `delete_endpoint`† (all `platform.integrations.manage` S) | 16, 21, section 10 |
| `/app/health` | Health · Systemstatus | P1 | `platform.health.view` | One card per check: state, since, the owner module's message, action (P1: Shopify connection, catalog sync, widget on the live theme, AI route; P2: customer import, sending domain, bounce and complaint rate, write-backs to Shopify) | `recheck`† (`platform.health.repair`) | 19 |
| `/app/plan` | Plan and usage · Tarif & Verbrauch | P1 | `billing.plan.view` | `billing.getPlanScreen`: plan card, allowance bars, top-ups and cap, AI cost of the period, plan comparison, offers | `choose_plan`, `accept_offer`, `cancel_scheduled_change`, `start_now` [P3], `book_setup_service` [P3] (`billing.plan.change` S); `top_up`, `set_auto_topup` [P3] (`billing.topup.approve` S). Standalone: a link to the embedded app | 22 |
| `/app/plan/confirm` | Shopify's return after a charge | P1 | `billing.plan.view` | Query `charge_id`: `billing.subscription.sync`, the result (`ACTIVE` or `DECLINED`), back to `/app/plan` | — | 22 |
| `/app/account` | My account · Mein Konto | P2 | The own account; standalone only | The address; passkeys, second factor, recovery codes, sessions | Adding a factor through `/auth/api/*`; `remove_passkey`†, `remove_totp`†, `new_recovery_codes`†, `revoke_session`†, `sign_out_everywhere`†, `change_email`† (AUT-070) (own account; step-up); `leave_shop`† (an invited account leaves the active shop; never its last active owner: `409 last_owner`) | 21 |
| `GET /app/api/jobs/:id` | Resource | P1 | A member of the job's shop | `{ id, kind, state (queued, running, done, failed), progress? { done, total }, error_code?, result? }` | — | 19 |
| `GET /app/api/downloads/<token>` | Resource: every in-app download (report, X-ray and evidence PDFs, exports, the audit export) | P1 | The signed-in actor the token names | Token of purpose `DOWNLOAD`, at most 15 minutes (21 4.7); streams the object through `admin` with `Content-Disposition: attachment` and `Cache-Control: no-store`, never a pre-signed storage URL; an expired token, another actor or a missing object: `404 not_found`; audited as `data.personal.read` when the object holds personal data | — | 21 |
| `POST /app/api/support-requests` | Resource: help panel, set-up | P1 | Any member | Request: `category` (`setup`, `advisor`, `brain`, `mail`, `billing`, `account`, `privacy`, `security`, `accessibility`, `defect`, `other`), `subject` (at most 200 characters), `body` (at most 4,000; no attachments), `channel` (`form`, `setup`), `route`, `step_key?`, `last_request_id?`, `app_version`. The server adds shop, member, UI language and support level, redacts the body (DOC-042), sets `due_at`, enqueues `platform.support.forward`. Response `201 { "reference": "S-<number>", "due_at" }` | Bucket `support.request` (shop, 10 per hour) → `429`, the form says so | 31 4.16 |
| `POST /app/api/preferences` | Resource | P1 | The member's own | `color_scheme?` (`system`, `light`, `dark`), `shortcuts_enabled?`, `mail_types_off?` (a mandatory type → `422`), `show_test_data?`; `204` | — | 19 |
| `POST /app/api/vitals` | Resource | P1 | Any member; no actor stored | `route_id`, `shell` (`embedded`, `standalone`), `metric` (a Web Vitals name), `value`; recorded as OpenTelemetry histograms; `204` | — | 19 |
| `POST /app/api/ai-literacy`† | Resource: set-up step 1; the dialog before a member's first approval, attestation or publication | P1 | Any member, for themselves | `material_version`; writes the attestation `ai_literacy` (TRU-067, ONB-015); `204` | — | 15 |
| `POST /app/api/try/turns`† · `POST /app/api/try/turns/:turnId/stop`† | Resource of `/app/brain/try` | P1 | `brain.items.edit` | The widget turn body without `client`, plus `brain` (`draft`, `published`); answered with the stream of section 2, and stopped as in section 2; an `is_test` conversation under budget key `test`; contact and hand-over cards submit test rows and send nothing (11 4.15). Errors as on the widget route, plus `ai_budget_exhausted` | — | 11 |
| `POST /app/api/brain/sources`† | Resource of `/app/brain/edit` (`upload`) | P3 | `brain.items.edit` | `multipart/form-data` with one file: PDF, PNG or JPEG by content sniffing, at most 20 MB and 50 pages (BRN-030); streamed in chunks under the shop's data key and stored with SSE-C (13 8), read by role `ocr`, deleted once its text is stored. Response `202 { "source_id", "job_id" }`; errors `source_too_large`, `source_unreadable` | The ingress allows 25 MB on this route only | 13 |
| `POST /app/api/support-access`† | Resource: help panel | P1 | `platform.support_access.grant` S (owner) | `action`: `grant` (`support.access_until` = now + 7 days) or `end` (now); `204` | — | 21 |
| `GET /app/api/blocks/customer/:id` · `GET /app/api/blocks/order/:id` | Resource: Shopify admin blocks | P3 | Shopify ID token; the viewer's permissions | `:id` is the numeric Shopify id. Customer: lifecycle stage, value tier, consent state, last conversation with outcome, open Desk items, a link into the app. Order: attribution tier and path. At most 64 KB, no promotion (ADM-052) | — | 19 7.6 |
| `GET /setup/dns/<token>` | Token page for the merchant's IT contact | P2 | Random token, stored hashed (`sending_domains.handoff_token_hash`), 30 days | The DNS records as text with the DNS host's steps | — | 17 4.4 |
| `GET /setup/reply/<token>` · `POST` | Token page for a reply address | P2 | Random token, stored hashed (`sender_identities.reply_token_hash`), 7 days (`reply_expires_at`); the confirming `POST` clears the hash | `GET` shows the address and one button | `POST` confirms the reply address (`reply_confirmed_at`, MSG-017) | 17 |

An invalid or expired token on `/setup/*` answers the page `link_invalid` with status 410 and counts against `link.invalid`.

Error codes by area, in addition to the screen codes `forbidden`, `stepup_required`, `not_entitled`, `not_found`, `conflict` and `validation_failed`:

| Area | Codes |
| --- | --- |
| Set-up | `go_live_blocked` (409, `details.missing`), `step_locked` (409), `step_changed` (409), `owner_required` (403) |
| Brain and catalog | `brain_check_failed`, `brain_conflict`, `rehearsal_running`, `answer_duplicate`, `answer_personal_data`, `flow_invalid`, `source_unreadable`, `source_too_large`, `catalog_sync_running`, `pack_not_available`, `allowance_reached` |
| Customers | `module_not_active`, `scope_missing`, `merge_not_allowed`, `erased`, `xray_recently_computed`, `profile_rejected`, `ask_limit_reached`, `profiling_objected` |
| Desk, plays, campaigns | `play_not_available`, `play_not_ready`, `already_decided`, `check_failed`, `gate_refused`, `regenerate_limit`, `schedule_out_of_range`, `offer_out_of_range`, `audience_invalid`, `campaign_closed`, `allowance_reached`; the mail codes `needs_own_domain`, `sending_domain_not_ready`, `sender_identity_invalid`, `sending_paused`, `warmup_cap_reached`, `outside_send_window`, `recipient_suppressed`, `gate_stale`, `mail_content_changed`, `mail_footer_incomplete`, `mail_header_missing`, `mail_too_large`, `mail_lint_failed`, `link_target_not_allowed`, `provider_rejected`, `mail_outcome_uncertain` |
| Sending settings and templates | `needs_own_domain`, `sending_domain_not_ready`, `sender_identity_invalid`, `version_conflict` (409) |
| Proof | `experiment_running` (409), `experiment_invalid` (422), `pooling_agreement_missing` (409) |
| Trust | `agreement_required`, `consent_text_stale`, `country_not_served`, `gate_error` and the gate codes of 15 4.5 |
| Plan and team | `allowance_reached`, `seat_limit_reached`, `last_owner` (409), `topup_limit_reached`, `topup_cap_exceeded`, `plan_change_pending` (409); `currency_not_supported` (422) |
| Try it | `advisor_unavailable`, `turn_in_progress`, `conversation_limit_reached`, `ai_budget_exhausted`, `ai_output_invalid` |

## 7. Own sign-in routes

Owner [`21-auth.md`](./21-auth.md) 4.3 and 4.4. Hosts `app.{{domain}}` (invited and agency users, P2) and `ops.{{domain}}` (operators, P0); one Better Auth instance per host, each with its own cookie, signing key and WebAuthn relying-party id. Headers: `Referrer-Policy: no-referrer` under `/auth/*`; `Permissions-Policy` with `publickey-credentials-get=(self), publickey-credentials-create=(self)`; the CSRF rule of section 1 on every `POST`. Pages answer identically whether an address is known or not.

| Route | Hosts | Credential | Does | Errors and limits | Phase |
| --- | --- | --- | --- | --- | --- |
| `GET /auth/sign-in` | app, ops | — | The sign-in page: a passkey button (WebAuthn through `/auth/api/*`); on `app` also the e-mail form. Query `next`: a path on the same host, anything else ignored | — | app P2, ops P0 |
| `POST /auth/sign-in` | app | — | E-mail form: `email`, honeypot `website`. Always the page "check your mail"; when the normalised address has an account, a sign-in link to `/auth/link/<token>` (15 minutes, single use) leaves from `notify.{{domain}}`. Operators have no e-mail link | Bucket `auth.link.request` (`email_hash` 3 per 15 minutes and 10 per day; `ip_hash` 10 per 15 minutes): the same page, no mail | P2 |
| `GET /auth/link/<token>` | app | Sign-in link | One button; changes nothing | Expired or used: page `link_invalid` (410) with the e-mail form | P2 |
| `POST /auth/link/<token>` | app | Sign-in link | Opens a session with `assurance = 'email'`, sets `__Host-session` (`SameSite=Lax`), `303` to `/auth/verify`, or to `/auth/enrol` when the user has no factor | As above | P2 |
| `GET /auth/invite/<token>` | app | Invitation | Shows shop, inviter and role | Expired, revoked or accepted: `link_invalid` (410) | P2 |
| `POST /auth/invite/<token>` | app | Invitation | Finds or creates `users` by the normalised address, inserts the membership, opens a session with `assurance = 'email'`, `303` to `/auth/enrol`. An address that already has an account signs in first (`303` to `/auth/sign-in?next=…`) | `409 seat_limit_reached` (`billing.seatAvailable`); `link_invalid` | P2 |
| `GET /auth/email-change/<token>` · `POST` | app, ops | Address-change link: 24 hours, single use, mailed to the new address (`email_change`, AUT-070) | `GET` one button; `POST` sets `email`, `email_hash` and `email_verified`, sends the security notice to the old address and writes `auth.account.email_changed` | Expired or used, or the address taken meanwhile: `link_invalid` (410) | P2 |
| `GET /auth/enrol/<token>`† · `POST` | app, ops | Enrolment link: after a reset (AUT-019) 24 hours, mailed; an operator's from `pnpm ops:operator-create` or the ops screen `/operators`, 30 minutes, printed | `GET` one button; `POST` opens an enrolment session and leads to `/auth/enrol` | `link_invalid` (410) | app P2, ops P0 |
| `GET /auth/enrol` | app, ops | Session with `assurance = 'email'` or an enrolment session | Registers factors through `/auth/api/*`: a passkey (user verification required, discoverable, attestation `none`, at most 10 per user) and TOTP (6 digits, 30 seconds, one step of tolerance, each step accepted once); operators need both; shows 10 recovery codes once; then `assurance = 'strong'` and a redirect to `/app` (ops: `/tenants`) | — | app P2, ops P0 |
| `GET /auth/verify` | app, ops | Session with `assurance = 'email'`; on ops the passkey session before its TOTP | The second step: a passkey assertion, a TOTP code or a recovery code through `/auth/api/*`; success sets `strong` and redirects | Bucket `auth.factor.fail` (user + factor: 5 failures per 15 minutes, then that factor waits 15 minutes; `ip_hash`: 10 per 10 minutes → `429`) | app P2, ops P0 |
| `GET /auth/shops` · `POST` | app | Own session | Lists the user's active memberships (`db.asPlatform('auth.memberships_of_user')`); `POST` with `shop_id` sets `active_shop_id`, `303` to `/app`. Without any membership: page `auth.no_shop` | `403 forbidden` for a shop without membership | P3 |
| `POST /auth/sign-out` | app, ops | Own session | Ends the session, clears the cookie, `303` to `/auth/sign-in` | `403 csrf_origin_mismatch` | app P2, ops P0 |
| `GET /auth/export/<token>` | app | `LINK_EXPORT`, 7 days | Shop name, file size and expiry. A dead link (expired, 3 downloads used, revoked at reinstall or purge) offers "send a new link" | — | P1 |
| `POST /auth/export/<token>` | app | `LINK_EXPORT` | `intent=download`: checks token, `exports.status = 'ready'` and `exports.downloads < 3`, then streams the ZIP through `admin` (`Content-Disposition: attachment`; never a pre-signed storage URL). `intent=resend`†: a new link to the `contact_email` of every `owner` membership, else the shop contact address of chapter 10 | `link_invalid`; bucket `export.resend` (shop, 3 per day): the page says so | P1 |
| `/auth/api/*` | app, ops | The library's | Better Auth, pinned to an exact 1.7 release, with `magic-link`, `@better-auth/passkey` and `two-factor`: WebAuthn options and verification, TOTP set-up and verification, recovery codes, step-up. Passwords, social sign-in and the `admin` and `organization` plugins are off. The sign-in mail links to `/auth/link/<token>`, never to a library URL that changes state on `GET` | CSRF rule; `auth.factor.fail` | app P2, ops P0 |

- **Step-up.** A `sensitive` act answers `403 stepup_required` when `strong_at` is older than 12 hours; the client runs a passkey assertion or a TOTP code through `/auth/api/*`, which sets `strong_at`, and repeats the act. Shopify staff carry `assurance: strong` from their session token.
- **Guard pages.** `auth.no_shop` (no membership), `auth.blocked` (suspended membership, status 403).
- **Unused.** The `redirect_urls` entry `https://app.{{domain}}/auth/shopify/callback` of the app configuration stays unused under managed installation (10 4.1).

## 8. Ops console routes

Host `ops.{{domain}}`, process `admin-ops`, reachable only inside the operator VPN through `mon-1` (OPS-013); own components and no third-party script (ADM-045). Owner [`19-admin-app.md`](./19-admin-app.md) 7.5; operator sessions [`21-auth.md`](./21-auth.md) 4.4; sign-in pages: section 7. Cookie `__Host-ops_session` (`SameSite=Strict`); roles `operator` and `operator_admin`.

- Reads are loaders; writes are actions with `intent`. Every write carries `reason`, typed, at least 10 characters (else `422 validation_failed`), and writes an audit entry (ADM-046). A role a write needs beyond `operator` is named.
- `/health` and `/capacity` show the firing `alerts` of their area above their figures.
- Intent names marked † are defined in this chapter; the owner chapter names the action in prose.

| Route | Shows | Actions: `intent` (role) | Owner | Phase |
| --- | --- | --- | --- | --- |
| `/tenants` | Shops with plan, state, install date, last activity, failing checks; search | — | 19 | P1 |
| `/tenants/:shopId` | Installation, plan and usage, health checks, sync runs, flags, recent errors by code, members by role; tab „Einrichtung“ of 20 | `start_support_view`† (role `viewer`; `editor` for a concierge shop whose set-up wizard is not completed, or for any shop by an `operator_admin`; 21 4.4), `set_flag`†, `clear_flag`†, `pause_advisor`†, `rerun_job`† (a job kind for this shop, such as a full `shopify.reconcile.run`), `lift_sending_pause`† (MSG-052; reason `operator` only by `operator_admin`), `impose_sending_pause`† [P2] (`operator_admin`: a pause with reason `operator` and the case reference; notification `platform.restriction` to the owners; MSG-052), `suspend_shop`† and `reinstate_shop`† [P2] (`operator_admin`; status `suspended` and back; notification `platform.restriction`; SHP-059, 10 §5); `create_offer`, `withdraw_offer`, `grant_goodwill`, `link_shop` [P3] (`operator_admin`), `resolve_spike` (22) | 19, 22, 17, 10 | P1 |
| `/support/app/*` | The support view: the merchant app in the standalone shell with the shop name and the banner `auth.support.banner` on every screen (ADM-047); impersonation for 60 minutes (`acting_shop_id`, `acting_reason`, `acting_until`); fields of pii class `contact`, `content`, `behaviour` and `sensitive` masked unless `support.access_until` is in the future (ADM-048); the owners get the `support.view` mail | The impersonated role's actions, none that AUT-023 refuses | 19, 21 | P1 |
| `/health` | Per role: instances, queue depth and oldest job, webhook lag, AI latency and error rate, mail events; links to Grafana | `clear_route`† (re-admit an AI route skipped after a refused key or quota, ADV-009); `confirm_provider_deletion` (closes a `trust.erasure_failing` raised by a provider's `manual` answer once the provider confirmed the deletion in writing; the reason cites the confirmation; 15 4.14) | 19, 11, 15 | P1 |
| `/budgets` | `ai_budgets`: spend against cap per shop and for the platform | `raise`†, `lower`†, `pause`† | 11 4.11 | P1 |
| `/flags` | The flag registry with defaults and per-shop overrides | `set`†, `clear`† (`proof.pooling` refuses without a `cleared` `legal_clearances` row for `pooling.anonymisation`; `brain.rehearsal.score_gate` by `operator_admin`) | 19 | P1 |
| `/dead-letters` | Failed jobs by queue: error code, attempts, shop; ids only (ADM-051) | `retry`†, `discard`†, `retry_code`† (every job of one code) | 19 | P1 |
| `/capacity` | `capacity_limits`: limit, use, headroom, alarm threshold, owner, last check (ADM-049) | `edit_limit`† (limit and threshold), `record_check`† | 19, 40 | P1 |
| `/onboarding` | Shops by set-up step, mode and waiting time | `set_mode`, `record_assist`; `copy_brain` (`operator_admin`: a pilot's Brain from its preview store) | 20 | P1 |
| `/incidents` | `security_incidents`: status, kind, severity, scope per shop | `open`†, `record_containment`†, `notify`† (the affected shops, after a confirmation; where the platform is controller, also the affected persons with `incident_person_notice`, 41 4.11 step 6) | 41 4.11 | P1 |
| `/support` | `support_requests` by `due_at`: reference, shop, category, level, age, state | `record_first_response`†, `create_from_mail`†, `close`† with a resolution (`answered`, `docs_gap`, `defect`, `feature_request`, `duplicate`, `no_reply`) | 31 4.16 | P1 |
| `/requests` | Website demo and contact requests: reference, kind, locale, country, status, age; no personal data | `open_detail`† (the detail behind the reason; writes `data.personal.read` to `platform_audit_log` with target `site_request`, section 19.3), `set_status`† (`new`, `answered`, `closed`, `spam`), `add_note`† (no personal data) | 30 | P1 |
| `/releases` | Panel releases and advisor candidates by ring, their beacon rates, holds, the last deploys | `promote`†, `hold`†, `withdraw`†, `clear_hold`† (all `operator_admin`) | 42 4.13 | P1 |
| `/versions` | Shopify API version and its end date; runtime, Shopify packages, model ids with retirement dates; `platform_deadlines` | `add_deadline`†, `close_deadline`† | 19 | P1 |
| `/audit` | The platform audit log and support views; filters | `export`† (a download; audited) | 19, 21 | P1 |
| `/operators` | Operator accounts | `create`† (a one-time enrolment URL, 30 minutes), `disable`†, `change_email`† [P2] (the confirmation link of AUT-070 to the new address) (all `operator_admin`) | 21 4.4 | P1 |
| `/packs`† | Pack versions per `pack_key` with status and release kind | `release`† as `normal` or `safety` (`operator_admin`); `brain.pack.upgrade` then runs per shop (BRN-052, BRN-053) | 13 4.12 | P1 |
| `/policies`† | Jurisdiction policy versions per country with status | `create_version`† (a `draft` with rules and legal source reference), `review`† (an `operator_admin` other than the creator sets `active` or `inactive`; the replaced version turns `superseded`) (`operator_admin`, TRU-023) | 15 4.7 | P1 |
| `/clearances`† | `legal_clearances` by key and version | `record`† (key, version, status, summary, conditions, document reference; `operator_admin`, SEC-051) | 41 | P1 |

## 9. Public API [P3]

Base `https://api.{{domain}}/v1/`, process `edge`, on from P3 with the flag `auth.api_keys`. Version 1 is read-only: it offers the data of the shop export ([`02-product.md`](./02-product.md) H7) as resources, on every plan, because no entitlement key may gate the export (BIL-010). The contract file is `packages/contracts/openapi/public-v1.json` (OpenAPI 3.1), generated by `pnpm api:openapi`; CI fails when the committed file differs from a fresh generation (DOC-017), and `pnpm api:breaking` compares it with the last release. The path segments `widget`, `site` and `pixel` under `/v1/` are reserved for the surfaces of section 2.

**Keys** ([`21-auth.md`](./21-auth.md) 4.7, AUT-042). Format `shk_<live|test>_<key id, 12 characters>_<secret, 22 characters>`. Created at `/app/settings/integrations` (`platform.integrations.manage`, sensitive); at most 10 active per shop; shown once; stored as SHA-256 of the secret; optional `expires_at`; revocable at once; revoked at uninstall. A key holds a list of scopes chosen at creation, never one its creator lacks. A `live` key reads only rows with `is_test = false`, a `test` key only rows with `is_test = true`. The key is accepted only in the `Authorization` header of a request without `Origin`; a request with `Origin` gets `403 origin_not_allowed`. No CORS headers.

**Rules for every route.** `GET` only. Lists as in section 1, ordered by `id` (creation order), with `cursor`, `limit` and, where the resource has `updated_at`, `updated_since` (RFC 3339). Contact fields (e-mail address, phone, postal address) appear only with the scope `customers.contact.view`. An erased person is never returned. A read of one customer or one conversation writes `data.personal.read` with `surface` `api` (SEC-021; at most one per key, subject and hour). Bucket `api.key`: 120 requests per minute per key, 10 invalid keys per minute per `ip_hash` → `429`. Errors: `401 api_key_invalid`, `403 origin_not_allowed`, `403 forbidden` (scope missing), `404 not_found`, `422 validation_failed`, `429 rate_limited`, `503 service_unavailable`. Budget 300 / 800 ms.

| Scope (a read key of 19 4.6) | Grants |
| --- | --- |
| `brain.items.view` | Brain versions with their items |
| `advisor.conversations.view` | Conversations with messages and labels; recommendations |
| `trust.legal.view` | The consent ledger with its proofs |
| `platform.settings.view` | Settings |
| `platform.audit.view` | The audit log |
| `customers.list.view` | Customers with facts and profiles (contact fields masked); mirrored orders |
| `customers.contact.view` | Adds contact fields to customers |
| `outreach.desk.view` | Play settings, mail templates, drafts, sent messages with events |
| `proof.figures.view` | Attributions, experiments, metrics, reports |

| Resource | Routes | Scope | Content | Export set |
| --- | --- | --- | --- | --- |
| Brain versions | `GET /v1/brain/versions` · `GET /v1/brain/versions/{id}` | `brain.items.view` | Number, status, pack key and version, published at and by, note; the detail adds the items (kind, scope, topic, title, body, fields, locale, origin, status) | P1 |
| Conversations | `GET /v1/conversations` · `GET /v1/conversations/{id}` | `advisor.conversations.view` | Start, language, turns, outcome, assessment, need keys, summary, proof level, `is_test`; the detail adds the messages (role, text and card parts, status, time) and the analysis labels | P1 |
| Recommendations | `GET /v1/recommendations` | `advisor.conversations.view` | Conversation, message, product and variant ids, outcome ladder, need keys, time | P1 |
| Consent ledger | `GET /v1/consent-events` | `trust.legal.view` | The `consent_events` rows: customer id, state, level, source, time, text version and the proofs the export carries (15 4.10) | P1 |
| Settings | `GET /v1/settings` | `platform.settings.view` | Every key of section 14 with its value | P1 |
| Audit log | `GET /v1/audit-log` | `platform.audit.view` | The shop's `audit_log` rows: time, actor kind and id, event, target | P1 |
| Customers | `GET /v1/customers` · `GET /v1/customers/{id}` | `customers.list.view` (contact: `customers.contact.view`) | The customer with consent state, facts, lifecycle stage, value tier and profile | P2 |
| Orders | `GET /v1/orders` · `GET /v1/orders/{id}` | `customers.list.view` | Mirrored orders with lines, refunds, validity and money state | P2 |
| Plays | `GET /v1/plays` | `outreach.desk.view` | The shop's play settings: state, thresholds, control share, offer | P2 |
| Mail templates | `GET /v1/mail-templates` | `outreach.desk.view` | The shop's template versions with design and text slots | P2 |
| Drafts | `GET /v1/drafts` | `outreach.desk.view` | Drafts with play or campaign, state, checks and decision | P2 |
| Messages | `GET /v1/messages` · `GET /v1/messages/{id}` | `outreach.desk.view` | Sent personal mails with status and their `message_events` | P2 |
| Attributions | `GET /v1/attributions` | `proof.figures.view` | Ledger rows: order, tier, path, money state, credited amounts | P2 |
| Experiments | `GET /v1/experiments` · `GET /v1/experiments/{id}` | `proof.figures.view` | Design, arms, state, results with intervals | P2 |
| Metrics | `GET /v1/metrics?keys=&from=&to=&grain=` | `proof.figures.view` | Snapshots of registry keys (18 4.12), `grain` `day` or `month` | P2 |
| Reports | `GET /v1/reports` · `GET /v1/reports/{id}` | `proof.figures.view` | The monthly reports' frozen figures | P2 |

## 10. Outgoing webhooks and Shopify Flow [P3]

From P3, `platform.events.dispatch` delivers the merchant-facing domain events of the outbox (foundation 8.2) to the shop's `webhook_endpoints` and to Shopify Flow. They carry ids and keys only, never personal data. The catalogue is the event set of [`16-outreach.md`](./16-outreach.md) 4.15; section 13 marks these events as exposed. An event whose subject is `is_test` is not delivered.

| Webhook `type` | Flow trigger handle | `data` | Rule |
| --- | --- | --- | --- |
| `advisor.conversation.finished` | `consultation_finished` | `conversation_id`, `customer_id?`, `shopify_customer_id?`, `need_keys[]`, `recommended_product_ids[]` (numeric Shopify ids), `outcome` | — |
| `outreach.signal.detected` | `signal_detected` | `signal_id`, `customer_id`, `shopify_customer_id?`, `play_key` | Not for a held-out run |
| `outreach.message.sent` | `personal_mail_sent` | `message_id`, `customer_id`, `shopify_customer_id?`, `play_key?`, `campaign_id?` | Lets the merchant's own flows pause |
| `outreach.offer.redeemed` | `offer_redeemed` | `discount_code_id`, `customer_id`, `shopify_customer_id?`, `shopify_order_id`, `play_key?`, `campaign_id?` | — |

**Webhook delivery.**

| Part | Contract |
| --- | --- |
| Endpoint | A `webhook_endpoints` row, created at `/app/settings/integrations`: `url` (`https://` only), `events[]` (types above), signing secret (32 random bytes, shown once, stored envelope-encrypted as `secret_enc`, 21 4.9), `status` (`active`, `disabled`). Delivery runs in `worker` through the egress dispatcher, which refuses private addresses (40 4.4); how endpoint hosts enter the egress allow-list is open (Gaps in the chapters: 40) |
| Request | `POST` with `Content-Type: application/json` and the body `{ "id", "type", "version": "v1", "created_at", "shop": { "id", "domain" }, "data" }` |
| Signature | Headers `Webhook-Id` (the event id), `Webhook-Timestamp` (Unix seconds), `Webhook-Signature: v1,<base64 HMAC-SHA-256 of "<Webhook-Id>.<Webhook-Timestamp>.<raw body>" with the endpoint secret>`. A receiver verifies in constant time, refuses a timestamp older than 5 minutes and deduplicates by `Webhook-Id` |
| Retries | Timeout 10 seconds; any `2xx` is success. Otherwise new attempts after 1 minute, 10 minutes, 1 hour, 6 hours and 24 hours; then the delivery is `failed`. One `webhook_deliveries` row per endpoint and event (unique) carries `attempts`, `next_attempt_at`, `last_status_code`, `last_error_code`, `delivered_at` and `status` (`pending` → `delivered` or `failed`); rows are kept 30 days and listed on the integrations page |
| Guarantees | At least once; no order guarantee |
| Versioning | `version` follows the public API (section 1); payloads are generated from the OpenAPI `webhooks` section (31: `webhooks/overview`, `webhooks/events`) |

**Shopify Flow.** One trigger per handle in `extensions/flow/`; its fields are the event's `data` plus the customer reference where present, under Shopify's limit of 50,000 bytes. Each firing is a `shopify_outbox` row of kind `flow.trigger`† [P3] whose `subject_key` is the outbox event id (so two events never collapse into one target state) and whose `target` is `{ "handle", "properties" }`; `shopify.outbox.push` sends it with Shopify's trigger mutation (to verify at build time). The app defines no Flow actions. A breaking change ships a new handle `<handle>_v2`, and the old one fires 12 months more (31 4.9). The Shopify path (Flow triggers and segment tags) stays off until an owner or admin switches it on (`switch_route`), because tags are visible to every app with customer access. The Klaviyo adapter of 16 4.15 (profile properties and the same four events through `integration_outbox`) is an outbound integration, not a route of this chapter.

## 11. Health endpoints

| Route | Roles | Answer | Used by |
| --- | --- | --- | --- |
| `GET /healthz` | Every role: `edge`, `admin`, `admin-ops`, `worker`, `site` | `200 { "status": "ok", "version": "<YYYY.MM.DD-N>" }` while the process runs; no dependency is checked | The load balancer through Caddy's port 8081, forwarded to `edge`, never `/readyz` (OPS-015), so a database outage never takes link hosts offline |
| `GET /readyz` | Every role, on the private interface only; Caddy answers `/readyz` on every public host with `404` | `200 { "status": "ready", "checks": { "<dependency>": "ok" } }`, or `503` with `"status": "not_ready"` and the failing dependency marked `failing`. Dependencies: the role's database pools; for `worker` also the queue listener (`DATABASE_URL_QUEUE`); `site` has none | kamal-proxy before it switches a deploy (wait for `/readyz`, then drain the old container 30 seconds, `edge` 120); the alert on a role failing `/readyz` for 2 minutes (42) |

Maintenance (`pnpm ops:maintenance on`) stops the worker; Caddy answers `app.{{domain}}` and `api.{{domain}}` with `503` and `Retry-After: 300`; link hosts keep working.

Other machine-readable routes:

| Route | Host | Content | Owner |
| --- | --- | --- | --- |
| `GET /.well-known/security.txt` | `www`, `api` | `Contact: mailto:security@{{domain}}`, the policy URL and `Expires`; CI fails 30 days before the expiry (SEC-046, WEB-029) | 41, 30 |
| `POST /a/` | `www` | The site's cookieless counting beacon (`sendBeacon`): `path`, `utm_source`, `utm_medium`, `utm_campaign`, `referrer_origin`; for events also `event` (`install_click`, `demo_click`, `demo_request_sent`, `contact_request_sent`) and `placement` (`header`, `hero`, `pricing_card`, `helper`, `faq`, `final`). Caddy forwards it to Umami (rules of 40 4.3 item 6) and drops requests with `Sec-GPC: 1` or `DNT: 1` | 30 4.11 |
| `GET /site-state.json` | `www` | Build id, commit and the switch values the site was built with; compared hourly with the database, `site.state_mismatch` after 24 hours of difference (WEB-009) | 30 |
| `GET /robots.txt`, `GET /sitemap-index.xml` | `www` | A sitemap per language with `hreflang` alternates, without `noindex` pages (WEB-043); every non-production deployment serves a `robots.txt` that disallows all and sends `X-Robots-Tag: noindex` (WEB-045) | 30 |

## 12. Jobs

Every job the `worker` runs: the registry of foundation 9.3 and the jobs the chapters add. A job name is `<module>.<thing>.<verb>`. This section owns the job contract (queue, payload, trigger, concurrency, key, retries); what a job computes belongs to its owner chapter.

### 12.1 Rules for every job

| Rule | Definition |
| --- | --- |
| Payload | `{ "shop_id", … }` with ids only, never personal data (foundation 8.1). The table lists the members after `shop_id`. A platform job (marked ᴾ) has no `shop_id`; it works through `db.asPlatform(reason)` (audited as `auth.platform_access`) or enqueues one tenant job per shop. Evaluation jobs run under the internal shop. |
| Wrapper | Loads the shop and checks its status. A tenant job whose shop is not `active` (a `switching` shop counts as `active` until its transition end, [`41-privacy-security.md`](./41-privacy-security.md) 4.17) ends as `skipped` without effect, except jobs marked †, which run in every status until the purge has finished (install, offboarding, compliance, data requests, unsubscribes, the cancellation at a Data Act transition end). A `suspended` shop ([`10-shopify-app.md`](./10-shopify-app.md) section 5) also runs `billing.subscription.sync`, `trust.retention.run`, `trust.deadlines.check`, `shopify.outbox.push`, `platform.events.dispatch`, `platform.notification.send`, and `mail.message.send` and `mail.message.reconcile` for the transactional stream, so that export, data requests, erasure, retention, notices and billing sync continue (SHP-059). Tenant work runs in `db.withShop`; start, end, outcome and attempt are recorded. |
| Fairness | The fairness group of every tenant job is the shop id; workers take ready jobs round robin across groups. Unless a row says otherwise, at most 2 jobs of one shop run at once in one queue (chapter 10's rule for `background`, applied to every queue). `singleton per shop`: at most one queued or running job of that name per shop; a further enqueue is dropped. `singleton key k, d`: at most one job per key; enqueues within the delay `d` collapse into one run. |
| Schedules | Per shop, at a minute derived from a hash of the shop id inside the stated window, in the shop's time zone (foundation 8.1). "Nightly" is 01:00–05:00 shop time; "after the reconcile" means on completion of that night's `shopify.reconcile.run`. Platform schedules (ᴾ) run in UTC. |
| Idempotency | Every external effect carries a key derived from the row that owns it (foundation 8.1), reused on every attempt: `msg_<outbound message id>` at mail providers, the `top_ups` id at Shopify billing, the `shopify_outbox` row with its target state. The column names the key; checkpointed jobs resume at their last step. |
| Retries (default) | 3 retries after 1, 5 and 25 minutes. A row that names its own policy replaces the default. |
| Back-office budget | A job of queue `ai` that meets the hard `backoffice` limit ([`11-advisor.md`](./11-advisor.md) 4.11) ends `blocked` and is enqueued again for the next budget day; this is neither an attempt nor a failure. Rehearsals and evaluations spend the `evaluation` budget. |
| Final failure (default) | The job moves to the dead-letter queue, listed in `/dead-letters` with error code, attempts and shop, ids only (ADM-051: retry, discard, retry all of one code), and raises `platform.job_dead` (warning, operator). A row may add a module alert or a state change. |
| Start lag | p95 budgets of [`42-quality.md`](./42-quality.md) 4.15: `shop.install` 10 s; `shopify.webhook.process` and `outreach.message.send` 60 s; `trust.dsr.process` and `mail.event.process` 5 minutes. The oldest ready job of a queue above 10 minutes raises `platform.queue_backlog`. |

### 12.2 Queues

| Queue | Holds | Rule |
| --- | --- | --- |
| `priority` | Install, offboarding, purge, data requests and exports | Own worker slots, never lent to another queue; Shopify calls in call class `priority` ([`10-shopify-app.md`](./10-shopify-app.md) 4.4) |
| `intake` | Processing of received webhooks, the resource handlers they enqueue, and the dispatch of domain events | Shopify handlers finish within 3 s ([`10-shopify-app.md`](./10-shopify-app.md) 4.5) |
| `transactional` | `mail.message.send`, `mail.message.reconcile` | At least 2 reserved worker slots; ordered by delivery class `critical`, `standard`, `digest` ([`17-messaging.md`](./17-messaging.md) 4.12) |
| `marketing` | `outreach.message.send` | One message of a shop at a time, at least 2 s apart; a shop never sends twice in a row while another shop's message waits (MSG-043) |
| `ai` | Jobs whose main work is a back-office or evaluation AI call | `blocked` at the hard limit (12.1) |
| `background` | Every other tenant job | Shopify calls in call class `background`; at most 2 per shop |
| `platform` | Jobs without a shop (ᴾ) | One running instance per job name |

### 12.3 Job table

Retries and final failure say "default" where 12.1 applies.

| Job | Queue | Payload | Triggered by | Concurrency | Idempotency key | Retries | On final failure | Owner | Phase |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `shop.install` † | `priority` | — | Call: the token exchange that creates or reactivates an installation, in its transaction (10 4.3) | singleton per shop | shop id + `installed_at`; idempotent upserts | default | default | 10 | P0 |
| `shop.offboard` † | `priority` | — | Event: the `app/uninstalled` webhook through `shopify.webhook.process` (SHP-052) | singleton per shop | shop id + `uninstalled_at` | default | default | 10; day-0 export 15 | P0 |
| `shop.purge` † | `priority` | — | Schedule: `shops.purge_due_at` (uninstall + 28 days, O32, SHP-054); re-checks for a reinstall first | singleton per shop | shop id + `purge_due_at` | default | default | 15; purge order 10 | P0 |
| `shopify.webhook.process` † | `intake` | `webhook_inbox_id` | Call: webhook intake, after the signature check, with the `webhook_inbox` insert (10 4.5) | group = shop; handler within 3 s | `X-Shopify-Webhook-Id` (unique in `webhook_inbox`) | 5 attempts in total | row `failed`; default | 10 | P0 |
| `shopify.outbox.push` | `background` | — | Call: with each `shopify_outbox` row; Schedule: sweep every 5 minutes | singleton per shop; oldest due row first, one per subject at a time | `shopify_outbox` row id (the row carries the target state) | per row 1, 5, 15, 30, 60, 120, 240 minutes (SHP-043) | row `dead` after 8 attempts or a permanent user error; `shopify.outbox_dead` | 10 | P1 |
| `shopify.token.refresh` | `background` | — | Schedule: daily | the installation's token lease (`token_lease_until`) | shop id + date | default; 3 failures in a row set `refresh_failing` (21 4.8) | `shopify.token_degraded` after 60 minutes `refresh_failing`; `reauth_required` → `shopify.token_reauth_required`; a refresh token under 30 days from expiry → `auth.refresh_expiring` | 21; named in 10 | P0 |
| `shopify.reconcile.run` | `background` | `sync_run_id`, `mode` (`incremental`, `full`) | Schedule: nightly, `full` one night a week; Call: a product-hint storm (13 4.2), ops `rerun_job` | singleton per shop; checkpoint per resource type | `sync_runs` row id | none: a run that fails or exceeds 30 minutes ends `incomplete`; the next run continues | `shopify.reconcile_late` after 36 hours without a complete run; `shopify.bulk_idle` after 21 days without a bulk run | 10 | P1 |
| `customers.order.sync` | `intake` | `shopify_order_id` | Event: `orders/*` webhooks; Call: the reconcile for changed orders | singleton key `<shop>:<order>`, 5 s (SHP-024) | order id + `shopify_updated_at` (CUS-023) | default | default | 14; named in 10 | P1 |
| `customers.customer.sync` | `intake` | `shopify_customer_id` | Event: `customers/create`, `customers/update`, `customers_email_marketing_consent/update`; Call: the reconcile; a storefront sign-in of an unknown Shopify customer (14 4.3) | singleton key `<shop>:<customer>`, 5 s | customer id + `shopify_updated_at` | default | default | 14; named in 10 | P2 |
| `catalog.import.run` | `background` | `sync_run_id` | Event: `shop.installed`, not for a shop in `country_not_served` (PRD-025) | singleton per shop; resumes at its checkpoint | `sync_runs` row id | default | `catalog.import_failed`; default | 13 | P1 |
| `catalog.product.sync` | `intake` | `shopify_product_id` | Event: `products/*` webhooks | singleton key `<shop>:<product>`, 30 s; more than 200 hints in 10 minutes are replaced by one incremental `shopify.reconcile.run` | stops unless the hint's `updated_at` is newer than `shopify_updated_at`; writes only on a changed `source_hash` (BRN-002) | default | default | 13 | P1 |
| `catalog.collection.sync` | `intake` | `shopify_collection_id` | Event: `collections/*` webhooks (10 4.4) | singleton key `<shop>:<collection>`, 30 s | collection id + hint `updated_at`; writes only on a change | default | default | 13 | P1 |
| `catalog.document.generate` | `ai` | `product_ids[]` (at most 100) | Call: `catalog.import.run` in batches of 100; Event: `catalog.product.changed` | group = shop | product id + `source_hash` | default; with generation blocked a deterministic document is written | default | 13 | P1 |
| `catalog.document.embed` | `ai` | `document_ids[]` (64 per request) | Call: a document written or changed | group = shop | document id + text hash | a failed batch splits in halves down to single texts; a single text retries after 1, 6 and 24 hours with `embedding` null | a quota or billing refusal stops the job: `catalog.embed_refused` (BRN-022) | 13 | P1 |
| `brain.item.embed` | `ai` | `brain_item_id` | Call: 10 s after an item is saved | singleton key `<shop>:<item>`, 10 s | item id + text hash | as `catalog.document.embed` | as `catalog.document.embed` | 13 | P1 |
| `brain.draft.generate` | `ai` | `sync_run_id` of the import | Event: 80 % of documents written, or 30 minutes after `catalog.import.completed`, whichever is first | singleton per shop | shop id + import run id | default | an empty draft listing every gap; `brain.draft_failed`; the interview still works | 13 | P1 |
| `brain.proposal.generate` | `ai` | `interview_answer_id` | Call: each saved interview answer | group = shop | answer id | default | default; the answer stays without proposals | 13 | P1 |
| `brain.rehearsal.run` | `ai` (budget `evaluation`) | `rehearsal_run_id` | Call: a member starts a rehearsal (wizard step 5, Brain) | singleton per shop (`rehearsal_running`) | run id; checkpoint per conversation | default | run `failed`; default | 13 | P1 |
| `brain.pack.upgrade` | `background` | `pack_key`, `pack_version` | Call: an `operator_admin` releases a pack version in `/packs` (BRN-052, BRN-053); one job per shop on the pack | singleton per shop | shop id + `pack_version` | default | `brain.pack_upgrade_failed`; the shop keeps its pack version | 13 | P1 |
| `brain.source.read` | `ai` (role `ocr`) | `brain_source_id` | Call: a source upload (BRN-030) | group = shop | source id + file hash | default | source unreadable (`source_unreadable`); default | 13 | P3 |
| `brain.questions.collect` | `background` | `conversation_id` | Event: `advisor.conversation.analyzed` (BRN-056) | group = shop | conversation id + `analysis_version` | default | default | 13 | P3 |
| `brain.answer.draft` | `ai` | `answer_queue_item_id` | Call: `brain.questions.collect`; at most `brain.answers.daily_drafts` per shop and day | group = shop | item id | default | default | 13 | P3 |
| `brain.answer.translate` | `ai` | `brain_item_id`, `locale` | Call: „Veröffentlichen“ of an answer, once per other language of `advisor.locales` | group = shop | item id + locale + version | default | default | 13 | P3 |
| `advisor.conversation.finish` | `background` | `conversation_id` | Call: every answered turn re-arms it for 30 minutes after the turn; `POST /v1/widget/conversation/finish` runs it at once | singleton key `<conversation>`, replaced on re-arm | conversation id (finishes once, ADV-023) | default | default | 11 | P1 |
| `advisor.conversation.analyze` | `ai` | `conversation_id` | Event: `advisor.conversation.finished` (not for `is_test`) | group = shop | conversation id + `analysis_version` | 3 retries | default; outcome labels never change | 11 | P1 |
| `advisor.eval.run` | `ai` (budget `evaluation`) | `eval_run_id`, `kind` (`smoke`, `sentinel`, `full`) | Schedule: sentinel nightly, full weekly on the `stable` release (QA-032); Call: a release candidate, `pnpm eval` | singleton per kind | `eval_runs.invocation_id` | default; a case is judged on two of three attempts (QA-036) | default; a missed threshold raises `advisor.eval_drift` | 11; schedule 42 | P1 |
| `customers.import.run` | `background` | `sync_run_id`, `scope` (`all`, `contacts`) | Call: module activation (CUS-021); with scope `contacts` when the shop gains `customers.list` | singleton per shop; chain `customers_import` → `orders_import` → measurements → first facts → X-ray, resuming at the first unfinished step | `sync_runs` row id + step | default | default; the list keeps `not_configured` | 14 | P2 |
| `customers.measurements.compute` | `background` | — | Call: step 3 of the import; Schedule: weekly in the night to Monday, after the reconcile | singleton per shop | shop id + ISO week | default | default; the previous measurements stay | 14 | P2 |
| `customers.facts.compute` | `background` | — | Event: the night's reconcile completed; Call: step 4 of the import | singleton per shop; batches of 500, dirty customers first, then facts older than 20 hours | shop id + run date; checkpoint per batch | default | default | 14 | P2 |
| `customers.profile.generate` | `ai` | `customer_id` | Call: after each facts run, eligible customers without a profile or with a changed `inputs_hash`, newest activity first, up to `customers.profiles.nightly_max`; „Profil neu erstellen“ (once per 24 hours) | group = shop; needs `customers.list` | customer id + `inputs_hash` | one retry of a rejected summary (CUS-045) | profile `failed`; tried again at the next input change or after 7 days | 14 | P2 |
| `customers.xray.compute` | `background` | — | Call: step 5 of the import; after each weekly measurements run; a member's request, at most once per 24 hours (CUS-036) | singleton per shop | shop id + measurements run | default | default | 14 | P2; on Free for every installing shop P3 |
| `trust.dsr.process` † | `priority` | `dsr_request_id` | Call: a `dsr_requests` row from `customers/data_request`, `customers/redact`, `customers/delete` (after the merge check of CUS-010), page `/d/` (per `trust.requests.mode`) or a member | group = shop | request id | default | an erasure unfinished after 24 hours raises `trust.erasure_failing`; default | 15 | P0 |
| `trust.export.build` † | `priority` | `export_id` | Call: an access request; a member's shop export (`trust.shop.export`); day 0 of `shop.offboard` | group = shop | `exports` row id | default | export `failed`; default | 15 | P0 |
| `trust.retention.run` | `background` | — | Schedule: nightly; on the first night of a month it also calls `mail.forgetShop` with the previous month's provider message ids (15 4.12) | singleton per shop; batch by batch, one step per retention class | shop id + date + class | default | the failing step stops, the other steps run; `trust.retention_step_failed` | 15 | P1 |
| `trust.doi.expire` | `background` | — | Schedule: hourly | singleton per shop | `doi_requests` row id | default | default | 15 | P1 |
| `trust.deadlines.check` | `background` | — | Schedule: daily | singleton per shop | shop id + date + deadline row | default | default | 15 | P1 |
| `trust.journal.export` ᴾ | `platform` | — | Schedule: every minute | singleton | journal row ids (rows are deleted once written to both locations) | the next minute | `trust.journal_backlog` | 15 | P1 |
| `trust.switching.remind` ᴾ | `platform` | — | Schedule: daily 08:00 UTC | singleton | shop id + `switching_transition_ends_at` | default | default | 41 | P1 |
| `trust.journal.replay` ᴾ | `platform` | `restore_point` (on demand) | Schedule: every 5 minutes (inbound unsubscribes in `platform/trust-journal/inbound/`); Call: after a restore with its restore point (`db-restore`), and as a dry run in the monthly drill (OPS-043) | singleton | journal entry id (applying twice changes nothing) | default | default | 15 | P1 |
| `outreach.signals.detect` | `background` | `customer_id`?, `product_id`?, `play_key`? | Schedule: every 60 minutes; Call: after each facts run; Event: `customers.order.recorded`, `advisor.conversation.finished` (one customer), `catalog.product.changed` (one product); Call: „Jetzt prüfen“ (`check_now`, at most once per 5 minutes) | singleton per shop for a full run; group = shop | signal row per play, subject and window (`on conflict do nothing`) | default | default | 16 | P2 |
| `outreach.desk.sweep` | `background` | — | Schedule: every 10 minutes | singleton per shop | item id + transition (conditional updates) | default | default | 16 | P2 |
| `outreach.draft.generate` | `ai` | `desk_item_id` | Event: `outreach.desk_item.created`, `catalog.product.changed` of a product in an open draft; Call: „Neu erzeugen“ (at most 5, `regenerate_limit`) | singleton key `<item>` | item id + draft revision | with the AI unavailable, back-off for 6 hours | draft `failed`; the item offers „Neu erzeugen“ | 16 | P2 |
| `outreach.message.send` | `marketing` | `outbound_message_id` | Call: the approval, at `not_before`; again every 15 s until the discount code exists; a `held` result at the time the hold names | queue rule | `msg_<message id>` | a gate refusal is an outcome (`returned`), not a failure; delivery as `mail.message.reconcile` | `uncertain` → `mail.outcome_uncertain`; default | 16; delivery 17 | P2 |
| `outreach.digest.send` | `background` | `kind` (`weekly`, `desk`) | Schedule: `notifications.digest_time`; `weekly` on Monday, `desk` on each day of `notifications.digest_weekdays` | singleton per shop and kind | shop id + kind + date | default | default | 19; content 02, 16 | P1; `desk` P2 |
| `outreach.campaign.refresh` | `background` | `campaign_id` | Schedule: nightly, per running campaign | singleton key `<campaign>` | campaign id + date | default | default | 16 | P3 |
| `outreach.integration.push` | `background` | — | Call: with each `integration_outbox` row; due retries as `shopify.outbox.push` | singleton per shop | `integration_outbox` row id | as `shopify.outbox.push` | row `dead` after 8 attempts; default | 16 | P3 |
| `mail.message.send` | `transactional` | `outbound_message_id` or `platform_message_id` | Call: `mail.sendTransactional`, in the transaction that inserts the row | queue rule | `msg_<message id>` | provider down: class `critical` fails over after 60 s of definite refusals (17 4.1); other classes back off (default) | default | 17 | P1 |
| `mail.message.reconcile` | `transactional` | `outbound_message_id` or `platform_message_id` | Call: enqueued for 60 s later in the transaction that sets `sending`, so a crashed worker's row is taken too | singleton key `<message>` | `msg_<message id>` | with provider idempotency: same key, back-off 20 s to 5 minutes, at most 30 attempts; without it: `findByReference` twice, 15 minutes apart | `uncertain`; `mail.outcome_uncertain`; a tolerant template is sent again (17 4.8) | 17 | P1 |
| `mail.event.process` † | `intake` | `webhook_inbox_id` | Call: mail-provider webhook intake, after the signature check (17 4.10) | group = shop (the internal shop until the message is matched) | provider event id | default | default | 17 | P1 |
| `mail.domain.verify` | `background` | `sending_domain_id` | Call: a domain added, „Jetzt prüfen“; Schedule: every 60 s for 30 minutes, every 15 minutes until 24 hours, hourly until day 14; a `ready` domain daily (MSG-012) | singleton key `<domain>` | domain id + check time | the schedule is the retry; a `ready` domain fails after 3 checks 10 minutes apart | `stalled` after day 14 (staff notices after 24 hours and 7 days); `dns_failing` pauses marketing and raises `mail.domain_dns_failing` | 17 | P2 |
| `mail.reputation.evaluate` | `background` | — | Schedule: hourly; Event: each complaint or policy rejection | singleton per shop | shop id + hour | default | default | 17 | P2 |
| `mail.domain.delegation_check` ᴾ | `platform` | — | Schedule: daily; checks each `parked_zones` row 7 days after the removal, then monthly | singleton | date | default | default | 17 | P2 |
| `mail.image.sweep` | `background` | — | Schedule: nightly | singleton per shop | image id | default | default | 17 | P2 |
| `brand.logo.fetch` | `background` | `logo_url` (a storefront asset address, no personal data) | Call: `POST /v1/widget/brand-probe` with a `logo_url`; "Read again" | singleton per shop | shop id + SHA-256 of the URL | default | default; the logo token keeps its previous value | 17 | P1 |
| `mail.inbound.forward` | `intake` | `webhook_inbox_id` | Call: an inbound mail to a sending domain through the provider's inbound route | group = shop; at most 50 per shop and day | provider message id | default | default; nothing is stored | 17 | P2 |
| `proof.order.attribute` | `background` | `order_id` | Event: `customers.order.recorded` | group = shop | order id + order version | default | default; order recording is never blocked | 18 | P1 |
| `proof.orders.sweep` | `background` | — | Schedule: nightly (orders of the last 35 days; offer codes, OUT-050) | singleton per shop | shop id + date | default | default | 18 | P1 |
| `proof.metrics.snapshot` | `background` | `date` | Schedule: nightly at 02:30; month rows on day 4 | singleton per shop | shop id + date | default | default | 18 | P1; pooled month rows P2 |
| `proof.experiment.evaluate` | `background` | `experiment_id` | Schedule: weekly per time-boxed test, monthly otherwise | singleton key `<experiment>` | experiment id + period | default | default | 18 | P2 |
| `proof.report.generate` | `background` | `period_start` | Schedule: day 3 of the month at 06:00, for shops entitled to `proof.reports` | singleton per shop | shop id + month | hourly for 24 hours | report `failed`; `proof.report_failed` | 18 | P2 |
| `proof.benchmarks.compute` ᴾ | `platform` | — | Schedule: day 5 of the month; needs a `cleared` `pooling.anonymisation` clearance | singleton | month | default | default | 18 | P3 |
| `proof.suggestions.generate` | `ai` | — | Schedule: weekly, for shops entitled to `brain.suggestions` | singleton per shop | shop id + ISO week | default | default; a model failure drops only the suggestions | 18 | P3 |
| `proof.change.measure` | `background` | — | Schedule: nightly | singleton per shop | shop id + date | default | default | 18 | P3 |
| `billing.usage.rollup` | `background` | — | Schedule: hourly | singleton per shop | shop id + hour | default | default | 22 | P1 |
| `billing.subscription.sync` | `background` | — | Schedule: nightly; Event: `app_subscriptions/update`, `app_subscriptions/approaching_capped_amount`; Call: each return from Shopify's approval | singleton per shop | shop id + subscription id + Shopify `updated_at` | default | default; a difference from Shopify raises `billing.subscription_mismatch` | 22 | P1 |
| `billing.subscription.cancel` † | `background` | `subscription_id` | Schedule: 1 hour before the period end of a switch to Free; the transition end of a Data Act switch (`trust.switch.changed`, 41 4.17), ending without effect when the switch was withdrawn | singleton per shop | subscription id | every 10 minutes until the period end, or until it succeeds for a Data Act switch | `billing.cancel_failed`, raised at the first failure | 22 | P1 |
| `billing.topup.charge` | `background` | `top_up_id` | Call: a manual top-up requested; an automatic top-up due under `billing.auto_topup` | singleton key `<top_up>` | `top_ups` row id | after a transport failure read first, then retry after 1, 5, 15 and 60 minutes, for at most 6 hours | `billing.topup.failed` | 22 | P3 |
| `onboarding.storefront.scan` | `background` | — | Event: `shop.installed`; Call: start of outreach steps O1 and O2; Schedule: monthly while play `welcome` is on | singleton per shop | shop id + date | default | default; never blocks a step (ONB-019) | 20 | P1 |
| `onboarding.policies.read` | `ai` | — | Event: `shop.installed` (step 1 „Shop lesen“); Schedule: weekly from go-live, reading only `legal.privacy_url` for the block's marker, without a model call (20 4.8) | singleton per shop | shop id + policy `updated_at`; weekly: shop id + week | default | default; the legal fields stay empty for the member; a failed weekly read keeps the last result | 20 | P1 |
| `onboarding.checks.run` | `background` | `check` | Call: the shop-test step (proxy ping: `ok`, `password_page`, `failed`), „Prüfen“ in the legal step, Health's re-run (`platform.health.repair`) | singleton per shop and check | shop id + check + time | default | default | 20 | P1 |
| `onboarding.reminders.send` | `background` | — | Schedule: daily (reminders after 3 and 10 idle days, at most 2 per step) | singleton per shop | shop id + step + reminder number | default | default | 20 | P1 |
| `onboarding.metrics.compute` ᴾ | `platform` | — | Schedule: nightly | singleton | date | default | default | 20 | P1 |
| `site.request.notify` ᴾ | `platform` | `site_request_id` | Call: a website request stored (`POST /v1/site/*`) | group = none | request id | default | default | 30 | P1 |
| `site.retention.run` ᴾ | `platform` | — | Schedule: nightly | singleton | date | default | default | 30 | P1 |
| `platform.support.forward` | `background` | `support_request_id` | Event: `platform.support_request.created` | group = shop | request id | default | default | 31 | P1 |
| `platform.support.check` ᴾ | `platform` | — | Schedule: every 15 minutes | singleton | — | next run | default; raises `platform.support_overdue` | 31 | P1 |
| `platform.events.dispatch` | `intake` | `outbox_event_id` | Call: the transaction that inserts the `outbox_events` row; Schedule: sweep every minute for undispatched events and due merchant deliveries | singleton key `<event>` | event id + subscriber; delivery: endpoint id + event id | default; a merchant delivery retries after 1 minute, 10 minutes, 1 hour, 6 hours and 24 hours (section 10) | default; a delivery ends `failed` | 01 | P0; merchant deliveries P3 |
| `platform.notification.send` | `background` | `notification_id` | Call: the notification subscriber creates a `notifications` row; Schedule: one reminder 72 hours later while the condition is open | singleton key `<notification>` | notification id + `mail_count` | default | default | 19 | P1 |
| `platform.alerts.evaluate` ᴾ | `platform` | — | Schedule: every minute | singleton | `alerts.dedupe_key` (upsert) | the next minute | the missing heartbeat raises `platform.monitoring_heartbeat_missing` | 40 | P0 |
| `platform.capacity.check` ᴾ | `platform` | — | Schedule: hourly | singleton | hour | default | default | 40 | P1 |
| `platform.inventory.refresh` ᴾ | `platform` | — | Schedule: daily 02:00 UTC | singleton | date | default | default | 40 | P1 |
| `platform.storage.mirror` ᴾ | `platform` | — | Schedule: daily 03:00 UTC | singleton | date | default | default | 40 | P1 |
| `platform.notices.check` ᴾ | `platform` | — | Schedule: every 5 minutes; raises `platform.abuse_notice` for each new message at `notices@{{domain}}` (OPS-095) | singleton | the message's UID at the mailbox | the next run | default | 40 | P1 |
| `platform.region.assert` ᴾ | `platform` | — | Schedule: daily 03:00 UTC | singleton | date | default | default | 41 | P1 |
| `platform.auth.cleanup` ᴾ | `platform` | — | Schedule: hourly | singleton | hour | default | default | 21 | P0 |
| `platform.retention.run` ᴾ | `platform` | — | Schedule: nightly (TRU-070) | singleton; one step per table, the audit tables through `audit_purge` | date + table | default | the failing step stops, the other steps run; `trust.retention_step_failed` | 15 | P1 |
| `platform.keys.rewrap` ᴾ | `platform` | `kek_id` | Call: an operator after a KEK rotation (21 4.9) | singleton | envelope id + target KEK | default; resumes where it stopped | default | 21 | P0 |
| `platform.release.promote` ᴾ | `platform` | — | Schedule: hourly | singleton | release id + ring | default | default; `platform.release_watch_failed` | 42 | P1 |
| `platform.smoke.ping` ᴾ | `platform` | `deploy_id` | Call: the deploy's smoke check, which expects completion within 30 s | none | deploy id | none | the smoke check fails the deploy: `platform.deploy_failed` | 42 | P0 |

Effects that other sections reference: `shop.install` emits `shop.installed`; `billing.usage.rollup` recounts `used` from `usage_events` (BIL-018), opens and closes periods, emits `billing.trial.ending` and raises `billing.counter_drift`, `billing.usage_spike` and `billing.cost_ratio`; `trust.switching.remind` mails `switching_notice` to the owners of each `switching` shop whose retrieval period ends in 7 days (41 4.17); `trust.deadlines.check` repeats the `trust.request` notification 7 days before a deadline, raises `trust.request_overdue` 3 days before it, warns 14 days before an attestation expires and sends the 30-day notices of TRU-063; `mail.reputation.evaluate` pauses and emits `mail.sending.paused`; `platform.capacity.check` raises `platform.capacity_high` and `platform.capacity_unchecked`; `platform.inventory.refresh` raises `platform.infra_drift`; `platform.region.assert` raises `platform.region_violation` and `platform.register_stale`; `platform.alerts.evaluate` compares `/site-state.json` hourly (`site.state_mismatch`); `onboarding.metrics.compute` raises `onboarding.dropoff`; `mail.image.sweep` deletes `mail_images` rows past their window with their objects.

## 13. Domain events

Every domain event: the registry of foundation 9.4 and the events the chapters add. A module inserts the event into `outbox_events` in the transaction of the change; `platform.events.dispatch` delivers it (section 12). The payload holds the listed ids and keys after `shop_id`, never personal data; platform events (website, status posts) are stored under the internal shop. A consumer must be idempotent per event id. An event whose subject is `is_test` reaches internal consumers with that mark and is never delivered to merchants. "Exposed" means delivered from P3 to the shop's webhook endpoints and as a Shopify Flow trigger (section 10); the webhook `data` is defined there.

| Event | Emitted by | Payload | Consumers inside the system | Exposed to merchants |
| --- | --- | --- | --- | --- |
| `shop.installed` | `shop.install` | — | 13 `catalog.import.run`; 20 storefront scan, policy reading, wizard; 22 opens the Free periods | No |
| `shop.uninstalled` | `shop.offboard` (SHP-052) | — | 15 offboarding; 16 cancels every `queued` message; 20; 22 cancels subscription and requested top-ups (BIL-038) | No |
| `shop.purged` | `trust.purgeShop` in `shop.purge` | — | None named | No |
| `catalog.product.changed` | `catalog.product.sync`, the reconcile, `products/delete` (13 4.2) | `product_id`, `aspects[]` (`price`, `availability`, `status`, `content`, `visibility`) | 13 `catalog.document.generate`; 16 detection and open drafts | No |
| `catalog.import.completed` | `catalog.import.run` | `sync_run_id` | 13 `brain.draft.generate`; 20 | No |
| `brain.draft.ready` | `brain.draft.generate` | `brain_version_id` | 20 | No |
| `brain.version.published` | Publish, roll-back, pack upgrade and brand change, in the transaction that changes the version (BRN-045) | `version_id`, `number`, `kind`, `pack_changed` | 18 timeline annotation; 20 | No |
| `advisor.conversation.started` | `advisor.runTurn`, at the first answered turn | `conversation_id` | None named (billing counts by call) | No |
| `advisor.conversation.finished` | `advisor.finishConversation` (job `advisor.conversation.finish`), once (ADV-023) | `conversation_id`, `customer_id`? | 11 `advisor.conversation.analyze`; 14 marks the customer dirty; 16 detection | Yes, `consultation_finished` |
| `advisor.conversation.analyzed` | `advisor.analyzeConversation` | `conversation_id`, `analysis_version` | 13 `brain.questions.collect` [P3] | No |
| `advisor.handover.requested` | `advisor.submitHandover` | `handover_id`, `conversation_id`? | 17 `handover_team` mail; 19 notification `advisor.handover` | No |
| `customers.customer.changed` | The facts run (CUS-030); `linkVisitor` (field `links`) | `customer_id`, `fields[]` | None named | No |
| `customers.customer.merged` | The merge (14 4.10) | `customer_id` (survivor), `merged_customer_id` | None named | No |
| `customers.order.recorded` | Every order write, the reconcile included (CUS-017) | `order_id`, `customer_id`? | 16 detection and offer redemption; 18 `proof.order.attribute` | No |
| `customers.xray.ready` | `customers.xray.compute` | — | 19 notification `customers.xray` (section 18); 20 opens the X-ray (ONB-023) | No |
| `trust.consent.changed` | `trust.applyConsent` and the objection flow (15 4.9) | `customer_id`, `change` (`state`, `objection`) | 14 marks the customer dirty; 16 gates of open items | No |
| `trust.person.erased` | `trust.erasePerson`, in its transaction | `dsr_request_id`?, `trigger` | None named | No |
| `trust.request.received` | Creation of a `dsr_requests` row | `dsr_request_id`, `kind` | 19 notification `trust.request` | No |
| `trust.attestation.required` | A new text version, a passed `valid_until` or a revocation (15 4.13); `trust.deadlines.check` | `attestation_kind`, `text_version_id`? | 19 notification `trust.attestation`; 20 | No |
| `trust.switch.changed` | `announce_switch`, `withdraw_switch` (41 4.17) | `change` (`announced`, `withdrawn`), `transition_ends_at` | 22 `billing.subscription.cancel` at the transition end | No |
| `outreach.signal.detected` | `outreach.signals.detect`, for a new `signals` row | `signal_id`, `customer_id`, `play_key` | None named | Yes, `signal_detected` (not for a held-out run) |
| `outreach.desk_item.created` | `outreach.signals.detect`, when a signal becomes `proposed` | `desk_item_id`, `signal_id` | 16 `outreach.draft.generate` | No |
| `outreach.draft.approved` | The approval transaction (16 4.7) | `desk_item_id`, `approval_id`, `outbound_message_id` | 20 (step O6 done) | No |
| `outreach.message.sent` | The acceptance transaction, once per message (OUT-038) | `outbound_message_id`, `customer_id`, `play_key`?, `campaign_id`? | 14 marks the customer dirty | Yes, `personal_mail_sent` |
| `outreach.offer.redeemed` | The order match of an offer code (OUT-050) | `discount_code_id`, `customer_id`, `order_id` | None named | Yes, `offer_redeemed` |
| `mail.message.bounced` | `mail.event.process`, hard bounce | `outbound_message_id`, `customer_id`? | 16 | No |
| `mail.message.complained` | `mail.event.process` | `outbound_message_id`, `customer_id`? | 15 suppression and consent; 16; 17 `mail.reputation.evaluate` | No |
| `mail.domain.verified` | `mail.domain.verify`, on `ready` | `sending_domain_id` | None named | No |
| `mail.sending.paused` | `mail.reputation.evaluate`; the DNS check (MSG-012); `impose_sending_pause` (MSG-052) | `sending_pause_id`, `reason` | None named | No |
| `mail.sending.resumed` | The lift of a pause (MSG-052); a passing DNS check | `sending_pause_id` | None named | No |
| `proof.order.attributed` | `proof.order.attribute`, when status, tier, path or money state changed | `order_id`, `attribution_id` | 11 sets the outcome `purchased`; 16 sets the signal outcome `ordered` | No |
| `proof.experiment.concluded` | `proof.experiment.evaluate` | `experiment_id`, `verdict` | 19 notification `proof.test` | No |
| `proof.report.ready` | `proof.report.generate` | `report_id` | 19 notification `proof.report` | No |
| `billing.allowance.threshold_reached` | `billing.count`, at the first crossing in a period (22 4.5) | `usage_period_id`, `meter`, `threshold` (`notice`, `exhausted`, `grace_spent`) | 19 notification `billing.allowance` | No |
| `billing.plan.changed` | Every change of the effective subscription (22 4.4) | `from`, `to`, `state`, `effective_at` | 16 stops detection or pauses campaigns on a lost key; 18; 19 notification `billing.plan`; 20 | No |
| `billing.trial.ending` | `billing.usage.rollup`, 7 and 1 days before the end | `days_left` | 19 notification `billing.plan` | No |
| `billing.topup.charged` | `billing.topup.charge` | `top_up_id` | 19 notification `billing.allowance` | No |
| `billing.topup.failed` | `billing.topup.charge` | `top_up_id`, `code` | 19 notification `billing.allowance` | No |
| `onboarding.step.completed` | The step check (20 4.1) | `wizard`, `step_key` | None named | No |
| `onboarding.wizard.completed` | The last step's check | `wizard` (`setup`, `outreach`) | None named | No |
| `site.request.received` | The website request route (30) | `site_request_id`, `kind`, `locale`, `country_code` | None named | No |
| `platform.support_request.created` | The support form (31 4.16) | `support_request_id`, `category` | 17 `support_received` mail; 31 `platform.support.forward` | No |
| `platform.status_incident.posted` | `pnpm ops:status-post`, while the database answers (31 4.15) | `status_incident_id`, `level` | 17 `incident_notice` for `critical`; 19 banner and notification `platform.incident` | No |

Not events: widget events (`card.clicked` and the rest of `POST /v1/widget/events`), pixel events and mail click events are rows written by their routes (sections 2 and 4), and audit entries are section 19.

## 14. Settings

A setting is one `shop_settings` row: a key of the registry in `packages/platform/settings`, a Zod schema, a default, and one `shop_settings_history` row per change (insert-only, kept until purge, with the actor pair and reason; foundation 7). A missing row means the default. "Changed by" names the permission key of [`19-admin-app.md`](./19-admin-app.md) 4.6 with its roles (O owner, A admin, S sensitive: step-up within 12 hours); an operator changes a setting only as the impersonated role in a support view or through a named console intent, and jobs write as `system:<module>`. A change to a setting the storefront reads (`advisor.*`, `widget.*`, `brand.*`) also writes `$app.widget_config` through a `metafield.set` row of the Shopify outbox ([`12-widget.md`](./12-widget.md)).

| Key | Type and range | Default | Changed by | Effect | Owner | Phase |
| --- | --- | --- | --- | --- | --- | --- |
| `advisor.state` | `off`, `test`, `live`, `paused` | `off` | `advisor.widget.pause` (O A) for `paused` and back; `live` only through the go-live action (O A) once `onboarding.goLiveCheck` passes and `advisor.live` is entitled; `system:billing` sets `test` when `advisor.live` is lost; a reinstall turns `live` and `paused` into `test`; ops `pause_advisor` | The single advisor switch (foundation 9): `off` no widget; `test` only through the test link; `live` on the storefront; `paused` hand-over form only (`handover_only`) | 11 | P1 |
| `advisor.locales` | Array of supported shopper languages (BCP 47), at least one | The shop's primary locale if supported | `platform.settings.edit` (O A) | Languages on which the widget renders (PRD-021) and for which texts must be attested | 02 | P1 |
| `advisor.capture.max_asks` | Integer 0–2 | `2` | `platform.settings.edit` (O A) | How often one conversation may offer the contact card | 11 | P1 |
| `advisor.handover.enabled` | Boolean | `true` | `platform.settings.edit` (O A) | Offers the tool `hand_over` and the hand-over card | 11 | P1 |
| `advisor.handover.address` | Confirmed e-mail address or null | null: the shop contact address | `platform.settings.edit` (O A) | Recipient of `handover_team` besides the subscribed members; the "handover channel" of `/settings/advisor` | 11 | P1 |
| `advisor.memory.enabled` | Boolean | `false` | `platform.settings.edit` (O A) | Lets the advisor recall a linked customer's context (`recall_customer_context`); also needs entitlement and flag `advisor.memory` | 11 | P2 |
| `widget.position` | `bottom-right`, `bottom-left` | `bottom-right` | `platform.settings.edit` (O A) | Launcher corner | 12 | P1 |
| `widget.offset_x`, `widget.offset_y` | Integer 0–96 (px) | `20` | `platform.settings.edit` (O A) | Distance of the launcher from the corner | 12 | P1 |
| `widget.launcher_icon` | `chat`, `sparkle`, `avatar` | `chat` | `platform.settings.edit` (O A) | Launcher icon | 12 | P1 |
| `widget.launcher_label` | Per locale, up to 24 characters | Empty | `platform.settings.edit` (O A) | Label beside the launcher | 12 | P1 |
| `widget.greeting` | Per locale, up to 300 characters | The catalog default | `platform.settings.edit` (O A) | First panel message | 12 | P1 |
| `widget.starters` | Per locale, up to 4 texts of 60 characters | The catalog defaults | `platform.settings.edit` (O A) | Starter questions in the empty panel | 12 | P1 |
| `widget.templates_excluded` | Array of theme template names | `["cart"]` | `platform.settings.edit` (O A) | Templates on which the embed does not render (WGT-038) | 12 | P1 |
| `widget.nudge` | `{ enabled, delay_s: 15–120, text: per locale }` | `{ "enabled": false, "delay_s": 25 }` | `platform.settings.edit` (O A) | Proactive nudge after `delay_s`; also needs flag `widget.nudges` | 12 | P2 |
| `brand.persona_name` | 1–24 characters, or empty | Empty: renders „{shop} Beratung“ | `platform.settings.edit` (O A) | The advisor's name in widget and mails | 20 | P1 |
| `brand.voice` | `factual`, `friendly`, `casual` | `friendly` | `platform.settings.edit` (O A) | Tone of answers and drafts | 20 | P1 |
| `brand.address_form` | `formal`, `informal` | `formal` | `platform.settings.edit` (O A) | Form of address in shopper-facing texts (PRD-024) | 02 | P1 |
| `brand.price_note` | Per locale, text | By tax mode: „inkl. MwSt., zzgl. Versand“ or „zzgl. MwSt. und Versand“ (02 4.5) | `platform.settings.edit` (O A) | Note shown with every price | 02 | P1 |
| `catalog.exclusions` | `{ product_ids[], collection_ids[], product_types[], tags[] }` | Empty | `platform.settings.edit` (O A) | Matching products get `advisor_visible = false` at once, without a publish (BRN-010) | 13 | P1 |
| `catalog.setup_rules` | `{ product_types[], tags[], collection_ids[] }` | Empty | `platform.settings.edit` (O A) | Products that need set-up help (`needs_setup`) | 13 | P3 |
| `brain.answers.product_pages` | Boolean | `true` | `platform.settings.edit` (O A) | Published answers go to `$app.advisor_answers` on product pages | 13 | P3 |
| `brain.answers.daily_drafts` | Integer ≥ 0 | `50` | `platform.settings.edit` (O A) | Daily cap of `brain.answer.draft` | 13 | P3 |
| `customers.occasion_gap_days` | Integer 1–30 | `7` | `platform.settings.edit` (O A) | Days that separate two buying occasions in the facts | 14 | P2 |
| `customers.profiles.nightly_max` | Integer 0–20,000 | `2000` | `platform.settings.edit` (O A) | Nightly cap of `customers.profile.generate` | 14 | P2 |
| `customers.shopify_tag_prefix` | 2–20 characters ending in `:` | `advisor:` | `platform.settings.edit` (O A) | Prefix of the tags written to Shopify | 14 | P3 |
| `legal.imprint` | `{ company, legal_form, address, representatives[], register, vat_id, contact }` | Empty; proposed by `onboarding.policies.read` | `platform.settings.edit` (O A) | Imprint in mails and legal documents; go-live needs it complete (`imprint_incomplete`) | 15 | P1 |
| `legal.imprint_url` | `https` URL | From the shop's policies | `platform.settings.edit` (O A) | Imprint link in mail footers and the widget | 15 | P1 |
| `legal.privacy_url` | `https` URL | From the shop's policies | `platform.settings.edit` (O A) | Privacy link in the widget and mails | 15 | P1 |
| `trust.requests.mode` | `automatic`, `review` | `automatic` | `trust.requests.process` (O A) | Page requests run at once, or wait for a member's click within the deadline (15 4.10) | 15 | P1 |
| `trust.consent_card.interval_days` | Integer ≥ 0; 0 disables | `90` | `platform.settings.edit` (O A) | Interval of the consent card for known visitors | 15 | P2 |
| `trust.shopify_erasure` | Boolean | `false` | `platform.settings.edit` (O A) | An erasure also asks Shopify to erase the customer (TRU-051) | 15 | P3 |
| `outreach.frequency.min_gap_days` | Integer 0–90 | `7` | `outreach.plays.configure` (O A) | Least days between two marketing mails to one person (gate 7) | 16 | P2 |
| `outreach.frequency.max_per_30_days` | Integer 0–10 | `3` | `outreach.plays.configure` (O A) | Marketing mails per person in 30 days (gate 7) | 16 | P2 |
| `outreach.offer.max_percent` | Integer 0–50 | `20` | `outreach.plays.configure` (O A) | Highest discount of a play, campaign or composed mail (`offer_out_of_range`) | 16 | P2 |
| `outreach.offer.code_prefix` | 2–8 of `A–Z`, `0–9` | The first four letters or digits of the shop slug, upper case | `outreach.plays.configure` (O A) | Prefix of generated discount codes | 16 | P2 |
| `outreach.route.shopify_tags` | Boolean | `false` | `platform.integrations.manage` (S; O A), intent `switch_route` | Sends Flow triggers and segment tags through Shopify (section 10) | 16 | P3 |
| `mail.reply_to` | Confirmed e-mail address | The shop contact address | `mail.sending.manage` (S; O A) | `Reply-To` of the shop's mails | 17 | P1 |
| `mail.send_window` | `{ days: [1–7], from: "HH:MM", to: "HH:MM" }`, shop time | Monday to Saturday, 08:00–20:00 | `mail.sending.manage` (S; O A) | Marketing mails outside it are held (`outside_send_window`) | 17 | P2 |
| `mail.link_allowed_hosts` | Array of host names | `[]` | `mail.sending.manage` (S; O A) | Extra hosts a mail link may target (`link_target_not_allowed`) | 17 | P2 |
| `mail.design` | `classic`; `editorial` [P3] | `classic` | `mail.sending.manage` (S; O A) | Design of rendered mails | 17 | P1 |
| `proof.attribution.window_days` | Integer 7–60 | `30` | `platform.settings.edit` (O A), intent `window` | Attribution window (O38) | 18 | P1 |
| `proof.gross_margin` | Decimal 0.05–0.90 | `0.30` | `platform.settings.edit` (O A), intent `margin` | Margin of the pay-back figures | 18 | P1 |
| `proof.pooling_opt_in` | Boolean | `false` | `proof.pooling.decide` (O A), intent `pooling`; refused without the agreement's pooling clause (`pooling_agreement_missing`) | Joins pooled comparisons | 18 (named in 02) | P1 (rows from P2, 18 4.10) |
| `proof.standing_holdout_share` | `0`, `0.05`, `0.10` | `0` | `proof.tests.manage` (O A), intent `holdout` | Share held out as a standing control | 18 | P2 |
| `notifications.digest_time` | `HH:MM`, shop time | `07:30` | `platform.settings.edit` (O A) | Time of both digests | 19 | P1 |
| `notifications.digest_weekdays` | Array of ISO weekdays 1–7 | `[1,2,3,4,5]` | `platform.settings.edit` (O A) | Days of the desk digest | 19 | P1 |
| `auth.staff_default_role` | `editor`, `viewer` | `editor` | `platform.team.manage` (S; O A) | Role of a staff member seen for the first time (AUT-011) | 21 | P1 |
| `support.access_until` | Timestamp or null | null | `platform.support_access.grant` (S; O): grants 7 days (O31) or ends at once | Unmasks personal data in a support view while in the future (ADM-048) | 21 | P1 |
| `billing.auto_topup` | `{ enabled, meters[], monthly_cap_minor }`, cap at most the capped amount | `{ "enabled": false }` | `billing.topup.approve` (S; O A), intent `set_auto_topup`; the history row is the approval | Automatic top-ups within the cap (BIL-027); none while `billing.usage_spike` is open | 22 | P3 |

Not settings: retention windows are `retention_policies` rows (15, permission `trust.retention.edit`); brand colours and avatar are `brand_tokens` (12, 17); sender identities, sending domains and link hosts are rows of 17; plays' thresholds and control shares are play configuration (16); a member's mail types are `member_preferences.mail_types_off` (19). The website's build switches (`apps/site/site.config.ts`) mirror database values and are not settings ([`30-site.md`](./30-site.md)).

## 15. Feature flags

A flag is a row in `feature_flags` (platform value) with per-shop overrides in `shop_feature_flags`; its value is a boolean, a release stage or a named choice, and every change carries a reason and the operator (foundation 7; changes in the ops console, `/flags`, are audited, section 19). The registry in code holds each key with kind, default and, for release flags, `remove_by`; CI checks it (42 static gate). Kinds and their removal rules:

| Kind | Meaning | Removal |
| --- | --- | --- |
| Phase | Module or capability flag. Off before its phase; while off, the module's routes answer `404 not_found` and its navigation entry is hidden (PRD-002) | At its phase it is rolled out by ring like a release flag (QA-045) and leaves the code by its `remove_by` date, at most 60 days after it reached every shop (QA-046) |
| Release | A noticeable behaviour change: `off` → `internal` (at least 24 hours) → `canary` (at least 48 hours) → `all` (42 4.13) | `remove_by`, at most 60 days after `all` (QA-046) |
| Gate | Off until a named decision or clearance | When the decision is final: on for good, the flag is removed and the behaviour stays; off for good, the flag and its code are removed |
| Operations | A permanent switch: kill switch, route choice, ring | Never; reviewed with the capacity register |

| Key | Kind and values | Default | Purpose | Removal condition | Owner |
| --- | --- | --- | --- | --- | --- |
| `release.ring` | Operations; `internal`, `canary`, `stable`, per shop | `stable`; internal and development shops `internal` | A shop's release audience for panel releases, advisor candidates and release flags; `operator_admin` sets it with a reason | Never | 42 |
| `widget.kill` | Operations; boolean | Off | Stops the widget on every storefront without a deploy | Never | 12 |
| `widget.panel_ring` | Operations; release stage | `stable`; follows `release.ring` unless set | Which panel release a shop receives | Never | 12 |
| `advisor.candidate` | Operations; boolean per shop; follows `release.ring` unless set | Off | Puts named shops on the advisor candidate for 7 days; off withdraws it without a deploy (ADV-076) | Never | 11 |
| `advisor.guided_mode` | Gate; boolean | Off | The guided advisor of O8 option (a): at most 2 rounds, answers of at most 60 words, discovery questions by code | O8 decided after the Phase 0 measurements | 11 |
| `ai.embed_local` | Operations; boolean | Off | The primary embedding route `embed-local` (11 4.2), switched on once it passes measurement 12 of 11 4.17; while off, searches use full text only (ADV-051) | Never | 11; container 40 |
| `advisor.memory` | Phase; boolean | Off | Recall of a linked customer's context | Phase rule | 11 [P2] |
| `advisor.order_status` | Phase; boolean | Off | Tool `get_order_status` at proof level 3 | Phase rule | 11 [P3] |
| `widget.nudges` | Phase; boolean | Off | Proactive nudge (setting `widget.nudge`) | Phase rule | 12 [P2] |
| `widget.finder` | Phase; boolean | Off | Guided-selling finder in the panel | Phase rule | 12 [P3] |
| `brain.rehearsal.score_gate` | Gate; boolean, set by `operator_admin` | Off | The rehearsal's mean score (3.5) also gates go-live, once the judge ranks as merchants do (75 % of pairs over 200 rated conversations) | That evidence reached and the gate kept, or the gate dropped | 13 |
| `catalog.translations` | Phase; boolean | Off | The shop's own translations as document source | Phase rule | 13 [P3] |
| `brain.answer_queue` | Phase; boolean | Off | Answer queue and published answers | Phase rule | 13 [P3] |
| `brain.finders` | Phase; boolean | Off | Guided-selling flows | Phase rule | 13 [P3] |
| `brain.documents` | Phase; boolean | Off | Uploaded documents read by role `ocr` | Phase rule | 13 [P3] |
| `customers.module` | Phase; boolean | Off | Module activation, import, list, detail, X-ray | Phase rule | 14 [P2] |
| `customers.ask` | Phase; boolean | Off | „Fragen zum Kunden“ | Phase rule | 14 [P3] |
| `customers.writeback` | Phase; boolean | Off | Tags and metafields written to Shopify | Phase rule | 14 [P3] |
| `outreach.desk` | Phase; boolean | Off | Desk, plays and personal mails | Phase rule | 16 [P2] |
| `outreach.offers` | Phase; boolean | Off | Offers with discount codes | Phase rule | 16 [P2] |
| `outreach.campaigns` | Phase; boolean | Off | Campaigns | Phase rule | 16 [P3] |
| `outreach.email_tool_route` | Phase; boolean | Off | Campaign route through the merchant's e-mail tool | Phase rule | 16 [P3] |
| `outreach.klaviyo` | Phase; boolean | Off | Klaviyo connection | Phase rule | 16 [P3] |
| `outreach.autopilot` | Phase; boolean | Off | Autopilot for proven plays | Phase rule | 16 [P4] |
| `mail.route.transactional` | Operations; adapter `scaleway`, `lettermint`, `fake` | `scaleway` | Adapter of the transactional stream; class `critical` also fails over by itself (17 4.1) | Never | 17 |
| `mail.route.marketing` | Operations; adapter `lettermint`, `ahasend`, `fake` | `lettermint` | Adapter of the marketing stream; nothing fails over by itself | Never | 17 |
| `mail.domain_connect` | Phase; boolean | Off | Domain Connect button in the sending-domain wizard (MSG-015) | Phase rule, once a DNS host admits the template (17 open point 8) | 17 [P3] |
| `mail.inbound_forward` | Operations; boolean | On | Forwarding of mail sent to a sending domain (`mail.inbound.forward`) | Never | 17 [P2] |
| `proof.stamp_requested_cart` | Gate; boolean | On | Stamp mode `consent_or_requested_cart`; off makes it `consent` in every shop (PRF-003, O38) | Counsel's answer to L3 (41) | 18 |
| `proof.experiments` | Phase; boolean | Off | Time-boxed tests and the standing holdout | Phase rule | 18 [P2] |
| `proof.pooling` | Gate; boolean | Off; refuses to turn on without a `cleared` `legal_clearances` row for `pooling.anonymisation` (SEC-051) | Pooled comparisons | The clearance final | 18 [P1, off; rows from P2] |
| `proof.benchmarks` | Gate; boolean | Off; same clearance | Benchmarks | The clearance final and P3 reached | 18 [P3] |
| `proof.recommendations` | Phase; boolean | Off | Recommended decisions in the report | Phase rule | 18 [P3] |
| `proof.suggestions` | Phase; boolean | Off | Improvement suggestions | Phase rule | 18 [P3] |
| `admin.keyboard_mode` | Phase; boolean | Off | Keyboard mode of the Desk and lists | Phase rule, once single keys are confirmed inside Shopify's frame (19 section 10) | 19 [P3] |
| `admin.blocks` | Phase; boolean | Off | Admin blocks in Shopify's admin | Phase rule | 19 [P3] |
| `onboarding.self_service` | Phase; boolean | Off until P3 | Set-up without concierge | Phase rule | 20 [P3] |
| `onboarding.storefront_scan` | Operations; boolean | On | The storefront scan | Never | 20 |
| `auth.standalone_console` | Phase; boolean | On from P2 | The standalone shell at `app.{{domain}}` with own sign-in | Phase rule | 21 [P2] |
| `auth.api_keys` | Phase; boolean | On from P3 | API keys of the public API | Phase rule | 21 [P3] |
| `billing.self_service` | Phase; boolean | On from P3 | Self-service plan choice; mirrored by the site | Phase rule | 22 [P3] |
| `billing.trial` | Phase; boolean | On from P3 | The trial | Phase rule | 22 [P3] |
| `billing.setup_service` | Phase; boolean | On from P3 | The set-up service add-on | Phase rule | 22 [P3] |
| `billing.extra_shops` | Phase; boolean | On from P3 | Extra shops | Phase rule | 22 [P3] |
| `billing.annual` | Gate; boolean | Off | Annual payment (BIL-048) | The lawyer's answer on the Data Act and verified Shopify refund behaviour | 22 |
| `shopify.events_subscriptions` | Gate; boolean | Off | Shopify's events subscriptions in place of webhooks | Spike B23 has measured their retries | 10 |
| `i18n.shopper.<lang>` | Phase; boolean, one per language | Off | A further shopper language | Phase rule per language | 02 [P4] |

The website mirrors `billing.self_service`, `billing.trial`, `billing.extra_shops` and `billing.annual` in its build switches; a difference for 24 hours raises `site.state_mismatch` ([`30-site.md`](./30-site.md)).

## 16. Entitlement keys

Every key that `entitled(ctx, key)` answers ([`22-billing.md`](./22-billing.md) 4.3). The plans holding a key are those of `plans.json` (22 4.2); a plan inherits its predecessor's keys, so "Start+" means Start, Grow, Scale and Enterprise. The trial holds Grow's keys (`features_of: grow`). Free holds none.

| Rule | Definition |
| --- | --- |
| Check | `billing.loadContext(tx, shopId)` once per request or job step (`edge` caches it 30 s); `entitled(ctx, key)` is a pure lookup. The root loader sends `{ plan_id, state, entitlements, lowest_plan }` for rendering only (ADM-005); the server checks again. |
| Refused action | `403 not_entitled` with `details.key` and `details.lowest_plan` (BIL-011). |
| Screen | State `not_entitled` (ADM-012): the feature, the lowest plan with it (`lowestPlanWith(key)`: the self-service plan of lowest `order` holding the key, else Enterprise) and a link to `/app/plan`; no sample data; the navigation entry stays visible. Example: „Der Eingang ist ab dem Tarif Start enthalten.“ |
| Job | Checks at its start and before its external effect; without the key it ends `skipped`, silently. |
| Before its phase | A key whose phase has not started is never shown as `not_entitled`: the module flag is off and the screen answers `not_found` (PRD-002). |
| Never gated | Data export, consent ledger, erasure, data requests, unsubscribe and confirm links, legal centre, audit log, handovers and the Customer X-ray (BIL-010). |

| Key | Plans | Phase | Asked in | Not entitled shows |
| --- | --- | --- | --- | --- |
| `advisor.live` | Start+ | P1 | 11 admit step; 20 go-live step; every action that sets `advisor.state` to `live` | Go-live check lists `plan_missing`; the go-live action answers `not_entitled` (Start); on loss `system:billing` sets `advisor.state` to `test` |
| `advisor.memory` | Start+ | P2 | 11, before offering `recall_customer_context` (ADV-060) | The tool is not offered; the setting `advisor.memory.enabled` shows `not_entitled` (Start) |
| `advisor.finders` | Start+ | P3 | Activation of a guided-selling flow | The flows screen shows `not_entitled` (Start); activation answers `not_entitled` |
| `widget.branding.removable` | Grow+ | P1 | 12 bootstrap `config.branding` (WGT-034) | The panel keeps the branding; the control on `/settings/advisor` shows `not_entitled` (Grow) |
| `customers.list` | Start+ | P2 | 19 loaders of `/customers*` except the X-ray; 14 `customers.profile.generate` | `/customers` shows `not_entitled` (Start); the X-ray stays; no profiles are generated |
| `desk.enabled` | Start+ | P2 | 16 `outreach.signals.detect` step 1; Desk and composer intents and loaders | The Desk shows `not_entitled` (Start); on loss detection stops, open items expire and `queued` messages return with `plan_changed` (16, 22 4.9) |
| `desk.play.consultation_followup` | Start+ | P2 | 16 precondition `entitlement` of the play and every detection run | The play's switch shows `not_entitled` (Start); switching on fails with `play_not_ready` naming `entitlement`; detection skips the play |
| `desk.play.accessory_gap`, `desk.play.second_purchase` | Grow+ | P2 | As above | As above, naming Grow |
| `desk.play.consumable_due`, `desk.play.high_value_quiet`, `desk.play.setup_help`, `desk.play.back_in_stock`, `desk.play.welcome` | Grow+ | P3 | As above | As above, naming Grow |
| `desk.offers` | Grow+ | P2 | 16 validation of an offer above 0 % in a play, campaign or composed mail | The offer field stays at 0 % with `not_entitled` (Grow); a higher offer answers `not_entitled` |
| `desk.autopilot` | Scale+ | P4 | 16 autopilot policy | The autopilot control shows `not_entitled` (Scale) |
| `campaigns.enabled` | Grow+ | P3 | 16 campaign intents and loaders | Campaigns show `not_entitled` (Grow); on loss running campaigns pause |
| `campaigns.email_tool_route` | Grow+ | P3 | 16 route choice and `outreach.integration.push` | The e-mail-tool route shows `not_entitled` (Grow); the push job skips |
| `proof.reports` | Grow+ | P2 | 18 `proof.report.generate`; report loaders | `/proof/reports` shows `not_entitled` (Grow); no report is generated |
| `proof.tests` | Grow+ | P2 | 18 start of a time-boxed test; test loaders | `/proof/tests` shows `not_entitled` (Grow) |
| `brain.suggestions` | Scale+ | P3 | 18 `proof.suggestions.generate`; the Suggestions screen | `/brain/suggestions` shows `not_entitled` (Scale); the job skips |
| `platform.dedicated_database` | Enterprise | P4 | Ops console only | No merchant screen |

Allowances are not keys: `conversations` (needs `advisor.live`), `ai_mails` and `plays` (need `desk.enabled`), `customer_profiles` (`customers.list`), `guided_selling_flows` (`advisor.finders`), `rehearsal_conversations`, `seats` and `shops` are checked by `billing.checkAllowance` and answer `allowance_reached` or `seat_limit_reached` (section 17).

## 17. Error codes

Every code of the error envelope `{ "error": { "code", "message", "request_id", "details"? } }` (section 1). Codes are `snake_case` without prefix (foundation 7) and stable; `message` is localised. "Shown to": Shopper (widget), Staff (merchant app), Operator (ops console), API client (public API), Visitor (website forms), Recipient (link-host page), Sender (a webhook sender). A route names the codes it returns (sections 2 to 11); 17.2 lists the codes that are results inside the system and never an HTTP answer of their own.

### 17.1 HTTP error codes

| Code | HTTP | Meaning | Shown to | Owner |
| --- | --- | --- | --- | --- |
| `validation_failed` | 422 | The body or a field is invalid; `details.fields[]` with `path` and `code`; also a console write without a reason of 10 characters (ADM-046) | All | 04 |
| `not_found` | 404 | No such resource for this caller, or its module flag is off (PRD-002) | All | 04 |
| `conflict` | 409 | The resource changed since it was read; reload and repeat | Staff | 19; 14, 16 |
| `version_conflict` | 409 | A save named an outdated version | Staff | 17 |
| `rate_limited` | 429 | A limit bucket is spent; `Retry-After` in seconds (21 4.10) | All | 21 |
| `challenge_required` | 409 | A proof-of-work solution is missing, invalid, expired or reused; `details.challenge` holds a new one | Shopper, Visitor | 21 |
| `service_unavailable` | 503 | The database is unreachable; the widget hides (section 1) | Shopper, API client | 04 |
| `unauthenticated` | 401 | No valid session or credential | Staff, Operator, Shopper | 21 |
| `session_token_invalid` | 401 | Shopify's session token or ID token is invalid | Staff | 21 |
| `token_expired` | 401 | The bootstrap token expired; the widget bootstraps again | Shopper (silent) | 21 |
| `grant_invalid` | 401 | The bootstrap grant is invalid or expired | Shopper (silent) | 21 |
| `grant_used` | 409 | The grant was already redeemed; the widget fetches one new grant and retries once | Shopper (silent) | 21 |
| `api_key_invalid` | 401 | The API key is unknown, revoked or expired | API client | 21 |
| `proxy_signature_invalid` | 401 | The App Proxy signature does not verify | Storefront (widget hides) | 10 |
| `proxy_timestamp_stale` | 401 | The App Proxy timestamp is outside ±300 s | Storefront (widget hides) | 10 |
| `webhook_signature_invalid` | 401 | A Shopify or mail-provider signature does not verify; nothing is stored | Sender | 10, 17; 21 |
| `forbidden` | 403 | The principal lacks the permission (`can()`); audited as `auth.permission.denied` | Staff, Operator, API client | 21 |
| `stepup_required` | 403 | A sensitive key needs a step-up within 12 hours | Staff | 21 |
| `shop_inactive` | 403 | Shopper: the token's shop is not active (uninstalled, purged or unknown). Staff: Shopify refused the token exchange for this shop | Shopper, Staff | 21 |
| `membership_suspended` | 403 | The member's membership is suspended | Staff | 21 |
| `last_owner` | 409 | The shop's last active owner cannot leave it (`leave_shop`) | Staff | 21 |
| `origin_not_allowed` | 403 | The origin is not a storefront origin of the shop, or a public-API request carries `Origin` | Shopper, API client | 21 |
| `csrf_origin_mismatch` | 403 | A cookie surface received a write from a foreign origin (AUT-058) | Staff, Operator | 21 |
| `proof_required` | 403 | The action needs a higher proof level of the visitor | Shopper | 21; 12 |
| `link_invalid` | 410 | Static page: the link token is unknown, expired or used | Recipient | 21 |
| `shop_gone` | 410 | Static page: the shop was purged | Recipient | 15 |
| `shop_not_installed` | 404 | App Proxy call for a shop without an active installation | Storefront | 10 |
| `scope_missing` | 409 | The action needs an optional Shopify scope that is not granted; `details.scopes` | Staff | 10; 14 |
| `shopify_reauth_required` | 409 | The shop has no usable Shopify token pair (token state `none`, `reauth_required` or `revoked`) and no session token is at hand; opening the app re-authorises it | Staff | 21 |
| `shopify_token_busy` | 503 | Another process held the token lease for more than 10 s; retryable | Staff; jobs retry | 21 |
| `advisor_unavailable` | 503 | Every route failed, the storefront budget is `hard`, or billing refuses a new conversation; the panel offers the hand-over form and names no cause (WGT-032) | Shopper | 11 |
| `turn_in_progress` | 409 | A turn of this conversation is still running | Shopper (the widget waits) | 11 |
| `conversation_limit_reached` | 409 | The conversation has 30 shopper turns (ADV-021) | Shopper | 11 |
| `ai_budget_exhausted` | 429 | A back-office AI action meets the `hard` or `paused` budget; `Retry-After` names the next budget day (jobs end `blocked` instead) | Staff | 11 |
| `client_outdated` | 426 | The widget's protocol or version is no longer served | Shopper (the widget reloads) | 12 |
| `consent_text_missing` | 404 | No attested consent text for this language and purpose; the form is not offered | Shopper | 15 |
| `consent_text_stale` | 409 | The consent text shown is no longer the current version; the widget loads the current one | Shopper | 15 |
| `country_not_served` | 403 | No active jurisdiction policy for the country (PRD-025, TRU-022) | Staff | 15; 02 |
| `agreement_required` | 409 | The data-processing agreement is not accepted; imports and activations wait | Staff | 15 |
| `brain_check_failed` | 422 | A publish failed the checks of 13 4.10; `details.checks[]`; nothing changed | Staff | 13 |
| `brain_conflict` | 409 | The draft changed since it was loaded | Staff | 13 |
| `rehearsal_running` | 409 | A rehearsal of this shop is running | Staff | 13 |
| `answer_duplicate` | 409 | An active answer has the same fingerprint | Staff | 13 |
| `answer_personal_data` | 422 | The question or answer matches the personal-data check (BRN-070) | Staff | 13 |
| `flow_invalid` | 422 | A guided-selling flow fails its schema or references | Staff | 13 |
| `source_unreadable` | 422 | An uploaded source cannot be read | Staff | 13 |
| `source_too_large` | 413 | An upload exceeds the route's limit | Staff | 13 |
| `catalog_sync_running` | 409 | A catalog import or full reconcile is running | Staff | 13 |
| `pack_not_available` | 409 | The chosen pack has no released version for this shop | Staff | 13 |
| `module_not_active` | 409 | The customers module is not activated | Staff | 14 |
| `merge_not_allowed` | 409 | Rows with different Shopify ids are never merged (CUS-002) | Staff | 14 |
| `erased` | 409 | A side of the action was erased | Staff | 14 |
| `xray_recently_computed` | 429 | The X-ray was computed within the last 24 hours (CUS-036) | Staff | 14 |
| `profile_rejected` | 422 | The generated summary failed the code checks after one retry (CUS-045); no profile stored | Staff | 14 |
| `ask_limit_reached` | 429 | 20 questions per shop and day are used (CUS-052) | Staff | 14 |
| `profiling_objected` | 409 | The person objected to profiling | Staff | 14 |
| `play_not_available` | 409 | The play's phase has not started (PRD-008) | Staff | 02; 16 |
| `play_not_ready` | 409 | A precondition of the play is missing; `details.precondition` | Staff | 16 |
| `already_decided` | 409 | The Desk item is no longer in a state the action accepts (OUT-010) | Staff | 16 |
| `check_failed` | 409 | A check of the draft is `blocked` (OUT-026) | Staff | 16 |
| `gate_refused` | 409 | The gate chain refused; `details.code` is a gate code (17.2) | Staff | 16 |
| `regenerate_limit` | 409 | The item's five regenerations are used | Staff | 16 |
| `schedule_out_of_range` | 422 | The chosen send time is outside the allowed range | Staff | 16 |
| `offer_out_of_range` | 422 | The offer is outside 0 to `outreach.offer.max_percent` | Staff | 16 |
| `audience_invalid` | 422 | An audience names an unknown field, operator or value (OUT-055) | Staff | 16 |
| `campaign_closed` | 409 | The campaign has ended | Staff | 16 |
| `needs_own_domain` | 409 | Marketing mail needs the shop's own sending domain | Staff | 17 |
| `sending_domain_not_ready` | 409 | The sending domain is not `ready` | Staff | 17 |
| `sender_identity_invalid` | 422 | The sender identity breaks its rules | Staff | 17 |
| `sending_paused` | 409 | The shop's marketing sending is paused | Staff | 17 |
| `mail_footer_incomplete` | 422 | A required footer part is missing | Staff | 17 |
| `mail_header_missing` | 422 | A required header is missing | Staff | 17 |
| `mail_too_large` | 422 | The rendered mail exceeds 90,000 bytes | Staff | 17 |
| `mail_lint_failed` | 422 | A render lint failed; `details` names it | Staff | 17 |
| `link_target_not_allowed` | 422 | A link targets a host outside the allowed set (17 4.9, `mail.link_allowed_hosts`) | Staff | 17 |
| `experiment_running` | 409 | A test of this kind is running | Staff | 18 |
| `experiment_invalid` | 422 | The test cannot start, for example without pixel data | Staff | 18 |
| `pooling_agreement_missing` | 409 | The agreement lacks the pooling clause | Staff | 18 |
| `go_live_blocked` | 409 | The go-live check failed; `details.missing` = `[{ code, step }]` with the codes of 17.2 (20 4.10 `onboarding.goLiveCheck`) | Staff | 20 |
| `step_locked` | 409 | The step's prerequisite does not hold | Staff | 20 |
| `step_changed` | 409 | The step changed since it was loaded | Staff | 20 |
| `owner_required` | 403 | The step needs the shop owner | Staff | 20 |
| `not_entitled` | 403 | The plan lacks the feature; `details.key`, `details.lowest_plan` (BIL-011) | Staff, API client | 22 |
| `allowance_reached` | 409 | An allowance of the period is used up; `details.meter` | Staff | 22 |
| `seat_limit_reached` | 409 | The plan's seats are used | Staff | 22 |
| `topup_limit_reached` | 409 | The period's top-ups of this kind are used (`top_up_limits`) | Staff | 22 |
| `topup_cap_exceeded` | 409 | The top-up would exceed the subscription's capped amount | Staff | 22 |
| `plan_change_pending` | 409 | A plan change awaits Shopify's approval or its effective date | Staff | 22 |
| `currency_not_supported` | 422 | Shopify bills the shop in no currency of `plans.json` | Staff | 22 |

Ingress refusals (`413` over the body limit, the maintenance `503`) come from Caddy without the envelope (section 1). `501 unmatched_request` is an answer of the test fakes, not a product code ([`42-quality.md`](./42-quality.md)).

### 17.2 Codes inside the system

**Gate codes** (`trust.checkGates`, [`15-trust.md`](./15-trust.md) 4.5): returned as `details.code` of `gate_refused`, as the returned reason `gate:<code>` and in `outbound_messages`.

| Gate | Condition | Code | Permanent |
| --- | --- | --- | --- |
| 1 | `outreach_master` attestation present | `master_approval_missing` | No |
| 2 | Policy country served | `country_not_served` | Yes |
| 3 | State `subscribed`, read fresh | `consent_withdrawn` · `consent_missing` | Yes · No |
| 4 | Double-opt-in proof | `doi_proof_missing` | No |
| 5 | No suppression | `suppressed` | Yes; no for `soft_bounce_repeated` |
| 6 | No profiling objection | `objection` | Yes |
| 7 | Frequency caps | `frequency_cap` | No |
| 8 | AI-mail allowance | `allowance_reached` | No |
| — | A gate could not be evaluated; fails closed (TRU-030) | `gate_error` | No |

**Delivery results** (`mail.deliver` → `accepted`, `held`, `refused`, `uncertain`; [`17-messaging.md`](./17-messaging.md)): held `outside_send_window`, `warmup_cap_reached`, `sending_paused`; refused `recipient_suppressed`, `gate_stale` (gate check older than 60 s), `mail_content_changed` (content differs from the approved hash), `provider_rejected` with reason `recipient_invalid`, `recipient_blocked`, `sender`, `content`, `quota` or `auth`; uncertain `mail_outcome_uncertain`.

**Returned reasons of Desk items** (`desk_items.returned_reason`, 16): `changed_after_approval`, `check:<key>`, `gate:<code>`, `mail:<code>`, `offer_not_created`, `campaign_ended`, `plan_changed`.

**Tool results** (advisor tools; seen by the model only, 11): `invalid_arguments`, `unknown_ref`, `not_found`, `unavailable`, `variant_required`, `variant_unavailable`, `tool_not_available`, `too_many_calls`, `tool_failed`.

**Go-live `details.missing[].code`** (`onboarding.goLiveCheck`, 20; each entry also names its `step`): `brain_not_ready`, `plan_missing`, `agreement_missing`, `imprint_incomplete`, `privacy_notice_missing`, `consent_text_missing`, `ai_literacy_missing`, `embed_not_seen`, `market_unsupported`, `shop_inactive`, `check_error`.

**Wizard step `state_reason`** (20): `draft_pending`, `agreement_required`, `owner_required`, `dns_pending`.

**AI call results** (`ai.call`, 11): `ai_budget_exhausted` (before any provider call), `ai_output_invalid` (structured output invalid twice; the job retries with back-off, then dead-letters).

## 18. Alert codes and notification types

### 18.1 Rules

| Rule | Definition |
| --- | --- |
| Raising | `platform.alert(code, { shopId, subjectType, subjectId, details })` upserts one `alerts` row by `dedupe_key`. vmalert rules raise the infrastructure codes. `platform.alerts.evaluate` (every minute) pushes firing rows to Alertmanager with `endsAt` five minutes ahead (40 4.11). |
| Code | `<module>.<condition>`, CHECK `^[a-z0-9_]+(\.[a-z0-9_]+)+$`. Every code is registered in `packages/platform/alerts/registry.ts` with severity, audience, runbook and owner chapter. CI fails on an unregistered code or a missing runbook (OPS-071, OPS-093, QA-029, DOC-026). |
| Severity | `warning` or `critical`. A code with two thresholds registers both; the row carries the one reached. The owner chapter sets the severity (40 4.11); this section fills it where the owner named none. |
| Audience `operator` | Alertmanager routes by `infra/oncall.yaml`: `critical` → ntfy at top priority and mail; `warning` → mail and the ops console. Acknowledging silences for 2 hours; a `critical` alert unacknowledged after 30 minutes pages the stand-in. A `critical` alert reaches the on-call phone within 5 minutes (OPS-071). Alerts raised under the internal shop are operator alerts. |
| Audience `shop` | The notifications subscriber writes one `notifications` row with type = the code for owners and admins (19 4.7, row "alert code of a module"; not mandatory; one mail, one reminder after 72 hours, then none). Alertmanager routes these rows to the ops console only: no mail and no page to the operator. The in-app style follows the severity. |
| Console | The ops console shows every open alert of both audiences, per shop on `/tenants/:shopId` and in total on `/health`. |
| Ending | A row resolves when its condition clears. `mail.provider_step_up_frozen`, `mail.provider_paused`, `billing.usage_spike` and `platform.abuse_notice` end only when an operator resolves them (17 4.11, 22, 40 4.15); a `trust.erasure_failing` raised by a provider's `manual` answer ends only through `confirm_provider_deletion` (15 4.14). |
| Budget codes | `ai.budget_soft` and `ai.budget_hard` carry `subject_type = 'ai_budget'` and `subject_id` = the budget key. Only budget key `storefront` writes a shop notification; `backoffice`, `evaluation` and `test` stay in the ops console. |
| Runbook | `docs/runbooks/<name>.md`, template of 31 4.10. The table names one runbook per code; 18.4 lists the runbooks this section adds. |

### 18.2 Alert codes

Audience: Op = `operator`, Shop = `shop`. "(D)" marks a code, severity or runbook defined in section 22.

| Code | Condition | Severity | Audience | Runbook | Owner |
| --- | --- | --- | --- | --- | --- |
| `platform.site_down` | A public host fails 3 probes | critical | Op | `platform-degraded` (D) | 40 |
| `platform.link_host_down` | The sample link host fails 3 probes | critical | Op | `platform-degraded` (D) | 40 |
| `platform.db_primary_down` | Primary unreachable for 1 minute | critical | Op | `db-failover` | 40 |
| `platform.db_replication_lag` | Above 60 s for 5 minutes → warning; above 15 minutes → critical | warning, critical | Op | `platform-degraded` (D) | 40 |
| `platform.wal_archive_failing` | Oldest unarchived WAL above 5 minutes, or pgBackRest `check` failed | critical | Op | `wal-archive-failing` | 40 |
| `platform.backup_missing` | No full backup in 8 days or no differential in 26 hours | warning | Op | `wal-archive-failing` (D) | 40 |
| `platform.restore_drill_missing` | No restore drill in 35 days | warning | Op | `db-restore` (D) | 40 |
| `platform.disk_high` | Above 70 % → warning; above 85 % or full within 24 hours → critical | warning, critical | Op | `disk-full` | 40 |
| `platform.node_down` | Node silent for 3 minutes; critical at size S, otherwise warning | warning, critical | Op | `node-lost` | 40 |
| `platform.memory_high` | Below 10 % free memory for 10 minutes, or an OOM kill | warning | Op | `platform-degraded` (D) | 40 |
| `platform.db_connections_high` | Above 80 % of `max_connections`, or pool waits above 5 s | warning | Op | `platform-degraded` (D) | 40 |
| `platform.http_5xx_rate` | Above 2 % of at least 50 requests in 5 minutes, per role | critical | Op | `platform-degraded` (D) | 40 |
| `platform.latency_high` | `edge` p95 outside streams above 1 s for 10 minutes | warning | Op | `platform-degraded` (D) | 40 |
| `platform.queue_backlog` | Oldest ready job above 10 minutes → warning; above 30 minutes → critical | warning, critical | Op | `queue-backlog` | 40 |
| `platform.job_dead` | A job reached the dead letter (section 12.1) | warning | Op | `queue-backlog` | 40 |
| `platform.tls_expiring` | Certificate below 14 days → warning; below 3 days → critical | warning, critical | Op | `certificate-failing` | 40 |
| `platform.tls_issuance_failing` | 5 failed issuances for one host within an hour | warning | Op | `certificate-failing` | 40 |
| `platform.clock_skew` | A host's clock skew above 1 second (OPS-082) | warning | Op | `platform-degraded` (D) | 40 |
| `platform.probe_down` | The external probe on `probe-1` stops reporting | warning | Op | `platform-degraded` (D) | 40 |
| `platform.infra_drift` | The nightly OpenTofu plan or the Ansible baseline check reports drift (OPS-020, OPS-091) | warning | Op | `platform-degraded` (D) | 40 |
| `platform.egress_denied` | A role called a host outside `infra/egress.yaml` (OPS-006) | warning | Op | `security-incident` (D) | 40 |
| `platform.deploy_failed` | A deployment did not finish | warning | Op | `deploy-failed` | 40 |
| `platform.capacity_high` | A `capacity_limits` row at its threshold → warning; at 90 % → critical | warning, critical | Op | `capacity-high` (D) | 40 |
| `platform.capacity_unchecked` | A `manual` capacity row past `review_before` | warning | Op | `capacity-high` (D) | 40 |
| `platform.error_spike` | A new error group above 50 events in 10 minutes | warning | Op | `platform-degraded` (D) | 40 |
| `platform.release_rolled_back` | The release watch rolled a release back automatically (42 4.12) | critical | Op | `deploy-failed` (D) | 42 |
| `platform.release_watch_failed` | Release-watch metrics unreadable for 5 minutes; no rollback | critical | Op | `deploy-failed` (D) | 42 |
| `platform.perf_budget_breach` | A budget of 42 4.15 breached in production for one hour (QA-049) | warning | Op | `platform-degraded` (D) | 42 |
| `platform.error_budget_spent` | An SLO's 30-day error budget is spent (QA-056 applies) | warning | Op | `platform-degraded` (D) | 42 |
| `platform.monitoring_heartbeat_missing` | The monitoring heartbeat to Gatus on `probe-1` missing for 5 minutes | critical | Op | `platform-degraded` (D) | 40 |
| `platform.abuse_notice` | A new message at the notice mailbox `notices@{{domain}}` (OPS-095); ends only when an operator resolves it | critical | Op | `provider-notice` | 40 |
| `platform.region_violation` | `platform.region.assert` finds a server, volume, bucket, AI route or mail route outside the register (SEC-012) | critical | Op | `region-violation` | 41 |
| `platform.register_stale` | A register entry's `verified_at` older than 12 months | warning | Op | `region-violation` (D) | 41 |
| `platform.support_overdue` | A support request without a first response at `due_at` (DOC-043) | warning | Op | `support-overdue` | 31 |
| `platform.deadline_near` (D) | An `open` `platform_deadlines` row due within 90 days (ADM-050) | warning | Op | `version-watch` (D) | 19 |
| `site.state_mismatch` | `/site-state.json` has differed from the database for 24 hours, checked hourly (WEB-009) | warning | Op | `deploy-failed` (D) | 30 |
| `shopify.admin_api_forbidden` | An Admin API `403` (SHP-006) | critical | Op | `shopify-forbidden` | 10 |
| `shopify.api_version_mismatch` | `X-Shopify-API-Version` differs from the requested version (SHP-045) | warning (D) | Op | `shopify-sync` (D) | 10 |
| `shopify.token_degraded` | Token state `refresh_failing` for 60 minutes | warning (D) | Op | `shopify-sync` (D) | 10 |
| `shopify.token_reauth_required` | Token state `reauth_required` after a rejected refresh token (SHP-017) | critical (D) | Shop | `shopify-sync` (D) | 10 |
| `shopify.webhooks_silent` | No webhook for a shop for 48 hours while the reconcile found changes (SHP-034) | warning (D) | Shop | `shopify-webhooks-silent` | 10 |
| `shopify.webhooks_platform_silent` | No verified webhook for 15 minutes from any of 10 or more active shops (SHP-035) | critical | Op | `shopify-webhooks-silent` | 10 |
| `shopify.webhook_signature_failures` | 5 webhook signature failures within 10 minutes (SHP-035) | warning (D) | Op | `shopify-webhooks-silent` (D) | 10 |
| `shopify.reconcile_late` | No complete reconcile for 36 hours | warning (D) | Shop | `shopify-sync` (D) | 10 |
| `shopify.bulk_idle` | No successful bulk query for 21 days (SHP-030) | warning (D) | Op | `shopify-sync` (D) | 10 |
| `shopify.outbox_dead` | A `shopify_outbox` row turned `dead` (SHP-043) | warning (D) | Shop | `consent-sync-failing` (D) | 10 |
| `shopify.erasure_burst` | More than 20 Shopify-started erasures for one shop within an hour; still processed | warning (D) | Op | `shopify-sync` (D) | 10 |
| `shopify.purge_trigger_missing` | A shop uninstalled for 72 hours without a purge order (SHP-054) | warning (D) | Op | `shopify-sync` (D) | 10 |
| `ai.provider_refused` | The first provider answer that signals a refused quota, a spend limit or an invalid key; raised within 60 seconds (ADV-009) | critical | Op | `provider-refused` | 11 |
| `ai.route_degraded` | A route with 5 failures within 60 seconds is skipped for 60 seconds (ADV-068) | warning (D) | Op | `ai-route-down` | 11 |
| `ai.budget_soft` | A budget at its soft share: `storefront` 60 %, `backoffice` 60 %, `evaluation` 80 % | warning (D) | Shop | `ai-route-down` | 11 |
| `ai.budget_hard` | A budget at its hard limit; `storefront` → service mode `handover_only` (ADV-069) | critical (D) | Shop | `ai-route-down` | 11 |
| `ai.spend_rate` | A workspace's last hour, projected over the month, above 80 % of its limit | warning (D) | Op | `provider-refused` (D) | 11 |
| `ai.cost_per_conversation` | A shop's 7-day median cost per conversation above €0.13 | warning (D) | Op | `cost-review` (D) | 11 |
| `advisor.flag_rate` | A flag's rate for a shop or release doubles against the previous 7 days | warning (D) | Op | `brain-bad-publication` (D) | 11 |
| `advisor.mirror_stale` | The last complete reconcile is over 26 hours old; cards omit the availability label | warning (D) | Op | `shopify-sync` (D) | 11 |
| `advisor.eval_drift` | A sentinel (nightly) or full (weekly) evaluation run misses (QA-032) | warning (D) | Op | `brain-bad-publication` (D) | 42 |
| `advisor.candidate_withdrawn` | The advisor candidate withdrawn after 24 hours and 100 turns: a flag rate 3 points above `stable`, `refused` or `advisor_unavailable` doubled, median cost up 30 %, or a confirmed bypass | warning (D) | Op | `brain-bad-publication` (D) | 42 |
| `widget.release_stopped` | A panel release's error beacons above twice `stable`'s rate for 30 minutes | warning | Op | `widget-rollback` | 42 |
| `widget.release_withdrawn` | Above four times `stable`'s rate, or above 10 per 1,000 with 200 bootstraps, for 30 minutes | critical | Op | `widget-rollback` | 42 |
| `widget.bootstrap_drop` | Bootstraps 60 % below the same hour last week for 30 minutes, with 100 expected | critical | Op | `widget-rollback` | 42 |
| `catalog.import_failed` | The catalog import or a reconcile of the catalog failed | warning (D) | Shop | `shopify-sync` (D) | 13 |
| `widget.not_visible` | The Health check „Widget sichtbar“ ("widget visible") of 19 7.3 is red; raised while it stays red (19 10, O44 d) | warning | Shop | `shopify-sync` | 12 |
| `customers.import_failed` [P2] | The Health check „Kundenimport“ ("customer import") of 19 7.3 is red; raised while it stays red (19 10, O44 d) | warning | Shop | `shopify-sync` | 14 |
| `catalog.embed_refused` | A quota or billing refusal of the embedding route stops the embed job (BRN-022) | warning (D) | Op | `provider-refused` (D) | 13 |
| `brain.draft_failed` | Draft generation failed; an empty draft lists every gap | warning (D) | Op | `ai-route-down` (D) | 13 |
| `brain.pack_upgrade_failed` | A pack upgrade failed after its retries; the shop keeps its pack version | warning (D) | Op | `brain-bad-publication` (D) | 13 |
| `trust.journal_backlog` | Unexported journal rows older than 5 minutes → warning; older than 10 minutes → critical (TRU-056) | warning, critical | Op | `queue-backlog` (D) | 15 |
| `trust.retention_step_failed` | A retention step failed; the other steps continue (TRU-055, TRU-070) | warning | Op | `queue-backlog` (D) | 15 |
| `trust.request_overdue` | A data request 3 days before its deadline without an answer (TRU-041) | critical | Op | `data-request-overdue` | 15 |
| `trust.erasure_failing` (D) | An erasure (15 4.11) still failing 24 hours after it started; a mail provider's `manual` answer to an erasure, a purge or the monthly retention batch, one per provider and purge or month (15 4.12, 4.14) | warning; critical for a purge (due 30 days after the uninstall) | Op | `data-request-overdue` | 15 |
| `trust.shopify_erasure_unconfirmed` | An erasure requested at Shopify (tombstone `requested`) without `customers/redact` or `customers/delete` for more than 10 days (15 4.11); P3 | warning | Shop | `data-request-overdue` | 15 |
| `trust.agreement_objected` | An owner or admin objected to an announced agreement version or sub-processor change (TRU-071); ends with the withdrawal or at `effective_on` | warning | Op | `legal-version` | 15 |
| `mail.domain_dns_failing` | 3 failed DNS checks of a ready sending domain, 10 minutes apart; marketing paused until green (MSG-012) | warning (D) | Shop | `mail-reputation` (D) | 17 |
| `mail.sending_paused` | A shop's marketing paused by a signal of the reputation table (17 4.11) | critical (D) | Shop | `mail-reputation` | 17 |
| `mail.outcome_uncertain` | A message stays `uncertain` after reconcile and waits for a person | warning (D) | Op | `mail-delivery` (D) | 17 |
| `mail.quota_high` | A provider's monthly quota at 70 % → warning; at 95 % → critical, marketing held (MSG-042) | warning, critical (D) | Op | `capacity-high` (D) | 17 |
| `mail.webhook_silent` | Mails accepted, no provider event for 24 hours | warning (D) | Op | `mail-delivery` (D) | 17 |
| `mail.provider_step_up_frozen` | A provider account's complaints above 0.08 % of delivered in 7 days; every step-up frozen | warning (D) | Op | `mail-reputation` (D) | 17 |
| `mail.provider_paused` | A provider account's complaints above 0.2 %; all marketing on it paused | critical (D) | Op | `mail-reputation` (D) | 17 |
| `mail.provider_unavailable` (D) | The transactional provider refuses definitely for 60 seconds, so class `critical` fails over; or a provider account is suspended | critical | Op | `provider-refused` | 17 |
| `billing.subscription_mismatch` | `billing.subscription.sync` finds a difference from Shopify (BIL-033) | warning (D) | Op | `billing-sync-failing` (D) | 22 |
| `billing.counter_drift` | The hourly recount differs from `used` (BIL-018) | warning (D) | Op | `billing-sync-failing` (D) | 22 |
| `billing.currency_missing` | Shopify accepts neither EUR nor a listed currency for the shop | warning (D) | Op | `billing-sync-failing` (D) | 22 |
| `billing.cancel_failed` | The cancellation to Free fails; retried every 10 minutes | critical (D) | Op | `billing-sync-failing` (D) | 22 |
| `billing.usage_spike` | One hour's counted conversations above 50 and five times the shop's hourly mean of the previous 7 days; top-ups wait | warning (D) | Op | `cost-review` (D) | 22 |
| `billing.cost_ratio` | A shop's AI cost in a usage period above 35 % of its plan's net list price, or €10 in a calendar month on Free (BIL-046) | warning (D) | Op | `cost-review` (D) | 22 |
| `billing.rehearsal_over_allowance` | A rehearsal run starts beyond the shop's available rehearsal units, before P3 or in concierge mode (22 4.5) | warning | Op | `onboarding-follow-up` | 22 |
| `onboarding.stalled` | A concierge shop's step without progress for 7 days (ONB-077) | warning (D) | Op | `onboarding-follow-up` (D) | 20 |
| `onboarding.dropoff` | A step's 28-day completion rate below 60 % over at least 10 shops (ONB-078, P3) | warning (D) | Op | `onboarding-follow-up` (D) | 20 |
| `onboarding.privacy_block_missing` | The weekly read of `legal.privacy_url` finds no marker of the privacy-policy block (20 4.8); raised while it stays missing | warning | Shop | `onboarding-follow-up` | 20 |
| `onboarding.offer_missing` | A concierge shop reached step 8 without an `offered` subscription (20 4.10); raised until an offer exists | warning | Op | `onboarding-follow-up` | 20 |
| `auth.limiter_fault` | A fault of the rate limiter; the request passes (AUT-055) | warning | Op | `platform-degraded` (D) | 21 |
| `auth.token_exchange_rejected` | Shopify rejected 3 token exchanges in a row | critical | Op | `shopify-sync` (D) | 21 |
| `auth.refresh_expiring` | A Shopify refresh token within 30 days of expiry | warning | Op | `shopify-sync` (D) | 21 |
| `auth.session_flood` (D) | Bucket `widget.session.shop` exceeded: 5 times the shop's median hour of new visitors | warning | Op | `cost-review` | 21 |
| `auth.invalid_flood` (D) | Bucket `link.invalid` (30 invalid tokens per 10 minutes) or `webhook.invalid` (20 invalid signatures per minute) exceeded for one `ip_hash` | warning | Op | `security-incident` | 21 |
| `auth.app_record_mismatch` | A Shopify webhook, App Proxy request or session token verifies only with the secret of an app record other than the shop's own; refused (AUT-067) | critical | Op | `security-incident` | 21 |
| `proof.report_failed` (D) | A monthly report still `failed` after 24 hourly retries | warning | Op | `queue-backlog` | 18 |

### 18.3 Notification types

Recipients: O owner, A admin, E editor. A type that is not mandatory can be switched off per member (`member_preferences.mail_types_off`); a mandatory one cannot (ADM-033). Mails go through `platform.notification.send` with template `staff_notice` (17), class `critical` for legal and billing types, else `standard`. An unresolved condition sends one mail, one reminder after 72 hours, then none.

| Type | Trigger | In app | Mail to | Mandatory | Phase | Owner of the trigger |
| --- | --- | --- | --- | --- | --- | --- |
| `billing.allowance` | Allowance at 80 % and 100 %; advisor paused; `billing.topup.charged`, `billing.topup.failed` | warning, critical | O A | Yes | P1 | 22 |
| `billing.plan` | `billing.trial.ending`; `billing.plan.changed` (changed, a change scheduled, billing frozen) | warning | O A | Yes | P1 | 22 |
| `trust.attestation` | `trust.attestation.required` | critical | O A | Yes | P1 | 15 |
| `trust.request` | `trust.request.received`; again 7 days before its deadline | critical | O A | Yes | P1 | 15 |
| `onboarding.progress` | A set-up step done or waiting; the mails `onboarding.welcome`, `onboarding.draft_ready`, `onboarding.reminder`, `onboarding.live` of 20 4.12 | info | As 20 4.12 (installing member; members who opened the wizard; O A) | No | P1 | 20 |
| `onboarding.owner_action` | An owner-only act waits | warning | O | Yes (legal) | P1 | 20 |
| `security.incident` | An `incident_notices` row for the shop; the banner stays until a member chooses „Gelesen“ / "Acknowledge"; template `security_incident_notice` | critical | O A | Yes | P1 | 41 |
| `platform.incident` | `platform.status_incident.posted` at level `major` or `critical`; the banner with the next update time stays until resolved | warning (`major`), critical (`critical`) | O A, only for `critical` | For `critical` | P1 | 31 |
| `platform.restriction` | `mail.sending_pause.imposed` (17 4.11) or `platform.shop.suspended` (10 §5); the banner of 19 4.7 with the reason and the support address stays until the pause is lifted or the shop reinstated | critical | O | Yes | P2 | 17, 10 |
| Alert code of audience `shop` (18.2) | The alert fires; it backs a failing Health check of 19 7.3 | By severity | O A | No | P1; P2 for the codes of P2 checks | Code's owner |
| `advisor.handover` | `advisor.handover.requested` | info | O A E | No | P1 | 11 |
| `support.view` | A support view started (`auth.impersonation.started`) | — | O | No | P1 | 21 |
| `digest.weekly` | Monday: the weekly digest of 02 4.2, built by `outreach.digest.send` at `notifications.digest_time` | — | O A E | No | P1 | 19 |
| `digest.desk` | Daily on `notifications.digest_weekdays`: drafts waiting per play, items expiring today | — | E | No | P2 | 16 |
| `proof.report` | `proof.report.ready` | info | O A | No | P2 | 18 |
| `proof.test` | `proof.experiment.concluded` | info | O A | No | P2 | 18 |
| `brain.answer_unpublished` | An erasure re-check unpublished a published answer (BRN-070) | warning | O A E | No | P3 | 13 |
| `customers.xray` (D) | `customers.xray.ready`: „Kundenanalyse fertig“ / "Customer X-ray ready" (14 4.1 step 5) | info | O A | No | P2 | 14 |
| `mail.domain` (D) | `mail.domain.verify` has not verified the sending domain 24 hours and 7 days after the records were shown (17 4.4 step 7) | warning | O A | No | P2 | 17 |

### 18.4 Runbooks added

31 4.10 lets the owner chapter write the content. These runbooks are named here so that every code links one (OPS-093); their first five steps are in 40 4.14 (`platform-degraded`, `capacity-high`) and in section 8 of chapters 10, 22, 17, 20 and 19.

| Runbook | Codes | Owner |
| --- | --- | --- |
| `platform-degraded` | `platform.site_down`, `platform.link_host_down`, `platform.db_replication_lag`, `platform.memory_high`, `platform.db_connections_high`, `platform.http_5xx_rate`, `platform.latency_high`, `platform.clock_skew`, `platform.probe_down`, `platform.infra_drift`, `platform.error_spike`, `platform.perf_budget_breach`, `platform.error_budget_spent`, `platform.monitoring_heartbeat_missing`, `auth.limiter_fault` | 40 |
| `capacity-high` | `platform.capacity_high`, `platform.capacity_unchecked`, `mail.quota_high` | 40 |
| `shopify-sync` | `shopify.api_version_mismatch`, `shopify.token_degraded`, `shopify.token_reauth_required`, `shopify.reconcile_late`, `shopify.bulk_idle`, `shopify.erasure_burst`, `shopify.purge_trigger_missing`, `advisor.mirror_stale`, `catalog.import_failed`, `widget.not_visible`, `customers.import_failed`, `auth.token_exchange_rejected`, `auth.refresh_expiring` | 10 |
| `cost-review` | `ai.cost_per_conversation`, `billing.usage_spike`, `billing.cost_ratio`, `auth.session_flood` | 22 |
| `mail-delivery` | `mail.outcome_uncertain`, `mail.webhook_silent` | 17 |
| `onboarding-follow-up` | `onboarding.stalled`, `onboarding.dropoff`, `onboarding.privacy_block_missing`, `billing.rehearsal_over_allowance`, `onboarding.offer_missing` | 20 |
| `version-watch` | `platform.deadline_near` | 19 |

## 19. Audit events

### 19.1 Rules

| Rule | Definition |
| --- | --- |
| Writer | `platform.audit` is the only writer of both tables. It writes in the transaction of the change it records and accepts ids and codes only (AUT-062). Run-time roles hold `INSERT` and `SELECT` only (AUT-063). Both tables keep rows 24 months (`fixed`); rows leave only through `audit_purge` (01 §6), which `platform.retention.run` calls. |
| Table | An event that concerns exactly one shop goes to that shop's `audit_log`. An event that concerns no shop or several goes to `platform_audit_log`, with the shops in `shop_ids` (03). The tables below name the usual table; this rule decides for each row. |
| Columns | `actor_kind` (`shopify_staff`, `account`, `operator`, `shopper`, `api_key`, `shopify`, `mail_provider`, `link`, `system`), `actor_id` (`system:<module>` for `system`), `impersonator_id`, `event`, `outcome` (`success`, `denied`, `failure`), `reason_code`, `target_type`, `target_id`, `request_id`, `ip_hash`, `details` (ids, codes and counts; never names, addresses or free text). |
| Reason (D) | Every operator-console write carries a typed reason of at least 10 characters (ADM-046). It is stored in `reason`: `platform_audit_log.reason`, and a new `audit_log.reason` (text, nullable, pii `content`). `platform.audit` sets `audit_log.reason` for operator writes, copies the session's `acting_reason` into every row written in a support view, and stores the reason of `trust.suppression.lifted` (TRU-028). `reason` is the only free-text column. |
| Shop view | `/app/trust/audit` and `GET /v1/audit-log` show the shop's `audit_log` rows (AUT-065). A row with `actor_kind = 'operator'` or an `impersonator_id` shows as „Support“ / "Support" with its `reason`. |
| Denial | A refusal by `requirePermission` (AUT-026), an act refused to an impersonating operator (AUT-023, BIL-047) and a refused step-up write a row with outcome `denied` and the error code in `reason_code`. |
| Volume | `auth.signature.invalid` writes one row per source and minute with `details.count`. `data.personal.read` writes at most one row per actor, subject and hour (SEC-021). |

### 19.2 Events of one shop (`audit_log`)

(D) marks an event name defined in section 22.

| Event | Written when | Actor kinds | Target (`target_type`) | Data recorded (`details` unless named) | Owner |
| --- | --- | --- | --- | --- | --- |
| `auth.staff.first_seen` | A Shopify staff member opens the app for the first time | `shopify_staff` | `membership` | Role given (`auth.staff_default_role`) | 21 |
| `auth.membership.role_changed` | A member's role changes | `shopify_staff`, `account` | `membership` | Old and new role | 21 |
| `auth.membership.suspended`, `auth.membership.reactivated`, `auth.membership.removed` | A membership is suspended, reactivated or removed | `shopify_staff`, `account`, `system` | `membership` | Cause code | 21 |
| `auth.invitation.created`, `auth.invitation.revoked` | An invitation is created or revoked | `shopify_staff`, `account` | `invitation` | Role | 21 |
| `auth.invitation.accepted` | An invitation is accepted | `account` | `invitation` | Membership id | 21 |
| `auth.signin.succeeded`, `auth.signin.failed` | A sign-in at `app.{{domain}}` succeeds or fails; written in the shop the session opens, else in `platform_audit_log` (also for realm `ops`) | `account`, `operator` | `user` | Method (`passkey`, `email_link`, `totp`, `recovery_code`), realm; `reason_code` on failure | 21 |
| `auth.factor.added`, `auth.factor.removed` | A passkey, TOTP or recovery-code set is added or removed; a security notice goes out (AUT-020) | `account`, `operator` | `factor` | Factor kind | 21 |
| `auth.account.reset` | An owner or admin resets a member who lost every factor (AUT-019) | `shopify_staff`, `account` | `user` | Counts of deleted factors and sessions | 21 |
| `auth.account.email_changed` [P2] | The confirming `POST` of an address-change link (AUT-070); an operator's goes to `platform_audit_log` | `account`, `operator` | `user` | Realm and the operator who started it; never an address | 21 |
| `auth.session.revoked` | A session ends by sign-out elsewhere, removal, reset or a raised `token_epoch` | `account`, `operator`, `system` | `session` | Cause code | 21 |
| `auth.stepup.succeeded`, `auth.stepup.failed` | A step-up for a sensitive permission | `shopify_staff`, `account`, `operator` | `user` | Method, permission key | 21 |
| `auth.permission.denied` | A permission check refuses (outcome `denied`) | Every authenticated kind | The route's resource | Permission key, `intent`, `details.impersonating`; `reason_code` (`forbidden`) | 21 |
| `auth.impersonation.started`, `auth.impersonation.ended` | An operator starts (`start_support_view`) or ends a support view | `operator` | `shop` | Role (`viewer`, `editor`), `acting_until`; `reason` | 21 |
| `auth.support_access.granted`, `auth.support_access.ended` | An owner grants support access for 7 days or ends it | `shopify_staff`, `account` | `shop` | `support.access_until` | 21 |
| `auth.shopper.linked`, `auth.shopper.link_refused`, `auth.shopper.unlinked` | A redeemed one-time grant links a visitor to a customer, is refused, or a link ends | `shopper`, `link` | `customer` | Visitor id; `reason_code` on refusal | 21 |
| `auth.shopify_token.exchanged` | A token exchange stores an offline token | `shopify_staff`, `system` | `shop_installation` | Token state, granted scope count | 21 |
| `auth.shopify_token.state_changed` | The token state changes (`refresh_failing`, `reauth_required`, back to `ok`) | `system` | `shop_installation` | Old and new state, cause code | 21 |
| `auth.api_key.created`, `auth.api_key.revoked` [P3] | An API key is created or revoked | `shopify_staff`, `account` | `api_key` | Key id, scopes | 21 |
| `auth.export_link.issued`, `auth.export_link.downloaded`, `auth.export_link.refused` | An export link is issued, used, or refused (expired, used, wrong account) | `system`, `shopify_staff`, `account`, `link` | `export` | Export kind; `reason_code` on refusal | 21 |
| `auth.signature.invalid` | A signed request fails its check; in `platform_audit_log` while the shop is unknown | `shopify`, `mail_provider`, `link` (the claimed source) | `webhook` or the link kind | `count`, key id, source | 21 |
| `data.personal.read` | A read of one person's stored data by a member, operator, signed-in shopper or API client (SEC-021) | `shopify_staff`, `account`, `operator`, `shopper`, `api_key` | `customer`, `conversation`, `customer_list`, `export`; website requests: 19.3 | `surface` (`app`, `widget`, `api`, `ops`) | 41 |
| `trust.consent.recorded` | A member records an opt-out or objection a customer asked for | `shopify_staff`, `account`, `operator` | `customer` | Change (`state`, `objection`), new state code, source code | 15 |
| `trust.suppression.lifted` | A member lifts a bounce suppression (TRU-028) | `shopify_staff`, `account` | `suppression` | Suppression kind; `reason` | 15 |
| `trust.text.attested` | An owner or admin confirms a legal text | `shopify_staff`, `account` | `attestation` | Text key, version, locale | 15 |
| `trust.attestation.revoked` | An attestation is revoked | `shopify_staff`, `account`, `system` | `attestation` | Text key, version, cause code | 15 |
| `trust.agreement.accepted` | The data-processing agreement is accepted | `shopify_staff`, `account` | `agreement` | Agreement version | 15 |
| `trust.terms.accepted` | The terms are accepted, with the agreement or a newer terms version alone (TRU-062) | `shopify_staff`, `account` | `attestation` | Terms version, language | 15 |
| `trust.agreement.objected`, `trust.agreement.objection_withdrawn` | An objection to an announced agreement version or sub-processor change is recorded or withdrawn (`object`, `withdraw_objection`; TRU-071) | `shopify_staff`, `account` | `agreement` | Announced agreement or register version, `effective_on` | 15 |
| `trust.request.closed` | A data request is closed | `shopify_staff`, `account`, `system` | `dsr_request` | Kind, outcome code | 15 |
| `trust.person.erased` | `trust.erasePerson` completes | `shopify_staff`, `account`, `shopify`, `system` | `customer` | Trigger, request id | 15 |
| `trust.retention.changed` | A retention window changes | `shopify_staff`, `account` | `retention_policy` | Class, old and new window (0 disables) | 15 |
| `trust.export.downloaded` | A shop or person export is downloaded | `shopify_staff`, `account`, `link` | `export` | Export kind | 15 |
| `trust.switch.announced`, `trust.switch.withdrawn` | The owner announces a Data Act switch or withdraws it (`announce_switch`, `withdraw_switch`) | `shopify_staff`, `account` | `shop` | Transition end | 41 |
| `customers.activated` [P2] | An owner or admin activates the module (`activate`) | `shopify_staff`, `account` | `shop` | — | 14 |
| `customers.merged` [P2] | Two customers are merged (CUS-058) | `shopify_staff`, `account` | `customer` (survivor) | Merged customer id, candidate id | 14 |
| `customers.kept_apart` [P2] | A merge candidate is kept apart | `shopify_staff`, `account` | `merge_candidate` | — | 14 |
| `customers.asked` [P3] | A member asks a question about one customer | `shopify_staff`, `account` | `customer` | Source counts only (CUS-051) | 14 |
| `mail.sending_pause.lifted` (D) [P2] | A person with `mail.sending.manage` or an operator lifts a pause (MSG-052) | `shopify_staff`, `account`, `operator` | `sending_pause` | Pause cause code, new cap | 17 |
| `mail.sending_pause.imposed` [P2] | An `operator_admin` pauses a shop's marketing (`impose_sending_pause`, MSG-052) | `operator` | `sending_pause` | Case reference; `reason` | 17 |
| `shopify.mutation.sent` (D) | `withAdminClient` runs an Admin API mutation | `system`, or the member whose act caused it | `shopify_mutation` | Operation name, outbox row id, user-error codes; `outcome` | 10 |
| `billing.plan.chosen` (D) | Intent `choose_plan`, or `start_now` [P3] | `shopify_staff`, `account` | `subscription` | Plan key, interval, intent | 22 |
| `billing.offer.accepted` (D) | Intent `accept_offer` | `shopify_staff`, `account` | `billing_offer` | Plan key | 22 |
| `billing.change.cancelled` (D) | Intent `cancel_scheduled_change` | `shopify_staff`, `account` | `subscription` | The cancelled plan key | 22 |
| `billing.topup.requested` (D) [P3] | Intent `top_up` | `shopify_staff`, `account` | `top_up` | Meter, units | 22 |
| `billing.setup_service.booked` [P3] | Intent `book_setup_service`: Shopify approved its one-time charge, or it was waived (22 4.12) | `shopify_staff`, `account` | `onboarding_state` | Price or waiver | 22 |
| `billing.auto_topup.changed` (D) [P3] | Intent `set_auto_topup` | `shopify_staff`, `account` | `setting` | Enabled, meters, monthly cap | 22 |
| `billing.offer.created`, `billing.offer.withdrawn` (D) | Console `create_offer`, `withdraw_offer` (`operator_admin`) | `operator` | `billing_offer` | Plan key, terms codes, validity; `reason` | 22 |
| `billing.goodwill.granted` (D) | Console `grant_goodwill` (`operator_admin`; BIL-016); a grant by rule (22 4.5) | `operator`, `system` | `top_up` | Meter, units; `reason` | 22 |
| `billing.spike.resolved` (D) | Console `resolve_spike` | `operator` | `alert` | Goodwill units granted, if any; `reason` | 22 |
| `ai.budget.changed` (D) | Console `/budgets` `raise`, `lower`, `pause` (11 4.11); a platform budget goes to `platform_audit_log` | `operator` | `ai_budget` | Budget key, period, old and new hard limit, paused; `reason` | 11 |
| `platform.setting.changed` (D) | A console intent writes a shop setting (`pause_advisor` sets `advisor.state`) | `operator` | `setting` | Key, old and new value; `reason` | 19 |
| `platform.flag.set`, `platform.flag.cleared` (D) | Console `set_flag`, `clear_flag`, or `/flags` for one shop; a default goes to `platform_audit_log` | `operator` | `feature_flag` | Flag key, value; `reason` | 19 |
| `platform.job.rerun` (D) | Console `rerun_job` | `operator` | `job` | Job name, job id; `reason` | 19 |
| `platform.job.retried`, `platform.job.discarded` (D) | `/dead-letters` `retry`, `discard`; `retry_code` across shops goes to `platform_audit_log` | `operator` | `job` | Job name, error code, count; `reason` | 19 |
| `platform.shop.suspended`, `platform.shop.reinstated` [P2] | Console `suspend_shop`, `reinstate_shop` (`operator_admin`, SHP-059) | `operator` | `shop` | Old and new status; `reason` | 10 |
| `onboarding.mode.changed`, `onboarding.assist.recorded` (D) | `/onboarding` `set_mode`, `record_assist` | `operator` | `onboarding_state` | Mode or step key; `reason` | 20 |
| `platform.support.created`, `platform.support.responded`, `platform.support.closed` (D) | `/support` `create_from_mail`, `record_first_response`, `close` | `operator` | `support_request` | Category, level, resolution code; `reason` | 31 |

### 19.3 Platform events (`platform_audit_log`)

Every row with `actor_kind = 'operator'` carries `reason`.

| Event | Written when | Actor kinds | Target (`target_type`) | Data recorded | Owner |
| --- | --- | --- | --- | --- | --- |
| `auth.platform_access` | Every `db.asPlatform(reason, fn, { shopIds? })` | `system`, `operator` | — | `reason`, caller, `shop_ids` (the `shopIds` passed and every `tx.touchShop(id)`); `details.scope` `all_shops` for a scan across shops (01 §6) | 21 |
| `auth.key.rotated` | Step 3 of a routine or emergency rotation | `operator`, `system` (CI) | `key` | Purpose, old and new key id, routine or emergency | 21 |
| `auth.operator.created`, `auth.operator.disabled` (D) | `/operators` `create`, `disable` (`operator_admin`) | `operator` | `user` | Operator role | 21 |
| `platform.deploy` | A deployment finishes or fails | `system` (CI), `operator` | `release` | Version, image digest, role; `outcome` | 40 |
| `platform.failover` | `pnpm ops:db-failover` | `operator` | `database` | Old and new primary, lag at the switch | 40 |
| `platform.restore` | A restore that serves traffic | `operator` | `database` | Restore point, repository, `shop_ids` for a shop restore [P3] | 40 |
| `platform.restore_drill` | The monthly drill (OPS-043, SEC-023) | `system` (CI), `operator` | `database` | Outcome, repository, target, duration, recovery point reached, check results | 40 |
| `platform.break_glass` | Port 22 opened by `break_glass_ssh_cidr`, or `pnpm ops:operator-reset` | `operator` | `host` or `user` | Host or user id, duration; `reason` | 40 |
| `platform.shell_session`, `platform.db_session` | `pnpm ops:shell <host> --reason`, `pnpm ops:db-shell --role <role> --reason` (OPS-094) | `operator` | `host` or `database` | Host or role, start, end; `reason` | 40 |
| `platform.secrets_viewed` | `pnpm ops:secrets-view --reason` decrypts a SOPS file outside a deploy (OPS-094) | `operator` | — | Environment and group; `reason` | 40 |
| `platform.release_promoted`, `platform.release_withdrawn` | The release watch or `/releases` `promote`, `withdraw` promotes or withdraws a panel release or advisor candidate | `system`, `operator` | `release` | Version, ring, cause code | 42 |
| `platform.release_rolled_back` | An automatic rollback, or `/releases` `hold`; a hold is this row without a later clear | `system`, `operator` | `release` | Version, roles, cause code | 42 |
| `platform.release_hold_cleared` | `/releases` `clear_hold`, or `pnpm release:clear <version> --reason` | `operator` | `release` | Version; `reason` | 42 |
| `platform.access_review` (D) | The quarterly review of operator access (SEC-023) | `operator` | — | Result, operators reviewed, accounts disabled | 41 |
| `platform.capacity.changed`, `platform.capacity.checked` (D) | `/capacity` `edit_limit`, `record_check` | `operator` | `capacity_limit` | Key, old and new limit and threshold; check result | 40 |
| `ai.route.cleared` (D) | `/health` `clear_route` | `operator` | `ai_route` | Route key, cause code | 11 |
| `onboarding.brain.copied` (D) | `/onboarding` `copy_brain` (`operator_admin`) | `operator` | `brain_version` | Source and target shop in `shop_ids`, version | 20 |
| `security.incident.opened`, `security.incident.contained`, `security.incident.notified` (D) | `/incidents` `open`, `record_containment`, `notify` | `operator` | `security_incident` | Kind, severity, status, `shop_ids` notified, number of persons informed (41 4.11 step 6) | 41 |
| `site.request.status_changed`, `site.request.note_added` (D) | `/requests` `set_status`, `add_note` | `operator` | `site_request` | New status | 30 |
| `data.personal.read` | `/requests` `open_detail` | `operator` | `site_request` (D) | `surface` = `ops` | 41 |
| `platform.deadline.added`, `platform.deadline.closed` (D) | `/versions` `add_deadline`, `close_deadline` | `operator` | `platform_deadline` | Vendor, subject, due date, state | 19 |
| `platform.audit.exported` (D) | `/audit` `export` | `operator` | — | Filter codes, row count | 19 |
| `brain.pack.released` (D) | `/packs` `release` (`operator_admin`) | `operator` | `pack` | Pack key, version, release kind (`normal`, `safety`) | 13 |
| `trust.policy.changed` | `/policies` `create_version`, `review` (`operator_admin`, TRU-023) | `operator` | `jurisdiction_policy` | Country, version, status, reviewer id, source reference | 15 |
| `trust.journal.replayed` | `trust.journal.replay` after a restore (TRU-057) | `operator`, `system` | `restore` | From and to, entries applied, `shop_ids` | 15 |
| `trust.provider_deletion.confirmed` | `/health` `confirm_provider_deletion` (15 4.14) | `operator` | `alert` | Provider, message count, `shop_ids` or request id; `reason` cites the written confirmation | 15 |
| `platform.clearance.recorded` (D) | `/clearances` `record` (`operator_admin`, SEC-051) | `operator` | `legal_clearance` | Key, version, status | 41 |
| `billing.shop.linked` (D) [P3] | Console `link_shop` (`operator_admin`) | `operator` | `organization` | `shop_ids` linked | 22 |

## 20. Environment variables

Environment variables carry infrastructure settings and secrets only; behaviour lives in settings (14) and flags (15). Secrets exist only in the age-encrypted SOPS files under `infra/deploy/secrets/`, one per environment and group (`shared`, `edge`, `admin`, `worker`; `db`, `mon` for hosts). Kamal injects them at deploy; no secret enters an image; each role receives only its own file and `shared` (OPS-060, AUT-051). Each variable is documented in `.env.example` with purpose and format the moment code reads it (foundation 9.5).

Key values (`KEY_*`, `KEK_*`, `S3_SSE_C_KEY_*`) use the format `<state>:<base64 material>`, state `active` or `verify`, exactly one `active` per purpose; material is Ed25519 for `PROXY_GRANT` and `BOOTSTRAP` (a `verify` entry holds the public key only), else 32 random bytes (21 4.9).

### 20.1 Application roles

Roles: `edge`, `admin` (surface `app` or `ops`), `worker`. "Secret" = yes means the value lives only in SOPS.

| Variable | Purpose | Format | Read by | Secret | Owner |
| --- | --- | --- | --- | --- | --- |
| `APP_ENV` | Environment; billing charges are `test: true` outside `production` (BIL-032) | `local`, `ci`, `staging`, `production` (D) | edge, admin, worker | No | 01 |
| `APP_ROLE` | Process role of the image | `edge`, `admin`, `worker` | edge, admin, worker | No | 01 |
| `ADMIN_SURFACE` | Which admin surface the process serves | `app` (`app.{{domain}}`), `ops` (`ops.{{domain}}`) | admin | No | 01 |
| `PUBLIC_DOMAIN` | The product domain `{{domain}}` | Host name | edge, admin, worker | No | 01 |
| `LINK_DOMAIN` | The link domain `{{link_domain}}` for mail links and link hosts | Host name | edge, admin, worker | No | 01 |
| `DATABASE_URL_TENANT` | Connection as `app_tenant` (row-level security) through PgBouncer | PostgreSQL URL | edge, admin, worker | Yes | 01 |
| `DATABASE_URL_PLATFORM` | Connection as `app_platform` (`BYPASSRLS`) for `db.asPlatform`, the queue's schedulers, webhook intake before the shop is known, the ops console | PostgreSQL URL | edge, admin, worker | Yes | 01 |
| `DATABASE_URL_QUEUE` | Direct connection for the queue's listener, which cannot run through the transaction pooler | PostgreSQL URL | worker | Yes | 01 |
| `DATABASE_URL_MIGRATOR` | Connection as `app_migrator` for migrations; never used at run time | PostgreSQL URL | The deploy's migration step only | Yes | 01 |
| `DATABASE_URL_AUTH` | Connection as `app_auth` for the authentication library's adapter, schema `auth` only (01 6) | PostgreSQL URL | admin | Yes | 01 |
| `SHOPIFY_APP_<RECORD>_CLIENT_ID` | Client id of one app record (`PROD`, `STAGING`, `PILOT_<SLUG>`); matched against `shop_installations.app_client_id` | Shopify client id | edge, admin, worker | No | 10 |
| `SHOPIFY_APP_<RECORD>_SECRET` | Verifies session tokens, webhooks and App Proxy signatures of the shops installed under that record (AUT-067); token exchange | Shopify client secret | edge, admin, worker | Yes | 21 |
| `SHOPIFY_APP_<RECORD>_SECRET_PREVIOUS` | The record's previous secret; verifies for 24 hours after Shopify rotates | Shopify client secret | edge, admin, worker | Yes | 21 |
| `AI_MISTRAL_KEY_STOREFRONT` | Provider workspace of the storefront call sites (ADV-007) | Provider API key | edge | Yes | 11 |
| `AI_MISTRAL_KEY_BACKOFFICE` | Provider workspace of every other call site | Provider API key | admin, worker | Yes | 11 |
| `AI_SECOND_ROUTE_URL` | Endpoint of the second AI route | HTTPS URL | edge, admin, worker | No | 11 |
| `AI_SECOND_ROUTE_KEY` | Second route, storefront call sites | Provider API key | edge | Yes | 11 |
| `AI_SECOND_ROUTE_KEY_BACKOFFICE` | Second route, all other call sites | Provider API key | admin, worker | Yes | 11 |
| `AI_SECOND_ROUTE_KEY_<n>` | Further keys of the second route, numbered from 2, when one key's limit cannot carry the load profile (11 4.11); `routes.json` assigns each to storefront or back-office call sites | Provider API key | edge (storefront keys), admin and worker (back-office keys) | Yes | 11 |
| `AI_EMBED_LOCAL_URL` | The local embedding service `embed-local` (flag `ai.embed_local`) | Internal `https://` URL, verified against the internal CA (40 4.2) | edge, admin, worker | No | 11 |
| `PDF_RENDER_URL` (D) | The Gotenberg service behind the PDF port (evidence PDFs, legal documents, reports, X-ray) | Internal `https://` URL, verified against the internal CA (40 4.2) | admin, worker | No | 01 |
| `MAIL_PROVIDER_KEY_TRANSACTIONAL` | Transactional route, Scaleway Transactional Email (`fr-par`) | Provider API key | worker | Yes | 17 |
| `MAIL_PROVIDER_KEY_TRANSACTIONAL_SECOND` (D) | Transactional fallback, Lettermint route type `transactional` (class `critical` after 60 seconds of definite refusals) | Provider API key | worker | Yes | 17 |
| `MAIL_PROVIDER_KEY_MARKETING` | Marketing route, Lettermint route type `broadcast` [P2] | Provider API key | worker | Yes | 17 |
| `MAIL_PROVIDER_KEY_MARKETING_SECOND` | Second marketing provider, AhaSend domain type `marketing` [P2] | Provider API key | worker | Yes | 17 |
| `MAIL_WEBHOOK_SECRET_<PROVIDER>` | Verifies provider event webhooks; `<PROVIDER>` is `SCALEWAY`, `LETTERMINT`, `AHASEND` | Provider signing secret | edge | Yes | 17 |
| `HCLOUD_DNS_TOKEN_MAIL` (D) | Writes the delegation zone `dns.{{link_domain}}` and merchant zones `post.<merchant domain>` in project `prod-dns` [P2] | Hetzner API token, limited to project `prod-dns` | worker | Yes | 40 |
| `S3_ENDPOINT` | Object storage of location A | `https://<location>.your-objectstorage.com` | edge, admin, worker | No | 40 |
| `S3_ACCESS_KEY`, `S3_SECRET_KEY` | Object-storage credentials | Access key pair | edge, admin, worker | Yes | 40 |
| `S3_BUCKET_PRIVATE` | Tenant-data bucket (SSE-C) | Bucket name | edge, admin, worker | No | 40 |
| `S3_BUCKET_PUBLIC` | Public assets bucket | Bucket name | edge, admin, worker | No | 40 |
| `S3_SSE_C_KEY_<id>` | Customer-provided encryption keys of the private buckets; the object's metadata names the key id | Key value format above | edge, admin, worker | Yes | 40 |
| `S3_ENDPOINT_SECOND`, `S3_BUCKET_PRIVATE_SECOND`, `S3_BUCKET_PUBLIC_SECOND` | Second location for `trust.journal.export` and `platform.storage.mirror` (`prod-private-c`, `prod-public-c`); `location-lost` puts these values into `S3_ENDPOINT`, `S3_BUCKET_PRIVATE` and `S3_BUCKET_PUBLIC` (40 4.14) | URL; bucket names | worker | No | 40 |
| `HCLOUD_READ_TOKEN_<PROJECT>` | Read-only Hetzner tokens for `platform.inventory.refresh` | Hetzner API token | worker | Yes | 40 |
| `ERROR_REPORTING_DSN` | Error reports to GlitchTip on `mon-1` | Sentry DSN | edge, admin, worker | No (it only admits error events) | 40 |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Traces and metrics to the node's OTel Collector | URL | edge, admin, worker | No | 40 |
| `ALERTMANAGER_URL` | Target of `platform.alerts.evaluate` | URL | worker | No | 40 |
| `NOTICES_IMAP_URL` | Read-only access of `platform.notices.check` to the notice mailbox `notices@{{domain}}` (OPS-095) | `imaps://` URL with an app password | worker | Yes | 40 |
| `SUPPORT_MAILBOX` | Recipient of `platform.support.forward` (template `support_forward`) | Address; default `support@{{domain}}` | worker | No | 31 |
| `KEK_<id>` | Key-encryption keys: wrap the per-shop DEKs (`edge` unwraps only as AUT-068 allows) | Key value format above | edge, admin, worker | Yes | 21 |
| `KEY_PROXY_GRANT_<id>` | Bootstrap grant | Key value format above | edge | Yes | 21 |
| `KEY_BOOTSTRAP_<id>` | Bootstrap token | Key value format above | edge | Yes | 21 |
| `KEY_SESSION_<id>` | Cookies of `app.{{domain}}` | Key value format above | admin (`app`) | Yes | 21 |
| `KEY_OPS_SESSION_<id>` | Cookies of `ops.{{domain}}` | Key value format above | admin (`ops`) | Yes | 21 |
| `KEY_LINK_CONFIRM_<id>` | `/c/` links | Key value format above | worker signs; edge verifies | Yes | 21 |
| `KEY_LINK_UNSUBSCRIBE_<id>`, `KEY_LINK_REDIRECT_<id>`, `KEY_LINK_DATA_REQUEST_<id>` | `/u/`, `/r/`, `/d/` links | Key value format above | worker signs; edge verifies | Yes | 21 |
| `KEY_LINK_EXPORT_<id>` | Export links | Key value format above | worker signs; admin verifies | Yes | 21 |
| `KEY_WIDGET_TEST_<id>` | The storefront test link | Key value format above | admin signs; edge verifies | Yes | 21 |
| `KEY_EMAIL_HASH_<id>` | `email_hash` columns | Key value format above | edge, admin, worker | Yes | 21 |
| `KEY_SEARCH_TOKEN_<id>` | `customers.search_token_hashes` | Key value format above | edge (captures), admin, worker | Yes | 21 |
| `KEY_IP_HASH_<id>` | `ip_hash` in limits and audit | Key value format above | edge, admin, worker | Yes | 21 |
| `KEY_TOTP_<id>` | Encrypts `auth.auth_two_factors.secret_enc` | Key value format above | admin | Yes | 21 |
| `KEY_CHALLENGE_<id>` | HMAC of the proof-of-work challenges (21 4.10) | Key value format above | edge | Yes | 21 |
| `KEY_DOWNLOAD_<id>` | In-app download links `GET /app/api/downloads/<token>` (21 4.7) | Key value format above | admin | Yes | 21 |
| `BETTER_AUTH_TELEMETRY` | Must stay unset: no telemetry from the authentication library | Unset | — | No | 21 |

Rotation periods and how long an old key stays are in 21 4.9.

### 20.2 Hosts and CI

Not read by an application role.

| Variable | Purpose | Held by | Secret | Owner |
| --- | --- | --- | --- | --- |
| `HCLOUD_DNS_TOKEN_ACME` | DNS-01 renewals in zone `acme.{{domain}}` (OPS-011) | Caddy | Yes | 40 |
| `PGBACKREST_REPO1_CIPHER_PASS`, `PGBACKREST_REPO2_CIPHER_PASS` | Encryption passphrases of the pgBackRest repositories B and C | Database nodes (system disk) | Yes | 40 |
| `LUKS_RECOVERY_<node>` | Recovery passphrase of a node's LUKS2 volume; normal unlock is Clevis with Tang | SOPS only | Yes | 40 |
| The internal CA key (unnamed) | Signs the internal certificates checked with `sslmode=verify-full` (replication and database clients) | SOPS host files | Yes | 40 |
| `SHOPIFY_SERVICE_ACCOUNT_TOKEN` | `shopify app deploy` from CI | CI deploy job | Yes | 10 |

## 21. Reconciliation notes

What two chapters said differently, what this chapter chose, and which chapter was aligned.

### Sections 1 to 11

| # | What differed | Chosen | Chapter to align |
| --- | --- | --- | --- |
| I1 | Answer of the consent card: 12 6.1 `{ consent_text_id, granted }`; 15 6 `{ consent_text_id, answer: "yes" \| "no" }` | 15, the owner of consent: `answer` | 12 6.1 |
| I2 | Failed embedded token: 10 SHP-011 and 6 `401 shopify_session_invalid`; 21 6 `session_token_invalid` | 21, the owner of authentication: `401 session_token_invalid` | 10 SHP-011 and its error-code list |
| I3 | Stale App Proxy timestamp: 21 AUT-031 answers `401 proxy_signature_invalid`; 10 4.11 and 6, and 12's code table, have a separate `401 proxy_timestamp_stale` | The separate code, checked after the signature (section 3) | 21 AUT-031 and its error-code list |
| I4 | Proxy bootstrap with the database unreachable: 21 8 `200 { "enabled": false }`; 11 4.12 and 42 F1 "`edge` answers 503"; 12 6.2 handles a `503` on the bootstrap | Proxy bootstrap `200 { "enabled": false }`; every `/v1/widget/*` route `503 service_unavailable`. The loader hides on both, so 12 keeps its `503` row | 11 4.12, 42 F1 |
| I5 | Bootstrap for a shop that cannot serve: 10 4.11 `404 shop_not_installed`; 21 4.6 step 2 "shop inactive or widget off: `200 { "enabled": false }`" | `404 shop_not_installed` without an active installation; `200 { "enabled": false }` for an installed shop whose widget may not run (section 3) | 21 4.6 step 2 |
| I6 | Bootstrap members: 12 4.4 lists neither `brand_probe` (17) nor `experiment` (18 4.6) | `brand_probe` is a member; `experiment` travels in `$app.widget_config`, which the loader reads before any request (WGT-003) | 12 4.4, 5.3 |
| I7 | Status of `challenge_required`: 21 names none; 12 6.2 groups it with `grant_used` (409) | `409` with `details.challenge` on every route that asks for proof of work | 21 4.10 and 6; section 17 |
| I8 | The widget test token travels in the bootstrap query (12); AUT-006 forbids credentials in query strings | A named exception: the token grants only a test session, and access logs redact `test` and `advisor_test` (section 1) | 21 AUT-006 |
| I9 | Foundation 9.2 puts the public API at `api.{{domain}}/v1/*`; foundation 7 names routes `/v1/<surface>/<resource>` | Public API at `/v1/<resource>`; the segments `widget`, `site` and `pixel` are reserved | 01 7 (the naming rule names the exception) |
| I10 | The proof settings of 18 6 (window, margin, pooling, holdout) have no page in 19 7.4 | Window and margin on `/app/proof`; pooling and holdout on `/app/trust/agreement` (O38 c) | 19 7.4, 18 6 |
| I11 | Document upload: 13 6 an intent `upload` on the Brain page; 13 8 and 40 one upload route with a 25 MB ingress limit | One resource route `POST /app/api/brain/sources` [P3]; the page's `upload` posts to it | 13 6, 40 (route path) |
| I12 | Foundation 4 lists `extensions/flow` as "Flow triggers and actions"; 16 4.15 and 31 4.8: no Flow actions | Triggers only | 01 4 |
| I13 | Token service: 10 retries every 250 ms for 12 s and fails with `shopify_token_unavailable`, state `degraded`; 21 4.8 re-reads every 200 ms for 10 s and fails with `shopify_token_busy`, state `refresh_failing` | Not decided here: no route of sections 1–11 exposes it (both codes end as a job retry or an app error page). Section 17 keeps one code, `shopify_token_busy` (reconciliation I23) | 10 4.3 (aligned) |
| I14 | Statuses the chapters leave open: `conversation_limit_reached`, `advisor_unavailable`, `service_unavailable` | `409`, `503`, `503` | Section 17 |
| I15 | Flow triggers: SHP-040 makes every Shopify write a `shopify_outbox` row of target state, but the kinds of 10 6 and 03 have none for Flow, and a target state would collapse two events of one customer | Kind `flow.trigger` [P3], `subject_key` = the outbox event id, `target` `{ handle, properties }` (section 10) | 10 6 (outbox kinds), 03 `shopify_outbox.kind` |
| I16 | 16 6 emits a new event `outreach.offer.redeemed`; foundation 9.4 does not register it | Registered and exposed to webhooks and Flow (section 10) | 01 9.4; section 13 |

### Sections 12 to 20

| # | What differed | Chosen | Chapter to align |
| --- | --- | --- | --- |
| I17 | `trust.journal_backlog`: 15 6 "critical: unexported journal rows older than 10 minutes"; 15 8 and TRU-056 "5 minutes" | `warning` above 5 minutes, `critical` above 10 minutes (18.2) | 15 6 and 8 |
| I18 | `platform.release_watch_failed`: 40 4.11 `warning`; 42 4.12 `critical` | 42, the owner of the release watch: `critical` | 40 4.11 |
| I19 | Runbook of `mail.sending_paused`: 40 4.14 `provider-refused`; 31 4.10 `mail-reputation` for a bounce or complaint threshold | `mail-reputation`, because a shop pause comes from the reputation table of 17 4.11; `provider-refused` takes the new `mail.provider_unavailable` | 40 4.14 |
| I20 | Routing of audience `shop`: 40 4.11 pushes every firing row to Alertmanager and mails every `warning`; 19 4.7 turns shop alerts into merchant notifications | A `shop` alert becomes a notification and reaches operators in the console only, without mail or page (18.1) | 40 4.11 |
| I21 | AI budget alerts: 11 4.11 sends `ai.budget_soft` "to the owner and to operators" for `storefront`, and an uncoded "alert to operators" for `backoffice` and `evaluation`; a registry code has one audience | One code pair `ai.budget_soft`, `ai.budget_hard`, audience `shop`, `subject_id` = budget key; only `storefront` notifies the shop (18.1) | 11 4.11 |
| I22 | `go_live_blocked` details: 04 section 1 `{ "missing": [<step key>] }`; 20 4.10 `onboarding.goLiveCheck` answers `missing: [{ code, step }]` | 20, the owner of the check: `details.missing` = `[{ code, step }]` (17.1) | 04 section 1 |
| I23 | Token service: reconciliation I13 left `shopify_token_unavailable` (10) against `shopify_token_busy` (21) open | `shopify_token_busy` (503, retryable) with state `refresh_failing`, as 21 4.8 and 03 R1, R2; 10 4.3 now agrees | Reconciliation I13 (resolved) |
| I24 | Missing optional scope: 10 6 `shopify_scope_missing`; 14 6, 10's health condition and section 6 `scope_missing` | `scope_missing` (409, `details.scopes`) | 10 6 |
| I25 | 21 6 lists every audit event as a value of `audit_log.event`, including events without a shop: `auth.key.rotated`, sign-ins and factors of operators, signature failures before the shop is known | 03's rule decides per row: one shop → `audit_log`; none or several → `platform_audit_log` (19.1) | 21 6; 03 `platform_audit_log.event` |
| I26 | AUT-065 and 21 9 check 19 show operator acts as „Support“ with the reason; `audit_log` has no reason column, and `auth_sessions.acting_reason` is deleted 30 days after the session | New column `audit_log.reason` (text, nullable, pii `content`): set for operator writes, copied from `acting_reason` in a support view (19.1) | 03 `audit_log`; 21 5 |
| I27 | 15 6 lists `trust.policy.changed` and `trust.journal.replayed` among the events readable at `/trust/audit`; a policy version and a restore concern no single shop | `platform_audit_log`; a one-shop restore [P3] writes the shop's row | 15 6 |
| I28 | `data.personal.read` on website requests: 19 7.5 and section 8 audit the `/requests` detail; 41 5 and 03 allow `target_type` `customer`, `conversation`, `customer_list`, `export` only, and a site request has no shop | `platform_audit_log` with `target_type = 'site_request'`, `surface = 'ops'` | 41 5; 03 `audit_log.target_type` |
| I29 | Onboarding mail recipients: 19 4.7 sends `onboarding.progress` and `onboarding.owner_action` to O A; 20 4.12 names the installing member, the members who opened the wizard, owners for `onboarding.owner_action`, and O A for `onboarding.live` | 20, the owner of the mails (18.3) | 19 4.7 |
| I30 | 14 4.1 sends the notification „Kundenanalyse fertig“ to owners and admins; 19 4.7 has no such type | Type `customers.xray` (18.3) | 19 4.7 |
| I31 | 17 4.4 step 7 sends staff notices for an unverified sending domain after 24 hours and 7 days; 19 4.7 has no type | Type `mail.domain` (18.3) | 19 4.7 |
| I32 | 41 6 names the template `security_incident_notice`; 17's template catalogue has only `incident_notice`, which serves `critical` status posts | Both templates: `security_incident_notice` carries the notice of an `incident_notices` row | 17 template catalogue |

## 22. Defined here

What no chapter defined and this chapter defined minimally.

### Sections 1 to 11

| Section | Defined minimally |
| --- | --- |
| 1 | The code `service_unavailable` (503); header `X-Request-Id`; the `details` shapes of `validation_failed`, `challenge_required` and `go_live_blocked`; list parameters `cursor` and `limit` (1–100, default 50) |
| 2, widget | `GET /v1/widget/challenge`; grant claim `tt` and the test visitor it creates; turn members `analytics`, `finder` and the `entry` values; the format of `features[]` strings; a repeated `client_message_id` replays the stored turn; `error` is always followed by `turn.finished`; a keep-alive comment every 15 seconds and no SSE `id`; the restore object of `GET /conversation`; the body of `conversation/finish`; `DELETE /visitor` sets `key_revoked_at`; `consent-texts` input `country` and members `labels`, `version`; session member `consent_card_due` [P2]; capture members `conversation_id`, `form_id`, `country`, `pow`; the response of `POST /consent`; handover members and `handover_id`; a second rating replaces the first; event members and queueing before the first exchange; the attribution request (`moment`, `analytics`); the brand-probe body; the error beacon as `text/plain` with bucket `widget.errors` (`ip_hash`, 30 per minute) |
| 2, pixel and site | Pixel body (`shop_id`, `events[]` 1–20), the answer `204` in every case, bucket `pixel.events` (shop and `ip_hash`, 60 per minute); `SiteRequest` member names and lengths (values as `site_requests` in 03), honeypot member `website`, solution member `altcha`, challenge expiry 10 minutes |
| 3 | The `tt` claim in a test grant; the bootstrap member `brand_probe` as stated |
| 4 | The token's shop must match the link host; the state pages of `/c/`; the members of `/d/<token>` (`choice`, `confirm`); bucket `link.data_request`; `utm_source` = the sender id on `/r/`; the discount path of `/o/` |
| 6 | Every intent and resource route marked †, with its permission (among them `regenerate_profile` and `recompute` → `platform.health.repair`, mail `rate` → `outreach.desk.decide`, `lift_suppression` → `trust.consent.record`, suggestion decisions → `brain.items.edit`, the agreement's `accept`); resource routes `POST /app/api/ai-literacy`, `POST /app/api/try/turns` with its stop route, `POST /app/api/brain/sources`, `POST /app/api/support-access`; the job-status shape of `GET /app/api/jobs/:id` |
| 7 | `POST /auth/sign-in` with honeypot and `next`; the enrolment link `/auth/enrol/<token>`; `intent=resend` on the export page |
| 8 | Every intent marked †; the screens `/packs`, `/policies`, `/clearances`; `clear_route` on `/health` |
| 9 | The resource paths and their mapping to the export sets of 02 H7; scopes = nine read permission keys of 19 4.6, never one the key's creator lacks; the `Bearer` scheme; `live` keys read only `is_test = false` rows and `test` keys only `is_test = true` rows; list order by `id` and `updated_since`; erased persons never returned; the metrics query (`keys`, `from`, `to`, `grain`) |
| 10 | The webhook event set (the four events of 16 4.15, the held-out rule included), the envelope, the headers and signature, the 10-second timeout, the retry schedule, at-least-once without order, test events not delivered; outbox kind `flow.trigger` |
| 11 | The bodies of `/healthz` (`status`, `version`) and `/readyz` (`status`, `checks`) |

### Sections 12 to 20

| Section | Defined minimally |
| --- | --- |
| 12 | The seven queues and their rules; the default retry policy (3 retries after 1, 5 and 25 minutes); at most 2 jobs per shop and queue; the meaning of `singleton per shop` and `singleton key`; the † rule (jobs that run in every shop status until the purge); "nightly" = 01:00–05:00 shop time, platform schedules in UTC; the contract of `platform.events.dispatch` (queue `intake`, payload `outbox_event_id`, enqueued in the inserting transaction, a sweep every minute); the trigger of `mail.message.reconcile` (enqueued 60 seconds ahead in the transaction that sets `sending`); the nightly schedule of `mail.image.sweep`; payload members, keys and concurrency of the jobs whose owner chapter named none |
| 13 | Payload ids of the events whose owner chapter named none; platform events (website, status posts) stored under the internal shop |
| 14 | `advisor.handover.address` (the "handover channel" of `/settings/advisor`); the default `chat` of `widget.launcher_icon`; `platform.settings.edit` (O A) for settings whose chapter names no permission; `platform.integrations.manage` for `outreach.route.shopify_tags` |
| 15 | The flag kinds (phase, release, gate, operations) and the removal condition of each kind |
| 17 | The HTTP status of every code whose chapter named none, among them `shopify_reauth_required` 409, `shopify_token_busy` 503, `scope_missing` 409, `ai_budget_exhausted` 429, `xray_recently_computed` 429, `ask_limit_reached` 429, `source_too_large` 413, `profile_rejected` 422, `pack_not_available` 409, `module_not_active` 409, `link_invalid` and `shop_gone` 410, `client_outdated` 426; the audience of every code |
| 18 | Alert codes `platform.deadline_near` (ADM-050), `trust.erasure_failing` (15 4.11 step 4), `mail.provider_unavailable` (17 8), `auth.session_flood` and `auth.invalid_flood` (21 4.10), `proof.report_failed` (18 8); the severity, audience and runbook marked (D) in 18.2; the routing of audience `shop` (console only); the budget-key rule of `ai.budget_soft` and `ai.budget_hard`; the runbooks `platform-degraded`, `capacity-high`, `shopify-sync`, `cost-review`, `mail-delivery`, `onboarding-follow-up`, `version-watch` (names and codes; steps by the owner chapter); notification types `customers.xray` and `mail.domain` |
| 19 | The column `audit_log.reason` and its use; the target types and `details` of every event whose chapter named none; the audit events `mail.sending_pause.lifted`, `shopify.mutation.sent`, `billing.plan.chosen`, `billing.offer.accepted`, `billing.change.cancelled`, `billing.topup.requested`, `billing.auto_topup.changed`, `billing.offer.created`, `billing.offer.withdrawn`, `billing.goodwill.granted`, `billing.spike.resolved`, `billing.shop.linked`, `ai.budget.changed`, `ai.route.cleared`, `platform.setting.changed`, `platform.flag.set`, `platform.flag.cleared`, `platform.job.rerun`, `platform.job.retried`, `platform.job.discarded`, `onboarding.mode.changed`, `onboarding.assist.recorded`, `onboarding.brain.copied`, `platform.support.created`, `platform.support.responded`, `platform.support.closed`, `auth.operator.created`, `auth.operator.disabled`, `platform.access_review`, `platform.capacity.changed`, `platform.capacity.checked`, `security.incident.opened`, `security.incident.contained`, `security.incident.notified`, `site.request.status_changed`, `site.request.note_added`, `platform.deadline.added`, `platform.deadline.closed`, `platform.audit.exported`, `brain.pack.released`, `platform.clearance.recorded`; `target_type` `site_request` |
| 20 | The values of `APP_ENV` (`local`, `ci`, `staging`, `production`); `PDF_RENDER_URL` (Gotenberg); `MAIL_PROVIDER_KEY_TRANSACTIONAL_SECOND` (the Lettermint transactional fallback); `HCLOUD_DNS_TOKEN_MAIL` (project `prod-dns`); the provider names `SCALEWAY`, `LETTERMINT`, `AHASEND` of `MAIL_WEBHOOK_SECRET_<PROVIDER>`; the value format of `S3_SSE_C_KEY_<id>`; the reading roles of every variable whose chapter named none |

## 23. Gaps in the chapters

Gaps found while consolidating; each is closed in its owner chapter or listed as an owner question.

### Sections 1 to 11

| Chapter | Gap (closed here or open) | Status |
| --- | --- | --- |
| 12 | No source of the proof-of-work challenge for the widget forms (closed: `GET /v1/widget/challenge`) | 04 §2 |
| 12 | No request bodies for `attribution`, `conversation/finish`, `events`, `brand-probe` (closed in section 2) | 04 §2 |
| 12 | No `entry` values; no rule for measurement events sent before the first exchange (WGT-014) (closed in section 2) | 04 §2 |
| 21 | The grant has no claim marking a test session; AUT-006 has no exception for the test token (closed: `tt`, named exception) | 04 §2; 21 AUT-006 |
| 11, 12 | The turn carries no analytics signal although 18 counts by it (closed: `analytics`) | 04 §2 |
| 12, 15 | `consent-texts` takes no country; no response tells the widget that the consent card is due (closed: `country`, `consent_card_due`) | 04 §2 |
| 12, 21 | No route serves a proven (level 2) visitor's earlier conversations; `GET /conversation` returns the open one only (open: OPEN (owner) in 12 10, with 21's open point 5) | O44 (a); 12 §10 |
| 18 | Pixel body and limits unspecified (closed in section 2) | 04 §2 |
| 15 | `/d` without a token has limits but no bucket name (closed: `link.data_request`) | 04 §4 |
| 15, 17 | The operator task for a manual erasure at the mail provider has no table and no screen (open: OPEN (owner) in 15 10) | O44 (b); 15 §10; 19 §7.5 |
| 17 | Intent names of the sending-domain wizard; the `utm_source` value of `/r/` (closed in sections 4 and 6) | 04 §4, §6 |
| 17 | An inbound message is processed from `webhook_inbox`, while 17 says nothing of it is stored (closed: default in 17 4.13, the payload is nulled once the forward is accepted) | 17 §4.13 |
| 13 | No path for the upload route (closed: reconciliation I11) | 04 §6; reconciliation I11 |
| 19 | ADM-018 cites AUT-063 for the preview sandbox; the sandbox rule is AUT-061 (closed: 19 aligned) | 19 §3.2 (ADM-018) |
| 13, 15, 41 | No ops screens for pack release, policy versions and legal clearances (closed: `/packs`, `/policies`, `/clearances`) | 04 §8 |
| 11 | ADV-009 skips a route "until an operator clears it" without a place to do so (closed: `clear_route` on `/health`) | 04 §8 |
| 18 | No page for the proof settings, no route to rate a sent mail (closed in section 6) | 04 §6; reconciliation I10 |
| 19 | No streaming route for Try-it; no route for the support-access grant (closed in section 6) | 04 §6 |
| 21 | No path for the enrolment link (closed: `/auth/enrol/<token>`) | 04 §7 |
| 30 | Form fields named by label only (closed: `SiteRequest`, values as in 03) | 04 §2 |
| 02, 31 | Public API resources and key scopes not listed (closed in section 9) | 04 §9 |
| 16, 31 | Webhook signature and retries named but not defined (closed in section 10) | 04 §10 |
| 40 | The egress allow-list (OPS-006, exact hosts per role) has no rule for merchant webhook endpoints, which are arbitrary hosts [P3] (open: OPEN (owner) 6 in 40 10) | O44 (c); 40 §10 |
| 40, 42 | No bodies for `/healthz` and `/readyz` (closed in section 11) | 04 §11 |
| 10, 21 | Token-service timings, error code and state differ (closed: `shopify_token_busy`, section 17; reconciliation I13) | 04 §17; reconciliation I13; 10 §4.3 and 21 §4.8 aligned |

### Sections 12 to 20

| Chapter | Gap (closed here or open) | Status |
| --- | --- | --- |
| 19 | The health checks „Widget sichtbar“ ("widget visible") and „Kundenimport“ ("customer import") of 7.3 have no alert code, so the notification of 4.7 for a failing check has no type for them (open: OPEN (owner) in 19 10) | O44 (d); 19 §10; 04 §18.2 |
| 19 | The switch "show test data" (ADM-019, `/settings/general`) has no storage: no `shop_settings` key, no `member_preferences` column (closed: default `member_preferences.show_test_data`, 19 5 and 7.4) | 19 §5, §7.4 |
| 40 | The worker's token for project `prod-dns` and CI's write tokens per Hetzner project are unnamed (closed: `HCLOUD_DNS_TOKEN_MAIL`, section 20) | 04 §20; 01 §9.5 |
| 01, 40 | No variable for the PDF renderer's address; the values of `APP_ENV` undefined (closed: `PDF_RENDER_URL`, `APP_ENV`, section 20) | 04 §20; 01 §9.5 |
| 17 | The transactional fallback key is unnamed; "transactional provider down → alert" has no code (closed: `MAIL_PROVIDER_KEY_TRANSACTIONAL_SECOND`, `mail.provider_unavailable`) | 04 §18.2, §20; 17 |
| 10 | The audit entry of `withAdminClient` for mutations has no event name (closed: `shopify.mutation.sent`) | 04 §19; 10 |
| 19 | ADM-046 audits every ops-console write but names no events (closed: sections 19.2 and 19.3) | 04 §19.2, §19.3 |
| 22, 11, 17 | Billing intents "audited as `billing.*`", budget changes and the MSG-052 lift are audited without names (closed: section 19) | 04 §19 |
| 41 | The quarterly access review of SEC-023 has no event name (closed: `platform.access_review`) | 04 §19; 41 |
| 15 | An erasure still failing after 24 hours alerts without a code (closed: `trust.erasure_failing`) | 04 §18.2; 15 |
| 21 | The buckets `widget.session.shop`, `link.invalid` and `webhook.invalid` alert without a code (closed: `auth.session_flood`, `auth.invalid_flood`) | 04 §18.2; 21 §6 |
| 18 | A report still failing after 24 hourly retries alerts without a code (closed: `proof.report_failed`) | 04 §18.2; 18 |
| 19 | The version watch of ADM-050 has no alert code (closed: `platform.deadline_near`) | 04 §18.2; 19 |
| 10, 11, 13, 17, 20, 22 | Most module alert codes have no severity or audience (closed in section 18.2) | 04 §18.2 |
| 40, 31 | OPS-093 needs a runbook per alert code; seven runbooks named in section 18.4 still need their first five steps from their owner chapters (closed: 40 4.14 lists `platform-degraded` and `capacity-high` with default steps; 31 4.10 lists the other five with their owners, who write the content) | 40 §4.14; section 8 of 10, 17, 19, 20, 22; 31 §4.10 |
| 40 | The runbook `shop-restore` [P3] of 4.12 is missing from the table of 4.14 (closed: row added) | 40 §4.14 |
| 31 | In 4.15 a sentence splits the incident-level table between the `minor` and `major` rows (closed: 31 aligned) | 31 §4.15 |
| 13 and others | Events without a named internal consumer: `shop.purged`, `advisor.conversation.started`, `customers.customer.changed`, `customers.customer.merged`, `trust.person.erased`, `mail.domain.verified`, `mail.sending.paused`, `mail.sending.resumed`, `onboarding.step.completed`, `onboarding.wizard.completed`, `site.request.received` (closed: default in 01 9.4, each is emitted all the same for later consumers and webhooks) | 01 §9.4 |
