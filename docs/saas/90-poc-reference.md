# 90 — Reference: what to re-read in the proof of concept

> **Owner of:** the map from specification chapters to the proof of concept's documents, tested rule modules and tests that are worth re-reading when a part is built.
> **Not here:** any rule, number or text the product follows — those live in the owner chapters ([`01-foundation.md`](./01-foundation.md), chapters 10–42). The reasons behind product choices are in [`../SAAS_PLAN.md`](../SAAS_PLAN.md); live state of the proof of concept is in [`../ROLLOUT_TODO.md`](../ROLLOUT_TODO.md).

## 1. How to use this file

1. Before a work package, open its chapter's table in section 2; read the rows marked *as is* and *parametrise* in full and the *idea* rows for edge cases only.
2. The specification wins every disagreement. A proof-of-concept (PoC) file never decides a rule, a number or a text; a difference worth keeping becomes a specification change first ([`AGENTS.md`](./AGENTS.md)).
3. Copy nothing: no code and no client name, domain, persona, prompt, product vocabulary, copy or data. Write the rule anew in `packages/core` from the owner chapter.
4. Port a test of section 3 as cases rewritten with the fixture shops of `packages/testing`, never as a file.
5. Paths are relative to the PoC's repository root; a bare `name.mjs` is `src/lib/name.mjs` with its `name.test.mjs` beside it, a bare `NAME.md` is `docs/NAME.md`.

## 2. Map by chapter

Each row names one PoC document or module, the rule or lesson it holds, and its class (defined here):

| Class | Short form | Meaning |
| --- | --- | --- |
| Rule portable as is | *as is* | Pure logic, free of client content and of German, euro and time-zone constants; rebuild it from the owner chapter with the PoC's cases. |
| Rule portable after parametrising | *parametrise:* … | The logic holds; what follows the colon becomes a parameter, a setting or a message-catalog entry. |
| Idea only | *idea* | The design is replaced; read it for edge cases. |
| Client-specific: do not carry over | *client* | Content or behaviour of one shop; nothing of it enters the product. |

### 10 — The Shopify app ([`10-shopify-app.md`](./10-shopify-app.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `CATALOG_SYNC.md` (webhook sections) | Answer a webhook at once, work after the answer, coalesce bursts per product | idea |
| `CUSTOMERS.md` (import, reconcile) | Bulk-import customers before orders, resumably; the nightly reconcile is the truth | idea |
| `shopify-webhook.mjs` | HMAC over the raw body before any parsing, compared in constant time | as is |
| `shopify-app-proxy.mjs` | Proxy signature over every parameter but the signature; trust only ids Shopify adds; refuse stale requests | parametrise: freshness window |
| `shopify-throttle.mjs` | After a throttle, wait for the cost bucket to refill, with capped waits | as is |
| `shopify-retry.mjs` | Retry reads on transient statuses; never retry a timed-out mutation blindly | as is |
| `shopify-bulk-core.mjs` | Child lines of a bulk result follow their parent, also across chunk borders | as is |
| `shopify-backpressure.mjs` | A webhook storm is absorbed: one gate per shop, pending refreshes drained later | idea |
| `shopify-sync-health.mjs` | No webhook for two days, or no full sync for 36 hours, is a visible problem | parametrise: thresholds, messages |
| `outbox-core.mjs` | Writes carry the target state; a permanent user error ends retries at once | parametrise: kinds, attempt limit |

### 11 — The advisor and the AI layer ([`11-advisor.md`](./11-advisor.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `PROMPT_CACHING.md` | Prefix order; which byte changes broke the cache | idea |
| `AI_MODELS.md`, `ai-models.mjs` | One place maps each call site to model and effort; limits of long calls | idea |
| `frontend/API_CONTRACT.md` §2, `frontend/03-chat-protocol-and-rendering.md` §20 | Card-selection contract; the history wall; lost tool parts | idea |
| `recommended-products.mjs` | Cards come only from explicit display-tool calls, never from retrieval; unknown ids are dropped | as is |
| `availability.mjs` | One predicate decides whether a product may be recommended now | as is |
| `product-ref.mjs` | Variant pinning, default variant and effective price when a reference is resolved | idea (handles give way to ids, BRN-003) |
| `chat-message-sanitize.mjs` | A tool call without a stored result is never replayed; some results never are | parametrise: tool names |
| `email-offer-trigger.mjs` | Code, not the prompt, adds the contact offer, capped per conversation | parametrise: cap, tool names |
| `conversation-analysis-core.mjs` | Analysis answers are parsed against closed lists and clamped | parametrise: lists from the pack (ADV-072) |
| `conversation-title.mjs` | A list title is derived without a model call | parametrise: fallback title |
| `conversation-create.mjs` | The conversation row exists before the first turn, so a new chat is never lost | idea |
| `order-status-core.mjs` | Status from real order data; returns and complaints still hand over; bounded live lookups | idea (P3 `get_order_status`) |
| `customer-account-data.mjs`, `src/lib/customer-memory.ts` | When a signed-in shopper's data may personalise an answer | idea |
| `object-stream.mjs`, `analytics-report-budget.mjs` | Read a streamed call to its end; budget from the step's start; start no call that cannot finish | idea |
| `ai-assist-schemas.mjs` | One vendor's limits on structured-output schemas | idea |
| `settle-within.mjs` | Wait for best-effort work a bounded time; it may finish in the background | as is |
| `slot-limiter.mjs` | A finished task hands its slot to the first waiter, so no caller jumps the queue | as is |
| `system-prompt-core.mjs` (+ `.fixtures.mjs`, `system-prompt-core.de.golden.txt`), `tool-descriptions.mjs` | Prompt and tool copy of one shop | client |

### 12 — The storefront widget ([`12-widget.md`](./12-widget.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `frontend/02-widget-architecture.md` §§6, 8, 12, 15, 18, 21 | Load path, configuration, storage and failure states of a hand-copied widget | idea |
| `frontend/03-chat-protocol-and-rendering.md` §§5, 9, 11, 12, 20 | Stream parsing, rendering traps, tool rendering | idea |
| `frontend/04-accounts-sign-in-and-consent.md` §§8, 10.5, 11; `frontend/06-commerce-and-storefront-integration.md` §§7, 8 | Hand-over on a shared browser; cart attributes; theme touch points | idea |
| `frontend/API_CONTRACT.md` §0 | Additive-only protocol for a client that cannot be redeployed | idea |
| `frontend/CONSENT_CONTRACT.md` §1 | Text verbatim, boxes unchecked, decline as easy as accept, the shown text echoed | as is |
| `page-context.mjs` | Page facts ride on typed messages; a stable holdout bucket per session | parametrise: holdout share |
| `consent-variants.mjs` | Framing variants above an unchanged consent text, picked by a stable hash | parametrise: variant texts, ids |
| `consent-ask-policy.mjs` | Ask a signed-in person in at most N sessions; never ask an address that cannot receive mail | parametrise: N |
| `capture-validation.mjs`, `feedback-validation.mjs` | Strict request validation; both consent boxes start unchecked | parametrise: limits, error codes |
| `shopify-cart-url.mjs` | Cart links from numeric variant ids only | parametrise: shop domain |
| `locale.mjs`, `api-messages.mjs` | Locale normalisation; a stable error code with a localised message | parametrise: locale list, catalog |
| `widget-fingerprint.mjs` | The live build was recognised by strings, because it carried no version | idea |
| `frontend/01-storefront-theme.md`, `frontend/07-feature-and-kpi-playbook.md` | One theme and its feature plans | client |

### 13 — Catalog and Brain ([`13-brain.md`](./13-brain.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `CATALOG_SYNC.md` | Scheduled sync plus per-product webhook refresh; what a failed run left behind | idea |
| `catalog-merge.mjs` | An unchanged product is a no-op; re-embed only when the embedded text changed | as is |
| `embed-resilience.mjs` | One failed chunk must not discard a whole embedding run | as is |
| `embedding-doc.mjs` | Embed needs and uses, not specifications; a version and a hash decide re-embedding | idea (its use-case vocabulary is client) |
| `catalog-pair.mjs`, `catalog-search-core.mjs`, `openai-error.mjs` | Two files kept consistent; accent-tolerant name search; billing errors logged apart from transient ones | idea |
| `shopify-richtext.mjs` | A rich-text metafield arrives as a JSON document and is flattened to text | as is |
| `QA_KNOWLEDGE.md`, `qa-core.mjs` | Questions the advisor could not answer become reviewed answers; a fingerprint dedupes questions | parametrise: prompt, metafield names |
| `qa-links.mjs` | Links in an answer render as text, never as a raw address | as is |
| `IMPROVEMENT_LOOP.md`, `improvement-core.mjs`, `improvement-decision.mjs`, `src/lib/directives-store.ts` | Directives as versioned data; runs in phases; suggestions per lane | idea |
| `CONFIGURATOR.md` | A guided consultation that hands its answers to the advisor | idea (guided flows, P3; content is client) |

### 14 — Customers ([`14-customers.md`](./14-customers.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `CUSTOMERS.md`, `CUSTOMER_ACCOUNT.md` §4, §8 | Mirror, ledger and nightly facts; the merge rule; the signed-in resolver | idea |
| `REPURCHASE_ANALYSIS.md`, `repurchase-analysis.mjs` | Measure the shop: orders days apart merge into one occasion; intervals per value tier | parametrise: gap, tier cut-offs, currency |
| `customer-facts-core.mjs` | Facts at zero tokens: realised orders only; recency, frequency, value; churn risk | parametrise: thresholds, labels, currency |
| `shopify-customer-map.mjs` | Three Shopify payload shapes become one row; consent maps both ways | parametrise: minor units per currency |
| `customer-merge.mjs` | The sign-in decision between an address row and a Shopify identity | as is |
| `customer-fk-plan.mjs` | What a merge does with every table that points at a customer, checked against the migrations | idea |
| `customer-timeline.mjs` | One activity timeline, newest first, from data already loaded | parametrise: labels |
| `customer-ask-core.mjs` | An answer about one customer cites numbered sources from that record only | parametrise: source labels |
| `customer-profile-core.mjs` | A profile is normalised before it reaches a prompt; upkeep only on new signal | parametrise: persona, level and budget lists from the pack |
| `customer-profile-view.mjs`, `correspondence-core.mjs` | Profile sections and freshness; a mail thread as one capped prompt block | idea |
| `shopify-insight-tags.mjs` | Own tags carry a prefix; foreign tags are never touched; only the difference is queued | parametrise: prefix |

### 15 — Trust ([`15-trust.md`](./15-trust.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `CONSENT_FLOW.md`, `DATA_RETENTION.md` | One consent shared with Shopify; double opt-in; suppression; retention clusters | idea |
| `ANWALTSDOSSIER.md` | The questions a lawyer asked about one shop's processing | idea (the answers bind one client) |
| `consent-core.mjs` | Hard blocks first; the newer act wins, the stricter one on a tie; pending never replaces subscribed; drift heals | parametrise: labels |
| `consent-copy-core.mjs`, `consent-copy-version.mjs` | Consent text versioned; the exact text shown is stored with the act | parametrise: texts (the registry, TRU-018) |
| `email-capture-core.mjs`, `doi-cooldown.mjs` | One confirmation mail per cooldown; a still-valid link is reused; a failed send blocks nothing | parametrise: cooldown, expiry |
| `optin-precheck.mjs` | Before our confirmation mail, read whether Shopify holds or awaits the consent | parametrise: timing windows |
| `marketing-optout-core.mjs` | Every block records its reason; staff could lift an unsubscribe, never a bounce, complaint or erasure | idea (the product is stricter, TRU-027) |
| `retention-options.mjs` | A window of 0 disables; empty, negative or non-numeric falls back to the default | parametrise: defaults |
| `retention-rules.mjs` | Only finished or decided rows may be deleted | idea |
| `customer-erasure-core.mjs`, `src/lib/customer-erasure.ts` | One erasure plan for every table with a personal column, checked against the migrations | idea |
| `account-export-core.mjs` | Secrets never leave, not even in the person's own export | idea |
| `capture-funnel.mjs`, `once-guarantee.mjs` | One vocabulary for an opt-in's source and outcome; live verdicts of "exactly once" | idea |
| `campaign-flags.mjs`, `platform-flags.mjs` | Legal and Shopify-writing switches default to off | idea (attestations, clearances and flags as data) |

### 16 — Desk and Campaigns ([`16-outreach.md`](./16-outreach.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `CAMPAIGNS.md` (gates, checks, release, audiences, segments), `DISCOUNTS.md`, `ADMIN_DASHBOARD.md` §3.1 | Review desk, release, audiences, codes, inbox keys | idea |
| `customer-signals.mjs` | The dedupe key names the episode, never a calendar window; priority and daily caps | parametrise: thresholds, caps; kinds become plays |
| `campaign-gates.mjs` | One gate function runs before any claim, code or send; the first failing gate is the reason | parametrise: approvals become attestations |
| `campaign-review-checks.mjs` | A verdict first (blocked, hints, ready), computed from facts already on the card | parametrise: limits, texts |
| `campaign-release-core.mjs` | Approve now, send later; a fingerprint returns a changed mail to review | parametrise: shop time zone, horizon |
| `campaign-segments.mjs` | Lifecycle segment from the last purchase and its size | parametrise: thresholds measured per shop |
| `audience-spec.mjs` | One normalised spec feeds one query; consent is always required | parametrise: presets |
| `contact-frequency.mjs` | Count mails in a window; 0 switches the check off | parametrise: window, maximum (a gate, not a warning, in the product) |
| `discount-scope.mjs` | The code covers exactly what the mail shows; one wording for coupon, text and prompt; never combinable | parametrise: phrases |
| `discount-swap.mjs` | A placeholder becomes the real code at send; a stray placeholder blocks | parametrise: placeholder, date format |
| `discount-validation.mjs`, `discount-coupon.mjs` | Percent range; text and code must agree; redeem link through the shop's discount path | parametrise: range, shop address, copy |
| `campaign-draft-core.mjs` | A draft is reused only while its offer is unchanged | parametrise: promotional copy |
| `campaign-language.mjs` | The mail language comes from the customer record when no chat language exists | parametrise: locales |
| `stock-level.mjs` | Stock shown as a status; the largest quantity a set may hold | parametrise: labels, thresholds |
| `campaign-def.mjs`, `campaign-desk-core.mjs`, `campaign-sample-core.mjs`, `email-text-mode.mjs` | Campaign states; desk selection; sample recipients that differ most; prose length modes | idea |
| `campaign-end.mjs` | The end of a running send can be moved, so a stop never needs database work | idea |
| `campaign-complement.mjs` | Similarity finds substitutes; accessories need their own pick | idea |
| `offer-countdown.mjs`, `draft-offer.mjs`, `offer-mode.mjs` | Validity as a render-time snapshot; a set or single items, never both | idea (the product states a date; sets are postponed) |
| `inbox-mail-core.mjs` | One reply item per customer, refreshed by further mails | idea (P4 replies) |

### 17 — Messaging ([`17-messaging.md`](./17-messaging.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `EMAIL_DESIGNS.md`, `EMAIL_TEMPLATES.md` §2, §4, `CAMPAIGNS.md` §9.3–9.5 and "Delivery: bounces and complaints" | Rules for every design, Outlook, block vocabulary, batch sending, provider events | idea |
| `email-delivery-events.mjs` | A hard bounce or a complaint suppresses; a delay does not | parametrise: provider event names |
| `email-webhook.mjs` | Provider signature over the raw body before parsing | idea (vendor scheme) |
| `sender-identities.mjs`, `email-sender.mjs` | A sender only from an allowed domain; quoted display name; the reply-to rule | parametrise: domains, names |
| `first-name-fallback.mjs` | A fallback is never a name; a name in a fallback blocks the release | parametrise: greetings, name lists |
| `email-prose.mjs` | Links render as clickable text, never as a raw address | parametrise: labels |
| `email-preview-links.mjs` | An admin preview never acts on the recipient: action links are neutralised | as is |
| `email-outlook.mjs`, `email-theme.mjs`, `email-shell-css.mjs` | Patterns and a lint for classic Outlook; brand tokens validated; one shared stylesheet | parametrise: fonts, colours |
| `mailing-checks.mjs` | Checks run once on the exact rendered content: size, insecure pictures, subject length | parametrise: limits (MSG-022) |
| `mailing-core.mjs`, `mailing-schedule.mjs`, `rundmail-analytics.mjs` | A lost provider answer is never re-sent under a new key; pace, schedule and analysis of bulk mail | idea (bulk is not built, B13; MSG-037) |
| `mail-template-doc.mjs`, `mail-template-render.mjs`, `mail-template-tree.mjs`, `mail-template-slots.mjs`, `mail-template-html.mjs`, `block-editor-core.mjs`, `editor-drafts.mjs` | A closed block vocabulary; mandatory blocks filled by code; a fence around custom HTML | idea (editor postponed; OUT-016) |
| `mail-template-gif.mjs`, `mail-template-gif-encode.mjs`, `large-upload.mjs` | Shrinking animated pictures; uploads past a host's request limit | idea |
| `summary-products.mjs` | The summary mail lists the cart's items and the alternatives apart | parametrise: number of alternatives |
| `email-inbound-core.mjs` | Threading by message id and references; normalised subjects | as is (P4 replies) |
| `email-countdown-image.mjs`, `email-countdown-token.mjs`, `countdown-label.mjs` | Live countdown pictures behind a signed, stateless token | idea (rejected: a deadline is a date) |
| `pdf-core.mjs`, `summary-pdf.mjs` | PDF primitives without a dependency | idea (Gotenberg replaces) |
| `campaign-letter-core.mjs`, `pingen-core.mjs`, `pingen-flag.mjs`, `pingen-webhook.mjs`, `letter-pdf.mjs`, `physical-address.mjs`, `postal-address.mjs` | Letters: address only from a lawful source; the order row before submission; every gate per letter | idea (P4 letters) |

### 18 — Proof ([`18-proof.md`](./18-proof.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `ORDER_ATTRIBUTION.md`, `BUSINESS_SNAPSHOT.md`, `ADMIN_DASHBOARD.md` §5 | Honest tiers; a versioned, personal-data-free snapshot of a period beside the one before | idea |
| `order-attribution.mjs` | A cart marker ties an order to advice; tiers named for what they prove; window from the latest anchor; unresolved markers counted; missing times fail closed | parametrise: marker key, code prefix, window |
| `kpi-revenue-core.mjs` | Revenue only from realised orders that redeemed a single-use code | parametrise: realised statuses, code prefix |
| `mo-revenue.mjs` | Every order counts once, with one tier and one channel | parametrise: tier and channel names, code prefix |
| `improvement-effects.mjs` | Before-and-after windows around a change; significance and minimum counts; releases and switches as confounders | parametrise: thresholds, labels |
| `page-context.mjs` | Arms by a stable bucket; arm comparison and sample size | parametrise: holdout share |
| `business-snapshot-core.mjs` | A rate is shown only above a minimum base | idea |
| `kpi-releases.mjs` | A release that changes a figure's meaning is data, shown beside the figure | parametrise: dates |
| `kpi-journey.mjs` | Funnel stages are nested: each a subset of the one before | parametrise: labels |
| `kpi-range.mjs` | Period presets and custom ranges validated in one place | parametrise: shop time zone |
| `ttl-cache.mjs` | A refresh asks for data newer than a moment instead of wiping the cache, so it works across instances | as is |
| `consent-experiment.mjs`, `mo-effect.mjs` | A test read as intention-to-treat; advised against comparable unadvised customers per value tier | idea (holdouts replace the comparison) |
| `kpi-match.mjs`, `kpi-event-patterns.mjs`, `kpi-widget-events.mjs`, `welcome-code-match.mjs`, `email-rating.mjs` | Purchases matched by handle; events matched by name; a shared welcome code counted by pattern; anonymous recipient ratings | idea (the product's mail ratings are staff ratings) |
| `analytics-report-core.mjs`, `analytics-report-synthesis-core.mjs`, `analytics-report-synthesis-schemas.mjs`, `analytics-report-pdf.mjs` | A model-written decision report over the snapshot | idea (report figures come from code) |

### 19 — The merchant app ([`19-admin-app.md`](./19-admin-app.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `ADMIN_DASHBOARD.md` §2, §3.1, `src/app/admin/lib/` | Rendering model, URL state, dates, inbox keys, request helpers | idea |
| `admin-tabs.mjs` | One registry for screens, groups, shortcuts and addresses | idea (Shopify's navigation replaces it) |
| `admin-datetime.mjs`, `store-datetime.mjs` | One pinned time zone for server and browser; a date is not a timestamp | parametrise: shop time zone, locale |
| `admin-format.mjs` | One formatter for numbers, money, shares and plurals | parametrise: locale, currency |
| `admin-table.mjs` | Sorting puts empty values last, collates by locale and orders numeric strings by value | parametrise: collation locale |
| `admin-customer-filter.mjs`, `admin-conversation-filter.mjs` | The same functions read and write a list's URL state, so list, count and links agree | idea |
| `admin-stream-core.mjs` | A line-delimited JSON stream decoded across split chunks, with a line limit | parametrise: messages |
| `step-loop-retry.mjs` | When a long admin step may be retried after a failed request | idea (jobs replace steps) |
| `chart-ticks.mjs` | Round axis ticks in steps of 1, 2, 2.5 or 5 | as is |
| `text-excerpt.mjs` | A one-line plain excerpt of a markdown text | as is |

### 20 — Integration and onboarding ([`20-onboarding.md`](./20-onboarding.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `DISCOUNTS.md` (welcome codes), `CUSTOMERS.md` (welcome discount, retired), `frontend/tasks/OPTIN_REWARD_2026-10-08.md` | A welcome offer is one single-use personal code | idea |
| `welcome-code-check.mjs`, `scripts/check-welcome-code.mjs` | Find the shop's welcome discount and whether a confirmation starts its mail | idea (the automation check, ONB-060) |
| `WELCOME_VOUCHER_TODO.md`, `frontend/tasks/REWARD_SHOP_TEXTS_2026-10-11.md` | One shop's checklist and texts | client |

### 21 — Authentication and authorisation ([`21-auth.md`](./21-auth.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `CUSTOMER_ACCOUNT.md` §§2–4, `frontend/ACCOUNT_CONTRACT.md` §§1–5, `FEATURE_INVENTORY.md` §11 | One-time link code; hand-over on a shared browser; a typed address never signs in; purpose-bound link tokens | idea |
| `customer-link-grant.mjs` | A sign-in links a session only through a single-use, hashed, short-lived code, for the session it names | parametrise: lifetime |
| `customer-session-link.mjs`, `signed-in-proof.mjs` | Link kinds; what proves that a session is signed in | idea (proof levels) |
| `customer-account-oauth.mjs` | PKCE with S256; signed state compared in constant time; return addresses from an allow-list | as is |
| `admin-content-type.mjs` | A state-changing request is refused in a content type that a cross-site form can send | as is |
| `admin-login-redirect.mjs` | The return path after sign-in stays inside the app | as is |
| `src/lib/token-crypto.ts` | Stored customer tokens encrypted with an authenticated cipher | idea (envelope encryption with key ids) |

### 22 — Plans, entitlements and billing ([`22-billing.md`](./22-billing.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `AI_MODELS.md`, `src/lib/ai-usage-store.ts` | Usage recorded per call site, cache reads and writes included | idea |
| `ai-pricing.mjs` | Cost per call from tokens, with cache-read and cache-write multipliers | parametrise: price table, currency |
| `ai-call-sites.mjs` | One label per call site for cost reporting | parametrise: labels |

### 30 — The public website ([`30-site.md`](./30-site.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `admin-format.mjs`, `admin-datetime.mjs` | Numbers and dates through one formatter, never ad hoc | parametrise: locale, time zone (as in 19) |
| `docs/screenshots/` | Hand-made screenshots drift; generate them | idea |
| `ANWALTSDOSSIER.md` (F-05) | A privacy text describes the processing that actually happens; a contact mailbox needs deadlines and access rules | idea |

### 31 — Documentation ([`31-docs.md`](./31-docs.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `README.md`, `frontend/README.md` | Each fact written once; a contract kept apart from the as-built description | idea |
| `FEATURE_INVENTORY.md` | Every capability has an id and a dated change table; nothing is removed without a decision | idea (also the scope sign-off, O13) |
| `ROLLOUT_TODO.md` | Live state in one place, apart from documents that describe behaviour | idea |
| `archive/` | Finished plans kept as context, never as the current state | idea |

### 40 — Infrastructure ([`40-infrastructure.md`](./40-infrastructure.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `CATALOG_SYNC.md` ("Region"), `archive/CATALOG_SYNC_DIAGNOSIS.md` | The compute region was an account setting that the repository did not show | idea |
| `DATABASE.md` | A local database behind the production driver's protocol, with seed data | idea |

### 41 — Privacy and security ([`41-privacy-security.md`](./41-privacy-security.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `ANWALTSDOSSIER.md`, `DATA_RETENTION.md` | The dossier a lawyer reviewed; retention clusters with their legal basis | idea |
| `src/lib/observability.ts` | Error reports are scrubbed before they leave, search phrases included | idea |
| `src/lib/admin-access-log.ts`, `migrations/0028_admin_access_log.sql` | An access trail of admin actions on personal data | idea (SEC-021) |
| `email-hero-marking.mjs` | The AI marker is written into each stored picture, because provenance data did not survive re-encoding | idea (AI pictures postponed) |
| `customer-erasure-core.mjs`, `retention-options.mjs` | As in 15 | as in 15 |

### 42 — Quality ([`42-quality.md`](./42-quality.md))

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `customer-erasure-core.test.mjs`, `customer-fk-plan.test.mjs`, `db-reset-plan.mjs` | Tests parse the migrations, so a new table cannot escape erasure, merge or reset | idea (the schema checks) |
| `field-reads.mjs` | Record which fields a pure function reads and compare them with the declared list | as is |
| `mail-template-render-fuzz.test.mjs` | Random documents must never crash the renderer | idea |
| `system-prompt-core.test.mjs`, `tool-descriptions.test.mjs` | Byte-pinned snapshots keep a cached prompt prefix stable | idea (their contents are client) |
| `db-errors.mjs` | Code tolerated a column that a hand-run migration had not added yet | idea (expand and contract, QA-046) |
| `business-snapshot.fixtures.mjs`, `improvement.fixtures.mjs`, `analytics-report.fixtures.mjs` | Invented figures kept consistent along a funnel | client (the technique is an idea) |

### Not carried over

Capabilities that [`02-product.md`](./02-product.md) section 7 postpones (†) or that served one shop only.

| PoC paths | What they hold | Class |
| --- | --- | --- |
| `GIFT_VOUCHERS.md`, `gift-voucher-core.mjs`, `gift-voucher-designs.mjs`, `gift-voucher-flags.mjs`, `gift-voucher-issue-core.mjs`, `gift-voucher-mail-core.mjs`, `gift-voucher-settings.mjs`, `gift-voucher-storefront.mjs`, `shopify-gift-cards-core.mjs`, `printone-core.mjs`, `printone-webhook.mjs`, `src/app/admin/gutscheine/gutscheine-core.mjs` | Vouchers designed in the shop, issued as gift cards, printed (†) | client |
| `configurator-core.mjs`, `configurator-tool-schemas.mjs`, `plan-role.mjs`, `product-rules.mjs`, `showroom-core.mjs`, `konfigurator-reset-core.mjs`, `live-check.mjs`, `kurztext.mjs` | One shop's guided consultation, quantity rules, pages and metafields | client |
| `mail-template-designer.mjs`, `mail-template-designer-settings.mjs`, `mail-designer-attachments.mjs`, `mail-designer-choice.mjs`, `mail-designer-client.mjs`, `mail-designer-pictures.mjs` | The AI mail designer (†) | client |
| `email-hero-blob.mjs`, `email-hero-context.mjs`, `email-hero-geometry.mjs`, `email-hero-gradient.mjs`, `email-hero-qa.mjs`, `email-hero-references.mjs`, `email-hero-upload.mjs`, `email-hero-upload-client.mjs`, `email-hero-variants.mjs`, `campaign-hero.mjs`, `hero-compare-report.mjs` | Per-recipient AI pictures and their checks (†) | client |
| `BUNDLES.md`, `bundle-offer-core.mjs`, `bundle-email-core.mjs`, `bundle-suggestion-core.mjs`, `set-composer-core.mjs` | Per-recipient bundles (†); never propose an owned, sold-out or invented product | idea |
| `tts-text.mjs` | Text prepared for speech, split at sentence borders | idea (voice, P4) |

## 3. Tests worth porting as specification

Each name is `src/lib/<name>.test.mjs`. Rewrite its cases against the owner chapter's rule and the fixture shops; the new suite must pass the same edge cases.

| Chapter | Test files | Edge cases the new implementation must also pass |
| --- | --- | --- |
| 10 | `shopify-webhook`, `shopify-app-proxy`, `shopify-retry`, `shopify-bulk-core`, `outbox-core` | A tampered body or parameter fails; a missing signature or secret fails closed; a signed but non-numeric customer id is refused; stale proxy timestamps; a mutation is never retried automatically; a chunk keeps an incomplete last line and never cuts a multi-byte character; a permanent error is dead at once |
| 11 | `recommended-products`, `availability`, `product-ref`, `chat-message-sanitize`, `email-offer-trigger`, `slot-limiter`, `settle-within`, `object-stream` | Retrieved but not recommended products get no card; sold-out and unknown ids are dropped, order kept; a removed variant is reported missing, never replaced by the default; replay debris is dropped; the contact offer by code respects its cap; no caller jumps the queue; a stream is read to its end |
| 12 | `page-context`, `consent-ask-policy`, `capture-validation`, `feedback-validation`, `shopify-cart-url` | One session, one bucket; no ask after N sessions or to an unmailable address; only the literal opt-in counts; limits and cleaning of feedback; cart links refuse non-numeric ids |
| 13 | `catalog-merge`, `embed-resilience`, `embedding-doc`, `qa-core`, `qa-links`, `shopify-richtext` | An unchanged product is a no-op; one failing item does not abort the run and keeps its previous vector only while version and hash match; a version bump re-embeds; one fingerprint per question; no raw address in an answer; nested rich text flattens |
| 14 | `customer-facts-core`, `repurchase-analysis`, `customer-merge`, `shopify-customer-map`, `customer-ask-core`, `shopify-insight-tags`, `customer-timeline` | Only realised orders count; close orders form one occasion; each merge branch; three payload shapes give one row; no citation without a source; foreign tags untouched |
| 15 | `consent-core`, `email-capture-core`, `doi-cooldown`, `optin-precheck`, `marketing-optout-core`, `retention-options`, `customer-erasure-core`, `account-export-core` | Hard blocks; the newer act wins both ways; a tie goes to the stricter state; an undated value never overrides a dated one; the cooldown boundary; the same link re-mailed after it; a suppressed address drops a pending request; a failed send releases its claim; window 0 deletes nothing; every personal table has a plan |
| 16 | `customer-signals`, `campaign-gates`, `campaign-review-checks`, `campaign-release-core`, `audience-spec`, `contact-frequency`, `discount-scope`, `discount-swap`, `discount-validation`, `campaign-draft-core` | Blocked people get nothing; one episode, one key; low-priority kinds capped per run; the first failing gate is reported; any change after approval changes the fingerprint; local wall time converts across daylight saving; a stray placeholder blocks; text and code agree |
| 17 | `email-delivery-events`, `first-name-fallback`, `email-prose`, `email-preview-links`, `mailing-checks`, `mailing-core`, `email-outlook`, `sender-identities`, `email-inbound-core`, `email-inbound-threading` | A transient bounce does not suppress; no name in a fallback; no raw addresses; inert previews; oversized mails refused; an attempted batch is never re-queued under a new key; only the `href` of a click target is rewritten, never a style sheet |
| 18 | `order-attribution`, `kpi-revenue-core`, `mo-revenue`, `improvement-effects`, `kpi-journey`, `kpi-releases`, `ttl-cache` | The window runs from the latest anchor; unusable markers stay counted; missing times fail closed; refunds reduce credit; every order counts once; no verdict below minimum counts; the freshness floor |
| 19 | `admin-datetime`, `admin-format`, `admin-table`, `admin-customer-filter`, `admin-conversation-filter`, `admin-stream-core`, `chart-ticks` | An order shortly after midnight shows the shop's calendar day; empty values sort last; URL state round-trips; a line split across chunks decodes once |
| 21 | `customer-link-grant`, `customer-account-oauth`, `customer-session-link`, `signed-in-proof`, `admin-login-redirect`, `admin-content-type` | Only the hash is stored; a code works once, before expiry, for the session that started the sign-in; a redeem never moves another customer; logout ends every signed-in link; tampered state fails; return paths stay inside |
| 22 | `ai-pricing` | Cache reads and writes priced by their own multipliers; the uncached remainder never negative; an unknown model is never priced by guessing |
| 42 | `customer-erasure-core`, `customer-fk-plan`, `db-reset-plan`, `mail-template-render-fuzz` | Techniques to port: parse the schema to find every personal or referencing table; fuzz a renderer |

<!-- in progress -->

