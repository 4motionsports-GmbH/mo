# AGENTS.md — rules for coding agents

This file moves to the root of the new repository on its first day. It is short on purpose: the specification in `docs/` says *what* to build, this file says *how to work*.

## What this repository is

A multi-tenant SaaS for Shopify shops in the EU: an AI sales advisor in the storefront, a customer platform, personal e-mail outreach that a staff member approves, honest measurement, and lawful processing by construction. EU-only: Hetzner in Germany, an EU AI provider, an EU mail provider. One TypeScript monorepo, one PostgreSQL database with row-level security, four process roles.

## The specification is the source of truth

1. Read [`README.md`](./README.md) (the map), [`00-decisions.md`](./00-decisions.md) and [`01-foundation.md`](./01-foundation.md) once per session. Then the chapter your work package names.
2. **Change the specification first.** If the code must differ from a chapter — a vendor behaves differently, a requirement is wrong, a name is missing — edit the chapter in the same pull request, before the code, and say so under "Specification changes".
3. **Do not guess.** If a chapter is silent or two chapters disagree: follow [`01-foundation.md`](./01-foundation.md), choose the stricter reading, write the question under "Open points" of the owner chapter, and name it in the pull request.
4. **Each fact has one owner.** Do not restate a rule in a second chapter or implement it in a second function; link or call.
5. Vendor facts (Shopify, Mistral, Hetzner, the mail provider) go stale. Before you rely on one, check it at the source: Shopify's developer tooling for API shapes and versions, the vendors' documentation for the rest. Never write an API call from memory.

## How to work

1. Take one work package from [`50-build-plan.md`](./50-build-plan.md) whose dependencies are done. One package, one branch (`wp/<id>-<slug>`), one pull request.
2. Read the requirement ids it lists. Write the tests that prove them, then the code.
3. Small commits with a sentence that says what changed and why.
4. Run `pnpm check` before every push. It must be green: lint, types, unit tests, integration tests against a real PostgreSQL, contract tests, the migration check, the build.
5. Pull request description: work-package id · requirement ids covered · how it was tested · specification changes · screenshots in light and dark, German and English, for every changed screen · anything a person must do by hand (accounts, DNS, vendor consoles).
6. A second agent or a person reviews against the checklist in [`42-quality.md`](./42-quality.md) before merge.
7. Done means the definition of done in [`01-foundation.md`](./01-foundation.md), section 12 — including the help-centre page.

## Rules that are never broken

**Tenancy**
- No database access outside `db.withShop(shopId, …)` and `db.asPlatform(reason, …)`.
- Every new table has `shop_id`, the row-level policy, a `pii:` comment per column, a retention class, and entries in the erasure and purge plans — or is on the platform allow-list with a reason.
- Cache keys, object keys, queue payloads, rate-limit keys and log lines carry the shop.

**Personal data**
- No names, e-mail addresses, message content, mail content or tokens in logs, metrics, traces, error reports or test fixtures.
- Only what the owner chapter allows enters a model prompt. No e-mail addresses, no raw order totals, no data of other shops.
- No new third-party service, library with a network call, font, script or analytics tag without an entry in the sub-processor register and an architecture decision record. No service outside the EU.
- Tests never call a real external service and never use production data.

**Law and money**
- A model never decides a price, an availability, a discount, a consent, a recipient or a statistic. Code does.
- Consent changes only through `trust.applyConsent`. Erasure only through `trust.erasePerson`. Sending only through `outreach.send`. Model calls only through `ai.call`. Usage counting only through `billing.count`.
- Legal gates fail closed. Do not add a bypass, a default-on switch or an environment override.
- Nothing reaches a customer without the approval the owner chapter requires.

**Secrets**
- No secret in code, fixtures or logs. One key per purpose with a key id; no key falls back to another; a missing secret stops the process at start.

**Schema and releases**
- Migrations are forward-only SQL files. Never edit one that was applied. Add a column first; remove the old one a release later.
- No skipped, disabled or weakened test to get a green run. Fix the cause or stop and report.

**People**
- Every string a person reads exists in German and English and comes from the message catalog.
- Every screen works by keyboard and passes the automated accessibility check.
- Explanations for a merchant are written for someone who is not an engineer.

**The proof of concept**
- It is a source of rules, not of code or content. Never copy client-specific text, product names, prompts or data from it.

## Commands

| Command | Does |
| --- | --- |
| `pnpm install` | Install all workspaces |
| `pnpm dev` | Local stack: PostgreSQL, mail catcher, fake Shopify, fake AI provider, all roles with reload |
| `pnpm check` | Stages 1 to 5 of CI (static, unit, integration, contract, build), in the same order; the browser, site and evaluation stages run in CI outside it ([`42-quality.md`](./42-quality.md) 4.11) |
| `pnpm test` / `pnpm test:int` / `pnpm test:e2e` | Unit · integration (real PostgreSQL, two seeded shops) · browser |
| `pnpm db:migrate` / `pnpm db:types` | Apply migrations · regenerate query types |
| `pnpm eval` | Run the advisor evaluation sets against the configured model route |
| `pnpm docs:shots` | Regenerate documentation screenshots from the end-to-end tests |

## When you are stuck

Stop and report: what you tried, the exact error or contradiction, the chapter and requirement id, and the two options you see. Do not widen your task, weaken a rule or invent a vendor fact to get unstuck.
