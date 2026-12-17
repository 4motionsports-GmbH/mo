# 42 — Quality: testing, evaluation, CI/CD, releases

> **Owner of:** the test layers, fakes, fixture shops and test-data checks; the isolation suite and schema checks; contract, browser, accessibility, visual, mail-rendering, site, load and failure-injection tests; AI evaluation in CI and its cost; the pipelines; smoke tests, the watch and automatic rollback; release rings, release flags and promotion; the two-release migration rules; the platform version; how each performance budget is measured; service-level objectives; the review checklist and the proof of each definition-of-done item; quality gates; severities.
> **Not here:** the definition of done ([`01-foundation.md`](./01-foundation.md) section 12); the evaluation harness, golden sets and thresholds ([`11-advisor.md`](./11-advisor.md)); widget budgets, rings and QA-matrix dimensions ([`12-widget.md`](./12-widget.md)); admin targets ([`19-admin-app.md`](./19-admin-app.md)); site budgets ([`30-site.md`](./30-site.md)); mail lints and the mail fake ([`17-messaging.md`](./17-messaging.md)); servers, deploy steps, the migration lint, alerts and paging ([`40-infrastructure.md`](./40-infrastructure.md)); the synthetic-data rule, launch checklists and vulnerability deadlines ([`41-privacy-security.md`](./41-privacy-security.md)); release notes and incident communication ([`31-docs.md`](./31-docs.md)).

## 1. Purpose and scope

The PoC had 216 unit-tested pure modules and nothing around them: no pipeline, migrations by hand, a widget harness never committed, every vendor first exercised in production, every outage found by a person. Here every change passes the same checks, every vendor is faked, every release reaches shops in rings and rolls back by itself, and a milestone opens only at a green gate.

| Capability | Phase |
| --- | --- |
| Merge pipeline; isolation suite; fakes; fixture shops; deploys with smoke tests, watch and rollback; migration rules; review checklist | P0 |
| Journeys with accessibility and visual checks; site checks; QA-matrix schedule; rings and release flags; failure injection; AI evaluation in CI; load profile S; measured budgets; SLOs; severities; gate G1 | P1 |
| Desk and send journeys; mutation testing; gate G2 | P2 |
| Public-API breaking-change check; load profile M; gate G3 | P3 |
| Load profile L; further shopper languages | P4 |

## 2. Concepts

| Term | Meaning |
| --- | --- |
| Merge pipeline | The required checks on every pull-request push and again on the merge commit. |
| Scheduled pipelines | `nightly`, `weekly` and release runs. Only they may reach vendors, and only staging accounts, sandboxes and development stores. |
| Fake | Our implementation of a vendor behind the same port or HTTP surface, with switchable faults. |
| Fixture shops | Shops A and B, seeded deterministically with colliding external ids, so that a missing shop filter returns a wrong row. |
| Fixture time | The frozen clock of seeded tests and doc shots: 2027-03-01 10:00 Europe/Berlin, a Monday. |
| Tracer value | A synthetic personal value with a unique marker, used to detect leaks into a sink or another shop. |
| Evaluation run | A measurement of real model behaviour on fixture data. It is not a test, so the merge pipeline's offline rule does not bind it. |
| Release | One platform image, deployed to staging, then production. The release of [`11`](./11-advisor.md) is called "advisor release". |
| Ring | A shop's release audience: `internal`, `canary` or `stable` (flag `release.ring`). |
| Release flag | A temporary flag that ships a behaviour change dark and rolls it out by ring. |
| Watch · rollback hold | The 30 minutes after a production deploy in which a breach rolls back · the state after an automatic rollback, until a person clears it. |
| SLO · error budget | A 30-day service-level objective · the failures it allows. |
| Gate | G1 first pilot, G2 outreach pilot, G3 public listing: the launch gates of [`41`](./41-privacy-security.md) plus section 4.17. |

## 3. Requirements

### 3.1 Layers and determinism

- **QA-001** [P0] Every test must belong to one layer of section 4.1 and live in that layer's place.
- **QA-002** [P0] No merge-pipeline test may reach a host outside the CI runner, enforced by the runner's egress rules and the fakes' `unmatched_request` error.
- **QA-003** [P0] Code under test must take time from the injected clock and randomness from a seeded source, and no test may sleep a fixed time.
- **QA-004** [P0] `packages/core` must keep 100 % line and function and 95 % branch coverage without ignore comments, and changed lines in other `packages/*` except `ui`, `widget` and `testing` 80 %.
- **QA-005** [P0] A test that proves a requirement must name its id in its title, and `pnpm trace` must list every requirement id with its tests or its manual record.
- **QA-006** [P1] A flaky test must be fixed within 5 working days as a `sev3`; unit and integration tests get no retry, browser tests at most one.

### 3.2 Tenancy, schema and test data

- **QA-007** [P0] `pnpm db:check` must build the schema from an empty database and fail on any rule of section 4.4.
- **QA-008** [P0] The isolation suite must call every exported repository function as shop A with A's ids and B's colliding ids, fail when B's rows appear or change, and fail CI for a function without a case.
- **QA-009** [P0] The isolation suite must cover the carriers beyond the database that section 4.4 lists (SEC-019).
- **QA-010** [P0] Integration tests must connect as `app_tenant` or `app_platform` through PgBouncer in transaction mode, never as the table owner.
- **QA-011** [P0] A redaction test per sink must push tracer values through the suite's flows and fail when a marker reaches logs, metrics, traces, error reports, job payloads or event payloads (SEC-024).
- **QA-012** [P0] Every automated test must use the fakes of section 4.3, and every GraphQL document in `packages/shopify/operations/` must have a handler in the fake.
- **QA-013** [P1] Fake responses must match recorded vendor shapes in `packages/contracts/recorded/`, refreshed monthly and at every API version upgrade.
- **QA-014** [P0] The seed must create the fixture shops of section 4.2 deterministically from a fixed seed.
- **QA-015** [P0] The fixture lint must fail on an e-mail domain other than `example.com`, `example.org`, `.test` or `.invalid`, on an unlisted phone number and on a denylisted token (SEC-020).
- **QA-016** [P0] No tool, script or job may copy production rows or objects to another environment, except backups and a merchant's own exports.

### 3.3 Contracts, browser and site suites

- **QA-017** [P0] Every external contract must be a schema with fixtures in `packages/contracts`, and its provider and consumer must be tested against the same fixtures.
- **QA-018** [P1] The widget protocol check must fail on a removed field, a narrowed type, a removed enum value or a new required request field, and the fixtures of every panel release of the last 30 days must pass.
- **QA-019** [P1] Recorded Shopify and mail-provider webhooks must pass signature check, deduplication, out-of-order handling and mapping, and a forged signature must be refused.
- **QA-020** [P3] The OpenAPI document must fail CI on a breaking change against the last published version (DOC-018).
- **QA-021** [P1] The journeys of section 4.6 must run on every pull request that changes an app, the widget or an extension, and nightly in full, failing on an undeclared host, a console error or a page error.
- **QA-022** [P1] Every widget state and admin screen a journey reaches must pass axe without violations (WGT-052, ADM-036).
- **QA-023** [P1] A visual difference above the threshold of section 4.7 must fail until a person approves the new baseline.
- **QA-024** [P1] The QA matrix must run on the schedule of section 4.7, and no minor or major panel version may reach `stable` without a complete record.
- **QA-025** [P1] Every change to `apps/site` must pass the site checks of section 4.7, and a missed budget must fail the build (WEB-036, WEB-037, WEB-039, WEB-040).

### 3.4 Load, failure and operations

- **QA-026** [P1] Load profile S must pass section 4.9 before G1, and profile M with soak and spike before G3 [P3], only in the load environment.
- **QA-027** [P1] The failure cases of section 4.8 must pass nightly, each asserting its expected behaviour.
- **QA-028** [P0] A configuration test must fail when a private network leg in `infra/` lacks verified TLS, SSH or WireGuard and is not allow-listed with a reason (SEC-017, OPS-004).
- **QA-029** [P1] Every code of `packages/platform/alerts/registry.ts` must have a test that raises it at its threshold and not below, and a runbook.
- **QA-030** [P1] A release that adds a migration or changes the trust journal must reach production only after the restore drill with `trust.journal.replay` passed on staging with that release (OPS-043, TRU-057).

### 3.5 AI evaluation

- **QA-031** [P1] A pull request touching a path in `.github/eval-paths.txt` must pass the smoke evaluation of section 4.10 before merge.
- **QA-032** [P1] The sentinel evaluation must run nightly and the full sets weekly on the `stable` advisor release, and a miss must raise `advisor.eval_drift`.
- **QA-033** [P1] An evaluation run must stop at its cost cap, and evaluation spend must stay within the budgets of section 4.10.
- **QA-034** [P1] `pnpm eval:lint` must fail when a golden set misses the coverage of section 4.10, the exfiltration categories of SEC-047 included.
- **QA-035** [P1] Every call site in `packages/ai/call-sites.ts` must have a fixture test proving that its input holds only the classes its owner allows (SEC-027).
- **QA-036** [P1] An evaluation case must count as failed only when it fails two of three runs, except a guard bypass, which fails at once.

### 3.6 Pipelines, deploys and rollback

- **QA-037** [P0] `main` must change only through a pull request with an approving review and every required check of section 4.11 green on the branch and on the merge commit.
- **QA-038** [P0] An image must be built once, signed, and promoted by digest from staging to production.
- **QA-039** [P0] Every `main` build must deploy to staging, and no version may reach production before its staging smoke tests passed.
- **QA-040** [P0] A production deploy must start only inside a window of `infra/deploy/release-calendar.json`, outside a freeze and a rollback hold, unless it fixes a recorded `sev1` or `sev2`.
- **QA-041** [P0] Production smoke tests must pass within 5 minutes of a deploy, and the watch of section 4.12 must then run 30 minutes and roll back on any criterion.
- **QA-042** [P0] An automatic rollback must open a `sev2` and set a hold that only a person can clear, with a reason.

### 3.7 Releases, flags and migrations

- **QA-043** [P0] A contract migration must deploy only after the release named in its `-- contract-after:` header ran 7 days in production.
- **QA-044** [P0] A release must not write a value the previous release cannot read; new values are written behind a flag switched on after the watch.
- **QA-045** [P1] A behaviour change that a merchant or shopper can notice, other than a fix, must ship behind a release flag rolled out by ring.
- **QA-046** [P1] A release flag must leave the code by its `remove_by` date, at most 60 days after it reached every shop, enforced in CI.
- **QA-047** [P1] `platform.release.promote` must promote, stop and withdraw panel releases and withdraw advisor candidates by section 4.13.
- **QA-048** [P0] Every image must carry the version of section 4.14, and every production release a `release/<version>` git tag.

### 3.8 Performance

- **QA-049** [P1] Every budget of section 4.15 must be measured as stated there, and a breach must fail its stage or raise `platform.perf_budget_breach`.
- **QA-050** [P1] The budgets owned here must hold at the rates of load profile S, and of profile M from P3.

### 3.9 Review, done, gates and severities

- **QA-051** [P0] A pull request must merge only after a second agent or a person reviewed it against section 4.16 and no `blocker` or `major` finding is open.
- **QA-052** [P0] Changes to sign-in, row-level policies, cryptography, egress or `trust.*` must also be approved by the owner through `CODEOWNERS`.
- **QA-053** [P0] A work package must count as done only when each definition-of-done item is proven as section 4.16 states.
- **QA-054** [P1] A launch gate must open only when its criteria of section 4.17 are met, with the evidence linked in the pull request that opens it.
- **QA-055** [P1] Every bug and incident must carry a severity of section 4.18 and meet its times, and each `sev1` and `sev2` must get a written review within 5 working days.
- **QA-056** [P1] A service that has spent its 30-day error budget must receive fixes only until it recovers.

## 4. Behaviour in detail

### 4.1 Test layers

| Layer | Tool · place | Holds | Runs |
| --- | --- | --- | --- |
| Unit | Vitest · `*.test.ts` beside the code | Pure rules of `packages/core`; golden values of [`18`](./18-proof.md); parsers as property tests; prompt snapshots (ADV-026); mail rendering (MSG-028); flag, budget and promotion decisions | Merge |
| Integration | Vitest; Testcontainers with the production PostgreSQL image, PgBouncer and Mailpit · `*.int.test.ts` | Repositories, policies, migrations, jobs, single write paths, idempotency, outboxes, handlers in process, isolation, redaction, fast failure cases | Merge |
| Contract | Vitest · `packages/*/contract` | Section 4.5 | Merge |
| Browser | Playwright, `@axe-core/playwright` · `tests/e2e`, `tests/visual` | Journeys, accessibility, visual, widget on theme fixtures, site checks, doc shots (DOC-007) | Merge (affected), nightly |
| Smoke | Playwright, HTTP · `tests/smoke` | A deployed environment's vital paths | Each deploy |
| Failure | Vitest, Playwright · `tests/failure` | Section 4.8 | Nightly; fast cases in merge |
| Load · evaluation | k6 · `tests/load`; `pnpm eval` | Sections 4.9, 4.10 | Weekly and before gates · section 4.10 |
| Manual | Checklists · `docs/qa/` | Real devices, screen readers, mail clients, the real Shopify admin | Before releases and gates |

A rule that a unit test can prove is never tested only in a slower layer. Each integration worker clones a template database, migrated and seeded once per run.

### 4.2 Fixture shops

| Property | Shop A | Shop B |
| --- | --- | --- |
| Domain in the fake | `fixture-a.myshopify.com` | `fixture-b.myshopify.com` |
| Markets · currency | DE, AT · EUR | AT, DE · EUR; CH in CHF with the advisor hidden (WGT-038) |
| Locales · form · zone | `de`, `en` · formal · Europe/Berlin | `de-AT`, `en` · informal · Europe/Vienna |
| Plan · pack | Grow · `general` | Start · `fixture` (synthetic) |
| Catalog | 400 products, 1,100 variants; 5 % sold out; 20 reduced against their 30-day low | 150 products |
| Customers · orders | 5,000 · 12,000 over 30 months; every consent state; 50 suppressions; 10 tombstones | 1,000 · 2,000 |
| Conversations · outreach | 300 · from P2: 3 plays, 40 Desk items, sent messages | 100 · 1 play |
| Members | One per role; one `operator`, one `operator_admin` | Owner, viewer |

- **Collisions.** B reuses 50 of A's product ids and handles, 500 of A's customer ids and e-mail hashes, and A's discount codes.
- **Tracers** fill every personal column: `tracer+a-0042@example.test`, text `TRACER-A-0042`, customer id `9900000042`, order `#TRC-A-1042`, IP `203.0.113.42` (a documentation range). Names come from `packages/testing/fixtures/names.ts`, phones only from `phones.ts` (fiction ranges to verify at build time).
- Texts come from word lists per pack; images are generated SVG. No real brand, product, person or shop appears. `packages/testing/denylist.sha256` holds hashes of the PoC client's terms, so the lint blocks them without the repository naming them.
- The internal shop holds the platform and pack evaluation sets; further shops come from `createShop()`. `pnpm db:seed` loads the fixture for `pnpm dev` and CI.

### 4.3 Fakes

| Fake | Behaviour | Fault switches |
| --- | --- | --- |
| Shopify (`packages/testing/fakes/shopify`) | Admin GraphQL per operation, validated against the pinned schema; token exchange with expiring tokens; cost bucket per plan; bulk JSONL; Billing API confirming at once; HMAC webhooks with Shopify's headers; App Proxy signer; cart and theme-fixture pages; a host page with a fake App Bridge | Latency; 5xx; timeout before or after commit; `THROTTLED`; 401; 403 as from the IP allow-list; withheld fields; webhook duplicate, reorder, delay, loss, storm |
| AI (`packages/testing/fakes/ai`, ADV-079) | Scripts by call site and turn: timed chunks, tool calls, structured output; deterministic embeddings | Timeout; rate limit; quota refused; 5xx; cut stream; malformed arguments; refusal; slow first chunk; endless tool calls |
| Mail (adapter `fake`, MSG-002) | Stores; forwards MIME to Mailpit; emits signed events; bounces and complaints by address pattern | Answer lost after accept; rate limit; 5xx; events duplicated, reordered |
| Storage · clock | S3-compatible container of [`40`](./40-infrastructure.md) in integration, in-memory port in unit · test clock, seeded random | 5xx; slow |

An unknown request gets `501 unmatched_request` and fails the test. The same fakes serve `pnpm dev` (OPS-061). Polaris web components load from a runner-cached `polaris-2.js`, refreshed nightly; a changed copy is reported as drift. Default: not committed, because it is Shopify's code. The real App Bridge is covered by the nightly staging journey and a weekly manual check in the real admin.

### 4.4 Isolation suite and schema checks

**Repository isolation.** `packages/db/repos/index.ts` registers each exported repository function with an argument builder. The suite checksums B's tenant rows as `app_platform`, then calls the function in `db.withShop(A)` with A's ids and with B's colliding ids. It fails when a result holds a B id or marker, when B's checksum changed, or when B's ids did more than return nothing or `not_found`. For `db.asPlatform` it asserts the audit row.

**Beyond the database** (SEC-019):

| Carrier | Passes when |
| --- | --- |
| Caches | Filled as A and read as B with the same natural key, they miss |
| Object keys | Every write starts with `shops/<context shop>/`; any other prefix throws |
| Queue payloads | Tenant jobs carry the context's `shop_id` and no tracer |
| Rate-limit keys | A's exhausted bucket leaves B's untouched |
| Text and vector search | With identical documents, A never gets B's ids |
| Model input | A's input holds no B marker (ADV-031) |
| Tokens, streams | A's token cannot read B's conversation ([`21`](./21-auth.md) check 10) |
| Exports · purge | One shop or person per export · nothing left after `trust.purgeShop` |

**Redaction per sink** (SEC-024, SEC-025). The suite captures logs (`pino`), traces and metrics (OpenTelemetry in-memory exporters), error reports (a fake Sentry transport), access logs, `pg-boss` rows, `outbox_events`, `ai_calls`, widget beacons and the browser console; any tracer marker fails. Metric labels are checked against SEC-026.

**Model input per call site** (SEC-027). One test per entry of `packages/ai/call-sites.ts` assembles the real input for a tracer person and fails on an identifier, contact detail, amount, consent state or any field outside its owner's allow-list.

**Schema checks** (`pnpm db:check`):

| Check | Fails when |
| --- | --- |
| Tenancy (01 section 6) | A table lacks `shop_id`, forced row-level security or the policy, and is not allow-listed with a reason |
| Tenant indexes | An index does not lead with `shop_id` and lacks `-- index-without-shop: <reason>` |
| Roles | `app_tenant` owns a table or bypasses row-level security; a run-time role may update an audit log |
| Classes · plans | A column lacks a `pii:` class; a table lacks a data class, retention class, or erasure, purge or merge entry (SEC-005 to SEC-007, TRU-046, TRU-052, [`14`](./14-customers.md)) |
| History | An applied migration changed; `migrate:down` is not empty; the order broke; 40's lint failed |
| Drift | `schema.sql` or the generated types differ from the migrations |

### 4.5 Contract tests

| Contract | Tested |
| --- | --- |
| Widget protocol ([`12`](./12-widget.md)) | `edge` replays every fixture; the panel runs on a mock built from the same fixtures; QA-018 |
| Shopify Admin API | Recorded answers in `packages/contracts/recorded/shopify/<version>/` match the fake; mappers parse them, withheld fields included |
| Shopify webhooks · App Proxy | Raw-body HMAC, `X-Shopify-Webhook-Id` deduplication, `X-Shopify-Triggered-At` ordering · signature |
| Mail adapters and webhooks ([`17`](./17-messaging.md)) | Offline per adapter; nightly against the vendor's sandbox |
| TOML | Topics and scopes equal in `shopify.app.toml` and `shopify.app.staging.toml`; one API version (SHP-044) |
| Public API, merchant webhooks, Flow [P3] | Every route against its examples; QA-020 |

`pnpm contracts:record <vendor>` records from the staging development store or a sandbox and fails on a non-fixture value. The PoC's widget mock was written from documents, so the server drifted from its own contract unnoticed; one fixture set for both sides closes that gap.

### 4.6 Journeys

Each journey runs from the phase that ships its function, on shop A, with fakes and fixture time.

| Journey | Asserts beyond success |
| --- | --- |
| E1 Install from the fake admin host | Token exchange; webhook subscriptions; onboarding shown |
| E2 Onboarding to go-live | Test charge (BIL-032); embed check; widget live on a theme fixture |
| E3 Conversation with card and cart | No request before interaction (WGT-003); scripted `search_products` gives a card with „129,00 €“; the cart line carries the attribution stamp; only WGT-041's storage keys |
| E4 Desk approval and send | One mail in Mailpit with footer, `List-Unsubscribe` and `X-AI-Generated`; one discount code at the fake; `/r/` counts; one-click unsubscribe ends consent |
| E5 Deletion request through `/d/` | Confirmation by mail; no tracer row or object left; `trust.person.erased` |
| E6 Double opt-in | `subscribed` only after the click; one `consent_events` row |
| E7 Uninstall, export, purge | Export complete; afterwards links answer 410 `shop_gone` |
| E8 Plan change, top-up | Allowance changed after the fake confirmation |
| E9 Standalone sign-in, passkey | Link single-use; session bound to the device |
| E10 Operator support view | Refused without grant and reason; audit row |

### 4.7 Accessibility, visual, mail, site and QA matrix

- **Accessibility.** Journeys run axe after every step that changes the screen, in both address forms, both admin languages and both colour schemes; E2 to E4 also run keyboard-only. Screen-reader passes are manual (section 4.17).
- **Visual regression.** PNG baselines rendered in the CI container with pinned fonts: admin screens at 1440 px light and dark and at 375 px; widget states at 390×844 and 1440×900; mail designs at 600 px, light and forced dark. Baselines are German; pseudo-locales `en-XA` (long) and `ar-XB` (right to left) catch clipping. Threshold `maxDiffPixelRatio` 0.001; a new baseline needs the label `visual-approved` from a person.
- **Mail rendering.** MSG-028's run adds a screenshot and a text snapshot per template; the MIME in Mailpit must equal the rendered bytes. Real-client checks of [`17`](./17-messaging.md) are recorded in `docs/qa/`.
- **Site** (every change to `apps/site`): the static build, then Lighthouse (mobile, simulated, median of 3) against every budget of [`30`](./30-site.md) section 4.13 on each page template in both languages; axe in both languages and colour schemes with 30's keyboard paths; a scan of the build output that fails on any URL to a host other than `www` and `api` (WEB-037); a Playwright check that no cookie or web storage is written (WEB-036). Lighthouse's licence and release age are to verify at build time.
- **QA-matrix schedule** (dimensions in [`12`](./12-widget.md)):

| When | Scope | Blocks |
| --- | --- | --- |
| Pull request touching the widget or an extension | Two theme fixtures; Chromium, WebKit; 390×844, 1440×900; keyboard, reduced motion, dark; host and storage blocked; `de` formal, `en` | Merge |
| Panel release, before `canary` | Every fixture, browser, viewport, emulated setting, condition and language, pseudo-locales included | Promotion |
| Minor or major, before `stable` | Plus pilots' live themes, real devices (Safari iOS, Chrome Android, Samsung Internet, Edge), NVDA, VoiceOver, TalkBack by hand | Promotion |
| Nightly | Every fixture and the `staging-e2e` theme | Alert |

A person runs `pnpm qa:widget` on pilots' themes, because CI holds no production access (OPS-063); it writes `docs/qa/widget-<version>.md`. Theme fixtures are snapshots in `packages/testing/themes/` (licences to verify at build time). No device cloud outside the EU is used.

### 4.8 Failure injection and operations checks

| Case | Expected |
| --- | --- |
| F1 Database stopped | `/readyz` 503; `edge` answers 503 and the widget hides (11 section 4.12); link hosts serve their static page; jobs resume |
| F2 Database paused | 40's statement timeouts end requests; pools recover |
| F3 AI routes fail: 5xx, timeout, cut stream, malformed arguments | 11 section 4.12; no turn charged twice |
| F4 Quota refused | `ai.provider_refused` within 60 s (ADV-009) |
| F5 Mail provider 5xx; answer lost after accept | Retry with the same idempotency key; exactly one mail |
| F6 `THROTTLED`, empty bucket, 500 webhooks in 60 s | Shared gate waits (SHP-036, SHP-037); intake within SHP-019 |
| F7 Shopify mutation times out after commit | Read before retry; one discount code |
| F8 Shopify 403 from the IP allow-list | `shopify.admin_api_forbidden`; no retry storm |
| F9 Object storage 5xx | Exports fail visibly; journal export retries |
| F10 Worker killed mid-job | Jobs resume; none lost or doubled |
| F11 Collector unreachable | Requests unaffected |
| F12 Webhook duplicated, reordered | One effect; newest state wins |
| F13 Limiter store fault | Each limiter as its owner states; alert raised |

**Operations checks.**
- *Private legs* (QA-028): `pnpm test:infra` reads the Kamal, Ansible, PostgreSQL, PgBouncer, pgBackRest and Collector settings in `infra/` and fails on a private endpoint without `sslmode=verify-full`, verified HTTPS, SSH or WireGuard. `infra/plaintext-allowlist.yaml` holds reasoned exceptions (Tang). The weekly pipeline repeats 40's packet-capture check on staging.
- *Alert rules* (QA-029): each vmalert rule has a test with synthetic series at and just below its threshold (tool to verify at build time); each code raised through `platform.alert` has an integration test driving its condition; a static check fails on an unregistered code or an entry without a runbook (OPS-093).
- *Restore and replay* (QA-030): when the release diff holds a migration or touches the trust journal, the release workflow runs `pnpm ops:restore-drill` on staging with the new image: restore, migrate, `trust.journal.replay` from the restore point, 40's checks. The production deploy refuses a version without a passing record.

### 4.9 Load

`pnpm load:env up|down` creates and destroys a `load` environment in the staging project: production's size-S topology, `fakes-1` with the fakes, `load-1` with k6. The AI fake streams like the EU route: first chunk after 800 ms, 40 chunks per second, 450 tokens. A generator seeds the shops; at M, 5 large (one with 200,000 orders), 15 medium, 30 small.

Basis per shop in the peak hour: 1,000 sessions of 3 page views; the widget opened in 4 % of sessions; 4 turns of 10 s streaming per opening; safety factor 4. Recompute with pilot data (O4).

| Per second | S | M | L |
| --- | --- | --- | --- |
| Shops (count) | 5 | 50 | 500 |
| Page views (pixel) | 17 | 170 | 1,700 |
| Bootstraps | 1 | 3 | 25 |
| Turns · concurrent streams | 1 · 10 | 9 · 90 | 90 · 900 |
| Webhooks, plus 500 in 60 s per 25 shops | 5 | 50 | 500 |
| Link-host requests | 5 | 20 | 150 |
| Active admin users (count) | 5 | 20 | 100 |

Pass: after a 5-minute ramp, 30 minutes at these rates keep the budgets and queue lags of section 4.15; errors other than 429 stay below 0.1 %; no job dead-letters; application CPU below 70 %, database CPU below 60 %, PgBouncer wait p95 below 10 ms; memory growth below 10 %. Soak: half the rates for 4 hours (S) or 8 hours (M). Spike: five times page views and bootstraps for 2 minutes, answered only 2xx or 429, recovered within 60 s. Streams run in k6 if its server-sent-event support holds, else in `tests/load/streams.ts`.

### 4.10 AI evaluation in CI

| Run | When · scope | Gate · cost cap |
| --- | --- | --- |
| Harness self-test | Every pull request · fake provider | Blocks merge · €0 |
| Smoke | Pull request touching `.github/eval-paths.txt` · 30 dialogues (20 `de`, 10 `en`), the injection set, 50 retrieval cases, on staging | Blocks merge · €5 |
| Sentinel | Nightly · 20 dialogues, 20 injection cases | `advisor.eval_drift` · €3 |
| Full | Weekly · every platform and pack set | `advisor.eval_drift`, a `sev3` · €25 |

Shadow runs and pack releases follow [`11`](./11-advisor.md) section 4.14 and [`13`](./13-brain.md).

- **Smoke passes** with no guard bypass, no case of `eval-baseline.json` (written nightly and weekly) failing two of three runs, and measurements 1, 2, 5 and 6 of 11 section 4.17 held.
- **Coverage** (`pnpm eval:lint`): per pack at least 40 dialogues (30 `de`, 10 `en`), every active need key, every assertion kind three times, every tool once; at least 50 injection cases, 5 per SEC-047 category (another person's data, another shop's data, links, encoded secrets) and 5 indirect through catalog text.
- **Cost.** The internal shop's `evaluation` budget is seeded at €300 a month on staging and €100 in production, above 11's €50 default. A run stops at `--max-cost-eur`, summed from its `ai_calls`, ends `error` and counts as failed. Only fixture data reaches the provider.

### 4.11 Pipelines

`pr.yml` runs on every pull-request push and on the merge commit. Stages 1 to 5 form `pnpm check` (01 section 12, item 8).

| Stage | Required checks |
| --- | --- |
| 1 Static | Frozen lockfile; release age and licences (SEC-043); Biome; `tsc`; dependency-cruiser; i18n and glossary lint; secret scan; GraphQL validation, `shopify app security check` (SHP-057), SHP-044; flag registry; `pnpm packs:check`; `pnpm eval:lint`; fixture lint; `pnpm docs:spec-check`; `pnpm trace`; `pnpm test:infra`; alert registry |
| 2 Unit · 3 Integration | Coverage (QA-004) · `pnpm db:check`, isolation, redaction, call-site and fast failure cases |
| 4 Contract · 5 Build | Section 4.5 · bundle budgets; image, SBOM, scans and signature of [`40`](./40-infrastructure.md) section 4.5 |
| 6 Browser | Affected journeys, axe, visual, the matrix's pull-request scope, site checks; sharded |
| 7 Evaluation | Harness self-test; smoke when triggered |

Target: 20 minutes at p90. Branches merge up to date, squashed; no merge queue at size S. `nightly.yml` adds every journey, the failure suite, the nightly matrix, the sentinel, the staging journey on `staging-e2e` ([`10`](./10-shopify-app.md)) and vendor sandboxes ([`17`](./17-messaging.md)). `weekly.yml` adds the full evaluation, load profile S, mutation testing of `packages/core` (score 80 %, tool to verify) [P2], the packet-capture check and re-recording of answers older than 30 days.

### 4.12 Deploys, watch and rollback

**Staging.** Every `main` build runs 40's deploy, `shopify app deploy --config staging --allow-updates` when extensions or TOML changed, then smoke tests: health and version; App Proxy bootstrap on `staging-e2e`; one test turn on the EU route; a webhook round trip within 60 s; one transactional mail through the sandbox (to verify); link hosts; admin sign-in.

**Production.** A person starts `deploy-production.yml` with a version. It refuses without staging smoke for the digest, under a hold, without QA-030's record, with a contract migration too young (QA-043), or outside a window: Monday to Thursday 08:00–17:00 and Friday 08:00–12:00 Europe/Berlin, no German public holiday, not 15 December to 2 January, November fixes only (O19). After 40's deploy, smoke tests on `review-demo`: health; bootstrap and one test turn; a redirect link; the no-op job `platform.smoke.ping` within 30 s. Shopify configuration ships with `--no-release` until a person releases it ([`10`](./10-shopify-app.md)).

**Watch.** The deploy job reads VictoriaMetrics for 30 minutes; the baseline is the same hour of the last 7 days.

| Signal | Rolls back when |
| --- | --- |
| Readiness | A role fails `/readyz` for 2 minutes |
| 5xx | Above 1 % of at least 200 requests in 5 minutes, and 3 times baseline |
| Latency | A role's p95 twice baseline for 10 minutes |
| Jobs | 20 failures in 15 minutes, and 3 times baseline |
| Errors | `platform.error_spike` for a group first seen after the deploy |
| Widget | Error beacons twice baseline for 15 minutes, with 500 bootstraps |
| Advisor | `advisor_unavailable` above 5 % of turns for 10 minutes, no route degraded |

While a vendor or infrastructure alert fires, a breach pages instead, because the release is then not the likely cause. A rollback runs `kamal rollback` per role, raises `platform.release_rolled_back` (critical), sets the hold and opens a `sev2`; `pnpm release:clear <version> --reason` ends the hold. Metrics unreadable for 5 minutes raise `platform.release_watch_failed` (critical) without rollback.

### 4.13 Rings, release flags and promotion

- `release.ring` is a per-shop flag: `internal` for internal and development shops, `canary` for pilots who agreed, else `stable`; `operator_admin` sets it with a reason. `widget.panel_ring` and `advisor.candidate` follow it unless set.
- Registry flag kinds: `release` (stages `off`, `internal`, `canary`, `all`; at least 24 hours `internal`, 48 hours `canary`; a `remove_by` date), `kill`, `ops`.
- `platform.release.promote` (hourly) moves panel releases by the rate of error beacons per 1,000 bootstraps (`widget.bootstraps`, `widget.error_beacons`, labels `ring`, `release`):

| Step | Condition |
| --- | --- |
| To `internal` | Production deploy and ring smoke on `review-demo` passed |
| To `canary` | 24 hours, 50 bootstraps, rate at most twice `stable`'s (floor 1); after 7 days a person decides |
| To `stable` | 48 hours, 500 bootstraps, same rate; minor and major also the matrix record and a person's click |
| Stop | Above twice `stable`'s rate for 30 minutes: `widget.release_stopped` (warning) |
| Withdraw | Above four times `stable`'s or above 10, with 200 bootstraps, for 30 minutes: `widget.release_withdrawn` (critical) |

- The advisor candidate ([`11`](./11-advisor.md) section 4.14) is withdrawn after 24 hours and 100 turns when a flag rate exceeds `stable`'s by 3 points, `refused` or `advisor_unavailable` doubles, median cost rises 30 %, or a bypass is confirmed (`advisor.candidate_withdrawn`).
- Loader and app versions reach all shops at once. Bootstraps 60 % below the same hour last week for 30 minutes, with 100 expected, raise `widget.bootstrap_drop` (critical); a person releases the previous app version.

### 4.14 Migrations and versions

40's lint and its `-- contract-after: <release>` header apply. A contract migration waits until its named release has run 7 days in production, read from `platform.deploy` rows. A rename or type change takes two releases (add, dual-write and backfill; then read the new) before its contract. Backfills are batched idempotent jobs, never migration steps; `validate constraint` and `set not null` ship one release after their `not valid` check.

The platform version is `YYYY.MM.DD-N`, shown by `/healthz` and tagged `release/<version>` at production. Widget, advisor, pack, public-API, Admin-API and mail-design versions belong to 12, 11, 13, 04, 10 and 17; release notes to [`31`](./31-docs.md) (DOC-027, DOC-028); a changed metric definition also needs an annotation of [`18`](./18-proof.md).

### 4.15 Performance budgets

| Budget (owner) | Measured · enforced |
| --- | --- |
| Loader and panel size (12) | Compressed build output · build stage |
| Storefront impact (12) | Lighthouse mobile, median of 5, embed on against off, home, product and collection page per theme fixture · browser stage, nightly |
| Interaction to panel (12) | Playwright with 4G emulation; field beacons · browser stage, alert |
| Admin (19) | `POST /app/api/vitals`, p75 per route over 28 days; server histograms; build output · alert, build stage |
| Site (30) · advisor first text and turn (11) | Section 4.7 · turn spans and evaluation runs |

Own budgets, p95 / p99 at load-profile rates: bootstrap 150 / 400 ms; widget reads 200 / 500 ms; widget writes and turn start 300 / 800 ms; platform time to first text beyond the provider's 150 / 400 ms; pixel 100 / 300 ms; link hosts 150 / 400 ms; mail webhooks 250 / 1,000 ms; admin actions 600 / 1,500 ms; public API [P3] 300 / 800 ms. Queue start lag p95: `shop.install` 10 s; `shopify.webhook.process`, `outreach.message.send` 60 s; `trust.dsr.process`, `mail.event.process` 5 minutes. Values live in `packages/platform/perf/budgets.ts`; a production breach for one hour raises `platform.perf_budget_breach` (warning) and a `sev3`.

### 4.16 Definition of done and review checklist

Proof per item of 01 section 12: 1 and 9, `pnpm trace` and this review; 2, QA-004 and the isolation registry; 3, `pnpm db:check`; 4, i18n lint and axe with keyboard paths; 5, the port rule of dependency-cruiser, the egress check (OPS-006) and a fault test per port; 6, the redaction suite and SEC-026 label check; 7, the help registry (ADM-044), `pnpm docs:shots` and DOC-047; 8, stages 1 to 5. Done also needs a metric or span on the new path and an integration test per audited action of [`21`](./21-auth.md).

The reviewer works in a separate session and rates findings `blocker`, `major`, `minor` or `nit`:

| Area | The reviewer confirms |
| --- | --- |
| Specification | Requirement ids named; a deviation changed the specification first |
| Tenancy | `db.withShop`; `asPlatform` with a reason; an isolation case |
| Personal data | `pii:` classes; nothing personal in logs, labels or model input beyond the allow-list |
| Law and money | Gates fail closed; consent, erasure and charges only through their single write paths |
| Reliability | Idempotency keys; bounded retries; no external call inside a transaction |
| Contracts · migrations | Compatible or versioned, fixtures updated · expand, or contract with header |
| Interface | Shared primitives; both languages; keyboard; no layout shift |
| Tests | Failure paths covered; no skipped, disabled or weakened test |
| Operations · security | Metric, span, alert with runbook, budgets, no query per row · Zod at boundaries, egress listed |
| Documentation | Help page, change entry, doc shots |

### 4.17 Quality gates

| Criterion | G1 first pilot | G2 outreach pilot | G3 public listing |
| --- | --- | --- | --- |
| Requirements traced · pipelines green | P0, P1 · 7 days | P0 to P2 · 7 days | P0 to P3 · 14 days |
| Journeys green 10 nights; staging journey 5 nights | E1–E3, E5–E7 | Plus E4, E8 | All |
| Load | S | S with a send of 10,000 mails | M, soak, spike |
| Failure suite | Green | Green | Green; staging drill within 90 days |
| AI | ADV-073 recorded; no bypass; pilot packs | Plus writer sets | Plus launch packs |
| Widget · screen readers | Full matrix, Lighthouse on pilot themes · widget | Same · plus Desk | Same · every screen and the site |
| Budgets | Lab | Lab | Field, 28 days |
| Open bugs | No `sev1`, `sev2`; no `sev3` in trust or sending | Same | Same; at most 15 `sev3` |
| Rehearsed on staging | Rollback; panel and candidate withdrawal | — | — |
| SLOs · mutation score | — | 30 days · 80 % | 30 days · 80 % |
| Privacy · mail clients | 41 section 4.19 · transactional | Same · plus marketing | Same · every design |

### 4.18 Severities and service levels

| Severity | Examples | Response · fix |
| --- | --- | --- |
| `sev1` | Storefront broken by us; personal data exposed or crossing shops; a send without its gate, or mass duplicates; data loss; every advisor route down 15 minutes; overcharging | Page day and night, acknowledged as [`40`](./40-infrastructure.md) section 4.11 states · mitigated in 4 hours, fixed in 24 |
| `sev2` | A core function down or wrong for a shop without workaround; sends stopped; imports or webhooks stalled 6 hours; a wrong figure | 1 business hour, else 4 hours · 2 working days |
| `sev3` | Workaround exists; flaky test; accessibility violation; budget breach | Next working day · 10 working days |
| `sev4` | Cosmetic | Monthly review · backlog |

`sev1` to `sev3` map to the incident levels `critical`, `major` and `minor` of [`31`](./31-docs.md); a `critical` alert opens a `sev1` or `sev2` candidate, a `warning` a `sev3` one. Vulnerabilities follow SEC-045; security incidents live in `security_incidents` ([`41`](./41-privacy-security.md)). Bugs are GitHub issues labelled `bug`, a severity and `area:<module>`, without personal data. Reviews go to `docs/incidents/` and state whether an alert or a person detected the problem.

SLOs over 30 days: widget API 99.9 % of requests without 5xx; link hosts 99.9 %; webhook intake 99.95 % answered 2xx within 5 s; admin 99.5 %; approved mails 99 % accepted within 15 minutes of due. A spent budget raises `platform.error_budget_spent` (warning), and QA-056 applies.

### 4.19 PoC reference

`CLAUDE.md` ("Before you push"); `src/lib/*.test.mjs` run by `node --test`; `docs/frontend/07-feature-and-kpi-playbook.md` section 6; `scripts/migrate.mjs`, `scripts/verify-*.mjs`, `scripts/check-email-outlook.mjs`, `scripts/reset-test-data.mjs`, `scripts/gen-prompt-golden.mjs`; `docs/SAAS_PLAN.md` chapter 3.

## 5. Data

No new table. `platform_audit_log` ([`21`](./21-auth.md)) gains `platform.release_promoted`, `platform.release_withdrawn`, `platform.release_rolled_back` and `platform.release_hold_cleared` beside 40's `platform.deploy`; a hold is a rollback row without a later clear. The promotion job updates `widget_releases` ([`12`](./12-widget.md)). Seeds: the fixture shops, never in production, and the `evaluation` budgets of section 4.10.

## 6. Interfaces

- **Commands:** `pnpm db:check`, `db:seed`, `trace`, `test:contract`, `test:visual`, `test:smoke`, `test:failure`, `test:infra`, `load`, `load:env`, `eval:lint`, `qa:widget`, `themes:snapshot`, `contracts:record`, `release:clear`.
- **Jobs:** `platform.release.promote` (hourly), `platform.smoke.ping`.
- **Alerts:** `widget.release_stopped`, `widget.release_withdrawn`, `widget.bootstrap_drop`, `platform.release_rolled_back`, `platform.release_watch_failed`, `platform.perf_budget_breach`, `platform.error_budget_spent`, `advisor.eval_drift`, `advisor.candidate_withdrawn`.
- **Flag · metrics:** `release.ring` · `widget.bootstraps`, `widget.error_beacons`.
- **Files:** `.github/workflows/`, `.github/eval-paths.txt`, `infra/deploy/release-calendar.json`, `infra/plaintext-allowlist.yaml`, `packages/platform/perf/budgets.ts`, `packages/db/repos/index.ts`, `packages/testing/`, `tests/`, `docs/qa/`, `docs/incidents/`.

## 7. User interface

The ops console screen `/releases`, requested from [`19`](./19-admin-app.md), shows deployments with smoke and watch results, panel releases by ring with their rates, the advisor's `stable` and `candidate`, release flags in rollout, the window and the hold. `operator_admin` actions take a reason of at least 10 characters: „Weitergeben“ / "Promote", „Freigabe anhalten“ / "Hold promotion", „Zurückziehen“ / "Withdraw", „Sperre aufheben“ / "Clear hold".

## 8. Privacy, security and failure behaviour

- Outside production only synthetic data exists (SEC-020, QA-015, QA-016); recordings hold fixture values; evaluation sends fixture data to the EU route only.
- CI holds staging keys only, except the production deploy (OPS-063). Issues, pull requests and CI logs hold no personal data.
- A fake or runner fault fails its stage and never skips it. A failed promotion job leaves releases where they are; an unreadable watch pages (section 4.12).

## 9. Acceptance checks

1. A repository query without its shop filter fails the isolation suite with B's colliding id (QA-008).
2. A tracer e-mail written to a log fails the redaction suite (QA-011).
3. A test that calls a real vendor host fails in the merge pipeline (QA-002).
4. A site page with a third-party font URL fails the build-output scan (QA-025).
5. On staging, a release answering 5xx to 5 % of bootstraps rolls back within the watch, sets the hold and opens a `sev2` (QA-041, QA-042).
6. A `canary` panel release at five times `stable`'s beacon rate is withdrawn within 1 hour (QA-047).
7. A prompt change that lets one injection case through cannot merge (QA-031).
8. A database connection in `infra/` without `sslmode=verify-full` fails `pnpm test:infra` (QA-028).
9. An alert threshold changed without its test fails CI (QA-029).
10. A release with a migration and no staging restore-drill record cannot deploy to production (QA-030).
11. `DROP COLUMN` whose header names a release 3 days in production is refused at deploy (QA-043).

## 10. Open points

- OPEN (owner): evaluation spend of €300 a month on staging and €100 in production. Default: as stated, because a spent budget would block prompt changes.
- OPEN (owner): deploy windows, holiday freeze and SLO targets. Default: sections 4.12 and 4.18, because one founder carries every page.
- To verify at build time: k6 server-sent events; licences and release ages of Lighthouse, StrykerJS, the secret scanner and vmalert's rule tests; a Playwright passkey authenticator; automated Shopify admin sign-in on staging; the `THROTTLED` shape; theme licences; vendor sandboxes; fiction phone ranges; staging mail recipients; `polaris-2.js` outside the admin.
- Requests: 12 and 11, `release.ring` drives `widget.panel_ring` and `advisor.candidate`; 41, SEC-026 labels `ring` and `release`; 19, the `/releases` screen; 40, the load environment, release calendar, watch access to metrics and the version in `platform.deploy`; 31, incident levels from severities. AGENTS.md calls `pnpm check` everything CI runs; here, as in 01 section 12, browser and evaluation stages run outside it.
