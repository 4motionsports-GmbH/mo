# 12 — The storefront widget

> **Owner of:** what the shopper sees and the browser side of the protocol — delivery through the theme app extension, isolation, every UI state and component, entry points, page context, the browser's part of bootstrap, session and streaming, identity and storage in the browser, gating by Shopify's Customer Privacy API, the cart stamp, accessibility, performance budget, theming, languages, test mode, the public JavaScript API, the QA matrix.
> **Not here:** the server side of a turn, tools, guardrails, caps and fixed texts ([`11-advisor.md`](./11-advisor.md)); consent rules, consent texts and double opt-in ([`15-trust.md`](./15-trust.md)); the exact contract of every endpoint ([`04-api.md`](./04-api.md)); grant, token, proof levels and rate limits ([`21-auth.md`](./21-auth.md)); proxy signature, metafields and `[network_access]` ([`10-shopify-app.md`](./10-shopify-app.md)); attribution rules and experiments ([`18-proof.md`](./18-proof.md)); the settings screens ([`19-admin-app.md`](./19-admin-app.md), [`20-onboarding.md`](./20-onboarding.md)).

Shopify facts are from [`research/shopify-platform.md`](./research/shopify-platform.md) (15 December 2026), legal facts from [`research/eu-legal-requirements.md`](./research/eu-legal-requirements.md) (16 December 2026).

## 1. Purpose and scope

The widget is the advisor's face in the storefront. It must work in any Online Store 2.0 theme without theme code, cost the storefront almost nothing until a shopper uses it, and never break the shop. We deploy it for every shop and the merchant cannot repair it. Behaviour is therefore decided by the server per shop, and the browser part stays small and strict.

| Capability | Phase |
| --- | --- |
| Loader in the app embed, panel from `edge`, Shadow DOM, kill switches, staged roll-out | P1 |
| Launcher, greeting, messages, streaming, product card, comparison, cart action | P1 |
| Capture form with double opt-in, hand-over form, AI disclosure | P1 |
| Error, offline, rate-limit and hand-over-only states | P1 |
| "Ask about this product" block, deep links, page context | P1 |
| Storage table, Customer Privacy API gating, cart stamp | P1 |
| Accessibility, performance budget, brand tokens, German and English | P1 |
| Test mode, theme-editor preview, public JavaScript API | P1 |
| Nudges, consent card for logged-in customers, launcher holdout, mail-link reference | P2 |
| Guided-selling block, published-answers block, `::part` hooks for developers | P3 |
| Further languages ([`02-product.md`](./02-product.md)); voice | P4 |

## 2. Concepts

| Term | Meaning |
| --- | --- |
| Loader | The script in the app embed. It draws the launcher, wires the entry points and loads the panel. It ships with the app version to all shops at once |
| Panel | The Preact bundle with the conversation UI. Served by `edge`, versioned, released in rings |
| Host element | `<shop-advisor>`, appended to `body`; the shadow root lives on it |
| Entry point | Anything that opens the panel: launcher, app block, deep link, nudge, public API |
| Interaction | A pointer press or key activation on an entry point, or a deep link the shopper followed. Page views, scrolling, hovering and focus are not interactions |
| Theme adapter | A small module that refreshes the cart count and opens the cart drawer of one theme family |
| Card | A structured part of an answer, rendered only from a server payload: `product`, `comparison`, `cart`, `suggestions`, `contact` (the capture form), `handover` |
| Ring | The shops a panel release is served to: `internal`, `canary`, `stable` |
| Service event, measurement event | A service event is needed by the conversation (cart action, declined form) and is always sent. A measurement event only feeds figures and needs the analytics signal |
| Cart stamp | A cart attribute with an opaque token that lets chapter 18 link an order to a conversation |

## 3. Requirements

### 3.1 Delivery, versions, kill switches

- **WGT-001** [P1] The widget must ship as one theme app extension — the app embed `advisor-embed` (target `body`) plus app blocks — so a merchant never edits theme code.
- **WGT-002** [P1] The loader must be one deferred script of at most 8 KB compressed in the extension's `assets/`; CI must fail above that.
- **WGT-003** [P1] Before the first interaction the loader must send no request to a platform host and write nothing to the device, unless `adv.open` is set; the one exception is `adv.x` [P2], which the loader writes at page load only while a launcher experiment runs and the analytics signal is given ([`18-proof.md`](./18-proof.md)).
- **WGT-004** [P1] The panel must load on the first interaction from the immutable, content-hashed URL the bootstrap names, checked by subresource integrity.
- **WGT-005** [P1] The server must choose the panel version at each bootstrap by the shop's ring, so a withdrawn release stops without an extension deploy.
- **WGT-006** [P1] The widget must remove itself silently when the bootstrap answers `enabled: false`, `401` or `404`, the platform host fails, or the panel has not mounted within 8 seconds.
- **WGT-007** [P1] No widget failure must throw an uncaught error into the page or change theme DOM outside the host elements and the adapter calls.
- **WGT-008** [P1] Every request must carry `protocol`, `loader` and `panel` versions in body or query, never in a custom header, because chapter 21 fixes the CORS allow-list.

### 3.2 Isolation and theme adapters

- **WGT-009** [P1] All widget UI must render inside open Shadow DOM roots whose host resets inherited styles.
- **WGT-010** [P1] The widget must load nothing from a third-party host; product images must come from the shop's Shopify CDN URLs in the card payload.
- **WGT-011** [P1] Cart count and drawer must be updated only through a theme adapter chosen by feature detection; without a match or on its error, a cart-page link must show.
- **WGT-012** [P1] The launcher must hide while the adapter reports the theme's cart drawer open, because the PoC's launcher covered a checkout button.

### 3.3 Bootstrap, session, identity

- **WGT-013** [P1] The widget must obtain its credential only as AUT-030 defines, keep grant and token in memory only, and present each grant once.
- **WGT-014** [P1] Without a stored visitor key the widget must not call the session exchange before the first send or form submit, except in a test session.
- **WGT-015** [P1] The widget must never take a visitor, session or customer identifier from a URL, a Liquid value, a storefront global or the public API.
- **WGT-016** [P1] After an exchange with a changed `proof_level` or `visitor_rotated: true` the widget must drop the conversation, replace the stored key, blank the stamp and reload from the server.
- **WGT-017** [P1] A typed address must stay in memory only and must not reappear after a reload or a new conversation.
- **WGT-018** [P1] "Forget this device" must call `DELETE /v1/widget/visitor`, delete every widget key, blank the stamp and show the greeting.

### 3.4 Protocol, browser side

- **WGT-019** [P1] A turn must send only the new message, conversation id, client message id and page context — never the history, which the server holds.
- **WGT-020** [P1] The widget must list what it can render in `features[]`, render nothing unlisted, and ignore unknown events and fields, logging the type only.
- **WGT-021** [P1] When a stream ends before `turn.finished` the widget must reload the conversation from the server up to 3 times and never re-send the message by itself.
- **WGT-022** [P1] A send that got no `turn.started` must be repeated under the same `Idempotency-Key`; a retry after an `error` event must be a new turn.
- **WGT-023** [P1] An answer for a conversation or visitor that is no longer current must be neither drawn nor stored.
- **WGT-024** [P1] On `401 token_expired` the widget must bootstrap, exchange and repeat the request once; on `client_outdated` it must load the panel of a fresh bootstrap once.
- **WGT-025** [P1] Assistant text must be built as DOM nodes from the Markdown subset of section 4.7, never through `innerHTML`, with links limited to `http:`, `https:` and `mailto:`.
- **WGT-026** [P1] A card must be rendered only from the server's payload; the widget must compute no price, percentage, total or availability.

### 3.5 States and components

- **WGT-027** [P1] Every conversation must start with the AI notice, the header must always show „KI-Berater“ / "AI advisor", and generated messages must carry `data-ai-generated="true"`; no setting removes these.
- **WGT-028** [P1] The greeting must be static text from settings, shown without a model call, so opening the panel counts as no conversation.
- **WGT-029** [P1] While an answer streams the composer must stay editable, sending must be disabled, and a stop button must end the turn.
- **WGT-030** [P1] A send that fails before `turn.started` must return the text to the composer; an `error` event must keep what is shown and append an error row.
- **WGT-031** [P1] On `429` the widget must lock sending for `Retry-After` seconds (30 if absent) and show the remaining time.
- **WGT-032** [P1] On `service: handover_only` or the error `advisor_unavailable` the panel must offer the hand-over form and must not mention plans, allowances or technical causes.
- **WGT-033** [P1] A contact or hand-over card must be restored in the state the server reports, never as a fresh form.
- **WGT-034** [P1] The footer must show the shop's privacy link and a product mark of at most 24 × 24 px, hidden only by the entitlement `widget.branding.removable`. The mark links to `https://www.{{domain}}/` (`/en/` for an English widget) with `utm_source=widget&utm_medium=mark` and nothing that names the shop or the visitor, in a new tab with `rel="noopener noreferrer"`; the host is declared in `allowed_navigation_hosts` ([`10-shopify-app.md`](./10-shopify-app.md) 4.1).

### 3.6 Entry points and page context

- **WGT-035** [P1] The block `ask-product` must open the panel with the product as context and must not send a message, because a click is not a question.
- **WGT-036** [P1] `?advisor=open` or `#advisor` must open the panel, `advisor_q` must pre-fill the composer without sending, and the loader must remove both from the address bar.
- **WGT-037** [P1] Page context must hold only page type, Shopify ids, locale, country and currency, and must leave the browser only inside a request the shopper starts.
- **WGT-038** [P1] The embed must not render on templates in `widget.templates_excluded` (default `cart`), on locales outside `advisor.locales`, or in a market PRD-027 excludes.
- **WGT-039** [P2] A nudge must appear at most once per page view, refer to the page and never to behaviour, ask for no address, and need a storable dismissal.
- **WGT-040** [P3] The block `product-finder` must run a guided-selling flow inline and pass its answers to the panel as context.

### 3.7 Storage, privacy signal, consent surfaces

- **WGT-041** [P1] The widget must use only the storage keys of section 5.2, no cookie and no IndexedDB; an end-to-end test must fail on any other key.
- **WGT-042** [P1] The visitor key must be written when the first send or form submit is accepted, and deleted by the widget 30 days after its last use.
- **WGT-043** [P1] Before every gated action the widget must read Shopify's Customer Privacy API, treat a missing API as "not allowed", and never call `setTrackingConsent`.
- **WGT-044** [P1] When `visitorConsentCollected` reports a withdrawn purpose the widget must delete that category's keys and blank the stamp in the same page view.
- **WGT-045** [P1] Measurement events must be sent only while `analyticsProcessingAllowed()` is true.
- **WGT-046** [P1] Consent text must be rendered verbatim with `textContent` from the served text, its `consent_text_id` echoed on submit, and no control shown without a valid text.
- **WGT-047** [P1] No consent control must be pre-selected, marketing consent must be its own unticked checkbox, and declining must be as easy as accepting.
- **WGT-048** [P1] After a capture the widget must show the inbox hint only for `pending`, "already subscribed" only for `confirmed`, and a neutral thank-you otherwise.

### 3.8 Cart and stamp

- **WGT-049** [P1] The widget must add to the cart only on the shopper's click, with the card's variant ids, through the storefront's own cart endpoints, never swapping a variant.
- **WGT-050** [P1] The cart must be stamped only with the attribute object `POST /v1/widget/attribution` returns, unchanged, as its `mode` allows, and never with an id of ours.
- **WGT-051** [P1] A failed stamp, adapter call or event must never delay a cart action or a navigation.

### 3.9 Accessibility and performance

- **WGT-052** [P1] Every state of section 7.2 must pass the checklist of section 7.4 and an automated axe run with zero violations.
- **WGT-053** [P1] Each stable release must produce a conformance statement (WCAG 2.1 AA, EN 301 549) from the checklist results, written as `a11y-report.json` (checks of 7.4, axe summary, standard versions); [`31-docs.md`](./31-docs.md) publishes it.
- **WGT-054** [P1] The budgets of section 4.11 must be checked in CI, and a release that exceeds one must not be promoted.

### 3.10 Theming and languages

- **WGT-055** [P1] Colours, radius, font, launcher and position must come only from `brand_tokens` and `widget.*` settings; merchant CSS is not accepted.
- **WGT-056** [P1] A colour pair below a contrast of 4.5:1 must be refused when saved and replaced at run time by black or white, whichever contrasts more.
- **WGT-057** [P1] Every widget string must come from the `widget.*` catalogs in the storefront's language and the form of address of `brand.address_form`, with the fallback of PRD-020.
- **WGT-058** [P1] Widget CSS must use logical properties only, the host must set `dir` from the locale, and CI must screenshot a right-to-left and a 40 % longer pseudo-locale.

### 3.11 Test mode, preview, probe, public API

- **WGT-059** [P1] In `advisor.state = test` the widget must be visible only with a valid test token, and the server must flag test traffic from that token, never from a client claim.
- **WGT-060** [P1] In the theme editor the widget must show a static preview and call no API.
- **WGT-061** [P1] `window.ShopAdvisor` and the `shopadvisor:*` events must expose ids, enums and booleans only, and must offer no way to send a message for the shopper.
- **WGT-062** [P3] The public API must change only additively within a major version.
- **WGT-063** [P1] The brand probe of [`17-messaging.md`](./17-messaging.md) must run only in a test session, in idle time, and must send computed styles and the logo address only.

## 4. Behaviour in detail

### 4.1 Load sequence

Files: `extensions/theme/blocks/{advisor-embed,ask-product,product-finder,product-answers}.liquid` and `extensions/theme/assets/loader.js`; sources in `packages/widget/{loader,panel,adapters}`.

1. Liquid renders the embed only when `$app.widget_enabled` is true (SHP-050) and WGT-038 allows the page. It prints `$app.widget_config` and the page facts as one JSON script element, then the deferred loader.
2. The loader exits silently if `attachShadow`, `fetch`, `ReadableStream`, `TextDecoder` or `AbortController` is missing, or in state `test` without a test token.
3. It reads the deep-link parameters and removes them with `history.replaceState`.
4. It appends `<shop-advisor>`, draws the launcher from the config, defines `window.ShopAdvisor` and fires `shopadvisor:ready`. No network call so far.
5. On the first interaction it draws the panel frame within 100 ms and calls `GET <proxy_path>/bootstrap?lv=<loader version>&locale=<locale>`.
6. It loads `panel.url` and the locale catalog with `integrity`. The panel mounts into the same shadow root.
7. With a stored visitor key the panel exchanges the grant and loads `GET /v1/widget/conversation`. Without one it shows the greeting and exchanges at the first send.
8. If `sessionStorage` holds `adv.open`, steps 5 to 7 run at page load, so the panel survives a navigation to a recommended product.

### 4.2 Versions, rings, kill switches

| Part | Version | Reaches shops | Rolled back by |
| --- | --- | --- | --- |
| Loader, Liquid, blocks | `loader`, a semantic version | With the app version, all shops at once | Releasing the previous app version |
| Panel and adapters | Semantic version plus content hash | Per bootstrap, by ring | `widget_releases.state = 'withdrawn'` |
| Protocol | Integer `protocol`, now `1` | — | The server serves the current and the previous protocol |
| Loader settings | `widget_config.rev` | Shopify outbox → metafield | The next settings save |

- The server serves the newest `active` release of the shop's ring whose `min_loader` is not above `lv`. It accepts every panel version of the last 30 days, because a panel lives as long as its tab.
- Rings: `internal` (development stores, the platform's own shops), `canary` (pilots that agreed), `stable`. A shop's ring is the flag `widget.panel_ring`, which follows the per-shop flag `release.ring` unless set ([`42-quality.md`](./42-quality.md) 4.13). Default promotion: 24 hours `internal`, then 48 hours `canary`; `platform.release.promote` promotes, stops and withdraws releases by the metrics `widget.bootstraps` and `widget.error_beacons` (labels `ring`, `release`).
- Promotion stops when a ring's error beacons per 1,000 bootstraps exceed twice the `stable` rate ([`42-quality.md`](./42-quality.md)).
- Kill switches: `$app.widget_enabled = false` (state `off`, uninstall); bootstrap `enabled: false` for one shop; the platform flag `widget.kill`, read by every bootstrap within 30 seconds; watchdog and error boundary in the browser (WGT-006).

The PoC's widget was copied by hand into the theme and carried no version signal, so nobody could tell which code a shopper ran.

### 4.3 Isolation and theme adapters

The host is `position: fixed` with `z-index: 2147483000` and `:host { all: initial }`. Styles are constructable stylesheets, with a `<style>` element as fallback. With `font: "theme"` the widget reads the computed `font-family` of `body` once.

```ts
interface ThemeAdapter {
  id: string
  detect(doc: Document): boolean            // feature detection, never the theme's name
  refreshCart(cart: unknown): Promise<void> // count and drawer content
  openCart(): Promise<boolean>              // false → the card shows the cart link
  isOverlayOpen(): boolean
}
```

Adapters ship in the panel, at most 1 KB each. P1: one per free theme family of Shopify and one per pilot theme; the generic adapter does nothing and returns `false`. An adapter calls only what the theme exposes (custom elements, events, section rendering). It never writes into elements found by a guessed id; a removed id in the PoC broke the theme's own add-to-cart.

### 4.4 Bootstrap and session, seen from the browser

Grant, token, proof levels, limits and errors are owned by [`21-auth.md`](./21-auth.md), section 4.6. Besides `enabled`, `grant`, `expires_in`, `api_base` and `flags`, the widget needs these bootstrap members:

| Member | Content |
| --- | --- |
| `panel` | `version`, `url`, `integrity`, `catalog_url` |
| `service` | `advice` or `handover_only`, from `advisor.serviceMode` (chapter 11): advisor paused, routes down, or no new conversation allowed |
| `test` | `true` for a valid test token |
| `config` | Section 5.3 |
| `flags` | At least `proactive` (from `billing.serviceState`: true only while new conversations are `allow`, [`22-billing.md`](./22-billing.md)) and `nudges` |
| `brand_probe` | `true` only in a test bootstrap while a brand probe is due (section 4.10, [`17-messaging.md`](./17-messaging.md)) |

- Only the bootstrap goes through the App Proxy; every other call goes to `api_base` directly (SHP-049).
- The widget bootstraps at the first interaction and every 8 minutes while the panel is open. It also does so when it needs a grant and the last one is older than 90 seconds. A closed panel never polls.
- The widget relies on `expires_in`, never on the device clock.
- `409 grant_used`: one new grant, one retry. `challenge_required`: a worker solves the proof-of-work without user action, then one retry.
- `429` on the bootstrap: wait for `Retry-After`; after 3 failures the widget removes itself.
- `handover_only` applies only while the server returns no open conversation; an open one continues (ADV-069).

### 4.5 Identity in the browser

| Situation | Browser behaviour |
| --- | --- |
| Shop login (level 2) | The next exchange links the visitor; the widget reloads and renders no personal data the server did not send |
| Shop logout, or another customer on the same browser | WGT-016; the earlier person's conversation leaves the screen within 10 minutes |
| `403 proof_required` | A link to the shop's own login page with a return to the current page; no own sign-in, no pop-up |
| Link from a mail | Carries no identity; `advisor_ref` only names the source [P2] |
| Two tabs | `BroadcastChannel("shop-advisor")`: a finished turn makes other tabs reload when they become visible; a `storage` event on `adv.v` makes them run WGT-016 |

The PoC's one-time link code is the single-use grant here; its `jti` is recorded once in `identity_link_codes` (chapter 21). The PoC once linked sessions from a session id in the sign-in URL, so a prepared link could attach a stranger's browser to an account.

### 4.6 Streaming protocol

Request: `POST /v1/widget/turns` with `Authorization`, `Content-Type` and `Idempotency-Key`, which equals `client_message_id`.

```json
{ "protocol": 1, "client": { "loader": "1.0.3", "panel": "1.4.2" },
  "features": ["card.product.1", "card.comparison.1", "card.cart.1",
               "card.suggestions.1", "card.contact.1", "card.handover.1"],
  "conversation_id": null, "client_message_id": "<uuid>", "message": { "text": "…" },
  "locale": "de", "country": "DE", "currency": "EUR", "entry": "launcher",
  "context": { "page_type": "product", "product_id": 123, "variant_id": 456 } }
```

The body also carries `analytics` (`analyticsProcessingAllowed()` at send, which decides the cart token of [`18-proof.md`](./18-proof.md) 4.1), and `ref` [P2] and `finder` [P3] when present; the full contract is [`04-api.md`](./04-api.md) section 2.

The answer is a server-sent event stream, read with `fetch` and a stream reader. `edge` maps the turn events of [`11-advisor.md`](./11-advisor.md), section 4.3, one to one; member names are snake case on the wire.

| Event | Data | Browser action |
| --- | --- | --- |
| `turn.started` | `turn_id`, `conversation_id`, `message_id` | Bind the stream; write the visitor key if not stored yet |
| `status` | `code`: `thinking`, `searching`, `checking` | Show the catalog line for the code in the activity row |
| `text` | `delta` | Append to the current text part and render |
| `card` | `tool_call_id`, `kind`, `feature`, `payload` | Close the current text part; render if `feature` was listed, otherwise ignore |
| `error` | `code`, `retryable` | WGT-030; „Erneut versuchen“ only if `retryable`; `turn.finished` with `reason: "error"` always follows |
| `turn.finished` | `reason`: `complete`, `stopped`, `limit`, `error`; `ai_generated` | Render the message in full; enable sending; `limit` gives the conversation-limit state |
| Comment line `:` | — | Keep-alive, sent at least every 15 seconds; 30 seconds without a line count as a broken stream |

- **Framing.** Split on `\n`, strip `\r`, skip comment lines and lines that do not parse.
- **Versioning.** Within `protocol: 1` fields and events are only added. A breaking change is `protocol: 2`; an unsupported protocol is answered with `client_outdated`.
- **Capability negotiation.** `features[]` says what this panel can render, `flags` what is switched on for the shop. A new card kind ships in the panel first and is switched on per shop afterwards.
- **Reconnection.** A turn runs to its end on the server when the connection drops. The widget calls `GET /v1/widget/conversation` after 1, 2 and 4 seconds and renders the stored answer once `turn_running` is false. After the third try it shows an error row with „Neu laden“.
- Default: reload instead of event replay, because a replay buffer shared by all `edge` instances costs more than it saves for answers of a few seconds. The `Last-Event-ID` header of chapter 21 stays unused.
- **Restore.** `GET /v1/widget/conversation` returns messages as text and card parts of the stream's shapes, each form's state, `limit_reached` and `turn_running`. One renderer serves stream and restore.
- **Stop.** Abort the request, call `POST /v1/widget/turns/{turn_id}/stop` (`advisor.stopTurn`) and keep the partial text.

The PoC kept the transcript in `localStorage` and re-sent it with every turn. That gave a wall at 40 messages, order data on shared devices and tabs overwriting each other.

### 4.7 Rendering rules

- The Markdown subset is paragraphs, line breaks, bold, italic, inline code, quotes, links and flat lists. A heading becomes a bold line. Tables, images, raw HTML and bare URLs stay plain text.
- A blank line between list items starts no new list; the PoC numbered every such item "1.".
- A link on the shop's origin opens in the same tab, and `adv.open` reopens the panel there. Other hosts open a new tab with `rel="noopener noreferrer"`.
- While streaming, only an incomplete trailing token of at most 40 characters is held back; the PoC froze the whole bubble at a stray bracket.
- The shopper's own text is set with `textContent`.

| Card | Payload the widget needs |
| --- | --- |
| `product` | `recommendation_id`, `product_id`, `variant_id`, `title`, `variant_title`, `url`, `image` (`url`, `width`, `height`, `alt`), `price` (`amount_minor`, `currency`), `price_note`, `unit_price?`, `reduction?` (`was_minor`, `percent`), `available`, `reason` |
| `comparison` | 2 or 3 product payloads and `rows[]` (`label`, one value per product) |
| `cart` | `lines[]` (`recommendation_id`, `variant_id`, `quantity`, `title`, `price`), `total`, `cart_url` |
| `suggestions` | Up to 3 `replies[]` (text of at most 60 characters) |
| `contact`, `handover` | `form_id`, `surface` (`capture_marketing` for the contact form, `capture_service` for the hand-over form), `state`; consent texts come from `consent-texts` |

The widget formats amounts with `Intl.NumberFormat` for the storefront locale and does no arithmetic. Links must be on the shop's origin and images on Shopify's CDN; others are dropped.

### 4.8 Entry points and page context

| Entry point | Phase | Behaviour |
| --- | --- | --- |
| Block `ask-product` | P1 | A button in the product template. Opens the panel with a chip naming the product; the next message carries `entry: "ask_product"` |
| Deep link | P1 | `?advisor=open`, `#advisor`; `advisor_q` up to 200 characters. Unknown `advisor_*` parameters are removed and ignored |
| Mail-link reference | P2 | `advisor_ref` matching `^[A-Za-z0-9_-]{16,64}$`, sent once as `ref` with the next turn |
| Nudge | P2 | One line above the launcher after 25 seconds on a product or collection page; needs `flags.nudges` and `flags.proactive` |
| Block `product-finder` | P3 | Inline question flow, owned by [`13-brain.md`](./13-brain.md) |

Page context is `{ page_type, product_id?, variant_id?, collection_id?, template }`; `page_type` is `home`, `product`, `collection`, `search`, `page` or `other`. Liquid prints numeric Shopify ids, never handles; the PoC mixed both and could not join them. The widget re-reads `variant_id` from the page's `variant` parameter at send time. Every turn carries the current context. Nothing is sent between turns, and no browsing trail is kept.

### 4.9 Cart action and cart stamp

1. The shopper clicks „In den Warenkorb“ on a product card or „Alle in den Warenkorb“ on a cart card.
2. The widget first requests the attribution token (`POST /v1/widget/attribution`) and then posts `items: [{ id, quantity, properties }]` to the storefront's cart-add path, printed by Liquid from the theme's routes; `properties` are the returned `line_properties`, or none when the answer is `204`. Quantity is 1 unless the payload names another.
3. Success: the button reads „Im Warenkorb“; service event `cart.added`; DOM event `shopadvisor:cart_add`; `adapter.refreshCart()`, then `adapter.openCart()`.
4. Failure: the card shows „Nicht verfügbar“ and the widget sends `cart.add_failed`. It does not retry.

The cart is the shopper's own, in the same tab. The PoC opened a checkout link in a new tab: the chat tab went stale and the link carried no stamp. The `cart_url` of a cart card is built by `core.buildCartLink` (chapter 11). It is the fallback: the widget navigates to it in the same tab when the cart endpoints cannot be reached.

- `POST /v1/widget/attribution` returns `{ cart_attributes: { "<key>": "<token>" }, line_properties: { "<key>": "<token>" }, mode }`, or `204` when no token may be minted. Key, token and the default `mode` belong to [`18-proof.md`](./18-proof.md).
- A running launcher experiment arrives in `$app.widget_config` (section 5.3) as `experiment: { key, control_share, ends_at }`. In the control arm the loader shows no launcher, nudge or entry block, while deep links (`adv.open`) still open the panel.
- Moment A, after a widget cart action: in mode `consent_or_requested_cart` always, in mode `consent` only with the analytics signal.
- Moment B, once per page view when a product card was shown: only with the analytics signal. A card restored from an earlier page does not count; in the PoC it stamped carts on page load.
- The widget posts `{ attributes }` to the cart-update path. The PoC observed that Shopify merges attributes and drops one set to an empty string.
- Blanking sets every returned key to `""` on withdrawal of the signal, on WGT-016 and on WGT-018. It is not gated, because it removes data.
- No token is cached on the device. The stamp is a hint: Shopify drops cart attributes with dynamic checkout buttons, so attribution must not depend on it.

### 4.10 Privacy signal, test mode, preview

The loader loads the Customer Privacy API with `Shopify.loadFeatures` when a gated action first comes up. It reads the signal fresh each time and never reads Shopify's cookies.

| Signal | Gates | Without it |
| --- | --- | --- |
| `analyticsProcessingAllowed()` | Measurement events; stamp moment B; moment A in mode `consent`; `adv.x` and `adv.ref` [P2] | Not done; the server still counts its own turns and cards |
| `preferencesProcessingAllowed()` | `adv.ui` | The choice stays in memory; no nudge is shown |
| `marketingAllowed()`, `saleOfDataAllowed()` | Nothing; e-mail marketing needs the explicit consent of chapter 15 | — |
| Not gated | Visitor key, `adv.open`, `adv.test`, conversation, forms, service events | Needed for the service the shopper asked for |

Service events: `cart.added`, `cart.add_failed`, `form.declined`. Measurement events: `panel.opened`, `panel.closed`, `entry.used`, `card.clicked`, `link.clicked`, `nudge.shown`, `nudge.clicked`, `nudge.dismissed`. Payload: every event carries `name` and an `event_id`, a random uuid the widget makes per event (a repeat is ignored, 18 4.5). `card.clicked` carries the `recommendation_id` of the clicked card; `cart.added` and `cart.add_failed` are sent once per cart line, with `conversation_id`, `variant_id` and the line's `recommendation_id` (of the product card or of the cart card's line), `cart.added` also with `quantity`; `form.declined` carries `conversation_id` and `form_id`. The members of every name: 04 section 2 (`POST /v1/widget/events`). The PoC sent its usage events without asking any consent signal. Events of a page view without a session exchange wait in memory, at most 20, until the first exchange of that page view, and are dropped if none follows (WGT-014).

Test mode (what a test conversation does: chapter 11, section 4.15):

1. A staff member clicks „Im Shop testen“ / "Test in my shop" in the merchant app; the storefront opens with `?advisor_test=<token>`.
2. The token is signed with the purpose `WIDGET_TEST`, names shop and staff user and is valid for 8 hours.
3. The loader moves it into `adv.test`, removes it from the address bar and sends it with every bootstrap as `test=<token>`.
4. The server marks the visitor as a test visitor (claim `tst`, `is_test` on every row).
5. The header shows „Testmodus – zählt nicht“ / "Test mode – not counted"; „Testmodus beenden“ deletes `adv.test` and the visitor key.

`$app.widget_enabled` is true in the states `test`, `live` and `paused` of `advisor.state`; `paused` gives `handover_only`. An invalid token hides the widget in state `test` and gives a normal visitor in state `live`. When a test bootstrap carries `brand_probe: true`, the loader posts the styles chapter 17 lists to `POST /v1/widget/brand-probe`, once per page view. Default: not from shoppers' browsers, because a shopper's device should do no set-up work for the merchant.

In the theme editor the loader shows launcher and panel with a fixed sample conversation. Its banner reads „Vorschau – hier wird nicht beraten“ / "Preview – no live advice here".

### 4.11 Performance budget

| Item | Budget |
| --- | --- |
| Loader, compressed, launcher styles included | 8 KB (Shopify suggests 10 KB) |
| Liquid of embed and blocks | 10 KB |
| Panel, compressed, one locale | 45 KB; each further catalog 6 KB |
| Requests before the interaction | 0 to platform hosts; 1 file from Shopify's CDN |
| Loader main-thread time at page load | 10 ms on a mid-range phone (4× CPU throttling); no task over 50 ms |
| Layout shift caused | 0; a block reserves its height |
| Lighthouse performance score on home, product and collection page | At most 3 points lower (Shopify allows 10) |
| Interaction to panel frame; to usable panel | 100 ms; 1,000 ms at the 75th percentile on a 4G profile |
| Idle animation | None; the PoC's launcher animated forever and its 96 KB loaded on every page |
| Images | `loading="lazy"`, fixed `width` and `height`, at most twice the rendered size |

**PoC reference** (rules only): `docs/frontend/02-widget-architecture.md` sections 6, 8, 12, 15, 18, 21; `03-chat-protocol-and-rendering.md` sections 5, 9, 11, 12, 20; `04-accounts-sign-in-and-consent.md` sections 8, 10.5, 11; `06-commerce-and-storefront-integration.md` sections 7, 8; `API_CONTRACT.md` section 0; `CONSENT_CONTRACT.md` section 1.

## 5. Data

### 5.1 Tables

**`widget_releases`** (new; platform table without `shop_id`, because it holds no shop data; retention: kept; all columns `pii:none` except `released_by`): `id uuid` (primary key), `version text` (unique), `ring text` (`internal`, `canary`, `stable`: the widest ring reached), `state text` (`active`, `withdrawn`), `min_loader text`, `files jsonb` (path → integrity and size), `released_by uuid` (`pii:identifier`; null when the pipeline registered the release), `released_at`, `promoted_at`, `withdrawn_at`, `notes text`.

Used here, owned elsewhere: `brand_tokens`, `shop_settings`; `visitors`, `conversations`, `messages`, `recommendations`, `handovers`, `conversation_feedback` (chapter 11); `consent_texts`, `doi_requests` (chapter 15); `attribution_tokens` (chapter 18).

### 5.2 Storage in the browser

The complete list, kept as the registry file `packages/widget/storage-keys.ts` from which the end-to-end test of WGT-041 and the help page `trust/browser-storage` ([`31-docs.md`](./31-docs.md)) are generated. It follows section 2 of the legal brief: nothing before the interaction, the conversation key as part of the requested service, everything else behind the shop's consent signal.

| Key | Store | Content | Written when | Category | Lifetime |
| --- | --- | --- | --- | --- | --- |
| `adv.v` | `localStorage` | Visitor key, time of last use | First accepted send or form submit | Strictly necessary; no consent | 30 days after last use; removed on rotation and "forget" |
| `adv.open` | `sessionStorage` | `1` | The shopper opens the panel; removed on close | Strictly necessary | Tab session |
| `adv.test` | `sessionStorage` | Test token | A staff member opens a test link | Strictly necessary (staff request) | Tab session, at most 8 hours |
| `adv.ui` | `localStorage` | Panel size; time a nudge was dismissed | The shopper changes the size or dismisses a nudge | Preferences signal | 180 days |
| `adv.x` [P2] | `localStorage` | Launcher holdout: experiment key and arm | Page load | Analytics signal | End of the experiment, at most 90 days |
| `adv.ref` [P2] | `sessionStorage` | Mail-link reference | Deep link followed; without the signal it stays in memory | Analytics signal | Until sent once |
| The stamp | Shopify's cart, not device storage of ours | Opaque token as cart attribute | Section 4.9 | Analytics signal, or a cart the shopper asked for | Life of the cart |
| Cookies, IndexedDB, Cache API, service worker | — | None | — | — | — |

In memory only: grant, token, typed address, conversation, consent texts. When storage is blocked every key falls back to memory and the conversation lasts for the page view.

### 5.3 Configuration

`$app.widget_config` holds what the loader needs before any network call, at most 4 KB. The pure function `buildWidgetConfig` (`packages/core`) builds it; a `shopify_outbox` row writes it in the transaction of the setting change.

| Member | Content |
| --- | --- |
| `rev`, `state`, `proxy_path` | Revision counter; `test` or `live`; the App Proxy path |
| `locales`, `markets`, `templates_excluded` | Where the embed renders (WGT-038) |
| `launcher` | `position`, `offset_x`, `offset_y`, `icon`, `label` per locale |
| `tokens` | `primary`, `on_primary`, `surface`, `on_surface`, `radius`, `font`, `scheme` |
| `nudge` [P2] | `delay_s`, text per locale, or `null` |
| `experiment` [P2] | `{ key, control_share, ends_at }` of the running `launcher_test` or `standing_holdout`, or `null` (section 4.9, [`18-proof.md`](./18-proof.md) 4.6) |

The bootstrap `config`, for the request's locale: `shop_name`, `persona` (`name`, `avatar_url`), `greeting`, `starters[]`, `address_form`, `legal` (`privacy_url`, `imprint_url`), `limits.message_chars` (2,000, ADV-021), `branding`, and `tokens` with derived shades for hover, border and muted text. `persona.avatar_url` is null for `initial` and `icon:<key>` (drawn by the panel); for `logo` and `upload` it is the immutable, re-encoded copy that `edge` serves at `https://api.{{domain}}/widget/assets/<shop_id>/<sha256>.png` without cookies ([`17-messaging.md`](./17-messaging.md) 4.7), so the panel loads nothing from a host outside `[network_access]` (WGT-010).

## 6. Interfaces

### 6.1 Calls the widget makes

| Call | What the widget needs |
| --- | --- |
| `GET <proxy_path>/bootstrap` | Section 4.4 |
| `POST /v1/widget/session` | Token, `proof_level`, `visitor_key?`, `visitor_rotated` (chapter 21) |
| `GET /v1/widget/challenge` | The proof-of-work challenge of the capture and hand-over forms, fetched when a form opens and solved in a worker; the solution goes once into the form's `pow` |
| `POST /v1/widget/turns` · `POST …/turns/{turn_id}/stop` | Section 4.6 (`advisor.runTurn`, `advisor.stopTurn`) |
| `GET /v1/widget/conversation` | The visitor's open conversation or `null` (`advisor.getConversation`) |
| `POST /v1/widget/conversation/finish` | Ends it (`advisor.finishConversation`); the next turn starts a new one |
| `GET /v1/widget/consent-texts?surface=&locale=&country=` | `consent_text_id`, labels, footer, links, for `capture_service` also `period` (chapter 15); `404 consent_text_missing` means the form shows no consent control at all, never a default text |
| `POST /v1/widget/consent` [P2] | The answer to the consent card of chapter 15 (`consent_text_id`, `answer`: `yes` or `no`); `trust.applyConsent` decides |
| `POST /v1/widget/captures` | Takes address, `purpose` (`contact`, `summary`), `marketing`, `consent_text_id`, `locale`, proof-of-work; returns `marketing.status`: `pending`, `confirmed`, `none` |
| `POST /v1/widget/handovers` | Takes the form fields and proof-of-work (`advisor.submitHandover`) |
| `POST /v1/widget/feedback` | Takes `message_id`, `rating` (`1`, `-1`), `comment?` up to 300 characters; a second rating of the message replaces the first |
| `POST /v1/widget/events` | Takes at most 20 events of section 4.10 |
| `POST /v1/widget/attribution` | Section 4.9 |
| `DELETE /v1/widget/visitor` | Ends the key |
| `POST /v1/widget/brand-probe` | Owned by chapter 17 |
| `POST /v1/widget/errors` | No token; takes `{ shop, loader, panel, code, page_type }` by `sendBeacon`; counted only under the rule of [`04-api.md`](./04-api.md) section 2 (AUT-002) |
| `GET api.{{domain}}/widget/<version>/<file>` | Static panel files, immutable, readable from any origin |
| Cart add, update and read on the shop's origin | Shopify's own endpoints |

All are P1. The flow of `product-finder` adds `GET /v1/widget/flows/{key}` in P3.

### 6.2 Error codes the widget handles

The widget shows its own catalog text per code, and `error.generic` for a code it does not know.

| Code | Behaviour |
| --- | --- |
| `token_expired` (401), `client_outdated` (426) | WGT-024 |
| `origin_not_allowed`, `proxy_signature_invalid`, `proxy_timestamp_stale`, `shop_not_installed`, `service_unavailable` (503); `503` on the bootstrap | The widget removes itself |
| `proof_required` (403) | Login link (section 4.5) |
| `challenge_required`, `grant_used` (409) | Section 4.4 |
| `rate_limited` (429) | WGT-031 |
| `turn_in_progress` (409) | Another tab is sending; reload the conversation |
| `conversation_limit_reached` | Conversation-limit state (section 7.2) |
| `advisor_unavailable` | WGT-032; the typed text moves into the hand-over message |
| `consent_text_stale` (409) | Fetch the text again; the form stays filled; the shopper submits again |
| `validation_failed` (422) | Field errors from `details`; the composer counts characters from 90 % of the limit |

### 6.3 Settings, flags, keys

| Kind | Name | Values and default |
| --- | --- | --- |
| Setting | `widget.position`, `widget.offset_x`, `widget.offset_y` | `bottom-right`, `bottom-left`; 0–96 px, default 20 |
| Setting | `widget.launcher_icon`, `widget.launcher_label` | `chat`, `sparkle`, `avatar` (default `chat`); text per locale up to 24 characters, default empty |
| Setting | `widget.greeting`, `widget.starters` | Text per locale up to 300 characters; up to 4 texts of 60 characters; defaults from the catalog |
| Setting | `widget.templates_excluded` | Template names; `["cart"]` |
| Setting [P2] | `widget.nudge` | `enabled` (false), `delay_s` 15–120 (25), text per locale |
| Read here | `advisor.state`, `advisor.locales`, `brand.address_form`, `brand.price_note`, `brand_tokens` | Owned by chapters 11 and 02 |
| Feature flag | `widget.kill`, `widget.panel_ring`, `widget.nudges` [P2], `widget.finder` [P3] | Off; `stable`; off; off |
| Entitlement | `widget.branding.removable` | Name assumed; owned by [`22-billing.md`](./22-billing.md) |
| Signing purpose | `WIDGET_TEST` (`KEY_WIDGET_TEST_<id>`) | Rotation as in chapter 21 |
| Function | `widget.testBootstrapSeen(shopId, testTokenId)` | The time of the first bootstrap that carried that test token (a `visitors` row with `is_test` and that `test_token_id`), or `null`; screen 7.2 of [`20-onboarding.md`](./20-onboarding.md) polls it |

The group `widget` of `brand_tokens.tokens` (the group `mail` belongs to [`17-messaging.md`](./17-messaging.md), which owns the table) holds `primary`, `on_primary`, `surface`, `on_surface`, `radius` (0–24), `font` (`theme`, `system`), `scheme` (`light`, `dark`, `auto`) and `avatar` (`initial`, the default; `icon:<key>`; `logo` after the brand probe; `upload` [P3], a square image of at most 512 KB; [`20-onboarding.md`](./20-onboarding.md)). No new job and no new outbox event.

### 6.4 Public JavaScript API

The one source of `window.ShopAdvisor` and the `shopadvisor:*` event details is `packages/contracts/widget/public-api.ts`; the developer docs are generated from it, and the major of `ShopAdvisor.version` is the API version ([`31-docs.md`](./31-docs.md) 4.9).

```ts
window.ShopAdvisor = {
  version: string,
  open(opts?: { product_id?: number; prefill?: string }): void,
  close(): void, toggle(): void, isOpen(): boolean,
  setContext(ctx: { product_id?: number; variant_id?: number }): void, // quick views
  on(name: string, handler: (detail: object) => void): void, off(name, handler): void
}
```

The same names are dispatched as `CustomEvent` on `document`: `shopadvisor:ready`, `:open`, `:close`, `:message_sent`, `:recommendation_shown` and `:recommendation_clicked` (`product_id`, `variant_id`), `:cart_add` (`variant_id`, `quantity`), `:capture_submitted` (`marketing`), `:handover_submitted`. A merchant's own analytics may use them under the merchant's own consent tool. The developer page is owned by [`31-docs.md`](./31-docs.md).

## 7. User interface

### 7.1 Layout

- **Launcher:** a round button of 56 px at the configured corner, offset plus safe-area inset, with an optional label.
- **Desktop (641 px and wider):** size `compact` is 400 px wide and `min(680px, 100dvh − 96px)` high at the launcher's corner; the page stays usable. Size `large` is a centred dialog of `min(880px, 100vw − 64px)` over a backdrop.
- **Phone (640 px and narrower):** full screen; page scroll is locked; the height follows `visualViewport`, so the composer stays above the keyboard.
- **Structure:** header (avatar, persona name, „KI-Berater“, menu, size, close) · message list · activity row · composer (1 to 5 lines) · footer.
- **Menu:** „Neues Gespräch“, „Zusammenfassung per E-Mail“, „Mit einem Menschen sprechen“, „Dieses Gerät vergessen“, „Datenschutz“.
- Default: no docked sidebar that shifts the page, because in the PoC it needed hooks into one theme's header.

### 7.2 States and components

| State or component | Shown when | Content and rule |
| --- | --- | --- |
| Launcher | Panel closed | Icon, optional label; hidden while a theme overlay is open |
| Frame | Interaction, panel not yet mounted | Header and skeleton, drawn by the loader |
| Greeting | No conversation | AI notice, greeting, up to 4 starter buttons; a starter sends its text as the shopper's message |
| Streaming | Turn running | Activity row with the status line; stop replaces send |
| Product card | Card `product` | Image, title, variant, price with note, unit price, reduction only if sent, reason line, „Ansehen“, „In den Warenkorb“; unavailable: disabled button „Nicht verfügbar“ |
| Comparison | Card `comparison` | 2 or 3 products with the payload's rows; a table from 641 px, stacked cards below |
| Cart card | Card `cart` | Lines with prices, the payload's total, „Alle in den Warenkorb“ |
| Suggestions | Card `suggestions` | Up to 3 reply buttons under the last answer; a click sends the text; removed at the next send |
| Capture form | Card `contact`; menu item for the summary | Address, served consent controls, submit, decline; states `open`, `sending`, `submitted`, `declined`, `error`; stays filled on error |
| Hand-over form | Card `handover`, menu, WGT-032 | Name (optional), address (required), phone (optional), message (required, up to 2,000 characters), information line with privacy link, honeypot field, proof-of-work |
| Consent card [P2] | Level 2 and the server asks | Served text; „Ja“ and „Nein“ of equal weight; no address field |
| Feedback | After each finished answer | Thumbs up and down; down offers a comment field |
| Offline | `offline` event, network error | Banner; the composer keeps its text; retry on `online` |
| Error | 5xx, `error` event | Error row (WGT-030) |
| Rate limit | `429` | Countdown; sending disabled |
| Conversation limit | `reason: limit`, `conversation_limit_reached` (ADV-021) | Notice, „Neues Gespräch“, hand-over button; no composer |
| Hand-over only | WGT-032 | One neutral line and the hand-over form; no composer for a new conversation |

### 7.3 Copy

Keys live under `widget.*` in `packages/i18n`. German is shown in the formal form (default of `brand.address_form`); each string also exists in the informal form. Consent labels and footers are served by chapter 15, and the texts code writes into an answer belong to chapter 11; neither is in this catalog.

| Key | German | English |
| --- | --- | --- |
| `launcher.open` | Beratung öffnen | Open advisor |
| `notice.ai` | Sie schreiben mit einem KI-Assistenten von {shop}. Antworten können Fehler enthalten. | You are chatting with an AI assistant of {shop}. Answers may contain mistakes. |
| `status.thinking` | {name} schreibt … | {name} is writing … |
| `block.ask` | Frage zum Produkt stellen | Ask about this product |
| `error.generic` | Das hat nicht geklappt. Bitte versuchen Sie es noch einmal. | That did not work. Please try again. |
| `error.rate` | Zu viele Anfragen. Bitte warten Sie {seconds} Sekunden. | Too many requests. Please wait {seconds} seconds. |
| `limit.conversation` | Dieses Gespräch ist sehr lang geworden. Starten Sie ein neues oder schreiben Sie unserem Team. | This conversation has become very long. Start a new one or write to our team. |
| `handover.only` | Unser Berater ist gerade nicht erreichbar. Schreiben Sie uns – wir melden uns bei Ihnen. | Our advisor is not available right now. Leave us a message and we will get back to you. |
| `handover.info` | Wir verwenden Ihre Angaben, um Ihre Anfrage zu beantworten. {shop} speichert Ihre Adresse mit der Anfrage und löscht sie spätestens {period} nach Ihrem letzten Kontakt, sofern Sie bis dahin nichts bestellen und keine E-Mails abonnieren. | We use your details to answer your request. {shop} keeps your address with the request and deletes it at the latest {period} after your last contact, unless you order or subscribe to e-mails by then. |
| `capture.pending` | Fast geschafft: Bitte bestätigen Sie den Link in unserer E-Mail. | Almost done: please confirm the link in our e-mail. |
| `capture.confirmed` · `capture.neutral` | Sie sind bereits angemeldet. · Vielen Dank. | You are already subscribed. · Thank you. |

The neutral thank-you covers every other answer, so the widget never reveals whether an address is known or suppressed. `handover.info` takes `{period}`, and its wording for a window of 0, from the `capture_service` text served by `consent-texts` ([`15-trust.md`](./15-trust.md) 4.4).

### 7.4 Accessibility checklist

Target: WCAG 2.1 AA through EN 301 549, built towards WCAG 2.2 AA. Each row is an automated or scripted check. The PoC had no focus trap, no Escape key and no live region.

| # | Check | WCAG |
| --- | --- | --- |
| 1 | Every control is a native `button`, `a`, `input` or `textarea` whose accessible name contains the visible label | 4.1.2, 2.5.3 |
| 2 | Everything works by keyboard: Enter sends, Shift+Enter breaks the line, Escape closes the panel | 2.1.1, 2.1.2 |
| 3 | Opening moves focus to the composer; closing returns it to the entry point that opened the panel | 2.4.3 |
| 4 | The panel is `role="dialog"` named by the persona. `large` and phone: `aria-modal="true"`, focus trapped, page inert. `compact`: not modal, no trap | 4.1.2 |
| 5 | A focus ring of at least 2 px with 3:1 contrast, never covered by header or composer | 2.4.7, 2.4.11 |
| 6 | The message list is `role="log"`; a hidden polite live region announces each answer once when its turn ends, not per token | 4.1.3 |
| 7 | The activity row is `role="status"`; errors and the rate-limit notice are `role="alert"`, announced once | 4.1.3 |
| 8 | Text contrast 4.5:1, large text and control borders 3:1, for every allowed token pair, light and dark | 1.4.3, 1.4.11 |
| 9 | Reflow at 320 CSS px and 400 % zoom without horizontal scrolling; text at 200 %; text-spacing overrides; portrait and landscape | 1.4.4, 1.4.10, 1.4.12, 1.3.4 |
| 10 | Forms: visible labels, `autocomplete` for name, e-mail and phone, errors as text tied by `aria-describedby`, focus on the first error | 1.3.5, 3.3.1–3.3.3 |
| 11 | Product images carry the payload's `alt`; icons are hidden from assistive technology; nothing is conveyed by colour alone | 1.1.1, 1.4.1 |
| 12 | No motion without a trigger; `prefers-reduced-motion` removes transitions | 2.2.2 |
| 13 | `lang` on the host from the locale, and on a message in another language when the server names it | 3.1.1, 3.1.2 |
| 14 | Touch targets of at least 44 × 44 px; forced-colours mode keeps borders, focus and icons visible | 2.5.8, 1.4.11 |

### 7.5 Theming and languages

Tokens become CSS custom properties on the host; derived shades come from `buildWidgetConfig`, not from the browser. `scheme: "auto"` follows `prefers-color-scheme`. Default: no merchant CSS, because isolation is the point and the PoC's feedback rounds were almost all visual. From P3 developers get `::part(launcher)` and `::part(panel)`.

One catalog file per locale loads with the panel. Dates and amounts use `Intl` with the storefront locale. No right-to-left language is planned through P4; WGT-058 keeps the layout ready.

## 8. Privacy, security and failure behaviour

- **Injection:** DOM building only; no string reaches `innerHTML`, `eval` or a URL sink, so the widget runs under Trusted Types.
- **Supply chain:** Preact is bundled, nothing is fetched at run time, the panel is integrity-checked, every host is declared in `[network_access]` (SHP-051).
- **Logs:** console and error beacon carry types and codes only — no text, no address, no full URL.
- **Open shadow root:** scripts of the theme and of other apps can read the conversation, as they can read any storefront content; [`41-privacy-security.md`](./41-privacy-security.md) lists this.

| Failure | Behaviour |
| --- | --- |
| Platform host unreachable or blocked by a content blocker; proxy error; database outage | Frame for at most 8 seconds, then the widget removes itself for the page view |
| AI routes down; no new conversation allowed | Hand-over form (WGT-032); the transcript stays |
| Stream breaks | Reload three times, then an error row |
| Panel throws | The error boundary removes the widget and sends one beacon |
| Storage blocked; Customer Privacy API missing | Memory fallback; every gated action stays off |
| No theme adapter; cart endpoints unreachable | Cart-page link; `cart_url` |

## 9. Acceptance checks

1. A fresh browser loads a product page: no request to `api.{{domain}}` or the proxy, storage empty.
2. Open and close the panel: no `visitors` row and only `adv.open` meanwhile. First message: the stream renders and `adv.v` appears at `turn.started`.
3. Contract tests replay the protocol fixtures of `packages/contracts` against the panel: an unknown event and an unknown card kind change nothing, and the previous panel's fixtures pass against the current server mock.
4. Cut the connection mid-stream: the widget reloads the conversation and shows the stored answer; the shopper's message exists once.
5. An exchange with `visitor_rotated` clears the screen, replaces the key and blanks the stamp; `?visitor=`, `?session=` and `?customer=` in the URL change nothing.
6. Consent banner undecided or declined: no measurement event, no stamp at moment B, no `adv.ui`. Accepted: all three. Withdrawn on the page: keys deleted, stamp blanked.
7. Capture form: no ticked box; without a served text no consent control; the three answers give three texts.
8. Cart: on each adapter theme count and drawer update; without an adapter the cart link shows; a sold-out variant shows the message and nothing is swapped.
9. Each kill switch of section 4.2 hides the widget; with the platform host blocked the storefront shows no console error and no layout shift.
10. CI fails on a loader above 8 KB or a panel above 45 KB; Lighthouse before and after on three page types drops by at most 3 points.
11. axe reports zero violations for every state of section 7.2; a keyboard-only script opens, asks, adds to the cart, submits a hand-over and closes.
12. A token pair below 4.5:1 is refused; both pseudo-locales show no clipping.
13. State `test`: hidden in a normal browser, visible with the badge through a test link, rows flagged `is_test`; an expired token hides it again. Theme editor: the preview appears and no API call leaves the browser.
14. A fuzz set of Markdown and card payloads yields no element outside the allow-list and no `javascript:` link.
15. `advisor_unavailable` on a first message shows the hand-over form with the typed text; two tabs show the same conversation after a turn.

**QA matrix.** The checks run in Playwright on the first two themes for every release; the full matrix runs before a minor version is promoted to `stable` ([`42-quality.md`](./42-quality.md)).

| Dimension | Values |
| --- | --- |
| Themes | Shopify's two free theme families in their current versions; every pilot's live theme; one theme each with a cart drawer, a cart page only, a sticky add-to-cart bar and a strict content-security policy |
| Browsers | The last 2 versions of Chrome, Edge, Firefox and Safari on desktop; Safari on the last 2 iOS versions; Chrome on Android; Samsung Internet |
| Viewports | 320×568, 360×800, 390×844, 768×1024, 1024×768, 1440×900, 1920×1080; phones in both orientations |
| User settings | 200 % and 400 % zoom, large text, reduced motion, dark scheme, forced colours, keyboard only |
| Assistive technology | NVDA with Firefox and Chrome; VoiceOver with Safari on macOS and iOS; TalkBack with Chrome |
| Conditions | 4G and slow-3G profiles, offline, platform host blocked, storage blocked, back-forward cache, two tabs, logged in and out, every consent state, theme editor |
| Languages | German formal and informal, English, the long and the right-to-left pseudo-locale |

## 10. Open points

- **OPEN (owner):** the public names `ShopAdvisor`, `<shop-advisor>`, `shopadvisor:*` and the URL prefix `advisor` are neutral and independent of the product name. Default: keep them, because a later rename breaks merchants' scripts.
- **OPEN (owner):** on which plans the product mark in the footer can be hidden. Default: shown on Free and Start, removable from Grow.
- **OPEN (owner):** a proven (level 2) visitor may see own earlier conversations ([`21-auth.md`](./21-auth.md) 4.6 and its open point 5), but no route serves them: `GET /v1/widget/conversation` returns the open conversation only ([`04-api.md`](./04-api.md) section 2). Default: the panel shows the open conversation only; a list of earlier ones needs that decision and a route in 04.
- **For the lawyer** (question list in [`41-privacy-security.md`](./41-privacy-security.md)): whether `adv.v` and `adv.open` are strictly necessary and 30 days acceptable; whether stamp mode `consent_or_requested_cart` is allowed (else `consent`); the wording of the AI notice; whether interface choices need the preferences signal (the build takes the strict reading).

To verify at build time:

1. App Proxy: latency, caching and unchanged response bodies (spike in Phase 0); how the loader learns a proxy path the merchant changed. Default: `widget_config.proxy_path` from the last valid proxy request.
2. The Liquid objects for locale, country, currency, cart routes, template name and theme-editor mode; reading `$app.widget_config` inside an app embed.
3. Shopify's cart endpoints (add, update, read), the merging and blanking of attributes, and the hooks of Shopify's two free theme families for the adapters.
4. Whether `[network_access]` needs the script source and the fetch target as separate entries, and whether subresource integrity works under Shopify's merged content-security policy.
5. What the Customer Privacy API returns when a shop has no banner or the visitor's region needs none.
6. The storefront origin of an unpublished theme preview, for test mode there (also chapter 21).
7. The EN 301 549 version named in the conformance statement.
8. That the panel with all P1 cards fits 45 KB.

<!-- status: complete -->
