# Supporting tools for an EU-only TypeScript SaaS on own servers — research brief

Collected on 15 December 2026.

**How.** Three kinds of evidence, marked on every fact:

- **[N] / [G] / [P] — package registries, read directly.** npm metadata and the README, type definitions and manifests inside the published packages [N]; tag lookups through the Go module proxy [G]; PyPI [P]. Primary for versions, release dates, licences, peer dependencies and documented features.
- **[S1]–[S9] — search extracts.** Only nine searches ran before the workflow's shared search budget was used up. Every page fetch failed (vendor hosts such as `better-auth.com`, `glitchtip.com`, `bugsink.com` are outside the session's network allow-list).
- **(bk) — the author's background knowledge (state: mid-2026), not re-verified in this session.** Treat as *not confirmed*. All vendor prices except two, all legal statements and several licences fall here.

Sister briefs: `hetzner-hosting.md` (PostgreSQL, PgBouncer, Kamal, registry), `eu-ai-providers.md`.

## Recommendation

Run everything except two things on the founder's own Hetzner servers, as containers defined in the repository. The two exceptions are the outside uptime probe (must not share the platform's fate) and source hosting.

| # | Need | Choice | Alternative |
| --- | --- | --- | --- |
| 1 | Errors | GlitchTip 6.x self-hosted, fed by the Sentry SDK | Bugsink 2.7 (one container, source-available) |
| 1 | Metrics, logs, traces | OpenTelemetry Collector → VictoriaMetrics + VictoriaLogs + VictoriaTraces, Grafana on top | OpenObserve (one binary) |
| 1 | Uptime and status page | Gatus (YAML in the repository) on a small server at a second EU provider | Uptime Kuma 2 |
| 2 | Site analytics | Self-hosted, cookieless, script limited to URL and referrer: Umami 3 (PostgreSQL only, bk) | Pirsch (German SaaS, server-side API) |
| 2 | Product analytics | Own event table in PostgreSQL; no third-party script in the admin | none (self-hosted PostHog is too heavy) |
| 3 | Own accounts | Better Auth 1.7 in the `admin` process (magic link, passkey, organisations, TOTP), tables in own PostgreSQL | Hand-written sessions with `@simplewebauthn/server` |
| 4 | Queue | pg-boss 12 | Graphile Worker 0.18 |
| 5 | Database access | Kysely 0.29 + dbmate 2.39 + `kysely-codegen`; one `withShop()` transaction helper | Drizzle, once 1.0 is final |
| 6 | Web | React Router **7.18** (not 8) with Shopify's package 4.x; Hono **4.13** for the edge | Fastify 5 |
| 7 | Site and docs | Astro 7 + Starlight 0.43 + Pagefind 1.6 + `starlight-openapi` | Fumadocs 16 |
| 8 | Bots, CDN, DNS | ALTCHA 3 self-hosted + rate limits in PostgreSQL; no CDN in front of the API; Hetzner DNS | Friendly Captcha; Bunny.net |
| 9 | Secrets, CI, scanning | SOPS + age; GitHub with a self-hosted runner on Hetzner; Renovate, OSV-Scanner, Grype | Forgejo + Woodpecker, self-hosted |
| 10 | Support, booking, invoices | Shared mailbox + own feedback table; hosted EU scheduler; German bookkeeping SaaS with ZUGFeRD | Zammad; `@e-invoice-eu/core` in own code |
| 11 | Feature flags | Own tables + typed registry, optional OpenFeature API | flagd |
| 12 | Tests | Vitest 5, Playwright 1.66 + axe, Testcontainers with the production PostgreSQL image, Mailpit, k6 | `node:test` for the pure cores |

Three findings change the existing defaults in `01-foundation.md`:

1. **Pin React Router 7.** `react-router` `latest` is 8.5.4, but `@shopify/shopify-app-react-router` 4.0.6 declares `react-router ^7.6.2` [N].
2. **Start on Hono 4.13.** Hono 5.0.0 appeared on 8 Dec 2026; `hono-openapi` and `hono-rate-limiter` still declare Hono 4 only [N].
3. **Add a release cool-down.** Six of the packages below (pg-boss, Hono, Fumadocs, Renovate, SigNoz, Grafana Alloy) published a release on the collection day or the day before [N][G]. Pin exact versions and use the package manager's minimum-release-age setting (bk: pnpm 10).

## 1. Errors, telemetry, uptime

**Error tracking**

| Product | State | Licence | Needs | Price |
| --- | --- | --- | --- | --- |
| GlitchTip | 6.2 on 22 Jun 2026 (performance monitoring, more OpenTelemetry support); 6.2.2 seen July 2026 [S1][S2] | MIT (one source says BSD) [S2] | PostgreSQL 14+; Valkey/Redis optional [S2] | Self-hosted free; vendor's hosted plan USD 15 per 100k events [S2] |
| Bugsink | 2.7.3 on 8 Dec 2026, Python ≥ 3.11 [P] | PolyForm Shield (source-available; no competing service) [S3] | One container; errors only [S3][S4] | Self-hosted free; hosted: 15k events free, EUR 16 for 75k [S4] |
| Sentry self-hosted | Calendar versions, mandatory upgrade stops [S5] | FSL, future licence Apache-2.0 [S5] | 4 cores, 16 GB RAM, 20 GB disk minimum; errors-only profile about 7 GB [S5] | Free; hardware heavy |

All three accept the Sentry SDK (`@sentry/node` 11.27.0, MIT [N]). Whether SDK major 11 works against GlitchTip 6 is not confirmed. Choice: GlitchTip (open-source licence, PostgreSQL only). Scrub personal data in the SDK's `beforeSend`; tag each event with the shop.

**Metrics, logs, traces**

- OpenTelemetry Collector 0.167.0 (9 Dec 2026) [G]; Node SDK `@opentelemetry/sdk-node` 0.302.0, API 1.10.0 [N]. pg-boss and Better Auth emit OpenTelemetry themselves [N][S8].
- VictoriaMetrics v1.158.0 (4 Dec 2026), Apache-2.0 [G][S6]. VictoriaLogs reached general availability in Q1 2026; its first long-term-support line is v1.52.1 [S6]. VictoriaTraces v0.13.0 (5 Nov 2026) is still 0.x; OTLP ingestion since 0.5.0 [G][S6]. Each runs as one binary without external dependencies [S6]. Enterprise-only: LTS builds [S6].
- OpenObserve: AGPL-3.0, one binary for all three signals [S7]. SigNoz v0.154.1 (15 Dec 2026) needs ClickHouse and ZooKeeper [G][S7]. Grafana stack: Loki v3.7.11, Alloy v1.23.0 [G] — four services, AGPL (bk).
- Choice: the Victoria trio plus Grafana (version not confirmed). A 0.x trace store is acceptable: losing traces loses no business data.

**Uptime from outside, status page**

- Gatus v5.38.0 (28 Oct 2026) [G]: checks and status page from one YAML file — fits "everything as code". Uptime Kuma 2.0 (Oct 2025) added MariaDB and rootless Docker; 2.4.0 seen in 2026; status pages built in, configured in its UI [S9].
- The probe must run outside Hetzner. EU SaaS probes (updown.io, Statuspal; bk) were not researched.

## 2. Analytics without consent

**Legal frame (bk — statute and guidance not re-read; needs the lawyer's confirmation).** Section 25(1) TDDDG requires consent for storing information on the user's device or reading information stored there; section 25(2) exempts only what is strictly necessary for a service the user asked for, and regulators do not count reach measurement as necessary. The consent-free route is therefore to stay outside section 25: no cookie, no local storage, no script that reads device properties. A counter that uses only what the browser sends with every request (IP address, User-Agent, URL, referrer), hashes IP and User-Agent with a salt that rotates daily and discards the raw IP, neither stores nor reads on the device. The EDPB's guidelines 2/2023 read "access" broadly, so a script that collects screen size, time zone or language lists is a risk. The GDPR still applies: legitimate interest, a paragraph in the privacy notice, objections honoured.

| Tool | State | Licence, hosting | Consent under section 25 |
| --- | --- | --- | --- |
| Pirsch | SDK 2.10.1; server-side `hitFromRequest()` needs no script [N] | German SaaS (bk); price not confirmed | No (strongest case: nothing runs in the browser) |
| Plausible | Community Edition v3.2.1 (15 May 2026) [G]; tracker 0.4.7 [N] | Estonian vendor, AGPL, needs ClickHouse (bk); price not confirmed | No on the prevailing reading (bk) |
| Umami | v3.4.0 (17 Sep 2026) [G] | MIT, PostgreSQL only (bk); US vendor, irrelevant when self-hosted | Same |
| Matomo | version not confirmed | GPL, PHP + MySQL (bk) | Only when configured without cookies (bk) |
| PostHog | `posthog-js` 1.461.0 has `cookieless_mode` [N] | Self-hosted "hobby" stack: ClickHouse, Kafka, Redis, PostgreSQL (bk) | Default uses storage: yes |

Choice for the site: self-hosted Umami, script reduced to URL and referrer; no sub-processor. For the admin app: no analytics script; usage events are written server-side into an own table as part of the service and named in the data-processing agreement.

## 3. Authentication

| Option | State (Dec 2026) | Fit |
| --- | --- | --- |
| Better Auth | 1.7.30 (7 Dec 2026), MIT; 1.8 in beta [N]. Core plugins: `organization` (with access control), `two-factor`, `magic-link`, `email-otp`, `admin`, `multi-session`, `jwt`, `captcha`; passkeys in `@better-auth/passkey` (SimpleWebAuthn 13); SSO and SCIM packages; bundled Kysely adapter, `pg ^8` [N]. Telemetry is off unless `BETTER_AUTH_TELEMETRY` is set [N]. The project joined Vercel on 7 Jul 2026; security release on 3 Nov 2026 [S8] | Library in our process, tables in our PostgreSQL: no extra service, no sub-processor |
| Auth.js | `next-auth` 4.24.15 (20 Jul 2026); v5 still beta.32 [N]; maintenance reported to sit with the Better Auth team [S8, secondary] | Do not start on it |
| Lucia | 3.2.2 deprecated on npm; `oslo` deprecated in favour of oslojs [N] | Guidance is to write sessions yourself |
| Hanko | `hanko-elements` 3.2.1 (MIT) [N]; German vendor, separate Go backend (bk) | Extra service |
| Zitadel, Ory Kratos, Keycloak | Kratos 26.2.0, Keycloak 26.8.2 (admin client versions) [N]; Zitadel version not confirmed, AGPL since v3 (bk) | Identity servers; oversized here |

The main sign-in stays Shopify's session token, verified by Shopify's package. Better Auth serves only the standalone console, agency users and the ops console: e-mail link plus passkey, TOTP as second factor for operators, organisation = shop or agency. Its tables are global: put them in an `auth` schema outside row-level security and map both sign-in routes to one internal principal. Pin the exact version (30 patch releases since 1.7.0 on 18 Aug 2026 [N]). Alternative if its schema or the Vercel stewardship is unwanted: own sessions table, `@simplewebauthn/server` 14.2.0, `otpauth` 9.6.0, `jose` [N].

## 4. Queue in PostgreSQL

| Feature | pg-boss 12.42.1 (15 Dec 2026, MIT) [N] | Graphile Worker 0.18.1 (2 Dec 2026, MIT) [N] |
| --- | --- | --- |
| Runtime | Node ≥ 22.12, PostgreSQL ≥ 13 | Node ≥ 22.18 |
| Cron | Cron and RRULE schedules | Crontab with backfill |
| Retries | `retryBackoff` (exponential with jitter), `retryDelayMax` | Fixed formula `exp(min(attempts,10))` seconds, `maxAttempts` |
| Dead letters | Dead-letter queue per queue, redrive with preview | None; failed jobs stay in the table |
| Singleton, throttle | Policies `standard`, `short`, `singleton`, `stately`, `exclusive`, `key_strict_fifo`; `singletonKey`, `singletonSeconds` | `jobKey` with `replace`, `preserve_run_at`, `unsafe_dedupe` |
| Per-tenant fairness | `group: { id, tier }` with `groupConcurrency` (across nodes) and `localGroupConcurrency` | Named queues run serially; flags to skip jobs |
| Transactional enqueue | Yes; adapters for Kysely, Drizzle, Knex, Prisma | Yes, `add_job()` in SQL |
| Monitoring | `@pg-boss/dashboard` 2.0.0 (MIT, mountable in an existing server); OpenTelemetry traces and metrics; paid Pro adds roles, audit log, alerts | No built-in interface (bk) |

BullMQ 6.7.14 [N] needs Redis (bk) and is out. Choice: pg-boss. Notes: one maintainer and a fast release rhythm (42 minors of v12 since 9 Nov 2025) [N]; `LISTEN` needs a direct connection, not PgBouncer (see `hetzner-hosting.md`); use the shop id as `group.id`.

## 5. Database access with row-level security

- **Kysely** 0.29.9 (12 Nov 2026), MIT, Node ≥ 22; 0.30 in beta [N]. A query builder; row-level security stays in SQL.
- **Drizzle** 0.45.4 (8 Oct 2026), Apache-2.0. Version 1.0 is at rc.6 (20 Nov 2026) after release candidates since at least May; the table API is changing (deprecation notes in 0.45). It can declare policies in TypeScript (`pgPolicy`, `pgRole`, `enableRLS`) [N].
- **Plain SQL**: `postgres` 4.3.0, `pg` 8.23.1; typed helpers PgTyped 2.4.3, Slonik 49.15.0 [N].
- **Per-transaction tenant.** None of them sets the tenant automatically. The pattern (bk, standard PostgreSQL): the application role is not the table owner and has no `BYPASSRLS`; tables use `FORCE ROW LEVEL SECURITY`; one helper `withShop(shopId, fn)` opens a transaction and first runs `select set_config('app.shop_id', $1, true)` — the function form takes a bind parameter, `SET LOCAL` does not. Forbid the root database handle outside that helper by lint rule. This is safe under PgBouncer transaction pooling.
- **Migrations.** dbmate 2.39.0 (9 Dec 2026), MIT, one binary plus npm wrapper: plain SQL files, `--strict` fails on out-of-order files, `--migration-lock` serialises concurrent runs on PostgreSQL, `transaction:false` for concurrent index builds, `schema.sql` dump for review, `dbmate wait` [N][G]. Forward-only by convention: empty `migrate:down`, checked in CI. Others: node-pg-migrate 9.0.1, graphile-migrate 1.4.1, Atlas v1.4.0 [N][G]. Types: `kysely-codegen` 0.20.0 [N].

## 6. Web framework (non-Shopify aspects)

- **React Router.** 8.0.0 on 17 Jun 2026, `latest` 8.5.4; the 7 line is maintained (7.18.7, 24 Nov 2026) [N]. Shopify's package had three majors between August and October 2026 (4.0.0 on 21 Oct); 4.0.6 requires `react-router ^7.6.2`, Node ≥ 22 [N].
- **Hono.** 5.0.3 (14 Dec 2026), 4.13.27 maintained, Node ≥ 22.12. `streamSSE` ships in `hono/streaming`; a `hono/testing` helper exists. Peer ranges: `@hono/node-server` 2.1.13 and `@scalar/hono-api-reference` accept 4 and 5; `@hono/zod-openapi` 1.6.4 `>=4.10`; `hono-openapi` 1.6.0 and `hono-rate-limiter` 0.5.4 only 4 [N].
- **Fastify** 5.12.9 (11 Dec 2026), MIT; 6.0 in alpha; `@fastify/rate-limit` 11.3.0 [N].
- **Streaming.** Send a heartbeat comment and disable proxy buffering; idle timeouts of kamal-proxy and the load balancer are to verify (bk).
- **Runtime.** Node 24.24.0 and 26.15.0 exist; which is Active LTS is not confirmed. TypeScript `latest` is 7.0.2 since 8 Jul 2026; React 19.3.1, Vite 8.4.4, Zod 4.6.7 [N].

## 7. Website and documentation

| Tool | State [N] | Assessment |
| --- | --- | --- |
| Astro + Starlight | Astro 7.5.1 (11 Dec 2026; majors 6 and 7 both in 2026). Starlight 0.43.3, still 0.x, peer `astro ^7.2.10`, ships Pagefind and interface translations for 37 locales including de, fr, nl, it, es, pl. `starlight-openapi` 0.27.2 renders OpenAPI 3.0/3.1. Pagefind 1.6.0 (1 Nov 2026) builds a static index | Static output, marketing pages and docs in one project, search without a service |
| Docusaurus | 3.10.2 (10 Jul 2026); v4 only as canary | Mature i18n and versioning; search needs a plugin; weak for marketing pages |
| VitePress | 1.6.4 (5 Aug 2025); 2.0 at alpha.21 | Stable line stands still |
| Fumadocs | 16.20.6 (15 Dec 2026); needs React 19.2 with Next 16, React Router 7/8 or TanStack; `fumadocs-openapi` 12.6.14 | Best API reference; needs an application server |

Choice: Astro static with locale-prefixed routes, Starlight under `/docs` and `/hilfe`, API reference from the OpenAPI file that Hono generates (alternative renderer: Scalar 1.88.1, MIT [N]). Pin Starlight's minor.

## 8. Bots, CDN, DNS

- **ALTCHA** widget 3.9.0, `altcha-lib` 2.10.0, MIT. Proof of work, self-hosted, no cookies; v3 adds Argon2 and scrypt and a code challenge with audio; the vendor claims WCAG 2.2 AA [N]. Nothing leaves our servers.
- **Friendly Captcha** (German vendor, bk): SDK 1.1.5, server SDK 0.3.1, EU endpoint `eu.frcapi.com` [N]. Hosted, so a sub-processor; price not confirmed. **Cap**: `@cap.js/server` 4.0.5, Apache-2.0 [N]. mCaptcha: highest tag v0.1.0, February 2024 [G].
- Proof of work raises cost only. Add rate limits (`rate-limiter-flexible` 11.8.0 [N]), a honeypot field and e-mail confirmation.
- **CDN and DDoS.** Bunny.net (Slovenia, bk): prices, EU-only routing and its shield product are not confirmed. A CDN in front of the API terminates TLS and becomes a sub-processor; start without one and keep it as an option for the site and the widget bundle.
- **DNS.** Hetzner DNS is generally available inside the Hetzner Cloud API since 10 Nov 2025 (zones, record sets), covered by `hcloud-go` 2.54.0 and therefore the OpenTofu provider [G]. Alternatives: Bunny DNS, deSEC (bk).

## 9. Secrets, CI, registry, scanning

- **Secrets.** SOPS v3.13.3 (23 Jul 2026), age v1.4.0 (1 Dec 2026) [G]. OpenBao (see `hetzner-hosting.md`) is a server to run and unseal; Infisical needs PostgreSQL and Redis (bk). Neither at this size.
- **Source and CI.** GitHub is a US service; it holds code, not personal data. A self-hosted runner on Hetzner keeps builds and deploy credentials in the EU. GitHub's announced per-minute charge for self-hosted runners: state not confirmed. EU-only alternative: self-hosted Forgejo (version not confirmed) with Woodpecker v3.21.0 [G] — one more service to patch. Codeberg is for open-source projects (bk).
- **Registry.** `distribution` v3.1.4 (8 Dec 2026) or Zot v2.1.24 on Object Storage; Harbor v2.15.4 is too large [G]. See `hetzner-hosting.md`.
- **Scanning.** Renovate 45.38.0 (AGPL, run as a CLI job) [N]; OSV-Scanner v2.7.1; Grype v0.122.1 with Syft v1.57.2; Trivy v0.77.0; cosign v3.1.6 [G]. Pin every CI action by commit hash (bk: Trivy's action was compromised in March 2026).

## 10. Support, booking, invoices

- **Help desk.** Zammad (German, AGPL, needs Elasticsearch), FreeScout (PHP + MySQL), Chatwoot (Rails + Redis) (all bk; versions not confirmed); Libredesk v1.0.3 [G]. For the pilot phase none: a shared mailbox at the EU mail host and an in-app form writing to an own table. Public idea board later: Fider v0.42.0 (1 Dec 2026) [G].
- **Demo booking.** The highest tag seen in Cal.com's public repository is v6.2.0 (1 Mar 2026) [G], consistent with the reported move to closed source with an MIT community edition (bk). Hosted EU schedulers (Zeeg, meetergo; bk): prices not confirmed.
- **Invoices.** Legal dates (bk): German businesses must be able to receive e-invoices since 1 Jan 2025; issuing becomes mandatory on 1 Jan 2027 above EUR 800,000 prior-year turnover and on 1 Jan 2028 for all. Use a German bookkeeping SaaS with ZUGFeRD/XRechnung output and DATEV export (sevdesk, Lexware Office, easybill; bk, prices not confirmed). For automated invoices later: `@e-invoice-eu/core` 3.4.4 — Factur-X/ZUGFeRD in all profiles including XRechnung, UBL, CII, PDF/A [N].

## 11. Feature flags

No vendor is needed. A typed registry in code holds every flag with its default; `feature_flags` (global) and `shop_flags` (per shop) override; plan entitlements are separate. Evaluation is in-process with a short cache; changes are audited; kill switches work without a deploy. Optional facade: `@openfeature/server-sdk` 1.23.0 (Apache-2.0) [N]. File-based alternatives: flagd v0.19.0, GO Feature Flag v1.59.1 [G]. Servers: `unleash-server` 8.4.0 (AGPL-3.0-or-later) [N]; Flagsmith v2.284.0, Flipt v1.62.1 [G].

## 12. Testing

- **Runner.** Vitest 5.1.2 (25 Nov 2026; 5.0.0 on 3 Sep 2026), Vite 6.4–8 [N]. `node:test` suits pure cores, but one runner for React, Preact and server code is simpler.
- **Browser.** Playwright 1.66.0 (10 Dec 2026); `@axe-core/playwright` 4.14.1 (MPL-2.0) [N].
- **PostgreSQL.** Testcontainers 12.2.3 with `@testcontainers/postgresql` [N], running the production image so extensions and row-level security match; connect as the non-privileged role. PGlite 0.6.3 embeds PostgreSQL 19.0 but is "single user/connection" [N]: unsuitable for isolation, pooling and queue tests.
- **Mail.** MJML 5.4.1 [N]; snapshot HTML and text; Mailpit v1.35.1 (13 Dec 2026) as SMTP sink with an API (`mailpit-api` 2.3.0) [G][N]. Real-client checks (GMX, Web.de, T-Online, Outlook, Apple Mail) stay manual.
- **Load.** k6 v1.8.3 (13 Nov 2026), AGPL [G][N]; server-sent-event support is to verify.

## Summary table

| Need | Choice | Why | Runs where | Personal data? | Sub-processor? |
| --- | --- | --- | --- | --- | --- |
| Errors | GlitchTip | MIT, PostgreSQL only, Sentry SDK | Monitoring node | Yes (after scrubbing: little) | No |
| Metrics, logs, traces | Collector + Victoria trio + Grafana | Single binaries, Apache-2.0 | Monitoring node | Yes (logs: identifiers only) | No |
| Uptime, status page | Gatus | Configuration as code | Small server, second EU provider | No | No (infrastructure only) |
| Site analytics | Umami self-hosted | Cookieless, PostgreSQL only | Monitoring node | Yes (transient IP) | No |
| Product analytics | Own event table | No script, no consent question | Application database | Yes | No |
| Own accounts | Better Auth | Library, passkey and organisations built in | `admin` process | Yes | No |
| Queue | pg-boss | Dead letters, groups, dashboard | Application database | Yes (payloads: ids only) | No |
| Database access | Kysely + dbmate | SQL stays visible | Application | Yes | No |
| Web | React Router 7 + Hono 4 | What Shopify's package and the middleware support | Own containers | Yes | No |
| Site, docs, search | Astro + Starlight + Pagefind | Static, bilingual | Own container | No | No |
| Bot protection | ALTCHA + rate limits | Self-hosted, accessible | Edge process | Yes (IP for limits) | No |
| DNS | Hetzner DNS | Same API and provider | Hetzner | No | No (existing processor) |
| CDN | None at first | Avoids a TLS-terminating third party | — | — | No |
| Secrets | SOPS + age | No server | Repository | No | No |
| Source, CI | GitHub + own runner | Tooling for coding agents | GitHub (US) / Hetzner | No (rule: no production data) | No |
| Registry | `distribution` on Object Storage | EU-only chain | Hetzner | No | No |
| Scanning | Renovate, OSV-Scanner, Grype | Run as CLI in CI | Own runner | No | No |
| Support, feedback | Mailbox + own table | Nothing to operate | Mail host / database | Yes | Mail host: yes |
| Demo booking | Hosted EU scheduler | Not worth operating | Vendor (EU) | Yes (prospects) | Processor for own contacts, not for shopper data |
| Invoices | German bookkeeping SaaS | E-invoice formats, tax adviser | Vendor (DE) | Yes (business contacts) | Same |
| Feature flags | Own tables | Kill switch without deploy | Application database | No | No |
| Tests | Vitest, Playwright, Testcontainers, k6 | One runner, real PostgreSQL | Own runner | No (synthetic data only) | No |

## Not confirmed / to re-check at build time

- **Every price** except GlitchTip's and Bugsink's hosted plans: Pirsch, Plausible, Friendly Captcha, Bunny.net, uptime SaaS, help desk, scheduler, bookkeeping.
- **Legal:** the reading of section 25 TDDDG for cookieless counting (statute, the regulators' guidance, EDPB guidelines 2/2023); the e-invoice dates and thresholds. Both belong in the lawyer's dossier.
- **Licences marked (bk):** Umami, Plausible CE, Matomo, Grafana, Loki, Zammad, FreeScout, Chatwoot, Fider, Hanko backend, Zitadel, Flagsmith, Flipt v2, `distribution`. GlitchTip: MIT versus BSD.
- **Versions not found:** GlitchTip after 6.2.2, VictoriaLogs, Grafana, Uptime Kuma, Forgejo, Zitadel, Matomo, self-hosted Sentry and PostHog, Zammad, FreeScout, Chatwoot. Go-proxy tag lookups can lag (Umami, Plausible, Cal.com, Flagsmith, Gitea).
- **Compatibility:** Sentry SDK 11 against GlitchTip 6; when Shopify's package accepts React Router 8; Hono 5 support in `hono-openapi` and `hono-rate-limiter`; Vitest 5 with the Shopify template; k6 and server-sent events.
- **Better Auth:** terms of the Vercel move, the Auth.js relationship, content of the 3 Nov 2026 security release, fit of the organisation schema.
- **pg-boss:** behaviour behind PgBouncer transaction pooling, cost of group concurrency at 500 shops.
- **Other:** Active LTS line of Node.js; GitHub's charge for self-hosted runners; Cal.com's licence state; Hetzner's built-in DDoS protection; whether Umami's and Plausible's scripts send anything beyond URL and referrer.

## Sources

| Tag | Source | Date |
| --- | --- | --- |
| N | npm registry, `https://registry.npmjs.org/<package>` (metadata) and the published package contents (README, types, manifest) | seen 15 Dec 2026; release dates as given |
| G | Go module proxy tag lookup, `https://proxy.golang.org/<module path>/@latest`; for Hetzner DNS the changelog in `github.com/hetznercloud/hcloud-go/v2` v2.54.0 | seen 15 Dec 2026; tag dates as given |
| P | https://pypi.org/pypi/bugsink/json | 8 Dec 2026 |
| S1 | https://glitchtip.com/blog/2026-06-22-glitchtip-6-2-released | 22 Jun 2026 |
| S2 | https://betterstack.com/community/comparisons/better-stack-vs-glitchtip/ ; https://cubeapm.com/blog/glitchtip-pricing-and-review/ (secondary) | 2026, undated |
| S3 | https://www.bugsink.com/blog/new-license-new-pricing/ | undated, seen 15 Dec 2026 |
| S4 | https://betterstack.com/community/comparisons/bugsink-alternatives/ (secondary) | December 2026 |
| S5 | https://docs.sentry.io/server/installation/docker ; https://www.github.com/getsentry/self-hosted/releases ; https://shop.zimaspace.com/pages/sentry-self-hosted-hardware-requirements (secondary) | undated, seen 15 Dec 2026 |
| S6 | https://docs.victoriametrics.com/victoriastack/ ; https://victoriametrics.com/blog/victoriametrics-2026-mid-year-roundup/ ; https://victoriametrics.com/blog/victoriametrics-july-2026-ecosystem-updates/ ; https://pkg.go.dev/github.com/VictoriaMetrics/VictoriaMetrics@v1.149.0 | 2026 |
| S7 | https://openobserve.ai/blog/openobserve-vs-signoz/ (vendor comparison) | 2026 |
| S8 | https://better-auth.com/blog/1-6 (7 Apr 2026) ; https://better-auth.com/blog/better-auth-joins-vercel (7 Jul 2026) ; https://better-auth.com/blog/security-release-2026-11-03 ; https://tech-insider.org/?p=21104 (secondary) | as given |
| S9 | https://heise.de/-10793657 ; https://releasebot.io/updates/louislam/uptime-kuma | Oct 2025; 2026 |
