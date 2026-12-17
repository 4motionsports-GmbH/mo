# 90 — Reference: what to re-read in the proof of concept

> **Owner of:** the map from specification chapters to the documents, tested rule modules and tests of the proof of concept (PoC) that are worth re-reading when a part is built.
> **Not here:** any rule, number or text the product follows — those live in [`01-foundation.md`](./01-foundation.md) and chapters 10–42. Reasons behind product choices are in [`../SAAS_PLAN.md`](../SAAS_PLAN.md); the PoC's live state is in [`../ROLLOUT_TODO.md`](../ROLLOUT_TODO.md).

## 1. How to use this file

1. Before a work package, open its chapter's table in section 2: read *as is* and *parametrise* rows in full, *idea* rows for edge cases.
2. The specification wins every disagreement. A PoC file never decides a rule, a number or a text; a difference worth keeping becomes a specification change first ([`AGENTS.md`](./AGENTS.md)).
3. Copy nothing: no code, client name, domain, persona, prompt, product vocabulary, copy or data. Write the rule anew in `packages/core` from the owner chapter.
4. Port a test of section 3 as cases rewritten on the fixture shops of `packages/testing`, never as a file.
5. Paths are relative to the PoC's root. A bare `name.mjs` is `src/lib/name.mjs`, its test `name.test.mjs` beside it; a document path without `docs/` (`NAME.md`, `frontend/…`, `archive/…`) lies under `docs/`.

## 2. Map by chapter

Each row names a PoC path, the rule or lesson it holds, and its class:

| Class | Short form | Meaning |
| --- | --- | --- |
| Rule portable as is | *as is* | Pure logic free of client content and of language, currency and time-zone constants; rebuild it from the owner chapter with the PoC's cases. |
| Rule portable after parametrising | *parametrise:* … | The logic holds; what follows the colon becomes a parameter, setting or message-catalog entry. |
| Idea only | *idea* | The design is replaced; read it for edge cases. |
| Client-specific: do not carry over | *client* | One shop's content or behaviour; nothing of it enters the product. |

### 10 — [Shopify app](./10-shopify-app.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `CATALOG_SYNC.md` (webhooks), `CUSTOMERS.md` (import, reconcile) | Answer webhooks at once; import resumably, customers first; the reconcile is the truth | idea |
| `shopify-webhook.mjs` | Signature over the raw body before parsing, compared in constant time | as is |
| `shopify-app-proxy.mjs` | Signature over all other parameters; trust only ids Shopify adds; refuse stale requests | parametrise: freshness window |
| `shopify-throttle.mjs`, `shopify-retry.mjs` | Capped waits for the cost bucket; retry reads, never a timed-out mutation | as is |
| `shopify-bulk-core.mjs` | Child lines follow their parent across chunk borders | as is |
| `shopify-backpressure.mjs` | One gate per shop absorbs a webhook storm | idea |
| `shopify-sync-health.mjs` | Webhook or sync silence past a threshold is shown | parametrise: thresholds, messages |
| `outbox-core.mjs` | A write carries the target state; a permanent error ends retries | parametrise: kinds, attempt limit |

### 11 — [Advisor and AI layer](./11-advisor.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `PROMPT_CACHING.md`, `AI_MODELS.md`, `ai-models.mjs` | What broke the cache; one map from call site to model and effort | idea |
| `frontend/API_CONTRACT.md` §2, `frontend/03-chat-protocol-and-rendering.md` §20 | Card-selection contract; lost tool parts | idea |
| `recommended-products.mjs`, `availability.mjs` | Cards only from display-tool calls; unknown or unavailable products dropped | as is |
| `product-ref.mjs` | Variant pinning and effective price on resolve | idea (ids, not handles: BRN-003) |
| `chat-message-sanitize.mjs` | A tool call without a stored result is never replayed | parametrise: tool names |
| `email-offer-trigger.mjs` | Code, not the prompt, adds the capped contact offer | parametrise: cap, tool names |
| `conversation-analysis-core.mjs` | Analysis answers parsed against closed lists | parametrise: lists from the pack (ADV-072) |
| `conversation-title.mjs`, `conversation-create.mjs` | A title without a model call; the row exists before the first turn | idea |
| `order-status-core.mjs` | Status from real order data; returns still hand over | idea (P3 `get_order_status`) |
| `customer-account-data.mjs`, `src/lib/customer-memory.ts` | When a signed-in shopper's data may personalise an answer | idea |
| `object-stream.mjs`, `analytics-report-budget.mjs`, `ai-assist-schemas.mjs` | Read a stream to its end; budget from the step's start; one vendor's schema limits | idea |
| `settle-within.mjs`, `slot-limiter.mjs` | A bounded wait for best-effort work; a freed slot goes to the first waiter | as is |
| `system-prompt-core.mjs`, `system-prompt-core.fixtures.mjs`, `system-prompt-core.de.golden.txt`, `tool-descriptions.mjs` | One shop's prompt and tool copy | client |

### 12 — [Storefront widget](./12-widget.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `frontend/02-widget-architecture.md` §§6, 8, 12, 15, 18, 21; `frontend/03-chat-protocol-and-rendering.md` §§5, 9, 11, 12 | Load path, configuration, storage, failure states; stream parsing and rendering traps | idea |
| `frontend/04-accounts-sign-in-and-consent.md` §§8, 10.5, 11; `frontend/06-commerce-and-storefront-integration.md` §§7, 8 | Shared-browser hand-over; cart attributes; theme touch points | idea |
| `frontend/05-engagement-and-kpi.md` §§2–5, 13 | One event transport; events only the server sends; measurement gaps | idea |
| `frontend/API_CONTRACT.md` §0 | Additive-only protocol for a client that cannot be redeployed | idea |
| `frontend/CONSENT_CONTRACT.md` §1 | Text verbatim, boxes unchecked, decline as easy as accept, shown text echoed | as is |
| `page-context.mjs`, `consent-variants.mjs` | Page facts on typed messages; stable buckets for holdouts and variants | parametrise: holdout share, variant texts |
| `consent-ask-policy.mjs` | Ask in at most N sessions; never an address that cannot receive mail | parametrise: N |
| `capture-validation.mjs`, `feedback-validation.mjs` | Strict validation; consent only when strictly true | parametrise: limits, error codes |
| `shopify-cart-url.mjs` | Cart links from numeric variant ids only | parametrise: shop domain |
| `locale.mjs`, `api-messages.mjs` | Locale normalisation; a stable error code with a localised message | parametrise: locales, catalog |
| `widget-fingerprint.mjs` | An unversioned live build was recognised by strings | idea |
| `frontend/01-storefront-theme.md`, `frontend/07-feature-and-kpi-playbook.md` | One theme and its plans | client |

### 13 — [Catalog and Brain](./13-brain.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `CATALOG_SYNC.md` | Scheduled sync plus per-product refresh; what a failed run left behind | idea |
| `catalog-merge.mjs`, `embed-resilience.mjs` | An unchanged product is a no-op; re-embed only changed text; one failed chunk never discards a run | as is |
| `embedding-doc.mjs` | Embed needs, not specifications; version and hash decide re-embedding | idea (its vocabulary is client) |
| `catalog-pair.mjs`, `catalog-search-core.mjs`, `openai-error.mjs` | Two files kept consistent; accent-tolerant search; billing errors told apart | idea |
| `shopify-richtext.mjs` | A rich-text metafield is flattened to text | as is |
| `QA_KNOWLEDGE.md`, `qa-core.mjs`, `qa-links.mjs` | Unanswered questions become reviewed answers, deduplicated by fingerprint; links render as text | parametrise: prompt, metafield names |
| `IMPROVEMENT_LOOP.md`, `improvement-core.mjs`, `improvement-decision.mjs`, `improvement-schemas.mjs`, `src/lib/directives-store.ts` | Directives as versioned data; phased runs; suggestions per lane | idea |
| `CONFIGURATOR.md` | A guided consultation hands its answers to the advisor | idea (guided flows, P3; content client) |

### 14 — [Customers](./14-customers.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `CUSTOMERS.md`, `CUSTOMER_ACCOUNT.md` §4, §8 | Mirror, ledger and nightly facts; the merge rule; the signed-in resolver | idea |
| `REPURCHASE_ANALYSIS.md`, `repurchase-analysis.mjs` | Measure the shop: repurchase intervals per value tier | parametrise: gap, tiers, currency |
| `customer-facts-core.mjs` | Facts at zero tokens, from realised orders only | parametrise: thresholds, labels, currency |
| `shopify-customer-map.mjs` | Every Shopify payload shape gives one row; consent maps both ways | parametrise: minor units |
| `customer-merge.mjs` | Sign-in decision between address row and Shopify identity; collisions logged, never fused | as is |
| `customer-fk-plan.mjs` | A merge plan for every table pointing at a customer, checked against the migrations | idea |
| `customer-timeline.mjs`, `customer-ask-core.mjs` | One timeline, newest first; an answer cites numbered sources of one record | parametrise: labels |
| `customer-profile-core.mjs`, `customer-profile-view.mjs`, `correspondence-core.mjs` | Profiles normalised before any prompt, updated on new signal only; a thread as one capped block | parametrise: lists from the pack |
| `shopify-insight-tags.mjs` | Own tags prefixed; foreign tags untouched; only the difference queued | parametrise: prefix |

### 15 — [Trust](./15-trust.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `CONSENT_FLOW.md`, `DATA_RETENTION.md`, `ANWALTSDOSSIER.md` | Shared consent, double opt-in, suppression, retention clusters, a lawyer's questions | idea (the answers bind one client) |
| `consent-core.mjs` | Hard blocks first; the newer act wins, the stricter on a tie; pending never replaces subscribed; drift heals | parametrise: labels |
| `consent-copy-core.mjs`, `consent-copy-version.mjs` | Versioned consent text; the shown text stored with the act | parametrise: texts (TRU-018) |
| `email-capture-core.mjs`, `doi-cooldown.mjs`, `optin-precheck.mjs` | One confirmation mail per cooldown; a valid link reused; Shopify's own state read first | parametrise: cooldown, expiry, windows |
| `marketing-optout-core.mjs` | Every block keeps its reason; staff could lift an unsubscribe | idea (stricter: TRU-027) |
| `retention-options.mjs`, `retention-rules.mjs` | Window 0 disables, bad input takes the default; only finished rows are deleted | parametrise: defaults |
| `customer-erasure-core.mjs`, `src/lib/customer-erasure.ts`, `account-export-core.mjs` | One erasure plan checked against the migrations; secrets never leave, not even in an export | idea |
| `capture-funnel.mjs`, `once-guarantee.mjs` | One vocabulary for opt-in source and outcome; live "exactly once" verdicts | idea |
| `campaign-flags.mjs`, `platform-flags.mjs` | Legal and Shopify-writing switches default to off | idea (clearances as data, TRU-020) |

### 16 — [Desk and Campaigns](./16-outreach.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `CAMPAIGNS.md`, `DISCOUNTS.md`, `ADMIN_DASHBOARD.md` §3.1 | Desk, release, audiences, codes, inbox keys | idea |
| `customer-signals.mjs` | A dedupe key names the episode, never a calendar window; caps per run | parametrise: thresholds, caps; kinds become plays |
| `campaign-gates.mjs` | One gate function before any claim, code or send; the first failing gate is the reason | parametrise: approvals become attestations |
| `campaign-review-checks.mjs` | A verdict first, from facts already on the card | parametrise: limits, texts |
| `campaign-release-core.mjs` | Approve now, send later; a changed mail returns to review by fingerprint | parametrise: time zone, horizon |
| `campaign-segments.mjs`, `audience-spec.mjs` | Lifecycle segment from the last purchase; one normalised spec, consent always required | parametrise: thresholds, presets |
| `contact-frequency.mjs` | Count mails in a window; 0 switches it off | parametrise: window, maximum (a gate in the product) |
| `discount-scope.mjs`, `discount-swap.mjs`, `discount-validation.mjs`, `discount-coupon.mjs` | The code covers what the mail shows, combines with nothing, is swapped in at send and matches the text | parametrise: range, phrases, placeholder |
| `campaign-draft-core.mjs`, `campaign-language.mjs` | A draft is reused only while its offer is unchanged; language from the record | parametrise: copy, locales |
| `stock-level.mjs` | Stock as a status; the largest quantity a set may hold | parametrise: labels, thresholds |
| `campaign-def.mjs`, `campaign-desk-core.mjs`, `campaign-sample-core.mjs`, `email-text-mode.mjs`, `campaign-complement.mjs` | States, desk selection, diverse samples, length modes; accessories picked apart | idea |
| `campaign-end.mjs` | A running send's end can be moved without database work | idea |
| `offer-countdown.mjs`, `draft-offer.mjs`, `offer-mode.mjs` | Validity as a render-time snapshot; a set or single items, never both | idea (a deadline is a date; sets postponed) |
| `inbox-mail-core.mjs` | One reply item per customer | idea (P4 replies) |

### 17 — [Messaging](./17-messaging.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `EMAIL_DESIGNS.md`, `EMAIL_TEMPLATES.md` §2, §4, `CAMPAIGNS.md` §9.3–9.5 | Design rules, Outlook, blocks, batches, provider events | idea |
| `email-delivery-events.mjs` | A hard bounce or complaint suppresses; a delay does not | parametrise: event names |
| `email-webhook.mjs` | Provider signature over the raw body | idea (vendor scheme) |
| `sender-identities.mjs`, `email-sender.mjs` | A sender only from an allowed domain, matched exactly | parametrise: domains, names |
| `first-name-fallback.mjs` | A fallback is never a name | parametrise: greetings, name lists |
| `email-prose.mjs`, `email-preview-links.mjs` | Links render as text; a preview neutralises action links | parametrise: labels |
| `email-outlook.mjs`, `email-theme.mjs`, `email-shell-css.mjs` | Outlook patterns and lint; validated brand tokens | parametrise: fonts, colours |
| `mailing-checks.mjs` | Checks on the exact rendered content | parametrise: limits (MSG-022) |
| `mailing-core.mjs`, `mailing-schedule.mjs`, `rundmail-analytics.mjs` | A lost answer is never re-sent under a new key; bulk pacing and analysis | idea (B13; MSG-037) |
| `mail-template-doc.mjs`, `mail-template-render.mjs`, `mail-template-tree.mjs`, `mail-template-slots.mjs`, `mail-template-html.mjs`, `block-editor-core.mjs`, `editor-drafts.mjs` | A closed block vocabulary; mandatory blocks by code; fenced custom HTML | idea (editor postponed; OUT-016) |
| `mail-template-gif.mjs`, `mail-template-gif-encode.mjs`, `large-upload.mjs` | Shrinking animations; uploads past a host's body limit | idea |
| `summary-products.mjs` | Cart items and alternatives listed apart | parametrise: number of alternatives |
| `email-inbound-core.mjs` | Threading by message id and references | as is (P4 replies) |
| `email-countdown-image.mjs`, `email-countdown-token.mjs`, `countdown-label.mjs` | Live countdown pictures | idea (rejected: a deadline is a date) |
| `pdf-core.mjs`, `summary-pdf.mjs` | PDF without a dependency | idea (Gotenberg replaces) |
| `campaign-letter-core.mjs`, `pingen-core.mjs`, `pingen-flag.mjs`, `pingen-webhook.mjs`, `letter-pdf.mjs`, `physical-address.mjs`, `postal-address.mjs` | An address only from a lawful source; the order row before submission; every gate per letter | idea (P4 letters) |

### 18 — [Proof](./18-proof.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `ORDER_ATTRIBUTION.md`, `BUSINESS_SNAPSHOT.md`, `ADMIN_DASHBOARD.md` §5 | Honest tiers; a personal-data-free snapshot beside the period before | idea |
| `order-attribution.mjs` | A cart marker; window from the latest anchor; unresolved markers counted; missing times fail closed | parametrise: marker key, code prefix, window |
| `kpi-revenue-core.mjs`, the revenue-tier module `*-revenue.mjs` | Realised orders only; every order once, with one tier and one channel | parametrise: statuses, names, code prefix |
| `improvement-effects.mjs` | Before-and-after windows with significance, minimum counts and confounders | parametrise: thresholds |
| `page-context.mjs` | Arm comparison and sample size | parametrise: holdout share |
| `business-snapshot-core.mjs`, `kpi-journey.mjs` | A rate only above a minimum base; funnel stages nested | parametrise: labels |
| `kpi-releases.mjs`, `kpi-range.mjs` | Meaning-changing releases shown beside the figure; ranges validated once | parametrise: dates, time zone |
| `ttl-cache.mjs` | A refresh is a freshness floor, not a wipe | as is |
| `consent-experiment.mjs`, the advised-versus-unadvised module `*-effect.mjs` | Intention-to-treat; advised against comparable unadvised customers | idea (holdouts replace it) |
| `kpi-match.mjs`, `kpi-event-patterns.mjs`, `kpi-widget-events.mjs`, `welcome-code-match.mjs`, `email-rating.mjs` | Matching by handle, event name, code pattern; anonymous recipient ratings | idea (mail ratings are staff ratings) |
| `analytics-report-core.mjs`, `analytics-report-synthesis-core.mjs`, `analytics-report-synthesis-schemas.mjs`, `analytics-report-pdf.mjs` | A model-written report over the snapshot | idea (figures come from code) |

### 19 — [Merchant app](./19-admin-app.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `ADMIN_DASHBOARD.md` §2, §3.1, `src/app/admin/lib/` | Rendering model, URL state, inbox keys, request helpers | idea |
| `admin-tabs.mjs` | One registry for screens and shortcuts | idea (Shopify's navigation replaces it) |
| `admin-datetime.mjs`, `store-datetime.mjs` | One pinned time zone for server and browser; a date is not a timestamp | parametrise: time zone, locale |
| `admin-format.mjs`, `admin-table.mjs` | One formatter; empty values sort last, by locale collation | parametrise: locale, currency |
| `admin-customer-filter.mjs`, `admin-conversation-filter.mjs` | The same functions read and write a list's URL state | idea |
| `admin-stream-core.mjs` | Line-delimited JSON across split chunks, with a line limit | parametrise: messages |
| `step-loop-retry.mjs` | When a long step may be retried | idea (jobs replace steps) |
| `chart-ticks.mjs`, `text-excerpt.mjs` | Round axis ticks; one-line plain excerpts | as is |

### 20 — [Integration and onboarding](./20-onboarding.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `DISCOUNTS.md` (welcome codes), `CUSTOMERS.md` (welcome discount), `frontend/tasks/OPTIN_REWARD_2026-10-08.md` | A welcome offer is one single-use personal code | idea (OUT-051) |
| `welcome-code-check.mjs`, `scripts/check-welcome-code.mjs` | Whether a confirmation starts the shop's own welcome mail | idea (ONB-060) |
| `WELCOME_VOUCHER_TODO.md`, `frontend/tasks/REWARD_SHOP_TEXTS_2026-10-11.md` | One shop's checklist and texts | client |

### 21 — [Authentication](./21-auth.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `CUSTOMER_ACCOUNT.md` §§2–4, `frontend/ACCOUNT_CONTRACT.md` §§1–5 | One-time link code; shared-browser hand-over; a typed address never signs in | idea |
| `customer-link-grant.mjs` | A session is linked only through a single-use, hashed, short-lived code for the session it names | parametrise: lifetime |
| `customer-session-link.mjs`, `signed-in-proof.mjs` | Link kinds; what proves a sign-in | idea |
| `customer-account-oauth.mjs`, `admin-login-redirect.mjs` | PKCE with S256; signed state; return paths from an allow-list | as is |
| `admin-content-type.mjs` | A state-changing admin request carries exactly the JSON media type | as is |
| `src/lib/token-crypto.ts` | Stored tokens under an authenticated cipher | idea (envelope keys) |

### 22 — [Billing](./22-billing.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `AI_MODELS.md`, `src/lib/ai-usage-store.ts`, `ai-call-sites.mjs` | Usage per call site, cache reads and writes included | idea |
| `ai-pricing.mjs` | Cost from tokens with cache multipliers | parametrise: price table, currency |

### 30 — [Website](./30-site.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `admin-format.mjs`, `admin-datetime.mjs` | Numbers and dates through one formatter | parametrise: as in 19 |
| `docs/screenshots/` | Hand-made screenshots drift; generate them | idea |
| `ANWALTSDOSSIER.md` (F-05) | A privacy text describes the processing that really happens | idea |

### 31 — [Documentation](./31-docs.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `README.md`, `frontend/README.md`, `ROLLOUT_TODO.md`, `archive/` | Each fact once; contract apart from as-built text; one live-state list; archives as context | idea |
| `FEATURE_INVENTORY.md` | Capability ids with a dated change table | idea (scope sign-off, O13) |

### 40 — [Infrastructure](./40-infrastructure.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `CATALOG_SYNC.md` ("Region"), `archive/CATALOG_SYNC_DIAGNOSIS.md` | The region was an account setting the repository did not show | idea |
| `DATABASE.md` | A local database behind the production driver's protocol | idea |

### 41 — [Privacy and security](./41-privacy-security.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `ANWALTSDOSSIER.md`, `DATA_RETENTION.md` | A reviewed dossier; retention clusters with their legal basis | idea |
| `src/lib/observability.ts` | Error reports scrubbed before they leave | idea |
| `src/lib/admin-access-log.ts`, `migrations/0028_admin_access_log.sql` | An access trail of admin work on personal data | idea (SEC-021) |
| `email-hero-marking.mjs` | The AI marker written into the pixels, as metadata did not survive | idea (AI pictures postponed) |

Erasure and retention modules: see 15.

### 42 — [Quality](./42-quality.md)

| PoC path | Rule or lesson | Class |
| --- | --- | --- |
| `customer-erasure-core.test.mjs`, `customer-fk-plan.test.mjs`, `db-reset-plan.mjs` | Tests parse the migrations so no table escapes erasure, merge or reset | idea (schema checks) |
| `field-reads.mjs` | Fields a pure function reads, compared with the declared list | as is |
| `mail-template-render-fuzz.test.mjs` | Random documents never crash the renderer | idea |
| `system-prompt-core.test.mjs`, `tool-descriptions.test.mjs` | Byte-pinned snapshots keep a cached prefix stable | idea (contents client) |
| `db-errors.mjs` | Code tolerated a column a hand-run migration had not added | idea (QA-046) |
| `business-snapshot.fixtures.mjs`, `improvement.fixtures.mjs`, `analytics-report.fixtures.mjs` | Invented figures consistent along a funnel | client (technique: idea) |

### Not carried over

Postponed (†) in [`02-product.md`](./02-product.md) §7, or one shop's only.

| PoC paths | What they hold | Class |
| --- | --- | --- |
| `GIFT_VOUCHERS.md`, `gift-voucher-*.mjs`, `shopify-gift-cards-core.mjs`, `printone-*.mjs`, `src/app/admin/gutscheine/gutscheine-core.mjs` | Gift vouchers (†) | client |
| `configurator-core.mjs`, `configurator-tool-schemas.mjs`, `plan-role.mjs`, `product-rules.mjs`, `showroom-core.mjs`, `konfigurator-reset-core.mjs`, `live-check.mjs`, `kurztext.mjs` | One shop's consultation, quantity rules and pages | client |
| `mail-template-designer*.mjs`, `mail-designer-*.mjs` | The AI mail designer (†) | client |
| `email-hero-*.mjs` except `email-hero-marking.mjs`, `campaign-hero.mjs`, `hero-compare-report.mjs` | Per-recipient AI pictures (†) | client |
| `BUNDLES.md`, `bundle-*.mjs`, `set-composer-core.mjs` | Per-recipient bundles (†): never an owned, sold-out or invented product | idea |
| `tts-text.mjs` | Speech text split at sentence borders | idea (voice, P4) |

## 3. Tests worth porting as specification

Names are `src/lib/<name>.test.mjs`. The new suite must pass the same edge cases, stated against the owner chapter's rule.

| Chapter | Test files | Edge cases to pass |
| --- | --- | --- |
| 10 | `shopify-webhook`, `shopify-app-proxy`, `shopify-retry`, `shopify-bulk-core`, `outbox-core` | Tampered input fails, a missing signature fails closed; a signed non-numeric id is refused; no mutation is retried; no chunk cuts a line or a character; a permanent error is dead at once |
| 11 | `recommended-products`, `availability`, `product-ref`, `chat-message-sanitize`, `email-offer-trigger`, `slot-limiter`, `object-stream` | Retrieved is not recommended; unknown and sold-out ids drop, order kept; a removed variant is missing, never the default; incomplete tool parts drop; the offer respects cap, decline and sign-in; no caller passes a waiter; a stalled stream ends at its deadline |
| 12 | `consent-ask-policy`, `capture-validation`, `page-context`, `shopify-cart-url` | A decline quiets the ask; bad counts fail closed; only consent strictly `true` counts; 0 % holds no one out; cart links refuse SKUs |
| 13 | `catalog-merge`, `embed-resilience`, `shopify-richtext`, `qa-core` | An identical product is a no-op; a failing item keeps its old vector only while version and hash match; broken rich text never throws; a repeated question replaces, never duplicates |
| 14 | `customer-facts-core`, `repurchase-analysis`, `customer-merge`, `shopify-customer-map`, `customer-ask-core`, `shopify-insight-tags` | Only paid, uncancelled orders count; split checkouts are one occasion; an unpriceable order is excluded; a collision is logged, never fused; no id, no row; unknown citations drop; foreign tags stay |
| 15 | `consent-core`, `email-capture-core`, `optin-precheck`, `doi-cooldown`, `marketing-optout-core`, `retention-options`, `customer-erasure-core` | The newer act wins both ways, a tie goes stricter, undated never beats dated; the cooldown boundary; suppression drops a pending request; a failed send releases its claim; a confirmation pending at Shopify means no second mail; a complaint stays blocked; window 0 deletes nothing; every personal table is in the erasure plan |
| 16 | `customer-signals`, `campaign-gates`, `campaign-review-checks`, `campaign-release-core`, `audience-spec`, `contact-frequency`, `discount-validation`, `discount-swap`, `campaign-draft-core` | Blocked people get nothing; one episode, one key; the master switch is reported first; anything but an explicit "not suppressed" is suppressed; a change after approval changes the fingerprint; an empty spec still requires consent; a different percentage in the text blocks; a stray placeholder blocks |
| 17 | `email-delivery-events`, `first-name-fallback`, `mailing-checks`, `mailing-core`, `sender-identities`, `email-preview-links`, `email-inbound-core`, `email-inbound-threading` | A transient bounce does not suppress; a name in a fallback blocks; oversized mail blocks; a style sheet is no click target; an attempted batch is never re-queued; sender domains match exactly; previews are inert; a redelivery is stored once |
| 18 | `order-attribution`, `kpi-revenue-core`, `*-revenue`, `improvement-effects`, `kpi-journey`, `ttl-cache` | Small clock skew tolerated, large not; missing input fails closed; the anchor never passes the order; unknown lookups never count as zero; every order once; small samples get no clear verdict; no stage exceeds the one before; a future freshness floor is ignored |
| 19 | `admin-datetime`, `admin-table`, `admin-customer-filter`, `admin-stream-core` | Output independent of the host's time zone; a skipped local time moves on, a doubled one reads as standard time; empty values last; unknown URL values dropped; a split character survives |
| 21 | `customer-link-grant`, `customer-session-link`, `customer-account-oauth`, `admin-login-redirect`, `admin-content-type` | Only the hash is stored; a code works once, before expiry, for its session; a redeem never moves another customer; logout ends every signed-in link; a typed address never signs in; tampered state fails; return paths stay inside |
| 22 | `ai-pricing` | Cache multipliers applied; the remainder never negative; an unknown model is never priced |
| 42 | `customer-erasure-core`, `customer-fk-plan`, `db-reset-plan`, `mail-template-render-fuzz` | Techniques: parse the migrations for every personal or referencing table; fuzz a renderer |

## 4. Lessons with a date

Closed incidents from the Done list of [`../ROLLOUT_TODO.md`](../ROLLOUT_TODO.md) and from [`../SAAS_PLAN.md`](../SAAS_PLAN.md) §3, each as the rule that follows. Left out: open items, Done entries without a product lesson (one shop's configurator rounds, design changes, set-up steps) and §3 rules that name no incident.

| Date | What happened | Rule that follows | Carried by |
| --- | --- | --- | --- |
| 2026-06-18 | Scheduled jobs ran outside the EU by an account setting the repository did not show | Region declared in code, asserted daily | 40 (OPS-081), 41 (SEC-012) |
| 2026-10-03 | Session linking reworked after a review | Link only through a redeemed one-time code; a typed address never signs in | 21 (AUT-034), 14 (CUS-055) |
| 2026-10-05 | Attribution anchored at the first chat lost returning customers; unresolved markers vanished | Window from the latest anchor; unresolved markers counted | 18 (PRF-010, PRF-011) |
| 2026-10-05 to 10-11 | Every webhook subscription was missing for six days, unnoticed; those days' orders lost attribution | Subscriptions declared with the app, deployed by CI; a silence alarm; the reconcile re-runs attribution | 10 (SHP-002, SHP-034), 18 |
| 2026-10-06 | Two revenue sources could count one order twice | Every order once, with one tier and one channel | 18 (PRF-012) |
| 2026-10-06 | A suppressed address could be asked for consent; unsent confirmation mails went unrecorded; tables lacked retention; the reset list was stale | Never ask a suppressed address; pending only after the provider accepted; a retention class per table; lists derived from the migrations | 15 (TRU-010, TRU-052), 42 |
| 2026-10-08 | A long report call hit the host's 300-second step limit | Stream to the end; budget from the step's start; less effort on retry; heavy work as jobs | 11 §4, 01 §8.1 |
| 2026-10-08 | Duplicate confirmation mails, also beside Shopify's own pending one | One per cooldown, reusing the valid link; check the other system's pending state | 15 (TRU-013; section 5) |
| 2026-10-11 | Consent written back to Shopify started the shop's own welcome mail within a minute | Check the shop's automations first; one welcome offer per normalised address | 20 (ONB-060, ONB-061), 16 (OUT-051) |
| 2026-10-11 | Counsel's approval of a feature was carried as environment switches | Legal permissions as attestations or clearances in data | 15 (TRU-020), 41 (SEC-051) |
| 2026-10-12 | A failed host build led to a deploy and a migration by hand | Images built once, promoted from staging; the deploy migrates | 42 (QA-038, QA-039), 40 (OPS-021) |
| 2026-10-28 | Catalog webhooks exceeded Shopify's 5-second answer time during stock bursts | Acknowledge, coalesce, drain per shop | 10 (SHP-024), 01 §8.3 |
| 2026-11-10 | A picker silently dropped products whose handle carries a symbol, over half the catalog | Products by id, never by handle | 13 (BRN-003) |
| 2026-11-11 | A rehearsal with a fake provider that loses answers showed a rate-limited retry would mail twice | A stable idempotency key; an uncertain send is never repeated; fakes inject faults | 17 (MSG-035, MSG-037), 42 |
| 2026-11-11 | Loading a tracked web-font style sheet counted as a click | Only click targets tracked; no remote fonts | 17 (MSG-024) |
| 2026-11-24 | An account-wide AI spend limit refused every call in the busiest week, without an alarm | Separate storefront and back-office workspaces; budgets; an alert on the first refusal; a register of vendor limits | 11 (ADV-007, ADV-009), 22, 40 (OPS-080) |
| 2026-11-24 | A bulk send stopped at its end time with recipients waiting and was resumed in the database | Every stop has an operator resume; pre-send checks over the real audience | 16 (section 5) |
| 2026-11-26 | Recipients without a first name read a gap in a sent greeting | A neutral greeting; a fallback is never a name | 17 (MSG-025), 02 (section 5) |
| 2026-11-26 | A large picture never reached the server past the host's 4.5 MB body cap | Large uploads straight to storage | 13, 40 (section 5) |
| undated | Cards for non-existent products; a model stating prices; a discount suggested without consent | Cards from tools; figures by code; suggestions re-checked | 11 (ADV-033, ADV-034), 01 §8.5 |
| undated | Consent, deletion, mirror and merges each had several writers | One write path each; a schema test | 01 §8.6, 42 |
| undated | An assumed repurchase rhythm proved wrong for the shop | Thresholds measured per shop | 14 |
| undated | The host's time zone gave a customer a wrong order date | The shop's time zone, never the host's | 01 §7, 11 |
| undated | Byte changes broke the prompt cache | Pinned prompt layers | 11 |
| undated | Gmail clips large mails, hiding the unsubscribe link | A size budget; mandatory blocks outside editable text | 17 (MSG-022) |
| undated | An unversioned widget in a theme the team did not deploy | Additive protocol; versions on every request | 12 (WGT-008, WGT-062) |

## 5. Reconciliation notes

| What differed | Chosen here | Chapter to align |
| --- | --- | --- |
| [`02-product.md`](./02-product.md) §4 has the recipients without a first name found "before a send"; the PoC's records show they read the gap in a sent bulk mail | "In a sent bulk mail" | 02: "after a send" |
| [`42-quality.md`](./42-quality.md) says "216 unit-tested pure modules"; counted: 224 pure modules (one outside `src/lib`), 216 test files, 210 modules with a same-name test | The counted figures | 42 |
| [`21-auth.md`](./21-auth.md) §4.12 cites an item of the PoC's rollout list that is still open | No open item listed | 21: cite its own requirements only |
| The PoC sent no second confirmation while Shopify's own was pending; [`15-trust.md`](./15-trust.md) §4.3 checks local state only | Gap | 15 |
| [`16-outreach.md`](./16-outreach.md) says how a campaign ends, not whether `update` may move a running campaign's `ends_at` or how a stopped send resumes | Gap | 16 |
| The PoC tolerated one hour of clock skew between anchor and order; [`18-proof.md`](./18-proof.md) states none | Gap | 18 |
| BRN-030 takes 20 MB uploads; no chapter states the ingress body limit or a direct-to-storage upload (the PoC's host capped bodies at 4.5 MB) | Gap | 13, 40 |

## 6. Defined here

| Term | Meaning |
| --- | --- |
| *as is*, *parametrise:*, *idea*, *client* | The four classes of section 2 |
| Porting a test | Rewriting a PoC test's cases against the owner chapter's rule on the fixture shops, never copying the file |

<!-- status: complete -->
