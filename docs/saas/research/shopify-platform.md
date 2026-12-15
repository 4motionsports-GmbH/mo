# Shopify platform brief: a new public embedded app with storefront widget, customer mirror and discount codes

**Collected on 15 December 2026.** How: shopify.dev pages were opened directly (not possible on 4–5 December); the numbers that carry design decisions were re-read in the raw Markdown of each page (`<url>.md`). Versions come from the npm registry and the official template's files on GitHub. `community.shopify.dev`, `help.shopify.com`, `shopify.com` and `changelog.shopify.com` could not be opened; for them only search extracts exist, and the text says so. The run's search budget ended before the last queries on Shopify's merchant AI features.

Marks: **C** confirmed · **CH** changed against `SAAS_PLAN.md` 7.4/7.5/8.5 · **N** new · **NC** not confirmed. Source keys [S…] are resolved at the end; undated sources were seen on 15 Dec 2026.

## Recommendation

1. **Scaffold from the official React Router template** and keep Shopify's server package for authentication: `@shopify/shopify-app-react-router` 4.x on React Router 7 (peer range `^7.6.2`; version 8 is outside it), Node ≥ 22.12, Shopify CLI 5.x, Admin API `2026-10`, GraphQL only. Security fixes land in this package first.
2. **UI: Polaris web components (`polaris-2.js`) and App Bridge only.** Navigation is `<s-app-nav>`; the review inbox and the mail composer open in `<s-app-window>` from a button in the page. No own sidebar, top bar or search.
3. **Token exchange plus expiring offline tokens**; one token service with a per-shop lock around "acquire" and "refresh"; a scheduled refresh for every shop well inside 90 days.
4. **Hetzner's fixed egress addresses in the IP allow-list, enforced before the first submission.** The ASN option is not needed. Alert on every Admin API `403`.
5. **Webhooks over HTTPS to our own endpoint, declared in TOML.** Classic webhooks for lifecycle, compliance and billing; the new Events for Product, Customer and Order only after a spike has measured their retries. No EventBridge or Pub/Sub.
6. **Bulk operations must not be a single point of failure**: enable them, run one at least every 30 days, keep a paginated import as fallback.
7. **Billing is a one-way decision in Phase 0.** Shopify App Pricing, the default, has USD prices only, no usage cap and no one-time charge. Euro prices, a merchant-approved top-up cap and a set-up fee exist only in the Billing API ("Manual Pricing", legacy but permitted). Recommended: Billing API in EUR, 30-day plan plus capped usage line; get written confirmation from Partner Support that a new app may select it.
8. **One app, one review**: identity verification and the customer-data form before submission; expect about 30 days.
9. **Storefront**: theme app extension with a small loader, panel from our host, App Proxy for the signed bootstrap only, every host declared under `[network_access]`.
10. **Agents**: Shopify AI Toolkit plugin; `shopify app security check` and the App Store self-review in CI.

## 1. Template, packages, CLI, API version

| Fact | Mark | Source |
| --- | --- | --- |
| `shopify app init` → "Build a React Router app", "the recommended path for most apps". Remix template and `--template remix` are deprecated for new projects (search extracts) | C | [S37] [S36] |
| npm, 15 Dec 2026: `@shopify/cli` 5.2.4 (5.0.0 on 27 Oct 2026; Node ≥ 22.12), `@shopify/shopify-app-react-router` 4.0.6, `@shopify/shopify-api` 15.1.4, `@shopify/app-bridge-react` 4.3.1, `@shopify/polaris-types` 2.0.0, `@shopify/dev-mcp` 1.19.7 | N | [S36] |
| Template (`main`): `ApiVersion.October26`, `distribution: AppDistribution.AppStore`, `future.expiringOfflineAccessTokens: true`, Prisma session storage (SQLite; use Postgres), `<s-app-nav>`, `[webhooks]` and `[events]` blocks. Its `package.json` still pins the server package at `^3.0.1` and Polaris types 1.0.1: raise both | N | [S36] |
| CLI: `app dev` (tunnel, dev-store preview), `app deploy` (configuration and all extensions form one app version; `--no-release`, then `app release`), `app config link/use` for a staging app, `store create dev`. CI: `SHOPIFY_SERVICE_ACCOUNT_TOKEN`, `deploy --config <name> --allow-updates`; `--allow-deletes` also deletes extension data on stores | C | [S37] |
| TOML: root keys (`client_id`, `application_url`, `embedded`, `handle`), `[access_scopes]`, `[access.admin]`, `[auth]`, `[webhooks]`, `[events]`, `[app_proxy]`, `[network_access]`, `[sidekick]`, app-owned metafield definitions | C | [S37] [S28] [S39] |
| Stable: 2026-01, 2026-04, 2026-07, 2026-10 (latest, until 16 Oct 2027). 2027-01 is the release candidate, stable on 1 Jan 2027. Quarterly; 12 months of support; an unsupported version is served by the oldest supported one (`X-Shopify-API-Version`) | C | [S1] |
| New public apps: GraphQL Admin API only (since 1 Apr 2025); no submission with APIs deprecated within 90 days | C | [S7] [S8] |

## 2. Admin UI

| Fact | Mark | Source |
| --- | --- | --- |
| `@shopify/polaris` (React) is marked "deprecated and no longer maintained" on npm. Polaris web components 2.0 are stable (`https://cdn.shopify.com/shopifycloud/polaris-2.js`; `polaris.js` stays on 1.1); 2.1 is a release candidate since 11 Dec 2026 (table selection, sorting, filters). Server package ≥ 4.0.0 loads `polaris-2.js` by default | CH | [S35] |
| Built for Shopify apps must match the new admin look by 1 May 2027 | N | [S35] |
| Embedded: `embedded = true`, `app-bridge.js` as first script, ID tokens instead of third-party cookies or local storage, works in Chrome incognito, `frame-ancestors` per shop without wildcard | C | [S7] [S8] [S38] |
| "Don't recreate the admin's interface inside the app body, such as its sidebar, top bar, or search field"; navigation is `<s-app-nav>` with `<s-link>` | N | [S42] [S36] |
| Full screen: `<s-app-window id src>` loads an app route over the whole screen; title and actions come from `<s-page>` in that route; `data-save-bar` guards unsaved changes. Requirement 2.2.7: open only on merchant interaction, never from the navigation. `s-modal` sizes `small-100` … `large-100` | C | [S42] [S7] |
| Keyboard shortcuts inside the iframe: nothing documented. Key events reach the app only while focus is in its iframe; conflicts with admin shortcuts untested | NC | — |

Consequence: today's admin shell (own sidebar, number keys for screens) cannot be carried over unchanged.

## 3. Authentication

| Fact | Mark | Source |
| --- | --- | --- |
| Managed installation: scopes in TOML, deployed; no OAuth callback routes; added scopes are approved when the merchant next opens the app; `optional_scopes` after install | C | [S37] |
| ID (session) token: expires after one minute; HS256 with the client secret; check `exp`, `nbf`, `aud` = client id, `iss` = shop origin + `/admin`, `dest` = shop origin; else `401`. On 11 Dec 2026 seven Shopify libraries were patched for incomplete ID-token validation: use current versions | C / N | [S44] [S43] |
| Token exchange: `POST https://{shop}.myshopify.com/admin/oauth/access_token`, `grant_type=urn:ietf:params:oauth:grant-type:token-exchange`, `requested_token_type` offline (default) or online, `expiring=1` | C | [S2] |
| Online token: 24 hours or until logout | C | [S2] |
| Expiring offline token: access 1 hour (`expires_in` 3600); refresh token 90 days when issued (7776000). Every refresh returns a new pair. The previous refresh token works until the new one is used, at most 30 days after its first use, never past its original expiry. A new token exchange retires all other refresh tokens of the app on that store: "Don't do the two at the same time for the same store" | C (the plan's "to verify" is settled) | [S2] |
| Mandatory for public apps created from 1 Apr 2026 (requirement 3.1.2); non-expiring tokens lead to delisting on 1 Jan 2027 | C | [S2] [S3] [S7] |
| After a refresh token has expired: not described. Assume the merchant must open the app again | NC | [S2] |

## 4. Webhooks and Events

| Fact | Mark | Source |
| --- | --- | --- |
| TOML: `[webhooks] api_version`; `[[webhooks.subscriptions]]` with `topics`, `uri`, `filter`, `include_fields`, `compliance_topics` | C | [S37] |
| Mandatory: `customers/data_request`, `customers/redact`, `shop/redact`. Answer 2xx, `401` on a bad HMAC; act within 30 days; API terms: delete all merchant data within 30 days of uninstall; review rejects apps that fail | C | [S9] |
| `customers/redact` arrives **5 days** after the erasure request (10 until 10 Nov 2026), regardless of order age; held while a scheduled gift card is undelivered. `shop/redact`: 48 hours after uninstall | CH | [S9] [S19] |
| HTTPS delivery: 1 s to connect, 5 s in total; anything but 2xx (also 3xx) fails; 8 retries over 4 hours; after 8 consecutive failures a subscription created through the Admin API is deleted (TOML-declared ones are not mentioned) | C | [S10] |
| `X-Shopify-Hmac-Sha256` = base64 HMAC-SHA256 of the raw body with the client secret (after a secret rotation the new one applies within an hour). `X-Shopify-Webhook-Id` is stable across retries; `X-Shopify-Event-Id` links several subscriptions. No ordering guarantee: use `X-Shopify-Triggered-At` or `updated_at`. Shopify recommends reconciliation jobs | C | [S10] [S11] |
| Events, "successor to classic webhooks", generally available since 1 Oct 2026 (`2026-10`): TOML only; `[[events.subscription]]` with `handle`, `topic`, `actions`, `triggers`, `query` (GraphQL, at most 100 cost points), `query_filter`. 18 resource topics, among them Product, Customer, Order, Refund, InventoryItem, Metaobject; lifecycle and compliance topics are not among them. Headers include `Shopify-Topic`, `Shopify-Action`, `Shopify-Handle`, `Shopify-Webhook-Id` (deduplication), `Shopify-Triggered-At`, `Shopify-Shop-Domain`, `Shopify-Hmac-Sha256`. Classic webhooks stay supported | N | [S12] |
| Timeout and retry values for Events ("same delivery infrastructure") | NC | [S12] |
| Pub/Sub (Shopify's recommended cloud option) and EventBridge: regions and data location are not stated; either adds a US cloud as sub-processor for customer payloads | NC | [S11] |

## 5. Data

| Fact | Mark | Source |
| --- | --- | --- |
| Bulk queries: 5 at a time per app and shop from `2026-01`; finish within 10 days; result URL valid one week; at most 5 connections and 2 nesting levels; JSONL with `__parentId`; `bulk_operations/finish` is not guaranteed, so poll | C | [S13] |
| Since 6 Nov 2026 a Partner app must switch on "Allow bulk queries" / "Allow bulk mutations" in the Partner Dashboard; 31 days without a run and the access lapses until switched on again. Blocked without an IP allow-list since 12 Nov 2026 | N | [S14] [S3] |
| Rate limits per app and shop (restore per second / bucket, points): Standard 100 / 2,000; Advanced 200 / 4,000; Plus 1,000 / 20,000; enterprise 2,000 / 40,000. One query ≤ 1,000 points; input arrays ≤ 250; pagination ends at 25,000 objects | C | [S15] |
| Protected customer data: level 1 = customer data without name, address, phone, e-mail; level 2 = those fields, each with a stated reason. Public apps need a review; form under Dev Dashboard → Settings → Access requests; "applying … isn't possible while the app is under review". Development stores work once the form is saved. Unapproved fields return `null` plus an error. Shopify may audit | C (answers the plan's timing question) | [S16] [S33] |
| `read_all_orders`: otherwise orders of the last 60 days; request under Access requests before declaring the scope; "demonstrate need" | C | [S17] [S7] |
| Consent: `emailMarketingConsent { marketingState, marketingOptInLevel, consentUpdatedAt, sourceLocation }`. States NOT_SUBSCRIBED, PENDING, SUBSCRIBED, UNSUBSCRIBED, REDACTED, INVALID; an app writes only SUBSCRIBED, UNSUBSCRIBED or PENDING through `customerEmailMarketingConsentUpdate` (`write_customers`). Levels SINGLE_OPT_IN, CONFIRMED_OPT_IN, UNKNOWN. Without a timestamp the request time counts | C | [S18] |
| Whether Shopify's double-opt-in setting sends its own confirmation mail when an app writes PENDING | NC | — |
| Erasure: `customerRequestDataErasure(customerId)` needs `write_customer_data_erasure` (absent from the plan's scope table); `customerCancelDataErasure` exists; processed after 5 days | C / CH | [S19] |
| Scopes to add to the plan: `write_app_proxy`, `read_legal_policies`, `read_markets`, `read_translations`; `read_price_rules` was removed in `2026-10` | N | [S17] |

**Written requirements for protected customer data (headings verbatim, [S16]).** Level 1: (1) process only the minimum personal data required; (2) inform merchants what personal data you process and why; (3) limit processing to the stated purposes; (4) respect and apply customer consent decisions; (5) respect opt-outs of data sharing ("data sale"); (6) allow opt-out of automated decision-making with legal or significant effects; (7) make privacy and data protection agreements with merchants; (8) apply retention periods; (9) encrypt data at rest and in transit. Level 2 adds: (1) encrypt backups; (2) keep test and production data separate; (3) have a data loss prevention strategy; (4) limit staff access; (5) require strong passwords for staff accounts; (6) keep an access log to protected customer data; (7) implement a security incident response policy.

## 6. Storefront

| Fact | Mark | Source |
| --- | --- | --- |
| Theme app extension: 10 MB in total, 30 blocks, 100 locale files of 15 KB, 100 KB Liquid (enforced at deploy); suggested 10 KB compressed JS and 100 KB CSS. Targets: `content` (app blocks); `head`, `compliance_head`, `body` (embeds). `assets/` is served by Shopify's CDN. `available_if` reads a boolean app-data metafield. Embeds are off after install: give a deep link (requirement 5.1.3) | C | [S20] [S7] |
| Requirement 5.1.5: customer data collected on the storefront (an e-mail typed into the chat) must be returned to the merchant's admin. 5.1.4: attribution at most 24 × 24 px | N | [S7] [S8] |
| App Proxy: one route per app (`[app_proxy] url`, `prefix`, `subpath`; scope `write_app_proxy`); merchants can change the path per store, so build links from `path_prefix`. Shopify adds `shop`, `path_prefix`, `timestamp`, `signature`, `logged_in_customer_id` (empty when not logged in), `X-Forwarded-For`. Signature: hex HMAC-SHA256 over the other parameters, sorted, concatenated without separator, keyed with the client secret. `Cookie` and `Set-Cookie` are stripped; `application/liquid` is rendered in the theme | C | [S21] |
| Proxy streaming, server-sent events, timeout, caching: undocumented; one community thread reports buffering until the response ends | NC | [S21] [S41] |
| `[network_access]`: `allowed_sources` (with scheme; `wss://` separately; `https://*.host` wildcard) and optional `allowed_navigation_hosts`. Deploys and submissions rejected without it since 8 Dec 2026; delisting 1 Jan 2027; script tags stop loading 1 Mar 2027. Shopify merges all apps' sources into one Content Security Policy; other links show an exit prompt. `assets/` files and the proxy URL are not listed | C | [S6] [S3] |
| Customer Privacy API: `Shopify.loadFeatures({name: 'consent-tracking-api', version: '1.0'})`; gate on `analyticsProcessingAllowed()`, `marketingAllowed()`, `preferencesProcessingAllowed()`, `saleOfDataAllowed()`; listen for `visitorConsentCollected`; `setTrackingConsent` only after a visitor action; never read Shopify's cookies | C | [S22] |
| Web pixel extension: `runtime_context = "strict"` (web worker, no DOM); `[customer_privacy]` declares `analytics`, `marketing`, `preferences`, `sale_of_data`; callbacks run only after consent, earlier events are replayed; activate with `webPixelCreate`; runs on storefront, checkout, post-purchase | C | [S23] |
| Cart attributes are lost with dynamic checkout buttons ("Buy it now", wallets). Attribution must not depend on them | C (extracts only) | [S41] |
| Markets: Storefront API `@inContext(country:, language:)` returns market currency and translations, applied context in `extensions.context`; Admin API `ProductVariant.contextualPricing` | C | [S24] |

## 7. Other surfaces

| Surface | Fact | Mark | Source |
| --- | --- | --- | --- |
| Customer account UI extensions | `2026-10`; block, full-page and static targets; Preact and web components; bundle ≤ 64 KB (128 KB full page); protected-data approval before going live | C | [S25] |
| Admin blocks and actions | Blocks on product, order and customer pages (merchants pin them); `fetch()` to the app carries an ID token; ≤ 64 KB; feature-complete, no promotion | C | [S26] [S7] |
| Flow | `flow_trigger` extension, fired with `flowTriggerReceive`, payload under 50,000 bytes; Flow is on every paid plan | C | [S27] |
| Metafields, metaobjects | App-owned namespace `$app`, definitions in TOML (`[product.metafields.app.<key>]`), `access.storefront` NONE or PUBLIC_READ; app-data metafields for `available_if`. Scope for product metafields and TOML metaobject definitions | C / NC | [S28] |
| Discount codes | `discountCodeBasicCreate` (`usageLimit`, `appliesOncePerCustomer`, `context.customers`); `discountRedeemCodeBulkAdd` ≤ 250 codes per call, asynchronous; 20,000,000 unique codes per store (extract) | C | [S29] |

## 8. Billing

| Topic | Shopify App Pricing (default for new public apps; formerly "Managed Pricing") | Billing API ("Manual Pricing", legacy, permitted) |
| --- | --- | --- |
| Shapes | Free, monthly, yearly; usage meters (5 per plan, 6 tiers) billed monthly, not on yearly-only plans; 8 public plans; **no usage caps, no one-time purchases** | 30-day or annual recurring; usage line with `cappedAmount` per 30 days (webhook at 90 %); one-time purchases |
| Prices | **USD only**; merchants billed in EUR, CHF, GBP and 11 other currencies see an estimate and pay the converted amount | Charges in the merchant's billing currency (`shopBillingPreferences`) |
| Code | Plans in the Partner Dashboard, plan page hosted by Shopify; usage via App Events API (`POST https://api.shopify.com/app/2026-10/events`, 500 requests/s); status **only** from the Partner API `activeSubscription` | `appSubscriptionCreate`, `appUsageRecordCreate`; status from the Admin API |
| Trials, tests | Trial days counted across 180 days, not reset by reinstall; free on development stores | `trialDays`; `test: true` |

**CH** against 8.5: the two are not equivalent, and after opting into App Pricing an app cannot create Billing API recurring charges. [S30]

**C** [S31] [S7]: every App Store app bills through Shopify; 0 % revenue share on the first US$1,000,000 of lifetime gross revenue (from 1 Jan 2025), 15 % above; 2.9 % processing fee plus tax; registration US$19; refunds not deducted. **NC**: the "Regulatory Operating Fee" for some countries, payout currency and schedule.

## 9. Review and listing

| Fact | Mark | Source |
| --- | --- | --- |
| IP allow-list, precisely: bulk operations blocked since 12 Nov 2026; delisting and no new installs since 20 Nov 2026; merchant notice from 15 Dec 2026; on 15 Jan 2027 API access revoked, app uninstalled and removed. Set in the Dev Dashboard, not in TOML: ≤ 250 addresses or CIDR ranges (IPv4 /16, IPv6 /32 or narrower), or ≤ 10 ASNs narrowed by ≤ 10 countries. Applies to every GraphQL and REST Admin API call (`403`); not to the Storefront API, direct API access from embedded pages, or dev preview. The plan's sentence is correct | C | [S3] [S4] [S5] |
| Install flow: no manual shop-domain entry; authenticate immediately after install and reinstall; then the app UI; plan changes without support; test credentials without 2FA; English screencast | C | [S7] |
| Since 10 Nov 2026: identity verification; one new app in review per organisation; each published app needs 10 installs on paid stores before the next submission; growing cooldowns after rejections; zero installs after six months means removal | N | [S33] |
| Storefront Lighthouse score may drop by at most 10 points (home 17 %, product 40 %, collection 43 %) | C | [S8] |
| Review time: no official figure. Forum extracts 2026: posted target 5–10 business days; staff replies of about 30 days until a reviewer is assigned; single reports of months | C (extracts only) | [S41] |
| Before approval a public app installs only on development stores (forum extracts with staff replies; the docs only say approval is required). Limited visibility is a listing setting: install by listing URL, not indexed | C (extracts only) | [S32] [S41] |
| Built for Shopify: 50 net installs on paid shops, 5 reviews, minimum rating; admin LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms (75th percentile); no separate sign-up. Email-marketing category: web pixel, customer sync, Shopify segments through a customer segment action extension, visitors API | C | [S34] |
| Listing: English listings are machine-translated into German, French, Dutch, Spanish, Danish, Swedish, Brazilian Portuguese and Simplified Chinese; own translations replace them; claim only fully supported UI languages; install eligibility can be limited by country, currency and sales channel | N | [S8] |

## 10. Tools for coding agents

- **Shopify AI Toolkit** [S38]: plugin (`claude plugin install shopify-ai-toolkit@claude-plugins-official`), one `shopify` skill, the local Dev MCP server (`npx -y @shopify/dev-mcp@latest`, no authentication), validation of GraphQL, Liquid and extensions, an App Store self-review. Sends usage data to Shopify unless `OPT_OUT_INSTRUMENTATION=true` or `DO_NOT_TRACK=1`.
- **`shopify app security check`** [S38]: 37 checks, among them `APP_PROXY_UNVERIFIED_SIGNATURE`, `MISSING_TENANT_ISOLATION`, `REQUEST_DERIVED_SHOP_SCOPE`, `MISSING_COMPLIANCE_WEBHOOKS`, `EOL_API_VERSION`.
- **Docs as Markdown**: every docs and changelog page answers at `<url>.md` (tested); `llms.txt` does not exist.
- `shopify app deploy --no-release` checks Events query cost without releasing [S12].

## 11. Shopify's own AI features since 5 December 2026

- **Storefront assistant (Inbox).** No change found; a December search could not be run. October–November extracts: the agent answers anonymous visitors, offers staff hand-off after each message, personalises for buyers signed in with Shop. [S41]
- **Sidekick.** No change found. For us: any app can ship Sidekick app extensions (app data, app actions; `[sidekick] extensions_summary`; 20 tools per app) and start a conversation with `shopify.sidekick.launch()` (28 Oct 2026). [S39]
- **Knowledge base.** No interface for writing facts found; the plan's hypothesis stays unconfirmed. Reading changed: the Storefront MCP tool `search_shop_policies_and_faqs` gives way to `ask_business` at `https://{shop-domain}/api/ucp/mcp`, which returns a generated answer; migrate by 15 Jan 2027, when the standalone app is retired. [S40] [S41]
- **Agentic storefronts and UCP.** Increments only: Catalog API returns shipping prices and delivery dates (4 Dec 2026); cart permalinks support UCP at `/buy` (28 Oct 2026). No "Winter '27 Edition" found. [S40]

## Not confirmed / to re-check at build time

1. May a new public app choose the Billing API at submission? Payout currency and schedule? (Partner Support, in writing.)
2. Regulatory Operating Fee for EU merchants.
3. Behaviour after refresh-token expiry; retry and timeout values of Events; removal of TOML-declared subscriptions after failures.
4. App Proxy: streaming, timeout, caching; `logged_in_customer_id` with new customer accounts.
5. Does writing PENDING trigger Shopify's confirmation mail?
6. Keyboard shortcuts in the iframe and in `s-app-window` (spike).
7. EventBridge and Pub/Sub regions.
8. Review queue length; the development-store rule for unapproved apps (forum only).
9. Scope for app-owned product metafields; a write interface to the knowledge base.
10. Patched package versions for the ID-token fix of 11 Dec 2026.
11. Shopify's merchant AI announcements after 5 December.

## Sources

On `https://shopify.dev` unless a full URL is given.

| Key | Page (date) |
| --- | --- |
| S1 | `/docs/api/usage/versioning` |
| S2 | `/docs/apps/build/authentication-authorization/access-tokens` |
| S3 | `/docs/apps/build/security` |
| S4 | `/docs/apps/build/dev-dashboard/ip-allowlist` |
| S5 | `/changelog/public-apps-without-an-ip-allowlist-will-be-uninstalled` (11 Dec 2026) |
| S6 | `/docs/apps/build/security/storefront/declare-network-access`; `/changelog/posts/network-access-declarations-are-now-required-for-apps-that-run-on-the-online-store` (19 Nov 2026) |
| S7 | `/docs/apps/launch/shopify-app-store/app-store-requirements` |
| S8 | `/docs/apps/launch/shopify-app-store/best-practices` |
| S9 | `/docs/apps/build/compliance/privacy-law-compliance` |
| S10 | `/docs/apps/build/webhooks/verify-deliveries` |
| S11 | `/docs/apps/build/webhooks`; `/docs/apps/build/webhooks/subscribe/get-started` |
| S12 | `/changelog/next-generation-events-are-now-generally-available` (1 Oct 2026); `/docs/apps/build/events-webhooks`; `/docs/api/events`; `/docs/apps/build/events/migrate-from-webhooks` |
| S13 | `/docs/apps/build/apis/graphql-admin/bulk-operations/queries` |
| S14 | `/changelog/partner-apps-must-enable-bulk-operations-before-use` (6 Nov 2026) |
| S15 | `/docs/apps/build/apis/graphql-admin/rate-limits`; `/docs/api/usage/limits` |
| S16 | `/docs/apps/launch/protected-customer-data` |
| S17 | `/docs/api/usage/access-scopes` |
| S18 | `/docs/api/admin-graphql/latest/mutations/customerEmailMarketingConsentUpdate`; `…/enums/CustomerEmailMarketingState`; `…/enums/CustomerMarketingOptInLevel` |
| S19 | `/docs/api/admin-graphql/latest/mutations/customerRequestDataErasure`; `/changelog/updated-handling-of-customer-data-erasure-requests` (11 Nov 2026) |
| S20 | `/docs/apps/build/online-store/theme-app-extensions/configuration` |
| S21 | `/docs/apps/build/online-store/app-proxies`; `…/app-proxies/authenticate-app-proxies` |
| S22 | `/docs/api/customer-privacy` |
| S23 | `/docs/apps/build/marketing-analytics/build-web-pixels`; `…/marketing-analytics/pixels` |
| S24 | `/docs/storefronts/headless/building-with-the-storefront-api/in-context`; `/docs/api/admin-graphql/latest/objects/ProductVariantContextualPricing` |
| S25 | `/docs/api/customer-account-ui-extensions/latest` |
| S26 | `/docs/api/admin-extensions/latest` |
| S27 | `/docs/apps/build/flow`; `/docs/apps/build/flow/triggers/reference` |
| S28 | `/docs/apps/build/custom-data/ownership` |
| S29 | `/docs/api/admin-graphql/latest/mutations/discountRedeemCodeBulkAdd`; `…/discountCodeBasicCreate`; `https://help.shopify.com/en/manual/discounts/discount-methods/discount-codes` (extract) |
| S30 | `/docs/apps/launch/billing`; `/docs/apps/launch/billing/shopify-app-pricing`; `/docs/api/app-events`; `/docs/apps/launch/billing/subscription-billing/create-usage-based-subscriptions`; `/changelog/estimated-local-currency-prices` (28 Oct 2026) |
| S31 | `/docs/apps/launch/distribution/revenue-share` |
| S32 | `/docs/apps/launch/distribution`; `/docs/apps/launch/distribution/visibility` |
| S33 | `/changelog/shopify-app-store-submission-requirements-build-grow-then-expand` (10 Nov 2026); `/docs/apps/launch/app-store-review/submit-app-for-review` |
| S34 | `/docs/apps/launch/built-for-shopify/requirements` |
| S35 | `/docs/apps/build/app-home/polaris2`; `/changelog/polaris-2-1-r-c-1` (11 Dec 2026, extract); npm registry, `@shopify/polaris` |
| S36 | `https://github.com/Shopify/shopify-app-template-react-router` (files on `main`); npm registry |
| S37 | `/docs/apps/build/scaffold-app`; `/docs/apps/build/cli-for-apps/app-configuration`; `/docs/apps/launch/deployment/deploy-in-ci-cd-pipeline`; `/docs/apps/build/authentication-authorization/app-installation` |
| S38 | `/docs/api/ai-toolkit`; `/docs/apps/build/devmcp`; `/docs/apps/build/security/app-security-checks` |
| S39 | `/docs/apps/build/sidekick` |
| S40 | `/docs/agents`; `/changelog/storefront-mcp-policies-and-faqs-tool-is-being-deprecated-in-favor-of-ucp-mcp-ask-tool` (11 Nov 2026); `/changelog` (entry list) |
| S41 | Search extracts: `https://community.shopify.dev/t/longer-app-store-review-times-what-you-need-to-know/31728`; `https://community.shopify.dev/t/unlisted-shopify-app-review-required-before-installation/33101`; `https://community.shopify.com/t/how-can-shopify-app-proxy-be-configured-to-allow-sse/295440`; `https://help.shopify.com/en/manual/online-store/dynamic-checkout/compatibility`; `https://changelog.shopify.com/posts/knowledge-base-is-now-available-in-your-admin`; `https://apps.shopify.com/inbox` |
| S42 | `/docs/api/app-home/latest/app-bridge-web-components/app-window`; `/docs/apps/design-guidelines/app-structure` |
| S43 | `/changelog/app-security-updates-patch-your-id-token-validation` (11 Dec 2026) |
| S44 | `/docs/apps/build/authentication-authorization/session-tokens` |
