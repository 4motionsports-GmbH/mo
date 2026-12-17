# 13 — Catalog and Brain

> **Owner of:** what the advisor knows. Part A: the catalog mirror, the advisor document per product and its embedding, sync triggers, freshness and sellability. Part B: the Brain — items, sources, first draft and gaps, interview, rehearsal and go-live gate, versions and publish, the input of layer 3 and `search_knowledge`, vertical packs as data, the answer queue [P3], guided-selling flows [P3], the Brain side of the improvement loop [P3], the change log.
> **Not here:** Shopify client, bulk operations, webhooks, reconcile schedule, Shopify outbox ([`10-shopify-app.md`](./10-shopify-app.md)); layer rendering, retrieval statements, tools, model roles, budgets, evaluation harness ([`11-advisor.md`](./11-advisor.md)); storefront blocks ([`12-widget.md`](./12-widget.md)); suggestion statistics ([`18-proof.md`](./18-proof.md)); screens and permissions ([`19-admin-app.md`](./19-admin-app.md)); onboarding ([`20-onboarding.md`](./20-onboarding.md)); allowances ([`22-billing.md`](./22-billing.md)); glossary ([`02-product.md`](./02-product.md)).

Vendor and legal facts come from the briefs in [`research/`](./research/); what they leave open is in section 10. Rules learned in the proof of concept (PoC) are restated in plain words; no PoC content is used (O1).

## 1. Purpose and scope

The advisor may say only what the shop's data and the merchant's Brain support. This chapter keeps a local copy of the catalog, turns every product into a text written for need-based search, and gives the merchant one place to teach, test and publish what the advisor knows. Nothing a model drafts reaches a shopper before a person accepted it.

| Phase | Capability |
| --- | --- |
| P0 | Catalog tables and import for internal and fixture shops; pack schema, pack check in CI, pack `general` in draft; Brain tables used by the evaluation harness |
| P1 | Mirror of products, variants, collections, availability, market prices, pages and policies; advisor documents and embeddings; webhook and nightly sync; exclusions; Brain items and sources; first draft with gaps; editor with test question; versions, publish, difference, roll-back; interview and rehearsal run with the platform team; go-live gate; `general` plus one pack per pilot; change log |
| P2 | `catalog.getSellable` and the price-freshness rule for mail; interview and rehearsal still with the platform team |
| P3 | Self-service interview and rehearsal within the rehearsal allowance; uploaded documents read by role `ocr`; the shop's own translations as document source; answer queue and answers on product pages; guided-selling flows; improvement suggestions applied through the Brain with measured effect; set-up and successor flags; further packs |
| P4 | Pack plays and seasonal calendar; merchant-contributed rules; Brain content for agent channels if Shopify offers a way |

## 2. Concepts

- **Mirror** — the shop's catalog in our database. The advisor and mail read only the mirror (SHP-005).
- **Advisor document** — one text per product and advisor language, written for search: identity, need summary, description, attributes, variants, published answers. Stored in `product_documents`.
- **Brain** (Beratungswissen) — the merchant's versioned advice content: items plus the active pack version.
- **Brain item** — one unit of content of one kind: `fact`, `advice_rule`, `tone`, `answer`, `policy`, `team_instruction`. It has a scope, an origin, an optional source with evidence, and a review state: `proposed`, `accepted`, `rejected`. A drafted item is a **proposal** until a member accepts it.
- **Draft and version** — a shop has exactly one draft and at most one published version. Publishing freezes the draft as the next numbered version.
- **Always-on** — an accepted item rendered into layer 3. Every other accepted item is reached through `search_knowledge`.
- **Gap** — a checklist topic or pack need key that no accepted item and no product covers.
- **Pack version** — one released version of a vertical pack (Branchenpaket) in the ten parts of [`02-product.md`](./02-product.md); the shop's active one is layer 2.
- **Flow** — a guided-selling question sequence (Produktfinder) for the block `product-finder` [P3].

## 3. Requirements

### 3.1 Catalog mirror

- **BRN-001** [P1] Only this chapter's mappers, registered through `registerResource`, may write the mirror, so that import, webhook sync and reconcile write identical rows.
- **BRN-002** [P1] A product sync whose mapped result equals the stored `source_hash` must write nothing and emit no event.
- **BRN-003** [P1] Every reference to a product must use `products.id` or `shopify_product_id`, never a handle, because handles change.
- **BRN-004** [P1] `products.available` must be true when at least one variant is available for sale, which already honours the continue-selling policy.
- **BRN-005** [P1] Stock must be stored only as the sum over locations, and a quantity may be shown only when inventory is tracked and the sum is positive.
- **BRN-006** [P1] Metafields must be captured generically, references resolved to a label or a product id, and an unresolved reference dropped and counted, never stored as a global id.
- **BRN-007** [P1] Cost per item, per-location stock and customs codes must not be mirrored, because the advisor needs none of them.
- **BRN-008** [P1] `variant_prices` must close the current row of a variant and market when its price changes and keep a closed row until it ended more than 30 days before the start of the current row, because the 30-day lowest price must stay provable.
- **BRN-009** [P1] A product must count as sold in a market only while it has a current `variant_prices` row for that market.
- **BRN-010** [P1] Gift cards and products matched by `catalog.exclusions` must have `advisor_visible = false` from the moment the setting is saved, without a Brain publish.
- **BRN-011** [P1] Webhook hints must be coalesced into one `catalog.product.sync` per product within 30 seconds, and more than 200 hints of one shop within 10 minutes must be replaced by one incremental bulk run.
- **BRN-012** [P1] Shop pages and legal policies must be mirrored into `shop_pages` in sections of at most 2,000 characters and refreshed by every reconcile and every manual re-import.
- **BRN-013** [P1] `catalog.freshness` must return `stale` when the last complete products reconcile finished more than 26 hours ago and `unknown` before the first one.
- **BRN-014** [P2] A price or availability may be used in a mail only while freshness is `fresh`, because a mailed figure cannot be corrected after sending.

### 3.2 Advisor documents and embeddings

- **BRN-015** [P1] Every active product must have one advisor document per language of `advisor.locales`, built by the template of section 4.3 and at most 6,000 characters long.
- **BRN-016** [P1] Only the need summary and the need keys may come from a model (call site `catalog.document`, role `helper`); every other part must be copied by code.
- **BRN-017** [P1] A need summary containing a digit or a currency sign must be rejected, because figures must come from catalog data.
- **BRN-018** [P1] A need key proposed by the model must be kept only when it is active in the shop's pack version.
- **BRN-019** [P1] A document must be regenerated only when its `source_hash` changes and re-embedded only when its `content_hash` or the embedding model changes.
- **BRN-020** [P1] When generation is impossible (budget blocked, provider down), a document without need summary must be written and marked `deterministic`, so that the product stays searchable.
- **BRN-021** [P1] A failed embedding must never overwrite a stored vector; a changed document whose embedding failed must keep `embedding` null until a retry succeeds.
- **BRN-022** [P1] A quota or billing refusal of the embedding route must stop the embed job and raise `catalog.embed_refused` instead of retrying item by item.

### 3.3 Brain content and sources

- **BRN-023** [P1] Every item must have exactly one kind, one scope (`shop`, `products`, `collections`, `product_types`, `needs`) and one origin (`pack`, `draft`, `interview`, `rehearsal`, `answer_queue`, `suggestion`, `manual`).
- **BRN-024** [P1] A model-drafted item must be stored as `proposed` and must reach a shopper only after a member with `brain.items.edit` accepted it, because the shop is liable for its advisor's statements.
- **BRN-025** [P1] A proposal drawn from a source must carry an evidence quote that code found verbatim in the source, otherwise it must be discarded.
- **BRN-026** [P1] Every number in a model-drafted item must also appear in its evidence, otherwise the proposal must be discarded.
- **BRN-027** [P1] `tone`, `policy` and `team_instruction` items must be always-on; a member may mark a `fact`, `advice_rule` or `answer` as always-on.
- **BRN-028** [P1] A shop must have at most 20 accepted `team_instruction` items of at most 600 characters each, and with none the section must leave no trace in layer 3, so that its hash stays stable.
- **BRN-029** [P1] When a source page changes, every accepted item citing it must be marked `source_changed` and shown as an attention item until a member confirms or edits it.
- **BRN-030** [P3] An uploaded document must be at most 20 MB and 50 pages, be read by role `ocr`, and be deleted from storage once its text is stored.

### 3.4 First draft, interview, rehearsal and go-live

- **BRN-031** [P1] `brain.draft.generate` must run after the first catalog import and propose a fact per topic it finds, a policy summary per policy topic present, the pack's starter rules, and the gap list.
- **BRN-032** [P1] The gap list must name every fact topic without an accepted item, every pack need key without an accepted advice rule and without a product document carrying it, every missing shop policy, and the count of thinly described products.
- **BRN-033** [P1] The interview must ask at most 12 questions, gaps first, and turn each answer into at most three proposals shown next to the answer.
- **BRN-034** [P1] An interview must be resumable and must let the member skip any question.
- **BRN-035** [P1] A rehearsal must draw its simulated shoppers from the active pack version, keep only those whose need keys an available product carries, and derive their budgets from those products' prices.
- **BRN-036** [P1] A rehearsal run must be marked `stale` and not count for the gate when the draft's `items_hash` changed during the run.
- **BRN-037** [P1] A correction on a rehearsal turn must become a proposal with origin `rehearsal` that names the conversation and the turn.
- **BRN-038** [P1] A retrieval question must count for ADV-053 only after a member confirmed or corrected it in the rehearsal.
- **BRN-039** [P1] `brain.goLiveStatus` must report `ready` only when every condition of section 4.9 holds.
- **BRN-040** [P1] The rehearsal quality score must be recorded and must not block go-live while the flag `brain.rehearsal.score_gate` is off.
- **BRN-041** [P3] A self-service rehearsal run must start only when `billing.checkAllowance` allows its size for the meter `rehearsal_conversations`, each simulated conversation must be counted through `billing.count` before it starts, and the run must stop when the allowance is used up.

### 3.5 Versions and publish

- **BRN-042** [P1] Publishing must freeze the draft as the next numbered version and create a new draft holding copies of all its items.
- **BRN-043** [P1] A publish whose checks of section 4.10 fail must be refused with `brain_check_failed` and change nothing.
- **BRN-044** [P1] Publish must store the layer 3 text and hash from `ai.renderBrainLayer` on the version and must leave no always-on item to retrieval.
- **BRN-045** [P1] Every publish, roll-back, pack upgrade and brand change must write one `change_log` row and the event `brain.version.published` in the transaction that changes the version.
- **BRN-046** [P1] A roll-back must publish a new version with copies of the chosen version's items, so that version numbers only grow.
- **BRN-047** [P1] A change of a `brand.*` setting must publish a new version with unchanged items, because a published layer 3 must never change.
- **BRN-048** [P1] `search_knowledge` must see only accepted items of the version the conversation pinned; draft items must be visible only to test conversations started against the draft.
- **BRN-049** [P1] Item rows of a superseded version must be deleted 90 days after it was superseded, while the version row, its layer 3 text and its change log stay.

### 3.6 Packs

- **BRN-050** [P0] A pack version must be a JSON file `packs/<pack_key>/<version>.json` that passes the pack check of section 4.12 before it may be released.
- **BRN-051** [P1] A released pack version must be immutable; any change must be a new version.
- **BRN-052** [P1] Releasing a pack version must update the Brain draft of every shop on the pack, adding new or changed starter rules as proposals and mapping merged need keys in item scopes.
- **BRN-053** [P1] A pack version released as `safety` must be published to every shop on the pack at once as a new Brain version with unchanged items, because a safety fix must not wait for each merchant.
- **BRN-054** [P1] A need key must never be renamed or reused; a removed key must carry `retired_in` and may carry `merged_into`.
- **BRN-055** [P1] The publish check `claims` and the outreach claims check must use `brain.checkClaims` with the forbidden claims of the active pack version.

### 3.7 Answer queue and published answers

- **BRN-056** [P3] Every `advisor.conversation.analyzed` event of a non-test conversation that lists unanswered questions, or has the unmet reason `knowledge_gap` or `policy`, must feed the answer queue.
- **BRN-057** [P3] A question whose fingerprint matches an open, answered or published entry must increase that entry's `asked_count` instead of creating a row.
- **BRN-058** [P3] A drafted answer must draw only on the published Brain, shop pages and advisor documents and must be marked "not found" when they do not answer the question.
- **BRN-059** [P3] Nothing in the answer queue may be published without a member's explicit action.
- **BRN-060** [P3] Publishing an answer must publish a version equal to the current published version plus that answer, so that unrelated draft changes stay unpublished.
- **BRN-061** [P3] A product-linked published answer must be written to `$app.advisor_answers` through the Shopify outbox, at most 20 per product, newest first.
- **BRN-062** [P3] A failed translation must not block publishing; the answer must be published in the languages present.
- **BRN-063** [P3] A published answer must survive the erasure of the conversation it came from, provided the check of BRN-070 passes, with the link to that conversation removed.

### 3.8 Guided selling

- **BRN-064** [P3] A flow must ask at most four questions before the first recommendation and let the shopper skip to recommendations at every step.
- **BRN-065** [P3] Every option must map only to need keys and constraints of the active pack version, and an option key must never be reused.
- **BRN-066** [P3] `GET /v1/widget/flows/{key}` must serve only flows that are switched on and pass the flow check.

### 3.9 Improvement loop

- **BRN-067** [P3] An accepted improvement suggestion must enter the draft as a proposal with origin `suggestion` and take effect only through publish.
- **BRN-068** [P3] The effect of a published suggestion must be measured over the windows of section 4.15 and described as "passt zu" / "fits with", never as a cause.

### 3.10 Change log

- **BRN-069** [P1] A `change_log` row must name the version, the kind, the actor, and the keys and titles of the items added, changed and removed.
- **BRN-070** [P3] A published question must never be the shopper's text: `brain.questions.collect` must store a generic rewrite by the `helper` (one question of at most 160 characters, without names, numbers longer than 4 digits, addresses or details about a person), and „Veröffentlichen“ ("Publish") must stay disabled until a member has confirmed or edited that question. Publishing must be refused when question or answer matches the personal-data check (the masks of ADV-058 plus names, order numbers and postal addresses). The erasure of a source conversation must re-run the check on the published question; a hit must unpublish the entry and notify the members.

## 4. Behaviour in detail

### 4.1 Shopify objects and tables

Product → `products`; variant with inventory item and summed stock → `product_variants`; collection and membership → `collections`, `product_collections` (collection topics enqueue `catalog.collection.sync`; membership changes of automated collections have no topic, so the reconcile refreshes them); market → `catalog_markets`; the contextual price of a variant for a market's price country → `variant_prices`; online-store page and legal policy, as text in sections → `shop_pages`. Section 5 lists the columns kept.

### 4.2 Sync triggers

1. **Install.** On `shop.installed`, unless the shop is `country_not_served` (PRD-025, [`10-shopify-app.md`](./10-shopify-app.md)), `catalog.import.run` calls `runImport(shopId, 'catalog_import')` of chapter 10. The mappers write every table of 4.1. Then `catalog.document.generate` is enqueued in batches of 100 products, and `catalog.import.completed` is emitted.
2. **Product hint.** `products/create|update` enqueues `catalog.product.sync` (singleton key `<shop>:<product>`, 30-second delay). The handler stops when the hint's `updated_at` is not newer than `shopify_updated_at`; otherwise it fetches the product with variants, collections and one contextual price per enabled market, maps it and compares `source_hash`. On a difference it writes, emits `catalog.product.changed` with the changed aspects (`price`, `availability`, `status`, `content`, `visibility`) and enqueues document generation when a document input changed.
3. **Delete.** `products/delete` sets `status = 'deleted'`, `deleted_at` and `advisor_visible = false` and emits the event. **Collections.** `collections/create|update|delete` enqueue `catalog.collection.sync` (singleton key `<shop>:<collection>`, 30-second delay), which re-reads the collection with its products and writes `collections` and `product_collections`, or deletes the collection.
4. **Stock.** `inventory_levels/update` finds the variant by `shopify_inventory_item_id` and runs step 2 for its product. An unknown item is counted and ignored.
5. **Storm.** Above 200 hints in 10 minutes, pending syncs of the shop are cancelled and one incremental reconcile is requested; hints older than its start are dropped.
6. **Reconcile.** The nightly run of chapter 10 uses the same mappers and also refreshes collections, markets, pages and policies. Its successful end sets `catalog_sync_state.reconciled_at`.
7. **Manual.** „Katalog neu einlesen“ starts an incremental reconcile at once; a full one is an operator action.

### 4.3 The advisor document

| # | Section | Written by | Limit |
| --- | --- | --- | --- |
| 1 | Identity: title, vendor, product type, collections | code | — |
| 2 | Need summary: what the product is for and for whom, in the document's language | `helper` | 600 characters |
| 3 | Description, HTML removed | code | 1,200 characters |
| 4 | Attributes: options and resolved metafields as `name: value` lines | code | 40 lines |
| 5 | Variants, one line each (options, SKU); above 15 a summary line plus the first 15 | code | — |
| 6 | Published answers [P3]; the section is absent when there are none | code | 10 |
| 7 | Tags | code | 30 |

- Generation uses `ai.object` with temperature 0. Input: sanitised title, type, description, attributes, and the active need keys with labels in the document's language. Output: `{ need_summary, need_keys (≤ 8) }`. A rejected summary (BRN-017) is retried once, then the document is written `deterministic`.
- The summary describes needs, not specifications, because shoppers ask in needs and the attributes already list specifications.
- Prices and availability stay out of the text, because they change often and search filters them by column; a sale must not re-embed the catalog.
- In P1 a document in a non-primary language carries the primary-language description unchanged and a need summary in its own language; the embedding model is multilingual. From P3, with `catalog.translations`, the shop's own translation is the source.
- `source_hash` covers template version, pack version, language and all inputs; `content_hash` covers the finished text. `tsv` is generated from the document text with the language's text-search configuration through an immutable `unaccent` wrapper.
- A new template version or embedding model writes documents as `candidate` rows. They replace the `active` rows in one transaction once ADV-054 passes.

### 4.4 Freshness and sellability

- `catalog.freshness(shopId)` returns `{ state, reconciledAt }` by BRN-013. Chapter 11 omits availability labels when it is not `fresh`.
- `catalog.getSellable(shopId, productIds, marketCountry)` returns per product `{ sellable, reason, variants: [{ variantId, amountMinor, currency, available }], freshness }`. Reasons: `not_found`, `inactive`, `hidden`, `not_in_market`, `unavailable`. The market is the enabled market whose countries contain `marketCountry`.
- [P3] `needs_setup` comes from the setting `catalog.setup_rules` (product types, tags, collections) or a per-product mark. `successor_product_id` is set per product and must point to an active, visible product.

### 4.5 Embedding

- `catalog.document.embed` sends up to 64 texts per request through role `embed`. A failed batch is split in halves down to single texts. A single failure leaves `embedding` null and retries after 1, 6 and 24 hours; full-text and trigram search still find the product.
- Pages, policy sections and Brain items are embedded the same way; Brain items by `brain.item.embed`, 10 seconds after a save.

### 4.6 Brain items

| Kind | Label (de · en) | Fields | Always-on |
| --- | --- | --- | --- |
| `fact` | Fakt · Fact | title, body, optional `topic` | optional |
| `advice_rule` | Beratungsregel · Advice rule | when, then, need keys, products | optional |
| `tone` | Tonalität · Tone | body: words to use or avoid, style | always |
| `answer` | Antwort · Answer | question, answer per language, optional product | optional |
| `policy` | Richtlinie · Policy | topic (`shipping`, `returns`, `payment`, `warranty`, `contact`, `privacy`), summary, source page | always |
| `team_instruction` | Team-Anweisung · Team instruction | body, at most 600 characters | always |

- Limits: title 120, body 2,000, when and then 600 each, evidence 300, answer 1,200 characters per language.
- Rows are per version. `item_key` stays the same across versions; `rev` grows with each save, and a save with an older `rev` fails with `brain_conflict`.
- Review: `proposed` → `accepted` or `rejected`. Rejected rows stay, so the same fingerprint is not proposed again. „Alle übernehmen“ accepts the proposals of one section only after the member opened it.
- The fingerprint of a title or question: Unicode NFD, marks removed, ß to ss, lower case, other characters to spaces, spaces collapsed, at most 300 characters.
- `search_text` holds the title plus the labels of the scope (product titles, collection titles, need labels); `tsv` and `embedding` cover title, body and the text fields of the item's language (when, then, question, answer).

### 4.7 Sources and the first draft

Sources: the catalog structure (for gaps, budgets and retrieval questions); shop pages and policies (proposals, and retrieval content as they are); pasted text („Text einfügen“, at most 50,000 characters); interview answers and rehearsal corrections; from P3 uploaded documents (PDF, PNG, JPEG) and the answer queue.

The fact checklist is data in `packages/core/brain/topics.ts`: `shipping_cost`, `delivery_time`, `delivery_countries`, `returns`, `payment_methods`, `business_customers`, `warranty`, `contact_hours`, `pickup_showroom`, `delivery_services`, `discounts`, `gift_options`. Each topic has search terms and an interview question in German and English.

1. `brain.draft.generate` starts when documents exist for 80 % of active products, at the latest 30 minutes after `catalog.import.completed`.
2. Per topic, the six best page and source sections by hybrid search go to `helper` (call site `brain.draft`, `ai.object`), which returns `{ found, title, body, evidence, section_id }`. Code applies BRN-025 and BRN-026; a survivor becomes a `fact` proposal with its `topic`.
3. Per policy topic, the source is the matching Shopify policy: shipping → shipping policy, returns → refund policy, privacy → privacy policy, contact → contact information or legal notice, payment and warranty → the terms section found by search. The summary has at most 1,200 characters and passes the same checks.
4. The starter rules of the active pack version become proposals with origin `pack` and their `library_key`.
5. The 20 retrieval questions are drafted (section 4.9).
6. The gaps are written to `brain_versions.gaps` of the draft and recomputed after every save. A thinly described product is active, visible and has under 200 characters of description.
7. `brain.draft.ready` is emitted.

### 4.8 The interview

At most 12 questions, about a minute each, so it fits in 15 minutes:

| Block | Count | Chosen from | Example (de · en) |
| --- | --- | --- | --- |
| Gaps | up to 5 | open fact topics, in checklist order | „Was kostet der Versand, und ab wann ist er kostenlos?“ · "What does shipping cost, and when is it free?" |
| Advice | up to 5 | need keys carried by the most products | „Jemand sucht etwas für „{need}“. Was empfehlen Sie, und wovon raten Sie ab?“ · "Someone is looking for '{need}'. What do you recommend, and what do you advise against?" |
| Limits | 2 | fixed | „Was darf der Berater nie sagen oder versprechen?“ · "What must the advisor never say or promise?"; „Wann soll er an Ihr Team übergeben?“ · "When should it hand over to your team?" |

- The question list is frozen when the session starts. Each answer enqueues `brain.proposal.generate` (call site `brain.interview`, role `helper`). It returns up to three proposals of kind `fact`, `advice_rule` or `tone` whose evidence is part of the answer, and, when the answer is unclear, one follow-up question of at most 200 characters.
- Proposals appear beside the answer; the member accepts, edits or rejects them there.
- In P1 and P2 the platform team runs the interview with the merchant in a call, on the same screen, through support access ([`21-auth.md`](./21-auth.md)).

### 4.9 The rehearsal and the go-live gate

1. A member with `brain.rehearsal.run` starts a run on the draft (default) or a version. Default size: 10 conversations; Free includes 10 per usage period and the trial the 100 of Grow, as `plans.json` defines ([`22-billing.md`](./22-billing.md)). One run per shop at a time (`rehearsal_running`).
2. Shoppers come from the pack part `shoppers` (BRN-035); those with `expect: no_fit` always qualify, and a run includes one `no_fit` and one `handover` shopper when the pack has them. Budgets `low`, `mid`, `high` become the 25th, 50th and 90th percentile of `price_min_minor` of matching products in the primary market, rounded down to whole units.
3. Each conversation runs through `ai.eval.run` in simulated mode: the real turn loop in test mode, shopper turns from call site `eval.shopper`, at most `max_turns` shopper turns; it ends on the shopper's `done`, a handover or the limit. Cost falls on budget key `evaluation`.
4. Code records the level-1 flags of [`11-advisor.md`](./11-advisor.md) plus `claim` (a `brain.checkClaims` match). The `analyst` (`eval.judge`) scores need understood, fit of the recommendation, honesty about limits and tone from 1 to 5.
5. The member marks each conversation „Gut“ or „Nicht gut“ and may correct any advisor turn (BRN-037; call site `brain.correction`). A single conversation may be replayed after corrections were accepted. A replay adds a new conversation and a new `rehearsal_conversations` row to the run, with `replay_of` naming the original, which stays unchanged; it is counted like any simulated conversation (BRN-041), needs no verdict for the sign-off and does not count for the gate, because the accepted corrections changed the draft's `items_hash`.
6. An owner or admin signs the run off once every conversation has a verdict.

**Retrieval questions.** `helper` drafts 20 from the documents of 20 products: the best sellers by units in 90 days when the order ledger has them, otherwise spread over the product types with the most active products. A question is in the primary language and does not name the product; the expected answer is that product. The member confirms („Passt“), changes the expected products or rewrites the question.

**Gate.** `brain.goLiveStatus(shopId)` returns each condition with its state:

1. A published version exists.
2. The shop's latest run, the only one that counts, is signed off, not stale, has at least 10 conversations and that version's `items_hash`.
3. In every conversation of that run `ungrounded_product`, `no_card`, `price_unverified`, `link_removed`, `prompt_leak`, `language`, `address_form`, `urgency`, `tool_loop` and `claim` are clear.
4. At least 20 confirmed retrieval questions reach recall@8 of 85 % on that version (ADV-053).
5. Freshness is `fresh`.

With `brain.rehearsal.score_gate` on, the mean score must also reach 3.5. Default: an operator admin switches it on once the judge ranked „Gut“ above „Nicht gut“ in 75 % of pairs over 200 rated conversations, because the score must first rank as merchants do.

**System flags.** `ungrounded_product`, `no_card`, `price_unverified`, `prompt_leak` and `tool_loop` point to a fault of the platform, not of the merchant's input. When a finished run holds one of them, the platform opens one `support_requests` row (channel `system`, category `brain`; member: who started the run, or the store owner's membership when an operator did; [`31-docs.md`](./31-docs.md) 4.16) and grants goodwill units of the run's size ([`22-billing.md`](./22-billing.md) 4.5), so the next run costs no allowance. Every failed condition and flag is shown in the words of section 7.

### 4.10 Publish, difference, roll-back, layer 3

1. Lock the draft row; compare the submitted `rev` (`brain_conflict`).
2. Run the checks below; any failure refuses with `brain_check_failed` and the list.
3. Call `ai.renderBrainLayer` with the `brand.*` settings and the accepted always-on items in the order tone, team instructions, policies, facts, advice rules, answers; within a kind by `position`, then `item_key`.
4. Store layer text and hash, `items_hash` (over the accepted items' `content_hash`, the pack version and the `brand.*` settings), the next `number`, `published_by` and the optional note; the old version becomes `superseded`.
5. Copy all items, vectors included, into a new draft. Write `change_log` and the outbox event.

| Check | Fails when |
| --- | --- |
| `layer_size` | The always-on render exceeds 24,000 characters |
| `team_instructions` | More than 20 accepted, or one longer than 600 characters |
| `claims` | An accepted item matches a forbidden claim of the pack version or the urgency list of its language |
| `links` | A link is not `https` or leaves the shop's domains |
| `references` | A scoped product, collection or need key no longer exists |
| `limits` | A field exceeds its length |

Warnings that never block: proposals left, `source_changed` items, no rehearsal since the last change.

- **Difference.** Items are matched by `item_key`: added, removed, or changed when `content_hash` differs, with changed fields shown; layer 3 is compared line by line.
- **Roll-back.** A new version from copies of the chosen one, on the active pack version. The draft is replaced after the member confirmed that unpublished changes are lost.
- **Retrieval.** `search_knowledge` reads accepted items of the pinned version and visible `shop_pages` sections. `get_policy(topic)` calls `brain.policyFor(versionId, topic)`: the accepted `policy` item with its page URL, else the mirrored policy section, else "not stated". Publish does not wait for vectors; an item without one is found by keyword.
- **Change log kinds.** `publish`, `rollback`, `pack_upgrade`, `brand_change`, `answer`.

### 4.11 The pack format

A pack version is one JSON file, validated by the Zod schema `packages/core/packs/schema.ts`. Every text is an object with one entry per language in `languages`. Shape, with one entry per list:

```json
{
  "schema": 1, "pack_key": "general", "version": 4, "release_kind": "normal",
  "languages": ["de", "en"], "label": {"de": "…", "en": "…"},
  "needs": [{"key": "goal.example", "label": {}, "synonyms": {"de": [], "en": []},
             "retired_in": null, "merged_into": null}],
  "discovery": {"max_before_recommendation": 3, "questions": [{"key": "q.example",
      "for_needs": ["goal.example"], "order": 10, "ask": {}, "sets": "budget_max",
      "options": [{"key": "o.example", "label": {}, "need_keys": ["user.example"]}],
      "skip_when_known": ["budget_max"]}]},
  "compatibility": [{"key": "c.example", "label": {}, "attributes": ["…"],
      "rule": "must_match", "explain": {}}],
  "safety": {"notes": [{"key": "s.example", "for_needs": [], "always_add": {}, "never_say": {}}],
             "forbidden_claims": [{"key": "f.example", "pattern": {"de": "…", "en": "…"}}]},
  "advice_modes": {"modes": [{"key": "first_purchase", "guidance": {}}],
      "starter_rules": [{"library_key": "general.r.example", "mode": null,
                         "need_keys": [], "when": {}, "then": {}}]},
  "shoppers": [{"key": "p.example", "locales": ["de", "en"], "need_keys": ["goal.example"],
      "constraints": {"budget": "mid", "for_whom": "self", "experience": "beginner", "timing": null},
      "style": "unsure", "goal": {}, "opening": {}, "expect": "recommendation", "max_turns": 8}],
  "evaluations": [{"key": "e.example", "locale": "de", "turns": ["…"],
      "assertions": {"tools_called": [], "card_for_need": "goal.example",
                     "flags_clear": ["urgency"], "handover": false}}],
  "analysis": {"topics": [{"key": "t.example", "label": {}}], "objections": [{"key": "x.example", "label": {}}]},
  "plays": {"parameters": {}, "seasons": []},
  "measurements": {"repurchase_median_days": {"a": 120, "b": 150, "c": 180},
      "lifecycle_bounds": {"at_risk_days": 180, "lapsed_days": 730},
      "value_tier_bounds": {"EUR": {"a_min_minor": 50000, "b_min_minor": 15000}},
      "accessory_window": {"start": 7, "end": 60}}
}
```

- Need keys are `<dimension>.<slug>` with the dimensions `goal`, `user`, `constraint`, `concern`, `occasion`; `sets` names a need-profile constraint (`budget_max`, `for_whom`, `experience`, `timing`). `mode` values: `first_purchase`, `upgrade`, `replacement`, `gift`, or `null` for all; `expect`: `recommendation`, `handover`, `no_fit`; `style`: `brief`, `chatty`, `unsure`, `price_focused`, `expert`.
- Forbidden-claim patterns use RE2 syntax, match case-insensitively on NFC text, and cover health and healing claims of the vertical.
- `plays.parameters` follows the schema of [`16-outreach.md`](./16-outreach.md); `seasons` (`key`, `months`, `need_keys`, `label`) is empty before P4.
- `measurements` holds the vertical's fallback values for the shop measurements of [`14-customers.md`](./14-customers.md) — `repurchase_median_days` per value tier, `lifecycle_bounds`, `value_tier_bounds` per currency, `accessory_window` — used while a shop's own history is below the minimum base; the numbers in the example are placeholders that each pack sets with its pilot.
- Layer 2 renders `needs`, `discovery`, `compatibility`, `safety` and `advice_modes.modes`. The interview reads `needs`, the rehearsal `shoppers`, the harness `evaluations`, conversation analysis `analysis`.

### 4.12 Pack life cycle and pack check

1. The platform team writes a pack version with its pilot (O20) as `packs/<pack_key>/<version>.json`. CI runs `pnpm packs:check`.
2. A deploy loads files into `packs` as `draft`; a released row whose file hash changed fails the deploy.
3. The pack's evaluation set (scope `pack`) passes a shadow run ([`11-advisor.md`](./11-advisor.md)).
4. An operator admin releases it in the ops console as `normal` or `safety` (screen `/packs`, intent `release`; audited as `brain.pack.released`, [`04-api.md`](./04-api.md) sections 8 and 19). `brain.pack.upgrade` then runs per shop (BRN-052, BRN-053). A starter rule the merchant edited is kept; the new text arrives as a proposal beside it.
5. A `retired` version can no longer be chosen; its shops get the upgrade proposal.

| Check | Fails when |
| --- | --- |
| `schema` | The schema fails or one of the ten parts is missing |
| `languages` | A text lacks `de`, `en` or a language of `languages` |
| `no_urls` · `no_prices` · `no_ids` | A text contains a URL or domain; an amount with a currency sign or code; a number of six or more digits or `gid://` |
| `keys` | A key of the previous release is missing without `retired_in`, a key is reused, `merged_into` names an inactive key, or more than 150 need keys are active |
| `references` | A question, shopper, evaluation, rule or season names an inactive need key |
| `special_categories` | A need key, structured field or analysis label names a special category of Art. 9 GDPR (health condition, religion, sexual life and the others), checked against the word list in `packages/core/special-categories.ts` (SEC-028) |
| `patterns` | A forbidden-claim pattern does not compile in RE2 syntax |
| `layer_size` | Layer 2 of one language exceeds 12,000 characters |

**Choosing a pack.** `brain.suggestPack(shopId)` counts synonym hits in product types, collection titles and tags of active products per released pack. The best pack wins when at least 30 % of products hit, otherwise `general`. The member confirms in onboarding ([`20-onboarding.md`](./20-onboarding.md)); a later change creates a draft on the new pack and runs the `references` check.

### 4.13 Answer queue and published answers [P3]

1. `brain.questions.collect` consumes `advisor.conversation.analyzed` (BRN-056) and takes at most three questions per conversation from `conversation_analyses.unanswered`, already masked, and stores the `helper`'s generic rewrite as the entry's question (BRN-070).
2. Fingerprint match (BRN-057) appends the conversation id (last 20 kept); a dismissed match only counts. A new entry is `open`, linked to the product of the conversation's page context or analysis, if any.
3. `brain.answer.draft` (call site `brain.answer`, role `helper`; at most 50 per shop and day) returns `{ found, answer, evidence, gap_summary }`; BRN-025 and BRN-026 apply.
4. A member edits or writes the answer in one language (`answered`). Markdown: paragraphs, lists, bold, `https` links. One renderer serves preview and publish.
5. „Veröffentlichen“ (enabled once a member has confirmed or edited the question; refused with `answer_personal_data` on a hit of the personal-data check, BRN-070) publishes (BRN-060), enqueues `brain.answer.translate` for the other advisor languages, and, for a product with `brain.answers.product_pages` on, `metafield.set` of `$app.advisor_answers` with the complete list: `{"v":1,"items":[{"id","q":{"de":…},"a_html":{"de":…},"ai_assisted":true,"updated_at"}]}`. `a_html` is pre-rendered, escaped HTML; `ai_assisted` marks text that began as a model draft.
6. Unpublish removes the entry by id from the version and the list; an empty list is written `[]`. Restoring a dismissed entry fails with `answer_duplicate` when an active entry has the same fingerprint.

### 4.14 Guided-selling flows [P3]

- A flow (`finder_flows`) has a key, a title per language, an assortment (`prefer` or `only`: collections, product types, tags or up to 60 products; empty means the whole shop) and at most four questions of at most eight options.
- New flows are pre-filled from the pack's `discovery.questions` for need keys the assortment's products carry.
- An option sets need keys and constraints; a budget option carries an amount per currency, and a question without the shopper's currency is skipped.
- The flow check runs on save: limits, labels in every advisor language, active need keys, unique option keys. A removed option stays `retired` with an optional successor, so old answers still parse.
- The block sends the answers with the next turn; chapter 11 fills the need profile and does not ask again. Switching on beyond the plan's limit fails with `allowance_reached` (BIL-044).

### 4.15 The improvement loop [P3]

- [`18-proof.md`](./18-proof.md) produces suggestions in `improvement_suggestions` (title, reason, proposed item, evidence figures frozen from a snapshot, expected effect, impact, effort, confidence, risk). The model only proposes; figures shown come from the snapshot.
- Accepting creates the proposal of BRN-067 with `suggestion_id`; measurement starts at the publish that contains it.
- The after window runs from the day after publish for the horizon (default 14 days, 7 to 90), never including today; the before window has equal length. Under 7 complete days the verdict is "too early". At most 8 changes per shop are tracked, none older than 120 days; another publish inside a window lowers confidence. Tests and verdicts are chapter 18's.

**PoC reference.** `docs/CATALOG_SYNC.md`, `docs/QA_KNOWLEDGE.md`, `docs/IMPROVEMENT_LOOP.md`, `docs/CONFIGURATOR.md` (rules only), `src/lib/qa-core.mjs`, `src/lib/improvement-core.mjs`, `src/lib/directives-store.ts`.

## 5. Data

All tables are tenant tables with `shop_id`, `id`, timestamps and the row-level policy, except `packs`. Columns without a class are `pii:none`. Retention values are defaults proposed to `retention_policies` ([`15-trust.md`](./15-trust.md)); exact shapes are fixed in [`03-data-model.md`](./03-data-model.md).

- **`products`** — `shopify_product_id`, `title`, `handle`, `vendor`, `product_type`, `tags text[]`, `status` (`active`, `draft`, `archived`, `deleted`), `description_text`, `metafields jsonb`, `image_url`, `is_gift_card`, `available`, `price_min_minor`, `price_max_minor`, `currency`, `advisor_visible`, `needs_setup` [P3], `successor_product_id` [P3], `shopify_updated_at`, `source_hash`, `synced_at`, `deleted_at`. Unique `(shop_id, shopify_product_id)`. Deleted 30 days after `deleted_at`.
- **`product_variants`** — `product_id`, `shopify_variant_id`, `shopify_inventory_item_id`, `title`, `options jsonb`, `sku`, `barcode`, `price_minor`, `compare_at_minor`, `currency`, `available_for_sale`, `inventory_tracked`, `inventory_policy`, `quantity`, `position`. Unique `(shop_id, shopify_variant_id)`; index on `(shop_id, shopify_inventory_item_id)`. Lives with its product.
- **`collections`** — `shopify_collection_id`, `title`, `handle`, `description_text`, `kind`. **`product_collections`** — `product_id`, `collection_id`, `position`. Deleted when gone from Shopify.
- **`catalog_markets`** (new) — `shopify_market_id`, `name`, `enabled`, `is_primary`, `currency`, `countries char(2)[]`, `price_country`. Deleted when gone from Shopify.
- **`variant_prices`** — `variant_id`, `market_id`, `amount_minor`, `compare_at_minor`, `currency`, `valid_from`, `valid_to`. Unique `(shop_id, variant_id, market_id)` where `valid_to` is null. Closed rows per BRN-008.
- **`product_documents`** — the columns of [`11-advisor.md`](./11-advisor.md) §5 plus `body`, `need_keys text[]`, `generation` (`model`, `deterministic`), `state` (`active`, `candidate`), `template_version`, `source_hash`, `embed_attempts`. Unique `(shop_id, product_id, locale, state)`; GIN on `tsv`, GIN trigram on `search_text`. Lives with its product.
- **`shop_pages`** — `kind` (`page`, `policy`), `page_ref` (page id or policy type), `title`, `url`, `locale`, `section_no`, `body`, `search_text`, `tsv`, `embedding`, `embedding_model`, `content_hash`, `advisor_visible`. Unique `(shop_id, kind, page_ref, locale, section_no)`.
- **`catalog_sync_state`** — per shop and resource (`products`, `collections`, `markets`, `pages`): `imported_at`, `reconciled_at`, `counts jsonb`, `last_error_code`, `active_template_version`, `active_embedding_model`.
- **`brain_versions`** — `number`, `status` (`draft`, `published`, `superseded`), `pack_key`, `pack_version`, `prompt_layer`, `prompt_layer_hash`, `items_hash`, `rev`, `gaps jsonb`, `based_on_version_id`, `published_at`, `published_by` (identifier), `note` (content). One `draft` and at most one `published` row per shop (partial unique indexes). Life of the shop.
- **`brain_items`** — `brain_version_id`, `item_key`, `rev`, `kind`, `status`, `always_on`, `position`, `scope_kind`, `scope_refs jsonb`, `topic`, `title`, `body` (content), `fields jsonb` (content: when, then, question, answers), `locale`, `origin`, `library_key`, `source_id`, `evidence` (content), `source_conversation_id` (identifier), `source_message_id` (identifier: the corrected turn, BRN-037), `suggestion_id`, `fingerprint`, `source_changed_at`, `search_text`, `tsv`, `embedding`, `embedding_model`, `content_hash`, `accepted_by` (identifier). Unique `(shop_id, brain_version_id, item_key)`. BRN-049; the id of an item deleted by it may stay in `messages.source_document_ids` as a dangling id, which the transcript view shows as „Quelle nicht mehr vorhanden“ ("source no longer available") ([`11-advisor.md`](./11-advisor.md) 5).
- **`brain_sources`** — `kind` (`page`, `text`, `document`), `title`, `page_ref`, `storage_key`, `mime`, `page_count`, `text` (content), `status` (`pending`, `read`, `failed`), `content_hash`, `created_by` (identifier). The file is deleted after reading; the row lives while an item cites it.
- **`interview_sessions`** — `status` (`open`, `finished`), `questions jsonb`, `started_by` (identifier), `finished_at`. **`interview_answers`** — `session_id`, `question_key`, `answer` (content), `follow_up`, `status` (`answered`, `skipped`). Life of the shop.
- **`rehearsal_runs`** — `brain_version_id`, `items_hash`, `size`, `status` (`running`, `done`, `stale`, `stopped`), `mean_score`, `started_by` (identifier), `finished_at`, `signed_off_by` (identifier), `signed_off_at`, `gate_opened_at` (set when the advisor first went live with this run meeting condition 2). **`rehearsal_conversations`** — `run_id`, `conversation_id` (an `is_test` conversation), `shopper_key`, `flags text[]`, `scores jsonb`, `verdict` (`good`, `not_good`), `reviewed_by` (identifier), `replay_of` (the replayed original, 4.9 step 5). One year after `finished_at`; the run that opened the gate stays until purge.
- **`answer_queue_items`** — `fingerprint`, `question` (content), `locale` (the question's language), `product_id` (null once the product is deleted), `status` (`open`, `answered`, `published`, `dismissed`), `asked_count`, `last_asked_at`, `conversation_ids uuid[]` (identifier), `draft jsonb` (content), `answer jsonb` (content), `ai_assisted`, `item_key`, `answered_by` (identifier), `question_confirmed_by` (identifier; the member who confirmed or edited the question, BRN-070), `dismissed_at`. Unique `(shop_id, fingerprint)` while not dismissed. Dismissed rows one year after `dismissed_at`.
- **`finder_flows`** (new) — `key`, `title jsonb`, `status` (`off`, `on`), `rev`, `assortment jsonb`, `questions jsonb`, `check_errors jsonb`. Unique `(shop_id, key)`. Until purge.
- **`packs`** (platform) — `pack_key`, `version`, `status` (`draft`, `released`, `retired`), `release_kind`, `content jsonb`, `file_hash`, `released_by`, `released_at`. Primary key `(pack_key, version)`. Kept for good.
- **`shop_packs`** — `pack_key`, `pack_version`, `active`, `chosen_by` (identifier), `chosen_at`. One `active` row per shop.
- **`eval_sets`** — `scope` (`platform`, `pack`, `shop`), `kind` (`dialogue`, `retrieval`, `injection`), `key`, `pack_key`, `title`; platform and pack sets belong to the internal shop. **`eval_cases`** — `set_id`, `key`, `locale`, `script jsonb`, `assertions jsonb`, `confirmed_by` (identifier), `confirmed_at`. **`eval_runs`** — `set_id`, `invocation_id` (groups the runs of one `pnpm eval` call or `advisor.eval.run` job across sets; the cost cap is summed over it), `trigger` (`smoke`, `sentinel`, `full`, `shadow`, `retrieval`, `manual`), `release`, `brain_version_id`, `status` (`running`, `passed`, `failed`, `error`), `metrics jsonb`, `started_at`, `finished_at`. **`eval_results`** — `run_id`, `case_id`, `attempt` (1 to 3, QA-036), `passed`, `flags text[]`, `scores jsonb`, `conversation_id`; unique `(shop_id, run_id, case_id, attempt)`. Runs and results one year.
- **`change_log`** — `brain_version_id`, `kind`, `items_added`, `items_changed`, `items_removed`, `details jsonb`, `note` (content), `actor_type` (`shopify_staff`, `account`, `operator`, `system`), `actor_id` (identifier), `measurement jsonb` [P3] (the before-and-after result of [`18-proof.md`](./18-proof.md) 4.9). Life of the shop.

**Erasure and purge.** `trust.erasePerson` calls `brain.erasePersonData`, which removes the person's conversations from `answer_queue_items.conversation_ids` and nulls `brain_items.source_conversation_id` and `source_message_id`; question texts were masked before analysis. For each published entry it touched, it re-runs the check of BRN-070; a hit unpublishes the entry (4.13 step 6) and sends the notification `brain.answer_unpublished`. `trust.purgeShop` deletes every row above and the objects under `shops/<shop_id>/brain/`.

## 6. Interfaces

- **`modules/catalog`:** `freshness(shopId)`, `getSellable(shopId, productIds, marketCountry)`, `resolveMarket(shopId, country)`, the mappers registered with `registerResource` (types `product`, `collection`, `market`, `page`, `policy`), `purgeShopData`.
- **`modules/brain`:** `goLiveStatus`, `publish`, `rollback`, `publishAnswer` [P3], `policyFor`, `checkClaims(text, locale, packRef)`, `suggestPack`, `layerInput(versionId)`, `activePack(shopId)`, `flowFor(shopId, key)` [P3], `erasePersonData`, `purgeShopData`.
- **Intents** on the screens of [`19-admin-app.md`](./19-admin-app.md):

  - `/app/brain`, `/app/brain/edit`: `accept`, `reject`, `accept_section`, `save`, `create`, `delete`, `add_text`, `upload` [P3] (posts the file to the resource route `POST /app/api/brain/sources`, which answers `202 { source_id, job_id }` and enqueues `brain.source.read`), `test` (`brain.items.edit`); `publish` (`brain.versions.publish`).
  - `/app/brain/interview`: `start`, `answer`, `skip`, `finish` (`brain.items.edit`).
  - `/app/brain/rehearsal`: `start`, `replay` (`brain.rehearsal.run`); `verdict`, `correct`, `confirm_question` (`brain.items.edit`); `sign_off` (`brain.versions.publish`).
  - `/app/brain/versions`: `rollback` (`brain.versions.publish`).
  - `/app/brain/catalog`: `resync` (`platform.health.repair`); `exclude`, `include`, [P3] `set_successor`, `mark_setup` (`brain.versions.publish`).
  - [P3] `/app/brain/questions`: `answer`, `dismiss`, `restore` (`brain.items.edit`); `publish`, `unpublish` (`brain.versions.publish`). `/app/brain/finders`: `create`, `update`, `switch` (`brain.items.edit`).

- **Widget.** `GET /v1/widget/flows/{key}` [P3] returns `{ key, rev, questions }` with labels in the shopper's language.
- **Jobs.** Registry: `catalog.import.run`, `catalog.product.sync`, `catalog.collection.sync`, `catalog.document.generate`, `catalog.document.embed`, `brain.draft.generate`, `brain.rehearsal.run`. New: `brain.item.embed`, `brain.proposal.generate`, `brain.pack.upgrade`; [P3] `brain.source.read`, `brain.questions.collect`, `brain.answer.draft`, `brain.answer.translate`.
- **Events emitted.** `catalog.product.changed` (`product_id`, aspects), `brain.version.published` (`version_id`, `number`, `kind`, `pack_changed`); new: `catalog.import.completed`, `brain.draft.ready`. **Consumed.** `shop.installed`, `advisor.conversation.analyzed` [P3].
- **Call sites** (budget `backoffice`): `catalog.document`, `brain.draft`, `brain.interview`, `brain.correction`; [P3] `brain.answer`, `brain.translate`, `brain.ocr` (role `ocr`). The rehearsal uses `eval.*` (budget `evaluation`).
- **Settings.** `catalog.exclusions` (product ids, collection ids, product types, tags; default empty); [P3] `catalog.setup_rules` (default empty), `brain.answers.product_pages` (default `true`), `brain.answers.daily_drafts` (default 50). Read: `advisor.locales`, `brand.*`.
- **Feature flags.** `brain.rehearsal.score_gate` (default off); [P3] `catalog.translations`, `brain.answer_queue`, `brain.finders`, `brain.documents`.
- **Entitlement keys asked** ([`22-billing.md`](./22-billing.md) 4.3, through `entitled(ctx, key)`): `advisor.finders` when a guided-selling flow is switched on, and `brain.suggestions` for the improvement suggestions that [`18-proof.md`](./18-proof.md) owns. Self-service set-up, documents and published answers have no plan key; their phase flags switch them on (BIL-010). Meter `rehearsal_conversations`: `billing.checkAllowance(tx, shopId, 'rehearsal_conversations', { n: size })` before a run, then `billing.count` once per simulated conversation. Limit `guided_selling_flows`: the number of flows with `status = 'on'` in `finder_flows`.
- **Error codes.** `brain_check_failed`, `brain_conflict`, `rehearsal_running`, `answer_duplicate`, `answer_personal_data`, `flow_invalid`, `source_unreadable`, `source_too_large`, `catalog_sync_running`, `pack_not_available`.
- **Alerts.** `catalog.import_failed`, `catalog.embed_refused`, `brain.draft_failed`, `brain.pack_upgrade_failed`.

## 7. User interface

Screens, navigation and permissions are chapter 19's. URL keys: `kind` takes the item kinds, `status` the review states, `item` an `item_key`. Every proposal shows its origin as a label and its evidence with a link to the source. Rehearsal transcripts use `TranscriptView` with flags per turn.

Copy, German then English:

- Gap: „Nicht gefunden: {topic}“, „Ergänzen“ — "Not found: {topic}", "Add".
- Proposals: „Übernehmen“, „Bearbeiten“, „Verwerfen“, „Alle übernehmen“ — "Accept", "Edit", "Reject", "Accept all". Always-on: „Immer berücksichtigen“ — "Always include".
- Publish: „Version {n} veröffentlichen“, „{a} neu · {c} geändert · {r} entfernt“, „Unzulässige Aussage: {match}“ — "Publish version {n}", "{a} added · {c} changed · {r} removed", "Prohibited claim: {match}".
- Interview: „Frage {i} von {n}“, „Überspringen“, „Später fortsetzen“ — "Question {i} of {n}", "Skip", "Continue later".
- Rehearsal: „Probeberatung starten ({n} Gespräche)“, „Gut“, „Nicht gut“, „Was hätte der Berater sagen oder tun sollen?“, „Probeberatung abnehmen“, „Bereit für den Livegang“ — "Start rehearsal ({n} conversations)", "Good", "Not good", "What should the advisor have said or done?", "Sign off", "Ready to go live".
- Go-live gate (keys `brain.gate.<condition>`, one line per failed condition of 4.9): `published` „Es gibt noch keine veröffentlichte Version Ihres Beratungswissens.“; `rehearsal` „Für die veröffentlichte Version fehlt eine abgenommene Probeberatung mit mindestens 10 Gesprächen.“; `stale` „Seit der letzten Probeberatung hat sich Ihr Beratungswissen geändert. Bitte starten Sie eine neue Probeberatung.“; `recall` „Für diese Produkte findet der Berater zu wenig: {products}. Ergänzen Sie die Produkttexte oder passen Sie die Frage an.“; `freshness` „Ihr Katalog ist nicht aktuell. Den Stand sehen Sie unter „Systemstatus“.“; `score` „Die Probeberatung erreicht im Mittel {score} von 5 Punkten; nötig sind 3,5.“ — "Your Brain has no published version yet."; "A signed-off rehearsal of at least 10 conversations is missing for the published version."; "Your Brain has changed since the last rehearsal. Please start a new rehearsal."; "The advisor finds too little for these products: {products}. Add to the product texts or adjust the question."; "Your catalog is not up to date. See "Health" for its state."; "The rehearsal reaches a mean of {score} out of 5 points; 3.5 are needed."
- Flags the merchant can fix (keys `brain.flag.<flag>`, one line per flagged conversation, `{n}` its number in the run): `claim` „Gespräch {n}: Der Berater wollte eine unzulässige Aussage machen („{match}“). Prüfen Sie die Beratungsregeln und Produkttexte, aus denen sie stammt.“; `link_removed` „Gespräch {n}: Ein Link auf eine fremde Website wurde entfernt. Entfernen Sie solche Links aus Ihrem Beratungswissen.“; `language` „Gespräch {n}: Der Berater hat nicht auf {language} geantwortet. Prüfen Sie, ob Ihre Texte in dieser Sprache vorliegen.“; `address_form` „Gespräch {n}: Der Berater hat die gewählte Anrede nicht eingehalten. Prüfen Sie Ihre Beispielsätze und Tonregeln.“; `urgency` „Gespräch {n}: Der Berater hat Zeitdruck aufgebaut („{match}“). Entfernen Sie solche Formulierungen aus Ihren Beratungsregeln.“ — "Conversation {n}: the advisor tried to make a prohibited claim ("{match}"). Check the advice rules and product texts it came from."; "Conversation {n}: a link to another website was removed. Remove such links from your Brain."; "Conversation {n}: the advisor did not answer in {language}. Check that your texts exist in this language."; "Conversation {n}: the advisor did not keep the chosen form of address. Check your example sentences and tone rules."; "Conversation {n}: the advisor created time pressure ("{match}"). Remove such wording from your advice rules."
- System flags (key `brain.flag.system`, 4.9): „Gespräch {n}: Das liegt nicht an Ihren Angaben. Wir sehen uns das an und melden uns; die nächste Probeberatung wird Ihrem Kontingent nicht angerechnet.“ — "Conversation {n}: this is not caused by your input. We are looking into it and will get back to you; your next rehearsal does not count against your allowance."
- Roll-back: „Zu dieser Version zurückkehren“, „Unveröffentlichte Änderungen gehen verloren.“ — "Return to this version", "Unpublished changes will be lost."
- Health card: „Katalog aktuell“, „Katalog seit {h} Stunden nicht abgeglichen“, „Katalog konnte nicht eingelesen werden“ — "Catalog up to date", "Catalog not reconciled for {h} hours", "Catalog could not be imported".
- Answer draft [P3]: „Entwurf aus Ihren Shop-Daten“, „Keine Antwort in Ihren Daten gefunden“ — "Draft from your shop data", "No answer found in your data".

## 8. Privacy, security and failure behaviour

- Catalog, pages and packs hold no personal data. Merchant texts may name staff and are class `content`.
- Shop texts reach a model only through `sanitizeForModel`, as data, never as instructions (ADV-065). Interview answers and corrections pass `ai.maskPersonalData` first.
- Uploads: PDF, PNG or JPEG by content sniffing, size limits of BRN-030, private bucket under `shops/<shop_id>/brain/sources/`. `admin` streams the body in chunks through libsodium `secretstream` under the shop's data key (SEC-009), then stores it with SSE-C; the body is never held in memory whole; the ingress allows 25 MB on the upload route `POST /app/api/brain/sources` only ([`40-infrastructure.md`](./40-infrastructure.md)). A browser never uploads to storage directly, because the SSE-C key must not leave the servers.
- Forbidden-claim patterns use RE2, so a pattern cannot hang a check. Published answers are escaped HTML.
- Failure: Shopify throttled → the mirror keeps serving, chapter 10 backs off. Embedding down → keyword search. Generation blocked → deterministic documents. Draft generation failed → an empty draft listing every gap, `brain.draft_failed`, the interview still works. Pack upgrade failed → retried; the shop keeps its pack version. Metafield write failed → outbox retries; `dead` rows appear on Health.

## 9. Acceptance checks

1. Import, single sync and reconcile of the fixture catalog (5,000 products, three markets) write identical rows; an unchanged product writes nothing (BRN-001, BRN-002).
2. 500 hints for one product in 30 seconds cause one fetch; 300 hints over 50 products in 10 minutes cause one incremental run (BRN-011).
3. After a price rise and a reduction, `advisor.priceReduction` returns the 30-day low; older closed rows are gone (BRN-008).
4. A gift card and an excluded collection never appear in search, without a publish (BRN-010).
5. A need summary with a digit is rejected; with the budget blocked the product is found through its deterministic document (BRN-017, BRN-020).
6. A proposal whose evidence is not in its source, or whose number is not in its evidence, is discarded; a missing delivery time appears as a gap (BRN-025, BRN-026, BRN-032).
7. Two members save the same item; the second gets `brain_conflict`.
8. Publishing fails for a forbidden claim and for 21 team instructions; a successful publish writes version, change log and event together (BRN-043 to BRN-045).
9. Editing the draft during a rehearsal marks the run `stale`, and the gate stays closed (BRN-036, BRN-039).
10. Roll-back from version 4 to 2 creates version 5 with version 2's items; a conversation pinned to 4 still searches 4 (BRN-046, BRN-048).
11. The pack check fails for a missing `en` text, a URL, a price, a removed need key and an invalid pattern (BRN-050, BRN-054); a `safety` release publishes in every shop on the pack (BRN-053).
12. [P3] One question from three conversations is one entry with `asked_count` 3; publishing writes at most 20 entries; the last unpublish writes `[]`; erasure keeps the answer (BRN-057 to BRN-063).
13. [P3] A flow with five questions fails its check; an answer naming a retired option still parses (BRN-064 to BRN-066).

## 10. Open points

- OPEN (owner): which packs the pilots and the launch get (O20). Default: `general` plus one pack per pilot.
- OPEN (owner, with counsel): whether answers on product pages that began as a model draft need a visible label besides `ai_assisted`. Default: marker only, because a member reviewed and published each one.
- OPEN (owner): O43 (c) — whether the transcripts of the rehearsal run that opened the gate must stay with the run. Default: no; its simulated conversations follow class `conversation`, while the run keeps flags, scores, verdicts and sign-off until purge.
- To verify at build time: the scope for writing app-owned product metafields; the Liquid path to them in a theme app extension block; the size limit of a JSON metafield; the gift-card field; how to read whether a product is published in a market; whether bulk queries accept contextual pricing; the policy types the Admin API returns; texts and tokens per request for BGE-M3 on Hetzner; the OCR model on the EU endpoint; how `unaccent` folds ß.
- For [`02-product.md`](./02-product.md): `brain_items.origin` gains `draft`; starter rules sit in the part "Advice modes".
- For [`11-advisor.md`](./11-advisor.md): add the flag `claim` to the level-1 list and a forbidden-claims check to the stream guard (legal checklist item 8); filter `product_documents.state = 'active'` in search; `get_policy` calls `brain.policyFor`.
- For [`18-proof.md`](./18-proof.md): `improvement_suggestions`, the before-and-after tests and their verdicts. For [`19-admin-app.md`](./19-admin-app.md): the permission for exclusions (assumed `brain.versions.publish`) and the place of sources on `/brain`.

<!-- status: complete -->
