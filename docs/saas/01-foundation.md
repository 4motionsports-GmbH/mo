# 01 — Foundation

> **Owner of:** the binding technical frame of the product — principles, stack, processes and hostnames, repository layout, the tenancy pattern, conventions, the naming registry, phases, the chapter template and the definition of done.
> **Every other chapter conforms to this one.** Where a chapter and this file disagree, this file wins until it is changed; a change here is a change of the specification and is made first (see [`AGENTS.md`](./AGENTS.md)).
> **Not here:** what is decided or still open ([`00-decisions.md`](./00-decisions.md)), what the product does ([`02-product.md`](./02-product.md)), the full table definitions ([`03-data-model.md`](./03-data-model.md)), the full interface contracts ([`04-api.md`](./04-api.md)).

Facts about vendors (versions, limits, prices) in this file come from the briefs in [`research/`](./research/), collected on 15 December 2026. Re-read a fact at its source before relying on it in code.

## 1. Principles

| # | Principle | What it means in code |
| --- | --- | --- |
| 1 | **EU-only by default** | Personal data that the platform processes is stored in the EU and processed in the EU and the EFTA states by providers headquartered in the EU. Every third-party service is a row in the sub-processor register ([`41-privacy-security.md`](./41-privacy-security.md)) before it is used. The exceptions are named there and nowhere else. |
| 2 | **Multi-tenant from the first table** | A shop is a column, a row-level policy and a test — never a convention (section 6). |
| 3 | **One codebase, four process roles** | `admin`, `edge`, `worker` and the static `site`. One database. No microservices. |
| 4 | **Pure core, I/O around it** | Rules live in dependency-free, unit-tested functions in `packages/core`. Everything that talks to a database, Shopify, a model or a mail provider lives outside it. |
| 5 | **The model proposes, code decides** | Anything with legal or monetary weight — product cards, prices, availability, discount codes, consent, statistics, sending — is enforced by code. A model never computes a number the merchant sees. |
| 6 | **Configuration is data** | Settings, legal attestations, feature flags, plans and jurisdiction rules are rows or versioned files with an author, a date and a history. Environment variables hold infrastructure addresses and secrets only. |
| 7 | **Fail closed where the law is, fail soft everywhere else** | Consent, sending gates, tenant checks and billing limits refuse on doubt. Background work logs and continues. A failure of ours never breaks the merchant's storefront. |
| 8 | **Short transactions** | No transaction stays open across a model call, a Shopify call, a mail-provider call or a stream. |
| 9 | **Everything is reproducible** | Infrastructure, schema, seed data, prompts, vertical packs, plans and legal texts are files in the repository. Nothing is configured by hand in a console and left undocumented. |
| 10 | **Built for people who are not engineers** | No theme code, no terminal, no DNS before the first result. Every step verifies itself and says in plain language what to do next. German and English from the first day. |
| 11 | **Each fact has one owner** | In the specification and in the code: one function applies consent, one erases a person, one checks the sending gates, one file defines the plans. |

## 2. System overview

```
 Shopper's browser                 Merchant                               Platform team
┌──────────────────────┐          ┌───────────────────────────────┐      ┌───────────────┐
│ Theme app extension  │          │ Shopify admin (embedded app)  │      │ Ops console   │
│ loader → panel       │          │ or standalone console         │      │ ops.{{domain}}│
└───┬──────────────┬───┘          └───────────────┬───────────────┘      └───────┬───────┘
    │ App Proxy    │ token, SSE                   │ session token / session      │ passkey
    ▼ (bootstrap)  ▼                              ▼                              ▼
┌───────────────────────────────┐   ┌──────────────────────────────────────────────────────┐
│ EDGE  api.{{domain}}          │   │ ADMIN  app.{{domain}}                                │
│ widget API · public API ·     │   │ merchant app (embedded + standalone) · ops console   │
│ webhook intake · link hosts   │   │                                                      │
└───────────────┬───────────────┘   └───────────────────────────┬──────────────────────────┘
                │   every unit of database work: one short transaction scoped to one shop   │
                ▼                                                                           ▼
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ POSTGRESQL (Hetzner, Germany)  row-level security per shop · vectors · queue · outbox        │
└───────────────────────────────────────────────┬──────────────────────────────────────────────┘
                                                ▼
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ WORKER  imports · sync · facts · drafts · sends · analysis · reports · retention · purge     │
└───────┬───────────────────┬───────────────────────┬──────────────────────┬───────────────────┘
        ▼                   ▼                       ▼                      ▼
   AI provider (EU)    Shopify Admin API      Mail provider (EU)     Object storage (Hetzner)

 Visitor ──▶ SITE  www.{{domain}}  static: landing, pricing, legal, help centre, developer docs
```

### 2.1 Process roles

| Role | Runs | Serves | Scales by | Must survive |
| --- | --- | --- | --- | --- |
| `edge` | `apps/edge` (Node, Hono) | Storefront widget API with streaming, public API, webhook intake (Shopify, mail provider), link hosts (unsubscribe, confirm, redirect, offer, data request) | Instances behind the load balancer; stateless | Admin deploys, worker backlog, a slow model (timeouts), a database outage (widget hides itself; links answer with a static page) |
| `admin` | `apps/admin` (Node, React Router) | The merchant app inside the Shopify admin and as a standalone console; the ops console on its own hostname | Instances; sticky sessions not required | Storefront spikes (separate pool and instances) |
| `worker` | `apps/worker` (Node, queue consumers and schedules) | Everything longer than a request | Concurrency per queue; fair share per shop | Restarts at any point (checkpoints, idempotency keys) |
| `site` | `apps/site` (static files) | Landing page, pricing page, legal pages, help centre, developer documentation | A file server | Everything else being down |

All three Node roles are built from one container image and started with a different command. They share the packages below and never call each other over HTTP; they meet in the database (queue, outbox).

### 2.2 Hostnames

`{{domain}}` is the product domain and `{{link_domain}}` a separate registered domain for links in mails; both are open ([`00-decisions.md`](./00-decisions.md)).

| Host | Role | Purpose |
| --- | --- | --- |
| `www.{{domain}}` | site | Marketing site, pricing, legal, `/hilfe` and `/help` (help centre), `/developers` |
| `app.{{domain}}` | admin | Application URL of the Shopify app; standalone console |
| `api.{{domain}}` | edge | Widget API, public API, webhooks |
| `ops.{{domain}}` | admin | Ops console; reachable only through the operator VPN |
| `status.{{domain}}` | external | Status page, hosted outside the main infrastructure |
| `<shop-slug>.{{link_domain}}` | edge | Default link host of a shop: every link in a mail (unsubscribe, confirm, redirect, offer, data request) and mail images |
| `<label>.<merchant domain>` | edge | Optional link host on the merchant's own domain (CNAME to us, certificate issued on demand) |
| `<label>.<merchant domain>` | mail provider | The shop's sending subdomain for marketing mail (DNS at the merchant) |
| `notify.{{domain}}` | mail provider | Platform sending domain for transactional mail |

Links in mails never go through the Shopify App Proxy, because they must work after an uninstall.

## 3. Stack

One choice per concern. An alternative is used only after an architecture decision record (ADR) replaces the row.

| Concern | Choice | Reason |
| --- | --- | --- |
| Language | TypeScript, `strict`, ES modules, on the Node.js LTS line that Shopify's CLI and server package support (22.12 or newer at the time of writing); one LTS major, pinned in `.nvmrc`, from which the image and CI read it | One language for server, widget, site and infrastructure scripts; best supported by Shopify's tooling and by coding agents |
| Package management | pnpm workspaces; task running with Turborepo; every dependency pinned to an exact version; a new release is adopted only after a minimum age of 7 days (package-manager setting), security fixes excepted; Renovate proposes updates | One lockfile, cached builds; several core packages publish daily, and a fresh release is the usual carrier of a supply-chain incident |
| Lint and format | Biome | One fast tool; import-boundary rules through `dependency-cruiser` |
| Validation | Zod schemas in `packages/contracts`; types are inferred from them | One definition for runtime checks, TypeScript types and the OpenAPI document |
| Merchant app | React Router 7 (framework mode; not major 8 while Shopify's package requires 7) scaffolded from Shopify's official React Router template, with Shopify's server package (`@shopify/shopify-app-react-router`) for session tokens and token exchange. Screens are built from Shopify's Polaris web components (`s-*` elements) and App Bridge; navigation is `<s-app-nav>`; the Desk, the mail composer and the Brain editor open full screen in `<s-app-window>`. The app draws no sidebar, top bar or global search of its own. Own React components only inside a page (transcript view, mail preview, charts), styled with the tokens of `packages/ui` | The combination Shopify's template, security fixes and review requirements target; the React Polaris library is no longer maintained (see [`research/shopify-platform.md`](./research/shopify-platform.md)) |
| Shopify API | GraphQL Admin API only, one pinned version in `packages/shopify` (the latest stable at the start of the build), raised every quarter by a scheduled work package; configuration, scopes, webhooks and network access declared in the app's TOML file | New public apps may not use REST; an unsupported version is served silently by the oldest supported one |
| Edge API | Hono 4 on Node (major 5 once the OpenAPI and rate-limit middleware support it) | Small, fast, first-class streaming, generates OpenAPI from the Zod contracts |
| Widget | Preact + TypeScript in a Shadow DOM; loader in the theme app extension, panel bundle served by `edge` | Size budget of the extension; isolation from any theme |
| Public site and docs | Astro (static output) with Starlight for the help centre and developer docs; Pagefind for search | Static, fast, multilingual, no external search service |
| Database | PostgreSQL 18 from PGDG packages (19 after 19.2, [`40-infrastructure.md`](./40-infrastructure.md) 4.6) with `pgvector`, `pg_trgm`, `unaccent`; row-level security | One system of record: relational data, vectors, full text, queue and outbox in one transaction |
| Connection pooling | PgBouncer in transaction mode; one pool per process role | Many short transactions; `SET LOCAL` is transaction-scoped and therefore pool-safe |
| Database access | Kysely with types generated by `kysely-codegen`; plain SQL migrations run by `dbmate` (numbered, forward-only, strict order, migration lock) | SQL stays visible and reviewable; row-level security is written in SQL |
| Queue and schedules | `pg-boss` in the same database; the shop id is the fairness group of every tenant job; the worker's listener uses a direct database connection, not the pooler | Transactional enqueue; dead-letter queues, schedules and per-tenant concurrency built in; nothing extra to run |
| AI | Own provider port in `packages/ai`; adapter for Mistral (default) and an OpenAI-compatible adapter for a second EU route | EU provider; models are roles in configuration, not names in code |
| Mail | Own provider port in `packages/mail` with two adapters from the first release, split by stream: transactional mail (double opt-in, sign-in, notices) from platform-owned domains, marketing mail (approved personal mails) from one subdomain per shop. Each adapter is the fallback of the other stream where the provider's terms allow it. Provider tracking is off; clicks are counted by our own redirect. The vendors are named in [`17-messaging.md`](./17-messaging.md) and confirmed by a spike in Phase 0. MJML for rendering | EU data flow; many sending domains by API; a pause on a shop's marketing domain must never stop a confirmation mail |
| Object storage | Hetzner Object Storage (S3 API) | Same provider and jurisdiction as the servers |
| Authentication | Shopify session tokens for merchants in the admin, verified by Shopify's server package. Own accounts (invited users, agency users, operators) through the Better Auth library inside the `admin` process: e-mail link and passkey, a time-based code as second factor for operators; its tables live in the schema `auth` of our database. Fallback recorded in [`21-auth.md`](./21-auth.md): own session table with `@simplewebauthn/server` | No passwords anywhere; no external identity provider and no further sub-processor |
| Signing and encryption | `jose` (EdDSA) for short-lived tokens; HMAC-SHA-256 with one key per purpose for links; libsodium envelope encryption for stored secrets | One key per purpose with a key id; no key falls back to another |
| Internationalisation | `i18next` with ICU messages in `packages/i18n`; the widget uses a minimal lookup over the same catalogs | German and English from the first day; more EU languages are added as catalogs |
| PDF | Gotenberg (self-hosted HTML-to-PDF) | Reports and agreements from the same HTML templates |
| Tests | Vitest (unit; integration against a real PostgreSQL that Testcontainers runs from an image built from the same PGDG packages and versions as production, read from `infra/versions.env`: `PG_MAJOR`, pgvector, Node major), Playwright (end-to-end, accessibility with axe, screenshots), Mailpit (mail sink), k6 (load) | See [`42-quality.md`](./42-quality.md) |
| Observability | OpenTelemetry in every process; JSON logs with `pino`; an OpenTelemetry Collector feeding self-hosted VictoriaMetrics, VictoriaLogs and VictoriaTraces with Grafana on top; errors to self-hosted GlitchTip through the Sentry SDK; an uptime probe and status page (Gatus) on a small server at a second EU provider | Vendor-neutral; no personal data leaves our servers; the probe must not share the platform's fate |
| Analytics | Website: self-hosted, cookieless Umami. Product: own event table in PostgreSQL; no third-party script, font, pixel or tracker in the admin, the widget or mails other than Shopify's own (App Bridge, theme-extension hosting; SEC-029) | No consent banner on the site; no further sub-processor |
| Bot defence | Self-hosted proof-of-work challenge (ALTCHA) on public forms, rate limits kept in PostgreSQL, honeypot fields | Nothing leaves our servers; no cookies |
| Feature flags | Own tables with a typed registry in code (section 7) | No vendor needed |
| Hosting | Hetzner Cloud, Germany; second Hetzner location for backups | See [`40-infrastructure.md`](./40-infrastructure.md) |
| Infrastructure as code | OpenTofu (`hcloud` provider) for Hetzner resources including DNS; Ansible for host baseline and the database servers; Kamal 2 for deploying the application containers; secrets as SOPS files encrypted with age keys | Reproducible; small enough for one operator; no secrets server to run |
| Source and CI | GitHub for source and pull requests; CI on a self-hosted runner on Hetzner; container images in a self-hosted registry backed by Object Storage; every CI action pinned by commit hash; dependency and image scanning in the pipeline (OSV-Scanner, Grype) | Source code contains no personal data; builds, images and deploy credentials stay in the EU |

Concrete versions, the chosen models, the mail provider and server types are fixed in the owner chapters ([`11-advisor.md`](./11-advisor.md), [`17-messaging.md`](./17-messaging.md), [`40-infrastructure.md`](./40-infrastructure.md)) from the research briefs.

## 4. Repository layout

A new repository. This specification moves into its `docs/` folder on the first day.

```
apps/
  admin/            merchant app (embedded + standalone) and ops console — React Router
  edge/             widget API, public API, webhook intake, link hosts — Hono
  worker/           queue consumers and schedules
  site/             marketing site, pricing, legal, help centre, developer docs — Astro
extensions/
  theme/            theme app extension: app embed (loader) and app blocks
  pixel/            web pixel extension
  customer-account/ customer account extension            [P3]
  admin-blocks/     blocks on customer and order pages    [P3]
  flow/             Shopify Flow triggers (no actions)    [P3]
packages/
  core/             pure rules, no I/O, 100 % unit-tested (consent, gates, attribution, facts,
                    statistics, allowances, price-law checks, token formats)
  contracts/        Zod schemas of every external contract; OpenAPI generation
  db/               SQL migrations, generated types, tenant transaction helper, isolation tests
  platform/         configuration, logging, errors, ids, clock, crypto, audit, feature flags, settings
  shopify/          Admin API client, token service, webhook verification, bulk operations,
                    rate gate, billing calls
  ai/               provider port, adapters, model roles, metering, prompt assembly, evaluation harness
  mail/             provider port, adapters, rendering, sending domains, link signing
  modules/
    catalog/  brain/  advisor/  customers/  trust/  outreach/  proof/  billing/  onboarding/
                    application services of each module: orchestrate core + db + ports
  widget/           source of loader and panel
  ui/               shared React components of the merchant app that are not Shopify's
  i18n/             message catalogs (de, en; later fr, nl, it, es, pl)
  plans/            plans.json — the single definition of plans, entitlements and allowances
  packs/            vertical packs as data
  testing/          fixtures (two seeded shops), fakes for Shopify, AI and mail providers
tests/              end-to-end, visual, smoke, failure and load suites (42-quality.md)
infra/
  tofu/             Hetzner resources
  ansible/          host configuration
  deploy/           Kamal configuration
docs/               this specification, ADRs (docs/adr/), runbooks (docs/runbooks/)
AGENTS.md           rules for coding agents (from docs/saas/AGENTS.md)
```

### 4.1 Dependency rules (enforced in CI)

- `packages/core` imports nothing but the standard library.
- `packages/modules/<m>` exports a public interface from its `index.ts`. Another module or an app imports only that. Cross-module effects travel as domain events (section 8.2) or as calls to the public interface listed in the owner chapter.
- `apps/*` contain routing, request parsing and rendering only. A rule that could be unit-tested does not live in an app.
- Only `packages/db` writes SQL. Only `packages/shopify`, `packages/ai` and `packages/mail` talk to their vendors.
- `apps/edge` never imports React. `packages/widget` imports nothing from the server packages except `contracts`.

## 5. The modules

| Module | German UI name | Package | Requirement prefix | Chapter |
| --- | --- | --- | --- | --- |
| Product definition | — | — | `PRD` | [`02-product.md`](./02-product.md) |
| Shopify app | — | `packages/shopify` | `SHP` | [`10-shopify-app.md`](./10-shopify-app.md) |
| Advisor and AI layer | Berater | `modules/advisor`, `packages/ai` | `ADV` | [`11-advisor.md`](./11-advisor.md) |
| Widget | — | `packages/widget`, `extensions/theme` | `WGT` | [`12-widget.md`](./12-widget.md) |
| Catalog and Brain | Beratungswissen | `modules/catalog`, `modules/brain` | `BRN` | [`13-brain.md`](./13-brain.md) |
| Customers | Kunden | `modules/customers` | `CUS` | [`14-customers.md`](./14-customers.md) |
| Trust | Recht & Sicherheit | `modules/trust` | `TRU` | [`15-trust.md`](./15-trust.md) |
| Desk and Campaigns | Eingang, Kampagnen | `modules/outreach` | `OUT` | [`16-outreach.md`](./16-outreach.md) |
| Messaging | — | `packages/mail` | `MSG` | [`17-messaging.md`](./17-messaging.md) |
| Proof | Wirkung | `modules/proof` | `PRF` | [`18-proof.md`](./18-proof.md) |
| Merchant app | — | `apps/admin`, `packages/ui` | `ADM` | [`19-admin-app.md`](./19-admin-app.md) |
| Onboarding | Einrichtung | `modules/onboarding` | `ONB` | [`20-onboarding.md`](./20-onboarding.md) |
| Authentication | — | `packages/platform` | `AUT` | [`21-auth.md`](./21-auth.md) |
| Plans and billing | Tarif | `modules/billing`, `packages/plans` | `BIL` | [`22-billing.md`](./22-billing.md) |
| Public website | — | `apps/site`, `modules/site` | `WEB` | [`30-site.md`](./30-site.md) |
| Documentation | — | `apps/site`, `docs/` | `DOC` | [`31-docs.md`](./31-docs.md) |
| Infrastructure | — | `infra/` | `OPS` | [`40-infrastructure.md`](./40-infrastructure.md) |
| Privacy and security | — | all | `SEC` | [`41-privacy-security.md`](./41-privacy-security.md) |
| Quality | — | all | `QA` | [`42-quality.md`](./42-quality.md) |
| Data model (consolidated) | — | `packages/db` | `DAT` | [`03-data-model.md`](./03-data-model.md) |
| Interfaces (consolidated) | — | `packages/contracts` | `API` | [`04-api.md`](./04-api.md) |
| Build plan | — | — | `WP` | [`50-build-plan.md`](./50-build-plan.md) |

## 6. Tenancy

- **Model.** `organizations` → `shops` → `memberships` of `users`. A shop is one Shopify store and the unit of isolation, billing and deletion. Every shop belongs to exactly one organization, created with it; agencies and multi-brand merchants are organizations with several shops.
- **Column.** Every tenant table has `shop_id uuid not null` as the first column of its primary key or of a unique index, and of every index that serves tenant queries. A unique key that was global in the proof of concept is `(shop_id, …)` here. A tenant table's primary key is (`shop_id`, `id`) unless the table names another key, and a foreign key between tenant tables is composite, (`shop_id`, `x_id`) → (`shop_id`, `id`), so that no row can point into another shop ([`03-data-model.md`](./03-data-model.md) section 1). Two exceptions: GIN indexes over `tsvector`, trigram text or arrays (the search indexes of [`13-brain.md`](./13-brain.md), `customers.search_token_hashes`, `erasure_tombstones.email_hashes`, `attributions.conversation_ids`) do not lead with `shop_id`, because no `btree_gin` is installed; the row-level policy and the B-tree candidate indexes keep their queries inside the shop. And lookup keys that must find a row before its shop is known are unique without `shop_id` and are read only through `db.asPlatform` with a reason: `outbound_messages` (`id`) and (`provider`, `provider_message_id`) for `mail.event_match`, `sending_domains` (`domain`, `dns_key`), `link_hosts` (`host`), `api_keys` (`key_id`), `invitations` (`token_hash`), and, through `db.asPlatform('mail.setup_token')` with a unique index where not null, `sending_domains` (`handoff_token_hash`) and `sender_identities` (`reply_token_hash`).
- **Policy.** Every tenant table has row-level security enabled and forced:

  ```sql
  alter table customers enable row level security;
  alter table customers force row level security;
  create policy tenant_isolation on customers
    using      (shop_id = nullif(current_setting('app.shop_id', true), '')::uuid)
    with check (shop_id = nullif(current_setting('app.shop_id', true), '')::uuid);
  ```

  Without a shop set, the expression is null and no row is visible or writable.
- **Roles.** Four database roles. `app_tenant` (no `BYPASSRLS`): used by `edge`, `admin` and by jobs that work for one shop. `app_platform` (`BYPASSRLS`): used by the queue, schedulers, webhook intake before the shop is known, and the ops console; every use names a reason and is written to the audit log. `app_auth` (no `BYPASSRLS`, `DATABASE_URL_AUTH`, `admin` only): the only role of the authentication library's adapter. `app_migrator`: owns the schema, runs migrations, never used at run time.
- **Grants.** Only migrations grant. `pnpm db:check` compares the grants with this table through `information_schema.role_table_grants` and `pg_proc` and fails on any difference ([`42-quality.md`](./42-quality.md) 4.4).

  | Role | Granted | Never granted |
  | --- | --- | --- |
  | `app_tenant` | `select`, `insert`, `update`, `delete` on tenant tables, as narrowed by the owner chapter (e.g. `attestations`, [`15-trust.md`](./15-trust.md) section 5); `select` on the read-only catalogues `feature_flags`, `packs`, `plays`, `jurisdiction_policies`, `benchmarks`, `widget_releases`, `capacity_limits`; `execute` on `rate_limit_hit(bucket, key, limit, window)` and `queue_enqueue(name, payload, options)` | Schema `auth`, the queue's schema, `rate_limit_buckets`, `platform_audit_log`, `security_incidents`, `platform_messages`, `trial_grants`, `legal_clearances` and every other platform table; `update` and `delete` on `audit_log` |
  | `app_auth` | `select`, `insert`, `update`, `delete` on schema `auth` | Everything outside schema `auth` |
  | `app_platform` | `select`, `insert`, `update`, `delete` on the tables it serves, the queue's schema included; `execute` on `audit_purge(before)` | `update` and `delete` on `audit_log` and `platform_audit_log` |
  | `app_migrator` | Owner of every schema object | Any use at run time |

  `rate_limit_hit` and `queue_enqueue` are `security definer` functions owned by `app_migrator` with a fixed `search_path`, the tenant role's only way into `rate_limit_buckets` and the queue. `queue_enqueue` accepts only a job name of the registry (section 9.3) and a payload whose `shop_id` equals `app.shop_id`; a job enqueued in a tenant transaction (section 8.1) goes through it. `audit_purge(before timestamptz)` is a `security definer` function owned by `app_migrator` with a fixed `search_path`; it deletes the rows of `audit_log` and `platform_audit_log` whose `occurred_at` is before `before` and refuses a `before` later than `now()` minus 24 months; only `app_platform` may execute it, from the nightly platform retention job `platform.retention.run` ([`15-trust.md`](./15-trust.md) 4.12).
- **The two doors.** All database work goes through one of two helpers in `packages/db`; a lint rule forbids any other access.

  ```ts
  db.withShop(shopId, async (tx) => { /* begin; set_config('app.shop_id', shopId, true); … commit */ })
  db.asPlatform(reason, async (tx) => { /* platform role; audit row with reason, caller, shop ids touched */ }, { shopIds?: string[] })
  ```

  The caller passes the shop ids it targets in `shopIds`. A lookup that resolves a shop (webhook intake, link host, App Proxy, API key) records the id it returns through `tx.touchShop(id)`. A scan across shops records none and sets `details.scope = 'all_shops'` on the audit row.

- **SQL.** SQL is built only with Kysely's query builder or its `sql` template with bound values. `sql.raw`, `sql.lit`, `sql.id`, `sql.ref` and `sql.table` take only string literals or members of a closed enum declared in the same file (CI check `no-dynamic-sql` with an allow-list file). Only `packages/db/with-shop.ts` may contain `set_config`, `app.shop_id`, `SET ROLE` or `RESET`; a CI check fails anywhere else.

- **Proof.** Two automated checks block every merge: (a) a migration check — every table has `shop_id` and the policy above, or is on the allow-list of platform tables in `packages/db/platform-tables.ts`; the one exception is `shops`, whose policy compares `id` with `app.shop_id`; (b) the isolation suite — every exported repository function runs as shop A against a database seeded with shops A and B and must neither read nor change a row of B.
- **Beyond the database.** Row-level security protects PostgreSQL only. Cache keys, object-storage keys (`shops/<shop_id>/…`), rate-limit keys, queue payloads, log lines and metrics labels carry the shop id; the checklist is in [`41-privacy-security.md`](./41-privacy-security.md).
- **Dedicated database.** Nothing in the code assumes one database: `db.withShop` resolves the connection from the shop. A dedicated database for a large tenant is the same schema behind another connection string. Default: every shop uses `DATABASE_URL` until the first dedicated database; an ADR fixes where the shop-to-connection mapping is kept before that database is built ([`40-infrastructure.md`](./40-infrastructure.md), size L).

## 7. Conventions

| Topic | Rule |
| --- | --- |
| Identifiers | `uuid` version 7 for every primary key, generated by the database. Shopify ids are stored as `bigint` (the numeric part) in columns named `shopify_<thing>_id`; global ids are built when calling Shopify. Public tokens are random 128-bit values, base64url, stored hashed. |
| Time | `timestamptz` in UTC. A shop's time zone (`shops.iana_timezone`) is applied at the edges: schedules, quiet hours, display. Code takes time from an injected clock, never from `Date.now()` directly. |
| Money | An amount is always `<name>_minor bigint` plus `currency char(3)`. Sums never mix currencies. Net and gross are separate columns where both exist. One exception: our own AI cost is stored as `<name>_micro_eur bigint` (millionths of a euro), because one model call costs a fraction of a cent ([`11-advisor.md`](./11-advisor.md)). |
| Text and language | Every string a person reads comes from a message catalog, keyed `<area>.<screen>.<element>`. Runtime arguments use ICU `{name}`, with the same English argument name in every language; `{{…}}` is reserved for the four spec tokens resolved at build (`{{product_name}}`, `{{domain}}`, `{{link_domain}}`, `{{company}}`). Locale tags are BCP 47 (`de`, `en`, `de-AT`). The shopper's language comes from the storefront, the staff member's from their Shopify or account setting. |
| Numbers and dates in the UI | Through the formatters in `packages/platform/format` (locale, shop time zone, currency). No direct `toLocaleString` in app code. |
| Personal data | Every column is classified in the migration by a comment `pii:<class>` (`none`, `identifier`, `contact`, `content`, `behaviour`, `sensitive`); the classes and their handling are owned by [`41-privacy-security.md`](./41-privacy-security.md). E-mail addresses are stored normalised (trimmed, lower case) plus a keyed hash `email_hash` used for joins, suppression and tombstones. |
| Logs and telemetry | Structured JSON. Always: `request_id`, `shop_id`, `role`, `module`. Never: names, e-mail addresses, message or mail content, tokens. A redaction test runs the fixtures through the logger. |
| Errors | Typed errors from `packages/platform/errors` with a stable `code` in snake case. HTTP responses use one envelope: `{ "error": { "code", "message", "request_id", "details"? } }`; `message` is localised and safe to show. |
| HTTP | JSON in and out; resources are returned directly, lists as `{ "data": [...], "next_cursor": string \| null }`; cursor pagination only; idempotent writes accept an `Idempotency-Key` header. |
| Settings | A setting is a row in `shop_settings` with a key from the registry in `packages/platform/settings`, a Zod schema, a default and a history row per change (`shop_settings_history`, insert-only, kept until purge). Feature flags are rows in `feature_flags` with per-shop overrides; each has a kind (phase, release, gate, operations) that sets when it is removed ([`04-api.md`](./04-api.md) section 15). |
| Legal approvals | A named person confirms a specific text version on a date (`attestations`). No attestation, no send. There are no legal switches in the environment. |
| External calls | Through the ports only, each with a timeout, a retry policy for reads, an idempotency key for writes, and a metering or audit row. |
| Secrets | From the environment at start, validated by a Zod schema; a missing secret stops the process. Stored secrets (Shopify tokens, provider credentials per shop) are envelope-encrypted with a key id. |
| Naming | Tables and columns: `snake_case`, plural table names. TypeScript: `camelCase` values, `PascalCase` types. Files: `kebab-case.ts`. Jobs: `<module>.<thing>.<verb>`. Events: `<module>.<entity>.<past participle>`. Routes: `/v1/<surface>/<resource>`, except the public API [P3] at `/v1/<resource>`, under which the segments `widget`, `site` and `pixel` are reserved ([`04-api.md`](./04-api.md) section 9). Alert codes: `<module>.<condition>` (`mail.sending_paused`, `platform.backup_missing`). Error codes: `snake_case` without prefix. A key from a code registry (setting and flag keys, audit events, alert codes, notification types, plan ids, event names) is stored as `text` with a format CHECK and validated against its registry on every write, so a new key needs no migration ([`03-data-model.md`](./03-data-model.md) section 1). |
| Roles of people | A shop membership has one role: `owner`, `admin`, `editor`, `viewer`. A member of the platform team has `operator` or `operator_admin`. "Operator" always means the platform team; the person who works in the Desk is a shop member. Permission keys are `<module>.<resource>.<action>` ([`21-auth.md`](./21-auth.md) owns the model, [`19-admin-app.md`](./19-admin-app.md) the matrix). |
| Feature keys | Entitlements are keys from `packages/plans/plans.json` (for example `desk.play.second_purchase`, one key per play); code asks `entitled(ctx, key)` over a plan context that `billing.loadContext(tx, shopId)` loads once per request or job step, and never compares plan names ([`22-billing.md`](./22-billing.md)). |
| Test mode | A conversation, a visitor, a mail or an order flagged `is_test` is excluded from every figure, allowance and attribution. The flag exists on every table that feeds a number. |

## 8. Cross-cutting patterns

### 8.1 Jobs

- Enqueue in the same transaction as the change that causes the job. A job payload is `{ shop_id, … }` with ids, never personal data.
- A handler is wrapped: it loads the shop, checks that the shop is active, opens tenant transactions through `db.withShop`, and records start, end and outcome.
- Every external effect has an idempotency key derived from the row that owns it. Long jobs proceed in steps with checkpoints and resume after a restart.
- Fair share per shop on every queue; Shopify's rate limit is tracked per shop ([`10-shopify-app.md`](./10-shopify-app.md)).
- Schedules are per shop, spread by a hash of the shop id, in the shop's time zone.
- A job that fails for good lands in the dead-letter view of the ops console and raises an alert.
- Default: the queue's own maintenance deletes a completed job 7 days after completion; a dead-lettered job stays until an operator resolves it.
- Default: 3 retries after 1, 5 and 25 minutes; at most 2 jobs of one shop run at once in one queue; "nightly" is 01:00–05:00 shop time. The seven queues and every job's contract are in [`04-api.md`](./04-api.md) section 12.

### 8.2 Domain events and the outbox

A module announces what happened by inserting a row into `outbox_events` in the same transaction. A dispatcher job delivers it to subscribers inside the system (other modules), and from Phase 3 to merchants' webhooks and Shopify Flow. Events carry ids, not personal data. The event names are registered in section 9.4. An `outbox_events` row is deleted 30 days after dispatch; events without a merchant live under the internal shop. From Phase 3 a merchant's `webhook_endpoints` stay until purge, and each delivery attempt series is a `webhook_deliveries` row kept 30 days: signed per endpoint, retried after 1 minute, 10 minutes, 1 hour, 6 hours and 24 hours, delivered at least once and in no guaranteed order ([`04-api.md`](./04-api.md) section 10).

### 8.3 Webhook intake

Verify the signature over the raw body, insert into `webhook_inbox` with the vendor's event id as the deduplication key, acknowledge, process in the worker. Webhooks are a hint; the nightly reconcile is the truth.

### 8.4 The Shopify outbox

Writes to Shopify (tags, consent, discount codes, erasure requests) are rows in `shopify_outbox` that carry the **target state**, so retries and reordering are harmless. A Flow trigger [P3] is not a state: kind `flow.trigger` writes one row per event, keyed by the outbox event id, so two events never collapse ([`04-api.md`](./04-api.md) section 10).

### 8.5 The gate chain

One function in `packages/core` decides whether a message may be sent to a person: master approval → served country (the recipient's country has an active jurisdiction policy) → consent read fresh → double-opt-in proof where the jurisdiction policy requires it → suppression → objection → frequency cap → plan allowance. It is called at audience refresh, at draft, at approval and at send, and fails closed ([`15-trust.md`](./15-trust.md)).

### 8.6 Single write paths

| Effect | The only function that does it | Owner |
| --- | --- | --- |
| Change a consent | `trust.applyConsent` | [`15-trust.md`](./15-trust.md) |
| Erase a person | `trust.erasePerson` | [`15-trust.md`](./15-trust.md) |
| Purge a shop | `trust.purgeShop` | [`15-trust.md`](./15-trust.md) |
| Send a message | `outreach.send` → `mail.deliver` | [`16-outreach.md`](./16-outreach.md), [`17-messaging.md`](./17-messaging.md) |
| Call a model | `ai.call` (meters every call) | [`11-advisor.md`](./11-advisor.md) |
| Count usage against an allowance | `billing.count` | [`22-billing.md`](./22-billing.md) |
| Attribute an order | `proof.attributeOrder` | [`18-proof.md`](./18-proof.md) |
| Write an audit entry | `platform.audit` | [`21-auth.md`](./21-auth.md) |

## 9. Naming registry

Chapters use these names. A chapter that needs a new name adds it in its own text; the consolidated chapters [`03-data-model.md`](./03-data-model.md) and [`04-api.md`](./04-api.md) are the final registries.

Decisions taken while the chapters were written, binding like the rest of this file:

- **One switch for the advisor's state.** The setting `advisor.state` (`off`, `test`, `live`, `paused`) is the single source; the widget and the theme embed follow it ([`11-advisor.md`](./11-advisor.md), [`12-widget.md`](./12-widget.md)).
- **Platform-level AI work runs under an internal shop** (`shops.is_internal`), so that `ai_calls` stays a tenant table without a nullable `shop_id`.
- **Mail adapters:** `scaleway` (transactional), `lettermint` (marketing), `ahasend` (second marketing route) and `fake`; one webhook secret per provider (`MAIL_WEBHOOK_SECRET_<PROVIDER>`). Transactional mail stays on the platform domain for good ([`17-messaging.md`](./17-messaging.md)).
- **Brand tokens** (colours, fonts, logo) are read by a probe in the widget loader during a test session, because the app requests no theme scope; the merchant can edit them. Until the first shop test the persona step shows neutral tokens. To verify at build time: whether Shopify's brand settings (`shop.brand`) are readable at install and filled often enough to serve as a first source.
- **Budgets and limits:** `ai_budgets` holds caps per shop; limits of a vendor account are rows of `capacity_limits`.
- **TLS ends on the nodes.** The Hetzner load balancer passes TCP through with the PROXY protocol; Caddy on each node terminates TLS (wildcard certificates by DNS-01, on-demand certificates for merchant link hosts), because no private leg may carry plain HTTP (SEC-017; [`40-infrastructure.md`](./40-infrastructure.md)).
- **Monitoring has its own node** (`mon-1`, from Phase 0) and an uptime probe at a second EU provider, so alarms never share fate with the servers they watch.
- **Storefront resume:** after a lost connection the widget reloads the stored conversation; there is no replay of single events.
- **Trust journal.** Every erasure, withdrawal, objection and purge is also written to `trust_journal` and exported to object storage under `platform/trust-journal/`, outside `shops/<shop_id>/` (which the purge deletes). After a database restore, `trust.journal.replay` runs before traffic resumes, so a restore never brings back an erased person or a withdrawn consent ([`15-trust.md`](./15-trust.md), [`40-infrastructure.md`](./40-infrastructure.md)).
- **Hashes outlive key rotation.** Rows that hold only an `email_hash` (suppressions, erasure tombstones, the trust journal) keep the id of the key that made them; a retired `EMAIL_HASH` key stays `verify` for them ([`21-auth.md`](./21-auth.md)).
- **Purge date.** The purge of an uninstalled shop runs 28 days after the uninstall; the merchant can export everything until then (default until the lawyer answers, O32).
- **Contact data is encrypted.** E-mail, first and last name in `customers` are encrypted with the shop's data key like a stored secret (AUT-050); search uses keyed hashes of whole words and prefixes (`KEY_SEARCH_TOKEN`), so lists cannot search inside words or sort by name; a shop that has never held `customers.list` stores no e-mail address and no name of a Shopify customer, and a shop downgraded to Free keeps what it stored ([`14-customers.md`](./14-customers.md) CUS-006; owner question O34).
- **Legal clearances.** A lawyer's answer that changes platform-wide behaviour is a `legal_clearances` row (`key`, `version`, `status`); code that depends on one refuses without a `cleared` row, for example `proof.pooling` without `pooling.anonymisation` (SEC-051). Per-country answers stay jurisdiction-policy versions and per-shop confirmations stay attestations (TRU-020).
- **AI marker on mails.** `mail.deliver` sets the header `X-AI-Generated` from `outbound_messages.ai_generated` and from a transactional template's `model_text` ([`17-messaging.md`](./17-messaging.md) 4.8), signs it under DKIM and mirrors it in the HTML part ([`41-privacy-security.md`](./41-privacy-security.md) 4.13).
- **Reading personal data is audited.** Every read of one person's stored data writes the audit event `data.personal.read`, at most one per actor, subject and hour (SEC-021).
- **Switching under the Data Act.** After an owner's switching notice every function runs for a transition of at most 30 days; then the app stays installed in a read-only, free retrieval state for at least 30 days; an earlier uninstall starts the 28-day purge with a warning ([`41-privacy-security.md`](./41-privacy-security.md) 4.17).
- **One trial per Shopify shop,** recorded in `trial_grants` by `shopify_shop_id`; the row survives uninstall and purge ([`22-billing.md`](./22-billing.md)).
- **The website is static and mirrors the database.** `apps/site/site.config.ts` holds build-time mirrors of what the site depends on (phase, listing state, served countries, billing flags); the build publishes them at `/site-state.json`, and `platform.alerts.evaluate` raises `site.state_mismatch` when a mirror has differed from the database for 24 hours ([`30-site.md`](./30-site.md)).
- **English help sits at `/help`.** The help centre and the developer docs keep `/hilfe`, `/help` and `/developers` outside the `/en/` prefix of the other English pages; `/en/help/*` answers 301 to `/help/*` ([`31-docs.md`](./31-docs.md)).
- **Release rings.** The per-shop flag `release.ring` (`internal`, `canary`, `stable`) is the one audience for widget panel releases, advisor candidates and release flags; `widget.panel_ring` and `advisor.candidate` follow it unless set. Server code ships as one image per environment and relies on the watch and automatic rollback of [`42-quality.md`](./42-quality.md) 4.12.
- **Runbooks.** [`31-docs.md`](./31-docs.md) owns the runbook template, the generated index and the list of required runbooks; each owner chapter writes the content of its runbooks; [`40-infrastructure.md`](./40-infrastructure.md) keeps the infrastructure runbooks of its section 4.14. Every alert code links one (OPS-093).
- **Support and status are platform functions.** Support requests are the tenant table `support_requests` with the jobs `platform.support.forward` and `platform.support.check` (alert `platform.support_overdue`); status posts are the platform table `status_incidents`, written by `pnpm ops:status-post` while the database answers ([`31-docs.md`](./31-docs.md) 4.15, 4.16).
- **Website forms belong to a module.** `modules/site` owns `site.submitRequest`, the table `site_requests` (tenant rows under the internal shop, so encryption, row-level security and erasure work unchanged) and the routes `/v1/site/*` on `edge`.

### 9.1 Tables

| Area | Tables |
| --- | --- |
| Tenancy and access | `organizations` (platform), `shops`, `shop_installations`, `auth.users`, `auth.auth_sessions`, `auth.auth_passkeys`, `auth.auth_verifications`, `auth.auth_two_factors` (platform, schema `auth`), `memberships`, `invitations`, `identity_link_codes`, `shop_keys`, `api_keys`, `audit_log`, `platform_audit_log` (platform), `rate_limit_buckets` (platform) |
| Configuration | `shop_settings`, `shop_settings_history`, `feature_flags` (platform), `shop_feature_flags`, `attestations`, `brand_tokens`, `member_preferences` |
| Billing | `subscriptions`, `usage_periods`, `usage_events`, `top_ups`, `trial_grants` (platform); reserved for P4: `partners`, `partner_ledger` (platform) |
| Catalog | `products`, `product_variants`, `collections`, `product_collections`, `catalog_markets`, `variant_prices`, `product_documents`, `shop_pages`, `catalog_sync_state` |
| Brain | `brain_versions`, `brain_items`, `brain_sources`, `interview_sessions`, `interview_answers`, `rehearsal_runs`, `rehearsal_conversations`, `answer_queue_items`, `finder_flows`, `packs` (platform), `shop_packs`, `eval_sets`, `eval_cases`, `eval_runs`, `eval_results`, `change_log` |
| Advisor | `visitors`, `conversations`, `messages`, `need_profiles`, `conversation_analyses`, `conversation_feedback`, `handovers`, `ai_calls`, `ai_budgets`, `recommendations`, `widget_releases` (platform) |
| Customers | `customers`, `customer_identities`, `orders`, `order_lines`, `refunds`, `customer_facts`, `shop_measurements`, `xray_reports`, `customer_profiles`, `merge_candidates` |
| Trust | `consent_events`, `consent_texts`, `doi_requests`, `suppressions`, `jurisdiction_policies` (platform), `dsr_requests`, `erasure_tombstones`, `retention_policies`, `retention_runs`, `exports`, `processing_agreements`, `trust_journal` |
| Outreach | `plays` (platform), `shop_plays`, `signals`, `desk_items`, `drafts`, `approvals`, `campaigns`, `campaign_recipients`, `outbound_messages`, `message_events`, `discount_codes`, `links`, `holdout_assignments`, `integration_connections`, `integration_outbox` |
| Messaging | `sending_domains`, `sender_identities`, `link_hosts`, `mail_templates`, `mail_images`, `sending_pauses`, `platform_messages` (platform), `parked_zones` (platform) [P2], `inbound_messages` [P4] |
| Proof | `attribution_tokens`, `attributions`, `experiments`, `experiment_assignments`, `experiment_results`, `metric_snapshots`, `reports`, `pooled_contributions`, `benchmarks` (platform), `improvement_suggestions`, `storefront_daily`, `storefront_event_receipts`, `shop_annotations`, `mail_ratings` |
| Integration and operations | `webhook_inbox`, `outbox_events`, `shopify_outbox`, `sync_runs`, `webhook_endpoints`, `webhook_deliveries`, `alerts`, `notifications`, `capacity_limits` (platform), `platform_deadlines` (platform), `onboarding_states`, `onboarding_steps`, `onboarding_assists`, `onboarding_metrics` (platform), `legal_clearances` (platform), `security_incidents` (platform), `incident_notices`, `infra_inventory` (platform), `support_requests`, `status_incidents` (platform), `site_requests` (rows only under the internal shop) |

Platform tables without `shop_id` (allow-list): `organizations`, `auth.users`, `auth.auth_*` (schema `auth`), `feature_flags`, `packs`, `plays`, `jurisdiction_policies`, `benchmarks`, `capacity_limits`, `trial_grants` (survives purge, because one Shopify shop gets one trial), `status_incidents`, `platform_audit_log`, `rate_limit_buckets`, `legal_clearances`, `security_incidents`, `onboarding_metrics`, `infra_inventory`, `platform_deadlines`, `widget_releases`, `platform_messages`, `parked_zones` (survives purge until the merchant's delegation is gone), reserved for P4 `partners` and `partner_ledger`, dbmate's `schema_migrations`, and the queue's own schema. `shops` has no `shop_id` and is no platform table: its policy compares `id` (section 6).

### 9.2 Routes

| Surface | Prefix | Authentication |
| --- | --- | --- |
| Widget API | `api.{{domain}}/v1/widget/*` | Bootstrap token |
| App Proxy | `<shop>/apps/<handle>/*` → `api.{{domain}}/proxy/*` | Shopify's proxy signature |
| Public API [P3] | `api.{{domain}}/v1/*` | API key |
| Shopify webhooks | `api.{{domain}}/webhooks/shopify` | HMAC over the raw body |
| Mail-provider webhooks | `api.{{domain}}/webhooks/mail/<provider>` | Provider signature |
| Website forms | `api.{{domain}}/v1/site/*` | None: a proof-of-work challenge, CORS for `https://www.{{domain}}` only and rate limits ([`30-site.md`](./30-site.md)) |
| Web pixel events | `api.{{domain}}/v1/pixel/events` | Shop id in the pixel settings; origin and rate limits ([`18-proof.md`](./18-proof.md)) |
| Link hosts | `/c/<token>` confirm · `/u/<token>` unsubscribe · `/r/<token>` redirect · `/o/<token>` offer · `/d/<token>` data request · `/m/<key>` mail image | Signed token; `/o/` and `/m/` a stored random token ([`21-auth.md`](./21-auth.md)) |
| Merchant app | `app.{{domain}}/app/*` | Shopify session token, or own session |
| Own sign-in | `app.{{domain}}/auth/*` | — |
| Ops console | `ops.{{domain}}/*` | Operator session with passkey, VPN |
| Health | `/healthz` (process), `/readyz` (dependencies) on every role | — |

### 9.3 Jobs

`shop.install` · `shop.offboard` · `shop.purge` · `shopify.webhook.process` · `shopify.outbox.push` · `shopify.token.refresh` · `shopify.reconcile.run` · `catalog.import.run` · `catalog.product.sync` · `catalog.collection.sync` · `catalog.document.generate` · `catalog.document.embed` · `brain.draft.generate` · `brain.rehearsal.run` · `brain.item.embed` · `brain.proposal.generate` · `brain.pack.upgrade` · `brain.source.read` · `brain.questions.collect` · `brain.answer.draft` · `brain.answer.translate` · `advisor.conversation.finish` · `advisor.conversation.analyze` · `advisor.eval.run` · `customers.import.run` · `customers.customer.sync` · `customers.order.sync` · `customers.facts.compute` · `customers.measurements.compute` · `customers.profile.generate` · `customers.xray.compute` · `trust.dsr.process` · `trust.retention.run` · `trust.export.build` · `trust.doi.expire` · `trust.deadlines.check` · `trust.journal.export` · `trust.journal.replay` · `trust.switching.remind` · `outreach.signals.detect` · `outreach.draft.generate` · `outreach.message.send` · `outreach.digest.send` · `outreach.desk.sweep` · `outreach.campaign.refresh` · `outreach.integration.push` · `mail.event.process` · `mail.domain.verify` · `mail.domain.delegation_check` · `mail.message.send` · `mail.message.reconcile` · `mail.reputation.evaluate` · `mail.image.sweep` · `mail.inbound.forward` · `brand.logo.fetch` · `proof.order.attribute` · `proof.experiment.evaluate` · `proof.report.generate` · `proof.metrics.snapshot` · `proof.benchmarks.compute` · `proof.orders.sweep` · `proof.suggestions.generate` · `proof.change.measure` · `billing.usage.rollup` · `billing.subscription.sync` · `billing.subscription.cancel` · `billing.topup.charge` · `onboarding.storefront.scan` · `onboarding.policies.read` · `onboarding.checks.run` · `onboarding.reminders.send` · `onboarding.metrics.compute` · `platform.region.assert` · `platform.inventory.refresh` · `platform.capacity.check` · `platform.storage.mirror` · `platform.notices.check` · `platform.events.dispatch` · `platform.alerts.evaluate` · `platform.notification.send` · `platform.auth.cleanup` · `platform.retention.run` · `platform.keys.rewrap` · `site.request.notify` · `site.retention.run` · `platform.support.forward` · `platform.support.check` · `platform.release.promote` · `platform.smoke.ping`

### 9.4 Events

`shop.installed` · `shop.uninstalled` · `shop.purged` · `catalog.product.changed` · `catalog.import.completed` · `brain.draft.ready` · `brain.version.published` · `advisor.conversation.started` · `advisor.conversation.finished` · `advisor.conversation.analyzed` · `advisor.handover.requested` · `customers.customer.changed` · `customers.customer.merged` · `customers.order.recorded` · `customers.xray.ready` · `trust.consent.changed` · `trust.person.erased` · `trust.request.received` · `trust.attestation.required` · `trust.switch.changed` · `outreach.signal.detected` · `outreach.desk_item.created` · `outreach.draft.approved` · `outreach.message.sent` · `outreach.offer.redeemed` · `mail.message.bounced` · `mail.message.complained` · `mail.domain.verified` · `mail.sending.paused` · `mail.sending.resumed` · `proof.order.attributed` · `proof.experiment.concluded` · `proof.report.ready` · `billing.allowance.threshold_reached` · `billing.plan.changed` · `billing.trial.ending` · `billing.topup.charged` · `billing.topup.failed` · `onboarding.step.completed` · `onboarding.wizard.completed` · `site.request.received` · `platform.support_request.created` · `platform.status_incident.posted`

Default: an event without a consumer inside the system ([`04-api.md`](./04-api.md) section 13, „None named“) is emitted all the same, so a later consumer or a P3 webhook needs no change in the emitting module.

### 9.5 Environment variables

Infrastructure and secrets only. `APP_ENV` (`local`, `ci`, `staging`, `production`) · `APP_ROLE` · `ADMIN_SURFACE` (`app` or `ops`) · `DATABASE_URL_TENANT` · `DATABASE_URL_PLATFORM` · `DATABASE_URL_MIGRATOR` · `DATABASE_URL_AUTH` (role `app_auth`, `admin` only) · `DATABASE_URL_QUEUE` (direct connection for the queue's listener, which cannot run through the transaction pooler) · `PUBLIC_DOMAIN` · `LINK_DOMAIN` · `SHOPIFY_APP_<RECORD>_CLIENT_ID` · `SHOPIFY_APP_<RECORD>_SECRET` · `SHOPIFY_APP_<RECORD>_SECRET_PREVIOUS` (per app record: `PROD`, `STAGING`, `PILOT_<SLUG>`; [`21-auth.md`](./21-auth.md) AUT-067) · `AI_MISTRAL_KEY_STOREFRONT` · `AI_MISTRAL_KEY_BACKOFFICE` · `AI_SECOND_ROUTE_URL` · `AI_SECOND_ROUTE_KEY` · `AI_SECOND_ROUTE_KEY_BACKOFFICE` · `AI_SECOND_ROUTE_KEY_<n>` (further second-route keys sized by [`11-advisor.md`](./11-advisor.md) 4.11) · `AI_EMBED_LOCAL_URL` · `PDF_RENDER_URL` (the PDF renderer, Gotenberg) · `MAIL_PROVIDER_KEY_TRANSACTIONAL` · `MAIL_PROVIDER_KEY_TRANSACTIONAL_SECOND` · `MAIL_PROVIDER_KEY_MARKETING` · `MAIL_PROVIDER_KEY_MARKETING_SECOND` · `MAIL_WEBHOOK_SECRET_<PROVIDER>` · `S3_ENDPOINT` · `S3_ACCESS_KEY` · `S3_SECRET_KEY` · `S3_BUCKET_PRIVATE` · `S3_BUCKET_PUBLIC` · `S3_SSE_C_KEY_<id>` (customer-provided encryption keys of the private buckets) · `S3_ENDPOINT_SECOND` · `S3_BUCKET_PRIVATE_SECOND` · `S3_BUCKET_PUBLIC_SECOND` (the mirror of the public bucket, [`40-infrastructure.md`](./40-infrastructure.md) 4.8) · `HCLOUD_READ_TOKEN_<PROJECT>` (read-only, for the location inventory) · `HCLOUD_DNS_TOKEN_MAIL` (mail zones in project `prod-dns`) · `ERROR_REPORTING_DSN` · `ALERTMANAGER_URL` · `NOTICES_IMAP_URL` (read-only access to the notice mailbox, 40 OPS-095) · `KEK_<id>` (key-encryption keys) · `KEY_<PURPOSE>_<id>` (one key per purpose: `PROXY_GRANT`, `BOOTSTRAP`, `SESSION`, `OPS_SESSION`, `LINK_CONFIRM`, `LINK_UNSUBSCRIBE`, `LINK_REDIRECT`, `LINK_DATA_REQUEST`, `LINK_EXPORT`, `WIDGET_TEST`, `EMAIL_HASH`, `SEARCH_TOKEN`, `IP_HASH`, `TOTP`, `CHALLENGE`, `DOWNLOAD`; [`21-auth.md`](./21-auth.md)) · `OTEL_EXPORTER_OTLP_ENDPOINT` · `SUPPORT_MAILBOX` (default `support@{{domain}}`) · `BETTER_AUTH_TELEMETRY` (must stay unset). Each is documented in `.env.example` with purpose and format the moment code reads it. Hosts and CI, read by no application role: `HCLOUD_DNS_TOKEN_ACME` · `PGBACKREST_REPO1_CIPHER_PASS` · `PGBACKREST_REPO2_CIPHER_PASS` · `LUKS_RECOVERY_<node>` · `SHOPIFY_SERVICE_ACCOUNT_TOKEN` ([`04-api.md`](./04-api.md) section 20).

## 10. Phases

The specification tags every requirement with the phase in which it must exist. The work packages and dates are owned by [`50-build-plan.md`](./50-build-plan.md).

| Tag | Phase | Ends when |
| --- | --- | --- |
| `[P0]` | Foundations | Repository, CI, infrastructure, tenancy, the Shopify app shell, authentication and observability exist; an empty app installs on a development store and deploys to staging and production |
| `[P1]` | Advisor pilot | The advisor is live at the pilot shops after Shopify's first review: catalog, Brain, widget, onboarding wizard, consent capture with double opt-in, plans and billing, the website with legal pages, the help centre |
| `[P2]` | Outreach pilot | Customers, X-ray, Desk with three plays, sending domains, Proof with experiments are live at the pilots after the second review and each pilot's legal sign-off |
| `[P3]` | Public launch | Self-service from the website to live; all plans and top-ups; remaining plays, campaigns, Klaviyo route, guided selling, published answers, improvement loop, public API and developer docs, App Store listing |
| `[P4]` | Widening | Further EU languages and markets, letters, inbound mail, voice, autopilot for proven plays, agent channels |

## 11. Chapter template

Chapters 10 to 42 use these headings, in this order.

```
# NN — Title
> Owner of: …   Not here: … (links)
## 1. Purpose and scope            what this part is for; a table "capability × phase"
## 2. Concepts                     the terms this chapter introduces (the glossary is in 02)
## 3. Requirements                 grouped; each: ID · [phase] · one testable sentence with "must"
## 4. Behaviour in detail          flows as numbered steps, state machines, algorithms, rules, defaults
## 5. Data                         tables: purpose, columns (name, type, pii class), keys, retention class
## 6. Interfaces                   routes, jobs, events, settings, feature flags, entitlement keys
## 7. User interface               screens and components, with German and English copy where defined
## 8. Privacy, security and failure behaviour
## 9. Acceptance checks            the scenarios and tests that prove the chapter is built
## 10. Open points                 "OPEN (owner): …" with the default in use; "To verify at build time: …"
```

Requirement ids are never reused. A chapter numbers its requirements in one sequence, or in blocks per subsection (for example 3.1 → 001–009, 3.2 → 010–019) and leaves the numbers between its blocks free; a number missing inside the sequence or inside a block keeps a line in its place, without a phase tag: `- **XXX-NNN** removed <date>: <reason or successor id>.` for a removed id, `- **XXX-NNN** not used.` for a number never given.

## 12. Definition of done

A work package is done when all of this is true:

1. The behaviour matches the requirement ids it names; a deviation is a specification change made first.
2. Pure rules are in `packages/core` with unit tests; database functions are covered by the isolation suite.
3. Every new table has `shop_id`, the policy, the `pii:` comments, a retention class and an entry in the erasure and purge plans — or is on the platform allow-list with a reason.
4. Every user-visible string exists in German and English; every screen works with keyboard only and passes the automated accessibility check.
5. Every external call goes through a port, has a timeout and an idempotency key or retry policy, and is metered or audited.
6. Logs and telemetry carry the shop and no personal data.
7. The help-centre page (and the developer page, if a public contract changed) is written or updated, with screenshots from the end-to-end test.
8. `pnpm check` is green: lint, types, unit and integration tests, contract tests, the migration check, the build (stages 1 to 5 of [`42-quality.md`](./42-quality.md) 4.11; the browser, site and evaluation stages run in CI).
9. A second agent or person has reviewed the change against the checklist in [`42-quality.md`](./42-quality.md).
