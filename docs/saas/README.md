# Build specification

This folder is the **single source of truth** for building the product: a multi-tenant SaaS for Shopify
shops in the EU, built from scratch. Coding agents and people build from these files and from nothing
else. The folder is self-contained and moves into the new repository as `docs/` on the first day of the
build.

The product in one paragraph: it advises shoppers in the storefront (AI sales advisor), remembers every
customer (customer platform), writes back personally with a staff member's approval (Desk and
Campaigns), shows honestly what that earned (Proof) and is lawful by construction (Trust). It is
optimised for European merchants: hosted on Hetzner in Germany, AI inference by a European provider,
no transfer of personal data outside the EU by the platform, German and English from the first day.

Status: **version 1.0 of the specification, 17 December 2026**, complete and reviewed: eight reviews
(privacy, EU hosting, Shopify, security, onboarding and website, buildability, completeness,
consistency) and their fixes are in. What still waits for the owner is in
[`00-decisions.md`](./00-decisions.md) section 3, each item with the default the build uses until then.
Product name, domains and legal entity are not chosen yet; the files use the tokens
`{{product_name}}`, `{{domain}}`, `{{link_domain}}` and `{{company}}`.

## How to read it

| You are | Read |
| --- | --- |
| The owner, wanting the overview | [`00-decisions.md`](./00-decisions.md) (what is decided, what waits for you), then [`02-product.md`](./02-product.md) and [`50-build-plan.md`](./50-build-plan.md) |
| A coding agent starting a work package | [`AGENTS.md`](./AGENTS.md), [`01-foundation.md`](./01-foundation.md), the work package in [`50-build-plan.md`](./50-build-plan.md), then the chapters it names |
| A reviewer checking a pull request | The requirement ids named in the pull request, in their owner chapters; [`42-quality.md`](./42-quality.md) for the definition of done |
| A lawyer or data-protection officer | [`41-privacy-security.md`](./41-privacy-security.md), [`15-trust.md`](./15-trust.md), [`research/eu-legal-requirements.md`](./research/eu-legal-requirements.md) |

## The files

| File | Owns |
| --- | --- |
| [`00-decisions.md`](./00-decisions.md) | Decisions of the owner, defaults the build proceeds with, open questions on the owner's side, the decision log |
| [`01-foundation.md`](./01-foundation.md) | Principles, system overview, stack, repository layout, tenancy pattern, conventions, the registry of names, phases, the chapter template, the definition of done |
| [`AGENTS.md`](./AGENTS.md) | Rules for coding agents (becomes the root `AGENTS.md` of the new repository) |
| [`02-product.md`](./02-product.md) | What the product is and for whom, modules and scope by phase, plays, vertical packs, localisation scope, non-goals, glossary, the structures that make the product hard to replace |
| [`03-data-model.md`](./03-data-model.md) | Every table, column, key and index; personal-data class, retention and erasure behaviour per table |
| [`04-api.md`](./04-api.md) | Every interface: HTTP routes, the streaming protocol, webhooks, jobs, events, settings, flags, entitlement keys, error codes, environment variables |
| [`10-shopify-app.md`](./10-shopify-app.md) | The app as Shopify sees it: configuration, scopes, install and tokens, webhooks, imports, reconcile, extensions, review gates |
| [`11-advisor.md`](./11-advisor.md) | The advisor's turn loop and the shared AI layer: provider port, model roles, prompt layers, tools, guardrails, retrieval, evaluation |
| [`12-widget.md`](./12-widget.md) | The storefront widget: delivery, user interface, protocol on the browser side, storage, consent gating, accessibility |
| [`13-brain.md`](./13-brain.md) | The catalog mirror and the Brain: what the advisor knows, interview, rehearsal, versions, vertical packs |
| [`14-customers.md`](./14-customers.md) | Customer mirror, order ledger, facts, lifecycle, the Customer X-ray, profiles, identity |
| [`15-trust.md`](./15-trust.md) | Consent, double opt-in, suppression, the gate chain, data-subject requests, erasure, retention, audit, the legal centre |
| [`16-outreach.md`](./16-outreach.md) | Plays, signals, the Desk, drafts and checks, approval to send, discount codes, campaigns |
| [`17-messaging.md`](./17-messaging.md) | The mail provider port, sending domains, rendering, transactional mails, delivery events |
| [`18-proof.md`](./18-proof.md) | Attribution, experiments and their statistics, benchmarks, the metric registry, reports |
| [`19-admin-app.md`](./19-admin-app.md) | The merchant app: navigation, every screen, roles and permissions, the operator console |
| [`20-onboarding.md`](./20-onboarding.md) | Integration and onboarding for non-technical teams, step by step, with screen copy |
| [`21-auth.md`](./21-auth.md) | Authentication and authorisation for every kind of identity; keys and secrets; web security |
| [`22-billing.md`](./22-billing.md) | Plans as data, entitlements, metering, top-ups, the trial, billing through Shopify |
| [`30-site.md`](./30-site.md) | The public website: landing page and pricing page with copy in German and English, trust and legal pages |
| [`31-docs.md`](./31-docs.md) | Help centre for merchants, developer documentation, internal documentation (ADR and runbook templates, the required runbook list), legal document versions, status communication, support process |
| [`40-infrastructure.md`](./40-infrastructure.md) | Hetzner topology, network, deploys, PostgreSQL operations, backups, observability, infrastructure runbooks, cost |
| [`41-privacy-security.md`](./41-privacy-security.md) | The GDPR framework: roles, data inventory, data flows, sub-processors, measures, AI Act, security programme, launch checklists |
| [`42-quality.md`](./42-quality.md) | Test layers, fakes, AI evaluation, CI/CD, release process, performance budgets |
| [`50-build-plan.md`](./50-build-plan.md) | Milestones and work packages in build order, each with dependencies, requirement ids and acceptance |
| [`90-poc-reference.md`](./90-poc-reference.md) | What is worth re-reading in the proof of concept, per chapter. A reading aid, never a source of truth |
| [`research/`](./research/) | Dated research briefs with sources (hosting, AI providers, mail, tooling, Shopify platform, EU law) and the prompt for the market research |

## Rules of the specification

1. **Each fact has one owner chapter.** Other chapters link to it. If two files disagree, the owner
   chapter wins; [`01-foundation.md`](./01-foundation.md) wins over every chapter on stack, layout,
   tenancy, conventions and names; [`00-decisions.md`](./00-decisions.md) wins on what is decided.
   The consolidated files [`03-data-model.md`](./03-data-model.md) and [`04-api.md`](./04-api.md) win
   over the "Data" and "Interfaces" sections of the chapters on the exact shape of a table or contract.
2. **Change the specification first.** A change in behaviour is a change to the owner chapter in the
   same pull request, before or with the code.
3. **Requirements carry an id and a phase**, for example `OUT-014 [P2]`. Pull requests and tests name
   the ids they implement. The prefixes and phases are defined in the foundation.
4. **Vendor facts carry a date.** Prices, limits and interfaces of Shopify, the AI provider, the mail
   provider and Hetzner were collected on the date in each research brief. A work package that depends
   on one re-checks it first; what a brief could not confirm is marked "to verify at build time".
5. **This is engineering, not legal advice.** The legal chapters state the requirements the build
   follows and list the questions a lawyer must answer before each launch gate.

## Relation to the earlier documents

- [`../SAAS_PLAN.md`](../SAAS_PLAN.md) is the business plan: market, product idea, prices, economics,
  go-to-market, risks. It stays the place for the "why" and the money. Where it describes technology,
  this folder replaces it.
- The repository around this folder is the proof of concept built for one shop. It is not ported.
  [`90-poc-reference.md`](./90-poc-reference.md) says where it is worth reading.
- Links that leave this folder (to the business plan and to the proof of concept's rollout list) are
  background, not part of the specification. When the folder moves into the new repository they no
  longer resolve; nothing in the specification depends on them.
