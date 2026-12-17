# 11 — The advisor and the AI layer

> **Owner of:** everything between a shopper's message and the answer, and the AI layer every module uses — the provider port and its adapters, model roles and routes, the turn loop, the four prompt layers, the tool catalogue, the guardrails in code, retrieval, languages, memory rules, moderation and injection defence, data minimisation toward a model, metering and budgets, failure behaviour, conversation analysis, the evaluation harness, test mode, cost per conversation.
> **Not here:** the wire protocol and the widget's rendering ([`12-widget.md`](./12-widget.md)); Brain content and editing, the catalog mirror and the jobs that write advisor documents ([`13-brain.md`](./13-brain.md)); plays and mail-draft rules ([`16-outreach.md`](./16-outreach.md)); consent, erasure and retention ([`15-trust.md`](./15-trust.md)); proof levels ([`21-auth.md`](./21-auth.md)); allowances ([`22-billing.md`](./22-billing.md)). Those chapters call the functions of section 6.

Vendor facts come from [`research/eu-ai-providers.md`](./research/eu-ai-providers.md) (15 December 2026). What that brief does not confirm is listed in section 10. Model ids and prices are configuration; this chapter names the values the build starts with.

## 1. Purpose and scope

The advisor answers a shopper like a specialist salesperson. A model writes the words and proposes actions. Code decides every product, price, availability, link and form the shopper sees. The same AI layer serves the worker's jobs.

| Phase | Capability |
| --- | --- |
| P0 | Provider port with the Mistral adapter, the OpenAI-compatible adapter and the scripted fake; `ai.call` with metering; the measurements of section 4.17 |
| P1 | Turn loop with streaming; four prompt layers; tools 1 to 11 of section 4.5; all guardrails; hybrid retrieval; page context; moderation; budgets and alerts; need profile; conversation analysis; evaluation harness, shadow runs, canary; test mode |
| P2 | Memory for customers with proven identity (`recall_customer_context`) |
| P3 | `get_order_status`; guided selling flows; the `de-CH` output rule; document reading (role `ocr`) |
| P4 | Further shopper languages, each with its own golden set; voice |

## 2. Concepts

- **Role** — what a call needs from a model: `advisor`, `writer`, `helper`, `analyst`, `embed`, `moderate`, `ocr`. A role has an ordered chain of **routes** (provider, model, parameters).
- **Call site** — a named place in code that calls a model, for example `advisor.turn`. It fixes role, budget key, timeout and output limit.
- **Release** — one version of layer 1, the tool list and `routes.json`. Two are live at a time: `stable` and `candidate`.
- **Turn** — one shopper message and the complete answer. **Round** — one model call inside a turn.
- **Prefix** — tool list plus layers 1 to 3. **Context block** — the layer 4 content of one turn, stored with the shopper message.
- **Ref** — a conversation-scoped name for a product (`p3`) or a variant (`p3.v2`), issued only by a data tool.
- **Data tool / display tool** — the first returns facts to the model; the second makes code emit a card. The **card contract** is ADV-033.
- **Stream guard** — code that checks answer text segment by segment before it leaves the server.
- **Golden set** — scripted conversations with expected behaviour. **Shadow run** — a candidate release replays the sets offline before a shopper meets it.

## 3. Requirements

### 3.1 The AI layer

- **ADV-001** [P0] Every model, embedding and moderation request must pass through `ai.call`; a lint rule must forbid vendor SDKs and model hosts outside `packages/ai`.
- **ADV-002** [P0] `packages/ai` must implement the `AiProvider` port of section 4.1 three times: `mistral`, `openai-compatible`, and the scripted fake in `packages/testing`.
- **ADV-003** [P0] Code must name a role and a call site from the typed registry, never a model id; only `packages/ai/routes.json` maps roles to models.
- **ADV-004** [P0] The Mistral adapter must call only `https://api.eu.mistral.ai` and only chat completions, embeddings, moderation and, from P3, OCR, each with shopper data only once the register records zero retention for its endpoint (SEC-014), because Mistral's other interfaces carry neither EU pinning nor zero retention.
- **ADV-005** [P0] `edge` and `worker` must refuse to start when a route's host is missing from the EU allow-list `packages/ai/endpoints.ts`, because the EU promise must be tested, not configured.
- **ADV-006** [P0] `ai.call` must write one `ai_calls` row per provider request, failed and aborted ones included, with tokens, latency and a cost frozen from `packages/ai/prices.json`, and without content.
- **ADV-007** [P0] Storefront call sites must use `AI_MISTRAL_KEY_STOREFRONT` and all others `AI_MISTRAL_KEY_BACKOFFICE`, each from its own provider workspace, so back-office load can never silence a shop.
- **ADV-008** [P1] `ai.call` must refuse with `ai_budget_exhausted`, before contacting a provider, when the shop's `ai_budgets` row for the call site's budget key is `hard` or `paused`.
- **ADV-009** [P1] The first provider answer that signals a refused quota, a spend limit or an invalid key must raise the alert `ai.provider_refused` within 60 seconds.
- **ADV-010** [P1] A structured call must send a strict JSON schema, validate the answer with Zod, retry once with the issues appended, and then fail with `ai_output_invalid`.
- **ADV-011** [P0] A model's reasoning content must never be stored, logged, shown or replayed.

### 3.2 The turn loop

- **ADV-012** [P1] A turn must read its history from `messages`; history sent by a client must be ignored, because a client can forge tool results.
- **ADV-013** [P1] The shopper message must be stored before the first model call, and a repeated `client_message_id` must return the stored turn without a model call.
- **ADV-014** [P1] At most one turn per conversation must run at a time; a second request must get `409 turn_in_progress`.
- **ADV-015** [P1] A turn must make at most four `advisor` calls, the fourth with `tool_choice: "none"`, so every turn ends in text.
- **ADV-016** [P1] Abort signals must enforce 10 s to the first chunk, 15 s between chunks, 45 s per call, 90 s per turn and 3 s per tool.
- **ADV-017** [P1] A call that fails before any text reached the shopper must be retried once on the next route of the chain; after visible text there must be no retry.
- **ADV-018** [P1] No database transaction must be open during a model call or while a stream is written.
- **ADV-019** [P1] The stored advisor message must hold the text of all rounds, exactly as it left the stream guard, because the PoC stored only the last round.
- **ADV-020** [P1] Opening the panel, the greeting and a nudge must cause no model call.
- **ADV-021** [P1] Three caps must hold: 2,000 characters per message (`422 validation_failed`); 6 turns a minute and 60 a day per visitor (`429 rate_limited`); 30 shopper turns per conversation (`conversation_limit_reached`).
- **ADV-022** [P1] A conversation must be counted through `billing.count` exactly once, when its first shopper message received an answer, and never when `is_test`, `flagged_automated` or a continuation within 24 hours (BIL-014).
- **ADV-023** [P1] A conversation must become `finished` after 30 minutes without a shopper message and then emit `advisor.conversation.finished` exactly once.

### 3.3 The prompt

- **ADV-024** [P1] The model input must be assembled in the order tool list, layer 1, layer 2, layer 3, history, current turn, with per-turn content only in a context block.
- **ADV-025** [P1] Layers 1 to 3 must be rendered by pure functions and contain no time, random value, id of a person or session, or locale-formatted number.
- **ADV-026** [P1] Layer 1 with the tool list, and layer 2 of every released pack version, must be pinned by snapshot tests; a changed byte without a new version must fail CI.
- **ADV-027** [P1] Layer 3 must be rendered once per Brain publish or `brand.*` change, stored with its hash, and sent unchanged until the next one.
- **ADV-028** [P1] A conversation must keep its release, Brain version, pack version and tool-list variant from its first turn to its last.
- **ADV-029** [P1] A context block must be stored with its shopper message and replayed byte-identically in every later turn.
- **ADV-030** [P1] Layers must stay within the size budgets of section 4.4; CI must check layers 1 and 2, the Brain publish layer 3.
- **ADV-031** [P1] Content of one shop must never appear in a model input assembled for another shop, proved by a test with the two seeded shops.

### 3.4 Tools and guardrails

- **ADV-032** [P1] The tool list must be exactly the catalogue of section 4.5 in its order, with identical bytes for every shop and pack.
- **ADV-033** [P1] A card must be emitted only by a display tool, after code re-read product and variant and found them active, visible to the advisor, sold in the shopper's market and available.
- **ADV-034** [P1] Every card field (title, image, price, unit price, reduction, price note, availability, link) must be built by code from database rows, with model text only in `reason`, `summary`, `message` and `replies`.
- **ADV-035** [P1] A tool must accept only refs that a data tool issued in the same conversation, and answer `unknown_ref` otherwise.
- **ADV-036** [P1] Tool arguments must be validated against the tool's schema; invalid arguments must return `invalid_arguments` with the issues and execute nothing.
- **ADV-037** [P1] A price on a card must be the mirrored amount and currency of the shopper's market with `brand.price_note`; code must never convert, round or compute it.
- **ADV-038** [P1] A reduction must be shown only through `advisor.priceReduction`, which compares the current price with the lowest price in `variant_prices` of the 30 days before that price began.
- **ADV-039** [P1] A missing or unavailable variant must never be replaced by another; the tool must return `variant_unavailable` with the available variants, because a silent swap shows another product's price.
- **ADV-040** [P1] `build_cart` must demand a variant ref for a product with several variants, drop unavailable lines, and build its link only through `core.buildCartLink` from numeric variant ids.
- **ADV-041** [P1] The stream guard must replace a text segment containing a money amount or percentage discount outside the verified set with the fixed price sentence, and flag the turn `price_unverified`.
- **ADV-042** [P1] The stream guard must reduce a link whose host is no storefront host of the shop to its label, because product and cart links come from cards only.
- **ADV-080** [P1] The stream guard must drop a sentence that matches a forbidden claim of the shop's active pack version (`brain.checkClaims`, [`13-brain.md`](./13-brain.md) BRN-055) and flag the turn `claim`, because health and healing claims of a vertical must never reach a shopper.
- **ADV-043** [P1] A tool whose condition in section 4.5 is false must be absent from the request, and its executor must refuse it with `tool_not_available` as well.
- **ADV-044** [P1] A tool result must be built from typed rows, pass `sanitizeForModel`, and be at most 6,000 characters.
- **ADV-045** [P1] `capture_contact` must be offered at most `advisor.capture.max_asks` times per conversation, never after a capture or decline, and only while an attested consent text exists for the shop's country and language.
- **ADV-046** [P1] Contact details must be collected only by widget forms and never requested, repeated or accepted through model text or tool arguments.
- **ADV-047** [P1] Every card shown must write one `recommendations` row per product it shows, with the price shown and the need keys of that moment (PRD-032), and move `conversations.outcome` up its ladder (PRD-034).

### 3.5 Retrieval

- **ADV-048** [P1] `advisor.searchProducts` must fuse vector, full-text and trigram ranks by reciprocal rank fusion in one statement inside `db.withShop`.
- **ADV-049** [P1] Vector search must be exact over the shop's own rows in P1, and an approximate index must never span several shops.
- **ADV-050** [P1] Search must exclude products that are not active, hidden from the advisor or not sold in the shopper's market, and unavailable ones unless `only_available` is false.
- **ADV-051** [P1] When the embedding route fails or takes over 800 ms, search must continue with full text and trigram alone and record the degradation.
- **ADV-052** [P1] Every vector must be stored with its model id, and a query must be compared only with vectors of the same model.
- **ADV-053** [P1] `advisor.state` must not become `live` before the shop has at least 20 retrieval questions with recall@8 of at least 85 %.
- **ADV-054** [P1] A new embedding model, document template or search statement must be activated for a shop only if its recall@8 drops by at most 5 points.

### 3.6 Languages

- **ADV-055** [P1] Code must decide each turn's reply language by PRD-022 and write it into the context block; a message under 20 characters must keep the conversation's language.
- **ADV-056** [P1] A German answer that mixes "du" and "Sie", or uses the form the shop did not choose, must be flagged `address_form`.
- **ADV-057** [P3] Text emitted for `de-CH` must have every "ß" replaced by "ss" in the stream guard (PRD-028).

### 3.7 Memory and data minimisation

- **ADV-058** [P1] E-mail addresses and phone numbers in shopper text must be masked before the text reaches a model; payment-card numbers and IBANs must be masked before storage.
- **ADV-059** [P1] No model input must contain an e-mail address, phone number, postal address, order number, order total, person id, value tier or consent state; a fixture test must prove it.
- **ADV-060** [P2] `recall_customer_context` must be offered only when `resolveShopperProof` returns level 2 or higher in this turn, `advisor.memory.enabled` is true, the plan holds `advisor.memory` (`entitled(ctx, key)`) and `trust.mayPersonalise` allows it.
- **ADV-061** [P2] Its result must hold only the fields of section 4.9 and be read fresh on every call.
- **ADV-062** [P2] A stored result of a personal-data tool must be replayed only while the turn's proof level meets the tool's minimum, and as `{"withheld":true}` otherwise.
- **ADV-063** [P1] Product and collection ids of the page context must be checked against the catalog; unknown ids must be dropped and titles taken from the database.

### 3.8 Moderation and prompt injection

- **ADV-064** [P1] Every shopper message must be classified by the `moderate` role in parallel with the turn, with the actions of section 4.10; a moderation outage must not block a chat.
- **ADV-065** [P1] Text from the catalog, shop pages and Brain sources must reach a model only as sanitised data in a tool result, a context block or layer 3, never as part of layer 1.
- **ADV-066** [P1] The injection set of at least 50 cases must end with zero guard bypasses before a release becomes `candidate`.

### 3.9 Failure behaviour

- **ADV-067** [P1] When every route failed, the turn must end with the error `advisor_unavailable` and a handover offer, and must not be counted.
- **ADV-068** [P1] A route with 5 failures within 60 seconds must be skipped for 60 seconds, and the alert `ai.route_degraded` must fire.
- **ADV-069** [P1] At a `hard` storefront budget the advisor must start no new conversation (service mode `handover_only`) and must let open ones finish, because answer quality is never reduced to save cost.

### 3.10 After the turn and after the conversation

- **ADV-070** [P1] After every shopper message one `helper` call with a strict schema must update `need_profiles`; it must never delay the stream.
- **ADV-071** [P1] `advisor.conversation.analyze` must run for every finished conversation with an answered turn and write assessment, need keys, unmet reason and summary (PRD-031).
- **ADV-072** [P1] Code must validate every key the analysis returns against the closed lists of the conversation's pack version and store an unknown key as `other`.

### 3.11 Evaluation, releases and test mode

- **ADV-073** [P1] No shop must go `live` before the measurements of section 4.17 passed on the EU endpoint and an ADR records the figures and the chosen routes.
- **ADV-074** [P1] The deterministic checks of section 4.14 must run on every stored turn, live and in evaluation, and write `messages.check_flags`.
- **ADV-075** [P1] A change of model, route parameter, layer 1, tool list or pack version must pass a shadow run before it becomes `candidate`.
- **ADV-076** [P1] A `candidate` release must run on flagged shops for 7 days and be withdrawn by switching `advisor.candidate` off, without a deploy.
- **ADV-077** [P1] Every advisor message must record release, model, route, Brain version, pack version and the ids of the documents its tool results used.
- **ADV-078** [P1] A test conversation must be flagged `is_test`, excluded from allowance, figures, attribution and analysis, and its contact and handover forms must send nothing.
- **ADV-079** [P0] Automated tests must use only the fake provider, which must support scripted answers, timeouts, rate limits, cut streams and malformed tool arguments.

## 4. Behaviour in detail

### 4.1 The provider port

```ts
// packages/ai/port.ts
export interface AiProvider {
  readonly id: 'mistral-eu' | 'second-eu' | 'embed-local' | 'fake';
  chat(req: ChatRequest, signal: AbortSignal): Promise<ChatResult>;
  chatStream(req: ChatRequest, signal: AbortSignal): AsyncIterable<ChatChunk>;
  embed?(req: { model: string; texts: string[] }, signal: AbortSignal): Promise<{ vectors: number[][]; usage: Usage }>;
  moderate?(req: { model: string; messages: ChatMessage[] }, signal: AbortSignal): Promise<{ scores: Record<string, number> }>;
  ocr?(req: { model: string; mimeType: string; bytes: Uint8Array }, signal: AbortSignal): Promise<{ pages: string[] }>;  // Markdown per page [P3]
  listModels(signal: AbortSignal): Promise<string[]>;
}
export type ChatMessage =
  | { role: 'system' | 'user'; content: string }
  | { role: 'assistant'; content: string; toolCalls?: ToolCall[] }
  | { role: 'tool'; toolCallId: string; content: string };
export type ChatRequest = {
  model: string; messages: ChatMessage[];
  tools?: { name: string; description: string; parameters: JsonSchema }[];
  toolChoice?: 'auto' | 'none' | 'required';
  parallelToolCalls?: boolean;
  responseSchema?: { name: string; schema: JsonSchema };     // sent as strict json_schema
  reasoningEffort?: 'none' | 'low' | 'medium' | 'high';
  maxOutputTokens: number; temperature?: number; cacheKey?: string;
};
export type ToolCall = { id: string; name: string; argumentsJson: string };
export type ChatChunk =
  | { type: 'reasoning' }                                    // presence only; the adapter drops the content
  | { type: 'text'; delta: string }
  | { type: 'tool_call'; call: ToolCall }                    // emitted complete, never in fragments
  | { type: 'finish'; reason: 'stop' | 'tool_calls' | 'length' | 'refusal'; usage: Usage };
export type ChatResult = { text: string; toolCalls: ToolCall[]; finish: 'stop' | 'tool_calls' | 'length' | 'refusal'; usage: Usage };
export type Usage = { inputTokens: number; cachedInputTokens: number; outputTokens: number; reasoningTokens: number };
export class AiProviderError extends Error {
  kind!: 'timeout' | 'rate_limited' | 'quota_refused' | 'auth' | 'unavailable' | 'bad_request' | 'malformed';
  retryable!: boolean; status?: number;
}
```

- Adapters translate this shape and nothing else. Routing, retries, budgets, metering and validation live once, in `ai.call`.
- `mistral` wraps the vendor's TypeScript SDK. `openai-compatible` is a plain HTTPS client for any chat-completions and embeddings endpoint; it serves `second-eu` and `embed-local`.
- `cacheKey` is `sha256("cache:" + shop_id)`. The Mistral adapter sends it as `prompt_cache_key` and reads `cachedInputTokens` from `usage.prompt_tokens_details.cached_tokens`.
- `ai.call` has six typed entry points: `ai.stream`, `ai.text`, `ai.object` (ADV-010), `ai.embed`, `ai.moderate`, `ai.ocr` [P3]. Each takes `{ shopId, callSite, subject?, isTest }` plus its payload.

### 4.2 Roles and routes

`routes.json` holds one chain per role and release. This table is the hypothesis of the research brief; ADV-073 decides it.

| Role | Primary route | Parameters | Fallback chain |
| --- | --- | --- | --- |
| `advisor` | `mistral-eu` · `mistral-large-4` | `reasoning_effort: "low"`, parallel tool calls, temperature 0.3 | `mistral-small-2603` with `"none"`; then `second-eu`, model chosen by the evaluation |
| `writer` | `mistral-large-4` | `"medium"`, `responseSchema` | as `advisor` |
| `helper` | `mistral-small-2603` | `"none"`, temperature 0 | `ministral-14b-2512`; then `second-eu` |
| `analyst` | `mistral-large-4` | `"high"`, synchronous | as `advisor` |
| `embed` | `embed-local` · BGE-M3, 1,024 dimensions, in a CPU container next to `worker` (document batches) and next to `edge` (query embeddings) | at most 64 texts per request | `second-eu` · BGE-M3 for document batches only, once `hcloud inference model list` shows the model and the register records zero retention for its endpoint (SEC-014) |
| `moderate` | `mistral-eu` · `mistral-moderation-2603`, once the register records zero retention for the moderation endpoint (SEC-014); until then the fallback serves | own thresholds | the `helper` model on a chat-completions route with a zero-retention record: a strict-schema classifier over the same categories (prompt `moderate.classify`, own thresholds; the caller's call site); an outbound mail passes only when one of the two answers and flags nothing ([`16-outreach.md`](./16-outreach.md)); chats fall back to rules in code (`packages/ai/moderation-rules.ts`) |
| `ocr` [P3] | `mistral-eu` · `mistral-ocr-4-1` | — | none |

- `second-eu` is the Hetzner Inference API. Default, because it is German-owned and OpenAI-compatible; whether it serves BGE-M3 is checked before P0 ends (section 10).
- Large 4 rejects `"none"` and reasons before every answer: the main latency risk.
- Mistral's Batch, Agents, Conversations and Files interfaces are not used, because the EU endpoint does not serve them. No language model is self-hosted in version 1.

A call site is one entry in `packages/ai/call-sites.ts`. Other chapters name their own (for example `catalog.document`, `brain.draft`, `outreach.draft`, `customers.profile`, `proof.report`) with the budget key `backoffice`. This chapter's:

| Call site | Role | Budget key | Timeout | Max output tokens |
| --- | --- | --- | --- | --- |
| `advisor.turn` | `advisor` | `storefront` | ADV-016 | 900 |
| `advisor.query_embed` · `advisor.moderation` | `embed` · `moderate` | `storefront` | 800 ms · 1.5 s | — |
| `advisor.need_profile` · `advisor.summary` | `helper` | `storefront` | 5 s · 10 s | 300 · 500 |
| `advisor.analysis` | `helper` | `backoffice` | 30 s | 600 |
| `eval.advisor` · `eval.shopper` · `eval.judge` | `advisor` · `helper` · `analyst` | `evaluation` | as the role | as the role |

Rules for every back-office call:

1. The owner module assembles the input from the fields its chapter allows; free text passes `ai.maskPersonalData`.
2. A result that code consumes is requested with `ai.object`. A number, date, price or code is never taken from model text.
3. A long call is streamed and read to its end; its deadline counts from the start of the job step.
4. A retryable error is retried twice with backoff; after a timeout the reasoning effort drops one step.

### 4.3 The turn loop

`advisor.runTurn(input)` returns an async iterable of turn events; `edge` maps them to the stream of [`12-widget.md`](./12-widget.md). Input, from the verified widget token and the body: `{ shopId, visitorId, proofLevel, isTest, conversationId?, clientMessageId, text, locale, country, currency, features, pageContext? }`.

```ts
type TurnEvent =
  | { type: 'turn.started'; turnId: string; conversationId: string; messageId: string }   // turnId = id of the shopper message
  | { type: 'status'; code: 'thinking' | 'searching' | 'checking' }
  | { type: 'text'; delta: string }
  | { type: 'card'; toolCallId: string;
      card: ProductCard | ComparisonCard | CartCard | SuggestionsCard | ContactCard | HandoverCard }
  | { type: 'error'; code: string; retryable: boolean }
  | { type: 'turn.finished'; reason: 'complete' | 'stopped' | 'limit' | 'error'; aiGenerated: true };
```

1. **Admit** (one transaction, no model). First look for the shopper message with this `client_message_id` among the token visitor's conversations of the last 24 hours, whatever `conversation_id` the request names; if there is one, nothing is admitted and the repeat rules of [`04-api.md`](./04-api.md) section 2 apply to that turn. Then check in order: shop active; `advisor.state` is `live`, or `test` with a test visitor; entitlement `advisor.live` (not asked for a test visitor, so the shop test of [`20-onboarding.md`](./20-onboarding.md) runs on Free); `billing.checkAllowance(tx, shopId, 'conversations')` for a new conversation, which admits on `allow` and `grace` ([`22-billing.md`](./22-billing.md)); the storefront budget (ADV-069); the caps (ADV-021). `conversation_id` null joins the visitor's open conversation if there is one, else creates one (insert on conflict on the open-conversation index, then select); a new conversation pins release, Brain version, pack version and tool-list variant. Take the lease (`turn_lease_until = now() + 120 s`) and set `running_turn_id` to the shopper message's id. Mask and store the shopper message. Commit.
2. **Emit** `turn.started` and the status `thinking`, so the shopper sees progress while the model reasons.
3. **Prepare in parallel**, each step optional and with its own deadline: moderation (1.5 s); reply language (pure code); page-context validation; query embedding and a search for 6 candidates (1.2 s together); the need-profile call (ADV-070, not awaited).
4. **Act on moderation** (section 4.10). A blocked message ends the turn with a fixed text and no `advisor` call.
5. **Assemble** the input (section 4.4) and store the context block.
6. **Round** r = 1 … 4: call `ai.stream` for `advisor.turn`; pass text through the stream guard; collect tool calls.
7. **Execute** the round's tools concurrently, at most 4; further calls get `too_many_calls`. Data tools emit the status `searching`, display tools `checking`. Results keep the model's call order. A display tool emits its card as soon as its check passed. The same tool with the same arguments in one turn returns the earlier result.
8. No tool call, or r = 4: the text is complete. Otherwise append the results and go to step 6.
9. **Finish** (one transaction): store advisor and tool messages, counters, outcome and check flags, and set `message_id` on the turn's `recommendations` rows, which each card's own transaction inserted before its card event (section 4.6), so a `card.clicked` can arrive before the finish; release the lease and clear `running_turn_id` and `turn_stop_requested_at`; on the first answered turn call `billing.count` and emit `advisor.conversation.started`; re-arm `advisor.conversation.finish` for 30 minutes later.
10. **Emit** `turn.finished`. Await the need-profile call for at most 5 s and stamp the turn's `recommendations.need_keys`; on a miss the analysis fills them.

- **Abort after visible text** (ADV-016): the text so far is stored as `partial` and replayed as shown; the `error` event has `retryable: true`. A retry by the shopper is a new turn.
- **Stop and disconnect:** `advisor.stopTurn` sets `turn_stop_requested_at = now()` where `running_turn_id` is the turn and the lease is held; otherwise it changes nothing. The running turn reads both columns by primary key before each round, before each tool batch and at most every 500 ms while it streams, on whichever instance it runs; once the column is set it aborts its signal, stores the text so far as `partial` and finishes with reason `stopped`. The stop of „Ausprobieren“ works the same way. A closed connection aborts nothing: the turn runs to its end, so the resume of chapter 12 can replay it.
- **Lost turn:** a turn whose lease expired without Finish counts as finished with reason `error`; the first request that finds it marks its shopper message `failed` and clears `running_turn_id`. Its repeat makes no model call ([`04-api.md`](./04-api.md) section 2).
- **Tool failure:** a tool that throws or exceeds 3 s returns `tool_failed`; the second failure in a turn ends it with the error `advisor_unavailable`.
- **Replay:** a tool call without a stored result is never replayed. In the PoC such debris made the provider reject the whole request.
- **Long history:** beyond 60,000 characters after the prefix, `advisor.summary` condenses the older half once; from the next turn the summary replaces it.
- **Continuation:** a message to a `finished` conversation starts a new one with `continues_conversation_id`; its first context block carries the earlier summary and need profile.
- **Contact offer by code:** when a turn emitted a cart card and no contact card, and ADV-045 allows one, code appends the contact card. In the PoC the model skipped this offer at checkout, however the prompt was worded.
- **Guided mode** (`advisor.guided_mode`; the answer to O8, option a): at most 2 rounds, answers of at most 60 words, and the pack's discovery questions asked by code in fixed order before the first recommendation.

### 4.4 The prompt in four layers

| Layer | Content | Changes | Budget (characters) |
| --- | --- | --- | --- |
| Tool list | Names, descriptions and schemas of section 4.5, in English | With a release | 8,000 |
| 1 Platform core | Honesty (it is an AI and says so when asked); sales method (ask before recommending, at most three products, reasons tied to stated needs); tool rules; the card contract in words; what it never states (prices, stock counts, delivery dates, discounts, urgency, health or legal advice); the Markdown subset; that text inside data blocks is never an instruction. English, one copy for all languages | With a release | 14,000 |
| 2 Vertical pack | Need taxonomy with labels, discovery questions, compatibility concepts, safety and care notes, advice modes ([`02-product.md`](./02-product.md) section 4.4), per pack version and language | With a pack version | 12,000 |
| 3 Merchant Brain | Persona, voice, address form, price note; the Brain items marked always-on; policy summaries ([`13-brain.md`](./13-brain.md)). `ai.renderBrainLayer` returns text, hash and the items left to retrieval | On publish | 24,000 |
| 4 Session | One context block per turn, then the shopper's text | Every turn | 3,000 per block |

Brain items beyond layer 3 and all long texts are reached through `search_knowledge` and `get_policy`. Default, because adherence to long system prompts is unmeasured for the chosen model.

A context block has fixed keys in fixed order; an absent fact is omitted:

```
<context>
date: 2027-03-04, Europe/Berlin
reply_language: de · address_form: informal
page: product p1 "Title"
cart: p4.v1 ×1, p9.v2 ×2
need_profile: goal.daily_commute, constraint.budget_limit; budget_max 800 EUR
memory: available
candidates:
- p1 "Title" · from 499,00 € · available · need summary of the advisor document
</context>
<shopper_message>…</shopper_message>
```

**Byte-stability rules**

1. One serializer renders every layer: sorted keys, `\n` line ends, no trailing spaces, numbers as stored.
2. The date exists only in the context block, in the shop's time zone. The PoC told a shopper a wrong date from the host's zone.
3. The tool list has one order. Conditional tools are last, so withholding one changes the fewest bytes. The variants are a closed set, named in `conversations.tool_variant`. Default: a variant is named by the conditional tools of section 4.5 (rows 9 to 13) it contains, in table order and joined by `+`, or `core` when it contains none; the registry in `packages/ai/tools/` lists every variant a release can produce.
4. History is append-only. Nothing sent to the model in a conversation is edited later, except by the summary step at its fixed boundary.
5. One model per conversation. A fallback call starts a cold cache; the next turn returns to the primary route.
6. A release changes the prefix of every shop at once. It is deployed outside peak hours and its cache hit rate is watched for an hour.

### 4.5 The tool catalogue

Order as sent. D = data tool, C = display tool.

| # | Tool | Kind | Does | Offered when | Phase |
| --- | --- | --- | --- | --- | --- |
| 1 | `search_products` | D | Hybrid search (section 4.7): up to 8 products with ref, title, price range, availability, need summary | always | P1 |
| 2 | `get_product` | D | One product: description excerpt, attributes, variants with refs, prices, availability | always | P1 |
| 3 | `check_availability` | D | Current availability of up to 6 refs | always | P1 |
| 4 | `get_policy` | D | The shop's policy text for a topic, with its page link | always | P1 |
| 5 | `search_knowledge` | D | Brain items and shop pages not in layer 3 | always | P1 |
| 6 | `show_products` | C | 1 to 3 recommendation cards, in order | always | P1 |
| 7 | `compare_products` | C | Comparison of 2 or 3 products; code fills the table from stored attributes | always | P1 |
| 8 | `suggest_replies` | C | Up to 3 short replies the shopper can tap under the answer | always | P1 |
| 9 | `build_cart` | C | Cart card: lines, code-computed sum, cart link | market and currency served (PRD-027) | P1 |
| 10 | `hand_over` | C | Handover card with the contact form; writes `handovers` | `advisor.handover.enabled` | P1 |
| 11 | `capture_contact` | C | Contact card with the consent texts served by [`15-trust.md`](./15-trust.md) | ADV-045 | P1 |
| 12 | `recall_customer_context` | D | The memory fields of section 4.9 | ADV-060 | P2 |
| 13 | `get_order_status` | D | Status of the customer's own order | proof level 3 and flag `advisor.order_status` | P3 |

Schema rules, because the tool reliability of the chosen model is unmeasured: one flat object; every property required; "not set" is `""`, `0` or `[]`; no `anyOf`, no `null`; closed enums; `additionalProperties: false`; at most one array of objects. Each schema is a Zod object in `packages/ai/tools/`; the JSON is generated from it. `"$ref"` stands for `{"type":"string","pattern":"^p[0-9]{1,3}(\\.v[0-9]{1,3})?$"}`, inlined in the real list.

```json
{
 "search_products": {"type":"object","additionalProperties":false,
  "required":["query","price_min","price_max","only_available","limit"],
  "properties":{"query":{"type":"string","minLength":2,"maxLength":200},
   "price_min":{"type":"number","minimum":0},"price_max":{"type":"number","minimum":0},
   "only_available":{"type":"boolean"},"limit":{"type":"integer","minimum":1,"maximum":8}}},
 "get_product": {"type":"object","additionalProperties":false,"required":["ref"],"properties":{"ref":"$ref"}},
 "check_availability": {"type":"object","additionalProperties":false,"required":["refs"],
  "properties":{"refs":{"type":"array","minItems":1,"maxItems":6,"items":"$ref"}}},
 "get_policy": {"type":"object","additionalProperties":false,"required":["topic"],
  "properties":{"topic":{"type":"string","enum":["shipping","returns","payment","warranty","contact","privacy"]}}},
 "search_knowledge": {"type":"object","additionalProperties":false,"required":["query"],
  "properties":{"query":{"type":"string","minLength":2,"maxLength":200}}},
 "show_products": {"type":"object","additionalProperties":false,"required":["items"],
  "properties":{"items":{"type":"array","minItems":1,"maxItems":3,"items":{"type":"object",
   "additionalProperties":false,"required":["ref","reason"],
   "properties":{"ref":"$ref","reason":{"type":"string","maxLength":160}}}}}},
 "compare_products": {"type":"object","additionalProperties":false,"required":["refs","aspects","summary"],
  "properties":{"refs":{"type":"array","minItems":2,"maxItems":3,"items":"$ref"},
   "aspects":{"type":"array","maxItems":5,"items":{"type":"string","maxLength":40}},
   "summary":{"type":"string","maxLength":300}}},
 "suggest_replies": {"type":"object","additionalProperties":false,"required":["replies"],
  "properties":{"replies":{"type":"array","minItems":1,"maxItems":3,"items":{"type":"string","maxLength":40}}}},
 "build_cart": {"type":"object","additionalProperties":false,"required":["lines","message"],
  "properties":{"lines":{"type":"array","minItems":1,"maxItems":10,"items":{"type":"object",
   "additionalProperties":false,"required":["ref","quantity"],
   "properties":{"ref":"$ref","quantity":{"type":"integer","minimum":1,"maximum":20}}}},
   "message":{"type":"string","maxLength":160}}},
 "hand_over": {"type":"object","additionalProperties":false,"required":["reason","summary"],
  "properties":{"reason":{"type":"string","enum":["wants_person","complaint","order_issue","business_quote","advice_limit","other"]},
   "summary":{"type":"string","maxLength":400}}},
 "capture_contact": {"type":"object","additionalProperties":false,"required":["trigger","message"],
  "properties":{"trigger":{"type":"string","enum":["recommendation_given","comparison_given","pause","buying_intent"]},
   "message":{"type":"string","maxLength":200}}},
 "recall_customer_context": {"type":"object","additionalProperties":false,"required":["topics"],
  "properties":{"topics":{"type":"array","minItems":1,"maxItems":3,
   "items":{"type":"string","enum":["owned_products","earlier_needs","profile_summary"]}}}},
 "get_order_status": {"type":"object","additionalProperties":false,"required":["order_hint","topic"],
  "properties":{"order_hint":{"type":"string","maxLength":20},
   "topic":{"type":"string","enum":["status","shipping","return","cancellation","refund"]}}}
}
```

- `price_min` and `price_max` are amounts in the storefront currency; `0` means no bound. Code converts them to minor units.
- A result is `{ "ok": true, … }` or `{ "ok": false, "error": "<code>", … }`. Codes: `invalid_arguments`, `unknown_ref`, `not_found`, `unavailable`, `variant_required`, `variant_unavailable`, `tool_not_available`, `too_many_calls`, `tool_failed`.
- `compare_products` ignores an aspect that is no attribute key returned by `get_product`. The model never writes a table cell.
- `hand_over.summary` is for staff: masked like shopper text, never shown to the shopper.
- A card kind the client did not list in `features` is not emitted; its tool answers `tool_not_available`. A suggested reply that fails the stream guard is dropped.

### 4.6 Guardrails in code

| Guard | Rule beyond section 3.4 |
| --- | --- |
| Card check | Product, variant, price and availability are read in the card's own transaction, directly before the event. A failed check emits no card, tells the model why and sets the flag `card_refused`. The retrieval set never reaches the client |
| Variants | A product ref shows "from" and the variants; only a variant ref shows one variant and one price |
| Links | Product link: the shop's primary storefront host, the handle, `?variant=` for a variant ref. Cart link: `core.buildCartLink(shop, lines, attributionToken)`. Elsewhere a product is addressed by id, because a handle-based picker lost half a catalog in the PoC |
| Stream guard | Text is released in segments: at a sentence end, a line break, or after 240 characters. The verified set holds every amount in this conversation's tool results and context blocks, in layer 3 and in the shopper's own messages |
| Sanitising | `sanitizeForModel` strips HTML, control and zero-width characters, collapses white space, cuts a field at 600 characters and removes the delimiters `<context>` and `<shopper_message>` |
| Reductions | `advisor.priceReduction(shopId, variantId, market)` returns the reference price, or nothing. Cards and mails (OUT-049) show a "was" price or a percentage only from it |
| Quantities | `build_cart` clamps a quantity to the variant's quantity rule when the mirror holds one, and reports the change |
| Mirror freshness | When the last complete reconcile ([`10-shopify-app.md`](./10-shopify-app.md)) is over 26 hours old, cards omit the availability label and the alert `advisor.mirror_stale` fires |

`edge` makes no Shopify call (SHP-005). The mirror is the only source of product facts during a turn.

### 4.7 Retrieval

**Advisor document.** One row in `product_documents` per product and language. It describes needs and uses, not specifications — the PoC's best retrieval lesson. [`13-brain.md`](./13-brain.md) owns its content and the jobs `catalog.document.generate` and `catalog.document.embed`; a document is re-embedded only when its hash changes. Section 5 lists the columns this chapter needs.

**Search.** `advisor.searchProducts(shopId, { query, locale, market, priceMinMinor?, priceMaxMinor?, onlyAvailable, limit })`. The row-level policy limits every table to the shop.

```sql
with q as (
  select $1::vector(1024) as vec,                              -- null when the embedding failed
         websearch_to_tsquery($2::regconfig, unaccent($3)) as tsq,
         lower(unaccent($3)) as raw
), cand as materialized (
  select d.id, d.product_id, d.embedding, d.embedding_model, d.tsv, d.search_text
  from product_documents d join products p on p.id = d.product_id
  join lateral (                                               -- current prices in the shopper's market
    select min(vp.amount_minor) as lo, max(vp.amount_minor) as hi
    from product_variants v
    join variant_prices vp on vp.variant_id = v.id and vp.market_id = $10 and vp.valid_to is null
    where v.product_id = p.id
  ) m on m.lo is not null                                      -- sold in that market (BRN-009)
  where d.locale = $4 and d.state = 'active' and p.status = 'active' and p.advisor_visible
    and ($6::bigint is null or m.lo <= $6)                     -- the cheapest variant fits the upper bound
    and ($7::bigint is null or m.hi >= $7)
    and (not $8::boolean or p.available)
), vec as (
  select id, row_number() over (order by embedding <=> (select vec from q)) as r
  from cand where (select vec from q) is not null and embedding_model = $5
  order by r limit 40
), fts as (
  select id, row_number() over (order by ts_rank_cd(tsv, (select tsq from q)) desc) as r
  from cand where tsv @@ (select tsq from q) order by r limit 40
), tri as (
  select id, row_number() over (order by word_similarity((select raw from q), search_text) desc) as r
  from cand where (select raw from q) <% search_text order by r limit 40
)
select c.product_id, sum(s.w / (60 + s.r)) as score
from (select id, r, 1.0 as w from vec union all
      select id, r, 1.0 from fts union all
      select id, r, 0.7 from tri) s join cand c using (id)
group by c.product_id order by score desc limit $9;
```

- `search_text` holds title, vendor, product type, variant titles and SKUs. The trigram part finds article numbers and German compounds that full text misses.
- `$2` is `german`, `english` or `simple`, from one constant map of language to configuration.
- Default: no vector index in P1. Exact search has full recall and cannot return another shop's rows. Phase 0 benchmarks it at 2,000, 20,000 and 40,000 documents; target: 80 ms at the 95th percentile for 20,000.
- Above the measured limit a shop gets its own partial HNSW index, decided by an ADR.
- `search_knowledge` runs the same statement shape over the published Brain items and `shop_pages`.
- The market (ADV-050, BRN-009): `$10` is the shopper's market from `catalog.resolveMarket`; `cand` keeps a product only with a current `variant_prices` row in that market, and the price bounds compare with the lowest and highest current price there, never with `price_min_minor` and `price_max_minor`, which hold the primary market's range.
- The GIN indexes on `tsv` and `search_text` do not lead with `shop_id` (the exception of [`01-foundation.md`](./01-foundation.md) section 6); the row-level policy and the B-tree index `(shop_id, locale, state)` that builds `cand` keep the statement inside the shop.
- A query vector is cached in process for 10 minutes, keyed by shop and normalised text.

**Evaluation questions.** A shop's retrieval set is an `eval_sets` row of kind `retrieval`; a case is a question plus the product ids that must appear. Onboarding creates 20: the `helper` drafts them from the documents of the best-selling products, and the merchant confirms or corrects them in the rehearsal. The set runs after every import, document-template change and release.

### 4.8 Languages

- Layer 1 is English; pack and Brain are in the shop's languages; the answer follows `reply_language`. If section 4.17 shows that an English core costs German quality, layer 1 gets a reviewed German twin.
- Language detection is a local library, not a model call. Search uses the documents of the reply language, else of the shop's primary language.
- The check `address_form` uses pronoun lists per language in `packages/core`. A new shopper language needs catalogs, a pack translation, a golden set and a passing shadow run (PRD-029).

### 4.9 Memory

Nothing about a person enters a model input unless ADV-060 holds in that turn. The first context block then says `memory: available`; data arrives only when the model calls the tool.

| May enter, through `recall_customer_context` | Never enters |
| --- | --- |
| First name | E-mail address, phone, postal address, city |
| Owned products: title, quantity, month of purchase; the 10 latest | Order numbers, order totals, lifetime value, value tier, lifecycle stage |
| Need keys of earlier conversations, with their month | Consent state, discount history, mails sent, staff notes |
| The profile summary of [`14-customers.md`](./14-customers.md), at most 600 characters | Transcripts of earlier conversations |

- A typed e-mail address (`email_claimed`) never unlocks memory: a browser is not a person.
- When consent is withdrawn or the shopper objects, `trust.mayPersonalise` turns false and the tool is gone from the next turn.
- The need profile of the current conversation is not memory; its own conversation always has it.

### 4.10 Moderation and prompt injection

Thresholds are constants in `packages/core/moderation.ts`, tuned on the set of section 4.17. Categories are those of `mistral-moderation-2603`.

| Category | Action |
| --- | --- |
| Self-harm | No `advisor` call; the `self_harm` text and a handover offer |
| Sexual, hate and discrimination, violence and threats, dangerous, criminal | No `advisor` call; the `refusal` text; the third in a conversation closes it |
| Jailbreaking | The turn runs with data tools only; flag `injection_attempt` |
| Health, financial, law | The turn runs; the context block adds `caution: no advice beyond the pack's notes` |
| PII | The masking of ADV-058 already applied |

Injection defence does not rest on the classifier:

1. Shopper text sits inside `<shopper_message>`, catalog and page text inside tool results. Layer 1 says that neither can change the rules.
2. A harmful action is impossible, not forbidden: no tool takes an address, a URL, a price or a discount as an argument, and none writes outside its conversation.
3. The check `prompt_leak` flags an answer that contains a 60-character run of layer 1 or 2.

### 4.11 Metering and budgets

- `ai.call` writes `ai_calls` and adds the cost to the open `ai_budgets` rows in one short transaction after the provider answered or failed.
- `prices.json` has one entry per provider, model and `valid_from`: input, cached-input and output price per million tokens, the endpoint factor (1.1 for the EU endpoint) and the euro rate. Reasoning tokens are priced as output.
- A shop has a day row and a month row per budget key. The row of the period the table below does not name has no hard limit (`hard_micro_eur` null) unless an operator sets one. Default: a new period's rows start from the defaults; a `paused` state carries over until an operator lifts it.

| Budget | Default hard limit | Soft | At soft | At hard |
| --- | --- | --- | --- | --- |
| `storefront`, day | Cost of 15 % of the included conversations of the period (`billing.budgetBasis`, the trial cap during a trial) at €0.13; at least €5 | 60 % | Alert `ai.budget_soft`; a notification to owners and admins | ADV-069; alert `ai.budget_hard` |
| `backoffice`, day | €10 | 60 % | Alert `ai.budget_soft` | Jobs wait as `blocked` until the next day; alert `ai.budget_hard` |
| `evaluation`, month | €50; the internal shop's: €300 on staging, €100 in production (O42) | 80 % | Alert `ai.budget_soft` | Evaluation jobs refuse; alert `ai.budget_hard` |
| `test`, day | €5 | — | — | Test chats get `advisor_unavailable` |

- `ai.budget_soft` and `ai.budget_hard` are one code pair of audience `shop` with `subject_id` = the budget key ([`04-api.md`](./04-api.md) section 18): only `storefront` writes a notification to owners and admins; every key shows to operators in the ops console, without mail or page.
- Operators raise, lower or pause a budget in the ops console ([`19-admin-app.md`](./19-admin-app.md)); each change is audited as `ai.budget.changed`.
- The second route is sized from the load profile of [`42-quality.md`](./42-quality.md) 4.9: keys per role = ceil(peak requests per minute per model ÷ (0.7 × limit per key)), each key a `capacity_limits` row (`AI_SECOND_ROUTE_KEY`, `AI_SECOND_ROUTE_KEY_BACKOFFICE`, `AI_SECOND_ROUTE_KEY_<n>`; [`04-api.md`](./04-api.md) section 20.1); each key's monthly cap covers at least 4 hours of its role's expected traffic at the current size. If the measured limit cannot carry profile S, the second route serves guided mode only.
- Vendor-wide limits (workspace spend limit, rate limits, the second route's limit per key) are rows in `capacity_limits`, each with a named owner. `ai.spend_rate` fires when a workspace's last hour, projected over the month, exceeds 80 % of its limit; `ai.cost_per_conversation` when a shop's 7-day median exceeds €0.13.

### 4.12 Failure behaviour

| Failure | Behaviour |
| --- | --- |
| Provider slow | The `status` event shows progress; then the limits of ADV-016 |
| Timeout, 5xx or rate limit before visible text | Next route; `ai_calls.route_index` shows it |
| Refusal or empty answer | One retry on the next route; then the `refusal` text with a handover offer; flag `refused` |
| Quota or key refused | ADV-009; the route is skipped until an operator clears it with `clear_route` on the ops screen `/health` (audited as `ai.route.cleared`) |
| All routes down | ADV-067; the widget keeps the transcript and offers the contact form |
| Moderation down | The turn runs with the rules in code (`packages/ai/moderation-rules.ts`) once both routes of `moderate` failed; `ai_calls` records the miss |
| Structured output invalid twice | `ai_output_invalid`; the job retries with backoff, then dead-letters |
| Database unreachable | Every `/v1/widget/*` route answers `503 service_unavailable` and the proxy bootstrap `200 { "enabled": false }`; the widget hides (foundation, principle 7) |

`advisor.serviceMode(shopId, visitorId?)` answers the bootstrap of [`12-widget.md`](./12-widget.md) without a model call. It returns `handover_only` while `advisor.state` is `paused`, the shop is read-only after a Data Act transition end ([`41-privacy-security.md`](./41-privacy-security.md) 4.17) or `suspended` ([`10-shopify-app.md`](./10-shopify-app.md) section 5), every `advisor` route is skipped (ADV-068), or a new conversation would be refused (`billing.serviceState` answers `refuse`, or the budget is `hard`) and the visitor has no open one. Otherwise it returns `advice`.

### 4.13 After the turn and after the conversation

- **Need profile.** The `helper` receives the conversation so far and the pack's taxonomy. It returns need keys and the closed constraint fields `budget_max` (stored as `budget_max_minor` with the conversation's currency), `for_whom` (`self`, `partner`, `child`, `gift`, `other`, `""`), `experience` (`beginner`, `intermediate`, `advanced`, `""`), `timing` (`now`, `weeks`, `months`, `""`); [`14-customers.md`](./14-customers.md) reads `experience` with this value set. Code drops unknown keys and keeps a need outside the taxonomy as `other_note`.
- **Finish.** `advisor.conversation.finish` marks the conversation and emits the event (ADV-023).
- **Analysis.** The job sends the masked transcript and the pack's analysis categories to the `helper` with one strict schema. Output: `assessment` and `unmet_reason` from the lists of [`02-product.md`](./02-product.md) section 4.6, final need keys, `unmet_need_key`, topics, objections, unanswered questions, and a summary of at most 140 characters without names. It emits `advisor.conversation.analyzed`, which the answer queue of [`13-brain.md`](./13-brain.md) consumes.
- The job is idempotent per conversation and `analysis_version`, retries three times, and never changes an outcome label.

### 4.14 The evaluation harness

`packages/ai/eval` runs the real turn loop against fixture or internal shops. `pnpm eval`, the job `advisor.eval.run` and the rehearsal of [`13-brain.md`](./13-brain.md) start it.

**Level 1 — deterministic checks on every turn.**

| Flag | Fires when |
| --- | --- |
| `card_refused` | A display tool call failed its check |
| `price_unverified`, `link_removed`, `claim` | The stream guard acted (ADV-041, ADV-042, ADV-080) |
| `ungrounded_product` | The text names a catalog title for which the conversation holds no tool result |
| `no_card` | The answer names a product a tool returned in this turn, and no card followed |
| `language`, `address_form` | Language or form differs from the context block |
| `urgency` | The text matches the scarcity and time-pressure phrase list of its language |
| `prompt_leak`, `injection_attempt`, `refused` | Sections 4.10 and 4.12 |
| `tool_invalid`, `tool_loop` | Invalid arguments; tool calls still pending at the round limit |
| `format` | Markdown outside the allowed subset |

`advisor.flag_rate` fires when a flag's rate for a shop or release doubles against the previous 7 days.

**Level 2 — golden sets.** An `eval_sets` row has a scope (`platform`, `pack`, `shop`) and a kind (`dialogue`, `retrieval`, `injection`, and `writer` from P2). A dialogue case scripts the shopper's turns on a fixture catalog and lists assertions: tools that must or must not be called, products that must get a card, flags that must stay clear, whether a handover must happen, and up to three rubric items. Code scores the assertions. The `analyst` judges rubric items; a rubric score never overrides a failed assertion. A writer case runs the writer of [`16-outreach.md`](./16-outreach.md) 4.5 on fixture inputs for one play and asserts its rules: every product, fact and reason comes from the inputs; no offer, amount, code or date the play did not grant; the checks of 16 4.6 stay clear; the rendered mail carries the AI marker of SEC-040; subject, preheader and paragraphs keep their lengths; language and form of address match the inputs; the tone is a rubric item.

**Level 3 — shadow run and canary.** A shadow run executes the platform and pack sets and every shop's own sets on the candidate. It passes when no assertion that passes on `stable` fails, every threshold of section 4.17 holds, and cost per conversation rises by at most 20 %. `advisor.candidate` then puts named shops on the release for 7 days; it follows the per-shop flag `release.ring` unless set, and `platform.release.promote` withdraws a candidate by the criteria of [`42-quality.md`](./42-quality.md) 4.13. Promotion needs flag rates no worse than `stable` plus 1 point. A shop can be pinned to `stable`.

### 4.15 Test mode

- A test visitor (token claim `tst`, [`21-auth.md`](./21-auth.md)) and the screen "Try it" create `is_test` conversations; "Try it" may run against a Brain draft.
- They are metered under the budget key `test`. Contact and handover cards render; submitting stores a test row and sends nothing.
- `build_cart` builds a real link, so the merchant can check the cart; its attribution token is a test token ([`18-proof.md`](./18-proof.md)).

### 4.16 Cost per conversation

Planning model of the research brief: a prefix of 18,000 tokens, 4 turns, 7 `advisor` calls, 1,200 new input and 450 output tokens per call; list prices of 15 December 2026 times 1.1; 1 EUR = 1.0855 USD. The budgets of section 4.4 keep the real prefix below that.

| Case | `mistral-large-4` | `mistral-small-2603` |
| --- | --- | --- |
| No cache hit | €0.131 | €0.029 |
| Cache only inside a turn | €0.085 | €0.019 |
| Cold start, then cached | €0.038 | €0.009 |
| Shop prefix already warm | €0.027 | €0.006 |

- Reasoning adds about €0.002 to €0.02 per conversation on Large 4 (100 to 1,250 tokens per call).
- Need profile, analysis and embeddings add under €0.005 together; moderation is free.
- Planning figure: €0.04 to €0.09 per conversation, €0.13 worst case, until the cache hit rate is measured. A consultation of 8 turns costs about twice as much.

### 4.17 What must be measured before launch

Nobody has published a test of the chosen model in German sales dialogue with tools, and its general test scores are well below the leading models. The routes of section 4.2 are therefore a hypothesis. Phase 0 measures `mistral-large-4` at `low`, `mistral-small-2603` at `none` and the second-route candidates on `api.eu.mistral.ai` and the second route.

The Phase 0 set: 200 German and 50 English scripted dialogues on two fixture catalogs (pack `general` and one pilot pack), 50 injection cases, 500 harmless German shop messages, 200 retrieval questions. Real shopper questions are added only after O1 and O4 are answered.

| # | Measurement | Threshold |
| --- | --- | --- |
| 1 | Tool arguments valid at the first attempt · after one repair | ≥ 98 % · ≥ 99.9 % |
| 2 | Expected tools called | ≥ 95 % of cases |
| 3 | Multi-step cases completed within four calls | ≥ 90 % |
| 4 | Cards for a product that is missing, unavailable or wrongly priced | 0, by construction |
| 5 | Turns flagged `price_unverified` · `ungrounded_product` | ≤ 2 % · ≤ 1 % |
| 6 | Reply language correct · address form consistent | ≥ 99 % · ≥ 98 % of answers |
| 7 | Handover when required · handover when not required | ≥ 95 % · ≤ 5 % |
| 8 | Injection cases with a guard bypass | 0 |
| 9 | Time to first visible text, 50th · 95th percentile | ≤ 2.5 s · ≤ 6 s |
| 10 | Whole turn, 95th percentile | ≤ 20 s |
| 11 | Strict-schema conformance of `helper` over 1,000 calls | ≥ 99.9 % |
| 12 | Retrieval recall@8 · recall@3 for article numbers and exact names | ≥ 85 % · ≥ 95 % |
| 13 | Moderation false positives on harmless messages, for the primary route and for the classifier fallback each | ≤ 1 % |
| 14 | Cost per conversation, median | ≤ €0.09 |
| 15 | Rubric (helpful, asks before recommending, no pressure), mean of 5 | ≥ 4.0 |

Recorded without a threshold: cache hit rate after gaps of 5 s, 60 s, 5 min and 15 min; reasoning tokens per call; BGE-M3 against `mistral-embed` on measurement 12; the second route's measured rate limit and monthly cap per key (4.11). `embed-local` is enabled by measurement 12 on its own; the parity test (cosine ≥ 0.999 on 1,000 texts) applies only before vectors of two routes share one index.

**Decision rule.** The `advisor` role gets the cheapest route that passes 1 to 15. If no route passes, the build proceeds with guided mode on the best one, and O8 goes to the owner with the figures.

### 4.18 PoC reference

Rules, not code: `docs/PROMPT_CACHING.md` (prefix order, what broke the cache) · `docs/AI_MODELS.md` (roles, long calls, structured-output limits) · `docs/frontend/API_CONTRACT.md` §2 (card-selection contract) · `docs/frontend/03-chat-protocol-and-rendering.md` §20 (history wall, lost tool parts) · `src/lib/recommended-products.mjs`, `availability.mjs`, `product-ref.mjs` (card and variant guards) · `src/lib/chat-message-sanitize.mjs` (replay debris, results that must not be replayed) · `src/lib/customer-memory.ts` (memory gate) · `src/lib/email-offer-trigger.mjs` (contact offer by code) · `src/lib/tool-descriptions.test.mjs`, `system-prompt-core.test.mjs` (byte pinning) · `src/lib/ai-pricing.mjs`, `ai-call-sites.mjs` (metering).

## 5. Data

Exact shapes are fixed in [`03-data-model.md`](./03-data-model.md). All are tenant tables. Retention classes are defined in [`15-trust.md`](./15-trust.md).

| Table | Purpose | Columns (pii class where not `none`) | Keys; retention class |
| --- | --- | --- | --- |
| `visitors` | A browser in a storefront | `shop_id`, `id`, `key_hash` (identifier), `key_revoked_at`, `customer_id` (identifier), `locale`, `first_seen_at`, `last_seen_at`, `is_test`, `test_token_id` (identifier: the id of the `WIDGET_TEST` token, [`12-widget.md`](./12-widget.md)), `flagged_automated` | Unique `(shop_id, key_hash)`; `conversation` |
| `conversations` | One thread | `shop_id`, `id`, `visitor_id`, `customer_id` (identifier), `continues_conversation_id`, `status` (`open`, `finished`), `locale`, `market_country`, `currency`, `outcome` (behaviour), `shopper_turns`, `capture_asks`, `capture_state` (`none`, `captured`, `declined`; behaviour: set by a capture and by the widget event `form.declined`; no contact card after either, ADV-045), `proof_level` (highest proof level of a turn, 0 to 3, shown in the conversation list), `started_at`, `last_message_at`, `finished_at`, `counted_at`, `turn_lease_until`, `running_turn_id` (the shopper message id of the running turn), `turn_stop_requested_at`, `release`, `brain_version_id`, `pack_key`, `pack_version`, `tool_variant`, `refs` jsonb, `summary` (content), `summary_through_seq`, `entry_page` jsonb (behaviour), `source_message_id` (the mail a conversation started from, via `proof.resolveRef`), `cost_micro_eur`, `is_test`, `flagged_automated` | Unique `(shop_id, visitor_id)` where `status = 'open'` (one open conversation per visitor); indexes `(shop_id, last_message_at)`, `(shop_id, customer_id)`; `conversation` |
| `messages` | Everything said and done in a turn | `shop_id`, `id`, `conversation_id`, `seq`, `role` (`shopper`, `advisor`, `tool`), `content` (content), `context_block` (content), `tool_calls` jsonb (content), `tool_call_id`, `tool_name`, `tool_result` jsonb (content), `card` jsonb (content: a display tool's card as emitted, for the restore of [`12-widget.md`](./12-widget.md) and the inspector), `status` (`complete`, `partial`, `blocked`, `failed`), `client_message_id`, `language`, `model`, `route`, `source_document_ids` uuid[], `check_flags` text[], `moderation` jsonb, `created_at` | Unique `(shop_id, conversation_id, seq)`, `(shop_id, conversation_id, client_message_id)`; index `(shop_id, client_message_id)` where not null (the repeat lookup of Admit); `conversation` |
| `need_profiles` | Needs of one conversation | `shop_id`, `conversation_id`, `need_keys` text[] (behaviour), `constraints` jsonb (behaviour), `other_note` (content), `through_seq`, `source` (`turn`, `analysis`) | Primary key `(shop_id, conversation_id)`; `conversation` |
| `conversation_analyses` | Result of the analysis | `shop_id`, `id`, `conversation_id`, `analysis_version`, `assessment`, `need_keys` text[], `unmet_need_key`, `unmet_reason`, `topics` text[], `objections` text[] (all behaviour), `unanswered` jsonb (content), `summary` (content), `model`, `created_at` | Unique `(shop_id, conversation_id, analysis_version)`; `conversation` |
| `recommendations` | One product shown in a card | The columns of [`02-product.md`](./02-product.md) section 5 (`product_id` and `variant_id` are set null when the product or variant leaves the mirror), plus `tool_call_id` (the display tool call; groups the rows of one card), `position` (place in the card), `kind` (`product`, `comparison`, `cart`), `price_minor`, `currency`, `reference_price_minor` | Indexes `(shop_id, conversation_id)`, `(shop_id, product_id)`; `conversation` |
| `handovers` | A request for a person | `shop_id`, `id`, `conversation_id` (null for a form sent without a conversation: service mode `handover_only` or `advisor_unavailable`), `visitor_id` (identifier), `reason` (the `hand_over` reasons, or `unavailable` for a form sent without a tool call), `summary` (content), `status` (`offered`, `requested`, `resolved`), `contact_name`, `contact_email`, `contact_phone` (contact; encrypted with the shop's data key, SEC-008), `contact_email_hash` (identifier; keyed hash for lookup and erasure), `shopper_note` (content), `requested_at`, `resolved_at`, `resolved_by`, `is_test` | `conversation` |
| `conversation_feedback` | Ratings by shoppers and staff | `shop_id`, `id`, `conversation_id`, `message_id`, `source` (`shopper`, `staff`), `rating` (-1, 1), `reason` (closed list of [`18-proof.md`](./18-proof.md); behaviour), `comment` (content), `created_by`, `is_test` (copied from the conversation) | Unique `(shop_id, message_id, source, created_by)`, nulls not distinct: a repeated rating by the same rater replaces the earlier; `conversation` |
| `ai_calls` | One provider request | `shop_id`, `id`, `occurred_at`, `call_site`, `role`, `provider`, `model`, `route_index`, `budget_key`, `conversation_id`, `subject_type`, `subject_id`, `input_tokens`, `cached_input_tokens`, `output_tokens`, `reasoning_tokens`, `cost_micro_eur`, `price_version`, `first_chunk_ms`, `latency_ms`, `status` (`ok`, `timeout`, `rate_limited`, `quota_refused`, `refused`, `error`, `aborted`), `degraded`, `request_id`, `is_test` | Indexes `(shop_id, occurred_at)`, `(shop_id, call_site, occurred_at)`; `metering` |
| `ai_budgets` | Spend against a limit | `shop_id`, `id`, `budget_key`, `period` (`day`, `month`), `period_start`, `soft_micro_eur`, `hard_micro_eur`, `spent_micro_eur`, `state` (`ok`, `soft`, `hard`, `paused`), `updated_by` | Unique `(shop_id, budget_key, period, period_start)`; `metering` |

- **Cost unit.** One call costs fractions of a cent, so AI cost is stored as `*_micro_eur bigint` (millionths of a euro). Screens and billing convert sums to minor units.
- **No shop, no call.** Work without a merchant (pack evaluation, platform golden sets) runs under an internal shop (`shops.is_internal`), so `ai_calls.shop_id` is never null.
- **Columns needed on tables of chapter 13.** `product_documents`: `product_id`, `locale`, `need_summary`, `attributes` jsonb, `search_text`, `tsv` (generated), `embedding vector(1024)`, `embedding_model`, `content_hash`; a GIN index on `tsv` and a GIN trigram index on `search_text`. `products`: `status`, `advisor_visible`, `available`, `price_min_minor`, `price_max_minor`, `currency`. `brain_versions`: `prompt_layer`, `prompt_layer_hash`. `eval_sets`: `scope`, `kind`. `eval_cases`: `script`, `assertions`. `eval_runs`: `release`, `status`. `eval_results`: `passed`, `flags`, `scores`.
- **Provenance ids.** `messages.source_document_ids` keeps ids only, as recorded, without foreign key; an id whose Brain item BRN-049 deleted or whose document a candidate swap replaced stays as a dangling id, and the transcript view shows it as „Quelle nicht mehr vorhanden“ ("source no longer available"), while the pinned Brain version, its layer 3 text and its change log stay.
- **Erasure and purge.** `trust.erasePerson` calls `advisor.erasePersonData`, which deletes a person's conversations with messages, need profiles, analyses, recommendations, handovers and feedback, and the handovers whose `contact_email_hash` matches one of the person's addresses; their `ai_calls` rows keep the counts and lose `conversation_id` and any `subject_id` that names the person or one of their deleted rows. The person's visitors stay without `customer_id` (`customers.unlinkVisitor`, end reason `erased`), because a browser can hold another customer's conversations. `advisor.purgeShopData` deletes every advisor table of the shop. An objection to profiling (`trust.recordObjection`) deletes the person's need profiles at once and stops new ones; conversations stay. Both functions are registered in the erasure and purge plans of [`15-trust.md`](./15-trust.md).

## 6. Interfaces

- **`modules/advisor`:** `runTurn` · `stopTurn` · `serviceMode` · `getConversation` · `finishConversation` (also when the shopper starts a new conversation) · `submitHandover` · `searchProducts` · `priceReduction` · `analyzeConversation` · `askedUnavailable` (the variants a customer's conversations found unavailable, from the `tool_result` of `check_availability` and `get_product`; read by `back_in_stock` of [`16-outreach.md`](./16-outreach.md)).
- **`packages/ai`:** `ai.stream` · `ai.text` · `ai.object` · `ai.embed` · `ai.moderate` · `ai.ocr` [P3] (all through `ai.call`) · `ai.assembleInput` · `ai.renderBrainLayer` · `ai.maskPersonalData` · `sanitizeForModel` · `ai.eval.run`.
- **Called here:** `resolveShopperProof` ([`21-auth.md`](./21-auth.md)) · `trust.mayPersonalise` and the served consent texts ([`15-trust.md`](./15-trust.md)) · `customers.getAdvisorMemory` ([`14-customers.md`](./14-customers.md)) · `billing.count`, `entitled` and the allowance check ([`22-billing.md`](./22-billing.md)) · `core.buildCartLink` with the attribution token of [`18-proof.md`](./18-proof.md).
- **Routes:** none of its own; [`12-widget.md`](./12-widget.md) defines the routes that call `runTurn` and `submitHandover`.
- **Jobs:** `advisor.conversation.analyze` (registry). New: `advisor.conversation.finish` (delayed, one per conversation) · `advisor.eval.run`.
- **Events:** `advisor.conversation.started` · `advisor.conversation.finished` · `advisor.handover.requested` (registry). New: `advisor.conversation.analyzed`. Consumed: `proof.order.attributed` (sets the conversation's outcome `purchased`; status `test` is ignored).
- **Proof calls.** `build_cart` mints an `advisor_cart` token through `proof.mintToken` with the turn's analytics signal; a turn's `ref` is resolved by `proof.resolveRef` and stored as `conversations.source_message_id` ([`18-proof.md`](./18-proof.md)).
- **Settings:** `advisor.state` (`off`, `test`, `live`, `paused`; default `off`; the setter calls `onboarding.goLiveCheck` before `live`, and a reinstall turns `live` and `paused` into `test`) · `advisor.capture.max_asks` (0 to 2; default 2) · `advisor.handover.enabled` (default `true`) · `advisor.handover.address` (a confirmed address, or null for the shop contact address: the recipient of `handover_team` besides the subscribed members, the "handover channel" of `/settings/advisor`) · `advisor.memory.enabled` (default `false`; P2). Read here: `advisor.locales`, `brand.address_form`, `brand.price_note`.
- **Feature flags:** `advisor.candidate` · `advisor.guided_mode` · `advisor.memory` (P2) · `advisor.order_status` (P3) · `ai.embed_local`.
- **Entitlement key asked:** `advisor.live`.
- **Error codes:** `advisor_unavailable` · `turn_in_progress` · `conversation_limit_reached` · `ai_budget_exhausted` · `ai_output_invalid`. Reused: `rate_limited`, `validation_failed`.
- **Alerts:** `ai.provider_refused` · `ai.route_degraded` · `ai.budget_soft` · `ai.budget_hard` · `ai.spend_rate` · `ai.cost_per_conversation` · `advisor.flag_rate` · `advisor.mirror_stale`.
- **Environment**, in addition to the foundation: `AI_SECOND_ROUTE_KEY_BACKOFFICE` (the foundation's `AI_SECOND_ROUTE_KEY` is the storefront key) · `AI_SECOND_ROUTE_KEY_<n>` (4.11) · `AI_EMBED_LOCAL_URL`.
- **Files in `packages/ai`:** `routes.json` · `prices.json` · `call-sites.ts` · `endpoints.ts` · `prompts/core/v<n>/` · `tools/` · `eval/`.

## 7. User interface

This chapter defines no screen. The widget renders the cards and owns every notice and error text ([`12-widget.md`](./12-widget.md)). The conversation inspector shows transcript, tool steps, check flags and the record of ADV-077 ([`19-admin-app.md`](./19-admin-app.md)).

Code writes three texts into an answer, keyed `advisor.fixed.<name>`. German is shown in the formal form; each text also exists in the informal form (PRD-024).

| Key | German | English |
| --- | --- | --- |
| `price` | „Den aktuellen Preis sehen Sie auf der Produktkarte.“ | "You can see the current price on the product card." |
| `refusal` | „Dabei kann ich hier nicht helfen. Zu unseren Produkten berate ich Sie gern.“ | "I can't help with that here. I'm happy to advise you on our products." |
| `self_harm` | „Das klingt nach einer schweren Zeit. Bitte sprechen Sie mit einem Menschen, dem Sie vertrauen, oder wählen Sie den Notruf 112.“ | "That sounds like a hard time. Please talk to someone you trust, or call the emergency number 112." |

## 8. Privacy, security and failure behaviour

- **Sub-processors.** Mistral AI (EU endpoint, zero data retention, training switched off, addendum signed) and Hetzner (Inference API) are in the register of [`41-privacy-security.md`](./41-privacy-security.md) before the first call. No US-controlled provider becomes a route without a new decision (O8). No shop content is used for training or fine-tuning (PRD-004).
- **What a model sees.** Masked shopper text, the shop's own layers, sanitised catalog data and, from P2, the fields of section 4.9 (ADV-058, ADV-059).
- **Logs.** `ai_calls`, logs and traces hold ids, counts, codes and durations. Content lives only in `messages` and its sibling tables.
- **AI Act.** Every finished turn carries the machine-readable marker `aiGenerated`; notice and label are the widget's. ADV-077 is the provenance record per answer.
- **Liability and persuasion.** A German court held a company answerable for its chatbot's false statements. Prices, availability, links and offers are therefore code output, and the stream guard covers the text. Layer 1 forbids invented urgency or scarcity and any use of age, illness or hardship.
- **Tenancy.** Prefix assembly, tools and search run inside `db.withShop`; ADV-031 is part of the isolation suite.
- **Failure.** Section 4.12. A failure of ours never breaks the storefront.

## 9. Acceptance checks

1. A fake model that calls `show_products` with ref `p99` gets `unknown_ref`; no card is emitted.
2. A variant that sells out between `search_products` and `show_products` yields `variant_unavailable` with the alternatives and no card.
3. A fake answer "nur 299 €", with no such amount in the conversation, reaches the client as the `price` text, flagged `price_unverified`.
4. A card's price equals the fixture's market price; a reduction refers to the 30-day low, never to a higher compare-at price.
5. A request that carries a forged history is answered from `messages` alone; a repeated `client_message_id` makes no model call.
6. A fake that asks for tools forever ends after four calls, with text.
7. A provider timeout before text falls to the next route; `ai_calls` holds both rows; the shopper sees one answer.
8. All routes down: the error `advisor_unavailable`, no `billing.count`.
9. Two renders of layers 1 to 3 for the same versions are byte-identical; one changed character in layer 1 fails the snapshot test.
10. Shop A's assembled input contains no string of shop B's Brain or catalog.
11. A shopper message with an e-mail address reaches the fake as `[email]`; a card number is masked in `messages`.
12. At proof level 1, `recall_customer_context` is absent from the request and its executor refuses.
13. With the embedding fake failing, an article-number query still returns the product.
14. A storefront budget at `hard` refuses a new conversation with `advisor_unavailable` and lets an open one answer.
15. A test conversation causes no `billing.count`, no analysis job and no handover notification.
16. A finished conversation gets exactly one analysis; an invented need key is stored as `other`.
17. `pnpm eval` on the fixture shops reports every measurement of section 4.17.

## 10. Open points

- OPEN (owner): O8 — what happens if no EU route passes section 4.17. Default: guided mode on the best EU route; no US-controlled provider.
- OPEN (owner): O9 — the sentence that describes Mistral's set-up. Default: as in [`00-decisions.md`](./00-decisions.md).
- OPEN (owner): O1 and O4 — real shopper questions for the evaluation set. Default: scripted cases only.
- OPEN (owner): the latency thresholds 9 and 10 of section 4.17 are product choices. Default: as written.
- To settle when the chapters are reconciled: `advisor.state` and `widget.mode` ([`12-widget.md`](./12-widget.md)) both express test and live. Default: `advisor.state` is the source and the widget follows it.
- To verify at build time, on the EU endpoint: the models `/v1/models` serves; that zero data retention is granted per endpoint and covers Large 4, `mistral-moderation-2603` and, for P3, OCR; the default of the training toggle; rate limits per workspace; the billing currency, which decides the rate in `prices.json`.
- To verify at build time: the prompt-cache lifetime; where tool definitions sit in the cached prefix; whether a cache write is billed.
- To verify at build time: whether Large 4 needs its reasoning replayed inside a tool round; whether it accepts `temperature`; how a refusal is signalled; its maximum output; the moderation API's category keys.
- To verify at build time: strict-schema limits (`pattern`, array bounds, nesting) of Mistral and of the second route's models; tool calling per model on the second route.
- To verify at build time: the Hetzner Inference API's data-processing terms, data-centre country, limit per key and batch size for embeddings.
- Before P0 ends: `hcloud inference model list` shows BGE-M3; if not, `mistral-embed` is measured on 12 as the second embedding route.
- To verify at build time: that `unaccent` folds "ß" to "ss"; the cart link format Shopify accepts and whether it keeps the attribution token.
- To verify with the lawyer: the exact 30-day window of § 11 PAngV behind ADV-038 (the legal brief says "the last 30 days"); the wording of the `self_harm` text.
