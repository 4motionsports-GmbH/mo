# EU AI providers for the SaaS: Mistral, EU inference alternatives, self-hosting

Collected on 15 December 2026.

**How.** Web search extracts only — page fetches were not possible in this session (vendor hosts are
outside its network allowlist). Facts come from extracts of the cited pages, primary sources (vendor
docs, pricing, legal pages) preferred; third-party sources are marked *(3rd party)*. Source tags `[Sn]`
resolve to URL and date in the list at the end; "undated" means seen on 15 Dec 2026. Prices are list
prices excluding VAT; 1 EUR = 1.0855 USD (ECB reference rate, 10 Dec 2026) [S52].

---

## Recommendation

**Provider.** Use the Mistral API through its **EU regional endpoint `https://api.eu.mistral.ai`**
(inference pinned to EU/EFTA data centres, 1.1 x list price) — not the default `api.mistral.ai`, for
which Mistral commits to no inference location [S5]. Request Zero Data Retention, switch the
"Anonymous improvement data" toggle off, sign the DPA. Use only stateless endpoints (chat completions,
embeddings, moderation, OCR): Agents, Conversations, Files, Libraries and Batch are excluded from both
the EU endpoint and ZDR [S5][S24]. Build the agent loop, memory and retrieval in our own code.

**Role -> model**

| Role | Primary (Mistral EU endpoint) | Parameters | Fallback route |
|---|---|---|---|
| Advisor (storefront, tools, streaming) | `mistral-large-4` | `reasoning_effort: "low"`, `parallel_tool_calls: true`, strict JSON-schema tools, `prompt_cache_key` = shop id | 1) `mistral-small-2603` (same vendor, different model); 2) second provider, OpenAI-compatible: Hetzner Inference API `GLM 5.3` or `Qwen/Qwen4-35B-A3B` (pick by evaluation) |
| Writer (personal e-mail drafts, operator-reviewed) | `mistral-large-4` | `reasoning_effort: "medium"`, `response_format` json_schema `strict: true` | as above |
| Small helper (classify, route, translate, titles) | `mistral-small-2603` | `reasoning_effort: "none"` | `ministral-14b-2512`; Hetzner `GLM 5.3 Flash` |
| Analyst / strategist (profiles, reports) | `mistral-large-4` | `reasoning_effort: "high"`, synchronous (no Batch on the EU endpoint) | optional **merchant opt-in**: a frontier US model with EU-only processing (section 4.2) — off by default |
| Embeddings | **BGE-M3** (open weights, 1024 dims) via Hetzner Inference API | store model + provider per vector | same weights self-hosted (CPU is enough); alternative `mistral-embed` |
| Moderation | `mistral-moderation-2603` (free) | `/v1/chat/moderations`, own thresholds | rules in code; fail closed for outbound mail, fail soft for chat |
| Document reading | `mistral-ocr-4-1` | $4 / 1,000 pages | vision input of `mistral-large-4` |

**Why.** One vendor contract covers all roles; a conversation costs EUR 0.03-0.13 (section 6); every
fallback speaks the OpenAI chat-completions shape, so one internal adapter
(`role -> {baseUrl, model, params}`) is sufficient.

**The honest caveat.** Mistral Large 4 is far behind the US frontier on independent tests (Artificial
Analysis Intelligence Index v5: 26 versus 58-65; below Claude Haiku 5.5) [S32]. No independent
measurement of its German sales-dialogue quality, tool-call reliability or long-system-prompt
adherence exists (section 3). The mapping is a hypothesis until the measurements below pass: make
the model per role a configuration value and keep the evaluation set in the repository.

**What must be measured before trusting it**

1. German advisor evaluation set (200+ anonymised real conversations): valid tool arguments, right
   tool, multi-step completion, no invented products/prices/stock, consistent du/Sie, correct
   hand-off. Compare Large 4 `low`, Small 4 `none`, the fallback model and a frontier reference.
2. Time to first visible token (p50/p95) on `api.eu.mistral.ai` with the 18,000-token prefix — Large 4
   always reasons — and reasoning tokens per call at `low`.
3. Prompt-cache hit rate (`usage.prompt_tokens_details.cached_tokens`) by gap between calls (5 s,
   60 s, 5 min, 15 min); the lifetime is undocumented.
4. `strict` JSON-schema conformance over 1,000 calls.
5. `GET /v1/models` on the EU endpoint: are Large 4, Small 4, moderation, OCR, embeddings served?
6. ZDR granted, with Large 4 treated as GA (ZDR excludes Public Preview models).
7. Retrieval recall@k on German catalogues, BGE-M3 versus `mistral-embed`; vector parity between
   the Hetzner API and self-hosted BGE-M3.
8. Moderation false-positive rate on German shop chats.

---

## 1. Mistral API platform (December 2026)

### 1.1 Models and prices (USD per million tokens)

| Model | API id | Context | Input | Cached input | Output | Status / notes | Source |
|---|---|---|---|---|---|---|---|
| Mistral Large 4 | `mistral-large-4`, `mistral-large-4-0` | 1M | 0.70 | 0.07 | 2.10 | Preview 6 Oct 2026, released with open weights 29 Oct 2026 (Mistral Ecosystem Open-Weight License; offering it as a service needs a commercial licence *(3rd party)*). Multimodal, function calling, structured output. One docs page still says "Public Preview", the overview says GA — conflict | [S1][S2][S3][S4] |
| Mistral Small 4 | `mistral-small-2603` | 256k | 0.15 | 0.015 (missing in one page version) | 0.60 | Released 16 Mar 2026, Apache 2.0, 119B MoE, vision, `reasoning_effort` none/high | [S1][S4][S54] |
| Mistral Medium 3.5 | `mistral-medium-3-5`, `mistral-medium-latest` | 256k | 1.50 | — | 7.50 | **Deprecated 31 Oct 2026, retires 30 Apr 2027** (same dates for Large 3, `mistral-large-2512`); replacement Large 4 | [S1][S4] |
| Ministral 3 14B / 8B / 3B | `ministral-14b-2512`, `ministral-8b-2512`, `ministral-3b-2512` | 256k | 0.20 / 0.15 / 0.10 | — | 0.20 / 0.15 / 0.10 | Small, cheap helpers | [S1][S4] |
| Magistral Small/Medium 1.2 | — | — | — | — | — | Retired 31 Jul 2026. Reasoning is now a parameter of Small 4 / Large 4 | [S1] |
| GLM 5.3 (Z.ai, hosted by Mistral) | see model page | — | 1.40 | 0.14 | 4.40 | Third-party open model on Mistral's infrastructure since Aug 2026 | [S56][S6] |

- **Recommended general model:** Large 4 (Mistral's own replacement for Medium 3.5 and Large 3) [S1].
  Whether `mistral-large-latest` points to it: not confirmed — pin `mistral-large-4`.
- **Reasoning:** Large 4 accepts only `low`, `medium`, `high`; omitted means `high`; `none` is
  rejected with HTTP 400 since 29 Oct 2026. `low` still produces a thinking chunk; reasoning tokens
  are billed as output [S13][S37]. Community measurements at `low`: 60-100 reasoning tokens (about
  1.8 s) in one report, 1,253 reasoning tokens and 11.9 s in another *(3rd party, anecdotal)* [S37].
- **Speed** *(Artificial Analysis, Mistral API)*: Large 4 about 90-106 tokens/s; time to first *answer*
  token 19.8 s at `medium`, 47 s at `high`. Small 4 non-reasoning 120-170 tokens/s, first token
  0.8-1.8 s [S32][S53].
- **Regional endpoints (GA 11 Aug 2026):** `api.eu.mistral.ai` and `api.us.mistral.ai`, billed at
  1.1 x list price for input, output and cached tokens. Only models hosted in the region are served
  (check `/v1/models`). Not available regionally: Agents, Batch, Files; function calling is the only
  supported tool [S5][S6].

### 1.2 Capabilities

| Topic | Fact | Source |
|---|---|---|
| Function calling | `tool_choice`: `auto`, `none`, `any`/`required`, or a named function. `parallel_tool_calls` defaults to true. Max 128 tools per request; tool descriptions count as input tokens. Documented limits: `any` forces a call but not which tool; parallel calls may arrive in any order | [S9][S10] |
| Structured output | `response_format: {type: "json_schema", …}` guarantees schema-conforming JSON; `strict` defaults to false — set it to true with `additionalProperties: false`. Plain JSON mode does not enforce a schema | [S11][S10][S12] |
| Streaming | Supported on chat completions and the Responses API | [S8][S9] |
| Responses API | OpenAI-compatible, stateless, public preview (autumn 2026): text/image/file input, streaming, JSON schema, function calling, reasoning effort, `prompt_cache_retention` (`in_memory` or `24h`) | [S8], *(3rd party)* [S58] |
| Prompt caching | Exists. Automatic prefix caching; `prompt_cache_key` raises the hit chance but guarantees nothing. Blocks of 64 tokens (minimum 64). Cached input billed at 10 % of input unless the price table says otherwise. Reported in `usage.prompt_tokens_details.cached_tokens`. No cache-write fee found. **Lifetime not documented**; one independent probe found a Mistral cache (older Small model, via a router) gone after under 5 minutes *(3rd party)* | [S7][S4][S38] |
| Batch API | 50 % discount; file-based up to 1M requests, inline under 10k; chat, OCR, moderation. No turnaround guarantee found (SDK example uses `timeout_hours=24`). Not on regional endpoints, not ZDR-eligible | [S12][S5][S24] |
| Embeddings | `mistral-embed` (version 23.12): 1024 dimensions, 8k-token input, $0.10 / M tokens; 256- and 128-dimension variants (`mistral-embed-dim256-2510`, `-dim128-2510`) in the Search Toolkit. `codestral-embed-2505` ($0.15) is for code. No newer general text-embedding model found. Multilingual quality: only one unverified MTEB figure (55.26) *(3rd party)* | [S15][S4][S59] |
| Moderation | Mistral Moderation 2, `mistral-moderation-2603` (1 Mar 2026), 128k context, **free**. Categories: sexual, hate and discrimination, violence and threats, dangerous, criminal, self-harm, health, financial, law, PII, **jailbreaking**. Endpoints `/v1/moderations` and `/v1/chat/moderations`; per-category scores | [S14][S4] |
| OCR / documents | OCR 4.1, `mistral-ocr-4-1` (`mistral-ocr-latest`): $4 / 1,000 pages, $5 annotated, $2 via Batch; bounding boxes, block labels, confidence scores, 170 languages. OCR 4.0 deprecated 29 Sep 2026 | [S16][S4] |
| Speech | Voxtral 3 (20 Oct 2026): `voxtral-mini-transcribe-3-0` $0.0035/min, `voxtral-small-transcribe-3-0` $0.004/min, realtime $0.008/min, `voxtral-mini-tts-3-0` $13 / M characters; 50+ languages for transcription incl. all 24 EU languages *(ids and language counts from 3rd-party reports)* | [S4][S17] |
| Fine-tuning | Legacy fine-tuning API **deprecated, no replacement documented**; enterprise platform "Forge" (Mar 2026) instead. Do not plan on fine-tuning | [S18] |
| Agents / Conversations | Agents API v1 "about to be deprecated" in favour of an Agents SDK; built-in tools (web search, code interpreter, document library) only on Conversations/Agents, not on chat completions. Stateful, so not on the EU endpoint and not ZDR-eligible | [S19][S5][S24] |
| Rate limits | Per workspace: requests per second and tokens per minute/month; numbers only in the console ("Limits" page), not published. Tier names and thresholds: not confirmed | [S20] |
| SLA / uptime | Standard tier: no SLA. Priority Tier (public preview since 11 Aug 2026): 1.75 x price, 99.5 % uptime SLA, silent fall-back to Standard *(details 3rd party)*. Status page, last quarter: Large 4 unavailable 13 min (12 Oct); partial Completion API outages tied to Small 4 of 51 min (23 Oct) and 2 h 18 min (16 Nov); increased latency for about 21 h (9-10 Dec) | [S21][S22] |
| TypeScript SDK | `@mistralai/mistralai` v2 line (2.3.0 seen): ESM-only, Zod v4; region selected by server/base URL. Exact latest version: not confirmed | [S23][S5] |

## 2. Mistral data protection

| Topic | Fact | Source |
|---|---|---|
| Processing location | Help centre: "by default hosted in the EU" unless the US endpoint is used. Regional-inference docs: the default global endpoint carries **no location commitment**; only `api.eu.mistral.ai` pins inference to "multiple data centres in EU and EFTA countries". Control-plane data (account, keys, billing, usage analytics) is not region-pinned | [S28][S5] |
| Sub-processors | Listed in the Trust Center (e-mail notification on change). A reading of that list *(3rd party)*: Microsoft Azure (Sweden/Norway), Google Cloud (Netherlands/Belgium, plus a US endpoint), CoreWeave (EEA), Mistral's own "Mistral Compute" (France). US-owned infrastructure sub-processors therefore remain in the chain | [S29] |
| Retention | Inputs and outputs kept 30 rolling days for abuse monitoring, then deleted, unless ZDR is active *(wording via 3rd-party quotes of the privacy policy)* | [S27] |
| Zero Data Retention | Pay-as-you-go only, on request, granted at Mistral's discretion, visible in Admin -> Privacy. Covers stateless endpoints (chat completions, embeddings, OCR, speech). Excludes Labs and Public Preview models, Agents, Conversations, Libraries, Files, Batch | [S24] |
| Training | Commercial terms: no training on customer data except where a product is opt-in by default and the customer has not opted out; Labs/Preview models may always be trained on. API opt-out: Admin -> Privacy -> "Anonymous improvement data". Marketing page: "data sent through our API isn't used for model training". **Default state of the toggle on paid API accounts: not confirmed** — switch it off explicitly | [S25][S26] |
| DPA | Data Processing Addendum published on the legal site; applies to the API | [S29] |
| Certifications | SOC 2 Type II, ISO 27001 and ISO 27701 (report on request via Trust Center). ISO 42001, C5, HDS: not confirmed | [S30] |
| "Sovereign" offers | EU regional endpoint; own compute build-out (target up to 1 GW in Europe by 2030); self-deployment of open weights (Small 4 Apache 2.0; Large 4 needs 8-GPU nodes) | [S6][S51] |
| Ownership 2026 | Mistral AI SAS, Paris, private. Series D closed 8 Sep 2026: EUR 3 bn at over EUR 21 bn, **led by Samsung Electronics (Korea)**, co-led by the Scaleup Europe Fund (EQT) and PSG Equity; ASML (NL) holds about 11 % and took part; US investors include a16z, Nvidia, General Catalyst, Lightspeed, BlackRock, Salesforce Ventures. No change of control reported; founder voting control: not confirmed. The "EU provider" claim holds for the contracting entity, not for every infrastructure sub-processor | [S31] |

## 3. Quality evidence (be honest about the gap)

| Dimension | Evidence | Source |
|---|---|---|
| General capability | Artificial Analysis Intelligence Index **v5** (27 Oct 2026, 60 % private tests): Large 4 = 26 (`high`), 23 (`medium`) — below Claude Haiku 5.5. Leaders in the same index: Claude Opus 5.5 58-61, GPT-6 Astra 57; a December aggregator lists Claude Fable 5.2 at 65. On the older v4.3.2 Large 4 scored 38 (Opus 5.5: 58) — "best model from outside the US and China" | [S32] |
| (a) German | German LLM Index (peerbench): Large 4 *preview* ranked 34 of 44; INCLUDE-de 83.2 % (19th), ScaLA acceptability 61.3 % (41st), GermEval NER 79.9 % (36th), SB10K sentiment 59.9 % (35th). A German vendor-run benchmark of business/administrative German puts Claude and GPT first, Gemini and Mistral Large 3 behind. Counter-example: Mistral Large 3 ranked first on summarisation in a German public-sector benchmark (MÖVE). **No independent test of Large 4 on German sales dialogue or du/Sie register found** | [S35][S36] |
| (b) Tool use / agents | No Large 4 entry on BFCL or tau-bench found. Agentic coding: 24.7 % on Terminal-Bench 4.0 in a neutral harness versus 41 % claimed in Mistral's own agent; Artificial Analysis removed the 41 run on 6 Nov 2026. A practitioner summary: tool-call reliability, error recovery and cost per completed task "mostly unmeasured outside Mistral". Lesson: results depend strongly on the harness, so prompts and tool design must be tuned to this model | [S33][S32] |
| (c) Long system prompts | No independent evidence found — not confirmed | — |
| (d) Hallucination | AA-Omniscience v1.1: 28 % hallucination rate for the released Large 4 (41-42 % for the preview), accuracy about 26 % | [S34] |
| Small 4 | Index figures conflict by version (27 reasoning / 19 non-reasoning at release; 9 "estimated" on the current page). Tool reliability unmeasured | [S53] |

**Mitigations practitioners use** (the specification should require them): one small decision per
model call instead of long autonomous chains; strict JSON-schema tools, validated in code with one
repair retry; prices, stock, discounts and consent taken from tool results and re-checked in code,
never from model text; retrieval instead of an 18,000-token prompt where adherence drops; a fixed
evaluation set run on every prompt or model change; human review for outbound mail.

## 4. Second routes

### 4.1 EU providers with an OpenAI-compatible API

| Provider | HQ | Data centres | Models relevant here (per M tokens, input / output) | Limits | Data-protection terms | Source |
|---|---|---|---|---|---|---|
| **Hetzner Inference API** (product since Dec 2026, experiment since Aug 2026) | Germany | "European data centres" (site not stated) | `Qwen/Qwen4-35B-A3B` EUR 0.055 / 0.33 (cached 0.01); GLM 5.3 EUR 0.63 / 2.52 (cached 0.158); GLM 5.3 Flash EUR 0.10 / 0.40; Kolibri 1 EUR 0.07 / 0.28; **BGE M3 embeddings EUR 0.01**. Tool calling via `tools` | 100 requests/min per model per token; 20 tokens; default cap EUR 10/month per token (raisable) | Zero data retention, no training; OpenAI- and Anthropic-compatible (`https://inference.hetzner.com/v1`). Model selection "will change"; shutdowns announced about 2 months ahead. DPA wording: not confirmed | [S39] |
| **Scaleway Generative APIs** | France (Iliad) | Paris (operator OPCORE) | `mistral-medium-3.5-128b` EUR 1.50 / 7.50 (180k); `mistral-small-3.2-24b-instruct-2506` EUR 0.15 / 0.35; `gpt-oss-120b` EUR 0.15 / 0.60; `glm-5.3` EUR 1.80 / 5.50; Qwen3.8 27B EUR 0.60 / 3.30; Llama 3.3 70B EUR 0.90 | 1M free tokens; 99.9 % availability *(3rd party)* | Content not collected or reused; stored up to 2 weeks only on abnormal errors or suspected abuse; batch input up to 24 h; metadata kept | [S40][S55] |
| **IONOS AI Model Hub** | Germany | Berlin | `gpt-oss-120b` EUR 0.15 / 0.65; Llama 3.3 70B EUR 0.65; Mistral Small 24B about EUR 0.10 / 0.30; Qwen3.5 family from EUR 0.10 / 0.15 | 5 requests/s (burst 10) | No training, Germany only; `tool_choice` forcing "not strictly guaranteed"; retention period not stated | [S41] |
| **OVHcloud AI Endpoints** | France | Europe (site not confirmed) | Mistral-Small-3.2-24B $0.10 / 0.31; gpt-oss-120b $0.09 / 0.47; Qwen3.6-35B $0.20 / 1.33 — all with function calling; currency differs by storefront | — | No training; only billing data kept *(3rd party)* | [S42][S55] |
| **STACKIT AI Model Serving** | Germany (Schwarz Group) | Germany (eu01) | gpt-oss-120b, Llama 3.3 70B, Gemma 4 31B EUR 0.45 / 0.65; gpt-oss-20b EUR 0.15 / 0.25; Aleph Alpha Kolibri 1.1; seven models with tool calling | per model, e.g. 80 requests/min and 200k tokens/min | Germany, DPA; retention statement not found | [S43] |
| **Nebius Token Factory** (ex AI Studio) | Netherlands | Finland (eu-north1), also US | GLM-5.3 $1.40 / 4.40; gpt-oss-120b; 24 text models | usage-scaled | ZDR and region pinning: not confirmed | [S44] |
| **T-Systems AI Foundation Services** | Germany | T Cloud Public, Germany; Azure EU for GPT models | Mistral Small 4, GPT-OSS 120B, GLM. Plans: Basic EUR 3.53 / M tokens blended; "Standard 4000" EUR 4,000/month minimum, EUR 1.75 | 20 / 600 requests/min | Too expensive at small volume | [S45] |

Not researched in depth: Regolo.ai (Italy), Berget AI (Sweden), Infomaniak and Exoscale (Switzerland),
Mittwald (Germany). No EU host with a pay-per-token **Mistral Large 4** endpoint was found; outside
Mistral it is on Microsoft Foundry *(3rd party)* [S60]. A cross-provider fallback therefore means
another model family (GLM, Qwen, gpt-oss or an older Mistral model), to be evaluated separately.

### 4.2 Frontier US models with EU-only processing (opt-in only)

| Option | What it gives | Source |
|---|---|---|
| Amazon Bedrock, EU geo inference profile (e.g. `eu.anthropic.claude-sonnet-5`) | Requests routed only among EU regions (Frankfurt, Ireland, Paris, Stockholm, …); AWS states no surcharge for geo routing; third parties advise planning 10 % | [S46] |
| Google Vertex AI (EU regional / multi-region endpoints) | Gemini and Claude with EU processing when a European endpoint is used *(3rd party)* | [S47] |
| Azure OpenAI "Data Zone EU" | OpenAI models processed within EU member states, data at rest in the resource region; Claude on Foundry has no EU zone | [S48][S47] |
| Anthropic first-party API | `inference_geo` only `global` or `us` — no EU option *(3rd party, Aug 2026)* | [S47] |

**Legal caveat:** these are services of US-controlled companies. EU processing does not remove
exposure to US access laws (CLOUD Act, FISA 702); this belongs in the DPIA and in the sub-processor
list of the merchant DPA. Offer only as an explicit, documented merchant opt-in, never as default.

## 5. Self-hosting on a Hetzner GPU server

| Server | GPU | Price (excl. VAT) | Source |
|---|---|---|---|
| GEX44 | RTX 4000 SFF Ada, 20 GB | EUR 184/month + EUR 79 setup at launch (2024); a 2026 blog reports EUR 232.30 + 114 — current price not confirmed | [S49] |
| GEX45 | RTX PRO 4000 Blackwell SFF, 24 GB; i5-13500, 64 GB RAM; Helsinki only | EUR 214/month + EUR 209 setup | [S49] |
| GEX131 | RTX PRO 6000 Blackwell Max-Q, 96 GB | Launch EUR 889/month; product page now EUR 1,499/month + EUR 1,499 setup; variants EUR 1,189-2,498 | [S49] |

- **Embeddings.** BGE-M3 (about 1.4 GB, dense + sparse, 1024 dims): hundreds to thousands of
  passages per second on a GPU; on CPU about 24 chunks/s and 32 ms per query *(3rd-party benchmarks,
  mixed hardware)* [S50]. German retrieval: BGE-M3 57.6 versus Qwen3-Embedding-4B 63.0 in one 2026
  comparison *(3rd party)*; the Qwen model needs a GPU.
- **When it pays.** Never for embeddings alone: EUR 214/month equals 21 billion tokens at Hetzner's
  EUR 0.01 / M, or 2.3 billion tokens of `mistral-embed`. A CPU container on the application server
  is a sufficient fallback.
- **Small chat model.** A 24 GB card holds a model of about 14B parameters (Ministral 3 14B class).
  Small 4 (119B) would need the 96 GB server plus quantisation — not confirmed. Large 4 needs 8-GPU
  nodes (FP8 weights 1.06 TB) [S51]. At EUR 1,499/month versus EUR 0.008-0.026 per Small 4
  conversation (own calculation, section 6), break-even lies above roughly 58,000-190,000
  conversations a month, without redundancy. **Do not self-host a language model in version 1.**

## 6. Cost estimates

Assumptions as given: 18,000-token prefix; 4 turns x 1.8 calls = 7.2 calls; 1,200 new input and 450
output tokens per call; history accumulates. Result: 175,068 input and 3,240 output tokens per
conversation.

| Advisor conversation | Large 4, list | Large 4, EU endpoint (x 1.1) | Small 4, EU endpoint |
|---|---|---|---|
| No caching | $0.129 = EUR 0.119 | $0.142 = EUR 0.131 | EUR 0.029 |
| Caching only inside a turn (pessimistic) | $0.084 = EUR 0.077 | $0.092 = EUR 0.085 | EUR 0.019 |
| Caching, cold start per conversation (83 % of input cached) | $0.038 = EUR 0.035 | $0.041 = EUR 0.038 | EUR 0.009 |
| Caching, shop prefix already warm (93 % cached) | $0.026 = EUR 0.024 | $0.029 = EUR 0.027 | EUR 0.006 |

Add for Large 4 reasoning tokens (billed as output): +$0.0015 per conversation at 100 tokens per call,
+$0.0045 at 300, +$0.019 at 1,250. Budget figure for the specification: **EUR 0.04-0.09 per
conversation on Large 4 (EU endpoint)** until the cache hit rate is measured; EUR 0.13 worst case.

| Personal e-mail draft (6,000 in / 700 out) | Large 4, list | Large 4, EU endpoint | Small 4, EU endpoint |
|---|---|---|---|
| No caching | $0.0057 = EUR 0.0052 | EUR 0.0058 | EUR 0.0013 |
| Half of the input a cached shared prefix | $0.0038 = EUR 0.0035 | EUR 0.0038 | EUR 0.0009 |
| Batch (-50 %, global endpoint only, no ZDR) | $0.0028 | not available | — |

Plus reasoning at `medium` (for example 1,000 tokens: +$0.0021 per draft).

---

## Not confirmed / to re-check at build time

- Which models the EU endpoint serves (`/v1/models`), including embeddings, moderation and OCR.
- Default state of the API training toggle on paid accounts; exact retention wording in the privacy
  policy; whether ZDR is granted to a small new account and whether Large 4 counts as GA for it.
- Prompt-cache lifetime on the EU endpoint; whether cache writes are ever billed.
- Whether `mistral-large-latest` resolves to Large 4; maximum output tokens of Large 4.
- Mistral rate-limit numbers and tier names; billing currency and VAT handling (sources conflict).
- Current sub-processor list (trust.mistral.ai); certifications beyond SOC 2 / ISO 27001 / 27701.
- Latest `@mistralai/mistralai` version; Responses API status (preview or GA).
- Hetzner Inference API: DPA text, data-centre country, tool calling per model, context limits
  (`max_model_len`), publisher of Kolibri 1, stability of the model list.
- Current Hetzner GPU server prices and setup fees (sources conflict after the 2026 price changes).
- EUR prices of OVHcloud AI Endpoints; retention statements of IONOS, STACKIT and Nebius.
- Any independent German, tool-calling or long-prompt benchmark of Large 4.
- Legal status of EU-US transfers (affects only the opt-in route in 4.2).

## Sources

| Tag | URL | Date |
|---|---|---|
| S1 | https://docs.mistral.ai/models (overview and deprecation table) | undated, seen 15 Dec 2026 |
| S2 | https://docs.mistral.ai/models/mistral-large-4-0 ; https://legal.mistral.ai/ai-governance/models/mistral-large-4/ | undated; release dates 6 and 29 Oct 2026 |
| S3 | https://mistral.ai/news/mistral-large-4-oss/ | 29 Oct 2026 |
| S4 | https://docs.mistral.ai/inference/pricing ; https://mistral.ai/pricing/api/ | undated, seen 15 Dec 2026 |
| S5 | https://docs.mistral.ai/inference/regional-inference | undated, seen 15 Dec 2026 |
| S6 | https://mistral.ai/news/regional-inference-open-models-new-compute/ | 11 Aug 2026 |
| S7 | https://docs.mistral.ai/inference/conversations/advanced/prompt-caching | undated, seen 15 Dec 2026 |
| S8 | https://docs.mistral.ai/api/endpoint/responses | undated, seen 15 Dec 2026 |
| S9 | https://docs.mistral.ai/capabilities/function_calling ; https://docs.mistral.ai/api/endpoint/chat | undated, seen 15 Dec 2026 |
| S10 | https://docs.mistral.ai/resources/known-limitations | undated, seen 15 Dec 2026 |
| S11 | https://docs.mistral.ai/studio-api/conversations/structured-output/custom | undated, seen 15 Dec 2026 |
| S12 | https://docs.mistral.ai/inference/batch-processing | undated, seen 15 Dec 2026 |
| S13 | https://docs.mistral.ai/inference/conversations/reasoning ; https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B | undated, seen 15 Dec 2026 |
| S14 | https://docs.mistral.ai/models/model-cards/mistral-moderation-26-03 ; https://docs.mistral.ai/studio/conversations/moderation ; https://legal.mistral.ai/ai-governance/models/mistral-moderation/ | model dated 1 Mar 2026 |
| S15 | https://docs.mistral.ai/models/mistral-embed-23-12 ; https://docs.mistral.ai/api/endpoint/embeddings ; https://docs.mistral.ai/studio-api/search-toolkit/ingestion/embedders | undated, seen 15 Dec 2026 |
| S16 | https://docs.mistral.ai/models/ocr-4-1 ; https://mistral.ai/news/ocr-4/ ; https://docs.mistral.ai/resources/release-note/2026-09-29-ocr-4-0-deprecation | 29 Sep 2026 (deprecation note) |
| S17 | https://mistral.ai/news/voxtral-3/ ; https://www.marktechpost.com/2026/10/20/mistral-voxtral-3-speech-models-voice-agent-sdk/ | 20 Oct 2026 |
| S18 | https://docs.mistral.ai/resources/deprecated/customization | undated, seen 15 Dec 2026 |
| S19 | https://docs.mistral.ai/studio/agents/getting-started/from-agents-api ; https://docs.mistral.ai/studio-api/agents/agent-tools | undated, seen 15 Dec 2026 |
| S20 | https://docs.mistral.ai/deployment/ai-studio/tier | undated, seen 15 Dec 2026 |
| S21 | https://docs.mistral.ai/inference/priority-tier ; https://flowith.io/blog/mistral-priority-tier-sla-rate-limits-guide/ (3rd party) | undated, 2026 |
| S22 | https://status.mistral.ai/ ; https://status.mistral.ai/history | seen 15 Dec 2026 |
| S23 | https://cdn.jsdelivr.net/npm/@mistralai/mistralai@2.3.0/README.md | undated, seen 15 Dec 2026 |
| S24 | https://help.mistral.ai/en/articles/347612-can-i-activate-zero-data-retention-zdr ; https://docs.mistral.ai/admin/monitor-comply/zero-data-retention | undated, seen 15 Dec 2026 |
| S25 | https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training ; https://mistral.ai/cloud/inference/ | undated, seen 15 Dec 2026 |
| S26 | https://legal.mistral.ai/terms/commercial-terms-of-service/ | undated, seen 15 Dec 2026 |
| S27 | https://legal.mistral.ai/terms/privacy-policy/ ; https://www.developersdigest.tech/models/data-retention/mistral (3rd party quote) | undated, 2026 |
| S28 | https://help.mistral.ai/en/articles/347629-where-do-you-store-my-data-or-my-organization-s-data | undated, seen 15 Dec 2026 |
| S29 | https://legal.mistral.ai/terms/data-processing-addendum/ ; https://help.mistral.ai/en/articles/455208-who-are-your-subprocessors-and-how-can-i-stay-updated-on-changes ; https://financegadget.com/providers/mistral/ (3rd-party reading of trust.mistral.ai/subprocessors) | undated, 2026 |
| S30 | https://help.mistral.ai/en/articles/347638-do-you-have-soc-2-or-iso-27001-certification | undated, seen 15 Dec 2026 |
| S31 | https://www.eu-startups.com/2026/09/french-ai-company-mistral-raises-e3-billion-series-d-led-by-samsung-at-over-e21-billion-valuation/ ; https://www.techzine.eu/news/applications/144205/asml-maintains-stake-in-mistral-with-400-million/ | 8-9 Sep 2026 |
| S32 | https://artificialanalysis.ai/models/mistral-large-4 ; https://artificialanalysis.ai/articles/artificial-analysis-intelligence-index-v5 ; https://www.actuia.com/en/news/mistral-large-4-drops-from-38-to-25-on-new-artificial-analysis-index/ | 27 Oct 2026 (index v5); model page undated |
| S33 | https://www.julien.org/blog/industry-perspectives/2026-11-11_mistral-large-4-where-did-the-41-go/ ; https://dev.to/paullovelace/mistral-large-4-is-generally-available-a-1t-parameter-open-weight-model-you-can-download-2hg8 | 11 Nov 2026 |
| S34 | https://venturebeat.com/technology/mistral-large-4-le-chonk-arrives-as-the-top-open-model-outside-china-with-improved-coding-performance-and-63-lower-cost-per-task ; https://suprmind.ai/hub/ai-hallucination-rates-and-benchmarks/ | Oct-Nov 2026 |
| S35 | https://dach.peerbench.ai/ | undated, seen 15 Dec 2026 |
| S36 | https://i6eal.de/en/ki-benchmark-deutsch/ ; https://arxiv.org/html/2606.13111 (MÖVE) | undated; June 2026 |
| S37 | https://github.com/spring-projects/spring-ai/issues/7312 ; https://github.com/BerriAI/litellm/pull/51693 ; https://github.com/netzbegruenung/Gruenerator/pull/5128 | Nov 2026 (exact dates not confirmed) |
| S38 | https://gist.github.com/monperrus/9784f52d5144975fd11be7f642c4a8fc | undated, 2026 |
| S39 | https://www.hetzner.com/ai/inference-api/ ; https://docs.hetzner.com/ai/inference-api/billing/ ; https://docs.hetzner.com/ai/inference-api/api-usage/limits/ ; https://docs.hetzner.com/ai/inference-api/api-usage/compatibility/ ; https://docs.hetzner.com/ai/inference-api/models/models-and-licences/ | Dec 2026 |
| S40 | https://www.scaleway.com/en/pricing/model-as-a-service/ ; https://www.scaleway.com/en/docs/generative-apis/reference-content/supported-models/ ; https://www.scaleway.com/en/docs/generative-apis/reference-content/data-privacy/ ; https://www.scaleway.com/en/docs/generative-apis/faq/ | undated, seen 15 Dec 2026 |
| S41 | https://docs.ionos.com/cloud/ai/ai-model-hub/how-tos/tool-calling ; https://cloud.ionos.com/managed/ai-model-hub ; https://www.bettersorted.de/en/posts/ionos-ai-model-hub-prices (3rd party) | undated; 19 Oct 2026 |
| S42 | https://www.ovhcloud.com/en/public-cloud/ai-endpoints/catalog/ | undated, seen 15 Dec 2026 |
| S43 | https://docs.stackit.cloud/products/data-and-ai/ai-model-serving/basics/available-shared-models/ ; https://docs.stackit.cloud/products/data-and-ai/ai-model-serving/how-tos/integration-of-tool-calling/ ; https://stackit.com/en/products/data-ai/stackit-ai-model-serving | undated, seen 15 Dec 2026 |
| S44 | https://benchlm.ai/hosts/nebius (3rd party) ; https://optinest.de/ai-infrastructure/providers/inference-apis/nebius-token-factory-models-prices-and-data-processing (3rd party) | 7 Dec 2026 |
| S45 | https://docs.llmhub.t-systems.net/plans/ ; https://docs.llmhub.t-systems.net/models/llms/ | prices valid from 1 Aug 2026 |
| S46 | https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-sonnet-5.html ; https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html | undated, seen 15 Dec 2026 |
| S47 | https://workloft.ai/labs/notes/claude-two-regions-2026-08-14.html ; https://pexon.com/blog/claude-anthropic/eu-data-residency (both 3rd party) | 14 Aug 2026; undated |
| S48 | https://azure.microsoft.com/en-us/blog/enterprise-trust-in-azure-openai-service-strengthened-with-data-zones/ | 2026 (exact date not confirmed) |
| S49 | https://www.hetzner.com/dedicated-rootserver/gex45/ ; https://www.hetzner.com/dedicated-rootserver/gex131/ ; https://www.hetzner.com/news/gex131/ ; https://www.hetzner.com/news/new-gpu-server/ | undated; GEX44 launch Mar 2024 |
| S50 | https://wz-it.com/en/blog/best-embedding-models-german/ ; https://gigagpu.com/embedding-speed-gpu-vs-cpu/ ; https://www.ertas.ai/blog/enterprise-data-pipeline-benchmark-report-2026 (all 3rd party) | 2026 |
| S51 | https://localrigcheck.com/mistral-large-4/ ; https://www.qovery.com/blog/self-host-mistral-large-4-coding-agents-gpu-vllm-cost (3rd party) | Nov 2026 |
| S52 | https://www.bancaditalia.it/compiti/operazioni-cambi/cambio/cambi_rif_20261210 | 10 Dec 2026 |
| S53 | https://artificialanalysis.ai/models/mistral-small-4 ; https://artificialanalysis.ai/models/mistral-small-4-non-reasoning | undated, seen 15 Dec 2026 |
| S54 | https://mistral.ai/fr/news/mistral-small-4 | 16 Mar 2026 |
| S55 | https://emit-solution.com/en/blog/eu-hosted-ai-api-comparison (3rd party) | 21 Sep 2026 |
| S56 | https://docs.mistral.ai/models/zai-glm-5-3 | undated, seen 15 Dec 2026 |
| S58 | https://alphasignal.ai/news/mistral-drops-a-responses-api-so-developers-can-ditch-openai-instantly (3rd party) | about late Oct 2026 |
| S59 | https://www.developersdigest.tech/models/embeddings/mistral-embed (3rd party) | 2026 |
| S60 | https://modelavailability.com/models/mistral-ai/mistral-large-4-latest (3rd party) ; https://mistral.ai/news/mistral-large-4-oss/ | 29 Oct 2026 |
