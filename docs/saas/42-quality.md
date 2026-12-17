# 42 — Quality: testing, evaluation, CI/CD, releases

> **Owner of:** how we know the product works — the test layers and what belongs in each; the fakes, the seeded fixture shops and the test-data checks; the isolation suite and the schema checks; contract, browser, accessibility, visual, mail-rendering, load and failure-injection tests; AI evaluation runs in CI and their cost; the pipelines stage by stage; staging and production deploys, smoke tests, the watch and automatic rollback; release rings, release flags and promotion; the expand-and-contract rules for migrations; version formats; how every performance budget is measured, and the budgets no other chapter owns; service-level objectives; the review checklist; the proof of each definition-of-done item; quality gates per milestone; bug and incident severities.
> **Not here:** the definition of done itself ([`01-foundation.md`](./01-foundation.md) section 12); the evaluation harness, golden-set format, thresholds and shadow-run rule ([`11-advisor.md`](./11-advisor.md)); the pack check ([`13-brain.md`](./13-brain.md)); widget budgets, rings and the QA matrix's dimensions ([`12-widget.md`](./12-widget.md)); admin performance and accessibility targets ([`19-admin-app.md`](./19-admin-app.md)); mail lints and the mail fake ([`17-messaging.md`](./17-messaging.md)); servers, the deploy mechanism, alert delivery and paging ([`40-infrastructure.md`](./40-infrastructure.md)); the synthetic-data rule, privacy launch checklists, vulnerability deadlines and security incidents ([`41-privacy-security.md`](./41-privacy-security.md)); change entries, release notes, status posts and incident communication ([`31-docs.md`](./31-docs.md)).

## 1. Purpose and scope

The PoC had 216 unit-tested pure modules and nothing around them. No pipeline ran them, migrations ran by hand, a 242-check widget harness lived in a scratch folder and was never committed, and the first use of every vendor integration was in production. Every outage was found by a person, late. This chapter makes quality a property of the pipeline: every change passes the same checks, every vendor is faked in tests, every release reaches shops in rings and rolls back by itself, and every milestone opens only when its gate is green.

| Capability | Phase |
| --- | --- |
| Merge pipeline (static, unit, schema, integration, contract, build); isolation suite; fakes for Shopify, AI and mail; the seeded fixture shops; fixture lint; staging deploy with smoke tests; production deploy with watch and automatic rollback; expand-and-contract lint; review checklist | P0 |
| Browser journeys with accessibility and visual regression; widget QA-matrix schedule; widget rings and promotion; release flags by ring; failure-injection suite; AI evaluation in CI with cost caps; load profile S; field measurement of budgets; service-level objectives; severities; gate G1 | P1 |
| Desk and send journeys; exactly-once failure cases at volume; mutation testing of the core; gate G2 | P2 |
| Public-API breaking-change check; load profile M with soak and spike; gate G3 | P3 |
| Load profile L; journeys and golden sets for further shopper languages | P4 |

## 2. Concepts

| Term | Meaning |
| --- | --- |
| Layer | One kind of test with one tool, one place in the repository and one pipeline stage (section 4.1). |
| Merge pipeline | The checks that run on every push to a pull request and again on the merge commit; all are required checks. |
| Scheduled pipelines | `nightly`, `weekly` and `release` runs (section 4.11). Only they may reach a vendor, and only staging accounts, sandboxes and development stores. |
| Fake | Our own implementation of a vendor behind the same port or HTTP surface, with switchable faults (section 4.3). |
| Fixture shops | Shop A and shop B, seeded deterministically, with colliding external ids so that a missing shop filter returns a wrong row (section 4.2). The internal shop holds platform evaluation sets. |
| Fixture time | The frozen clock of every seeded test and doc shot: 2027-03-01 10:00 Europe/Berlin, a Monday. |
| Tracer value | A synthetic personal value with a unique marker (e-mail, name, message text, Shopify customer id, order name, IP address) used to detect leaks into a sink or another shop. |
| Isolation suite | The integration tests that prove shop A cannot read or change shop B, in the database and beyond it (section 4.4). |
| Schema checks | `pnpm db:check`: the foundation's migration check plus the classification, plan and expand-contract rules (section 4.4). |
| Journey | One end-to-end browser test of a merchant or shopper task across processes (section 4.6). |
| Evaluation run | A measurement of real model behaviour on fixture data. It is not a test and is never part of the merge pipeline's offline rule (section 4.10). |
| Release | One platform image with a version of section 4.15, deployed to staging, then production. The advisor's "release" of [`11-advisor.md`](./11-advisor.md) is called "advisor release" here. |
| Ring | The release audience of a shop: `internal`, `canary`, `stable`. Set by the flag `release.ring`. |
| Release flag | A temporary feature flag that ships a behaviour change dark and rolls it out by ring. |
| Watch | The 30 minutes after a production deploy in which signals are compared with their baseline and a breach rolls back (section 4.12). |
| Rollback hold | The state after an automatic rollback: no production deploy until a person clears it with a reason. |
| Expand · contract migration | A migration the previous release can run against · a migration that removes or changes what a previous release used (section 4.14). |
| Load environment | An ephemeral copy of production's topology with fakes, created for a load run and destroyed after it. |
| Severity | `sev1` to `sev4`: the urgency of a bug or incident (section 4.19). |
| SLO · error budget | A service-level objective over 30 days · the failures it allows before releases are limited to fixes. |
| Gate | G1 first pilot, G2 outreach pilot, G3 public listing: the launch gates of [`41-privacy-security.md`](./41-privacy-security.md), with the quality criteria of section 4.18. |

## 3. Requirements

### 3.1 Layers and determinism

- **QA-001** [P0] Every test must belong to one layer of section 4.1 and live in that layer's place, because the pipeline selects suites by layer.
- **QA-002** [P0] No test of the merge pipeline may reach a host outside the CI runner; the runner's egress rules for test jobs and the fakes' "unmatched request" error must enforce it.
- **QA-003** [P0] Code under test must take time from the injected clock and randomness from a seeded source, and no test may wait a fixed wall-clock time.
- **QA-004** [P0] `packages/core` must keep 100 % line and function coverage and at least 95 % branch coverage, with no coverage-ignore comment.
- **QA-005** [P0] Changed lines of a pull request in `packages/*`, except `ui`, `widget` and `testing`, must be at least 80 % covered by unit or integration tests.
- **QA-006** [P0] A test that proves a requirement must name its id in the title, and `pnpm trace` must list every requirement id with its tests or its manual check record.
- **QA-007** [P1] A flaky test must be fixed within 5 working days as a `sev3` bug; unit and integration tests get no retry, browser tests at most one, reported as flaky.

### 3.2 Tenancy and schema

- **QA-008** [P0] `pnpm db:check` must build the schema from an empty database and fail on any rule of section 4.4.
- **QA-009** [P0] The isolation suite must call every exported repository function as shop A, with A's ids and with B's colliding ids, and fail when a result holds a row of B or a row of B changed.
- **QA-010** [P0] An exported repository function without an isolation case must fail CI.
- **QA-011** [P0] The isolation suite must cover cache keys, object keys, queue payloads, rate-limit keys and vector queries as section 4.4 lists them (SEC-019).
- **QA-012** [P0] Integration tests must connect as `app_tenant` or `app_platform` through PgBouncer in transaction mode, never as the table owner, because row-level security and pooling faults only show there.
- **QA-013** [P0] A redaction test per sink must push every tracer value through the flows of the suite and fail when a marker reaches logs, metrics, traces, error reports, access logs, job payloads or event payloads (SEC-024).

### 3.3 Fakes, fixtures and test data

- **QA-014** [P0] `packages/testing` must provide the fakes of section 4.3, and every automated test must use them instead of a vendor (ADV-079, MSG-002).
- **QA-015** [P0] Every GraphQL document in `packages/shopify/operations/` must have a handler in the fake Shopify, and CI must fail when one is missing.
- **QA-016** [P1] Every fake response must match the shape of a recorded vendor response in `packages/contracts/recorded/`, refreshed from the staging development store monthly and at every API version upgrade.
- **QA-017** [P0] The seed must create shops A and B of section 4.2 deterministically from a fixed seed, with the colliding values listed there.
- **QA-018** [P0] The fixture lint must fail on an e-mail domain other than `example.com`, `example.org`, `.test` or `.invalid`, on an unlisted phone number and on a token of the client denylist (SEC-020).
- **QA-019** [P0] No tool, script or job may copy rows or objects from production to another environment, except backups to the backup repositories and a merchant's own exports.

### 3.4 Contracts

- **QA-020** [P0] Every external contract must be a schema in `packages/contracts` with fixtures, and the provider side and the consumer side must be tested against the same fixtures.
- **QA-021** [P1] The widget protocol check must fail on a removed field, a narrowed type, a removed enum value or a new required request field, and the fixtures of every panel release of the last 30 days must pass against the current server.
- **QA-022** [P1] Recorded Shopify webhook payloads of every subscribed topic must pass intake (HMAC over the raw body, deduplication, out-of-order delivery) and their mappers.
- **QA-023** [P1] Recorded webhook payloads of each mail adapter must pass signature check, deduplication and event mapping, and a forged signature must be refused.
- **QA-024** [P3] The generated OpenAPI document must fail CI on a breaking change against the last published version (DOC-018).

### 3.5 Browser suites

- **QA-025** [P1] The journeys of section 4.6 must run in Playwright against the fakes on every pull request that changes an app, the widget or an extension, and nightly in full.
- **QA-026** [P1] Every widget state and admin screen a journey reaches must pass axe with zero violations (WGT-052, ADM-036).
- **QA-027** [P1] Visual regression must compare the screens of section 4.7 with approved baselines, and a difference above its threshold must fail until a person approves the new baseline.
- **QA-028** [P1] The widget QA matrix must run on the schedule of section 4.7, and a minor or major panel version must not reach `stable` without a complete matrix record.
- **QA-029** [P1] A browser test must fail on a request to an undeclared host, a console error or an uncaught page error.

### 3.6 Load and failure injection

- **QA-030** [P1] Load profile S must pass the targets of section 4.9 before G1, and profile M with soak and spike before G3 [P3].
- **QA-031** [P1] Load runs must target only the load environment with fakes, never a vendor, staging's vendor accounts or production.
- **QA-032** [P1] The failure-injection suite of section 4.8 must pass nightly and must assert each case's expected behaviour, not only the absence of a crash.

### 3.7 AI evaluation in CI

- **QA-033** [P1] A pull request that touches a path of `.github/eval-paths.txt` must pass the smoke evaluation of section 4.10 before merge.
- **QA-034** [P1] The sentinel evaluation must run nightly and the full sets weekly on the `stable` advisor release, and a miss must raise `advisor.eval_drift`.
- **QA-035** [P1] An evaluation run must stop at its cost cap of section 4.10, and CI evaluation must stay within €200 a month.
- **QA-036** [P1] `pnpm eval:lint` must fail when a golden set misses the coverage of section 4.10 or the injection set lacks an exfiltration category of SEC-047.
- **QA-037** [P1] Every call site in `packages/ai/call-sites.ts` must have a fixture test proving that its input holds only the classes its owner allows (SEC-027).
- **QA-038** [P1] An evaluation case must count as failed only when it fails two of three runs, except a guard bypass, which fails at its first occurrence.

### 3.8 Pipelines, deploys and rollback

- **QA-039** [P0] `main` must change only through a pull request with every required check of section 4.11 green and an approving review.
- **QA-040** [P0] The merge commit must pass the merge pipeline again before its image is built, because two green branches can merge into a red `main`.
- **QA-041** [P0] An image must be built once, signed, and promoted unchanged by digest from staging to production.
- **QA-042** [P0] Every `main` build must deploy to staging automatically, and no version may deploy to production before its staging smoke tests passed.
- **QA-043** [P0] A production deploy must start only inside a window of `infra/deploy/release-calendar.json`, outside a freeze and without a rollback hold, unless it is a recorded fix for a `sev1` or `sev2`.
- **QA-044** [P0] Production smoke tests must pass within 5 minutes of a deploy, and the watch of section 4.12 must then run 30 minutes and roll back on any of its criteria.
- **QA-045** [P0] An automatic rollback must set a rollback hold that only a person can clear with a reason, and must open a `sev2` incident.

### 3.9 Releases, flags and migrations

- **QA-046** [P0] A migration must pass the expand-contract lint of section 4.14, and a contract migration must deploy only after the release that stopped using its object ran 7 days in production.
- **QA-047** [P0] A release must not write a value that the previous release cannot read; a new value is written only behind a flag switched on after the watch.
- **QA-048** [P1] A change in behaviour that a merchant or shopper can notice, other than a fix, must ship behind a release flag rolled out by ring.
- **QA-049** [P1] A release flag must be removed from code by its `remove_by` date, at most 60 days after it reached every shop, enforced in CI.
- **QA-050** [P1] `platform.release.promote` must promote, stop and withdraw widget panel releases by the rules of section 4.13.
- **QA-051** [P1] An advisor `candidate` must be withdrawn automatically on the criteria of section 4.13 by switching `advisor.candidate` off (ADV-076).
- **QA-052** [P0] Every image must carry the version of section 4.15 and every production release a `release/<version>` tag.

### 3.10 Performance

- **QA-053** [P1] Every budget of section 4.16 must be measured as stated there, and a breach must fail the named stage or raise `perf.budget_breach`.
- **QA-054** [P1] The latency budgets owned by this chapter must hold at the rates of load profile S, and of profile M from P3.
- **QA-055** [P1] Admin web vitals must be collected by our own reporter into metrics, without personal data and without a third-party script (SEC-029).

### 3.11 Review, done, gates and severities

- **QA-056** [P0] A pull request must be merged only after a second agent or a person reviewed it against the checklist of section 4.17 and no `blocker` or `major` finding is open.
- **QA-057** [P0] Changes to sign-in, row-level policies, cryptography, egress or `trust.*` must also be approved by the owner, enforced by `CODEOWNERS` (41 section 4.18).
- **QA-058** [P0] A work package must count as done only when each item of the foundation's definition of done is proven by its check in section 4.17.
- **QA-059** [P1] A launch gate must not open before each of its quality criteria in section 4.18 is met, with evidence linked in the pull request that opens it.
- **QA-060** [P1] Every bug and incident must carry a severity of section 4.19 and be answered and fixed within its times.
- **QA-061** [P1] Every `sev1` and `sev2` must get a written review within 5 working days that states whether an alert or a person detected it.
- **QA-062** [P1] When a service has spent its 30-day error budget of section 4.19, production releases must be limited to fixes until it recovers.

## 4. Behaviour in detail

### 4.1 Test layers

| Layer | Tool | Place | What belongs here | Runs in |
| --- | --- | --- | --- | --- |
| Unit | Vitest | `*.test.ts` next to the code | Pure rules of `packages/core`; golden values ([`18`](./18-proof.md)); token formats; URL parsers as property tests; prompt-layer snapshots (ADV-026); mail rendering and lints (MSG-028); flag, budget and promotion decisions | Merge |
| Integration | Vitest; Testcontainers with the production PostgreSQL image, PgBouncer and Mailpit; fakes in process | `*.int.test.ts` in the package | Repositories, policies, migrations, isolation suite, jobs on `pg-boss`, single write paths, idempotency, outboxes, route handlers called in process, redaction and model-input tests, fast failure cases | Merge |
| Contract | Vitest | `packages/contracts/test`, `packages/shopify/contract`, `packages/mail/contract` | Section 4.5 | Merge |
| Browser | Playwright, `@axe-core/playwright` | `tests/e2e`, `tests/visual` | Journeys, accessibility, visual regression, widget on theme fixtures, doc shots (DOC-007) | Merge (affected), nightly (all) |
| Smoke | Playwright, HTTP | `tests/smoke` | Vital paths of a deployed environment | After each deploy |
| Failure injection | Vitest, Playwright | `tests/failure` | Section 4.8 | Nightly; fast cases in merge |
| Load | k6 | `tests/load` | Section 4.9 | Weekly, before gates |
| Evaluation | `pnpm eval` | `packages/ai/eval`, packs | Section 4.10 | Triggered, nightly, weekly |
| Manual | Checklists | `docs/qa/` | Real devices, assistive technology, real mail clients, the embedded app in the real Shopify admin | Before minor widget promotions, design launches, gates |

A rule that a unit test can prove is never tested only in a slower layer. Integration workers each clone a template database that is migrated and seeded once per run.

### 4.2 Fixture shops

| Property | Shop A | Shop B |
| --- | --- | --- |
| Shopify domain (inside the fake) | `fixture-a.myshopify.com` | `fixture-b.myshopify.com` |
| Country · markets · currency | DE · DE, AT · EUR | AT · AT, DE, and CH in CHF where the advisor is hidden (WGT-038) · EUR |
| Locales · address form · time zone | `de`, `en` · formal · Europe/Berlin | `de-AT`, `en` · informal · Europe/Vienna |
| Plan · pack | Grow · `general` | Start · `fixture` (a synthetic second pack) |
| Catalog | 400 products, 1,100 variants, 5 % sold out, 20 reduced against their 30-day low | 150 products |
| Customers · orders | 5,000 · 12,000 over 30 months; every consent state; 50 suppressions; 10 tombstones | 1,000 · 2,000 |
| Conversations · outreach | 300 with cards, carts, handovers, analyses · from P2: 3 plays, 40 Desk items, sent messages with events | 100 · 1 play |
| Members | One per role; one `operator`, one `operator_admin` | Owner, viewer |

- **Collisions by design.** B reuses 50 of A's Shopify product ids and handles, 500 of A's Shopify customer ids and e-mail hashes, and A's discount-code strings.
- **Tracer values** fill every personal column, marked per shop: `tracer+a-0042@example.test`, message text `TRACER-A-0042`, customer id `9900000042`, order name `#TRC-A-1042`, IP `203.0.113.42` (a documentation range). Names come from the fixed list `packages/testing/fixtures/names.ts`.
- Products, texts and images are generated from word lists per pack; images are SVG placeholders. No real brand, product, person or shop appears.
- Phone numbers come only from `packages/testing/fixtures/phones.ts`. To verify at build time: number ranges reserved for fiction in Germany and Austria.
- The client denylist `packages/testing/denylist.sha256` holds hashes of lower-cased tokens (the PoC's client name, domains, persona, product vocabulary), so the fixture lint blocks them without the repository naming them.
- The internal shop (`shops.is_internal`) holds the platform and pack evaluation sets. Tests that need further shops create them with `createShop()`.
- `pnpm db:seed` loads the fixture for `pnpm dev` and CI. Volume data for load runs is generated separately (4.9).

### 4.3 Fakes

| Fake | Place | Behaviour | Fault switches |
| --- | --- | --- | --- |
| Shopify | `packages/testing/fakes/shopify` | Admin GraphQL for every operation document, validated against the pinned schema; token exchange with expiring access and refresh tokens; cost bucket and restore rate per plan; bulk operations with JSONL; Billing API whose confirmation returns at once; webhook sender with HMAC and Shopify's headers; App Proxy signer; storefront cart endpoints and pages for theme fixtures; a host page with a fake App Bridge | Latency; 5xx; timeout before or after a mutation took effect; `THROTTLED`; 401; 403 as from the IP allow-list; fields withheld as `null` plus error; webhook duplicate, reorder, delay, loss, storm |
| AI provider | `packages/testing/fakes/ai`, the third `AiProvider` adapter (ADV-002) | Scripts keyed by call site and turn: timed text chunks, tool calls, structured output; deterministic embeddings; moderation results | Timeout; rate limit; quota refused; 5xx; cut stream; malformed tool arguments; refusal; slow first chunk; endless tool calls |
| Mail provider | adapter `fake` of `packages/mail` (MSG-002) | Accepts and stores; forwards the MIME to Mailpit; emits signed events; bounces and complaints by recipient pattern (`bounce+…@example.test`) | Answer lost after accept; rate limit; 5xx; event duplicate and reorder |
| Mailpit | Container | SMTP sink with an API; tests open mails and follow links like a person | — |
| Object storage | In-memory storage port | Key prefixes and SSE-C headers checked | 5xx; slow |
| Clock, randomness | `packages/platform` | Test clock set and advanced by tests; seeded random | — |

- A fake answers an unknown request with `501 unmatched_request`, which fails the test (QA-002). The same fakes serve `pnpm dev` (OPS-061).
- **Embedded app in tests.** The fake App Bridge implements only the `shopify` calls the app uses (session token, toast, save bar, navigation, `s-app-window`). Polaris web components load from a copy of `polaris-2.js` in the runner's cache, refreshed nightly; a changed copy is reported as vendor drift and its baselines are approved in a pull request. Default: the copy is not committed, because it is Shopify's code.
- The real App Bridge is covered by the nightly staging journey against `staging-e2e` and by a weekly manual check in the real admin (section 10).

### 4.4 Isolation suite and schema checks

**Repository isolation.** `packages/db/repos/index.ts` registers every exported repository function with an argument builder. For each one the suite:

1. Stores a checksum of shop B's rows in every tenant table (as `app_platform`).
2. Calls the function in `db.withShop(A)` with A's ids, then with B's colliding ids.
3. Fails when a result holds a B marker or id, when B's checksum changed, or when the call with B's ids did more than return nothing or throw `not_found`.
4. For `db.asPlatform` functions, asserts the audit row with reason and touched shop ids.

**Beyond the database** (SEC-019, 41 section 4.8):

| Carrier | Passes when |
| --- | --- |
| In-process caches | Filled as A and read as B with the same natural key, they miss |
| Object keys | Every write through the storage port starts with `shops/<context shop>/`; any other prefix throws |
| Queue payloads | Every tenant job schema has `shop_id`, enqueue throws on a mismatch with the context, and no payload holds a tracer |
| Rate-limit keys | Exhausting A's bucket leaves B's untouched |
| Search | With identical documents in both shops, A's text and vector search never return B's ids |
| Model input | A's assembled input holds no B marker (ADV-031) |
| Tokens and streams | A's bootstrap token cannot read B's conversation ([`21`](./21-auth.md) check 10) |
| Exports · purge | An export holds one shop or one person · after `trust.purgeShop` no row or object of the shop remains |

**Redaction per sink** (SEC-024, SEC-025). The suite captures each sink in memory: the `pino` stream, OpenTelemetry's in-memory span and metric exporters, a fake Sentry transport, access logs, `pg-boss` job rows, `outbox_events`, `ai_calls`, widget error beacons and the browser console. Flows run with tracer values; any marker fails the test. Metric labels are checked against SEC-026.

**Model input per call site** (SEC-027). One test per entry of `packages/ai/call-sites.ts` assembles the real input for a seeded person who carries tracer values. It fails on an e-mail, phone, postal address, order number, amount, Shopify id, person id, value tier or consent state, and on any field outside the allow-list of the call site's owner chapter.

**Schema checks** (`pnpm db:check`):

| Check | Fails when | Rule owner |
| --- | --- | --- |
| Tenancy | A table lacks `shop_id uuid not null`, forced row-level security or the `tenant_isolation` policy, and is not in `packages/db/platform-tables.ts` with a reason | [`01`](./01-foundation.md) section 6 |
| Tenant indexes | An index of a tenant table does not start with `shop_id` and lacks `-- index-without-shop: <reason>` | Here |
| Roles | `app_tenant` owns a table or has `BYPASSRLS`; a run-time role may `UPDATE audit_log` | 01, [`21`](./21-auth.md) |
| Classes · inventory | A column lacks a `pii:` class or is `pii:sensitive`; a personal table lacks a data class | SEC-005 to SEC-007 |
| Retention · plans | A table lacks a retention class, an erasure-plan, purge-plan or merge-plan entry | TRU-046, TRU-052, [`14`](./14-customers.md) |
| History | An applied migration changed, `migrate:down` is not empty, or the order is broken | [`40`](./40-infrastructure.md) |
| Expand-contract | Section 4.14 | Here |
| Drift | `schema.sql` or the generated query types differ from what the migrations produce | Here |

### 4.5 Contract tests

| Contract | Source of truth | Tested |
| --- | --- | --- |
| Widget protocol and stream events | `packages/contracts/widget` ([`12`](./12-widget.md)) | `edge` replays every fixture; the panel runs against a mock generated from the same fixtures; the fixtures of the last 30 days of panel releases pass against the current server (QA-021) |
| Shopify Admin API | Pinned schema; `packages/contracts/recorded/shopify/<version>/` | The fake's answers match recorded shapes; mappers parse recorded answers, withheld fields included (QA-015, QA-016) |
| Shopify webhooks · App Proxy | Recorded deliveries · recorded proxy requests | Raw-body HMAC, `X-Shopify-Webhook-Id` deduplication, ordering by `X-Shopify-Triggered-At`, every topic's mapper · signature and timestamp (QA-022) |
| Mail adapters and their webhooks | `packages/mail/contract` and recorded vendor answers ([`17`](./17-messaging.md)) | Each adapter offline; nightly against the vendor's sandbox (QA-023) |
| TOML configuration | `shopify.app.toml`, `shopify.app.staging.toml` | Every topic and scope in both; one API version everywhere (SHP-044) |
| Public API, merchant webhooks, Flow triggers [P3] | Zod schemas → OpenAPI ([`04`](./04-api.md)) | Every route against its examples; breaking-change diff (QA-024) |

`pnpm contracts:record <vendor>` records answers from the staging development store or a vendor sandbox and fails on any value that is not a fixture value. The PoC's widget mock was built from documents, so the server could drift from its own contract unnoticed; testing the provider side against the same fixtures closes that gap.
