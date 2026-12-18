# 50 — Build plan

> **Owner of:** the order of the build: milestones, work packages, their dependencies, acceptance, and what the owner must have ready when. **Not here:** behaviour — the owner chapters.

## 1. How to use this plan

1. One work package (WP) is one branch and one pull request; the branch and the pull-request title start with its id (`wp-1.07-…`).
2. Take the first package in build order whose dependencies are merged and whose "Needs from the owner" is met or has a default in [`00`](./00-decisions.md) §3; packages with the same wave letter can be built in parallel.
3. Read the chapters and sections the package names and [`AGENTS.md`](./AGENTS.md); the owner chapters define behaviour, this plan only order and acceptance.
4. Where the specification is wrong, unclear or contradicted by a fact found while building, change the specification first, in the same pull request or one before it, and say so in the description; never build around it.
5. A spike merges a finding under `docs/spikes/` and the specification changes it causes, never its throw-away code.
6. A package is closed when its "Done when" statements and the definition of done of [`01`](./01-foundation.md) §12 hold, the reviewing agent reports no open `blocker` or `major` ([`42`](./42-quality.md) §4.16), and the owner merges.
7. Tests name the requirement ids they prove, so `docs/trace.json` shows what is done per phase; a requirement counts as built only when traced.
8. A milestone is closed when its packages are merged and its closing check passes; a phase ends at its exit gate in section 2.
9. When reality differs (a package too large, a missing dependency, a late owner answer), the pull request that finds it changes this plan: split a package as `WP-1.07a` and `WP-1.07b`, never renumber, and move requirement ids so each stays in exactly one package.
10. A late owner item blocks only the packages that name it; they are built against the default of [`00`](./00-decisions.md) §3 where one exists.

## 2. Overview

| Phase | Goal | Exit gate | Work packages | Agent-days | Owner-days |
| --- | --- | --- | --- | --- | --- |
| P0 Foundations | Repository, CI, infrastructure, tenancy, the Shopify app shell, authentication and observability; the AI and mail ports with fakes; the model route measured | [`01`](./01-foundation.md) §10: an empty app installs on a development store from the production app record and deploys to staging and production (section 3.1) | 54 (6 S, 34 M, 14 L) | 65 | 21 |
| P1 Advisor pilot | The advisor live at the pilot shops after Shopify's first review, with catalog, Brain, widget, onboarding wizard, consent capture with double opt-in, plans and billing, the website with legal pages and the help centre | Gate G1 of [`42`](./42-quality.md) §4.17, including the privacy checklist of [`41`](./41-privacy-security.md) §4.19, and Shopify's review gate 1 of [`10`](./10-shopify-app.md) §4.14 | 98 (0 S, 42 M, 56 L) | 154 | 40 |
| P2 Outreach pilot | Customers, X-ray, Desk with three plays, sending domains and Proof with experiments live at the pilots | Gate G2 of [`42`](./42-quality.md) §4.17, Shopify's review gate 2 of [`10`](./10-shopify-app.md) §4.14 and each pilot's legal sign-off | 47 (0 S, 19 M, 28 L) | 75 | 19 |
| P3 Public launch | Self-service from the website to live, all plans and top-ups, the remaining plays, campaigns, guided selling, public API and developer docs, the App Store listing | Gate G3 of [`42`](./42-quality.md) §4.17 | 40 (1 S, 22 M, 17 L) | 56.5 | 20 |
| P4 Widening | Further EU languages and markets, letters, inbound mail, voice, autopilot for proven plays, agent channels | None: each package closes on its own (section 7) | 12 stubs, sized when planned | not estimated | 5, owner tasks only |

Each row is counted from its phase's section (sections 3 to 7); phase 4 holds stubs that are sized when they are planned.

Assumptions:
- **Agent-days** per package: S 0.5, M 1, L 2. They exclude the reviewing agent and rework, which add roughly a fifth.
- **Owner-days** are review and merge per package (S 0.1, M 0.15, L 0.25 days) plus the owner tasks of the tables "What the owner must have ready" (11.35 days in phase 0, 19.8 in phase 1), rounded.
- **Calendar time** is not agent-days divided by agents. The longest dependency chain is 14 agent-days in phase 0 and 28 in phase 1, and the owner's review rate, Shopify's review of about 30 days ([`10`](./10-shopify-app.md) §4.14) and the lawyer's answers (O6) usually decide when the first pilot goes live. The plan assumes one full-time builder from January 2027 and no second person before phase 3 (O2).
- **Infrastructure** is size S from phase 0; its monthly cost is stated only in [`40`](./40-infrastructure.md) §4.17.

Dependencies between milestones. An arrow points from a milestone to the milestones that build on it; a two-headed arrow joins milestones whose packages build on each other. Milestones overlap: a package waits only for its own dependencies, so parts of a later milestone start early; the wave tables in sections 3.1 and 4.1 give the exact order.

```text
Phase 0
  M0.1 Repository, CI ──┬──► M0.2 Data, tenancy, test bed ──┬──► M0.3 App shell, sign-in, Shopify spikes ──┐
   (Hetzner spike       │                                   ├──► M0.5 AI port, harness, model spike         │
    beside it)          └──► M0.4 Staging infrastructure ───┴──► M0.6 Mail port, vendor spike, site         │
                                                                                                             ▼
                                          M0.4 Production and gated deploys ──► Phase 0 exit (WP-0.52)

Phase 1
  M1.1 Shopify data, catalog ──┐     M1.6 App screens, console ──┐     M1.2 Trust, consent, mail ──┐
                               ▼                                 ▼                                 ▼
                         M1.3 Advisor ◄────────────►  M1.4 Brain · M1.5 Widget · M1.7 Proof and billing
                                                                 │
             M1.9 Website, help centre ───────────────►  M1.8 Onboarding wizard
                                                                 │
                                                                 ▼
                                    M1.10 Operations, Shopify review gate 1, gate G1 (WP-1.98)
```

## 3. Phase 0 — Foundations

Everything later phases stand on. Phase 0 ends as [`01`](./01-foundation.md) §10 states: repository, CI, infrastructure, tenancy, the Shopify app shell, authentication and observability exist; an empty app installs on a development store and deploys to staging and production. Only fixture shops, development stores with synthetic data and the internal shop exist in this phase. The spikes come first in their milestones, because their findings can change a design.

### 3.1 Milestones

| Milestone | Name | Outcome | Work packages (wave) | Waves | Closing check | Owner prerequisites |
| --- | --- | --- | --- | --- | --- | --- |
| M0.1 | Repository and merge pipeline | Every change is checked by `pnpm check` on the own CI runner, reviewed by a second agent and merged only by the owner. | WP-0.01 (A), WP-0.04 (B), WP-0.05 (B), WP-0.07 (C), WP-0.08 (C) | A–C | Stages 1 to 5 of [`42`](./42-quality.md) §4.11 required on branch and merge commit (QA-037); `pnpm docs:spec-check` green | Source host (O11); Hetzner project `ops` (O11) |
| M0.2 | Data, tenancy and test bed | Tenant data is separated by forced row-level security, checked on every merge, with deterministic fixture shops, fakes and the queue. | WP-0.09 (C), WP-0.13 (D), WP-0.14 (D), WP-0.15 (D), WP-0.19 (E), WP-0.20 (E), WP-0.26 (F), WP-0.34 (G) | C–G | `pnpm db:check` and the isolation suite block merges ([`42`](./42-quality.md) §4.4) | — |
| M0.3 | Shopify app shell and sign-in | The empty app installs on a development store, verifies every request, keeps its tokens fresh, takes webhooks and compliance topics, and operators sign in; the storefront, intake and billing facts are verified. | WP-0.02 (A), WP-0.10 (C), WP-0.16 (D), WP-0.54 (D), WP-0.21 (E), WP-0.27 (F), WP-0.28 (F), WP-0.29 (F), WP-0.30 (F), WP-0.35 (G), WP-0.36 (G), WP-0.37 (G), WP-0.38 (G), WP-0.39 (G), WP-0.45 (H), WP-0.46 (H), WP-0.51 (I) | A–I | Journey E1 on the fake admin host ([`42`](./42-quality.md) §4.6); compliance topics answer on staging ([`10`](./10-shopify-app.md) §4.14 item 8) | Partner organisation, app records, development stores (O11, O7 a); name and domains (O5); recovery key holder (O31) |
| M0.4 | Infrastructure, staging and production | Staging and production run at size S on Hetzner with encrypted backups, telemetry, paging, egress control and gated deploys. | WP-0.03 (A), WP-0.11 (C), WP-0.17 (D), WP-0.18 (D), WP-0.22 (E), WP-0.23 (E), WP-0.24 (E), WP-0.31 (F), WP-0.32 (F), WP-0.33 (F), WP-0.40 (G), WP-0.47 (H), WP-0.48 (H), WP-0.52 (I), WP-0.53 (J) | A–J | Staging smoke tests, the production watch and an automatic rollback rehearsed ([`42`](./42-quality.md) §4.12); a point-in-time restore on staging ([`40`](./40-infrastructure.md) §4.7) | Hetzner (O11, O39 c); probe provider (O39 b); cost (O39 d); on-call (O10); DNS (O5); deploy windows (O42 b) |
| M0.5 | AI layer and model choice | Every model call goes through one metered port, and the route for the pilots is chosen on measured figures. | WP-0.06 (B), WP-0.12 (C), WP-0.25 (E), WP-0.41 (G), WP-0.42 (G), WP-0.49 (H) | B–H | Harness self-test in every pull request ([`42`](./42-quality.md) §4.10); ADR with the measurements of [`11`](./11-advisor.md) §4.17 that need no guardrails | Mistral account, addendum and zero-retention request (O11, O36 a); evaluation spend (O42 a); O8 if no route passes |
| M0.6 | Mail port, site and docs skeleton | Mail runs through one port against Mailpit, the vendor facts are verified, and the site with help centre renders on staging. | WP-0.43 (G), WP-0.44 (G), WP-0.50 (H) | G–H | `pnpm docs:check` green; staging answers with `noindex` (WEB-045) | Mail accounts and written answers (O11, O28); mail domain (O5, O29) |

Phase 0 is complete when every milestone check passes and the last statement of WP-0.52 holds: the empty app installs from the production app record and shows Home.

| Wave | Work packages that can run in parallel |
| --- | --- |
| A | WP-0.01, WP-0.02, WP-0.03 |
| B | WP-0.04, WP-0.05, WP-0.06 |
| C | WP-0.07, WP-0.08, WP-0.09, WP-0.10, WP-0.11, WP-0.12 |
| D | WP-0.13, WP-0.14, WP-0.15, WP-0.16, WP-0.17, WP-0.18, WP-0.54 |
| E | WP-0.19, WP-0.20, WP-0.21, WP-0.22, WP-0.23, WP-0.24, WP-0.25 |
| F | WP-0.26, WP-0.27, WP-0.28, WP-0.29, WP-0.30, WP-0.31, WP-0.32, WP-0.33 |
| G | WP-0.34, WP-0.35, WP-0.36, WP-0.37, WP-0.38, WP-0.39, WP-0.40, WP-0.41, WP-0.42, WP-0.43, WP-0.44 |
| H | WP-0.45, WP-0.46, WP-0.47, WP-0.48, WP-0.49, WP-0.50 |
| I | WP-0.51, WP-0.52 |
| J | WP-0.53 |

### 3.2 What the owner must have ready

| What | Question | Needed by | Lead time | Owner effort (days) |
| --- | --- | --- | --- | --- |
| Source-code host organisation, with the owner as the only person allowed to merge | O11 | WP-0.01, day 1 | 1 day | 0.25 |
| Hetzner account with two-factor sign-in and the projects of [`40`](./40-infrastructure.md) §4.2; servers of size S ordered early in `nbg1`, else `fsn1` | O11, O10, O39 c | WP-0.03, day 1 | Days; order early because of Hetzner's capacity shortage (O10) | 0.5 |
| Product name after a trademark search, `{{domain}}` and `{{link_domain}}`, the contracting company, liability insurance | O5 | WP-0.10, WP-0.11, WP-0.22 | 1–3 weeks (trademark search, company) | 2 |
| Shopify Partner organisation, the public app record (unlisted), the staging app record and development stores; whether a pilot needs its own app (asked in writing) | O11, O7 a | WP-0.02, WP-0.10 | 1–2 weeks; Partner Support's answer several weeks | 1 |
| Partner Support's written answers on billing currency and the Billing API in euro | O7 c, O7 d | WP-0.46; binding for the billing packages of phase 1 | Several weeks; ask on day 1 | 0.25 |
| Mistral account on the EU endpoint with two workspaces; the processing addendum; the written zero-retention and no-training confirmation | O11, O36 a, O9 | WP-0.12, WP-0.49 | Weeks for the written confirmation; ask on day 1 | 0.5 |
| Account for the second EU AI route | O11 | WP-0.49 | 1–2 weeks | 0.25 |
| Scaleway and Lettermint accounts; Lettermint's and AhaSend's written answers; the platform mail domain | O11, O28, O29, O5 | WP-0.50; warm-up before the first pilot | Weeks for written answers; the domain needs warm-up | 0.5 |
| The second EU provider for the probe, status page and paging relay | O39 b | WP-0.33 | 1 day (default Scaleway `fr-par`) | 0.1 |
| The stand-in, the holder of the offline recovery key, an age identity per operator, a FIDO2 key and a WireGuard peer per device | O2 f, O31 | WP-0.17, WP-0.18, WP-0.36 | 1–2 weeks for hardware keys | 1 |
| A phone with ntfy, the on-call address, who is on call for the database | O10 | WP-0.23, WP-0.33 | 1 day | 0.25 |
| The production cost of [`40`](./40-infrastructure.md) §4.17 accepted | O39 d | WP-0.48 | — | 0.1 |
| Production node addresses in the IP allow-list of the Shopify Dev Dashboard (OPS-005) | — | WP-0.48 | Same day | 0.1 |
| Deploy windows, freezes and the evaluation spend | O42 a, O42 b | WP-0.49, WP-0.52 | — | 0.25 |
| Whether anonymised questions from the proof of concept may be used (default no) | O22 (with O1) | WP-0.42 | — | 0.1 |
| Countries, languages and support hours of the pilot year | O14 | WP-0.42, phase 1 | — | 0.1 |
| Vertical of the first pilot pack (default: `general` and a synthetic pack) | O20 | WP-0.06 | — | 0.1 |
| Maintenance of the proof of concept and the scope cuts signed off | O12, O13 | Start of phase 0 | — | 0.5 |
| The lawyer engaged now, because nothing goes live with real shoppers before the starter kit is answered | O6 | Phase 1 legal packages | 4–8 weeks | 1 |
| Prospect calls and the pilot offer wording, in parallel with the build | O3, O15 | Phase 1 onboarding | Weeks | 2 |
| Manual checks: install from the production app record; operator accounts in production | — | WP-0.52 | — | 0.5 |

The work packages follow in build order.

### WP-0.01 — Repository skeleton and tooling
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | — |
| Chapters | [`01`](./01-foundation.md) §3, §4, §4.1; [`AGENTS.md`](./AGENTS.md); [`42`](./42-quality.md) §4.1; [`41`](./41-privacy-security.md) §4.18 |
| Requirements | DOC-023, SEC-043, QA-001 |
| Needs from the owner | The source-code host organisation, with the owner as the only person allowed to merge (O11) |

**Build:**
- The repository with the layout of 01 §4: `apps/{admin,edge,worker,site}`, `packages/{core,contracts,db,platform,shopify,ai,mail,modules/*,widget,ui,i18n,plans,packs,testing}`, `extensions/{theme,pixel}`, `tests/`, `infra/`, `docs/`; each package with an `index.ts` and one placeholder test.
- pnpm workspaces and Turborepo; TypeScript strict ESM; Node LTS ≥ 22.12 pinned; Biome; dependency-cruiser with the rules of 01 §4.1.
- The dependency policy of SEC-043: exact pins, a check of the 7-day minimum release age and of the licence allow-list, telemetry of tools switched off; Renovate configured to respect both.
- The specification copied into `docs/` and `AGENTS.md` at the root (DOC-023).
- Vitest projects and folders per test layer of 42 §4.1, with a check that each test file sits in its layer's place (QA-001).
- A pull-request template carrying the definition of done of 01 §12.

**Done when:**
- `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck` and `pnpm test` succeed on a fresh clone.
- dependency-cruiser fails a fixture in which `packages/core` imports a package and one in which `apps/edge` imports React.
- The dependency check fails on a version range, on a package younger than 7 days and on a disallowed licence (one fixture each).
- A test file outside its layer's folder fails the layer check.

### WP-0.02 — Spike: the embedded admin frame
| | |
| --- | --- |
| Size | S (up to half a day) |
| Depends on | — |
| Chapters | [`19`](./19-admin-app.md) §4.1, §4.2, §4.8, §10; [`21`](./21-auth.md) §10; [`42`](./42-quality.md) §4.3 |
| Requirements | — |
| Needs from the owner | The Shopify Partner organisation and a development store (O11) |

**Build:**
- A throw-away app from Shopify's React Router template on a development store, on a spike branch that is never merged.
- Answers 19 §10: whether `polaris-2.js` renders and may be used outside the Shopify admin; App Bridge's calls for toast and save bar; whether the host reports a colour scheme; whether `<s-app-nav>` shows badges and limits its entries; how Shopify's mobile app renders screens and workspaces.
- Records which single keys reach the app inside the frame and inside `<s-app-window>`, and which collide with the admin's own shortcuts (input for the keyboard review mode of Phase 3).
- Records the content-security-policy sources App Bridge and Polaris need (21 §10).

**Done when:**
- `docs/spikes/embedded-frame.md` answers each item with a screenshot or a recorded key event.
- If `polaris-2.js` cannot be used outside the admin, an ADR introduces wrappers in `packages/ui` with a second implementation (19 §10), merged with the finding.
- 19 §4.8 states which keys work in the frame, or records that the keyboard mode needs its fallback.

### WP-0.03 — Spike: Hetzner platform facts
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | — |
| Chapters | [`40`](./40-infrastructure.md) §4.1–4.3, §4.6, §4.8, §10 |
| Requirements | — |
| Needs from the owner | The Hetzner account with the projects of 40 §4.2 and two-factor sign-in (O11); the primary location (O39 c) |

**Build:**
- Throw-away resources in project `staging`, created and destroyed from a scratch OpenTofu state; synthetic data only.
- Answers the Hetzner items of 40 §10: server types and prices with `hcloud`; `pgbench` p99 latency on a Volume against the 20 ms limit of 40 §4.1; whether Hetzner Firewalls filter private traffic; per-bucket credentials; SSE-C with lifecycle and versioning; alias-IP move time; the load balancer's TCP idle timeout against the 30-second keep-alive of 12; Caddy's Hetzner DNS module and CNAME following; Clevis and Tang on the Debian 13 image; kamal-proxy loopback binding; the Hetzner DNS zone limit; the S3-compatible container for CI.
- Checks that the server types of size S can be ordered in `nbg1`, with `fsn1` as the fallback (O39 c).
- Writes each fact with command and output to `docs/spikes/hetzner-platform.md`.

**Done when:**
- The finding answers every Hetzner item of 40 §10 with a measured value, or states that it is not possible and which fallback 40 names.
- Where a fact contradicts 40 (for example Volume latency above 20 ms p99, which moves the database to a local-disk partition), 40 is changed in the same pull request.
- No resource with the spike's label remains in any project.

### WP-0.04 — CI runner, registry and the merge pipeline
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-0.01, WP-0.03 |
| Chapters | [`40`](./40-infrastructure.md) §4.2, §4.5; [`42`](./42-quality.md) §4.11, §4.16; [`02`](./02-product.md) §7 |
| Requirements | QA-002, QA-004, QA-037, QA-051, QA-052, QA-053, SEC-044, PRD-003 |
| Needs from the owner | The Hetzner project `ops` (O11); the owner's merge rights on the source host (O11) |

**Build:**
- OpenTofu state `ops`: `ci-1`, bucket `ops-registry` with `distribution`, encrypted state bucket `ops-tofu-state`; the self-hosted runner on `ci-1` accepts no inbound connection (set-up through the break-glass rule of 40 §4.15 until WP-0.17).
- `pr.yml` with stages 1 to 5 as `pnpm check`, run on every push and on the merge commit; test containers on a Docker network without egress, so no merge-pipeline test reaches an outside host (QA-002).
- Coverage gates of QA-004 (`packages/core` 100 % lines and functions, 95 % branches, no ignore comments; 80 % of changed lines elsewhere).
- The scan stage: SBOM, OSV-Scanner and Grype blocking critical and high findings with a fix (SEC-044).
- Branch protection on `main`: pull request, approving review, required checks on branch and merge commit, squash, up to date (QA-037); `CODEOWNERS` naming the owner for sign-in, row-level policies, cryptography, egress and `trust.*` (QA-052).
- The review workflow: a second agent reviews against 42 §4.16 and rates findings; open `blocker` or `major` blocks the merge (QA-051); the template asks for the proof of each definition-of-done item (QA-053) and confirms that nothing of 02 §7 "Not in the product" is built (PRD-003).
- Skeletons of `nightly.yml` and `weekly.yml`.

**Done when:**
- A pull request runs `pr.yml` on `ci-1` with stages 1 to 5 as required checks, and the p90 duration is reported against the 20-minute target.
- A test that opens a connection to an outside host fails in CI.
- A fixture image with a known high vulnerability that has a fix fails the scan stage.
- `main` refuses a direct push and an unapproved merge; a change under a `CODEOWNERS` path waits for the owner.
- A branch that lowers `packages/core` coverage below 100 % fails.

### WP-0.05 — Platform core: configuration, logging, clock and errors
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.01 |
| Chapters | [`01`](./01-foundation.md) §7; [`42`](./42-quality.md) §4.1, §4.3; [`04`](./04-api.md) §1, §17 |
| Requirements | QA-003 |
| Needs from the owner | — |

**Build:**
- `packages/platform/config`: environment read once at start through a Zod schema per process role; a missing or invalid variable stops the process (01 §7).
- `packages/platform/log`: structured JSON with `request_id`, `shop_id`, `role` and `module` on every line, request context carried through `AsyncLocalStorage`.
- `packages/platform/clock` and a seeded random source; a lint rule forbids `Date.now()`, argument-less `new Date()` and `Math.random()` elsewhere; a test helper fails on fixed sleeps (QA-003).
- `packages/platform/errors`: typed errors with a stable snake-case `code` and the HTTP envelope `{ error: { code, message, request_id, details? } }` (04 §1, §17).
- Token helpers: random 128-bit values in base64url, stored as hashes (01 §7).

**Done when:**
- A process started without a required variable exits and names it.
- The lint fails on `Date.now()` outside `packages/platform/clock`.
- Unit tests prove the error envelope, including `request_id` from the request context.

### WP-0.06 — Pack format and the pack check
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.01 |
| Chapters | [`13`](./13-brain.md) §4.11, §4.12; [`02`](./02-product.md) §4.4; [`41`](./41-privacy-security.md) §4.9 |
| Requirements | BRN-050, BRN-054, PRD-015..PRD-017, SEC-028 |
| Needs from the owner | The vertical of the first pilot pack (O20; default: `general` and the synthetic `fixture` pack until a pilot is signed) |

**Build:**
- A Zod schema for `packs/<pack_key>/<version>.json` with every part of 02 §4.4 in German and English.
- `pnpm packs:check`: missing parts or languages (PRD-015); URLs, e-mail addresses, prices and Shopify ids (PRD-016); need keys as `<dimension>.<slug>` with known dimensions (PRD-017); renamed or reused keys and `retired_in`/`merged_into` (BRN-054); special categories of Art. 9 GDPR in keys, fields or labels (SEC-028); a version must pass before release (BRN-050).
- A draft of the `general` pack and the synthetic `fixture` pack.

**Done when:**
- `pnpm packs:check` passes on both packs and fails on a fixture for each rule.
- Stage 1 of `pnpm check` runs it.

### WP-0.07 — Contracts package
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.05 |
| Chapters | [`01`](./01-foundation.md) §3, §4; [`42`](./42-quality.md) §4.5; [`04`](./04-api.md) §1, §11 |
| Requirements | QA-017 |
| Needs from the owner | — |

**Build:**
- `packages/contracts`: Zod schemas, fixtures per contract and OpenAPI 3.1 generation (`pnpm contracts:openapi`).
- The first contracts: the error envelope, `/healthz` and `/readyz` (04 §11), and the version triple `protocol`, `loader`, `panel` of the widget (WGT-008, types only).
- The contract-test harness: provider and consumer import the same fixtures (QA-017); a check that every schema has at least one fixture.

**Done when:**
- Contract tests of `/healthz` and `/readyz` pass on both sides with shared fixtures.
- Removing a fixture fails the "every contract has fixtures" check.
- CI fails when the generated OpenAPI file differs from the committed one.

### WP-0.08 — Documentation pipeline and specification checks
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.04 |
| Chapters | [`31`](./31-docs.md) §4.1, §4.10, §4.17; [`42`](./42-quality.md) §4.16; [`AGENTS.md`](./AGENTS.md) |
| Requirements | DOC-024, DOC-029, DOC-047, QA-005 |
| Needs from the owner | — |

**Build:**
- `pnpm docs:spec-check`: duplicate requirement ids, missing phase tags, broken relative links and anchors, `OPEN (owner)` lines without a default, tests naming unknown ids (DOC-024).
- `pnpm docs:spec-check` also fails on an id used again after its `removed` or `not used` line and on a number missing inside the chapter's sequence or a subsection's block without such a line (DOC-024, 01 §11).
- `docs/trace.json`, generated from test titles that name requirement ids and from manual records in `docs/qa/`, with a report of traced ids per phase (QA-005).
- `docs/engineering/onboarding.md` and a weekly CI job that runs its commands on a fresh clone (DOC-029).
- A first `pnpm docs:check` and the documentation checklist of 31 §4.17 in the pull-request template; the merge waits for both checks and the ticked list (DOC-047).
- The ADR template of 31 §4.10 under `docs/adr/`.

**Done when:**
- `pnpm docs:spec-check` passes on the specification and fails on a fixture with a duplicate id and on one with a broken anchor.
- `docs/trace.json` lists the ids that this package's own tests name.
- The weekly onboarding job runs green on a fresh clone.
- A pull request without the ticked documentation checklist cannot merge.

### WP-0.09 — Database, roles and the two doors
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-0.05 |
| Chapters | [`01`](./01-foundation.md) §6, §7; [`03`](./03-data-model.md) §1, §3; [`40`](./40-infrastructure.md) §4.6; [`42`](./42-quality.md) §4.1 |
| Requirements | QA-010 |
| Needs from the owner | — |

**Build:**
- `packages/db`: dbmate migrations (forward only), Kysely with generated types, roles `app_tenant`, `app_platform`, `app_auth` (`DATABASE_URL_AUTH`, schema `auth` only) and `app_migrator` (plus `replicator`, `monitor`, `pgbouncer_auth`), extensions `vector`, `pg_trgm`, `unaccent`, `pg_stat_statements`; the grants of 01 §6 in migrations, mirrored in `packages/db/grants.ts`.
- `db.withShop(shopId, fn)` and `db.asPlatform(reason, fn, { shopIds })` with `set_config('app.shop_id', …, true)` and the per-role `statement_timeout` of 40 §4.6; the caller passes the shop ids it targets, a lookup that resolves a shop records it through `tx.touchShop(id)`, and a scan across shops records none and sets `details.scope = all_shops`; a lint rule forbids any other database access.
- The tables `organizations`, `shops` (policy on `id`), `shop_installations`, `memberships` and `shop_keys` of 03 §3, with policies and `pii:` comments; the key logic of `shop_keys` stays in WP-0.15, and `memberships` is created without its user foreign key, which WP-0.36's migration adds once schema `auth` exists.
- Testcontainers with the production PostgreSQL 18 image, pgvector and PgBouncer in transaction mode; integration tests connect as `app_tenant`, `app_platform` or `app_auth` through PgBouncer (QA-010); one template database cloned per worker.

**Done when:**
- An integration test as `app_tenant` without `app.shop_id` sees no row of `shops`; with shop A's id it sees only A.
- A query outside `db.withShop` and `db.asPlatform` fails the lint.
- A test that connects as the table owner, or around PgBouncer, fails a guard.
- `app_tenant` has no `BYPASSRLS` after `pnpm db:migrate` on an empty database.

### WP-0.10 — Shopify app skeleton, configuration files and app records
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.04, WP-0.05 |
| Chapters | [`10`](./10-shopify-app.md) §4.1, §4.13, §4.15, §10 |
| Requirements | SHP-001..SHP-004, SHP-044, SHP-057, SHP-058 |
| Needs from the owner | The Shopify Partner organisation, the public app record (unlisted) and the staging app record, development stores (O11); product name and domains for the app URLs (O5); whether a pilot needs a second app record (O7 a) |

**Build:**
- `apps/admin` from Shopify's React Router 7 template with `@shopify/shopify-app-react-router`; `shopify.app.toml` and `shopify.app.staging.toml` as the only place for scopes, subscriptions, App Proxy, network access and metafield definitions, deployed only by CI and never with `--allow-deletes` (SHP-001, SHP-002).
- The app registry in `packages/shopify`: each installation stores its client id; only the registry resolves secrets (SHP-004).
- One API-version constant for the client, both configuration files and every extension; CI fails when they differ (SHP-044); the version chosen by 10 §10 item 7.
- The release job deploys an app version only when the server release that handles its topics, routes and endpoints is live on that environment (SHP-003).
- `pnpm check` runs `shopify app security check` and validates every GraphQL document against the pinned schema (SHP-057); Shopify's CLI and Dev MCP server at pinned versions with `OPT_OUT_INSTRUMENTATION=true` (SHP-058).

**Done when:**
- CI creates an app version on the staging app record; a deploy from a workstation is refused by configuration.
- CI fails when a configuration file names another API version than the constant.
- The release job refuses an app version whose server release is not live.
- The security check and the GraphQL validation run in stage 1.

### WP-0.11 — Staging network, firewalls, load balancer and `mon-1`
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-0.03, WP-0.04 |
| Chapters | [`40`](./40-infrastructure.md) §4.1, §4.2, §4.3, §4.5 |
| Requirements | OPS-003, OPS-005, OPS-010, OPS-015, OPS-020 |
| Needs from the owner | The Hetzner projects (O11); `{{domain}}` delegated to Hetzner DNS (O5) |

**Build:**
- The OpenTofu modules of 40 §4.5 and state `staging`: one node with database, LB11, zone `staging.{{domain}}`, bucket `stg-private`; and `mon-1` in project `prod`, built now because the VPN and the telemetry hang on it; how it serves staging across projects is settled in 40 first (see the gaps).
- Hetzner Firewalls: nothing reachable from the internet except the application nodes through the load balancer and the WireGuard port (OPS-003).
- The load balancer passes TCP 80 and 443 with the PROXY protocol and checks `GET /healthz` on port 8081 (OPS-010, OPS-015).
- Protected primary IPv4 addresses for nodes running `admin` or `worker`, the generated `infra/shopify-allowlist.txt` and `pnpm ops:allowlist-check` (OPS-005).
- The nightly `tofu plan` raising `platform.infra_drift` (OPS-020); prepares OPS-001 and OPS-002.

**Done when:**
- `tofu apply` builds staging from an empty project, and a second run plans no change.
- An external port scan finds only 80 and 443 on the load balancer and the WireGuard port.
- `pnpm ops:allowlist-check` fails when a node address is missing from the allow-list file.
- A change made in the Hetzner console is reported by the nightly plan.

### WP-0.12 — AI provider port, adapters and the scripted fake
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-0.05 |
| Chapters | [`11`](./11-advisor.md) §4.1, §4.2, §4.12; [`42`](./42-quality.md) §4.3 |
| Requirements | ADV-001..ADV-005, ADV-007, ADV-011, ADV-079 |
| Needs from the owner | The Mistral account with the EU endpoint and two workspaces, storefront and back office (O11) |

**Build:**
- The `AiProvider` port of 11 §4.1 with the adapters `mistral` (only `api.eu.mistral.ai`; chat completions, embeddings and moderation, ADV-004) and `openai-compatible`; the scripted fake with timed chunks, tool calls, structured output, deterministic embeddings and the fault switches of 42 §4.3 (ADV-002, ADV-079).
- A lint forbidding vendor SDKs and model hosts outside `packages/ai` (ADV-001); the typed registry `packages/ai/call-sites.ts` and `routes.json` as the only map from role to model (ADV-003).
- The EU allow-list `packages/ai/endpoints.ts`, checked when `edge` and `worker` start (ADV-005).
- `AI_MISTRAL_KEY_STOREFRONT` for storefront call sites, `AI_MISTRAL_KEY_BACKOFFICE` for the rest (ADV-007).
- Reasoning content dropped in the adapter: never stored, logged, shown or replayed (ADV-011).

**Done when:**
- A model id outside `routes.json` and a vendor SDK import outside `packages/ai` fail lint.
- `worker` refuses to start with a route whose host is missing from `endpoints.ts`.
- Each fault switch of the fake has a test, and both adapters pass the shared port tests against recorded responses.
- A storefront call site uses the storefront key.

### WP-0.13 — The schema check
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.09 |
| Chapters | [`42`](./42-quality.md) §4.4, §4.14; [`41`](./41-privacy-security.md) §4.2; [`03`](./03-data-model.md) §1, §7, §16; [`40`](./40-infrastructure.md) §4.5; [`01`](./01-foundation.md) §6 |
| Requirements | QA-007, SEC-005, SEC-006, OPS-022, TRU-046 |
| Needs from the owner | — |

**Build:**
- `pnpm db:check` builds the schema from an empty database and fails on every rule of 42 §4.4: a tenant table without `shop_id` leading its keys, without the forced policy, or with a non-composite tenant foreign key; a table neither tenant nor on `packages/db/platform-tables.ts` (03 §7) (QA-007).
- The `pii:` rule: exactly one known class per column (SEC-005), and `pii:sensitive` fails (SEC-006).
- A retention class per table and an entry in the erasure plan and the purge plan of 03 §16 for every table with a personal column (TRU-046); prepares TRU-052 and SEC-007.
- The migration lint of 40 §4.5: no `DROP`, `RENAME`, type narrowing, `NOT NULL` without default or non-concurrent index on a large table unless a `-- contract-after:` header names the release (OPS-022).
- The grant comparison of 01 §6: `information_schema.role_table_grants` and `pg_proc` against `packages/db/grants.ts`; any difference fails.

**Done when:**
- `pnpm db:check` passes on the schema and fails on five fixture migrations: no `shop_id`, no policy, a column without class, a `pii:sensitive` column, a personal table without plan entries.
- A migration with `DROP COLUMN` and no `-- contract-after:` header fails CI.
- A migration that grants `select` on the queue schema or on `rate_limit_buckets` to `app_tenant` fails `pnpm db:check`.
- The check runs in stage 3 and blocks merges.

### WP-0.14 — Audit log, settings, flags, alerts table and the rate limiter
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.09 |
| Chapters | [`21`](./21-auth.md) §3.11, §4.10, §6; [`01`](./01-foundation.md) §6, §7; [`03`](./03-data-model.md) §3, §4, §6; [`04`](./04-api.md) §14, §15, §18, §19 |
| Requirements | AUT-055, AUT-062, AUT-063 |
| Needs from the owner | — |

**Build:**
- `audit_log` and `platform_audit_log`; `platform.audit` as their only writer, inside the transaction of the change, with ids and codes only and the audit-event registry (AUT-062); run-time roles get `INSERT` and `SELECT` only (AUT-063); `db.asPlatform` writes `auth.platform_access` here with its reason, caller and the shop ids touched.
- `shop_settings` and `shop_settings_history` with the registry in `packages/platform/settings`; `feature_flags` and `shop_feature_flags` with the flag registry (04 §14, §15).
- `alerts` and `platform.alert(code, …)` upserting by `dedupe_key`, with the code registry `packages/platform/alerts/registry.ts` (paging follows in WP-0.33).
- `audit_purge(before)` (01 §6): a `security definer` function owned by `app_migrator`, executable by `app_platform` only, deleting the audit rows older than `before` and refusing a `before` later than `now()` minus 24 months; `platform.retention.run` (WP-1.63) calls it.
- `rate_limit_buckets`, reached by the tenant role only through `rate_limit_hit(bucket, key, limit, window)`, a `security definer` function owned by `app_migrator` with a fixed `search_path`, and the limiter of 21 §4.10 (two weighted fixed windows behind an in-process counter, keys with shop and `ip_hash`); buckets `webhook.invalid` and `auth.factor.fail`; a fault of the limiter lets the request pass and raises `auth.limiter_fault` (AUT-055).

**Done when:**
- An audit row written inside a transaction disappears with its rollback.
- `UPDATE` and `DELETE` on both audit tables fail for `app_tenant` and `app_platform`.
- `audit_purge` refuses a `before` later than `now()` minus 24 months, and `app_tenant` cannot execute it.
- A setting write with an unknown key or an invalid value is refused, and every accepted change leaves a history row.
- With the limiter's store failing, requests pass and `auth.limiter_fault` is raised.
- A `db.asPlatform` call for shop A that resolves shop B through `tx.touchShop` leaves one audit row naming both; a scan across shops leaves `details.scope = all_shops`.

### WP-0.15 — Keys, envelope encryption and shop data keys
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.09 |
| Chapters | [`21`](./21-auth.md) §3.11, §4.9; [`40`](./40-infrastructure.md) §4.9; [`03`](./03-data-model.md) §3 (`shop_keys`) |
| Requirements | AUT-047..AUT-051, AUT-068 |
| Needs from the owner | — |

**Build:**
- The key registry: entries `KEY_<PURPOSE>_<id>` as `active` or `verify`; a process exits at start when a purpose it needs has no active key, two, or material shared with another purpose (AUT-048); each role gets only the keys of 21 §4.9 (AUT-051).
- Verification only with keys of the token's own purpose, selected by `kid`; an unknown `kid` is a rejection (AUT-049).
- `shop_keys`: one DEK per shop wrapped by the active KEK with XChaCha20-Poly1305; values `v1.<dek id>.<nonce>.<ciphertext>` bound to shop, table, column and row id (AUT-050).
- `pnpm keys:new <PURPOSE>`, the rotation steps of 21 §4.9 and the job `platform.keys.rewrap`.
- A check that the Shopify client secret and access tokens never serve as key material or fallback (AUT-047).
- On `edge` a DEK is unwrapped only inside `db.withShop` for the shop of the verified credential and never cached across requests; a dependency-cruiser rule allows imports of the decrypt functions in `apps/edge` only from the two modules AUT-068 names (AUT-068).

**Done when:**
- A process with two active keys for one purpose, or none for a needed purpose, exits at start.
- A ciphertext copied to another row or another shop does not decrypt.
- A token signed with another purpose's key and a token with an unknown `kid` are both rejected.
- After a KEK rotation and `platform.keys.rewrap`, no row names the old KEK id.
- An import of a decrypt function in `apps/edge` outside the two allowed modules fails the dependency-cruiser check.

### WP-0.16 — Spike: Better Auth for operators
| | |
| --- | --- |
| Size | S (up to half a day) |
| Depends on | WP-0.10 |
| Chapters | [`21`](./21-auth.md) §4.3, §4.4, §10; [`04`](./04-api.md) §7; [`03`](./03-data-model.md) §3 |
| Requirements | — |
| Needs from the owner | — |

**Build:**
- A throw-away branch with one Better Auth instance in `apps/admin` against a Testcontainers database, synthetic accounts only.
- Checks the Better Auth 1.7 items of 21 §10: custom table names in schema `auth`; two instances in one process; `__Host-` cookie names; link verification behind our own `POST`; hashed session token or signed cookie; rotation of its secret; the security release of 3 November 2026; models required beyond 03 §3.
- Checks a Playwright passkey authenticator for the browser tests (42 §10).

**Done when:**
- `docs/spikes/better-auth.md` answers each item.
- A failed item is answered by an ADR naming the fallback of 21 §10, and 03 §3 lists any extra table, both in the same pull request.

### WP-0.17 — Host baseline, VPN and maintenance
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.11 |
| Chapters | [`40`](./40-infrastructure.md) §4.2, §4.15, §4.16; [`41`](./41-privacy-security.md) §4.18 |
| Requirements | OPS-013, OPS-090, OPS-091, OPS-092, SEC-045 |
| Needs from the owner | One WireGuard peer and one FIDO2 key per device of the owner and the stand-in (O2 f) |

**Build:**
- The Ansible role `baseline` of 40 §4.15 on every host (Debian 13, unattended security upgrades, reboot window, SSH with keys on the private interface only, FIDO2 for people, one sudo account per person, chrony, UTC, capped logs, hardened containers) and a nightly check-mode run reporting drift (OPS-091).
- WireGuard on `mon-1`, one peer per device, `ci-1` as a peer; no public SSH anywhere (OPS-090); `ops.{{domain}}` and its sub-hosts answer only inside the VPN (OPS-013).
- Break-glass through `break_glass_ssh_cidr`, at most one hour, writing `platform.break_glass`.
- The patch rules: security fixes within SEC-045's deadlines tracked as labelled issues, other updates within 30 days through Renovate, fixes only in November (OPS-092, SEC-045).

**Done when:**
- SSH from the internet fails on every host; through WireGuard it works with a FIDO2 key.
- After the `site` playbook, check mode reports no drift; a manual change is reported the next night.
- `ops.{{domain}}` is unreachable from outside the VPN.

### WP-0.18 — Secrets and separated environments
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.11 |
| Chapters | [`40`](./40-infrastructure.md) §4.9; [`21`](./21-auth.md) §4.9; [`41`](./41-privacy-security.md) §4.7 |
| Requirements | OPS-060, OPS-062, OPS-063, QA-016, SEC-020, SHP-055 |
| Needs from the owner | One age identity per operator and the offline identity sealed in two places, with its holder named (O31, O2 f) |

**Build:**
- SOPS files per environment and group (`shared`, `edge`, `admin`, `worker`, `db`, `mon`) under `infra/deploy/secrets/<env>/`; each role receives only its own file and the shared one (OPS-060).
- Staging with its own project, Shopify app, low-limit vendor keys and age identities, holding synthetic data only, development stores included (OPS-062, SEC-020, SHP-055).
- GitHub environments: only deploy and infrastructure workflows get production credentials or VPN keys, never a coding agent (OPS-063); the secret scan in stage 1.
- `pnpm test:infra` fails when a non-production configuration names a production host, bucket or key, and no script copies production rows or objects elsewhere except backups and merchant exports (QA-016).

**Done when:**
- The `edge` container on staging holds no variable of the `worker` file.
- A workflow other than deploy or infrastructure cannot read a production secret.
- `pnpm test:infra` fails on a staging file that names a production bucket.

### WP-0.54 — Shopify fake
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-0.10, WP-0.02 |
| Chapters | [`42`](./42-quality.md) §4.3; [`10`](./10-shopify-app.md) §4.3, §4.5, §4.6, §4.8, §4.11; [`21`](./21-auth.md) §4.8 |
| Requirements | QA-012 |
| Needs from the owner | — |

**Build:**
- `packages/testing/fakes/shopify`, the Shopify fake of 42 §4.3: Admin GraphQL per operation, validated against the pinned schema of WP-0.10; token exchange and refresh with expiring tokens; a cost bucket per plan; bulk operations with JSONL results; the Billing API confirming at once; HMAC-signed webhooks with Shopify's headers; an App Proxy signer; cart and theme-fixture pages; a host page with a fake App Bridge, as WP-0.02 found the real one.
- The fault switches of 42 §4.3: latency, `5xx`, a timeout before or after commit, `THROTTLED`, `401`, `403` as from the IP allow-list, withheld fields, and webhook duplicate, reorder, delay, loss and storm.
- An unknown request answers `501 unmatched_request` and fails the test; a check that every document in `packages/shopify/operations/` has a handler (QA-012).
- Tokens, webhooks and proxy requests signed with the client id and secret of the app record a test names, so a test can register a second record.

**Done when:**
- A request without a handler fails its test with `501 unmatched_request`, and a document in `packages/shopify/operations/` without a handler fails the check.
- A query that does not validate against the pinned schema is refused by the fake.
- Each fault switch has a test.
- An integration test of `packages/shopify` runs against the fake without reaching a Shopify host.

### WP-0.19 — Catalog, Brain and conversation tables
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.13 |
| Chapters | [`03`](./03-data-model.md) §8, §9, §10; [`13`](./13-brain.md) §5; [`11`](./11-advisor.md) §5 |
| Requirements | — |
| Needs from the owner | — |

**Build:**
- Migrations for the tables that 03 tags [P0] for internal and fixture shops: `products`, `product_variants`, `collections`, `product_collections`, `catalog_markets`, `variant_prices`, `product_documents`, `shop_pages`, `catalog_sync_state`; `brain_versions`, `brain_items`, `packs`, `shop_packs`, `eval_sets`, `eval_cases`, `eval_runs`, `eval_results`; `visitors`, `conversations`, `messages`, `recommendations`.
- Each with its policy, `pii:` comments, retention class and plan entries; vector columns without an approximate index (ADV-049).
- The repository functions the seed and the measurement driver need; prepares BRN-001.

**Done when:**
- `pnpm db:check` passes with the new tables.
- The erasure and purge plans name every new table with a personal column.
- An integration test stores a product with variants and a conversation with messages for a fixture shop and reads them back.

### WP-0.20 — Queue, jobs and the domain-event outbox
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-0.09, WP-0.14 |
| Chapters | [`01`](./01-foundation.md) §6, §8.1, §8.2, §9.3, §9.4; [`04`](./04-api.md) §12, §13; [`40`](./40-infrastructure.md) §4.6, §10 |
| Requirements | — |
| Needs from the owner | — |

**Build:**
- pg-boss in a schema owned by `app_migrator`; the listener on `DATABASE_URL_QUEUE` (direct, `app_platform`); `queue_enqueue(name, payload, options)` as a `security definer` function (job names from the registry only, payload `shop_id` equal to `app.shop_id`), pg-boss's insert behind it verified (40 §10); `app_tenant` holds no grant on the queue schema.
- The job wrapper of 01 §8.1: enqueue in the causing transaction, payload of ids with `shop_id`, shop loaded and checked active, `db.withShop`, start, end and outcome recorded, idempotency keys, checkpoints, fair share per shop, schedules spread by shop hash in the shop's time zone, dead letters raising `platform.job_dead`.
- The queues and the job registry of 04 §12.
- `outbox_events` and the dispatcher delivering to in-process subscribers, with the event registry of 04 §13; rows deleted 30 days after dispatch.

**Done when:**
- A job enqueued in a rolled-back transaction never runs.
- A tenant transaction enqueues only through `queue_enqueue`, and a payload naming another shop is refused.
- A job of an uninstalled shop stops at its next step.
- A job that keeps failing lands in the dead letters and raises `platform.job_dead`.
- An event reaches its subscriber exactly once across a worker restart.

### WP-0.21 — Embedded requests, the Principal and staff roles
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.10, WP-0.14, WP-0.54 |
| Chapters | [`21`](./21-auth.md) §4.1, §4.2, §4.5, §10; [`10`](./10-shopify-app.md) §4.3; [`04`](./04-api.md) §1 |
| Requirements | SHP-010, SHP-011, AUT-002, AUT-003, AUT-007..AUT-010 |
| Needs from the owner | — |

**Build:**
- Shopify's managed installation; no OAuth callback logic and no field for a shop domain (SHP-010).
- Every `/app/*` request verified by Shopify's server package (HS256; `exp`, `nbf`, `aud`, `iss`, `dest`) with the secret of the app record that AUT-067 names, `aud` equal to the `app_client_id` of the installation of `dest` (the default record before the first install), else `401` with the code fixed in 04 §17 (SHP-011, AUT-007); the shop comes from the verified credential only (AUT-002).
- One `Principal` per request before module code runs (AUT-003); no cookie or browser storage for embedded authentication (AUT-008).
- The online token exchange at a staff member's first request and every 24 hours, copying the profile into `memberships` and discarding the token (AUT-009); the Shopify account owner always resolves to `owner` (AUT-010).
- The session-token items of 21 §10 checked (staff-user claim, token in the first load's URL, online token fields, patched package versions).

**Done when:**
- Journey E1 of 42 §4.6 runs up to the token exchange on the fake admin host.
- A session token whose `aud` is another record's client id answers `401 session_token_invalid`.
- A request carrying shop A's token and naming shop B in path or body acts on A only.
- The app opens in a Chrome incognito window on a development store.
- The account owner stays `owner` after the stored role is set to `viewer`.

### WP-0.22 — Ingress TLS and encrypted private legs
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.17 |
| Chapters | [`40`](./40-infrastructure.md) §4.3, §4.5; [`41`](./41-privacy-security.md) §4.7 |
| Requirements | OPS-004, OPS-011, SEC-017, QA-028 |
| Needs from the owner | `{{domain}}` and `{{link_domain}}` registered and delegated (O5) |

**Build:**
- Caddy on the application nodes after the PROXY-protocol load balancer: TLS, HSTS, the numbered rules of 40 §4.3 (`/internal/*` answers 404, flushing on `api.{{domain}}`, body limits, apex redirect, `X-Robots-Tag` on staging).
- Wildcard certificates for `{{domain}}` and `{{link_domain}}` by DNS-01 through a token limited to zone `acme.{{domain}}` (OPS-011).
- The internal CA and verified TLS on every private leg: PgBouncer, PostgreSQL, replication, backups, telemetry, the operator surface (OPS-004, SEC-017).
- `infra/plaintext-allowlist.yaml` and the configuration test in `pnpm test:infra` (QA-028).

**Done when:**
- `www`, `api` and a link host of staging serve valid wildcard certificates.
- `pnpm test:infra` fails on a fixture leg without TLS and passes on the real configuration.
- A packet capture on staging's private network shows no plaintext database traffic.

### WP-0.23 — PostgreSQL primary, standby and pooling
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-0.17 |
| Chapters | [`40`](./40-infrastructure.md) §4.6, §4.12 |
| Requirements | OPS-030..OPS-033, SEC-018 |
| Needs from the owner | Who is on call for the database (O10; default: self-run with a standby) |

**Build:**
- Ansible roles `postgres`, `pgbouncer`, `luks` and `tang`: PostgreSQL 18 from PGDG with `vector`, `pg_trgm`, `unaccent`, `pg_stat_statements`, checksums and the configuration of 40 §4.6 (OPS-030).
- PgBouncer ≥ 1.26.1 in transaction mode with the pools of 40 §4.6 and client TLS; direct connections only for the queue listener, migrations, replication and backups (OPS-031).
- LUKS2 for data and WAL, Clevis bound to two Tang servers, the recovery passphrase only in SOPS (OPS-032, SEC-018).
- Statement and idle-transaction timeouts per role (OPS-033).
- The streaming standby with `sslmode=verify-full`, slot `standby_b` and the alias `pg-rw` (a temporary standby on staging); checks that `unaccent` folds "ß" to "ss" (11 §10).

**Done when:**
- On staging the application roles connect only through PgBouncer with TLS; a plaintext connection is refused.
- A rebooted database node unlocks unattended through Tang; with both Tang servers down it waits for the passphrase.
- A query past its role's timeout is cancelled.
- The `pgbench` p99 latency of the chosen storage is recorded against the 20 ms limit.

### WP-0.24 — Telemetry on `mon-1`
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-0.17, WP-0.05 |
| Chapters | [`40`](./40-infrastructure.md) §4.10; [`41`](./41-privacy-security.md) §4.9; [`21`](./21-auth.md) §8 |
| Requirements | OPS-070, SEC-025, SEC-026, AUT-060 |
| Needs from the owner | — |

**Build:**
- On `mon-1`: VictoriaMetrics, VictoriaLogs, VictoriaTraces, Grafana and GlitchTip with the retentions of 40 §4.10, on an encrypted volume; an OpenTelemetry Collector per node that deletes `url.full`, `url.query`, `client.address`, `user_agent.original` and all headers (OPS-070).
- The OpenTelemetry SDK in every role; spans named by `http.route`.
- The error-report hook that scrubs e-mail patterns, Shopify search phrases, bearer tokens and link-token segments (SEC-025); `[redacted]` for auth-route query strings and link-token segments (AUT-060).
- The label allow-list of SEC-026 enforced in the metrics helper.
- Grafana dashboards per role.

**Done when:**
- Logs, metrics, traces and an error report of a staging request arrive on `mon-1`, joined by `request_id`.
- A metric with a label outside the allow-list fails its unit test.
- An error carrying an e-mail address and a bearer token arrives scrubbed in GlitchTip.

### WP-0.25 — `ai.call` with metering and the internal shop
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.12, WP-0.13 |
| Chapters | [`11`](./11-advisor.md) §4.11, §4.16; [`03`](./03-data-model.md) §10 (`ai_calls`) |
| Requirements | ADV-006 |
| Needs from the owner | — |

**Build:**
- `ai.call` as the single entry point with role, call site, budget key, timeout and output limit.
- One `ai_calls` row per provider request, failed and aborted ones included, with tokens, latency, outcome and a cost frozen from `packages/ai/prices.json` in micro-euros, without content (ADV-006).
- The internal shop (`shops.is_internal`) for work without a merchant.

**Done when:**
- An aborted streaming call writes one row with outcome `aborted` and the tokens received.
- No prompt or answer text appears in `ai_calls` or in telemetry (redaction suite).

### WP-0.26 — Local stack, storage and clock fakes, and fixture shops
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.19, WP-0.15, WP-0.54 |
| Chapters | [`42`](./42-quality.md) §4.2, §4.3; [`40`](./40-infrastructure.md) §4.9; [`41`](./41-privacy-security.md) §4.7 |
| Requirements | OPS-061, QA-014, QA-015 |
| Needs from the owner | — |

**Build:**
- Docker Compose for `pnpm dev`: PostgreSQL 18 with pgvector, PgBouncer in transaction mode, Mailpit, the S3-compatible container and the fakes, the Shopify fake of WP-0.54 among them; no production credential (OPS-061).
- Storage and clock fakes.
- `pnpm db:seed`: fixture shops A and B of 42 §4.2 and the internal shop, deterministic from a fixed seed, with collisions, tracers and the fixture time (QA-014), filling the tables that exist.
- The fixture lint: e-mail domains, the phone list (its fictional ranges verified, 42 §10) and the denylist `packages/testing/denylist.sha256` (QA-015).

**Done when:**
- `pnpm dev` starts on a fresh clone without any credential.
- Two runs of `pnpm db:seed` on empty databases produce identical dumps.
- The fixture lint fails on an address at a real domain and on a denylisted token.

### WP-0.27 — Shopify token service
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-0.21, WP-0.15, WP-0.20, WP-0.54 |
| Chapters | [`21`](./21-auth.md) §4.8; [`10`](./10-shopify-app.md) §4.3, §5; [`04`](./04-api.md) §12, §17 |
| Requirements | SHP-012..SHP-017, AUT-043..AUT-046 |
| Needs from the owner | — |

**Build:**
- `shopify.getAccessToken(shopId, { sessionToken? })` with the lease of 21 §4.8; exchange (`expiring=1`) and refresh run outside any transaction; the pair is stored envelope-encrypted with both expiry times and read only inside `packages/shopify` (SHP-013, SHP-014, AUT-043, AUT-044).
- The first install in the order of 10 §4.3 step 3: one short transaction through `db.asPlatform('shopify.install')` upserts the shop (with a new organization only for a new shop), its `shop_keys` row and the installation with token state `none`; the request then claims the lease, the winner exchanges the ID token outside any transaction, and one transaction stores the pair under the shop's data key, sets `ok`, releases the lease and enqueues `shop.install`; a request that loses the lease waits and uses the stored pair (SHP-012).
- The job `shop.install` (10 §4.3 step 5, §5): one shop query fills the Shopify-derived columns of `shops` and `shops.slug`, stores granted scopes, sets status `active` and emits `shop.installed`; `shop/update` and `app/scopes_update` reuse the same function.
- Refresh on demand below 120 seconds of validity and daily through `shopify.token.refresh`, spread by shop hash (SHP-015, AUT-045); a refresh whose result was not stored is repeated with the stored refresh token (SHP-016).
- A rejected refresh sets `reauth_required`, holds the shop's Shopify jobs without failing them, raises `shopify.token_reauth_required` (audience Shop) and heals at the next embedded request (SHP-017, AUT-046); states `refresh_failing` and `revoked`; an alert when a refresh token is 30 days from expiry.

**Done when:**
- Two concurrent first requests create one organization, one shop and run one exchange.
- After an install on the fake, `shops` holds the fixture's currency, time zone, storefront origins and slug and status `active`, and two runs of the job emit `shop.installed` once.
- Two concurrent callers cause exactly one refresh at the fake.
- A crash injected between Shopify's answer and the store is followed by a successful refresh with the stored refresh token.
- A rejected refresh holds the shop's Shopify jobs, and the next embedded request restores `ok`.
- The database holds the tokens only as ciphertext.

### WP-0.28 — Permissions, route manifest and security headers
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.21 |
| Chapters | [`21`](./21-auth.md) §4.1, §4.11; [`19`](./19-admin-app.md) §4.6; [`04`](./04-api.md) §1 |
| Requirements | AUT-001, AUT-004, AUT-005, AUT-006, AUT-025, AUT-026, AUT-056..AUT-058 |
| Needs from the owner | — |

**Build:**
- The route-manifest test: every route of `admin` and `edge` declares one mechanism of 21 §4.1 or is listed in `packages/platform/auth/public-routes.ts` (AUT-001).
- `can(principal, permission)` as one pure function in `packages/core`, fed by one matrix file (AUT-025); `requirePermission(request, key)` in every loader, action and handler, with `403 forbidden` audited (AUT-026).
- Headers per surface of 21 §4.11; `frame-ancestors` for the verified shop on embedded responses and `'none'` elsewhere (AUT-056); `__Host-` cookies only, none on `api.{{domain}}` and link hosts (AUT-057); the `Origin` check for cookie-authenticated writes (AUT-058).
- Static checks for no password anywhere (AUT-004) and no credential in a query string except the test token named in 04 (AUT-006); a manifest flag for routes whose only protection would be a public value, refused by the test (AUT-005).

**Done when:**
- A route without a declared mechanism fails the manifest test.
- `can()` has full coverage over the matrix file.
- An embedded response for shop A sends `frame-ancestors https://a.myshopify.com https://admin.shopify.com` and no wildcard.
- A cross-origin cookie-authenticated `POST` to the operator console answers `403 csrf_origin_mismatch`.

### WP-0.29 — Webhook intake
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.20, WP-0.10, WP-0.14, WP-0.54 |
| Chapters | [`10`](./10-shopify-app.md) §4.4, §4.5; [`04`](./04-api.md) §5; [`21`](./21-auth.md) §3.11, §4.10 |
| Requirements | SHP-018..SHP-021, SHP-027, AUT-038, AUT-067 |
| Needs from the owner | — |

**Build:**
- `POST /webhooks/shopify` on `edge`: the signature over the raw body verified in constant time before parsing, `401` without storing on failure (SHP-018, AUT-038), bucket `webhook.invalid`.
- The secret chosen by the rule of AUT-067: the current and previous secret of the app record of the shop's installation, loaded through the intake lookup `db.asPlatform('shopify_webhook_intake')`, or the environment's default record for a shop without an installation; a delivery that verifies only with another record's secret is refused and raises `auth.app_record_mismatch` (AUT-067).
- A delivery stored in `webhook_inbox` under `X-Shopify-Webhook-Id` with `shopify.webhook.process` enqueued in the same transaction, answered `200` within 1 second at p99 (SHP-019); a repeated id answered `200` and not processed again (SHP-020); `503` while the database is unreachable (SHP-021).
- The verifier is chosen per source before parsing, so the mail providers' adapters plug in the same way (AUT-038; their routes arrive with MSG-045).
- The topic dispatch of 10 §4.4 with the Phase 0 topics.
- A platform test proving `/webhooks/shopify` and `/proxy/*` exempt from every bot challenge (SHP-027).

**Done when:**
- A delivery with a bad signature gets `401` and leaves no row; a good one delivered three times is processed once.
- A webhook that verifies only with another registered record's secret gets `401` and raises `auth.app_record_mismatch`.
- With the database stopped, intake answers `503`.
- An integration benchmark keeps the p99 answer time under 1 second at 50 deliveries per second.
- The exemption test passes for both paths.

### WP-0.30 — Spike: App Proxy and the theme app extension
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.10, WP-0.22 |
| Chapters | [`12`](./12-widget.md) §4.1, §4.6, §10; [`10`](./10-shopify-app.md) §4.10, §4.11; [`21`](./21-auth.md) §10; [`20`](./20-onboarding.md) §10 |
| Requirements | — |
| Needs from the owner | — |

**Build:**
- A throw-away proxy route on a staging node behind the load balancer (deployed by hand; the pipeline is not needed) and a minimal app embed on a development store.
- App Proxy latency (200 requests), caching, unchanged bodies and headers, whether a streamed answer survives the proxy (the design streams from `api.{{domain}}` directly, SHP-049), the client address Shopify forwards and `logged_in_customer_id` with new customer accounts.
- The Liquid objects of 12 §10 item 2, reading `$app.widget_config` inside an app embed and the JSON metafield size; `[network_access]` entries and subresource integrity under Shopify's merged policy; the storefront origin of an unpublished theme preview.
- The items of 20 §10 that concern the storefront: the deep link that switches on `advisor-embed`, survival of the embed across uninstall and reinstall, app embeds on the password page, the theme name in storefront HTML, and whether `shop.brand` is readable without a theme scope (01 §9).

**Done when:**
- `docs/spikes/app-proxy-and-embed.md` answers each item, with latency percentiles.
- 10, 12, 20 or 21 is changed where a fact differs, in the same pull request.
- The way the loader learns a changed proxy path is recorded (12 §10 item 1).

### WP-0.31 — Backups, point-in-time recovery and object storage
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-0.23 |
| Chapters | [`40`](./40-infrastructure.md) §4.7, §4.8; [`15`](./15-trust.md) §4.13 |
| Requirements | OPS-040..OPS-042, OPS-050, OPS-051 |
| Needs from the owner | O39 (a): no backup copy outside Hetzner before Phase 2 (default) |

**Build:**
- pgBackRest ≥ 2.59.3, stanza `main`, two encrypted repositories in locations B and C with their own passphrases, asynchronous archiving and the schedule of 40 §4.7; `platform.wal_archive_failing` above 5 minutes of lag (OPS-040).
- Time retention for 28 days of point-in-time recovery, and nothing older than the 35-day backup horizon in backups, WAL, object versions or mirrors (OPS-041, OPS-042).
- The buckets of 40 §4.8 with versioning and lifecycle; tenant objects under `shops/<shop_id>/` with SSE-C and the key id in the metadata (OPS-050); `platform/trust-journal/` in A and C for the horizon plus 30 days (OPS-051); `pnpm ops:sse-rotate`; the job `platform.storage.mirror`.
- The storage port in `packages/platform/storage` with shop-prefixed keys and SSE-C for every module.
- A first `pnpm ops:restore-drill` on staging.

**Done when:**
- A staging restore to 30 minutes ago reaches that point, checked by a marker row.
- A blocked archive target raises `platform.wal_archive_failing` within the threshold.
- The storage port refuses a tenant write without SSE-C, and a read with another key fails.
- `pnpm test:infra` confirms each bucket's lifecycle against 40 §4.8.

### WP-0.32 — Images, deploys and the staging pipeline
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-0.22, WP-0.23, WP-0.18, WP-0.09 |
| Chapters | [`40`](./40-infrastructure.md) §4.5; [`42`](./42-quality.md) §4.11, §4.12, §4.14; [`04`](./04-api.md) §11 |
| Requirements | OPS-021, OPS-023, OPS-024, OPS-025, QA-038, QA-039, QA-048 |
| Needs from the owner | — |

**Build:**
- One image for `admin`, `edge` and `worker` and a static `site` image, built once by CI from `main` with SBOM, scans and cosign signature, promoted by digest (OPS-025, QA-038); the version of 42 §4.14 in every image (QA-048).
- Kamal 2 configuration (`admin.yml`, `admin-ops.yml`, `edge.yml`, `worker.yml`, `site.yml`, `node.yml`) and `pnpm deploy:<env> <sha>` with one lock per environment, following the steps of 40 §4.5: signature, `pnpm db:migrate` under the migration lock with stop on failure (OPS-021), graceful worker stop, handover by health check with drain (OPS-023), smoke checks, `platform.deploy`.
- Every `main` build deploys to staging, and its smoke tests (`tests/smoke`) gate promotion (QA-039).
- `platform.smoke.ping`, enqueued by each deploy's smoke check, which fails the deploy (`platform.deploy_failed`) unless a worker completes the job within 30 seconds ([`42`](./42-quality.md)).
- `kamal rollback <version>` per role without schema change (OPS-024); `/healthz` and `/readyz` on every role.

**Done when:**
- A merge to `main` is live on staging within the pipeline run and its smoke tests pass.
- A deploy with a failing migration stops while the old version keeps serving.
- No request fails during a deploy under constant test traffic.
- `kamal rollback` restores the previous version within 5 minutes.

### WP-0.33 — Alerts, paging, external probe and status page
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.24 |
| Chapters | [`40`](./40-infrastructure.md) §4.11, §10; [`31`](./31-docs.md) §4.15; [`04`](./04-api.md) §18 |
| Requirements | OPS-071, OPS-072, OPS-074, OPS-082, DOC-035 |
| Needs from the owner | The second EU provider for `probe-1` (O39 b, default Scaleway `fr-par`); a phone with ntfy and the on-call address (O10) |

**Build:**
- Every alert a registered code with severity, audience and runbook, a static check on raised codes (OPS-071); `platform.alerts.evaluate` every minute; the vmalert rules of 40 §4.11; Alertmanager routing by `infra/oncall.yaml`, `critical` to ntfy and mail.
- `probe-1` at the second EU provider with Gatus: probes of the public hosts and a sample link host, and `mon-1`'s heartbeat every minute, paging after 5 missing minutes (OPS-072).
- `status.{{domain}}` on Gatus outside Hetzner with the components of 40 §7 in German and English, and `pnpm ops:status-post` (OPS-074, DOC-035).
- `platform.clock_skew` above 1 second of skew; every host in UTC (OPS-082).
- The items of 40 §10 on ntfy for iOS without a non-EU relay, Alertmanager mail through the transactional provider and the `probe-1` price.

**Done when:**
- A synthetic `critical` alert reaches the on-call phone within 5 minutes; a `warning` arrives by mail.
- Stopping `mon-1`'s heartbeat pages through `probe-1` within 6 minutes.
- With every staging host stopped, a status post in German and English appears on `status.{{domain}}`.
- A host clock skewed by 2 seconds raises `platform.clock_skew`.
- A code raised in code but missing from the registry fails CI.

### WP-0.34 — Isolation suite
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.13, WP-0.26 |
| Chapters | [`42`](./42-quality.md) §4.4; [`41`](./41-privacy-security.md) §4.8; [`01`](./01-foundation.md) §6 |
| Requirements | QA-008, QA-009, SEC-019 |
| Needs from the owner | — |

**Build:**
- A registry of every exported repository function with its case: called as shop A with A's ids and with B's colliding ids, it must neither return nor change a row of B (QA-008); a function without a case fails CI.
- Carrier checks beyond the database from the checklist of 41 §4.8: cache keys, object keys under `shops/<shop_id>/`, queue payloads and rate-limit keys (QA-009, SEC-019).
- The suite runs in stage 3 and blocks merges.

**Done when:**
- The suite passes for every repository function of Phase 0.
- A fixture function that reads through `db.asPlatform` without a shop filter fails it.
- An exported function without a case, an object key without the shop prefix and a job payload without `shop_id` each fail CI.

### WP-0.35 — The empty embedded shell
| | |
| --- | --- |
| Size | S (up to half a day) |
| Depends on | WP-0.02, WP-0.28 |
| Chapters | [`19`](./19-admin-app.md) §4.1, §4.2, §7.1 |
| Requirements | ADM-002, ADM-009 |
| Needs from the owner | — |

**Build:**
- `app-bridge.js` as the first script; navigation declared only through `<s-app-nav>` from the entries of 19 §7.1, each behind its module flag; no own sidebar, top bar or search (ADM-002).
- `packages/ui/shell` with `useShell()` for toast, save bar and workspace, using what WP-0.02 found (ADM-009).
- An empty Home at `/app`.

**Done when:**
- The app shows Home inside the Shopify admin of a development store, with Home as the only navigation entry.
- A lint fails a screen that calls App Bridge directly.

### WP-0.36 — Operator sign-in and the break-glass command
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.16, WP-0.28, WP-0.32 |
| Chapters | [`21`](./21-auth.md) §4.4; [`04`](./04-api.md) §7, §8; [`19`](./19-admin-app.md) §7.5; [`40`](./40-infrastructure.md) §4.3 |
| Requirements | AUT-021, AUT-024, ADM-045, AUT-069 |
| Needs from the owner | The second operator and the holder of the offline recovery key (O31, O2 f) |

**Build:**
- The service `admin-ops` (`ADMIN_SURFACE=ops`) on the private address behind `mon-1`, with own components and no third-party script (ADM-045).
- The Better Auth instance of `ops.{{domain}}`: `/auth/sign-in`, `/auth/enrol/<token>`, `/auth/enrol`, `/auth/verify`, `/auth/sign-out` (04 §7); passkey with user verification plus TOTP, no e-mail link; cookie `__Host-ops_session` with the lifetimes of 21 §4.1; tables in schema `auth`, reached through the adapter on `app_auth` (AUT-021); the migration also adds the user foreign key of `memberships` that WP-0.09 left out.
- `pnpm ops:operator-create <address>` (enrolment URL valid 30 minutes) and the break-glass `pnpm ops:operator-reset`, both audited (AUT-024).
- `platform.auth.cleanup` (hourly, on the queue of WP-0.20) deleting expired sessions, verifications and rate-limit rows by the windows of AUT-069; the link codes, invitations and orphan accounts join it with their tables.

**Done when:**
- On staging the operator console answers only through the VPN, and sign-in needs passkey and TOTP (Playwright with a virtual authenticator).
- Two operator accounts exist on staging; the reset command restores access for an operator who lost both factors and leaves an audit row.
- Five failed factor attempts slow that factor through `auth.factor.fail` and never disable the account.
- On the fixture clock, a session 31 days past `expires_at` and a verification 25 hours past it are gone after the next `platform.auth.cleanup` run; an active operator session stays.

### WP-0.37 — Compliance topics and uninstall
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.29, WP-0.27, WP-0.54 |
| Chapters | [`10`](./10-shopify-app.md) §4.4, §4.12; [`21`](./21-auth.md) §4.5; [`15`](./15-trust.md) §4.10, §4.14 |
| Requirements | SHP-026, SHP-052..SHP-054, AUT-028 |
| Needs from the owner | — |

**Build:**
- `customers/data_request`, `customers/redact`, `shop/redact` and `app/uninstalled` processed for every shop whatever its plan, flags, token state or modules (SHP-026).
- Within 60 seconds of intake `app/uninstalled` marks the installation `uninstalled`, wipes the tokens, cancels schedules, jobs and pending outbox rows, raises `shops.token_epoch` and emits `shop.uninstalled`, ending every live credential in one transaction (SHP-052, AUT-028); a delivery triggered before the current `installed_at` is ignored (SHP-053).
- `shop/redact` sets the purge order `shops.purge_due_at` through a Trust entry point; 72 hours after an uninstall without one, `shopify.purge_trigger_missing` fires and the order is set anyway (SHP-054); prepares TRU-059 and TRU-060.
- While no module stores customer data, the customer topics are answered and audited as "no personal data held"; prepares TRU-040 and TRU-042.

**Done when:**
- Install and uninstall on the fake: within 60 seconds the tokens are gone, the shop's jobs are cancelled and an embedded request answers `403 shop_inactive`.
- An `app/uninstalled` delivery triggered before `installed_at` changes nothing.
- A shop uninstalled for 72 hours without `shop/redact` raises the alert and gets `purge_due_at`.
- On staging the compliance topics answer `2xx`, and `401` on a bad signature (gate 1 item 8 of 10 §4.14).

### WP-0.38 — Admin API client, rate gate and version pin
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.27, WP-0.54 |
| Chapters | [`10`](./10-shopify-app.md) §4.8; [`21`](./21-auth.md) §4.8; [`40`](./40-infrastructure.md) §4.2 |
| Requirements | SHP-005, SHP-006, SHP-036..SHP-039, SHP-045 |
| Needs from the owner | — |

**Build:**
- `shopify.withAdminClient` for `worker` and `admin` only: GraphQL only, IPv4 (`family: 4`), documents in `packages/shopify/operations/`; a lint forbids it in `edge` (SHP-005).
- A `403` raises `shopify.admin_api_forbidden` (SHP-006); a `401` on a token believed valid forces one refresh and one retry (21 §4.8).
- The rate gate: each shop's bucket read from every response's throttle status (SHP-036); `THROTTLED` raises a gate shared by all processes, and a deferred job keeps its attempt count (SHP-037); `background` calls wait below 50 % of the bucket (SHP-038); reads retried on network errors, `408` and `5xx`, a mutation never after a transport failure (SHP-039).
- A differing `X-Shopify-API-Version` raises `shopify.api_version_mismatch` (SHP-045); the `THROTTLED` shape verified (42 §10).

**Done when:**
- With the fake throttling shop A, A's background jobs wait while shop B's proceed, and the deferred jobs keep their attempt counts.
- A mutation that times out after its commit is not retried; a read is.
- A version-mismatch response raises the alert.
- The lint fails an import of the Admin client in `apps/edge`.

### WP-0.39 — Spike: cart stamp, web pixel and Customer Privacy API
| | |
| --- | --- |
| Size | S (up to half a day) |
| Depends on | WP-0.30 |
| Chapters | [`18`](./18-proof.md) §4.1, §10; [`12`](./12-widget.md) §4.9, §4.10, §10; [`11`](./11-advisor.md) §10 |
| Requirements | — |
| Needs from the owner | — |

**Build:**
- Test orders on a development store (18 §10): which checkout paths keep the cart attribute and the line property (cart page, drawer, cart link, wallet, "Buy it now"); whether cart links keep `attributes[_adv_link]` and hide underscore keys; the cart-link format (11 §10).
- Shopify's cart endpoints, attribute merging and blanking, and the hooks of Shopify's two free theme families (12 §10 item 3).
- What the Customer Privacy API returns without a banner or a region that needs one (12 §10 item 5); the pixel's event names, session start, access to `adv.x` and the order id at checkout (18 §10).

**Done when:**
- `docs/spikes/cart-stamp.md` lists each checkout path as "kept" or "lost", from recorded test orders.
- 18 and 12 are changed where a path loses the stamp, in the same pull request.

### WP-0.40 — Egress allow-lists and the sub-processor register
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.33 |
| Chapters | [`40`](./40-infrastructure.md) §4.4; [`41`](./41-privacy-security.md) §4.5; [`31`](./31-docs.md) §4.10 |
| Requirements | OPS-006, SEC-010, SEC-011, DOC-025 |
| Needs from the owner | Signed processing agreements of the vendors in use, so their register entries can be `active` (O11, O36) |

**Build:**
- `infra/egress.yaml` (host, port, roles, register key, purpose) and the global undici dispatcher in `packages/platform/http`: any other host fails with `egress_denied` before connecting and raises `platform.egress_denied` (OPS-006); outbound firewall TCP 443 only.
- The register `packages/platform/compliance/subprocessors.json` with status and `verified_at` (41 §4.5); `pnpm compliance:check` fails when an egress host has no `active` entry (SEC-010).
- A CI rule: a pull request that adds a host, a service or a networked library must add a register entry and an ADR in the template of 31 §4.10 (SEC-011, DOC-025).
- Entries for Hetzner, Shopify and the AI and mail vendors, `active` only once their agreements exist.

**Done when:**
- A call from `edge` to a host not listed for `edge` fails with `egress_denied` and raises the alert.
- A host added to `egress.yaml` without an `active` entry fails `pnpm compliance:check`.
- A pull request adding a networked library without an ADR fails CI.

### WP-0.41 — Evaluation harness and measurement driver
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-0.25, WP-0.06, WP-0.26 |
| Chapters | [`11`](./11-advisor.md) §4.5, §4.14, §4.17; [`13`](./13-brain.md) §5; [`42`](./42-quality.md) §4.10 |
| Requirements | — |
| Needs from the owner | — |

**Build:**
- `pnpm eval` over `eval_sets`, `eval_cases`, `eval_runs` and `eval_results`: three attempts per case, a stop at `--max-cost-eur` summed from `ai_calls`, invocation ids and triggers; prepares QA-033 and QA-036.
- A measurement driver in `packages/ai/eval` that plays scripted dialogues against a route with the tool schemas of 11 §4.5, stub executors over the fixture catalogs, at most four calls per turn and streamed output, so that measurements 1–3, 6, 7 and 9–15 of 11 §4.17 can be scored; 4, 5 and 8 need the guardrails of Phase 1.
- One scorer per measurement and a report in Markdown and JSON.
- The harness self-test on the fake provider (42 §4.10); prepares ADV-073.

**Done when:**
- `pnpm eval --provider fake` runs a set end to end, and the self-test runs in every pull request at €0.
- A run stops at its cost cap and is recorded as `error`.
- The report lists each measurement with value, threshold and result.

### WP-0.42 — Measurement sets for the model choice
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-0.19, WP-0.06, WP-0.26 |
| Chapters | [`11`](./11-advisor.md) §4.10, §4.17; [`42`](./42-quality.md) §4.2, §4.10 |
| Requirements | — |
| Needs from the owner | O22: whether anonymised questions from the proof of concept may be used (default: no, scripted cases only) |

**Build:**
- 200 German and 50 English scripted dialogues on two fixture catalogs, pack `general` and the synthetic `fixture` pack in place of a pilot pack, with expected tools, handover cases and rubric notes.
- 50 injection cases covering the categories of SEC-047; 500 harmless German shop messages; 200 retrieval questions with expected products, including article numbers and exact names for recall@3.
- Only fixture data; the fixture lint and the denylist apply.

**Done when:**
- The sets load into `eval_sets` with the counts 11 §4.17 states and pass the fixture lint; the harness of WP-0.41 reads them without change.
- A coverage report lists the tools and need keys each set exercises.

### WP-0.43 — Mail port and the fake adapter
| | |
| --- | --- |
| Size | S (up to half a day) |
| Depends on | WP-0.26 |
| Chapters | [`17`](./17-messaging.md) §4.1, §4.2; [`42`](./42-quality.md) §4.3 |
| Requirements | MSG-001 |
| Needs from the owner | — |

**Build:**
- The `MailProvider` port of 17 §4.2 in `packages/mail`, with a lint forbidding vendor clients elsewhere (MSG-001).
- The fake adapter: stores messages, forwards MIME to Mailpit, emits signed events, bounces and complaints by address pattern, fault switches; prepares MSG-002.
- Port tests shared by every adapter (send, idempotent repeat, event verification), run against the fake now and against the vendor adapters in phase 1.

**Done when:**
- An import of a vendor client outside `packages/mail` fails lint.
- A send through the fake appears in Mailpit and produces a signed event.

### WP-0.44 — Site skeleton with help-centre and developer sections
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.08, WP-0.32 |
| Chapters | [`30`](./30-site.md) §4.2, §4.11; [`31`](./31-docs.md) §4.1, §10 |
| Requirements | DOC-001, WEB-045 |
| Needs from the owner | — |

**Build:**
- `apps/site` with Astro and Starlight: `/hilfe/<slug>` and `/help/<slug>` as two locales of one collection, `/developers` in English only, Pagefind per language (the Starlight items of 31 §10 checked) (DOC-001).
- The static image deployed to `www` on staging; every non-production deployment sends `X-Robots-Tag: noindex` and a disallow-all `robots.txt` (WEB-045).
- One placeholder page per language.

**Done when:**
- `/hilfe/start/overview` and `/help/start/overview` render on staging from one slug.
- Staging responses carry `X-Robots-Tag: noindex` and the disallow-all robots file.

### WP-0.45 — Spike: Shopify data intake
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.38, WP-0.29, WP-0.32 |
| Chapters | [`10`](./10-shopify-app.md) §4.4, §4.6, §10; [`13`](./13-brain.md) §10; [`14`](./14-customers.md) §10; [`00`](./00-decisions.md) B23 |
| Requirements | — |
| Needs from the owner | — |

**Build:**
- On the staging app with development stores and synthetic data only (SHP-055): retries, delays and ordering of Shopify's newer event subscriptions for products, customers and orders, measured against configuration-file webhooks (B23); the flag `shopify.events_subscriptions` stays off.
- The items of 10 §10: scope names, optional `read_all_orders`, the scope for app-owned product metafields; delivery of a subscription that needs an optional scope; the topic names and `include_fields` per topic; the `[access.admin]` and `[auth]` keys; token refresh with a custom session storage and the IP allow-list; listing subscriptions per shop and their removal after failures; whether bulk access lapses per app or per shop.
- The Phase 1 items of 13 §10 and 14 §10: contextual pricing in bulk queries, market publication, policy types, the gift-card field, shop-currency order amounts, financial-status values and the customer reference on orders under `read_orders`.

**Done when:**
- `docs/spikes/shopify-intake.md` answers each item with the query used and the answer observed.
- 10, 13 and 14 are changed where a fact differs, in the same pull request.
- An ADR records whether products, customers and orders use event subscriptions (B23).

### WP-0.46 — Spike: Shopify Billing API in euro
| | |
| --- | --- |
| Size | S (up to half a day) |
| Depends on | WP-0.38 |
| Chapters | [`22`](./22-billing.md) §4.10, §10; [`00`](./00-decisions.md) B22 |
| Requirements | — |
| Needs from the owner | Partner Support's written answers to O7 (c) and (d) |

**Build:**
- Test charges on a development store: `appSubscriptionCreate` in euro with a capped usage line; replacement behaviour, discount duration and `trialDays` on a replacement; `appUsageRecordCreate` with line-item id and idempotency key; status values including `FROZEN`; `shopBillingPreferences`; the end of the subscription at uninstall; the return URL for embedded apps; webhook topic names.
- The confirmation path: the merchant approves on Shopify's page, returns to the app's return URL, and the subscription status and webhook are compared for which arrives first.
- Lists the items of 22 §10 only Shopify can answer (VAT and invoices on app charges, payout currency, regulatory fees), with the fallback if a new public app may not choose the Billing API (O7 d).

**Done when:**
- `docs/spikes/billing-api.md` answers each item a development store can show and names the rest.
- 22 is changed where a fact differs, in the same pull request.

### WP-0.47 — Redaction suite
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.24, WP-0.20, WP-0.34 |
| Chapters | [`41`](./41-privacy-security.md) §4.9; [`42`](./42-quality.md) §4.4; [`40`](./40-infrastructure.md) §4.10 |
| Requirements | QA-011, SEC-024 |
| Needs from the owner | — |

**Build:**
- A registry of sinks (logs, metrics, traces, error reports, job payloads, event payloads) and one test per sink that drives the fixtures' tracer markers through it (QA-011).
- Assertions that no `contact`, `content` or `sensitive` value, Shopify customer id, order name or IP address reaches a sink (SEC-024).
- A new sink without a test fails CI.

**Done when:**
- A fixture log line carrying a tracer address fails the suite; the real code passes.
- Every sink of 40 §4.10 has its test in stage 3.

### WP-0.48 — Production at size S
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.31, WP-0.32, WP-0.33, WP-0.40 |
| Chapters | [`40`](./40-infrastructure.md) §4.1, §4.2, §4.17 |
| Requirements | OPS-001, OPS-002 |
| Needs from the owner | The cost of [`40`](./40-infrastructure.md) §4.17 accepted (O39 d); production node addresses entered in the Shopify Dev Dashboard's allow-list before the nodes take traffic (OPS-005) |

**Build:**
- OpenTofu state `prod` with the projects `prod`, `prod-dns`, `prod-acme` and `prod-backup`: `app-1`, `db-1` in A, `db-2` in B, LB11, zones, buckets in A, B and C, reserved spare addresses (OPS-001, OPS-002).
- The Ansible `site`, `db` and `mon` playbooks on production; the standby in B.
- Production SOPS files and recipients; the public app record (unlisted) pointing at production.

**Done when:**
- Every production resource is declared and lies in `nbg1`, `fsn1` or `hel1` by the A, B, C rule; `tofu plan` shows no drift.
- `/healthz` answers through the production load balancer.
- The standby's replication lag stays under 60 seconds.

### WP-0.49 — Spike: EU model evaluation and route decision
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.41, WP-0.42, WP-0.40, WP-0.32 |
| Chapters | [`11`](./11-advisor.md) §4.2, §4.17, §10; [`41`](./41-privacy-security.md) §4.4, §4.5; [`00`](./00-decisions.md) O8, O9 |
| Requirements | — |
| Needs from the owner | Mistral's processing addendum and the written zero-retention request (O11, O36 a); the second EU route's account (O11); the evaluation spend (O42 a) |

**Build:**
- From staging, the Phase 0 set on `api.eu.mistral.ai` (`mistral-large-4` at `low`, `mistral-small-2603` at `none`) and on the second-route candidates, plus the recorded-only figures of 11 §4.17 (cache hit rates, reasoning tokens, BGE-M3 against `mistral-embed`, vector parity).
- The items of 11 §10: served models, zero retention for Large 4, the training default, rate limits per workspace, billing currency, prompt-cache lifetime and placement of tool definitions, reasoning replay inside tool rounds, `temperature`, refusals, maximum output, moderation category keys, strict-schema limits, and the Hetzner Inference terms, location and limits.
- An ADR with the figures and the chosen route per role; `routes.json` and `prices.json` set; if no route passes, guided mode on the best one and O8 to the owner with the figures (decision rule of 11 §4.17); prepares ADV-073.

**Done when:**
- The ADR records measurements 1–3, 6, 7 and 9–15 for each candidate route and the decision.
- `routes.json` names the chosen chains and passes the start-up allow-list check on staging.
- 11 is changed where a verified fact differs.

### WP-0.50 — Spike: mail vendors
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.43 |
| Chapters | [`17`](./17-messaging.md) §4.1, §4.3, §10; [`40`](./40-infrastructure.md) §4.4 |
| Requirements | — |
| Needs from the owner | Scaleway and Lettermint accounts (O11); the vendors' written answers (O28); the platform mail domain (O5, O29) |

**Build:**
- Throw-away sends from staging through the vendors' sandboxes to test inboxes, synthetic addresses only.
- Items 1, 3, 4 and 5 of 17 §10: CNAME chains through the delegation zone, inbound webhooks, Scaleway's webhook signature, quota, lookup by reference, custom `Message-ID`, delivery time and policy wording on confirmation mails, Lettermint's project creation by API, prices and rate limits.
- The vendor hosts for `infra/egress.yaml` (40 §4.4 "host to verify").

**Done when:**
- `docs/spikes/mail-vendors.md` answers each item.
- `egress.yaml` names the verified hosts, and 17 is changed where a fact differs.

### WP-0.51 — Recorded vendor shapes and webhook contract tests
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.07, WP-0.29, WP-0.45, WP-0.50 |
| Chapters | [`42`](./42-quality.md) §4.3, §4.5 |
| Requirements | QA-013, QA-019 |
| Needs from the owner | — |

**Build:**
- `packages/contracts/recorded/`: Shopify Admin responses and webhooks recorded on the staging app, and the mail providers' shapes from their sandboxes, all with synthetic data; the fakes are validated against them (QA-013).
- A monthly refresh job and a refresh at every API-version upgrade.
- Webhook contract tests: signature check, deduplication, out-of-order handling and mapping; forged signatures fail (QA-019).

**Done when:**
- A fake response that drifts from its recording fails the contract stage.
- A recorded webhook replayed twice and out of order gives the same state, and a forged one is refused.

### WP-0.52 — Production deploys: calendar, smoke tests, watch and rollback
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-0.48, WP-0.37, WP-0.35, WP-0.36 |
| Chapters | [`42`](./42-quality.md) §4.12, §4.14; [`40`](./40-infrastructure.md) §4.5; [`01`](./01-foundation.md) §10 |
| Requirements | QA-040..QA-044 |
| Needs from the owner | Deploy windows and freezes (O42 b) |

**Build:**
- `infra/deploy/release-calendar.json` with the windows of O42 (b); a production deploy starts only inside a window, outside a freeze and a rollback hold, unless it fixes a recorded `sev1` or `sev2` (QA-040).
- Production smoke tests within 5 minutes, then the 30-minute watch of 42 §4.12 reading VictoriaMetrics, rolling back on any criterion (QA-041); an automatic rollback opens a `sev2` and sets a hold that only a person clears with a reason (QA-042).
- The gate for contract migrations: the release named in `-- contract-after:` must have run 7 days in production (QA-043); a compatibility test runs the previous release's reads against the new writes, new values behind a flag (QA-044).
- Promotion of the staging digest after manual approval; the two operator accounts created in production (AUT-024).

**Done when:**
- A deploy outside a window is refused and names the window.
- An injected error spike during the watch rolls back automatically, opens a `sev2` and sets a hold.
- A contract migration whose release has run less than 7 days is refused.
- The empty app installs on a development store from the production app record and shows Home (exit of Phase 0, 01 §10).

### WP-0.53 — Runbooks, alert tests, change entries and release notes
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.33, WP-0.52 |
| Chapters | [`40`](./40-infrastructure.md) §4.14; [`31`](./31-docs.md) §4.10, §4.11; [`42`](./42-quality.md) §4.8 |
| Requirements | DOC-026, DOC-027, DOC-028, OPS-093, QA-029 |
| Needs from the owner | — |

**Build:**
- `docs/runbooks/` in the template of 31 §4.10 with the runbooks of 40 §4.14 and a generated index; CI fails when an alert code names a missing runbook (DOC-026, OPS-093).
- One test per registered code that raises it at its threshold and not below, and vmalert rule tests with synthetic series (QA-029).
- Change entries under `docs/changes/` for every noticeable change (DOC-027) and `docs/releases/<release tag>.md` generated per production release with migrations, flag changes, requirement ids and manual steps (DOC-028).

**Done when:**
- Deleting a runbook fails CI.
- Each rule's test fails when its threshold is changed.
- The last production deploy produced its release-notes file.

## 4. Phase 1 — Advisor pilot

Everything required to run the first pilot shops live with the advisor. Phase 1 ends as [`01`](./01-foundation.md) §10 states: the advisor is live at the pilot shops after Shopify's first review, with catalog, Brain, widget, onboarding wizard, consent capture with double opt-in, plans and billing, the website with legal pages and the help centre. Its exit gate is G1 of [`42`](./42-quality.md) §4.17 together with the privacy checklist of [`41`](./41-privacy-security.md) §4.19 and Shopify's review gate 1 of [`10`](./10-shopify-app.md) §4.14. No real shopper reaches the advisor before the lawyer has answered (O6) and the agreement gates of WP-1.43 hold. Every capability stays behind its feature flag, off for production shops, until the phase ends (PRD-002).

### 4.1 Milestones

| Milestone | Name | Outcome | Work packages (wave) | Waves | Closing check | Owner prerequisites |
| --- | --- | --- | --- | --- | --- | --- |
| M1.1 | Shopify data and catalog | Each shop's catalog, prices per market, pages and policies are mirrored and kept fresh by bulk import, webhook hints and the nightly reconcile. | WP-1.01 (A), WP-1.07 (B), WP-1.08 (B), WP-1.16 (C), WP-1.17 (C), WP-1.30 (D), WP-1.41 (E) | A–E | Webhook contract tests and the intake and reconcile cases of the failure suite green ([`42`](./42-quality.md) §4.5, §4.8); `catalog.freshness` is `fresh` for fixture shop A on staging | Protected customer data request, level 1, for `read_orders` (O7 b) |
| M1.2 | Trust, customers and transactional mail | Consent, double opt-in, suppressions, data requests, retention, offboarding and the legal centre work, and transactional mail leaves through two providers and the link hosts. | WP-1.02 (A), WP-1.03 (A), WP-1.09 (B), WP-1.10 (B), WP-1.18 (C), WP-1.19 (C), WP-1.31 (D), WP-1.32 (D), WP-1.42 (E), WP-1.43 (E), WP-1.52 (F), WP-1.53 (F), WP-1.63 (G), WP-1.69 (H) | A–H | Journeys E5, E6 and E7 green ([`42`](./42-quality.md) §4.6); transactional designs pass the mail-rendering checks of [`42`](./42-quality.md) §4.7 | Lawyer's starter kit (O6, O32); platform mail domain warmed up (O5, O29); support mailbox provider (O36 b) |
| M1.3 | Advisor | A shopper message returns a streamed, grounded answer with product cards from the chosen EU route, inside guardrails, budgets and the evaluation gates. | WP-1.04 (A), WP-1.11 (B), WP-1.20 (C), WP-1.21 (C), WP-1.33 (D), WP-1.34 (D), WP-1.35 (D), WP-1.44 (E), WP-1.54 (F), WP-1.70 (H), WP-1.78 (I), WP-1.81 (J), WP-1.83 (K) | A–K | Smoke and sentinel evaluations green on staging ([`42`](./42-quality.md) §4.10); ADV-073 recorded (row "AI" of G1) | Zero retention confirmed in writing (O36 a); speed and cost limits (O23); O8 if no route passes |
| M1.4 | Brain | A merchant gets a first draft, answers the interview, rehearses, and publishes a Brain version that passes the go-live gate. | WP-1.45 (E), WP-1.55 (F), WP-1.64 (G), WP-1.71 (H), WP-1.84 (K) | E–K | The go-live gate of [`13`](./13-brain.md) §4.9 passes for fixture shop A on staging | Pilot packs (O20); Brain defaults (O35, O43 c) |
| M1.5 | Widget | The widget loads after interaction, streams answers, renders cards, captures contacts with double opt-in and hands over, in both languages, accessibly and isolated from the theme. | WP-1.22 (C), WP-1.23 (C), WP-1.36 (D), WP-1.46 (E), WP-1.56 (F), WP-1.65 (G), WP-1.72 (H), WP-1.73 (H), WP-1.74 (H), WP-1.85 (K) | C–K | Journey E3 green; the pull-request rows of the QA matrix ([`42`](./42-quality.md) §4.7) block merges | Widget names and product mark (O24, O25) |
| M1.6 | Merchant app and operator console | Merchants use Home and the phase 1 screens in German and English, and operators run the console and support access under grant. | WP-1.05 (A), WP-1.12 (B), WP-1.24 (C), WP-1.25 (C), WP-1.26 (C), WP-1.37 (D), WP-1.47 (E), WP-1.57 (F), WP-1.75 (H) | A–H | axe and keyboard-only checks on every phase 1 screen; journey E10 green ([`42`](./42-quality.md) §4.6, §4.7) | German wording tested with five merchants (O21); app frame and access defaults (O30, O31) |
| M1.7 | Proof and billing | Orders are recorded and attributed, the first numbers show, and plans, allowances and the Shopify subscription in euro work. | WP-1.13 (B), WP-1.27 (C), WP-1.38 (D), WP-1.39 (D), WP-1.48 (E), WP-1.58 (F), WP-1.66 (G), WP-1.79 (I), WP-1.82 (J), WP-1.86 (K) | B–K | The test charge of journey E2 (BIL-032) and attribution of recorded test orders on a development store | Billing answers (O7 c, O7 d); billing numbers (O33); proof defaults (O38); pooling clause (O16) |
| M1.8 | Onboarding wizard | A merchant installs and reaches go-live through the eight steps, alone or in concierge mode. | WP-1.59 (F), WP-1.67 (G), WP-1.68 (G), WP-1.76 (H), WP-1.80 (I), WP-1.88 (L), WP-1.89 (L), WP-1.90 (L), WP-1.92 (M) | F–M | Journey E2 green on staging ([`42`](./42-quality.md) §4.6) | Onboarding defaults (O37); pilot offer (O15) |
| M1.9 | Website and help centre | The website with prices, legal pages and demo requests and the help centre's first pages are live in German and English. | WP-1.14 (B), WP-1.15 (B), WP-1.28 (C), WP-1.29 (C), WP-1.40 (D), WP-1.49 (E), WP-1.50 (E), WP-1.51 (E), WP-1.60 (F), WP-1.61 (F), WP-1.91 (L) | B–L | Site checks of [`42`](./42-quality.md) §4.7 (Lighthouse, axe, host scan, no storage) and `pnpm docs:check` green | Website defaults (O40, O43 h); legal texts (O6); documentation defaults (O41) |
| M1.10 | Operations, quality and launch | Failure, load and restore are rehearsed, Shopify's first review is passed and gate G1 holds for the first pilot. | WP-1.06 (A), WP-1.62 (F), WP-1.77 (H), WP-1.87 (K), WP-1.93 (N), WP-1.94 (O), WP-1.95 (O), WP-1.96 (O), WP-1.97 (O), WP-1.98 (P) | A–P | G1 of [`42`](./42-quality.md) §4.17 with [`41`](./41-privacy-security.md) §4.19 and Shopify's gate 1 ([`10`](./10-shopify-app.md) §4.14) | Review submission material; manual checks; signed pilots (O3, O15) |

Phase 1 is complete when WP-1.98 closes: gate G1 is recorded for the first pilot shop.

| Wave | Work packages that can run in parallel |
| --- | --- |
| A | WP-1.01, WP-1.02, WP-1.03, WP-1.04, WP-1.05, WP-1.06 |
| B | WP-1.07, WP-1.08, WP-1.09, WP-1.10, WP-1.11, WP-1.12, WP-1.13, WP-1.14, WP-1.15 |
| C | WP-1.16, WP-1.17, WP-1.18, WP-1.19, WP-1.20, WP-1.21, WP-1.22, WP-1.23, WP-1.24, WP-1.25, WP-1.26, WP-1.27, WP-1.28, WP-1.29 |
| D | WP-1.30, WP-1.31, WP-1.32, WP-1.33, WP-1.34, WP-1.35, WP-1.36, WP-1.37, WP-1.38, WP-1.39, WP-1.40 |
| E | WP-1.41, WP-1.42, WP-1.43, WP-1.44, WP-1.45, WP-1.46, WP-1.47, WP-1.48, WP-1.49, WP-1.50, WP-1.51 |
| F | WP-1.52, WP-1.53, WP-1.54, WP-1.55, WP-1.56, WP-1.57, WP-1.58, WP-1.59, WP-1.60, WP-1.61, WP-1.62 |
| G | WP-1.63, WP-1.64, WP-1.65, WP-1.66, WP-1.67, WP-1.68 |
| H | WP-1.69, WP-1.70, WP-1.71, WP-1.72, WP-1.73, WP-1.74, WP-1.75, WP-1.76, WP-1.77 |
| I | WP-1.78, WP-1.79, WP-1.80 |
| J | WP-1.81, WP-1.82 |
| K | WP-1.83, WP-1.84, WP-1.85, WP-1.86, WP-1.87 |
| L | WP-1.88, WP-1.89, WP-1.90, WP-1.91 |
| M | WP-1.92 |
| N | WP-1.93 |
| O | WP-1.94, WP-1.95, WP-1.96, WP-1.97 |
| P | WP-1.98 |

### 4.2 What the owner must have ready

| What | Question | Needed by | Lead time | Owner effort (days) |
| --- | --- | --- | --- | --- |
| The lawyer's starter kit: processing agreement, technical and organisational measures, terms, privacy policy, consent texts per country and language, the answers L1–L9 and L18–L20 of [`41`](./41-privacy-security.md) §4.19, the defaults sent to the lawyer (O32, O35 a, O37 c, O38 a, O40 f, O43 f) | O6, O32, O36 c | WP-1.31, WP-1.43, WP-1.61, WP-1.98 | 4–8 weeks; engaged in phase 0 | 3 |
| The company seat, which decides the supervisory authority | O36 d (O5) | WP-1.43, WP-1.62 | — | 0.1 |
| Protected customer data request, level 1 (orders of 60 days; country code only, O34 a) | O7 b, O34 | WP-1.01 | Shopify's assessment, weeks | 0.5 |
| Partner Support's answer whether chat e-mails shown in the app satisfy the storefront-data rule | O7 e | WP-1.97 | Weeks; asked in phase 0 | 0.1 |
| Signed pilots with their preview stores, the pilot offer and set-up fee | O3, O15, O33, O7 a | WP-1.68, WP-1.98 | Weeks | 3 |
| One pack per pilot, written with the pilot | O20 | WP-1.64, WP-1.84 | 1–2 weeks per pack | 3 |
| The pooling clause in the pilot contract (default: opt-in, off) | O16 | WP-1.86 | With the contract | 0.1 |
| German wording tested with five merchants | O21 | WP-1.05, WP-1.12 | 2–3 weeks | 2 |
| Defaults confirmed or changed: speed and cost (O23), widget names (O24), product mark (O25), app frame (O30), access (O31), billing numbers (O33), customer data (O34), Brain (O35), onboarding (O37), proof (O38), website (O40), documentation and support (O41), data-model defaults (O43) | O23–O25, O30, O31, O33–O35, O37, O38, O40, O41, O43 | The packages that name them | — | 1 |
| PoC usage numbers for allowance sizes (default: planning values) | O4 | WP-1.13 | — | 0.5 |
| Support mailbox provider with a processing agreement; `support@` and `security@` addresses | O36 b | WP-1.49, WP-1.62 | 1–2 weeks | 0.5 |
| DNS for `notify.{{domain}}` (SPF, DKIM, DMARC) and its warm-up; records of `{{link_domain}}` | O5, O29 | WP-1.03, WP-1.42 | Weeks of warm-up before the first pilot | 0.5 |
| Shopify submission: test credentials without two-factor sign-in, the English screencast, listing texts in German and English for the served countries, the submission itself | — ([`10`](./10-shopify-app.md) §4.14) | WP-1.97 | About 30 days of review | 2 |
| Manual checks for G1: screen readers and real devices on the widget, `pnpm qa:widget` and Lighthouse on pilots' themes, transactional mails in real clients | — ([`42`](./42-quality.md) §4.7, §4.17) | WP-1.96, WP-1.98 | — | 2 |
| Rehearsals on staging: rollback and flag withdrawals, the restore drill, a synthetic incident through the register and notices | — ([`41`](./41-privacy-security.md) §4.19, [`42`](./42-quality.md) §4.17) | WP-1.77, WP-1.62, WP-1.98 | — | 1 |
| The owner's own items of the privacy checklist: literacy material read, controller record, own assessment, `security.txt` contact | — ([`41`](./41-privacy-security.md) §4.19) | WP-1.19, WP-1.43, WP-1.98 | — | 0.5 |

The work packages follow in build order.

### WP-1.01 — Phase 1 scopes, blocked work and the Shopify outbox
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.38, WP-0.45 |
| Chapters | [`10`](./10-shopify-app.md) §4.1, §4.2, §4.9; [`04`](./04-api.md) §12; [`03`](./03-data-model.md) (`shopify_outbox`) |
| Requirements | SHP-007, SHP-009, SHP-040, SHP-041, SHP-043 |
| Needs from the owner | The protected customer data request, level 1, for `read_orders` (O7 b) |

**Build:**
- The phase 1 scopes of 10 §4.2 in both configuration files, with a test that compares each app version's scopes with the table for the released phases (SHP-007).
- A `blocked` state for jobs and imports that need a scope the shop has not granted; they resume when the scope arrives instead of failing (SHP-009).
- `shopify_outbox` with target state and ids only, inserted in the transaction of its cause through one function; a newer target for the same shop, kind and subject replaces a pending row (SHP-040, SHP-041).
- The job `shopify.outbox.push` with the sweep every 5 minutes, back-off of 1, 5, 15, 30, 60, 120 and 240 minutes, `dead` after 8 attempts or a permanent user error, and `shopify.outbox_dead` (SHP-043).
- `shop.install` queues `metafield.set` (`$app.widget_enabled = false`) through the outbox.

**Done when:**
- The scope test fails when a configuration file requests a scope of a later phase.
- A job needing an ungranted scope sits `blocked` and runs once the fake grants the scope.
- Two targets for one subject written while the first is pending lead to one push with the second target.
- A push failing eight times at the fake ends `dead` and raises `shopify.outbox_dead`.

### WP-1.02 — Customer rows for phase 1
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.15, WP-0.34 |
| Chapters | [`14`](./14-customers.md) §4.2; [`03`](./03-data-model.md) (`customers`, `customer_identities`) |
| Requirements | CUS-001, CUS-002, CUS-004, CUS-005 |
| Needs from the owner | O34 (b): encrypted names and addresses, searchable by whole words and prefixes only (default yes) |

**Build:**
- `customers` and `customer_identities` with policies and `pii:` classes; the write functions of 14 §6 as the only creators of rows (CUS-001).
- At most one Shopify customer id per row, unique per shop, and `merge_not_allowed` for rows with different Shopify ids (CUS-002).
- `email`, `first_name` and `last_name` encrypted with the shop's data key and bound to their row (CUS-004).
- Address normalisation and `email_hash` with `KEY_EMAIL_HASH`; queries match addresses only by hash (CUS-005).

**Done when:**
- A database dump of fixture shop A contains no readable address or name.
- Two rows with different Shopify ids cannot be merged; the call returns `merge_not_allowed`.
- " Anna@Example.TEST " and "anna@example.test" resolve to the same row.

### WP-1.03 — Mail adapters
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.50, WP-0.43 |
| Chapters | [`17`](./17-messaging.md) §4.1, §4.2, §4.3 |
| Requirements | MSG-002, MSG-006, MSG-007 |
| Needs from the owner | DNS for `notify.{{domain}}` and the start of its warm-up (O5, O29) |

**Build:**
- The adapters `scaleway` and `lettermint` behind the port, and the fake extended to lose answers, return rate limits and repeat or reorder webhooks (MSG-002).
- Open and click tracking switched off on every send, checked per adapter (MSG-006).
- The provider of each stream chosen by the flag `mail.route.<stream>`, with no DNS change at any merchant (MSG-007).
- The shared port tests of WP-0.43 run against both adapters' recorded shapes.

**Done when:**
- Both adapters pass the shared port tests against recorded responses.
- Switching `mail.route.transactional` moves the next send to the other provider without a configuration change.
- A request captured from each adapter shows tracking off.

### WP-1.04 — `ai.call` budgets, structured output and the route breaker
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.25, WP-0.49 |
| Chapters | [`11`](./11-advisor.md) §4.2, §4.11, §4.12; [`03`](./03-data-model.md) (`ai_budgets`); [`04`](./04-api.md) §18 |
| Requirements | ADV-008, ADV-009, ADV-010, ADV-068 |
| Needs from the owner | The daily budgets derived from the plans (O23; default as written) |

**Build:**
- `ai_budgets` per shop and budget key with the states of 11 §4.11; `ai.call` refuses with `ai_budget_exhausted` before contacting a provider when the row is `hard` or `paused` (ADV-008).
- `ai.provider_refused` within 60 seconds of the first answer that signals a refused quota, spend limit or invalid key (ADV-009).
- Structured calls with a strict JSON schema, Zod validation, one retry with the issues appended, then `ai_output_invalid` (ADV-010).
- The route breaker: 5 failures within 60 seconds skip the route for 60 seconds and raise `ai.route_degraded` (ADV-068).

**Done when:**
- A call against a `hard` budget returns `ai_budget_exhausted` and the fake records no request.
- A scripted invalid structured answer is retried once and then fails with `ai_output_invalid`.
- Five fake failures within a minute skip the route and raise the alert; after 60 seconds it is tried again.

### WP-1.05 — Catalogs, glossary and language choice
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.35 |
| Chapters | [`02`](./02-product.md) §2, §5; [`19`](./19-admin-app.md) §4.5, §7.7 |
| Requirements | PRD-001, PRD-019, PRD-020, PRD-024, ADM-023, ADM-024 |
| Needs from the owner | German wording: "Sie", the colon form and the glossary (O21) |

**Build:**
- `packages/i18n` with ICU message catalogs per surface (admin, widget, mails, site, help) in `de` and `en`, and CI failing on a missing key (PRD-019).
- `packages/i18n/glossary.json` with forbidden synonyms per term, checked against every catalog text (PRD-001).
- Informal and formal variants of shopper-facing texts selected by `brand.address_form` (PRD-024); run-time fallback to `en`, never to a key (PRD-020).
- A lint forbidding readable string literals in the markup of `apps/admin` and `packages/ui` (ADM-023).
- The staff language from Shopify's staff locale, else `Accept-Language`, else `en` (ADM-024).

**Done when:**
- A catalog entry missing in `en` fails CI, and one containing a forbidden synonym fails the glossary check.
- A string literal in a component fails lint.
- A shopper text renders in both address forms from one key.

### WP-1.06 — Database failover, upgrades, certificates and stand-in paging
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-0.48, WP-0.53 |
| Chapters | [`40`](./40-infrastructure.md) §4.3, §4.6, §4.8, §4.11, §4.14 |
| Requirements | OPS-014, OPS-034, OPS-035, OPS-052, OPS-073 |
| Needs from the owner | The named stand-in with a phone on the paging route (O2 f, O10) |

**Build:**
- Certificate renewal 30 days before expiry and `platform.tls_expiring` at 14 days (OPS-014).
- The failover as one command that fences the old primary and moves `pg-rw`, with its runbook, rehearsed on staging now and quarterly after (OPS-034).
- The major-upgrade procedure keeping the standby on the old version for 24 hours as fallback (OPS-035).
- Bucket lifecycle rules deleting noncurrent versions after 30 days and journal objects after 65 days (OPS-052).
- Paging of the stand-in for a `critical` alert unacknowledged after 30 minutes (OPS-073).

**Done when:**
- The failover rehearsal on staging moves `pg-rw` and the old primary cannot accept writes; the time is recorded.
- A certificate 14 days from expiry raises `platform.tls_expiring` (synthetic test).
- An unacknowledged synthetic `critical` alert reaches the stand-in after 30 minutes.
- `pnpm test:infra` confirms the lifecycle rules.

### WP-1.07 — Bulk imports with paginated fallback
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.01 |
| Chapters | [`10`](./10-shopify-app.md) §4.6; [`13`](./13-brain.md) §4.1, §4.2; [`03`](./03-data-model.md) (`sync_runs`, `catalog_sync_state`) |
| Requirements | SHP-028, SHP-029 |
| Needs from the owner | — |

**Build:**
- `sync_runs` and the import framework in `packages/shopify`: a bulk query per resource, status polled rather than trusting `bulk_operations/finish`, JSONL streamed from storage, a checkpoint per resource and resume after a restart (SHP-028).
- A paginated fallback per resource that produces the same rows from the same mapper (SHP-029).
- `registerResource` for owner modules (mapper, write function, one query per resource), used by import, hint and reconcile alike.
- The job `catalog.import.run`, started by `shop.installed`.

**Done when:**
- An import killed mid-file resumes at its checkpoint and writes no duplicate.
- With bulk access refused by the fake, the paginated fallback produces a database identical to the bulk run.
- `sync_runs` records each run with counts and outcome.

### WP-1.08 — App Proxy routes and app-owned metafields
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.01, WP-0.30 |
| Chapters | [`10`](./10-shopify-app.md) §4.11; [`04`](./04-api.md) §3; [`21`](./21-auth.md) §4.6 |
| Requirements | SHP-047, SHP-048, SHP-049, AUT-031, AUT-032 |
| Needs from the owner | — |

**Build:**
- The App Proxy declaration and `/proxy/*` on `edge`: Shopify's signature, with the secret of the app record of the signed `shop`'s installation (the rule of AUT-067), and a `timestamp` within 300 seconds checked before any other work, else `401 proxy_signature_invalid` or `401 proxy_timestamp_stale` (SHP-047, AUT-031); bucket `proxy.bootstrap`.
- Only `logged_in_customer_id` as a positive integer is read as identity (SHP-048); no streaming, `Cache-Control: no-store`, no CORS header, links built from `path_prefix` (SHP-049, AUT-032).
- `GET /proxy/ping` and the frame of `GET /proxy/bootstrap` answering `{ "enabled": false }` until WP-1.22 adds the grant.
- The app-owned metafields `$app.widget_enabled` and `$app.widget_config` (built by `buildWidgetConfig`, at most 4 KB) written through the Shopify outbox in the setting's transaction.
- The conflict between AUT-032 ("writes nothing") and 04 §3 (`last_bootstrap_at`) settled in the specification first (see the gaps).

**Done when:**
- A request with a bad signature, a stale timestamp or an uninstalled shop gets its `401` or `404` without writing to the database.
- A proxy request signed with another record's secret answers `401 proxy_signature_invalid`.
- A client-supplied customer id is ignored, and a non-numeric `logged_in_customer_id` means nobody is logged in.
- Responses carry `Cache-Control: no-store` and no CORS header (contract test).
- A setting change writes `widget_config` through the outbox, and the fake shows the metafield.

### WP-1.09 — Consent state, resolver and `trust.applyConsent`
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.02 |
| Chapters | [`15`](./15-trust.md) §4.1, §4.2; [`03`](./03-data-model.md) (`consent_events`); [`04`](./04-api.md) §13 |
| Requirements | TRU-001..TRU-006, TRU-008 |
| Needs from the owner | — |

**Build:**
- The consent columns of `customers` and `consent_events`; `trust.applyConsent` as the only writer, changing columns, ledger row, suppressions, write-back row and event in one transaction (TRU-001).
- The resolver as a pure function in `packages/core/trust` with one unit test per rule of 15 §4.2 (TRU-002): newer acts only, ties to the more restrictive state, `blocked` after a complaint, `pending` never replacing `subscribed` (TRU-003..TRU-005).
- One `consent_events` row for every applied, stale, blocked or declined act; deletion only by erasure, retention and purge (TRU-006).
- Request and confirmation IP addresses encrypted with the shop's data key (TRU-008).

**Done when:**
- A withdrawal followed by a delayed older `subscribed` act stays withdrawn, and both acts leave a ledger row.
- After a complaint, a new `subscribed` act ends `blocked`.
- A lint fails a write to the consent columns outside `trust.applyConsent`.
- `packages/core/trust` keeps 100 % line coverage.

### WP-1.10 — Mail rendering
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.05, WP-0.43 |
| Chapters | [`17`](./17-messaging.md) §3.6, §4.7, §4.8; [`02`](./02-product.md) §2; [`41`](./41-privacy-security.md) §4.13; [`42`](./42-quality.md) §4.7 |
| Requirements | MSG-018, MSG-019, MSG-020, MSG-022..MSG-025, MSG-027, MSG-028, MSG-029, MSG-055, PRD-023, SEC-040 |
| Needs from the owner | — |

**Build:**
- Mail documents of the blocks of 17 §4.7 rendered with MJML; no path accepts HTML from a model, a merchant or a file (MSG-018); names, prices, images, codes, deadlines, footer and links only from deterministic blocks (MSG-019).
- Exactly one legal footer with the shop's imprint lines, else `mail_footer_incomplete` (MSG-020); `mail_too_large` above 90,000 bytes (MSG-022); a text part with every link (MSG-023).
- No remote font, style sheet or script; images only over `https` on the shop's link host; no open pixel or per-recipient image URL (MSG-024, MSG-029).
- The neutral greeting without a known first name (MSG-025); `brand_tokens` validated for format and contrast, never overwriting a value a person set (MSG-027).
- The language rule of PRD-023 for shopper-facing mails.
- `pnpm mail:render-all` in CI: every template in every design, locale and address form, light and forced dark, with lints, screenshots and text snapshots (MSG-028).
- Every shopper template with a text part equivalent to its HTML, `lang` on the root, a heading structure, alt text on every image, a contrast of at least 4.5:1 and buttons of at least 44 × 44 px; its template tests run axe on the rendered HTML (MSG-055).
- The marker of 41 §4.13, set from the template's `model_text` and from the message's `ai_generated`: a template that renders model text (in phase 1 `conversation_summary`) carries `X-AI-Generated: generated; reviewed=none` among the headers listed for DKIM `h=`, the meta element with that value and `data-ai-generated="true"` on each element that wraps model text; a mail without model text carries none, and no member can remove it (SEC-040).

**Done when:**
- A template without imprint lines fails with `mail_footer_incomplete`.
- The CI render run fails on a template that references a remote font.
- A rendered mail's text part contains every link of its HTML part (unit test over all templates).
- Brand tokens with too little contrast fall back to the defaults.
- axe passes on the rendered HTML of every phase 1 shopper template, and each has an equivalent text part.
- A rendered `conversation_summary` carries `X-AI-Generated: generated; reviewed=none` among the DKIM-signed headers (`h=`), the meta element and `data-ai-generated` on each advisor reply; a `doi_confirm` carries none of them.

### WP-1.11 — The turn loop on the fake provider
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.04 |
| Chapters | [`11`](./11-advisor.md) §4.3, §4.12; [`04`](./04-api.md) §2 (`POST /v1/widget/turns`) |
| Requirements | ADV-012..ADV-019 |
| Needs from the owner | — |

**Build:**
- `advisor.runTurn` in `packages/modules/advisor` returning the streamed answer as an async iterator; the HTTP route follows in WP-1.56.
- History read from `messages` only, client history ignored (ADV-012); the shopper message stored before the first model call, a repeated `client_message_id` answered from storage (ADV-013); one running turn per conversation, else `409 turn_in_progress` (ADV-014).
- At most four `advisor` calls per turn, the fourth with `tool_choice: "none"` (ADV-015); abort signals of 10 s to the first chunk, 15 s between chunks, 45 s per call, 90 s per turn and 3 s per tool (ADV-016).
- One retry on the next route only before visible text (ADV-017); no transaction open during a model call or stream write, enforced by a test helper (ADV-018).
- The stored advisor message holds the text of all rounds as it left the stream guard (ADV-019).

**Done when:**
- An integration test streams a scripted answer with one tool round from the fake and stores it.
- A repeated `client_message_id` returns the stored turn without a model call.
- A fake that stalls 11 seconds before its first chunk triggers the retry on the next route; a failure after visible text does not.
- The fourth call of a turn carries `tool_choice: "none"`, so the turn ends in text.

### WP-1.12 — Screen framework and the six states
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.05 |
| Chapters | [`19`](./19-admin-app.md) §4.1–4.3, §7.1–7.3; [`04`](./04-api.md) §6 (`GET /app/api/jobs/:id`) |
| Requirements | ADM-001, ADM-004..ADM-008, ADM-010..ADM-017, ADM-019 |
| Needs from the owner | The app frame: nine navigation entries, Health and Plan outside it (O30) |

**Build:**
- Screen routes under `app.{{domain}}/app/*` rendering the same content in the embedded and standalone shells (ADM-001); workspaces opened only by a button or row (ADM-004).
- Loaders reading only their screen's data, the root loader only principal, shop summary, flags, entitlements and badge counts (ADM-005); read-only badges that render nothing on failure (ADM-006).
- Polaris web components, own components only where 19 §4.2 lists them (ADM-007); no cookie or web storage for preferences, drafts or filters in the embedded shell (ADM-008).
- `packages/ui` state components for the six states of 19 §4.3, with search, filters and actions usable in every state, and `not_entitled` naming feature and lowest plan (ADM-010..ADM-012).
- Write actions with pending state, double-activation guard and error toast with `request_id` (ADM-013); confirmations only for deletions, multi-person sends, plan changes and paid runs (ADM-014); the save bar for unsaved forms (ADM-015).
- Job progress through `GET /app/api/jobs/:id`, polled every 3 seconds and surviving a reload (ADM-016); list and total from one query (ADM-017); a "Test" badge and test data hidden by default (ADM-019).

**Done when:**
- A demo list screen shows each of the six states in a browser test, with its toolbar usable in all of them.
- The same screen renders in the embedded shell and the standalone shell from one route.
- A double click on a write button sends one request.
- Job progress resumes after a page reload.

### WP-1.13 — `plans.json` and entitlements
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.05 |
| Chapters | [`22`](./22-billing.md) §4.1–4.4, §4.9; [`04`](./04-api.md) §16 |
| Requirements | BIL-001..BIL-012 |
| Needs from the owner | Prices and allowances (O33; default `plans.json` as written); PoC usage numbers (O4; default planning values) |

**Build:**
- `packages/plans/plans.json` as the only definition of plans, prices, feature keys, allowances, top-ups, add-ons, trial terms and support levels, read by every app and the docs (BIL-001), validated by `PlansFile` in CI and at start (BIL-002).
- CI checks on the feature-key registry of 04 §16 and on plan order (BIL-003, BIL-004); a lint against plan ids outside `packages/plans` and `modules/billing` (BIL-005); German and English names from `billing.*` (BIL-007).
- `subscriptions` with a terms snapshot; a change of price, allowance or entitlement as a new `version` (BIL-006); entitlements as the union of snapshot and current plan entry (BIL-009).
- `effectiveTerms` and `entitled(ctx, key)` on the server only, the root loader sending the map (BIL-008); `403 not_entitled` with `details.key` and `details.lowest_plan` (BIL-011).
- No key or allowance gating export, consent ledger, erasure, data requests, links, legal centre, audit log, handovers or X-ray (BIL-010); losing a feature stops new work only and deletes nothing (BIL-012).

**Done when:**
- An invalid `plans.json` stops the process at start and fails CI.
- A plan of higher order with a smaller allowance fails CI.
- A test over every feature key proves that none gates the protected functions of BIL-010.
- A downgraded shop keeps its data and can start no new work of the lost feature.

### WP-1.14 — Site routes, languages and findability
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.05, WP-0.44 |
| Chapters | [`30`](./30-site.md) §4.2, §4.12, §4.15 |
| Requirements | WEB-001..WEB-005, WEB-010, WEB-011, WEB-015, WEB-042, WEB-043, WEB-044 |
| Needs from the owner | — |

**Build:**
- `apps/site` static Astro output for `www.{{domain}}` with every page of 30 §4.2 in `de` and `en`, German at the root and other languages under `/<lang>/` from one route table (WEB-001, WEB-002).
- Canonical URL, `hreflang` per language and `x-default` to English (WEB-003); no redirect by language or location (WEB-005).
- 301 for changed or removed paths and a CI check against the last production sitemap (WEB-004); a sitemap per language without `noindex` pages (WEB-043).
- Strings only from catalogs and content files, CI failing on one-language entries (WEB-010); production builds failing on unresolved `{{…}}` tokens or `[[` placeholders (WEB-011); "Sie" and the glossary check (WEB-015).
- Unique titles of at most 60 and descriptions of at most 155 characters (WEB-042); structured data per 30 §4.12 without ratings or reviews (WEB-044).

**Done when:**
- The build emits both languages with correct `hreflang` pairs.
- Removing a path that was in the last sitemap without a redirect fails CI.
- A page with an unresolved `{{product_name}}` token fails the production build.

### WP-1.15 — Help-centre framework and checks
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.44, WP-1.05 |
| Chapters | [`31`](./31-docs.md) §4.1, §4.3–4.5, §4.12 |
| Requirements | DOC-002..DOC-006, DOC-009, DOC-030, DOC-031 |
| Needs from the owner | — |

**Build:**
- Production builds of published pages only, CI failing on a page missing in the other language (DOC-002); the four templates of 31 §4.3 with their required sections (DOC-003).
- `pnpm docs:check` for sentence length, informal German pronouns, glossary synonyms and banned words (DOC-004).
- Fact components for labels, defaults, plan figures, metric definitions, permissions and error messages, with CI failing on quoted catalog strings (DOC-005); generated pages rendered from their sources (DOC-006).
- Pagefind per language, nothing from a third-party host (DOC-009).
- One-language changes refused in the same pull request (DOC-030); model-drafted translations published only with `translation_review` (DOC-031).

**Done when:**
- A help page with a 30-word sentence fails `pnpm docs:check`.
- A page quoting a plan price as text instead of the fact component fails CI.
- A pull request changing only the German page of a pair fails CI.

### WP-1.16 — Catalog mirror
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.07 |
| Chapters | [`13`](./13-brain.md) §4.1, §4.2, §4.4; [`03`](./03-data-model.md) §8 |
| Requirements | BRN-001..BRN-007 |
| Needs from the owner | — |

**Build:**
- The catalog mappers registered through `registerResource` as the only writers of `products`, `product_variants`, `collections` and `product_collections` (BRN-001); a `source_hash` per product, and an unchanged mapped result writes nothing and emits nothing (BRN-002).
- References to products by `products.id` or `shopify_product_id` only, checked by a lint on handles (BRN-003).
- Availability from variants' sale availability; stock as the sum over locations, a quantity shown only when tracked and positive (BRN-004, BRN-005).
- Generic metafield capture with references resolved to a label or product id, unresolved ones dropped and counted (BRN-006); no cost, per-location stock or customs codes (BRN-007).
- The event `catalog.product.changed` for changed products.

**Done when:**
- Importing fixture shop A twice writes the products once and emits no event the second time.
- A variant with continue-selling at zero stock counts as available, and its quantity is not shown.
- A metafield referencing a deleted product is dropped and counted.
- No mirrored column holds cost, per-location stock or customs codes (schema test).

### WP-1.17 — Webhook hints, nightly reconcile and silence alarms
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.07 |
| Chapters | [`10`](./10-shopify-app.md) §4.4, §4.5, §4.7; [`04`](./04-api.md) §12, §18 |
| Requirements | SHP-022..SHP-025, SHP-030..SHP-035 |
| Needs from the owner | — |

**Build:**
- Product, inventory and order topics subscribed with `include_fields` limited to ids and timestamps (SHP-022), in the form the ADR of WP-0.45 chose.
- A hint re-reads the resource through the owner module's query and mapper (SHP-023), coalesced by singleton key with a 5-second delay (SHP-024); a mirror write is skipped when the stored `shopify_updated_at` is newer (SHP-025).
- `shopify.reconcile.run`: nightly `incremental` from the last complete run's start minus 1 hour, `full` one night a week, through the hint path's mapper and write function; ids missing in Shopify are handed to the owner module (SHP-030..SHP-033).
- The alerts `shopify.bulk_idle` (21 days without a bulk run), `shopify.webhooks_silent` (48 hours without a webhook while the reconcile found changes) and the platform alert on 15 silent minutes across 10 or more shops or 5 signature failures in 10 minutes (SHP-030, SHP-034, SHP-035).

**Done when:**
- An inbox row of a product hint holds no field beyond ids and timestamps.
- Ten hints for one product within 5 seconds cause one re-read.
- Hints dropped at the fake are repaired by the next nightly run, and a product deleted in Shopify is handed to the catalog.
- Each of the three alerts fires in its failure-suite case and not below its threshold.

### WP-1.18 — Suppressions and the gate chain
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.09 |
| Chapters | [`15`](./15-trust.md) §4.5, §4.6; [`04`](./04-api.md) §17 |
| Requirements | TRU-025..TRU-030 |
| Needs from the owner | — |

**Build:**
- `suppressions` with `email_hash`, key id, reason, scope, source and time only (TRU-025).
- `trust.isSuppressed`, answering true when it cannot read (TRU-026).
- Lifting rules: opt-out and erasure suppressions only by a newer confirmed double opt-in, complaints never, bounces by a member with a reason and an audit row (TRU-027, TRU-028).
- `trust.checkGates` in the order of 15 §4.5, returning the first refusal with `code` and `permanent` or `ok` with `click_measurement`; reads fresh at each stage, at `send` inside the claim transaction; `gate_error` on any error (TRU-029, TRU-030).

**Done when:**
- With the suppression read failing, `trust.isSuppressed` answers true and the gate chain refuses with `gate_error`.
- A complaint suppression cannot be lifted by any path.
- A unit test per gate proves the order and the first refusal returned.

### WP-1.19 — Audit view, access questions and AI literacy
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.12 |
| Chapters | [`15`](./15-trust.md) §4.16; [`41`](./41-privacy-security.md) §4.13; [`21`](./21-auth.md) §6; [`19`](./19-admin-app.md) §7.2; [`04`](./04-api.md) §6, §19 |
| Requirements | TRU-065, TRU-067, SEC-041, AUT-064, AUT-065 |
| Needs from the owner | The owner reads and approves the AI-literacy material (41 §4.19) |

**Build:**
- Every trust action of a member or operator audited through `platform.audit` (TRU-065).
- The AI-literacy material of 41 §4.13 in German and English (SEC-041); `POST /app/api/ai-literacy` recording the acknowledgement, required before a staff user's first approval, attestation or Brain publication (TRU-067).
- The merchant's audit view of the own shop, with operator actions shown as "Support" and their reason (AUT-065).
- The access query "which shops and actors used credential type X or key id Y between two times" over audit rows and access logs, as an operator command and console view (AUT-064).

**Done when:**
- A staff user without acknowledgement cannot publish a Brain version; after acknowledging, they can.
- An impersonated action appears in the merchant's audit view as "Support" with the reason.
- The access query returns the expected shops for a fixture key id over a time window.

### WP-1.20 — Conversation lifecycle, caps, context and provenance
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.11 |
| Chapters | [`11`](./11-advisor.md) §4.3, §4.12, §4.13; [`04`](./04-api.md) §2, §12, §13 |
| Requirements | ADV-020, ADV-021, ADV-023, ADV-028, ADV-029, ADV-067, ADV-069, ADV-077 |
| Needs from the owner | — |

**Build:**
- No model call for opening the panel, the greeting or a nudge (ADV-020).
- The caps: 2,000 characters per message (`422 validation_failed`), 6 turns a minute and 60 a day per visitor (`429 rate_limited`), 30 shopper turns per conversation (`conversation_limit_reached`) (ADV-021).
- `advisor.conversation.finish` re-armed by every turn; `finished` after 30 minutes without a shopper message and `advisor.conversation.finished` exactly once (ADV-023).
- Release, Brain version, pack version and tool-list variant fixed at the first turn (ADV-028); a context block stored with its message and replayed byte-identically (ADV-029).
- `advisor_unavailable` with a handover offer when every route failed, not counted (ADV-067); service mode `handover_only` at a `hard` storefront budget, open conversations finishing (ADV-069).
- Provenance on every advisor message: release, model, route, Brain and pack version and the document ids its tool results used (ADV-077).

**Done when:**
- The 31st shopper turn of a conversation returns `conversation_limit_reached`.
- A conversation idle for 30 minutes on the fixture clock emits `advisor.conversation.finished` once, also when the finish route is called twice.
- A Brain publish during a conversation does not change the version its later turns use.
- With every route failing, the turn ends with `advisor_unavailable` and no usage is counted.

### WP-1.21 — Prompt layers and the shop boundary
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.11 |
| Chapters | [`11`](./11-advisor.md) §4.4; [`13`](./13-brain.md) §4.10; [`02`](./02-product.md) §4.4 |
| Requirements | ADV-024, ADV-025, ADV-026, ADV-030, ADV-031, ADV-065, PRD-042 |
| Needs from the owner | — |

**Build:**
- Model input assembled as tool list, layer 1, layer 2, layer 3, history, current turn, with per-turn content only in a context block (ADV-024).
- Layers 1 to 3 rendered by pure functions without time, random values, person or session ids or locale-formatted numbers (ADV-025); size budgets of 11 §4.4 checked in CI for layers 1 and 2 and at publish for layer 3 (ADV-030).
- Snapshot tests pinning layer 1 with the tool list and layer 2 of every released pack version (ADV-026).
- Catalog, page and Brain source text only as sanitised data in a tool result, context block or layer 3 (ADV-065).
- The two-shop test: no content of shop A in an input assembled for shop B, and no merchant item in a pack without a recorded contribution (ADV-031, PRD-042).

**Done when:**
- Changing one byte of layer 1 without a new version fails CI.
- Rendering the layers twice with different clocks gives identical bytes.
- The two-shop test passes with the seeded collision data.

### WP-1.22 — Visitors, bootstrap grant and session exchange
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.08, WP-1.02 |
| Chapters | [`21`](./21-auth.md) §4.6, §4.10; [`14`](./14-customers.md) §4.2; [`04`](./04-api.md) §2 (`POST /v1/widget/session`, `GET /v1/widget/challenge`), §3 |
| Requirements | AUT-030, AUT-033..AUT-037, AUT-059, AUT-066, CUS-053 |
| Needs from the owner | — |

**Build:**
- The grant in `GET /proxy/bootstrap` (EdDSA, purpose `PROXY_GRANT`, 120 seconds; redeemed once when it carries `sc`) and `POST /v1/widget/session` exchanging it for the widget token, with the proof-of-work challenge and bucket `widget.session` (AUT-030).
- `visitors`; `customers.linkVisitor` as the only writer of a link, called inside the exchange for the visitor whose key the request presents and only from a grant carrying `logged_in_customer_id` (AUT-033, CUS-053); no link from a URL, form or message, a typed address raising the level to `email_claimed` at most (AUT-034).
- A grant naming another customer ends the link and issues a new visitor (AUT-035); `linkVisitor` calls `trust.isErased` before it links; WP-1.53 builds the tombstones it reads and names CUS-054.
- `resolveShopperProof` re-reading the link row and failing closed (AUT-036); minimum proof levels in `packages/core/proof-levels`, else `403 proof_required` (AUT-037).
- Storefront-origin check on the widget API with `403 origin_not_allowed` and no `Access-Control-Allow-Credentials` (AUT-059); `visitors.flagged_automated` from `packages/core/automation-agents.ts` and from repeated turn-cap hits (AUT-066).

**Done when:**
- A grant carrying `sc` presented twice gets `409 grant_used` the second time; an anonymous grant is bounded by its 120 seconds and the bucket `widget.session`.
- Its modules in `apps/edge` pass the dependency-cruiser rule of WP-0.15 that limits the decrypt functions (AUT-068).
- A grant for customer X presented with a visitor linked to customer Y yields a new visitor and ends Y's link.
- A request from another shop's storefront origin gets `403 origin_not_allowed`.
- A capability below its proof level answers `403 proof_required`.

### WP-1.23 — Loader and app embed
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.08, WP-0.39 |
| Chapters | [`12`](./12-widget.md) §4.1, §4.8, §4.11; [`10`](./10-shopify-app.md) §4.10; [`02`](./02-product.md) §5 |
| Requirements | WGT-001, WGT-002, WGT-003, WGT-006, WGT-007, WGT-008, WGT-038, PRD-021, PRD-027, SHP-050, SHP-051 |
| Needs from the owner | Neutral JavaScript names (O24; default `ShopAdvisor`) |

**Build:**
- `extensions/theme`: the app embed `advisor-embed` (target `body`) and the app blocks, rendering only while `$app.widget_enabled` is true (WGT-001, SHP-050).
- The loader in `packages/widget`: one deferred script of at most 8 KB compressed, a CI size check (WGT-002); no request and no device write before the first interaction unless `adv.open` is set (WGT-003).
- Silent removal on `enabled: false`, `401`, `404`, host failure or no panel within 8 seconds (WGT-006); no uncaught error and no theme DOM change outside the host elements (WGT-007).
- Versions `protocol`, `loader` and `panel` in body or query on every request (WGT-008).
- No rendering on excluded templates (default `cart`), on locales outside `advisor.locales` or in markets the phase does not serve (WGT-038, PRD-021, PRD-027).
- A CI check that the widget build contacts no host missing from `[network_access]` (SHP-051).

**Done when:**
- The loader's compressed size is checked in CI and stays under 8 KB.
- Journey E3's first assertion holds: no request before interaction.
- With the proxy answering `404`, the widget disappears without a console error.
- The embed does not render on the cart template or in a CH market.

### WP-1.24 — URL state, formatting and permission checks in screens
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.12 |
| Chapters | [`19`](./19-admin-app.md) §4.4–4.6 |
| Requirements | ADM-020, ADM-021, ADM-022, ADM-025, ADM-026, ADM-027, ADM-028 |
| Needs from the owner | — |

**Build:**
- `packages/ui/url-state`: pure parsers per screen for filters, sort, period, page, tab and selection as 19 §4.4 defines, with language-independent keys, unknown values dropped and ranges clamped (ADM-020, ADM-021).
- Filter changes navigate and re-run the loader; selection changes replace the history entry only (ADM-022).
- `packages/platform/format` as the only formatter of numbers, money, dates and durations, with a lint against `toLocale*String` and `Intl.*` in `apps/admin` (ADM-025); dates in the shop's time zone on server and client (ADM-026).
- A check that every screen route and action names exactly one permission key of 19 §4.6 (ADM-027); hidden controls without the permission and `not_permitted` for whole screens (ADM-028).

**Done when:**
- Unit tests of the parsers cover unknown values and out-of-range pages.
- A server-rendered date equals the client-rendered one in a hydration test across time zones.
- A route without a permission key fails the manifest test; a `viewer` sees `not_permitted` on a screen needing `brain.items.edit`.

### WP-1.25 — Accessibility and performance of the merchant app
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.12 |
| Chapters | [`19`](./19-admin-app.md) §4.2, §4.3, §8; [`42`](./42-quality.md) §4.7, §4.15 |
| Requirements | ADM-035..ADM-038, ADM-041, ADM-042, ADM-043 |
| Needs from the owner | — |

**Build:**
- Keyboard operation with visible focus for every function, against WCAG 2.2 AA (ADM-035); focus returned to the opening control when a dialog or workspace closes (ADM-038).
- axe in both languages and both colour schemes on every screen in the browser suite, results kept per release as the source of the conformance statement (ADM-036).
- Status never by colour alone; icon-only buttons with accessible name and tooltip, no `title` (ADM-037); explanations behind InfoTip only (ADM-043).
- Field budgets measured with the web-vitals reporter (LCP ≤ 2.0 s, CLS ≤ 0.1, INP ≤ 200 ms at p75), list loaders ≤ 400 ms p95, route JavaScript ≤ 150 KB, 50 rows per page, checked in CI where measurable (ADM-041, ADM-042).

**Done when:**
- axe reports no violation on any phase 1 screen in either language or scheme.
- A lint fails a `title` attribute on an icon button.
- CI fails a route whose own JavaScript exceeds 150 KB compressed.

### WP-1.26 — Operator console
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.12, WP-0.36 |
| Chapters | [`19`](./19-admin-app.md) §7.5; [`04`](./04-api.md) §8; [`40`](./40-infrastructure.md) §4.13; [`41`](./41-privacy-security.md) §4.4 |
| Requirements | ADM-046, ADM-049, ADM-050, ADM-051, OPS-080, OPS-081, SEC-012 |
| Needs from the owner | O43 (b): disabled operator accounts deleted after 24 months (default) |

**Build:**
- The console frame on `ops.{{domain}}` with the screens `/tenants`, `/health`, `/flags`, `/budgets`, `/dead-letters`, `/capacity`, `/versions`, `/audit` and `/operators` of 04 §8; every write requires a typed reason of at least 10 characters and writes an audit entry (ADM-046).
- `capacity_limits` for every hard limit with owner, usage source and threshold, `platform.capacity.check` hourly, and the capacity register view (OPS-080, ADM-049).
- The version watch with the pinned API version and its end of support, alerting 90 days before (ADM-050).
- The dead-letter view with retry and discard per job, ids only (ADM-051).
- `infra_inventory` filled daily by `platform.inventory.refresh` (OPS-081), then `platform.region.assert` comparing every server, volume, bucket, AI route and mail route with the register and raising `platform.region_violation` (SEC-012).

**Done when:**
- A flag change without a reason is refused; with one it leaves an audit row.
- A bucket recorded outside the register's location raises `platform.region_violation` on the next run.
- A dead job can be retried from the console and shows no payload content.
- The version watch alerts on the fixture clock 90 days before the pinned version's end.

### WP-1.27 — Shopify subscription in euro
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.13, WP-0.46, WP-1.12 |
| Chapters | [`22`](./22-billing.md) §4.4, §4.9, §4.10, §4.13; [`04`](./04-api.md) §6, §12 |
| Requirements | BIL-030..BIL-035, BIL-037, BIL-038 |
| Needs from the owner | Partner Support's written answers on currency and the Billing API (O7 c, O7 d); pilot terms as an offer (O15, O33) |

**Build:**
- Charges only through the Billing API in euro; no own invoice or payment (BIL-030); `test: true` for development stores and every non-production environment (BIL-032).
- Activation only after the Admin API reports `ACTIVE`, never from return-URL parameters (BIL-031).
- `billing.subscription.sync` nightly and on `app_subscriptions/update`, raising `billing.subscription_mismatch` (BIL-033).
- The plan screen `/app/plan`: upgrade on approval, downgrade and switch to Free at the end of the paid period, all without support; the standalone console linking to it (BIL-034, BIL-035).
- Pilot discounts and custom terms as offers a member accepts, never charges made by an operator (BIL-037).
- On `shop.uninstalled`: the open subscription cancelled locally, requested top-ups cancelled and periods closed in one transaction (BIL-038).

**Done when:**
- Journey E2's test charge passes on the Shopify fake (BIL-032), and a recorded test charge on a development store activates only after `ACTIVE`.
- A crafted return URL with `charge_id` but no `ACTIVE` status activates nothing.
- A downgrade takes effect at the period end on the fixture clock.
- A forced difference with Shopify raises `billing.subscription_mismatch`.

### WP-1.28 — Site technology, counting and budgets
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.14 |
| Chapters | [`30`](./30-site.md) §4.11, §4.13; [`42`](./42-quality.md) §4.7 |
| Requirements | WEB-036..WEB-041, QA-025 |
| Needs from the owner | — |

**Build:**
- No cookie or web storage, proved by an end-to-end test (WEB-036); loading only from `www` and connecting only to `www` and `api`, by content-security policy and a build-output scan (WEB-037).
- Umami counting with path, UTM parameters and referrer origin only, nothing under GPC or DNT, its reduced payload with GeoIP off verified (WEB-038, 30 §10).
- Content without JavaScript, with `noscript` alternatives for helper, interval switch and forms (WEB-041).
- Lighthouse budgets of 30 §4.13 and axe in both languages and colour schemes with keyboard paths, failing the build on a miss (WEB-039, WEB-040, QA-025).

**Done when:**
- A page referencing a third-party font fails the host scan.
- A browser with GPC set sends no counting request.
- Every page template passes its Lighthouse budget in CI in both languages.

### WP-1.29 — Pricing page and plan helper
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.14, WP-1.13 |
| Chapters | [`30`](./30-site.md) §4.5; [`22`](./22-billing.md) §4.1, §4.2 |
| Requirements | WEB-017..WEB-022 |
| Needs from the owner | Prices public during the pilot phase (O40 a; default yes) |

**Build:**
- The pricing page from `plans.json` through `loadPlans()` and `billing.json`, no price or plan name typed elsewhere (WEB-017), with „zzgl. MwSt.“ and „Nur für Unternehmen“ (WEB-018).
- The comparison table following `comparison`, hiding rows of later phases (WEB-019).
- The plan helper computing in the browser with the pure functions of 30 §4.5, sending nothing (WEB-020), its visits input hidden while `conversations_per_1000_sessions` is null (WEB-021).
- Paid-plan buttons to the demo page until `billing.self_service` is on (WEB-022).

**Done when:**
- Changing a price in `plans.json` changes the page and nothing else needs editing.
- The helper makes no network request while used (browser test).
- With `billing.self_service` off, every paid-plan button leads to the demo page.

### WP-1.30 — Markets, prices, exclusions, shop pages and freshness
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.16, WP-1.17 |
| Chapters | [`13`](./13-brain.md) §4.1, §4.2, §4.4; [`14`](./14-customers.md) §4.12 |
| Requirements | BRN-008..BRN-013 |
| Needs from the owner | — |

**Build:**
- `catalog_markets` and `variant_prices` per variant and market: a price change closes the current row, and closed rows are kept until 30 days before the current row's start so the 30-day lowest price stays provable (BRN-008); sold in a market only with a current row (BRN-009).
- `advisor_visible = false` for gift cards and products matched by `catalog.exclusions` from the moment the setting is saved (BRN-010).
- Hints coalesced into one `catalog.product.sync` per product within 30 seconds, and more than 200 hints in 10 minutes replaced by one incremental bulk run (BRN-011).
- `catalog.collection.sync` for the `collections/*` webhooks, one per collection within 30 seconds, writing only on a change; membership changes of automated collections stay with the reconcile ([`10`](./10-shopify-app.md) §4.4, [`13`](./13-brain.md) §4.2).
- `shop_pages`: pages and legal policies in sections of at most 2,000 characters, refreshed by every reconcile and re-import (BRN-012).
- `catalog.freshness`: `stale` 26 hours after the last complete products reconcile, `unknown` before the first (BRN-013).

**Done when:**
- A price lowered and raised again keeps the rows needed for the 30-day lowest price, and older closed rows are deleted.
- Saving an exclusion hides the product from search at once, without a Brain publish.
- 250 hints in 10 minutes produce one incremental bulk run instead of 250 syncs.
- `catalog.freshness` turns `stale` at 26 hours on the fixture clock.

### WP-1.31 — Consent texts, attestations and jurisdiction policies
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.09, WP-1.26 |
| Chapters | [`15`](./15-trust.md) §4.4, §4.7, §4.15; [`04`](./04-api.md) §8; [`41`](./41-privacy-security.md) §4.19 |
| Requirements | TRU-017..TRU-024 |
| Needs from the owner | The consent texts per country and language from the lawyer's starter kit (O6); O43 (a) |

**Build:**
- `consent_texts` (immutable versions), `attestations` (person, role, time, verbatim text and hash; refused under impersonation) and `jurisdiction_policies` and `legal_clearances` (TRU-017, TRU-020, TRU-021).
- A text is served only while an unrevoked attestation covers its exact version; without one the surface shows no consent control (TRU-018).
- A mandatory new platform text notifies owners and admins (`trust.attestation`) and retires older versions after 30 days (TRU-019).
- Countries served only with an active policy row; DE and AT active with double opt-in, soft opt-in off and only `doi_proven` evidence; CH and unreviewed countries inactive (TRU-022, TRU-024).
- The console screens `/policies` and `/clearances`: a policy change is a new version by an operator admin with reason, reviewer and legal source (TRU-023).

**Done when:**
- Without an attestation for the current text, the consent-text route returns no control.
- A policy version without a reviewer is refused, and an accepted one leaves an audit row.
- A shop installed from CH is not served; one from AT is.
- An operator acting through impersonation cannot create an attestation.

### WP-1.32 — Transactional delivery
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.03, WP-1.18 |
| Chapters | [`17`](./17-messaging.md) §4.5, §4.8, §4.12; [`04`](./04-api.md) §12 |
| Requirements | MSG-004, MSG-035..MSG-038, MSG-040, MSG-041, MSG-042, MSG-044 |
| Needs from the owner | — |

**Build:**
- `outbound_messages` and `platform_messages`; `mail.sendTransactional` and `mail.deliver` as the only caller of `MailProvider.send`, with the key `msg_<message id>` on every retry (MSG-035).
- Transactional mail only from `notify.{{domain}}` (MSG-004), on the `transactional` queue with reserved workers (MSG-040).
- An accepted message is never re-sent or moved back (MSG-036); an unknown outcome is resolved by a same-key retry or lookup, else `uncertain` (MSG-037); the jobs `mail.message.send` and `mail.message.reconcile`.
- The suppression check in the claiming transaction, refusing with `recipient_suppressed` (MSG-038).
- One token bucket per provider account through `rate_limit_hit('mail.provider', '<provider>:<account>', <limit>, '1 second')`, called without the in-process counter, with `<limit>` the `mail.<provider>.sends_per_second` of `capacity_limits` read at most every 60 seconds; a refusal returns the message to `queued` with `not_before` at the next window (MSG-041); quota alerts at 70 % and the hold of marketing at 95 % (MSG-042).
- Test mails only to members of the shop, flagged `is_test`, changing no consent, figure or reputation counter (MSG-044).

**Done when:**
- A send whose answer is lost at the fake is resolved by the same-key retry and delivered once in Mailpit.
- A crashed worker's `sending` row is taken over by the reconcile job.
- A suppressed recipient's message ends `recipient_suppressed` without a provider call.
- A test mail to a non-member is refused.

### WP-1.33 — Tool catalogue, refs and argument checks
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.11, WP-1.16 |
| Chapters | [`11`](./11-advisor.md) §4.5, §4.6 |
| Requirements | ADV-032, ADV-035, ADV-036, ADV-043, ADV-044, ADV-063 |
| Needs from the owner | — |

**Build:**
- The tool list exactly as the catalogue of 11 §4.5, identical bytes for every shop and pack (ADV-032), with executors for the data tools `search_products` (over the catalog until WP-1.54), `get_product`, `check_availability`, `get_policy` and `search_knowledge`.
- Refs issued by data tools and accepted only within the same conversation, else `unknown_ref` (ADV-035).
- Argument validation against each schema, `invalid_arguments` with the issues and no execution (ADV-036).
- Conditional tools absent from the request when their condition is false and refused by their executor with `tool_not_available` (ADV-043).
- Results from typed rows through `sanitizeForModel`, at most 6,000 characters (ADV-044); page-context product and collection ids checked against the catalog, titles from the database (ADV-063).

**Done when:**
- A ref from another conversation returns `unknown_ref`.
- A tool call with an invalid argument executes nothing and returns the issues.
- A forged page-context id is dropped and never reaches the model input.
- The tool-list bytes are identical for fixture shops A and B.

### WP-1.34 — Reply language, data minimisation and moderation
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.21 |
| Chapters | [`11`](./11-advisor.md) §4.8, §4.10; [`41`](./41-privacy-security.md) §4.9; [`02`](./02-product.md) §5 |
| Requirements | ADV-055, ADV-058, ADV-059, ADV-064, ADV-066, PRD-022, SEC-027, SEC-047, QA-035 |
| Needs from the owner | — |

**Build:**
- The reply language decided by code per PRD-022 and written into the context block; messages under 20 characters keep the conversation's language (ADV-055, PRD-022).
- Masking of e-mail addresses and phone numbers before a model sees shopper text, of card numbers and IBANs before storage (ADV-058).
- Fixture tests per call site proving that inputs hold only the classes 41 §4.9 allows, and never an address, phone, postal address, order number or total, person id, value tier or consent state (ADV-059, SEC-027, QA-035).
- The `moderate` role in parallel with the turn, with the actions of 11 §4.10 and no block on a moderation outage (ADV-064).
- The injection set of at least 50 cases with the exfiltration categories (another person's or shop's data, links, encoded secrets); a bypass blocks `candidate` (ADV-066, SEC-047).

**Done when:**
- A German shopper writing "ok" after an English conversation gets an English reply.
- An e-mail address typed into the chat never appears in a recorded model input.
- With the moderation fake down, the turn completes and the outage is recorded.
- The injection set ends with zero bypasses on the fake's scripted attacks.

### WP-1.35 — Need profile and conversation analysis
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.20 |
| Chapters | [`11`](./11-advisor.md) §4.9, §4.13; [`02`](./02-product.md) §4.6; [`03`](./03-data-model.md) (`need_profiles`, `conversation_analyses`) |
| Requirements | ADV-070, ADV-071, ADV-072, PRD-030, PRD-031 |
| Needs from the owner | — |

**Build:**
- `need_profiles` updated after every shopper message by one strict-schema `helper` call that never delays the stream (ADV-070).
- `conversation_analyses` and `advisor.conversation.analyze` for every finished conversation with an answered turn: assessment, need keys, unmet reason and summary (ADV-071, PRD-031); not for test conversations.
- Keys validated against the pack version's closed lists, unknown keys stored as `other` (ADV-072).
- `conversations.outcome` from the list of 02 §4.6 on every conversation (PRD-030).

**Done when:**
- A finished fixture conversation carries an assessment, need keys and, for `need_unmet`, a reason.
- An unknown need key returned by the fake is stored as `other`.
- A need-profile call delayed by 5 seconds does not delay the first visible chunk.

### WP-1.36 — Panel delivery, isolation and kill switches
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.23 |
| Chapters | [`12`](./12-widget.md) §4.2, §4.3, §4.11; [`04`](./04-api.md) §2 ("Panel files"); [`03`](./03-data-model.md) (`widget_releases`) |
| Requirements | WGT-004, WGT-005, WGT-009, WGT-010, WGT-054 |
| Needs from the owner | — |

**Build:**
- The panel in Preact, published to immutable content-hashed URLs and loaded on first interaction with subresource integrity (WGT-004).
- `widget_releases` and the per-bootstrap choice of panel version by the shop's ring, so a withdrawn release stops without an extension deploy (WGT-005).
- Open Shadow DOM roots with style reset on the host (WGT-009); no third-party host, product images from the shop's Shopify CDN URLs in the payload (WGT-010).
- The budgets of 12 §4.11 checked in CI and blocking promotion (WGT-054).

**Done when:**
- A panel file with a wrong integrity hash is not executed.
- Withdrawing a release moves the next bootstrap to the previous version.
- A theme stylesheet with aggressive global rules leaves the panel unchanged in the visual baseline.

### WP-1.37 — Support view and impersonation
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.26, WP-1.19 |
| Chapters | [`21`](./21-auth.md) §4.4; [`19`](./19-admin-app.md) §7.5; [`41`](./41-privacy-security.md) §4.10; [`04`](./04-api.md) §6 (`/app/api/support-access`), §8 (`/support`) |
| Requirements | ADM-047, ADM-048, AUT-022, AUT-023, SEC-021 |
| Needs from the owner | O31: support access to personal data only after an owner's grant, for 7 days (default) |

**Build:**
- Impersonation from `/tenants` with a typed reason and a 60-minute limit; personal data additionally needs the merchant's grant through `/app/api/support-access` (AUT-022).
- The support view showing shop name and `auth.support.banner` on every screen (ADM-047), masking every `contact`, `content`, `behaviour` and `sensitive` field while `support.access_until` is not in the future (ADM-048).
- Refusal of sends, approvals, attestations, billing and team changes, exports and key creation under impersonation (AUT-023).
- The role choice at the start: `editor` only for a concierge shop whose set-up wizard is not `completed`, or for any shop by an `operator_admin`, audited with the reason (21 §4.4).
- `data.personal.read` audited for every read of one person's data by a member, operator or signed-in shopper, at most once per actor, subject and hour (SEC-021).

**Done when:**
- Journey E10 passes: refused without grant and reason, audit row written.
- Without a grant, a customer's address shows masked in the support view.
- An impersonating operator's attempt to accept the agreement is refused.

### WP-1.38 — Attribution tokens and the stamp route
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.22, WP-0.39 |
| Chapters | [`18`](./18-proof.md) §4.1; [`04`](./04-api.md) §2 (`POST /v1/widget/attribution`); [`03`](./03-data-model.md) (`attribution_tokens`) |
| Requirements | PRF-001..PRF-004, PRF-006, PRF-007 |
| Needs from the owner | O38 (a): stamp mode `consent_or_requested_cart` (default; lawyer question L3) |

**Build:**
- `attribution_tokens`: 128 random bits in base64url stored only as SHA-256 (PRF-001), one source and subject per token, reused for that pair (PRF-002).
- `proof.mintToken` and `POST /v1/widget/attribution` returning the cart attribute object for the stamp, as the paths recorded by WP-0.39 allow.
- The stamp mode `consent_or_requested_cart` by default and `consent` everywhere while `proof.stamp_requested_cart` is off (PRF-003); no token when the mode needs the analytics signal and the request lacks it (PRF-004).
- Test-mode tokens carrying `is_test` (PRF-006); deletion 67 days after the last anchor (PRF-007).

**Done when:**
- The database holds token hashes only.
- With the platform flag off, a request without the analytics signal gets no token.
- A token unused for 67 days on the fixture clock is deleted.

### WP-1.39 — Metering and allowance thresholds
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.13, WP-1.20 |
| Chapters | [`22`](./22-billing.md) §4.5–4.7, §4.15; [`11`](./11-advisor.md) §4.11; [`03`](./03-data-model.md) (`usage_periods`, `usage_events`, `top_ups`) |
| Requirements | BIL-013, BIL-014, BIL-016..BIL-022, BIL-024, BIL-025, ADV-022 |
| Needs from the owner | — |

**Build:**
- `usage_periods`, `usage_events` and `top_ups`; `billing.count` inside the counted event's transaction, at most once per meter and subject (BIL-013).
- A conversation counted when its first answered turn finishes, never for `is_test`, `flagged_automated` or a continuation within 24 hours (BIL-014, ADV-022); counted units never uncounted, corrections as goodwill top-ups with reason and audit (BIL-016).
- Periods as Shopify's 30-day cycle, the trial window or the calendar month on Free (BIL-017); `billing.usage.rollup` hourly with `billing.counter_drift` (BIL-018).
- The 80 / 100 / 120 % behaviour: one notice at 80 % (BIL-019); no proactive opening when spent (BIL-020); `handover_only` for new conversations when the grace is spent, open ones continuing (BIL-021); grace units never billed or carried (BIL-024).
- No allowance state changing model, route, prompt, tool set or output length (BIL-022); a top-up restoring service at the next bootstrap (BIL-025).

**Done when:**
- A conversation with three answered turns counts once; a continuation the next morning within 24 hours counts not at all.
- At 100 % the bootstrap answers `flags.proactive = false` while shoppers who write still get answers.
- A granted top-up restores normal service at the next bootstrap.
- The rollup finds and alerts on an injected counter difference.

### WP-1.40 — Screenshots and help links
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.15, WP-1.24 |
| Chapters | [`31`](./31-docs.md) §4.6, §4.7; [`19`](./19-admin-app.md) §4.9 |
| Requirements | DOC-007, DOC-008, DOC-011..DOC-014, ADM-044 |
| Needs from the owner | — |

**Build:**
- `docShot` in Playwright and `pnpm docs:shots` in every release build, failing on a missing shot (DOC-007); fixture shops under a fixed clock, cropped, per language, with alt text from the catalog (DOC-008).
- `packages/ui/help.ts` mapping every screen route of 19 §7.2 and §7.4 and every „Mehr erfahren“ InfoTip to a slug and anchor (DOC-011, ADM-044), checked by `pnpm docs:check` in both languages (DOC-012).
- Help links opening the member's language in a new tab without any identifier in the URL (DOC-013); anchors never renamed while named, moved sections keeping aliases (DOC-014).

**Done when:**
- Removing an anchor that `help.ts` names fails CI.
- A screenshot in the help centre shows fixture shop A at the fixed date in both languages.
- A help link's URL carries no shop, member, session or request id (unit test).

### WP-1.41 — Advisor documents and embeddings
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.30, WP-1.04 |
| Chapters | [`13`](./13-brain.md) §4.3, §4.5; [`11`](./11-advisor.md) §4.11; [`04`](./04-api.md) §12 |
| Requirements | BRN-015..BRN-022 |
| Needs from the owner | — |

**Build:**
- `product_documents`: one document per active product and language of `advisor.locales`, built by the template of 13 §4.3, at most 6,000 characters (BRN-015).
- The job `catalog.document.generate` (call site `catalog.document`, role `helper`): only the need summary and need keys come from the model; a summary with a digit or currency sign is rejected; a need key is kept only when active in the shop's pack version (BRN-016..BRN-018).
- Regeneration only on a changed `source_hash`, re-embedding only on a changed `content_hash` or embedding model (BRN-019); a `deterministic` document without summary when generation is impossible (BRN-020).
- The job `catalog.document.embed` in batches of 64; a failed embedding never overwrites a stored vector (BRN-021); a quota or billing refusal stops the job and raises `catalog.embed_refused` (BRN-022).

**Done when:**
- Fixture shop A gets one document per product and language, each within 6,000 characters.
- A scripted summary containing "129 €" is rejected and the document keeps no summary.
- With the provider fake down, every product still has a `deterministic` document and stays searchable.
- A refusal by the embedding route stops the job after one request and raises the alert.

### WP-1.42 — Link hosts, mail images and mail events
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.32, WP-1.10 |
| Chapters | [`17`](./17-messaging.md) §4.9, §4.10; [`04`](./04-api.md) §4, §5; [`21`](./21-auth.md) §4.7, §4.9; [`15`](./15-trust.md) §3.13 |
| Requirements | MSG-032, MSG-034, MSG-045..MSG-049, AUT-039, AUT-040, AUT-052, TRU-069 |
| Needs from the owner | DNS of `{{link_domain}}` (O5) |

**Build:**
- `link_hosts` and the hosts `<shop-slug>.{{link_domain}}` on `edge` with the rules of 04 §4: script-free pages, headers, `link_invalid` with status 410 and bucket `link.invalid`.
- Signed link tokens verified in constant time with their purpose's key and `kid`, expiry and the host's shop, carrying ids only (AUT-039); a `GET` never changes state (AUT-040); keys replaceable without downtime while mails signed with them exist (AUT-052).
- Legal, data-request, `mailto:`, `tel:` and every transactional link never through the redirect (MSG-032).
- `mail_images` and `/m/<key>`: JPEG or PNG, at most 1,200 px, served 24 months after the last referencing mail (MSG-034).
- `mail.image.sweep` nightly removes images past their retention in 03 `mail_images` (brand images at the purge, product images 24 months after their last referencing mail); its first deletions fall due in phase 2.
- `POST /webhooks/mail/<provider>` storing verified events in `webhook_inbox` and processing them with `mail.event.process`; `message_events` with one first stamp per kind and status moving only up (MSG-045, MSG-046).
- Hard bounces and complaints suppress in the recording transaction, policy rejections never (MSG-047, MSG-048); a lookup for messages without a final event after 24 hours (MSG-049).
- The link-page check of TRU-069 for the phase 1 link pages (`/c/`, `/d/`, `/d`, `link_invalid`, `shop_gone`): one page frame meeting WCAG 2.2 AA; axe in German and English and in every colour scheme a page offers, and a keyboard-only path, over every registered link page in CI; results kept per release for the widget's conformance statement (WGT-053). The pages join the check in the packages that build them: `/c/` in WP-1.52, `/d/` and `/d` in WP-1.53, `shop_gone` in WP-1.69 (TRU-069).

**Done when:**
- A token of shop A presented on shop B's host answers `link_invalid` with status 410.
- A `GET` on a confirm link changes nothing; the `POST` does.
- A duplicated and reordered provider webhook leaves the same status as the ordered one.
- A complaint event suppresses the address in the same transaction; a policy rejection does not.
- `link_invalid` passes the link-page check in both languages and every colour scheme and by keyboard alone, and a fixture page with an unlabelled button fails it.

### WP-1.43 — Processing agreement, notices and the legal centre
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.31, WP-0.40 |
| Chapters | [`15`](./15-trust.md) §4.16; [`41`](./41-privacy-security.md) §4.3, §4.5, §4.6, §4.12; [`31`](./31-docs.md) §4.13 |
| Requirements | TRU-062, TRU-063, TRU-064, SEC-001, SEC-002, SEC-003, SEC-007, SEC-015, SEC-037, DOC-032, DOC-033, DOC-034, TRU-071 |
| Needs from the owner | The processing agreement, its plain-language summary and the terms from the lawyer (O6); the audit clause (O36 c); the company seat (O36 d); O37 (a) |

**Build:**
- `processing_agreements`; importing or storing customer, order or conversation data waits until an owner, or an admin who ticks that they may sign, has accepted the current version shown beside its summary (TRU-062); no own purpose beyond pooled figures (SEC-001).
- Contract documents as immutable folders `packages/modules/trust/legal/<doc>/v<N>/` in German and English with `meta.json` (DOC-032); `material` unless recorded `editorial`, with CI refusing a material version effective under 30 days after its announcement (DOC-033); every version at a stable URL with a comparison (DOC-034).
- Announcements of a new agreement version or sub-processor 30 days ahead with a way to object; chain changes within 3 working days (TRU-063, SEC-015).
- The daily `trust.deadlines.check`: sends each announcement on its `announced_on` with the summary and the link to the objection, and warns 14 days before a consent text's `valid_until` ([`15`](./15-trust.md), [`31`](./31-docs.md) §4.13).
- The objection on `/app/trust/agreement` (`object`, `withdraw_objection`) until an announced agreement version or sub-processor change takes effect, with its audit rows and the operator alert `trust.agreement_objected`, offering the charge-free end through the switching path of 41 §4.17 (TRU-071).
- The attestation kind `terms`: `accept` takes the current terms and the current agreement in one act, writing both attestations, `trust.terms.accepted` and `trust.agreement.accepted`; a `material` terms version applies at `effective_on` after its notice, counts as accepted and is shown for acceptance at the next visit (TRU-062, 31 §4.13).
- `packages/db/inventory.ts` mapping every personal table to a data class, CI failing on a gap (SEC-007, completing what WP-0.13 prepared).
- The legal centre generating per shop and language the agreement with Annexes 1 to 4, the processor record of Art. 30(2), the privacy-policy block, the sub-processor list and the pre-filled impact assessment (TRU-064, SEC-002, SEC-003, SEC-037).

**Done when:**
- A customer or order import for a shop without an accepted agreement waits and starts after acceptance.
- CI refuses a `material` agreement version that takes effect 20 days after its announcement.
- An objection to an announced sub-processor change is recorded with its audit row and raises `trust.agreement_objected`; after `effective_on` the control is gone and the new version counts as accepted.
- One acceptance writes the `terms` and `processing_agreement` attestations with both audit events; a terms version announced 30 days earlier counts as accepted at its `effective_on` and is offered for acceptance on the next visit.
- Annex 1 changes when a table with a personal column is added, without a hand edit.
- Every legal-centre document renders for fixture shops A and B in both languages.

### WP-1.44 — Product cards, prices and the cart link
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.33, WP-1.30, WP-1.38 |
| Chapters | [`11`](./11-advisor.md) §4.5, §4.6; [`18`](./18-proof.md) §4.1; [`41`](./41-privacy-security.md) §4.13 |
| Requirements | ADV-033, ADV-034, ADV-037..ADV-040, ADV-047, PRD-026, PRD-032, PRD-034, SEC-039 |
| Needs from the owner | — |

**Build:**
- The display tools `show_products`, `compare_products` and `suggest_replies`, emitting a card only after code re-read product and variant as active, advisor-visible, sold in the market and available (ADV-033).
- Every card field built by code from rows, model text only in `reason`, `summary`, `message` and `replies` (ADV-034); the mirrored amount and currency of the market with `brand.price_note`, never converted or computed, and no individual price (ADV-037, PRD-026, SEC-039).
- Reductions only through `advisor.priceReduction` against the 30-day lowest price (ADV-038); no silent variant swap, `variant_unavailable` with the available variants (ADV-039).
- `build_cart` with a variant ref for multi-variant products, unavailable lines dropped, the link only through `core.buildCartLink` from numeric variant ids (ADV-040), carrying the stamp of WP-1.38.
- One `recommendations` row per product shown, with price and need keys, and `conversations.outcome` moved only up its ladder (ADV-047, PRD-032, PRD-034).

**Done when:**
- The scripted `search_products` and `show_products` of journey E3 give a card showing „129,00 €“ from the mirror.
- A model text naming another price does not change the card.
- A reduction is shown only when the 30-day lowest price proves it (unit tests in `packages/core`).
- A late event never moves an outcome down (unit test over the ladder).

### WP-1.45 — Brain items, sources and the editor
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.30, WP-1.12 |
| Chapters | [`13`](./13-brain.md) §4.6, §4.7; [`19`](./19-admin-app.md) §7.2; [`03`](./03-data-model.md) (`brain_items`, `brain_sources`) |
| Requirements | BRN-023..BRN-029 |
| Needs from the owner | — |

**Build:**
- `brain_items` with exactly one kind, scope and origin (BRN-023) and `brain_sources` for shop pages and policies.
- Model-drafted items stored `proposed`, reaching shoppers only after acceptance by a member with `brain.items.edit` (BRN-024); a proposal kept only with an evidence quote found verbatim in its source and with every number present in that evidence (BRN-025, BRN-026).
- Always-on rules for `tone`, `policy` and `team_instruction`, optional for `fact`, `advice_rule` and `answer` (BRN-027); at most 20 team instructions of 600 characters, leaving no trace in layer 3 when there are none (BRN-028).
- `source_changed` marking of items citing a changed page, shown as attention items until confirmed (BRN-029).
- The Brain screen's item list and editor with `brain.item.embed` after saves.

**Done when:**
- A proposal whose quote is not in its source, or whose number is missing from the evidence, is discarded.
- A proposed item is invisible to `search_knowledge` until accepted.
- A changed shop page marks its citing items `source_changed` and raises an attention item.

### WP-1.46 — The widget credential in the browser
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.22, WP-1.36 |
| Chapters | [`12`](./12-widget.md) §4.4, §4.5; [`21`](./21-auth.md) §4.6; [`04`](./04-api.md) §2 (`DELETE /v1/widget/visitor`) |
| Requirements | WGT-013..WGT-018 |
| Needs from the owner | — |

**Build:**
- Grant and token in memory only, each grant presented once (WGT-013); no exchange before the first send or form submit without a stored visitor key, except in a test session (WGT-014).
- No identifier taken from a URL, Liquid value, storefront global or the public API (WGT-015).
- After a changed `proof_level` or `visitor_rotated: true`: conversation dropped, key replaced, stamp blanked, reload from the server (WGT-016).
- Typed addresses kept in memory only (WGT-017).
- "Forget this device" calling `DELETE /v1/widget/visitor`, deleting every key, blanking the stamp and showing the greeting (WGT-018).

**Done when:**
- Opening the panel and reading the greeting causes no session exchange.
- After "forget this device" no widget key remains and the server has deleted the visitor.
- A visitor id placed in the URL is ignored (browser test).

### WP-1.47 — Home, attention items and notification mails
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.12, WP-1.10, WP-1.32, WP-0.27 |
| Chapters | [`19`](./19-admin-app.md) §4.7, §7.2; [`04`](./04-api.md) §18 (notification types); [`03`](./03-data-model.md) (`notifications`, `member_preferences`) |
| Requirements | ADM-030..ADM-033, PRD-005 |
| Needs from the owner | — |

**Build:**
- Home listing every unresolved attention item, critical first, each with one action link (ADM-030).
- Attention items created once per `dedupe_key` and resolved when their condition clears (ADM-031).
- `notifications`, `member_preferences` and `platform.notification.send` with one reminder after 72 hours; mails with counts, states and links only (ADM-032).
- Per-member, per-shop switches for each mail type except the mandatory ones of 19 §4.7 (ADM-033); no unsolicited staff mail beyond the listed kinds (PRD-005).
- The Health screen `/health` with one card per phase 1 check of 19 §7.3 (Shopify connection, catalog sync, widget visible, AI route) and the re-run through `platform.health.repair`.

**Done when:**
- A condition raised twice creates one attention item, which disappears when the condition clears.
- A notification mail about a data request contains no customer name or address (render test).
- A member who switched a type off receives no mail of it; a mandatory type still arrives.
- A shop in `reauth_required` for 24 hours sends one `staff_notice` to its owners.

### WP-1.48 — Seats, cost ratio and billing limits for operators
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.27, WP-1.37 |
| Chapters | [`22`](./22-billing.md) §4.3; [`21`](./21-auth.md) §4.2, §4.4 |
| Requirements | BIL-042, BIL-043, BIL-046, BIL-047, AUT-011 |
| Needs from the owner | — |

**Build:**
- First-seen staff get `auth.staff_default_role`, or `viewer` while `billing.seatAvailable` is false; the person completing the installation gets `admin` (AUT-011, BIL-042); invitations with a seat role fail with `seat_limit_reached` (BIL-042).
- The Shopify account owner always holds a seat (BIL-043).
- `billing.cost_ratio` when AI cost in a period exceeds 35 % of the plan's net list price, or €10 a calendar month on Free (BIL-046).
- Every billing action refused under impersonation, and none offered in the standalone console (BIL-047).

**Done when:**
- A staff member arriving with all seats taken gets `viewer`; the account owner gets a seat beyond the limit.
- The cost-ratio alert fires on a fixture shop whose AI cost crosses 35 %.
- An impersonating operator's plan change is refused.

### WP-1.49 — Support requests
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.12, WP-1.13, WP-1.32 |
| Chapters | [`31`](./31-docs.md) §4.16; [`19`](./19-admin-app.md) §4.9; [`03`](./03-data-model.md) (`support_requests`); [`04`](./04-api.md) §8, §12 |
| Requirements | DOC-040..DOC-045 |
| Needs from the owner | The support mailbox provider with a processing agreement (O36 b); support hours (O14); O43 (g) |

**Build:**
- `support_requests`, created by „Support kontaktieren“ and „Gemeinsam einrichten“ with route or step, last `request_id`, category and level, confirmed by `support_received` (DOC-041); channels and targets from the `support` object of `plans.json` in business hours (DOC-040).
- `redactSupportText` before storing or forwarding, with the member told (DOC-042).
- `supportDueAt` as a pure function and `platform.support.check` raising `platform.support_overdue` (DOC-043); `platform.support.forward` to the support mailbox.
- A request with channel `setup` or `system`, or category `setup`, from a shop whose set-up wizard is not `completed` taking level `email_onboarding` on every plan, and the form offering category `setup` to such a shop (31 §4.16).
- Closing only with a `resolution`, `docs_gap` naming a slug or `new_page` and opening a documentation task without personal data (DOC-044); the console screen `/support`.
- The rules of DOC-045 in the support page and the console: no password, code or customer screenshot asked for; personal data only under the grant.

**Done when:**
- A request text containing an e-mail address is stored with the address replaced.
- A request without a first response at `due_at` raises `platform.support_overdue`.
- A request cannot be closed without a resolution.

### WP-1.50 — Site state, calls to action and the landing page
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.14, WP-1.40, WP-0.40 |
| Chapters | [`30`](./30-site.md) §4.3, §4.4, §4.14, §4.16; [`41`](./41-privacy-security.md) §4.4 |
| Requirements | WEB-006, WEB-007, WEB-009, WEB-012, WEB-013, WEB-014, WEB-016, WEB-046, WEB-048, SEC-013 |
| Needs from the owner | Website defaults (O40); the EU wording (O9) |

**Build:**
- The site state with one primary call to action per page: the demo page while `unlisted`, `install_url` once `listed`, and no install link while `unlisted` (WEB-006, WEB-007); `/site-state.json` and `site.state_mismatch` after 24 hours of difference (WEB-009).
- The landing page of 30 §4.4, capabilities of later phases hidden or labelled „In Vorbereitung“ (WEB-014).
- Data-location sentences only as `site.claims.*` excerpts of the statement of 41 §4.4, with the lint of 30 §4.15 (WEB-012, SEC-013).
- Result figures and quotes only from `proof.json` or `testimonials.json` with method, base, period and permission (WEB-013); competitors named only on reviewed comparison pages (WEB-016).
- Screenshots from `pnpm docs:shots` (WEB-046); the listing text in `apps/site/src/content/listing/{de,en}.md` derived from the landing copy (WEB-048).

**Done when:**
- While `unlisted`, no page contains an install link (build-output test).
- A sentence about data location outside a claims key fails the lint.
- A testimonial without recorded permission fails the build.

### WP-1.51 — Demo and contact requests
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.14, WP-1.32 |
| Chapters | [`30`](./30-site.md) §4.8; [`04`](./04-api.md) §2 ("Website forms"), §12; [`03`](./03-data-model.md) (`site_requests`) |
| Requirements | WEB-031..WEB-035 |
| Needs from the owner | The reply time promised (O40 b) and the form options (O43 h) |

**Build:**
- The demo and contact forms posting only to `POST api.{{domain}}/v1/site/requests` with an ALTCHA solution and an empty honeypot, ALTCHA's accessibility and size verified (WEB-031, 30 §10).
- `site_requests` with encrypted personal fields and `site.request.notify` in the same transaction (WEB-032); the console view `/requests`.
- The auto-reply `site_request_ack` containing nothing typed, at most once per address in 24 hours (WEB-033); no marketing consent and no mail but the auto-reply and personal replies (WEB-034).
- `site.retention.run`: requests deleted 12 months after last activity, spam after 30 days, on demand within 30 days (WEB-035).

**Done when:**
- A request without a valid ALTCHA solution is refused.
- Two requests from one address within 24 hours produce one auto-reply.
- A request idle for 12 months on the fixture clock is deleted.

### WP-1.52 — Capture with double opt-in
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.31, WP-1.42 |
| Chapters | [`15`](./15-trust.md) §4.3; [`17`](./17-messaging.md) §4.8; [`14`](./14-customers.md) §4.2; [`04`](./04-api.md) §2, §4 |
| Requirements | TRU-007, TRU-009..TRU-016, MSG-026, CUS-055 |
| Needs from the owner | — |

**Build:**
- `doi_requests` and the capture function used by the widget: a stale text is refused with `409 consent_text_stale` (TRU-007); a marketing consent stays `pending` until confirmed through the `doi_confirm` mail, and turns `pending` only after the provider accepted that mail (TRU-009, TRU-010).
- `/c/<token>`: the confirm page with one button, confirmation by idempotent `POST`, expiry 7 days after the mail, never subscribing someone who unsubscribed, was suppressed or erased since (TRU-011, TRU-012).
- At most 3 confirmation mails per address and shop in 7 days, 30 minutes apart; no mail for a `subscribed` address (TRU-013, TRU-014); `pending` back to `not_subscribed` one day after the last link expired (TRU-015); a request whose confirmation mail ends `uncertain` or `cancelled` turns `failed`.
- The `doi_confirm` mail with the verbatim text, one button and the service footer, and nothing that advertises (TRU-016, MSG-026).
- A typed address never links a visitor; a confirmed capture attaches its conversation with `kind = 'capture'` for merchant use only (CUS-055).

**Done when:**
- Journey E6 passes: `subscribed` only after the click, with two `consent_events` rows, `pending` (source `widget_capture`, with `doi_request_id`) after the provider accepted the mail and then `subscribed` (source `confirm_link`, level `confirmed_opt_in`), and none before the acceptance.
- A confirmation mail that ends `uncertain` or `cancelled` turns its request `failed`, so it no longer counts as an open request.
- A mail scanner's `GET` on the confirm link leaves the consent `pending`.
- A fourth capture within 7 days sends nothing and answers `pending`.
- The rendered `doi_confirm` mail contains no image, product or offer (render test).
- `/c/` passes the link-page check of WP-1.42.

### WP-1.53 — Data requests and erasure
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.09, WP-1.42, WP-0.37, WP-1.22, WP-1.26 |
| Chapters | [`15`](./15-trust.md) §4.10, §4.11; [`41`](./41-privacy-security.md) §4.10; [`04`](./04-api.md) §4, §12; [`03`](./03-data-model.md) §13 (`erasure_tombstones`), §17 (R36, R46); [`14`](./14-customers.md) §4.2 |
| Requirements | TRU-040..TRU-045, TRU-047, TRU-048, TRU-049, SEC-031, CUS-054 |
| Needs from the owner | O32: requests processed automatically under the agreement's standing instruction (default) |

**Build:**
- `dsr_requests` from Shopify, `/d` and `/d/<token>` or a member, due at the earlier of arrival + 30 days and the same date one calendar month later, end of day Europe/Berlin (TRU-040); notices on arrival and 7 days before the deadline (`trust.request`), and an operator alert when overdue (TRU-041).
- The job `trust.dsr.process`: `customers/redact` erases without waiting, `customers/data_request` builds the person's export (TRU-042), replacing the phase 0 "no personal data held" answer of WP-0.37.
- `/d` and `/d/<token>` acting only for the mailed address and never on `GET` (TRU-043); requests proceed whatever plan, flags, token or shop state before purge (TRU-044).
- `trust.erasePerson` applying every erasure-plan entry in one transaction and external deletions after commit, idempotent with `done` or `failed`, leaving an `erasure` suppression and, for every trigger except `retention`, an `erasure_tombstones` row with the Shopify customer id and the address hashes as `bytea[]` in the same transaction (TRU-045, TRU-047, TRU-048; 03 R36, R46).
- `trust.isErased` as 15 §4.11 defines it; `linkVisitor` of WP-1.22 refuses an erased Shopify customer id with `{ linked: false, reason: 'erased' }` (CUS-054).
- Mail providers asked to forget the address, each provider's forget function verified first (15 §10); a `manual` answer opens the operator task of 15 §10, the alert `trust.erasure_failing` with the request id and the provider, keeping no address (TRU-049); the `/health` action `confirm_provider_deletion` of 04 §8 is the only way to close such an alert, with a reason that cites the provider's written confirmation (audit `trust.provider_deletion.confirmed`).
- A merchant path for every right of 41 §4.10 without support, inside its deadline (SEC-031).

**Done when:**
- Journey E5 passes: confirmation by mail, no tracer row or object left, `trust.person.erased` emitted.
- An erasure failing at the provider fake is retried and never reported `done`.
- After an erasure, `linkVisitor` for the erased Shopify customer id answers `{ linked: false, reason: 'erased' }` and the visitor stays unlinked; an erasure with trigger `retention` writes no tombstone.
- A request is processed for a shop with an expired token and a frozen plan.
- An overdue request raises the operator alert on the fixture clock.
- A request received on 31 January is due on 28 February (29 in a leap year); one received on 1 February on 1 March.
- `/d` and `/d/` pass the link-page check of WP-1.42.

### WP-1.54 — Hybrid retrieval and the recall gate
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.41, WP-1.33 |
| Chapters | [`11`](./11-advisor.md) §4.7; [`13`](./13-brain.md) §4.5, §4.9 |
| Requirements | ADV-048..ADV-054 |
| Needs from the owner | — |

**Build:**
- `advisor.searchProducts`: vector, full-text and trigram ranks fused by reciprocal rank fusion in one statement inside `db.withShop` (ADV-048); exact vector search over the shop's rows, no approximate index across shops (ADV-049).
- Exclusion of inactive, hidden, unsold-in-market and (unless `only_available` is false) unavailable products (ADV-050).
- Degradation to full text and trigram when embeddings fail or exceed 800 ms, recorded (ADV-051); vectors compared only within the same model id (ADV-052).
- The recall gate: `advisor.state` cannot become `live` before 20 retrieval questions reach recall@8 of 85 % (ADV-053); a new embedding model, template or statement activated only if recall@8 drops by at most 5 points (ADV-054).

**Done when:**
- On fixture shop A the retrieval set reaches recall@8 of 85 %, and article numbers and exact names are found by full text.
- With the embedding fake delayed by 900 ms, search answers from full text and records the degradation.
- A product not sold in the shopper's market never appears in results.
- A template change that lowers recall@8 by 6 points is not activated.

### WP-1.55 — Brain versions, publish and roll-back
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.45, WP-1.21 |
| Chapters | [`13`](./13-brain.md) §4.10; [`11`](./11-advisor.md) §4.4; [`03`](./03-data-model.md) (`brain_versions`, `change_log`) |
| Requirements | BRN-042..BRN-049, BRN-069, PRD-018, PRD-040, ADV-027 |
| Needs from the owner | — |

**Build:**
- Publish freezing the draft as the next numbered version with a new draft of copies (BRN-042); `brain_check_failed` when a check of 13 §4.10 fails, changing nothing (BRN-043).
- Layer 3 rendered once per publish or `brand.*` change by `ai.renderBrainLayer`, stored with its hash and sent unchanged until the next (BRN-044, ADV-027); a brand change publishes a new version with unchanged items (BRN-047).
- `change_log` naming version, kind, actor and the items added, changed and removed, and `brain.version.published`, in the changing transaction, for publish, roll-back, pack upgrade and brand change (BRN-045, BRN-069, PRD-040).
- Roll-back as a new version with copies (BRN-046); pack and pack version changed only through a publish and recorded on the version (PRD-018).
- `search_knowledge` limited to accepted items of the pinned version, draft items only for test conversations against the draft (BRN-048); superseded item rows deleted after 90 days, version and change log kept (BRN-049).

**Done when:**
- A publish with a failing check changes nothing and returns `brain_check_failed`.
- A roll-back to version 3 creates version 6 with version 3's items.
- A test conversation against the draft finds a draft item; a live conversation does not.
- A brand colour change publishes a new version whose layer 3 hash differs and whose items are unchanged.

### WP-1.56 — Turn route and streaming protocol
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.46, WP-1.20 |
| Chapters | [`12`](./12-widget.md) §4.6; [`04`](./04-api.md) §2 ("The streaming protocol", `POST /v1/widget/turns`, `/stop`, `GET /v1/widget/conversation`, `/finish`); [`42`](./42-quality.md) §4.5 |
| Requirements | WGT-019..WGT-024, QA-018 |
| Needs from the owner | — |

**Build:**
- `POST /v1/widget/turns` on `edge` streaming the turn loop as server-sent events from `api.{{domain}}`, with `stop`, `GET /v1/widget/conversation` and `POST /v1/widget/conversation/finish`.
- The client sends only the new message, conversation id, client message id and page context (WGT-019); `features[]` lists what it renders, unknown events and fields are ignored (WGT-020).
- Recovery: reload up to 3 times when a stream ends before `turn.finished`, never re-sending by itself (WGT-021); same `Idempotency-Key` without `turn.started`, a new turn after `error` (WGT-022); stale answers neither drawn nor stored (WGT-023).
- `401 token_expired` handled by bootstrap, exchange and one repeat; `client_outdated` by one fresh panel load (WGT-024).
- The widget protocol check: removed fields, narrowed types, removed enum values or new required request fields fail, and the fixtures of every panel release of the last 30 days pass (QA-018).

**Done when:**
- A shopper message sent from the panel returns a streamed answer from the provider fake, end to end through the App Proxy grant and the session.
- A stream cut after two chunks is recovered by a reload, and the message is not sent twice.
- A stop sent to a second `edge` instance ends the running turn within 1 second; the text is stored as partial, no further model call starts, and the next message is admitted.
- A repeated first message yields one conversation and one model call; a turn whose lease expired is shown as failed, and its repeat makes no model call.
- Removing a field from the protocol schema fails the protocol check.

### WP-1.57 — Rate limits and access logs
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.22, WP-1.42, WP-0.24 |
| Chapters | [`21`](./21-auth.md) §4.10; [`41`](./41-privacy-security.md) §4.9; [`40`](./40-infrastructure.md) §3.10, §4.10, §4.15 |
| Requirements | AUT-053, AUT-054, SEC-022, OPS-094 |
| Needs from the owner | — |

**Build:**
- Every limit of the table in 21 §4.10 enforced with `429 rate_limited` and `Retry-After`, or `challenge_required` where listed (AUT-053), each with a test at and below its threshold.
- Failure limits slowing one factor, address or key, never disabling an account, membership or shop (AUT-054).
- HTTP access logs with `request_id`, `shop_id`, route id, `auth_method`, `kid`, `actor_kind`, `actor_id` and `ip_hash`, kept 90 days (SEC-022).
- `pnpm ops:shell <host> --reason`, `pnpm ops:db-shell --role <role> --reason` and `pnpm ops:secrets-view --reason` as the only interactive access, writing `platform.shell_session`, `platform.db_session` and `platform.secrets_viewed` to `platform_audit_log`; PostgreSQL logging every connection and, through pgAudit, every statement of roles other than the run-time roles; sshd, sudo and `docker exec` logging to journald; these logs kept 12 months in VictoriaLogs (OPS-094).

**Done when:**
- Each bucket of 21 §4.10 has a passing test at its limit.
- Repeated failures from one address slow that address only.
- An access-log line carries every field of SEC-022, and logs older than 90 days are gone.
- An `ops:shell` and an `ops:db-shell` session each leave a `platform_audit_log` row, and their pgAudit and sshd lines reach VictoriaLogs.

### WP-1.58 — Order ledger
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.17, WP-1.02, WP-1.43 |
| Chapters | [`14`](./14-customers.md) §4.1, §4.12; [`10`](./10-shopify-app.md) §4.6, §4.7; [`03`](./03-data-model.md) (`orders`, `order_lines`, `refunds`) |
| Requirements | CUS-011..CUS-019 |
| Needs from the owner | — |

**Build:**
- `orders`, `order_lines` and `refunds` keyed by Shopify ids, written only by the order resource's `write` (CUS-011..CUS-013), references to products by id; `customers.order.sync` from `orders/*` hints and the reconcile.
- Before the Customers module is active, orders only from order webhooks and the 60-day window of `read_orders` (CUS-016), and only after the agreement is accepted (TRU-062).
- Cancelled, test and unpaid orders kept and counted in no figure (CUS-014); guest orders with `customer_id` null, in shop totals only (CUS-015).
- `customers.order.recorded` on insert and on each change of the listed fields (CUS-017).
- Shop-currency amounts only, former-currency orders excluded and counted; presentment amounts shown only on their own order (CUS-018, CUS-019).

**Done when:**
- `orders.refunded_minor` equals the sum of the order's refunds after a partial and a full refund.
- A duplicate `orders/updated` hint changes nothing; a changed `financial_status` emits the event once.
- An order in a former shop currency is excluded from sums and counted as excluded.

### WP-1.59 — Wizard frame, install and country gate
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.24, WP-1.31, WP-1.49 |
| Chapters | [`20`](./20-onboarding.md) §4.1–4.3, §4.12; [`03`](./03-data-model.md) (`onboarding_states`, `onboarding_steps`); [`02`](./02-product.md) §5 |
| Requirements | ONB-001..ONB-006, ONB-010, ONB-011, ONB-012, PRD-025, ONB-069 |
| Needs from the owner | — |

**Build:**
- `modules/onboarding` with `onboarding_states` and `onboarding_steps`, writing only its own tables and acting through owner modules' functions (ONB-006); the step registry of 20 §4.2 for the phase 1 steps (step 2 arrives in phase 2).
- Screens with at most one decision each, in the member's language, with progress and minutes left (ONB-002); no step needing theme code, a terminal, an API key or DNS (ONB-001).
- Steps done only when their check passes, with a plain next action on failure (ONB-003); progress saved on the server after every screen and resumed on any device (ONB-004).
- „Gemeinsam einrichten“ on every screen creating a `support_requests` row with channel `setup`, shop, step and last `request_id` (ONB-005).
- The wizard at the first request after install with „Wir verbinden Ihren Shop …“ until `shop.install` finished (ONB-010).
- The country gate: `country_not_served` only and no import for an unserved country, re-run on `shop/update` and on a policy activation (ONB-011, ONB-012, PRD-025).
- A save on a step that another member changed meanwhile answers `409 step_changed` against `onboarding_steps.version` (ONB-069).

**Done when:**
- Journey E1 continues into the wizard's first screen.
- A member who stops on a screen resumes on another device at that screen.
- A CH shop sees only `country_not_served`, and no import job exists for it; activating CH later opens the wizard without reinstall.

### WP-1.60 — Help-centre pages of phase 1
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.40, WP-1.43 |
| Chapters | [`31`](./31-docs.md) §4.2, §4.3, §4.14 |
| Requirements | DOC-010, DOC-046 |
| Needs from the owner | The lawyer's review of the `trust/` pages (O6) |

**Build:**
- The cross-cutting phase 1 pages of 31 §4.2 that no feature package owns: `start/overview`, `start/install`, `start/setup`, `start/go-live`, `trust/overview`, `trust/privacy-policy`, `troubleshooting/widget`, `troubleshooting/answers`, `troubleshooting/shopify`, `support`, `status`, and the generated `start/roles`, `troubleshooting/errors`, `glossary`, `whats-new` and `shortcuts`; feature pages are written by their packages (01 §12 item 7).
- `trust/` pages built for production only with a `lawyer_review` newer than their last change, each saying it is not legal advice (DOC-010).
- The conformance statements `trust/widget-accessibility` and `trust/app-accessibility` generated from the release results.
- The `faq` page with entries asked by at least two shops, each linking its full answer (DOC-046).

**Done when:**
- Every phase 1 slug of 31 §4.2 exists in both languages and passes `pnpm docs:check`.
- A `trust/` page changed after its lawyer review does not build for production.
- An FAQ entry without its source count fails the check.

### WP-1.61 — Trust page and legal pages
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.14, WP-1.43 |
| Chapters | [`30`](./30-site.md) §4.6, §4.7; [`41`](./41-privacy-security.md) §4.4, §4.5, §4.7, §4.18 |
| Requirements | WEB-024..WEB-030, SEC-046 |
| Needs from the owner | Terms, privacy policy, imprint and the lawyer's reviews of the pages that need one (O6); German as the binding language (O40 f) |

**Build:**
- The trust page with the six sentences of `compliance.eu_statement` verbatim (WEB-024).
- The sub-processor page from `subprocessors.json` with announced changes and an Atom feed (WEB-025); the measures page from the source of Annex 2 (WEB-026).
- Every legal page of 30 §4.7 with version and valid-from date, linked in every footer (WEB-027), built for production only with a recorded lawyer review where 30 §4.7 requires one (WEB-028); the imprint checked against the § 5 DDG field list (30 §10).
- `/.well-known/security.txt` on `www` and `api` with `security@{{domain}}`, the policy URL and `Expires`, CI failing 30 days before expiry (WEB-029, SEC-046).
- The accessibility statement updated each release and linking the widget and app statements (WEB-030).

**Done when:**
- A legal page without its lawyer review does not build for production.
- `security.txt` answers on both hosts, and CI fails on a fixture expiring in 20 days.
- The sub-processor page lists exactly the register's active entries.

### WP-1.62 — Incidents: register, scope, notices and status posts
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.26, WP-1.32, WP-1.47 |
| Chapters | [`41`](./41-privacy-security.md) §4.11; [`31`](./31-docs.md) §4.15, §7; [`03`](./03-data-model.md) (`security_incidents`, `incident_notices`, `status_incidents`); [`04`](./04-api.md) §8 |
| Requirements | SEC-032..SEC-036, DOC-036..DOC-039, OPS-095 |
| Needs from the owner | The company seat and supervisory authority (O36 d); post-incident reports published (O41 a; default yes); the `security@` mailbox (O36 b) |

**Build:**
- `security_incidents` and the console screen `/incidents`: a suspected incident recorded within 1 hour of its signal (SEC-032), every incident kept 5 years with facts, effects, measures and decision (SEC-036).
- `pnpm ops:incident-scope` listing, for a time window and any of credential type, key id, route, actor or shop, every affected shop with persons and data classes (SEC-033).
- `incident_notices` and the `incident_notice` mail and in-app notice to owners and admins within 24 hours of confirming a shop as affected, with the Art. 33(3) content known so far, updated at least every 72 hours (SEC-034, SEC-035).
- `status_incidents` and status posts from the templates of 31 §7: first post within 30 minutes of acknowledgement, next-update times, closing post; no shop, person or personal data named (DOC-036, DOC-037).
- Reach by level: `critical` in app and by mail, `major` in app (DOC-038); post-incident reports in both languages within 5 business days, linked from the status page (DOC-039).
- The notice mailbox `notices@{{domain}}` as abuse and notice contact of the Hetzner, mail-provider and AI-provider accounts, read every 5 minutes by `platform.notices.check`; each new message raises `platform.abuse_notice` (critical) until an operator resolves it after opening the `security_incidents` row with source `provider_notice`; runbook `provider-notice` (OPS-095).

**Done when:**
- A synthetic incident on staging runs through register, scope command, notice and status posts, as 41 §4.19 requires.
- The scope command returns the affected fixture shops for a key id and window.
- A notice template that would name a shop fails its test.
- A test message to the notice mailbox pages the on-call phone within 10 minutes, and the alert stays open until an operator resolves it.

### WP-1.63 — Retention engine and the trust journal
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.53, WP-0.31 |
| Chapters | [`15`](./15-trust.md) §4.12, §4.13; [`40`](./40-infrastructure.md) §4.7; [`03`](./03-data-model.md) §16 |
| Requirements | TRU-052..TRU-057, OPS-044, TRU-070 |
| Needs from the owner | — |

**Build:**
- `retention_policies` and `retention_runs`; the nightly `trust.retention.run` deleting only by class window and anchor, one step per class, counts per class recorded (TRU-052, TRU-055); on the first night of a month it calls `mail.forgetShop` with the previous month's provider message ids (15 §4.12).
- Window parsing: 0 disables, an empty, negative or non-numeric window falls back to the default (TRU-053); a shortened window applies 7 days after the change, with the number of records it will delete shown (TRU-054).
- A failing step alerts and the others run (TRU-055).
- `trust_journal`: every erasure, withdrawal, objection, suppression and purge written outside the database within 5 minutes by `trust.journal.export` to locations A and C (TRU-056).
- `trust.journal.replay` from a restore point before the restored database serves a request, wired into the restore runbook (TRU-057, OPS-044).
- `platform.retention.run` (nightly, TRU-070): the platform tables by their `fixed` windows, each step added with its table, and the audit tables only through `audit_purge`; a failing step raises `trust.retention_step_failed` and the others run.

**Done when:**
- A window of 0 deletes nothing; "-5" behaves as the default.
- Shortening a window shows the count and deletes only after 7 days on the fixture clock.
- An erasure appears in both journal locations within 5 minutes.
- A restore on staging followed by the replay re-applies an erasure made after the restore point.
- On the fixture clock, `platform.retention.run` deletes a `platform_messages` row of day 31 and an audit row older than 24 months and keeps a younger audit row.

### WP-1.64 — Pack releases and shop packs
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.55, WP-1.26 |
| Chapters | [`13`](./13-brain.md) §4.11, §4.12; [`02`](./02-product.md) §4.4; [`04`](./04-api.md) §8, §12 |
| Requirements | BRN-051, BRN-052, BRN-053, BRN-055, PRD-013, PRD-014 |
| Needs from the owner | One pack per pilot, written with the pilot (O20); O35 (b) |

**Build:**
- `packs` rows as immutable released versions, a change being a new row (BRN-051, PRD-014); exactly one active `shop_packs` row per shop, `general` without a chosen vertical (PRD-013).
- The console screen `/packs` for an `operator_admin` to release a pack version, and `brain.pack.upgrade` per shop adding new or changed starter rules as proposals and mapping merged need keys (BRN-052).
- A `safety` release published at once to every shop on the pack as a new version with unchanged items, with a notice to owners and admins (BRN-053).
- `brain.checkClaims` with the active pack version's forbidden claims, used by the publish check `claims` (BRN-055).
- The pilot packs released through this path once written.

**Done when:**
- Editing a released pack version is refused; a new version is created instead.
- A release updates the drafts of every shop on the pack with proposals and leaves accepted items untouched.
- A `safety` release creates a new Brain version in every shop on the pack within one job run.

### WP-1.65 — Rendering, states and the AI notice
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.56, WP-1.44 |
| Chapters | [`12`](./12-widget.md) §4.7, §7.2; [`15`](./15-trust.md) §4.16; [`41`](./41-privacy-security.md) §4.13 |
| Requirements | WGT-025..WGT-034, TRU-066 |
| Needs from the owner | On which plans the product mark may be hidden (O25; default from Grow) |

**Build:**
- Assistant text built as DOM nodes from the Markdown subset of 12 §4.7, never `innerHTML`, links limited to `http:`, `https:` and `mailto:` (WGT-025); cards rendered only from the payload, nothing computed (WGT-026).
- The AI notice at the start of every conversation, „KI-Berater“ / "AI advisor" in the header and `data-ai-generated="true"` on generated messages, unremovable by any setting, plan or text edit (WGT-027, TRU-066).
- The static greeting without a model call (WGT-028); composer editable while streaming, sending disabled, a stop button (WGT-029).
- Failure states: text back to the composer before `turn.started`, an error row after `error` (WGT-030); the `429` lock with countdown (WGT-031); the hand-over offer for `handover_only` and `advisor_unavailable` without technical causes (WGT-032); contact and hand-over cards restored in their server state (WGT-033).
- The footer with the privacy link and a product mark of at most 24 × 24 px, hidden only under `widget.branding.removable` (WGT-034).

**Done when:**
- A scripted answer containing `<img onerror>` renders as text.
- No settings combination removes the AI notice or the label (test over the settings matrix).
- A `429` with `Retry-After: 12` locks sending for 12 seconds with the countdown shown.
- Every state of 12 §7.2 has a visual baseline at 390×844 and 1440×900.

### WP-1.66 — Order attribution
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.58, WP-1.38 |
| Chapters | [`18`](./18-proof.md) §4.2–4.4; [`03`](./03-data-model.md) (`attributions`); [`04`](./04-api.md) §12 |
| Requirements | PRF-008..PRF-013, PRF-015..PRF-019 |
| Needs from the owner | O38 (d): attribution window 30 days (default) |

**Build:**
- `attributions` and `proof.attributeOrder` as their only writer, run by `proof.order.attribute` on every recorded order change and by the nightly `proof.orders.sweep` (PRF-008); idempotent on the same order state (PRF-009).
- Tokens attributing only with an anchor inside the window before `processed_at` (PRF-010); unusable tokens as unresolved markers `unknown_token` or `outside_window`, counted once per order (PRF-011).
- Tier choice by the table of 18 §4.3, highest tier then latest anchor, the rest kept as secondary evidence; tiers never move down (PRF-012, PRF-013, PRF-016).
- The window defaulting to 30 days, settable 7 to 60, stored on each row (PRF-017); valid-order amounts after refunds, net and gross apart, credited revenue only for `direct` and `assisted` and only for shown products' lines (PRF-018, PRF-019).
- No name, address, e-mail or note read from an order (PRF-015).

**Done when:**
- Pure tier and window rules in `packages/core` have full coverage.
- A webhook replayed out of order leaves the same attribution row.
- A refund lowers the credited amount and leaves the tier unchanged.
- A recorded test order on a development store with the stamp is listed as a test and counted nowhere.

### WP-1.67 — Step 6: legal step and mail preview
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.59, WP-1.52, WP-1.43 |
| Chapters | [`20`](./20-onboarding.md) §4.8; [`15`](./15-trust.md) §4.15, §4.16; [`21`](./21-auth.md) §4.11 |
| Requirements | ONB-038..ONB-042, ADM-018, AUT-061 |
| Needs from the owner | — |

**Build:**
- `legal.imprint`, `legal.imprint_url` and `legal.privacy_url` prefilled from the shop's policies, an extracted value kept only if verbatim, each field confirmed by an owner or admin (ONB-038).
- The privacy-policy block with a copy button, a search for its marker sentence, and the `privacy_notice` attestation only on confirmation (ONB-039).
- The question about a legal-text service, the check of `legal.privacy_url` for the marker after normalising whitespace and quotes, and from go-live the weekly read of `onboarding.policies.read` driving the Health check and the alert `onboarding.privacy_block_missing` (20 §4.8).
- Attestations `capture_service` per language on one screen, and `capture_marketing`, `doi_mail` and `confirm_page` on a skippable second screen (ONB-040).
- The AI notice, label and marker shown as shoppers see them, unchangeable (ONB-041); each legal screen explaining in at most three sentences, the full document one click away (ONB-042).
- Mail previews in a sandboxed frame without script permission and with inert links (ADM-018, AUT-061).

**Done when:**
- An imprint line not found verbatim in the policy is left empty for the member.
- Clicking a link inside the `doi_confirm` preview confirms nothing.
- Skipping the marketing screen leaves the advisor able to go live without consent capture.

### WP-1.68 — Checklist, onboarding mails and concierge mode
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.59, WP-1.47, WP-1.37, WP-1.55 |
| Chapters | [`20`](./20-onboarding.md) §4.12, §4.13; [`17`](./17-messaging.md) §4.8; [`03`](./03-data-model.md) (`onboarding_assists`) |
| Requirements | ONB-067, ONB-068, ONB-071..ONB-074 |
| Needs from the owner | O37 (d): operators copy a pilot's Brain from its preview store on the owner's recorded request (default) |

**Build:**
- The wizard checklist on Home until complete (ONB-067).
- `onboarding.reminders.send` and the `onboarding_*` mails, switchable per member except `onboarding.owner_action`, at most one a day and two reminders per stalled step (ONB-068).
- Mode `concierge` for new shops until `onboarding.self_service` is on, switchable by an operator with a reason (ONB-071); the acts that stay with a named member listed in the wizard (ONB-072).
- `assisted_by` on steps finished in a support view and `onboarding_assists` rows with minutes (ONB-073).
- The operator-admin copy of a preview store's accepted Brain items into the production shop's draft as proposals, on the owner's recorded request (ONB-074).

**Done when:**
- A stalled step causes at most two reminders, never two mails on one day.
- A step finished by an operator in the support view shows `assisted_by`.
- Copied Brain items arrive in the production shop as proposals, with the request recorded.

### WP-1.69 — Offboarding, shop export and purge
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.63, WP-1.27 |
| Chapters | [`15`](./15-trust.md) §4.14; [`10`](./10-shopify-app.md) §4.12; [`31`](./31-docs.md) §4.6; [`04`](./04-api.md) §4, §12; [`41`](./41-privacy-security.md) §4.17; [`22`](./22-billing.md) §4.9 |
| Requirements | TRU-058..TRU-061, PRD-043, PRD-044, PRD-045, AUT-041, SEC-009, DOC-021, SEC-052 |
| Needs from the owner | O32: purge 28 days after uninstall (default) |

**Build:**
- `shop.offboard` completed: sends and jobs stopped, data read-only, the full export built and its link mailed to the owners (TRU-058).
- `exports` and `trust.export.build`: open documented formats, free on every plan, without pack content, platform core text or another shop's data, including the consent ledger as an evidence file per person and per shop (PRD-043..PRD-045); objects encrypted with the shop's data key before upload (SEC-009).
- The export link after an uninstall: 7 days and 3 downloads, new links only to the stored owner addresses (AUT-041).
- `shop.purge` 28 days after uninstall unless a newer installation exists, re-checked just before deletion; every tenant row and object, the provider tenant and domain, the data key last (TRU-059, TRU-060); whether `shop/redact` still arrives after a reinstall within 48 hours is verified (15 §10).
- Before the shop's `outbound_messages` rows go, the purge writes their provider message ids to `platform/mail-forget/<shop_id>/<provider>.json` and calls `mail.forgetShop` on every provider that carried the shop's mail; `done` deletes the file, `manual` raises one `trust.erasure_failing` per provider (15 §4.14, TRU-060).
- After the purge every link answers `shop_gone` with status 410 (TRU-061).
- `packages/contracts/export/` as the export schema, written as `schema.json` and rendered as `/developers/data-export` (DOC-021).
- The Data Act switch of 41 §4.17 (SEC-052): the intents `announce_switch` and `withdraw_switch` on `/app/trust/data` (owner only, with re-authentication), `shops.switching_notice_at`, `shops.switching_transition_ends_at` and status `switching`, the template `switching_notice`, the event `trust.switch.changed`, the audit events `trust.switch.announced` and `trust.switch.withdrawn`; at the transition end `billing.subscription.cancel` without charge (22 §4.9) and the read-only retrieval period (jobs not marked † end `skipped`, the widget in `handover_only`); the daily job `trust.switching.remind`.

**Done when:**
- Journey E7 passes: the export is complete, and afterwards links answer 410 `shop_gone`.
- A reinstall on day 20 cancels the purge.
- The export of shop A contains no row of shop B and no pack text (test over the archive).
- The `/developers/data-export` page is generated from the schema, and CI fails when they differ.
- `shop_gone` passes the link-page check of WP-1.42.
- On the fake: an announced switch keeps every function until the transition end; then the subscription is cancelled without a charge, a send or import is refused while the export still works, and a withdrawal before the end returns the shop to `active`.

### WP-1.70 — Stream guard and deterministic checks
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.44, WP-1.64 |
| Chapters | [`11`](./11-advisor.md) §4.6, §4.14; [`13`](./13-brain.md) §4.11 |
| Requirements | ADV-041, ADV-042, ADV-056, ADV-074, ADV-080 |
| Needs from the owner | — |

**Build:**
- The stream guard between model and shopper: a segment with a money amount or percentage outside the verified set replaced by the fixed price sentence and flagged `price_unverified` (ADV-041); links to hosts other than the shop's storefront reduced to their label (ADV-042).
- Sentences matching a forbidden claim of the active pack version dropped through `brain.checkClaims` and flagged `claim` (ADV-080).
- The address-form check for German, flagged `address_form` (ADV-056).
- The deterministic checks of 11 §4.14 on every stored turn, live and in evaluation, writing `messages.check_flags` (ADV-074).

**Done when:**
- A scripted answer with "nur 99 €" for a product priced 129 € reaches the shopper with the fixed price sentence and the flag.
- A link to another host arrives as plain label text.
- A forbidden claim of the `fixture` pack never reaches the stream.
- Every stored turn of the journeys carries `check_flags`.

### WP-1.71 — First draft, gap list and interview
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.45, WP-1.64, WP-1.41 |
| Chapters | [`13`](./13-brain.md) §4.7, §4.8; [`03`](./03-data-model.md) (`interview_sessions`, `interview_answers`); [`04`](./04-api.md) §12 |
| Requirements | BRN-031..BRN-034 |
| Needs from the owner | — |

**Build:**
- `brain.draft.generate` after the first import: a fact per topic found, a policy summary per policy topic, the pack's starter rules and the gap list (BRN-031).
- The gap list: fact topics without an accepted item, need keys without an advice rule or a document carrying them, missing policies and the count of thinly described products (BRN-032).
- `interview_sessions` and `interview_answers`: at most 12 questions, gaps first, each answer turned by `brain.proposal.generate` into at most three proposals shown beside it (BRN-033); resumable, every question skippable (BRN-034).

**Done when:**
- Fixture shop A gets a draft with proposals and a gap list within 30 minutes of its import on the fixture clock.
- An interview stopped after question 5 resumes at question 6, and a skipped question leaves no proposal.
- No answer produces more than three proposals.

### WP-1.72 — Capture and hand-over forms
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.65, WP-1.52, WP-1.32 |
| Chapters | [`12`](./12-widget.md) §4.7; [`11`](./11-advisor.md) §4.5; [`15`](./15-trust.md) §4.3; [`04`](./04-api.md) §2 (`consent-texts`, `captures`, `handovers`) |
| Requirements | WGT-046, WGT-047, WGT-048, ADV-045, ADV-046, SEC-008 |
| Needs from the owner | — |

**Build:**
- `GET /v1/widget/consent-texts`, `POST /v1/widget/captures` (purposes `contact` and `summary`; a summary sends `conversation_summary`) and `POST /v1/widget/handovers` (sends `handover_team`) on `edge`.
- Consent text rendered verbatim with `textContent`, its `consent_text_id` echoed, no control without a valid text (WGT-046); nothing pre-selected, marketing consent its own unticked box, declining as easy as accepting (WGT-047); outcome messages for `pending`, `confirmed` and otherwise (WGT-048).
- The tools `capture_contact` (at most `advisor.capture.max_asks` per conversation, never after a capture or decline, only with an attested text) and `hand_over` (ADV-045).
- Contact details only through widget forms, never through model text or tool arguments (ADV-046).
- `handovers` with `contact_*` encrypted with the shop's data key and keyed hashes for lookup (SEC-008).

**Done when:**
- A capture from the widget leads through journey E6 to `subscribed` after the click.
- A model reply asking for an e-mail address is caught by the check of ADV-046 in evaluation, and the tool rejects an address in its arguments.
- A hand-over sends `handover_team` to the shop's address with the contact data encrypted at rest.
- Without an attested text for AT/de, no consent control renders.

### WP-1.73 — Device storage, privacy signal, cart and stamp
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.65, WP-1.38 |
| Chapters | [`12`](./12-widget.md) §4.3, §4.9, §4.10, §5.2; [`18`](./18-proof.md) §4.1; [`41`](./41-privacy-security.md) §4.14 |
| Requirements | WGT-011, WGT-012, WGT-041..WGT-045, WGT-049, WGT-050, WGT-051 |
| Needs from the owner | O38 (a): stamp mode `consent_or_requested_cart` (default, lawyer question L3) |

**Build:**
- Theme adapters chosen by feature detection for cart count and drawer, else a cart-page link (WGT-011); the launcher hidden while the drawer is open (WGT-012).
- Only the storage keys of 12 §5.2, no cookie and no IndexedDB, enforced by an end-to-end test (WGT-041); the visitor key written at the first accepted send or submit and deleted 30 days after last use (WGT-042).
- Shopify's Customer Privacy API read before every gated action, a missing API meaning "not allowed", never `setTrackingConsent` (WGT-043); withdrawn purposes delete their keys and blank the stamp in the same page view (WGT-044); measurement events only while `analyticsProcessingAllowed()` is true (WGT-045).
- Add to cart only on the shopper's click with the card's variant ids through the storefront's cart endpoints (WGT-049); the cart stamped only with the object `POST /v1/widget/attribution` returns, as its mode allows (WGT-050).
- A failed stamp, adapter call or event never delays a cart action or navigation (WGT-051).

**Done when:**
- Journey E3 passes: the cart line carries the stamp, and only the storage keys of WGT-041 exist.
- With the Customer Privacy API absent, no measurement event leaves and no gated key is written.
- With the attribution route failing, the cart action completes without delay.
- On both free theme fixtures the cart count updates through the adapter.

### WP-1.74 — Widget accessibility, theming, languages and their settings
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.65, WP-1.24 |
| Chapters | [`12`](./12-widget.md) §7.2, §7.4, §5.3; [`19`](./19-admin-app.md) §7.4; [`41`](./41-privacy-security.md) §4.16; [`42`](./42-quality.md) §4.7 |
| Requirements | WGT-052, WGT-055..WGT-058 |
| Needs from the owner | — |

**Build:**
- The checklist of 12 §7.4 for every state of §7.2 and axe with zero violations in the browser suite (WGT-052).
- Colours, radius, font, launcher and position only from `brand_tokens` and `widget.*` settings, no merchant CSS (WGT-055); pairs below 4.5:1 refused on save and replaced at run time by black or white (WGT-056).
- Every string from the `widget.*` catalogs in the storefront language and the shop's address form, with the fallback of PRD-020 (WGT-057).
- Logical CSS properties, `dir` from the locale, screenshots in a right-to-left and a 40 % longer pseudo-locale (WGT-058).
- The settings pages `/settings`, `/settings/advisor` and `/settings/brand` of 19 §7.4 that edit these values.

**Done when:**
- axe reports zero violations in every widget state, keyboard-only included.
- A saved colour pair of 3:1 is refused, and a stored one is replaced at run time.
- The `ar-XB` and `en-XA` screenshots show no clipping.

### WP-1.75 — Conversations list and inspector
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.35, WP-1.66, WP-1.24 |
| Chapters | [`19`](./19-admin-app.md) §7.2; [`18`](./18-proof.md) §4.7; [`11`](./11-advisor.md) §4.13; [`03`](./03-data-model.md) (`conversation_feedback`) |
| Requirements | PRF-042, PRF-043 |
| Needs from the owner | — |

**Build:**
- The Conversations screen: list with URL-state filters and the transcript inspector, test conversations behind the test-data switch.
- The inspector's attributed orders with tier and credited net, recommendations with outcome, and AI cost (PRF-042).
- `conversation_feedback`: a rating per advisor answer with a reason from a closed list, never changing an outcome label (PRF-043).

**Done when:**
- The inspector of a fixture conversation with an attributed order shows the order's tier, credited net and the conversation's AI cost.
- Rating an answer leaves the conversation's outcome unchanged.
- The list's filters survive a reload through the URL.

### WP-1.76 — Step 1: literacy, agreement and reading the shop
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.59, WP-1.43, WP-1.19, WP-1.64 |
| Chapters | [`20`](./20-onboarding.md) §4.4; [`15`](./15-trust.md) §4.15; [`13`](./13-brain.md) §4.11; [`04`](./04-api.md) §12 |
| Requirements | ONB-015, ONB-016, ONB-018, ONB-019, ONB-020 |
| Needs from the owner | O37 (a): an admin may accept the agreement after ticking the authority confirmation (default) |

**Build:**
- The AI-literacy acknowledgement before the wizard's first attestation (ONB-015).
- Acceptance of the processing agreement by an owner or an admin with the authority confirmation; „Später“ keeping every data-storing step waiting (ONB-016).
- One acceptance on screen 1.3, „Bedingungen und Vertrag annehmen“, for the terms and the agreement, with links to the current versions of `/agb` and `/avv`; the go-live check reports `agreement_missing` while either is not accepted (ONB-016, TRU-062).
- The required field „Vertragspartner (Firma wie im Impressum)“ on screen 1.3, prefilled from the company of Shopify's billing address or the store name, writing `legal.imprint.company` and kept in the attestation's `text_snapshot` (20 §4.4).
- The detections of 20 §4.4 from `onboarding.policies.read` and `onboarding.storefront.scan`, each with its source and a correction control, corrections winning over later detections (ONB-018); the scan as at most one public GET (10 s, 2 MB, 3 redirects), keeping only detected values and never blocking (ONB-019).
- The pack suggestion of `brain.suggestPack` with its share of matching products, or another released pack, or `general` (ONB-020).

**Done when:**
- Without the agreement, the catalog import of fixture shop A waits; after acceptance it starts.
- A corrected detection survives a later re-scan.
- The scan against an unreachable storefront fails quietly and the step continues.

### WP-1.77 — Monthly restore drill with journal replay
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.63, WP-1.06 |
| Chapters | [`40`](./40-infrastructure.md) §4.7, §4.12; [`42`](./42-quality.md) §4.8 |
| Requirements | OPS-043, OPS-045, SEC-023, QA-030 |
| Needs from the owner | The owner attends the first production drill and signs it off |

**Build:**
- The monthly drill on the first Monday: production restored to a scratch server, verified, `trust.journal.replay` dry-run, and a `platform_audit_log` row with the result (OPS-043, SEC-023); the quarterly operator-access review recorded the same way (SEC-023).
- Measurement of the recovery objectives of 40 §4.12, with a miss recorded with a fix date (OPS-045).
- The release workflow running `pnpm ops:restore-drill` on staging with the new image when a release adds a migration or touches the trust journal (QA-030).

**Done when:**
- The first production drill restores, verifies and replays, and its audit row shows the measured objectives.
- A release with a migration cannot reach production before the staging drill passed with it.

### WP-1.78 — Evaluation in CI
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.70, WP-1.34, WP-1.54 |
| Chapters | [`42`](./42-quality.md) §4.10; [`11`](./11-advisor.md) §4.14 |
| Requirements | QA-031..QA-034, QA-036 |
| Needs from the owner | Evaluation spend on staging and in production (O42 a) |

**Build:**
- `.github/eval-paths.txt` and the smoke evaluation as a required check for pull requests touching those paths (QA-031).
- `advisor.eval.run` with the sentinel set nightly and the full sets weekly on the `stable` release; a miss raises `advisor.eval_drift` (QA-032).
- Cost caps per run and the monthly evaluation budgets of 42 §4.10 for the internal shop (QA-033), completing what WP-0.41 prepared.
- `pnpm eval:lint` checking the coverage of each golden set, the exfiltration categories included (QA-034).
- A case fails only when it fails two of three runs, a guard bypass at once (QA-036).

**Done when:**
- A pull request changing a layer file cannot merge without a green smoke run.
- A run that reaches its cap stops and is recorded with its cost.
- Removing the exfiltration cases fails `pnpm eval:lint`.
- A case failing one of three runs passes; a single guard bypass fails the run.

### WP-1.79 — Storefront counts and the web pixel
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.44, WP-1.73 |
| Chapters | [`18`](./18-proof.md) §4.5; [`12`](./12-widget.md) §4.10; [`04`](./04-api.md) §2 (`POST /v1/widget/events`, "Web pixel events"); [`10`](./10-shopify-app.md) §4.9 |
| Requirements | SEC-030 |
| Needs from the owner | — |

**Build:**
- `POST /v1/widget/events` and `POST /v1/pixel/events` writing counts into `storefront_daily` with `storefront_event_receipts` against double counting.
- The web pixel extension in `extensions/pixel`, declared with `write_pixels` and `read_customer_events`.
- The outbox kind `pixel.ensure` (10 §4.9), queued by `shop.install`, which creates or updates the web pixel with the shop id and the ingest host.
- No device identifier read or stored for measurement without the shop's consent signal; counts only (SEC-030).

**Done when:**
- A widget event and a pixel event for the same view are counted once.
- Without the consent signal the widget sends no event and the pixel stores no identifier.
- The redaction suite covers both routes.
- After an install on the fake, the fake holds one web pixel with these settings.

### WP-1.80 — Onboarding measures, reinstall and uninstall
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.59, WP-1.69 |
| Chapters | [`20`](./20-onboarding.md) §4.14, §4.15; [`21`](./21-auth.md) §4.5; [`03`](./03-data-model.md) (`onboarding_metrics`) |
| Requirements | ONB-076, ONB-077, ONB-080, ONB-082, AUT-029 |
| Needs from the owner | Targets of the onboarding (O37 e) |

**Build:**
- `onboarding.metrics.compute` nightly into `onboarding_metrics`: per wizard and step, reached, done, skipped and median hours, time to first value and to live, without `review-demo` and internal shops (ONB-076); the console view `/onboarding`.
- `onboarding.stalled` after 7 days without progress in a concierge shop (ONB-077).
- Reinstall before purge keeping finished content steps and repeating shop test, plan and go-live at `test`; after purge a fresh wizard without a second trial (ONB-080).
- Invited users' memberships suspended after a reinstall until an owner reactivates them (AUT-029).
- `/settings/general` explaining an uninstall and offering the export first (ONB-082).

**Done when:**
- A reinstall on day 10 keeps the Brain steps done and returns to the shop test.
- The nightly metrics exclude the internal shop.
- A stalled concierge shop raises `onboarding.stalled` on day 7 of the fixture clock.

### WP-1.81 — Test mode, Try it, shadow runs and candidates
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.78, WP-1.55 |
| Chapters | [`11`](./11-advisor.md) §4.14, §4.15; [`42`](./42-quality.md) §4.13; [`19`](./19-admin-app.md) §7.2; [`04`](./04-api.md) §6 |
| Requirements | ADV-075, ADV-076, ADV-078 |
| Needs from the owner | — |

**Build:**
- Test conversations flagged `is_test` and excluded from allowance, figures, attribution and analysis; their contact and handover forms send nothing (ADV-078).
- "Try it" in the Brain screen with `POST /app/api/try/turns`, running the real turn loop in test mode.
- Shadow runs on the internal shop for a change of model, route parameter, layer 1, tool list or pack version before it may become `candidate` (ADV-075).
- Advisor releases with the ring `candidate` on flagged shops for 7 days, withdrawn by switching `advisor.candidate` off without a deploy (ADV-076).

**Done when:**
- A test conversation leaves no usage event, figure or analysis.
- A route change without a shadow run cannot be marked `candidate`.
- Switching `advisor.candidate` off moves flagged shops back to `stable` at their next conversation.

### WP-1.82 — Metric registry, snapshots and annotations
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.66, WP-1.79 |
| Chapters | [`18`](./18-proof.md) §4.11, §4.12; [`03`](./03-data-model.md) (`metric_snapshots`, `shop_annotations`) |
| Requirements | PRF-033..PRF-037, PRF-045 |
| Needs from the owner | — |

**Build:**
- The metric registry of 18 §4.12 in `packages/core`, each figure shown or mailed a registry key with its definition (PRF-033); keys never renamed or redefined, a new definition being a new key or version with a measurement annotation (PRF-034).
- `metric_snapshots` from `proof.metrics.snapshot` nightly at 02:30, and `shop_annotations`.
- Period comparisons over equal ranges in percentage points, hidden below base 30 or across a measurement annotation (PRF-035); test data and development stores excluded (PRF-036).
- Model text holding numbers only as placeholders filled by code (PRF-037); annotations marked on every time chart (PRF-045).

**Done when:**
- A figure without a registry key fails a lint over the screen code.
- A comparison with a base of 29 is hidden.
- A development store's orders appear in no snapshot.

### WP-1.83 — The advisor on the EU route
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.81, WP-0.49, WP-1.43 |
| Chapters | [`11`](./11-advisor.md) §4.17; [`41`](./41-privacy-security.md) §4.4, §4.5; [`02`](./02-product.md) §5 |
| Requirements | ADV-073, SEC-014, PRD-004 |
| Needs from the owner | Mistral's written confirmation of zero retention and disabled training (O36 a); O8 if the measurements fail |

**Build:**
- The full measurement set of 11 §4.17 re-run on staging through the real turn loop with guardrails, so measurements 4, 5 and 8, which WP-0.49 could not score, are recorded; the pilot pack replaces the `fixture` pack once it exists (O20).
- The ADR of WP-0.49 completed with all figures and the chosen routes; `advisor.state` cannot become `live` for any shop until it exists (ADV-073).
- The register gate: a route carries shopper data only after the provider's written confirmation of zero retention and disabled training is recorded in its register entry (SEC-014).
- A check that no shop content reaches a training or fine-tuning path: no such call site exists, and vendor settings are recorded in the register (PRD-004).

**Done when:**
- The ADR records all fifteen measurements of 11 §4.17 with value and threshold, and the decision.
- A storefront route whose register entry lacks the recorded confirmation fails `pnpm compliance:check`, so it cannot be deployed.
- Measurement thresholds that fail lead to guided mode and the O8 question with the figures, as the decision rule of 11 §4.17 states.

### WP-1.84 — Rehearsal and go-live status
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.71, WP-1.54, WP-1.70, WP-1.81 |
| Chapters | [`13`](./13-brain.md) §4.9; [`11`](./11-advisor.md) §4.14; [`03`](./03-data-model.md) (`rehearsal_runs`, `rehearsal_conversations`) |
| Requirements | BRN-035..BRN-040 |
| Needs from the owner | O35 (c) and O43 (c) (defaults as written) |

**Build:**
- `rehearsal_runs` and `rehearsal_conversations`; `brain.rehearsal.run` (budget `evaluation`) playing simulated shoppers through the real turn loop in test mode against the draft.
- Shoppers drawn from the active pack version, kept only when an available product carries their need keys, with budgets from those products' prices (BRN-035); a run turned `stale` when the draft's `items_hash` changed (BRN-036).
- Corrections on a turn become proposals with origin `rehearsal` naming conversation and turn (BRN-037); retrieval questions count for ADV-053 only after a member confirmed or corrected them (BRN-038).
- `brain.goLiveStatus` reporting `ready` only when every condition of 13 §4.9 holds (BRN-039); the quality score recorded and not blocking while `brain.rehearsal.score_gate` is off (BRN-040).
- Each simulated conversation counted on the meter `rehearsal_conversations` from P1; before P3 and in concierge mode a run beyond the allowance starting and raising `billing.rehearsal_over_allowance` (22 §4.5).
- A finished run holding a system flag opening one `support_requests` row with channel `system` and granted goodwill units of its size by rule; failed conditions and flags shown with the copy of 13 §7 (13 §4.9, 22 §4.5).

**Done when:**
- A rehearsal on fixture shop A produces conversations whose simulated budgets match the available products' prices.
- Accepting an item during a run turns the run `stale`, and it no longer counts for the gate.
- `brain.goLiveStatus` reports each unmet condition by name, and `ready` once all hold.

### WP-1.85 — Entry points, test mode, preview, brand probe and public API
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.65, WP-1.81 |
| Chapters | [`12`](./12-widget.md) §4.8, §4.10, §6; [`17`](./17-messaging.md) §4.7; [`04`](./04-api.md) §2 (`brand-probe`), §3 |
| Requirements | WGT-035, WGT-036, WGT-037, WGT-059, WGT-060, WGT-061, WGT-063 |
| Needs from the owner | — |

**Build:**
- The block `ask-product` opening the panel with the product as context without sending (WGT-035); `?advisor=open`, `#advisor` and `advisor_q` handled and removed from the address bar (WGT-036).
- Page context limited to page type, Shopify ids, locale, country and currency, leaving the browser only inside a shopper-started request (WGT-037).
- Test mode: in `advisor.state = test` visible only with a valid `WIDGET_TEST` token, the server flagging test traffic from the token alone (WGT-059); a static preview in the theme editor without API calls (WGT-060).
- `window.ShopAdvisor` and the `shopadvisor:*` events exposing ids, enums and booleans only, with no way to send a message (WGT-061).
- The brand probe in test sessions only, in idle time, sending computed styles and the logo address to `POST /v1/widget/brand-probe` (WGT-063).
- `brand.logo.fetch`, started by the brand probe and by "Read again": fetches the logo only from the shop's own Shopify hosts, re-encodes it and serves it from our host; a failure keeps the previous logo token ([`17`](./17-messaging.md) §4.7).

**Done when:**
- Clicking `ask-product` opens the panel with the product named and no turn sent.
- Without a valid test token, a shop in state `test` shows no widget; with one it does, and its conversations are `is_test`.
- The theme editor preview makes no network request (browser test).
- The public API offers no send function (contract test of the exposed members).

### WP-1.86 — Proof page, AI cost and pooling switches
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.82, WP-1.31, WP-1.12 |
| Chapters | [`18`](./18-proof.md) §4.10, §4.13; [`19`](./19-admin-app.md) §7.2; [`41`](./41-privacy-security.md) §4.19 |
| Requirements | PRF-038, PRD-035, PRD-036, PRD-037, SEC-051 |
| Needs from the owner | The pooling clause in the pilot contract (O16; default opt-in, off) |

**Build:**
- The phase 1 Proof screen with the first figures from the registry and AI cost per area and period from `ai_calls` in euros (PRF-038).
- The setting `proof.pooling_opt_in` and the platform flag `proof.pooling`, which refuses to turn on without a `cleared` `legal_clearances` row for `pooling.anonymisation` (SEC-051); contribution only with flag, opt-in and an agreement containing the clause (PRD-035).
- `pooled_contributions` holding only counts and day values per pack, metric and month, created now while pooled month rows are written from phase 2 (04 §12; see the gaps); switching the opt-in off deletes the shop's rows (PRD-036, PRD-037).

**Done when:**
- The Proof screen of fixture shop A shows attributed orders and AI cost for the selected period.
- `proof.pooling` cannot be switched on without the clearance row.
- Switching the opt-in off deletes the shop's contribution rows.

### WP-1.87 — Rings, release flags, severities and service levels
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.81, WP-1.36, WP-1.26 |
| Chapters | [`42`](./42-quality.md) §4.13, §4.18; [`02`](./02-product.md) §7; [`04`](./04-api.md) §15 |
| Requirements | QA-045, QA-046, QA-047, QA-055, QA-056, PRD-002 |
| Needs from the owner | Service levels (O42 c; default as written) |

**Build:**
- Release flags with rings for every noticeable behaviour change other than a fix (QA-045), each with a `remove_by` date at most 60 days after reaching every shop, enforced in CI (QA-046).
- Capabilities of an unfinished phase behind flags off for every production shop (PRD-002), checked against the flag registry.
- `platform.release.promote` promoting, stopping and withdrawing panel releases and withdrawing advisor candidates by 42 §4.13 (QA-047); the console screen `/releases`.
- Severity labels and times of 42 §4.18 on bugs and incidents, with reviews of `sev1` and `sev2` within 5 working days (QA-055).
- The 30-day SLOs with `platform.error_budget_spent`, and fixes only while a budget is spent (QA-056).

**Done when:**
- A release flag past its `remove_by` date fails CI.
- An injected error spike in the `canary` ring stops a panel promotion and withdraws it.
- A synthetic SLO breach raises `platform.error_budget_spent`.

### WP-1.88 — Step 3: the advisor persona
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.59, WP-1.85 |
| Chapters | [`20`](./20-onboarding.md) §4.6; [`12`](./12-widget.md) §5.3 |
| Requirements | ONB-026, ONB-027, ONB-028 |
| Needs from the owner | O37 (c): a persona may carry a human first name with „KI-Berater“ beside it (default; lawyer question) |

**Build:**
- The persona screens of 20 §4.6 with every field prefilled, so „Passt so“ finishes each in one click (ONB-026).
- `brand.address_form` on its own screen, `formal` preselected, one shopper-facing sample per option (ONB-027).
- Colours and logo from the brand probe of the first shop test, filling only tokens no person has set (ONB-028).
- Before the first go-live and after a signed-off run, a `brand.*` change asking first and, once confirmed, granting the new run's units as goodwill; the probe link opening the colours only (20 §4.6, 22 §4.5).

**Done when:**
- Each persona screen can be finished with one click.
- A colour set by the member is not overwritten by a later brand probe.

### WP-1.89 — Steps 4 and 5: Brain and rehearsal
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.59, WP-1.71, WP-1.84 |
| Chapters | [`20`](./20-onboarding.md) §4.7; [`13`](./13-brain.md) §4.7–4.9 |
| Requirements | ONB-032..ONB-036 |
| Needs from the owner | — |

**Build:**
- Step 4 waiting with progress for `brain.draft.ready` while offering steps 3 and 6 (ONB-032), done when no proposal is `proposed` and the interview is finished or skipped (ONB-033).
- The interview as a call with the platform team on the same screen in concierge mode, „Später fortsetzen“ in self-service (ONB-034).
- Step 5 for confirming or correcting the 20 retrieval questions, showing the reasons of `brain.goLiveStatus` in plain words until `ready` (ONB-035).
- Sign-off and publication only by an owner or admin; an editor sees who can do it and a button that notifies them (ONB-036).

**Done when:**
- Step 4 completes on fixture shop A once all proposals are decided.
- Step 5 lists each unmet go-live condition in plain words and turns done at `ready`.
- An editor cannot publish and can notify the owner from the screen.

### WP-1.90 — Step 7: shop test
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.59, WP-1.85, WP-1.73, WP-1.66 |
| Chapters | [`20`](./20-onboarding.md) §4.9; [`12`](./12-widget.md) §4.10; [`18`](./18-proof.md) §4.1; [`04`](./04-api.md) §3 |
| Requirements | ONB-044..ONB-050 |
| Needs from the owner | — |

**Build:**
- Opening step 7 sets `advisor.state` from `off` to `test` (ONB-044).
- The deep link that opens the published theme's editor with `advisor-embed` switched on, naming the one action left (ONB-045).
- „Im Shop testen“ minting a `WIDGET_TEST` token and opening the storefront with `?advisor_test=<token>&advisor=open` (ONB-046).
- `onboarding.checks.run`: the embed check passing on a bootstrap with that token after the check started, the diagnosis of 20 §4.9 after 90 seconds (ONB-047), as settled with AUT-032 in WP-1.08; the proxy ping on the primary domain reported apart from the embed (ONB-050).
- The checklist ticked from the member's `is_test` conversation (panel opened, answer with a card, cart link built), never by a click (ONB-048); the optional test order passing on an order with this test's token (ONB-049).

**Done when:**
- On a development store, the shop test passes from opening the storefront to a cart link built.
- Without the embed switched on, the diagnosis appears after 90 seconds.
- A failing proxy is reported separately from a missing embed.

### WP-1.91 — Developer documentation and public-contract checks
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.15, WP-1.85 |
| Chapters | [`31`](./31-docs.md) §4.8, §4.9, §4.11 |
| Requirements | DOC-015, DOC-016, DOC-018, DOC-019, DOC-020 |
| Needs from the owner | — |

**Build:**
- `www.{{domain}}/developers` in English with the pages of 31 §4.8 for live capabilities (DOC-015).
- Pages on `window.ShopAdvisor`, the `shopadvisor:*` events, deep links and theme blocks generated from `packages/contracts/widget/public-api.ts` and the Liquid schemas (DOC-016).
- The public-contract check failing on removals, renames or narrowing within a major version (DOC-018); deprecations kept 12 months (DOC-019).
- Change entries for the audience `developers` and the generated changelog page with Atom feed (DOC-020).

**Done when:**
- Renaming a public event fails CI.
- The events page lists exactly the members of `public-api.ts`.
- The changelog feed validates and lists the latest developer entry.

### WP-1.92 — Step 8: plan, offer and go-live
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.90, WP-1.27, WP-1.89, WP-1.39 |
| Chapters | [`20`](./20-onboarding.md) §4.10; [`22`](./22-billing.md) §4.10, §4.13 |
| Requirements | ONB-052, ONB-053, ONB-054, ONB-056, PRD-006, BIL-041 |
| Needs from the owner | The pilot offer (O15, O33) |

**Build:**
- `onboarding.goLiveCheck` in the transaction of every change to `live`, else `go_live_blocked` naming each missing condition (ONB-052).
- Step 8 opening only when nothing but the plan is missing (ONB-053).
- In concierge mode the operator's offer shown and accepted with `accept_offer`; a pilot's paid time starting at go-live, not at signing (ONB-054, BIL-041).
- A concierge shop without an `offered` subscription told on screen 8.1 that its offer is being prepared, with `onboarding.offer_missing` raised until one exists; no offer withdrawn after 30 days while the wizard is open (20 §4.10, 22 §4.4).
- On return with the subscription `ACTIVE`, the check re-run and `live` set only if it passes, recording who asked (ONB-056).
- No workflow requiring two different staff members, checked over the go-live path (PRD-006).

**Done when:**
- Journey E2 passes: test charge, embed check, widget live on a theme fixture.
- A go-live attempt with an unmet condition answers `go_live_blocked` with the condition named.
- One person alone can take a shop from install to live.

### WP-1.93 — Journeys, axe, visual baselines and the third-party check
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.92, WP-1.72, WP-1.69, WP-1.37 |
| Chapters | [`42`](./42-quality.md) §4.6, §4.7, §4.11; [`41`](./41-privacy-security.md) §4.9 |
| Requirements | QA-006, QA-021, QA-022, QA-023, SEC-029 |
| Needs from the owner | Approval of visual baselines (label `visual-approved`) |

**Build:**
- Journeys E1 to E3 and E5 to E7 assembled in `tests/e2e` from the packages' parts, on pull requests that change an app, the widget or an extension and nightly in full, failing on an undeclared host or a console or page error (QA-021); E10 runs nightly as well; the staging run's automated sign-in to Shopify's admin verified (42 §10).
- axe after every screen change in both address forms, admin languages and colour schemes, keyboard-only for E2 and E3 (QA-022).
- Visual baselines of 42 §4.7 with the approval label (QA-023).
- The third-party check: no script, font, pixel or tracker other than Shopify's own in widget, app and mails (SEC-029).
- The flaky-test rule: no retries for unit and integration tests, at most one for browser tests, flakes as `sev3` (QA-006).

**Done when:**
- The journeys run green on staging for the first night.
- A test page loading a third-party font fails the third-party check.
- A visual change fails until approved.

### WP-1.94 — Failure suite
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.93 |
| Chapters | [`42`](./42-quality.md) §4.8 |
| Requirements | QA-027 |
| Needs from the owner | — |

**Build:**
- The cases F1 to F12 of 42 §4.8 as nightly tests with fault switches of the fakes and the local stack, each asserting its expected behaviour (QA-027).
- F1 and F2 against PgBouncer and PostgreSQL containers; F10 by killing a worker mid-job; F12 with the limiter store faulted.
- Results in the nightly report and an alert on a red case.

**Done when:**
- All twelve cases pass nightly.
- Breaking the retry key of the mail path makes F5 fail.

### WP-1.95 — Load profile S and performance budgets
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.93 |
| Chapters | [`42`](./42-quality.md) §4.9, §4.15 |
| Requirements | QA-026, QA-049, QA-050 |
| Needs from the owner | — |

**Build:**
- `pnpm load:env up|down` creating the `load` environment in the staging project with production's size-S topology, `fakes-1` and `load-1` with k6.
- The k6 scenarios of profile S at the rates of 42 §4.9 with the pass criteria stated there, k6's handling of server-sent events verified first (QA-026, 42 §10).
- Every budget of 42 §4.15 measured as stated, failing its stage or raising `platform.perf_budget_breach` (QA-049), and holding at profile S (QA-050).

**Done when:**
- Profile S passes for 30 minutes after the ramp, with the report kept in `docs/qa/`.
- The environment is destroyed after the run, and no resource with its label remains.

### WP-1.96 — QA matrix and conformance statements
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.93, WP-1.60 |
| Chapters | [`42`](./42-quality.md) §4.7; [`12`](./12-widget.md) §7.4; [`31`](./31-docs.md) §4.14 |
| Requirements | QA-024, WGT-053, DOC-022 |
| Needs from the owner | The manual passes on pilots' themes and real devices (NVDA, VoiceOver, TalkBack) |

**Build:**
- The QA-matrix schedule of 42 §4.7 in CI, with `pnpm qa:widget` for the manual run on pilots' themes writing `docs/qa/widget-<version>.md`; no minor or major panel version reaching `stable` without a complete record (QA-024).
- `a11y-report.json` per stable widget release from the checklist results and the link-page results of WP-1.42 (WGT-053).
- Conformance statements for widget and merchant app in both languages under the slugs of 31 §4.14, earlier ones kept at versioned URLs (DOC-022).

**Done when:**
- A panel version without a complete matrix record cannot be promoted to `stable`.
- The first stable release publishes both conformance statements in both languages.

### WP-1.97 — Shopify review gate 1
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.93, WP-1.50, WP-1.27 |
| Chapters | [`10`](./10-shopify-app.md) §4.14; [`30`](./30-site.md) §4.16 |
| Requirements | SHP-046, SHP-056 |
| Needs from the owner | Test credentials without two-factor sign-in, the English screencast, the listing texts, the submission (10 §4.14); Partner Support's answer O7 (e) |

**Build:**
- The gate 1 checklist of 10 §4.14 as `docs/qa/shopify-gate-1.md`, every line ticked with evidence in the preparing pull request (SHP-056).
- The API version raised within 30 days of Shopify's quarterly release and before the submission (SHP-046).
- The review shop: test credentials, the `review-demo` shop excluded from measures, and the listing from `apps/site/src/content/listing/`, with the listing URL and limited visibility verified (30 §10).
- A clean `shopify app security check` and Lighthouse on the pilot themes with the widget (drop of at most 10 points).

**Done when:**
- Every line of the gate 1 checklist is ticked with linked evidence.
- The submission is filed, and the review's outcome is recorded in `docs/qa/shopify-gate-1.md`.

### WP-1.98 — First-pilot checklists and gate G1
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.97, WP-1.94, WP-1.95, WP-1.96, WP-1.77, WP-1.62, WP-1.83, WP-1.87 |
| Chapters | [`42`](./42-quality.md) §4.17; [`41`](./41-privacy-security.md) §4.12, §4.19, §10 |
| Requirements | SEC-004, SEC-038, SEC-049, SEC-050, QA-054 |
| Needs from the owner | The lawyer's answers L1–L9 and L18–L20 or recorded defaults (O6); the owner's items of 41 §4.19; signed pilot shops (O3, O15) |

**Build:**
- The platform's controller record of Art. 30(1) as a versioned file in `docs/compliance/` covering every row of 41 §4.1 (SEC-004).
- The own assessment of 41 §4.12 reviewed for this gate (SEC-038).
- A check that every open question of 41 §10 still runs on its stated default and nothing anticipates a more permissive answer (SEC-050).
- The first-pilot checklist of 41 §4.19 and the G1 column of 42 §4.17 as one gate file, each line with evidence linked in the opening pull request (SEC-049, QA-054).
- The pilot shop's production flags switched on only by that pull request.

**Done when:**
- Every line of 41 §4.19 and of the G1 column of 42 §4.17 is ticked with evidence, including 7 days of green pipelines and 10 green journey nights.
- The first pilot shop is `live` in production with the flags of phase 1.

## 5. Phase 2 — Outreach pilot

Phase 2 makes the pilots' customers visible and lets their staff send reviewed personal mails. Its scope is what [`01`](./01-foundation.md) §10 states: the Customers module with import, facts and the X-ray; Shopify consent synchronisation and evidence import; the Desk with three plays (`consultation_followup`, `accessory_gap`, `second_purchase`); drafts with checks; sending domains; discount codes; attribution of mails and offer codes; control shares and experiments. It also adds own accounts for invited users and the outreach wizard. The exit gate is G2 of [`42`](./42-quality.md) §4.17, with the outreach-pilot checklist of [`41`](./41-privacy-security.md) §4.19, Shopify's review gate 2 of [`10`](./10-shopify-app.md) §4.14 and each pilot's legal sign-off. The X-ray comes first because it needs no consent and no mail, and it is the first thing a pilot sees after activation. No marketing mail leaves before the shop's own sending domain is `ready` (MSG-005) and its owner has given the outreach approval (16 §4.3). Every phase 2 capability stays behind its feature flag of [`04`](./04-api.md) §15, off for production shops, until its milestone closes (PRD-002).

### 5.1 Milestones

| Milestone | Name | Outcome | Work packages (wave) | Waves | Closing check | Owner prerequisites |
| --- | --- | --- | --- | --- | --- | --- |
| M2.1 | Customer import and X-ray | A pilot switches the Customers module on; its customers and order history are imported and kept in sync, facts and measurements are computed, and the X-ray shows the shop's measured figures. | WP-2.01 (A), WP-2.02 (A), WP-2.06 (B), WP-2.09 (C), WP-2.12 (D), WP-2.17 (E), WP-2.22 (F), WP-2.26 (G) | A–G | The acceptance checks of [`14`](./14-customers.md) §9 for import, facts, measurements and the X-ray pass on staging, with and without `read_all_orders`; the isolation suite covers every new table ([`42`](./42-quality.md) §4.4) | The level 2 form saved for development stores (O7 b, O34); value-tier defaults (O34 c) |
| M2.2 | Customers and trust | Members find and open customers with masked contact data; consent flows both ways with Shopify; objections, tombstones, merges and the impact-assessment attestation hold; profiles and advisor memory work for proven customers. | WP-2.13 (D), WP-2.14 (D), WP-2.15 (D), WP-2.18 (E), WP-2.23 (F), WP-2.24 (F), WP-2.27 (G) | D–G | Journeys E5 to E7 green with the customer mirror present ([`42`](./42-quality.md) §4.6); the merge-plan check of CUS-057 blocks merges; the profile fixture test of CUS-044 green | L21 answered or its default recorded (O6) |
| M2.3 | Sending domain and marketing stream | A shop's own sending domain is set up, verified and warmed up, and marketing mail leaves with the required headers, marker and links through two providers. | WP-2.03 (A), WP-2.07 (B), WP-2.10 (C), WP-2.11 (C), WP-2.16 (D), WP-2.19 (E), WP-2.20 (E) | A–E | The contract suites of both marketing adapters green; the loopback check passes for a test domain on staging; marketing designs pass the mail-rendering checks of [`42`](./42-quality.md) §4.7 | AhaSend's written EU confirmation and account (O28, O11) |
| M2.4 | Desk | The three plays of phase 2 detect signals, propose Desk items with drafts and checks, and an approved mail is sent once, with its discount code and offer page. | WP-2.21 (E), WP-2.25 (F), WP-2.28 (G), WP-2.29 (H), WP-2.31 (I), WP-2.33 (J), WP-2.34 (K), WP-2.35 (L), WP-2.36 (M), WP-2.37 (M), WP-2.39 (N), WP-2.41 (O), WP-2.42 (P) | E–P | Journey E4 green ([`42`](./42-quality.md) §4.6); failure cases F7 and the send cases of the failure suite green ([`42`](./42-quality.md) §4.8) | Outreach defaults (O26); the lawyer's L10 and L12 (O6) |
| M2.5 | Proof of outreach | Orders from mails and offer codes are attributed, play comparisons and launcher tests reach verdicts, and the monthly report is frozen with pay-back. | WP-2.04 (A), WP-2.32 (I), WP-2.43 (P), WP-2.44 (Q) | A–Q | The statistics golden values of [`18`](./18-proof.md) §4.7 green; a frozen report reproduces from its snapshot | Proof defaults (O38 b, O38 c); the pooling clause (O16) |
| M2.6 | Own accounts | Invited users without a Shopify account enrol a passkey, sign in to the standalone shell and are removed at once. | WP-2.05 (A), WP-2.08 (B) | A–B | Journey E9 green ([`42`](./42-quality.md) §4.6) | Access defaults (O31) |
| M2.7 | Outreach wizard | A pilot goes from an active Customers module to its first approved mail through the outreach wizard, alone or in concierge mode. | WP-2.40 (N) | N | Steps O1 to O6 of [`20`](./20-onboarding.md) §4.11 pass on staging for fixture shop A | Each pilot's attestations and DNS contact |
| M2.8 | Launch readiness | The export covers phase 2 data, the send path holds under load, Shopify's access requests are granted and gate G2 holds for the first outreach pilot. | WP-2.30 (H), WP-2.38 (M), WP-2.45 (Q), WP-2.46 (R), WP-2.47 (S) | H–S | G2 of [`42`](./42-quality.md) §4.17 with [`41`](./41-privacy-security.md) §4.19 and Shopify's gate 2 ([`10`](./10-shopify-app.md) §4.14) | Level 2 and `read_all_orders` granted; manual checks; each pilot's legal sign-off |

Phase 2 is complete when WP-2.47 closes: gate G2 is recorded for the first outreach pilot. Its 47 packages (0 S, 19 M, 28 L) take 75 agent-days and about 19 owner-days (9.8 of review and 8.9 of owner tasks); the longest dependency chain is 33 agent-days.

| Wave | Work packages that can run in parallel |
| --- | --- |
| A | WP-2.01, WP-2.02, WP-2.03, WP-2.04, WP-2.05 |
| B | WP-2.06, WP-2.07, WP-2.08 |
| C | WP-2.09, WP-2.10, WP-2.11 |
| D | WP-2.12, WP-2.13, WP-2.14, WP-2.15, WP-2.16 |
| E | WP-2.17, WP-2.18, WP-2.19, WP-2.20, WP-2.21 |
| F | WP-2.22, WP-2.23, WP-2.24, WP-2.25 |
| G | WP-2.26, WP-2.27, WP-2.28 |
| H | WP-2.29, WP-2.30 |
| I | WP-2.31, WP-2.32 |
| J | WP-2.33 |
| K | WP-2.34 |
| L | WP-2.35 |
| M | WP-2.36, WP-2.37, WP-2.38 |
| N | WP-2.39, WP-2.40 |
| O | WP-2.41 |
| P | WP-2.42, WP-2.43 |
| Q | WP-2.44, WP-2.45 |
| R | WP-2.46 |
| S | WP-2.47 |

### 5.2 What the owner must have ready

| What | Question | Needed by | Lead time | Owner effort (days) |
| --- | --- | --- | --- | --- |
| The protected-customer-data form for level 2 saved, so development stores return the fields while the request waits | O7 b, O34 | WP-2.01, WP-2.06 | Same day | 0.25 |
| The access requests of gate 2 filed once gate 1 is granted: level 2 fields with a reason each (name, e-mail, the address field kept only as country code, no phone) and `read_all_orders` with the X-ray on `review-demo` as demonstrated need | O7 b, O34 | WP-2.30 | Shopify's assessment, length unknown; file right after gate 1 | 1 |
| The lawyer's answers L10 (personal codes, service mail, edited mails, `offer_identity_hash`), L11, L12, L17 and L21 of [`41`](./41-privacy-security.md) §10, or their defaults recorded | O6 | WP-2.13, WP-2.34, WP-2.41, WP-2.47 | 4–8 weeks; ask at the start of phase 2 | 1 |
| Outreach, customer and proof defaults confirmed or changed: control share 20 %, one mail in 7 days and three in 30, offers removable but not changeable (O26); value tiers 10/30/60 (O34 c); gross margin 30 % and the holdout off (O38 b, O38 c) | O26, O34, O38 | The packages that name them | — | 0.5 |
| AhaSend's account and its written confirmation that mail data stays in the EU; Lettermint's written answers on switching off its hosted unsubscribe link and on several hundred customer domains, one project per shop | O11, O28 | WP-2.03, WP-2.19 | 2–4 weeks; asked in phase 0 | 0.5 |
| The pooling clause in each outreach pilot's agreement and the lawyer's L13 before `proof.pooling` is cleared (default off) | O16, O6 | WP-2.04 | With the contract | 0.1 |
| Access defaults for own accounts: invited users without a Shopify account | O31 | WP-2.05 | — | 0.1 |
| A release freeze and vendor limits for Black Week 2027, if the outreach pilot falls into November | O19 | WP-2.45, WP-2.47 | Vendor quota changes take days | 0.25 |
| Each pilot's outreach sign-off in concierge mode: the `outreach_master` approval, the `evidence_import` attestation naming the form text, `shopify_form`, `dpia` where the policy requires it, and the pilot's DNS contact for the sending domain | O3, O6 | WP-2.40, WP-2.47 | 1–2 weeks per pilot; DNS hours to days, then the warm-up | 2 |
| Manual checks for G2: the AI marker at a real mailbox; marketing designs in Outlook for Windows, Gmail, Apple Mail, GMX, WEB.DE and T-Online, light and dark; screen readers on the Desk; double opt-in, suppression and one-click unsubscribe end to end | — ([`42`](./42-quality.md) §4.7, §4.17; [`41`](./41-privacy-security.md) §4.19) | WP-2.47 | — | 2 |
| The own assessment updated for profiles, advisor memory and outreach | — ([`41`](./41-privacy-security.md) §4.12, §4.19) | WP-2.47 | — | 1 |
| Cover for the 30 days of SLO measurement that G2 requires: the stand-in and the database on-call | O2 f, O10 | WP-2.47 | Before the 30 days start | 0.25 |

The work packages follow in build order.

### WP-2.01 — Spike: Shopify customer data, consent and discount codes
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.45, WP-1.01 |
| Chapters | [`14`](./14-customers.md) §10; [`15`](./15-trust.md) §10; [`16`](./16-outreach.md) §10; [`18`](./18-proof.md) §10; [`10`](./10-shopify-app.md) §4.9, §4.14 |
| Requirements | — |
| Needs from the owner | The level 2 form saved for the staging app, so development stores return the fields (O7 b, O34) |

**Build:**
- On the staging app with development stores and synthetic customers only (SHP-055): which level 2 fields answer `null` plus an error before and after the form is saved; Shopify's customer locale; the default-address and shipping country under the address grant (14 §10).
- How Shopify reports a customer merge (topic, and what happens to the merged-away customer), which decides the merge-or-erase path of CUS-010.
- Consent: whether writing `PENDING` starts Shopify's own confirmation mail, and what `sourceLocation` contains (15 §10).
- Discount codes: the inputs of `discountCodeBasicCreate` for product and variant scope, customer context, usage limit and "not combinable"; the mutation that removes a code; Shopify's link that applies a code; whether `discounted_total_minor` includes order-level discounts (16 §10, 18 §10).
- The time from a `discount.code` outbox row to `done`, and how the send job learns it (16 §10).

**Done when:**
- `docs/spikes/shopify-customers.md` answers each item with the query used and the answer observed.
- 14, 15, 16 and 18 are changed where a fact differs, in the same pull request.

### WP-2.02 — Erasure tombstones in sync and import
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.53, WP-1.22 |
| Chapters | [`15`](./15-trust.md) §4.11; [`03`](./03-data-model.md) (`erasure_tombstones`, R36, R46); [`14`](./14-customers.md) §4.2 |
| Requirements | TRU-050 |
| Needs from the owner | — |

**Build:**
- Every sync and import mapper, the capture path and Shopify's consent intake asking `trust.isErased` (the tombstones of WP-1.53) before they create a person; a skipped write counted in the sync run without the identifier (TRU-050).
- Tombstones kept until purge, and from phase 3 until 30 days after Shopify confirmed its erasure (15 §4.11).

**Done when:**
- An erased Shopify customer delivered again by `customers/update` and by the reconcile is not re-created.
- An erasure with trigger `retention` writes no tombstone, so a later customer with the same address is synced.
- The shop's purge removes its tombstones.

### WP-2.03 — Spike: sending domains and deliverability
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.50, WP-1.42 |
| Chapters | [`17`](./17-messaging.md) §4.3, §4.4, §4.11, §10; [`40`](./40-infrastructure.md) §4.4 |
| Requirements | — |
| Needs from the owner | AhaSend's account and its written confirmation that mail data stays in the EU (O11, O28) |

**Build:**
- Item 2 of 17 §10: which DNS hosts common in Germany and Austria allow `NS` delegation of a subdomain, their name-server suffixes and record-name conventions, recorded in `dns-hosts.json`.
- Item 3 for the marketing route: the loopback test of MSG-011 on a delegated test subdomain with Lettermint's broadcast route and with AhaSend, or the fallback 17 names.
- The AhaSend part of item 5 (seat, certification, price) and its sandbox for the contract suite; its hosts for `infra/egress.yaml`.
- Items 6 and 7: each provider's standing at T-Online, GMX and WEB.DE and T-Online's wording on DKIM alignment; the `Feedback-ID` format Gmail expects, the values of `X-Auto-Response-Suppress` and an address for DMARC aggregate reports.

**Done when:**
- `docs/spikes/sending-domains.md` answers each item, and `dns-hosts.json` holds the verified hosts.
- 17 and `egress.yaml` are changed where a fact differs, in the same pull request.

### WP-2.04 — Pooled contributions
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.86, WP-1.82, WP-1.43 |
| Chapters | [`18`](./18-proof.md) §4.10; [`02`](./02-product.md) H3; [`41`](./41-privacy-security.md) §3.9 (SEC-051); [`04`](./04-api.md) §12 (`proof.metrics.snapshot`) |
| Requirements | PRF-030, PRF-031 |
| Needs from the owner | The pooling clause in each pilot's agreement (O16); the lawyer's L13 before `proof.pooling` is cleared (default off) |

**Build:**
- The month rows of `proof.metrics.snapshot` on day 4 written to `pooled_contributions` only under PRD-035 to PRD-039 and SEC-051, excluding development stores, test data and denominators below 30 (PRF-030).
- The opt-in refused unless the shop's accepted processing agreement contains the pooling clause (PRF-031).
- No pooled figure is shown in phase 2; benchmarks follow in phase 3.

**Done when:**
- Neither a development store's nor test data appear in `pooled_contributions`.
- A metric whose denominator is 29 is not written.
- The opt-in cannot be switched on for a shop whose accepted agreement lacks the clause.

### WP-2.05 — Invitations and enrolment
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-0.16, WP-1.48, WP-1.32 |
| Chapters | [`21`](./21-auth.md) §4.3, §4.5; [`04`](./04-api.md) §6 (`/app/settings/team`), §7; [`22`](./22-billing.md) §4.9 (seats) |
| Requirements | AUT-012, AUT-013, AUT-015, AUT-027 |
| Needs from the owner | Invited users without a Shopify account arrive in phase 2 (O31, default) |

**Build:**
- Accounts created only by an accepted invitation, operators only by the bootstrap command; no public sign-up (AUT-012).
- Invitations on `/settings/team` carrying a role not above the inviter's, expiring after 7 days and revocable; only an owner grants `owner` or `admin`; nobody changes their own role; a role other than `viewer` failing with `409 seat_limit_reached` while every seat is taken (AUT-027).
- `GET` and `POST /auth/invite/<token>`: invitation and e-mail-link tokens single-use, stored hashed and consumed only by the `POST` of a confirmation page (AUT-015).
- Enrolment of a passkey with user verification before a shop opens, TOTP for a browser without WebAuthn, and recovery codes (AUT-013).
- The invitation mail as a transactional design.

**Done when:**
- A scanner's `GET` on an invitation link consumes nothing; the `POST` consumes it once.
- An editor inviting an admin is refused, and an invitation beyond the seats fails with `409 seat_limit_reached`.
- An invited user reaches no shop before a passkey or TOTP is enrolled.

### WP-2.06 — Optional customer scopes and module activation
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.01, WP-1.43, WP-1.13 |
| Chapters | [`10`](./10-shopify-app.md) §4.2, §4.3; [`14`](./14-customers.md) §4.1; [`04`](./04-api.md) §6 (`/app/customers`), §15 |
| Requirements | SHP-008, CUS-021 |
| Needs from the owner | — |

**Build:**
- The phase 2 scopes of 10 §4.2 (`read_customers`, `write_customers`, `write_discounts`, `read_all_orders`) as optional scopes, requested only when a member activates the Customers module, so that an advisor-only shop grants none (SHP-008).
- The intent `activate` of `/app/customers`: it requires the accepted processing agreement (TRU-062) and the granted scopes, then starts `customers.import.run` once per shop (CUS-021); the chain's later steps arrive with WP-2.22 (prepares CUS-022).
- `app/scopes_update`: a declined or revoked optional scope leaves the module inactive, or pauses the jobs that need it, and names the missing grant on the screen and in Health.
- The feature flag `customers.module`, off for production shops until M2.1 closes.

**Done when:**
- An advisor-only development store's granted scopes contain no customer scope.
- Activation without an accepted agreement is refused; with a declined scope the module stays inactive and the screen names the scope.
- A second activation starts no second import run.

### WP-2.07 — The sending-domain wizard
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.03, WP-1.12, WP-1.59 |
| Chapters | [`17`](./17-messaging.md) §4.3, §4.4, §7; [`19`](./19-admin-app.md) §7.4 (`/settings/sending`); [`04`](./04-api.md) §6 (`/app/setup/outreach`, `/app/settings/sending`) |
| Requirements | MSG-008, MSG-009, MSG-013, MSG-014 |
| Needs from the owner | — |

**Build:**
- `sending_domains` and the wizard of 17 §4.4 in both modes, delegation and records, proposing a subdomain and never accepting the registrable domain itself (MSG-008).
- In mode delegation, a removed domain's zone is replaced by a parked zone kept in `parked_zones`; `mail.domain.delegation_check` reads the parent's `NS` records 7 days after the removal, then monthly, and deletes the parked zone only once the delegation is gone (17 §8, Dangling DNS).
- Every record shown targeting the platform's name servers or delegation zone, unless a provider's check demands a direct value (MSG-009).
- The detected DNS host named with its steps, and each record stated as missing, wrong (with the value found) or correct (MSG-013).
- The records mailed to another person, who sees them and their live state at `app.{{domain}}/setup/dns/<token>` without an account (MSG-014).
- `/settings/sending` sharing the wizard's state with `/setup/outreach`; the notification `mail.domain` 24 hours and 7 days after the records were shown.

**Done when:**
- Entering the registrable domain is refused, with the subdomain proposed instead.
- A fixture DNS answer with one wrong record shows that record wrong with the value found and the others correct.
- The forwarded page shows the live states without a session and changes nothing on `GET`.

### WP-2.08 — Sign-in, step-up, recovery and the standalone shell
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.05, WP-1.12 |
| Chapters | [`21`](./21-auth.md) §4.3, §4.5, §4.10; [`19`](./19-admin-app.md) §4.1, §7.2 (`/account`); [`04`](./04-api.md) §7 |
| Requirements | AUT-014, AUT-016..AUT-020, ADM-003, AUT-070 |
| Needs from the owner | — |

**Build:**
- Sign-in by passkey, or by an e-mail link followed by TOTP or a recovery code; after enrolment an e-mail link alone never opens a shop (AUT-014); the link-request form answering identically whether or not the address has an account (AUT-016).
- Every request with an own session re-reading the session row and the membership, so that a removal acts on the next request (AUT-017).
- A `sensitive` permission needing a strong proof no older than 12 hours, else `403 stepup_required` (AUT-018).
- A user who lost every factor reset only by an owner or admin of one of their shops (AUT-019); a security notice and an audit entry for every credential change (AUT-020).
- The standalone shell rendering navigation and account menu from `packages/ui/nav.ts` (ADM-003); `/account` with passkeys, second factor and sessions; the flag `auth.standalone_console`; journey E9.
- The address change on `/account` (`change_email` after step-up; the single-use 24-hour link `email_change` to the new address, consumed by the `POST` of `/auth/email-change/<token>`; the security notice to the old address; `auth.account.email_changed`; the same answer whether or not the address is in use), the same for operators on `/operators`, and `leave_shop` for invited accounts, refused to the last active owner with `409 last_owner` (AUT-070, 21 §4.3, §4.5).

**Done when:**
- Journey E9 passes: the link is single-use and the session is bound to the device.
- A removed member's next request is refused.
- A `sensitive` act 13 hours after the last strong proof answers `403 stepup_required`.
- An address change takes effect only after the link's `POST`, and the old address receives the security notice; the last active owner's `leave_shop` answers `409 last_owner`.

### WP-2.09 — Customer and order import and the sync handlers
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.06, WP-2.02, WP-1.58, WP-1.07, WP-1.09 |
| Chapters | [`14`](./14-customers.md) §4.1, §4.2, §5; [`10`](./10-shopify-app.md) §4.6, §4.7; [`15`](./15-trust.md) §4.8 |
| Requirements | CUS-003, CUS-006..CUS-009, CUS-023, TRU-033 |
| Needs from the owner | — |

**Build:**
- The mirror's mapper storing only the columns of 14 §5, never a phone, street, postal code, city, note or birthday (CUS-003); e-mail and names encrypted with the shop's key (O34 b) and stored only once the shop has held `customers.list` (CUS-006).
- `country_code` from the default address, else the latest valid order's shipping address, else the latest linked conversation's market, with `country_source` (CUS-007); `locale` from Shopify, else the latest linked conversation, else null (CUS-008).
- A withheld field (`null` plus an error without the level 2 grant) leaving the stored column unchanged and counted in `fields_withheld`, never a placeholder (CUS-009).
- The bulk steps `customers_import` and `orders_import` of 10 §4.6, over the full history where `read_all_orders` is granted; `customers.customer.sync` and `customers.order.sync` re-reading the resource, idempotent per id and `shopify_updated_at` (CUS-023), fed by hints and the nightly reconcile.
- Every consent value from Shopify through `trust.applyConsent` with Shopify's time, an unchanged value writing no ledger row (TRU-033); the evidence class of each imported subscriber recorded (prepares TRU-035).
- `email_hash` and `search_token_hashes` written with the row, for the search of WP-2.27.

**Done when:**
- A fixture customer with phone, street and birthday in Shopify leaves none of them in any table (column scan in the test).
- A shop that never held `customers.list` stores no e-mail address and no name.
- A replayed `customers/update` with the same `updated_at` changes nothing; a withheld field keeps its value and raises `fields_withheld`.
- An unchanged Shopify consent value on the second sync writes no `consent_events` row.

### WP-2.10 — Domain verification, loopback check and link-host certificates
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.07 |
| Chapters | [`17`](./17-messaging.md) §4.4, §4.5, §4.11; [`40`](./40-infrastructure.md) §4.3; [`04`](./04-api.md) §4 (`/internal/tls/allow`), §12 (`mail.domain.verify`) |
| Requirements | MSG-010, MSG-011, MSG-012, OPS-012 |
| Needs from the owner | — |

**Build:**
- `mail.domain.verify` running the record checks, both providers' checks (DKIM selectors `s1` and `s2`) and the loopback check; the domain `ready` only after all three passed (MSG-010).
- The loopback check failing unless DKIM passes with `d=` equal to the From domain, `h=` covers `From`, `Subject`, `Feedback-ID` and both unsubscribe headers, and the body arrives unchanged (MSG-011).
- A `ready` domain re-checked daily; three failed checks 10 minutes apart pausing the shop's marketing stream until a check passes (MSG-012).
- A merchant link host getting a certificate only when `GET /internal/tls/allow` on `edge` answers 200, which it does for a `link_hosts` row only (OPS-012).

**Done when:**
- A loopback mail arriving with a changed body keeps the domain out of `ready`, with the reason shown.
- On the fixture clock, three failed re-checks pause the marketing stream and one passing check resumes it.
- Caddy's ask for a host without a `link_hosts` row gets 404 and no certificate is issued.

### WP-2.11 — Sender identities, reply address and inbound forwarding
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.07, WP-1.32 |
| Chapters | [`17`](./17-messaging.md) §4.6, §4.13; [`04`](./04-api.md) §12 (`mail.inbound.forward`), §15 |
| Requirements | MSG-016, MSG-017, MSG-053 |
| Needs from the owner | — |

**Build:**
- `sender_identities` (display name, local part, reply address) resolved at send time; an invalid identity refusing the mail with `sender_identity_invalid`, never falling back to another sender (MSG-016).
- The reply address confirmed by a `POST` from `app.{{domain}}/setup/reply/<token>`, mailed to it, before a marketing mail uses it (MSG-017).
- Mail addressed to a sending domain forwarded by `mail.inbound.forward` to the identity's reply address, at most 50 a day per shop, the raw payload in `webhook_inbox` nulled once the provider accepts the forward and the row kept 30 days against duplicates (MSG-053, 17 §4.13); the operations flag `mail.inbound_forward`.

**Done when:**
- A scanner's `GET` on the confirmation link leaves the address unconfirmed; the `POST` confirms it.
- A message whose identity became invalid after approval is refused with `sender_identity_invalid`.
- An inbound fixture message reaches the reply address, and its `webhook_inbox` row holds no payload once the forward is accepted; a repeated delivery is not forwarded twice.

### WP-2.12 — Shop measurements
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.09 |
| Chapters | [`14`](./14-customers.md) §4.4, §4.5, §4.12; [`03`](./03-data-model.md) (`shop_measurements`) |
| Requirements | CUS-027, CUS-028, CUS-029 |
| Needs from the owner | Value tiers 10/30/60 by net spend over 24 months (O34 c, default) |

**Build:**
- `shop_measurements` and `customers.measurements.compute` after the first import and weekly, writing every key of 14 §4.4 with sample size, minimum base, source and version (CUS-027).
- Each key a pure function in `packages/core` with a fixture test; below its minimum base the sample's result kept only in `measured_value` and the listed fallback served as `value` (CUS-028).
- Value-tier bounds and lifecycle bounds (14 §4.5) changing only in this weekly run, so another customer's order cannot move a customer's tier (CUS-029).
- Valid orders only, net amounts per order as 14 §4.12 derives them, development stores and test orders excluded.

**Done when:**
- Each key's fixture test reproduces its golden value, and a base one below the minimum serves the fallback with `measured_value` kept.
- An order recorded between two weekly runs changes no tier bound.

### WP-2.13 — Objections, `trust.mayPersonalise` and the impact-assessment attestation
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.09, WP-1.31, WP-1.53 |
| Chapters | [`15`](./15-trust.md) §4.7, §4.9, §4.15; [`14`](./14-customers.md) §4.8; [`41`](./41-privacy-security.md) §4.12 |
| Requirements | TRU-037, TRU-038, TRU-039, TRU-068, CUS-047 |
| Needs from the owner | L21: whether one consent with `personalisation` covers mail content, memory and person-level measurement (O6; default as 15 §4.4) |

**Build:**
- `trust.recordObjection` for `marketing` and `profiling`, from `/d/<token>`, the customer page and the data-request flow; an unsubscribe or marketing objection ending every marketing use of the person's profile (TRU-037).
- A profiling objection setting `customers.profiling_objected_at`, deleting AI and need profiles through `customers.dropProfile` in the caller's transaction, stopping advisor memory and keeping the person out of every play and campaign (TRU-038, CUS-047).
- `trust.mayPersonalise({ customerId, use })` with the uses `advice`, `profile` and `measure` of 15 §4.9: false after an objection, unsubscribe, suppression or erasure, true only under a consent text with `personalisation` unless the policy records another basis (TRU-039).
- The attestation `dpia`: profiles and advisor memory stay off where the jurisdiction policy requires an impact assessment, until an owner attests one (TRU-068).

**Done when:**
- After a profiling objection the profile rows are gone in the same transaction and `mayPersonalise` answers false for every use.
- In a policy that requires an assessment, profiles are not generated before the `dpia` attestation.
- A unit test per case of 15 §4.9 proves the answers of `mayPersonalise`.

### WP-2.14 — Merges and duplicates
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.09, WP-2.01, WP-1.53 |
| Chapters | [`14`](./14-customers.md) §4.10; [`15`](./15-trust.md) §4.2 (merge), §4.11; [`19`](./19-admin-app.md) §7.2 (`/customers/merges`) |
| Requirements | CUS-010, CUS-056..CUS-059 |
| Needs from the owner | — |

**Build:**
- The merge plan in `packages/core`, giving every column that references `customers(id)` its treatment, and a CI check that fails on a column the plan does not list (CUS-057).
- `customers.merge` in one transaction with chapter 15's consent merge, audited as `customers.merged`, marking the survivor's facts and profile for recomputation (CUS-058).
- A lead and a Shopify customer with the same `email_hash` merged automatically only when the lead's address is confirmed or it holds only consent records (CUS-056); other pairs as `merge_candidates` on `/customers/merges` (Dubletten) with „Zusammenführen“ and „Getrennt lassen“, a pair kept apart never proposed again for the same reason (CUS-059).
- A customer missing in Shopify merged when Shopify reports its orders under another existing customer, else handed to `trust.erasePerson` with trigger `shopify`, as the spike found Shopify reports merges (CUS-010).

**Done when:**
- A migration adding a column that references `customers(id)` without a plan entry fails CI.
- A merge leaves one survivor with both consent histories, one `customers.merged` audit row and dirty facts.
- A pair kept apart is not proposed again by the next candidate run.

### WP-2.15 — Shopify consent write-back and evidence import
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.09, WP-2.01, WP-1.01, WP-1.31 |
| Chapters | [`15`](./15-trust.md) §4.5, §4.7, §4.8; [`10`](./10-shopify-app.md) §4.9; [`20`](./20-onboarding.md) §4.11 (O1) |
| Requirements | TRU-034, TRU-035, TRU-036, SHP-042 |
| Needs from the owner | — |

**Build:**
- The outbox kinds `customer.consent` and `customer.ensure` of 10 §4.9: only `subscribed` (with level and time) and `unsubscribed` written back, and a Shopify value that loses against a newer local one pushed back (TRU-034).
- A push that creates an object reading first whether it exists (SHP-042), used by `customer.ensure` here and by `discount.code` in WP-2.41.
- Evidence import (15 §4.8): imported consent counts as double-opt-in proof only where the policy accepts its evidence class (`doi_proven`, `single`, `unknown`) and an `evidence_import` attestation names the form text in use (TRU-035).
- Gate 4 refusing a subscriber without accepted evidence any marketing mail and any mail asking for consent (TRU-036).
- Counts per evidence class and country, read by step O1 of the outreach wizard.

**Done when:**
- A local withdrawal newer than Shopify's `subscribed` is pushed back as `unsubscribed`; an equal value writes no outbox row.
- A `customer.ensure` retried after a timed-out create finds the customer and creates no second one.
- A `single` subscriber under a policy accepting only `doi_proven` fails gate 4 with its code.

### WP-2.16 — Marketing stream: headers, AI marker, freshness and the fair queue
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.10, WP-2.11, WP-1.10, WP-1.32 |
| Chapters | [`17`](./17-messaging.md) §4.1, §4.5, §4.7, §4.12; [`41`](./41-privacy-security.md) §4.13, §4.15; [`15`](./15-trust.md) §4.10 (`/u/`); [`04`](./04-api.md) §4 |
| Requirements | MSG-005, MSG-021, MSG-039, MSG-043 |
| Needs from the owner | — |

**Build:**
- The `marketing` stream of 17 §4.1 on Lettermint's broadcast route, one project per shop, leaving only from the shop's own sending domain in state `ready`; no shared marketing domain exists (MSG-005).
- Every marketing mail with `List-Unsubscribe` (one HTTPS URL), `List-Unsubscribe-Post: List-Unsubscribe=One-Click`, `Feedback-ID` and a visible unsubscribe link, else refused with `mail_header_missing` (MSG-021); `/u/<token>` on the link host with its page `POST` and the one-click `POST` applying `unsubscribed` at once, operable by keyboard alone and free of axe violations in both languages; WP-2.42 adds it to the link-page check.
- The marker of 41 §4.13 on every model-drafted mail, edited or not (`assisted; reviewed=human`), in the DKIM-signed header and in the HTML part, on the renderer of WP-1.10, which already marks the phase 1 case `conversation_summary`.
- `mail.deliver` refusing a marketing message whose gate check is older than 60 seconds (`gate_stale`) or whose content hash differs from the approved one (`mail_content_changed`) (MSG-039).
- The marketing queue fair across shops: no shop sends twice in a row while another shop's message waits (MSG-043).

**Done when:**
- A rendered marketing mail without the visible unsubscribe link is refused with `mail_header_missing`.
- A one-click `POST` ends the consent with one `consent_events` row and sends no confirmation mail.
- Two shops with 100 queued messages each alternate on the queue.
- A message changed after approval is refused with `mail_content_changed`.

### WP-2.17 — Customer facts, lifecycle stages and value tiers
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.12, WP-2.13 |
| Chapters | [`14`](./14-customers.md) §4.3, §4.5, §4.12; [`22`](./22-billing.md) §4.9 |
| Requirements | CUS-020, CUS-024, CUS-025, CUS-026, CUS-030, CUS-031 |
| Needs from the owner | — |

**Build:**
- `customer_facts` with every fact of 14 §4.3, each computed by a pure function in `packages/core/customer-facts` with a fixture test (CUS-026).
- `customers.facts_dirty_at` set in the same transaction by every write that changes a fact's input (CUS-024).
- `customers.facts.compute` nightly after the reconcile: dirty customers first, then every customer with facts older than 20 hours, in batches of 500 (CUS-025).
- `lifecycle_stage` and `value_tier` recomputed in each run, each change emitting `customers.customer.changed` with the changed field names (CUS-030); `in_profile_limit` for the most recently active customers up to the plan's `customer_profiles` limit (CUS-031).
- Every money figure labelled gross or net, net derived per order (CUS-020).
- For a customer with `profiling_objected_at`, `lifecycle_stage`, `value_tier` and `next_reorder_on` set to null and never derived, while the plain order aggregates stay; prepares CUS-063.

**Done when:**
- A refund recorded in the ledger marks the customer dirty in the same transaction and changes its net spend in the next run.
- A fixture customer with a profiling objection keeps order count and sums and has no stage, tier or reorder date after the run.
- A run over 1,200 fixture customers takes the dirty ones first, in batches of 500.
- A tier change emits `customers.customer.changed` once, naming `value_tier`.

### WP-2.18 — Widget for phase 2: nudges, consent card and mail-link reference
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.13, WP-1.65, WP-1.73 |
| Chapters | [`12`](./12-widget.md) §4.8, §5.2, §6.1, §7.2; [`15`](./15-trust.md) §4.4; [`04`](./04-api.md) §2 (`POST /v1/widget/consent`), I1 |
| Requirements | WGT-039 |
| Needs from the owner | — |

**Build:**
- The nudge: one line above the launcher after `delay_s` (25) on a product or collection page, at most once per page view, about the page and never about behaviour, asking for no address, with a storable dismissal (WGT-039); setting `widget.nudge`, flag `widget.nudges`.
- The consent card that `trust.consentCardDue` offers to a signed-in customer at proof level 2 who is `not_subscribed` and unsuppressed, with „Ja“ and „Nein“ of equal weight and no address field; `POST /v1/widget/consent` with `answer` applied through `trust.applyConsent`; the interval `trust.consent_card.interval_days` (90).
- The mail-link reference: `advisor_ref` taken from a deep link, kept in `adv.ref` only under the analytics signal and otherwise in memory, sent once as `ref` with the next turn.
- Visual and axe checks of the new components in both languages and colour schemes.

**Done when:**
- A nudge dismissed on a product page does not return after a reload and never shows twice in one page view.
- A card answer „Ja“ creates one `consent_events` row with the served text, and the card is not offered again within the interval.
- Without the analytics signal `adv.ref` is never written to storage (storage-key assertion of journey E3).

### WP-2.19 — Warm-up, pause rules and the AhaSend adapter
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.16, WP-2.03 |
| Chapters | [`17`](./17-messaging.md) §4.1, §4.2, §4.11; [`42`](./42-quality.md) §4.5 |
| Requirements | MSG-003, MSG-050, MSG-051, MSG-052, SHP-059 |
| Needs from the owner | AhaSend's written EU confirmation (O28) before its adapter is switched on |

**Build:**
- The adapter `ahasend` (domain type `marketing`, DKIM selector `s2`) passing the mail port's contract suite before the first marketing mail (MSG-003); the per-shop switch to it set by an operator, never automatically.
- The warm-up stages of 17 §4.11 per new sending domain, recipients with a purchase or opt-in in the last 90 days first in stages 1 and 2; a message above the day's cap held, never dropped (MSG-050).
- The pause rules counting events per shop over rolling 30 days in `mail.reputation.evaluate`, never pausing the transactional stream (MSG-051).
- A pause lifted only by a person holding `mail.sending.manage` or an operator, resuming at half the last cap, audited (MSG-052); stage and pauses on `/settings/sending`.
- The operator's pause (`impose_sending_pause`: reason `operator` with the case reference, lifted only by an `operator_admin`, MSG-052) and the shop suspension (`suspend_shop`, `reinstate_shop`; status `suspended` running only the jobs 04 §12.1 names, the widget on `handover_only`, the owners told by the notification `platform.restriction` with its banner; SHP-059, 10 §5).

**Done when:**
- Both marketing adapters pass the same contract suite against their fakes in CI and against the sandboxes nightly.
- On the fixture clock a new domain's 21st mail of day one is held and leaves on day two.
- Two complaints at 0.1 % of delivered pause marketing, while a transactional mail of the same shop still leaves.
- A suspended fixture shop skips its reconcile and answers the bootstrap with `handover_only` while a data request is answered and an export is built; a member cannot lift an operator's pause.

### WP-2.20 — Redirect links, click counting and mail tokens
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.16, WP-1.38, WP-1.42 |
| Chapters | [`17`](./17-messaging.md) §4.9; [`18`](./18-proof.md) §4.1; [`04`](./04-api.md) §4 (`/r/<token>`) |
| Requirements | MSG-030, MSG-031, MSG-033, PRF-005 |
| Needs from the owner | — |

**Build:**
- `links` rows for every rendered marketing link and `/r/<token>` redirecting only to the row's target; a target host outside the shop's allow-list failing the render with `link_target_not_allowed` (MSG-030).
- A click stored per recipient only when the gate result carries `click_measurement = 'person'`, otherwise a counter shared by all recipients; only at `person` does rendering add `attributes[_adv_link]=<token>` to cart-link targets and `advisor_ref=<token>` to other storefront targets (MSG-031).
- Mail tokens (kind `mail` of 18 §4.1) minted only for messages at `person` (PRF-005).
- `HEAD` requests and requests matched by the scanner rules redirected but not counted (MSG-033).

**Done when:**
- A link to a host outside the allow-list fails the render with `link_target_not_allowed`.
- A message at `shared` carries neither `_adv_link` nor `advisor_ref`, and its clicks raise only the shared counter.
- A `HEAD` request and a known scanner's `GET` are redirected without a count.

### WP-2.21 — Marketing gates and frequency caps
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.15, WP-2.13, WP-1.18 |
| Chapters | [`15`](./15-trust.md) §4.5; [`16`](./16-outreach.md) §4.10; [`17`](./17-messaging.md) §4.9 |
| Requirements | TRU-032, OUT-041, OUT-042 |
| Needs from the owner | At most one personal mail per person in 7 days and three in 30 days (O26, default) |

**Build:**
- The gate chain of 15 §4.5 for marketing at the stages `audience`, `approval` and `send`, with the evidence gate of WP-2.15 and the objection and personalisation answers of WP-2.13; refusals marked temporary or permanent as 16 §4.3 uses them.
- `click_measurement` in the gate result: `person` only when the confirmed consent text includes `personalisation`, else `shared` (TRU-032).
- The frequency count over every non-test marketing message that is `queued`, `sending`, `uncertain` or accepted, across plays, campaigns and manual mails (OUT-041), against `outreach.frequency.min_gap_days` (7) and `outreach.frequency.max_per_30_days` (3).
- A cap value of `0` switching that cap off and never blocking every send (OUT-042).

**Done when:**
- A unit test per gate and stage proves the order and the first refusal returned.
- A customer with a `sending` play mail is refused a manual mail by the frequency gate.
- `min_gap_days = 0` lets a second mail pass the gap rule while the 30-day cap still counts.

### WP-2.22 — Customer X-ray
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.17 |
| Chapters | [`14`](./14-customers.md) §4.1, §4.6; [`16`](./16-outreach.md) §4.2 (`high_value_quiet`); [`19`](./19-admin-app.md) §4.7, §7.2; [`04`](./04-api.md) §6, §12 |
| Requirements | CUS-022, CUS-032..CUS-037 |
| Needs from the owner | — |

**Build:**
- `customers.xray.compute` with the 17 figures of 14 §4.6 from ledger, measurements and facts, on every plan without a feature key (CUS-032); the `high_value_quiet` rule of 16 §4.2 as a pure function in `packages/core`, used by figure 12 now and by its play in phase 3.
- Period and sample size per figure, „Noch zu wenig Daten“ with the count below the minimum base, and basis `last_60_days` naming the missing `read_all_orders` (CUS-033, CUS-034).
- On a plan without `customers.list`, the links from figures 10 to 12 to named customers replaced by a plan hint (CUS-035).
- Recomputation after each weekly measurements run and on request at most once per 24 hours (`xray_recently_computed`, CUS-036); immutable `xray_reports` rows and a PDF without name, address or order number (CUS-037).
- `customers.import.run` complete: customers, orders, measurements, first facts, X-ray, in this order, ending with `customers.xray.ready` (CUS-022); `/customers/xray` and the notification `customers.xray`.

**Done when:**
- Fixture shop A's X-ray matches its golden figures; without `read_all_orders` it shows basis `last_60_days` with the figures 14 §4.6 marks.
- A second request within 24 hours answers `xray_recently_computed`.
- Text extracted from a stored report's PDF contains no name, address or order number.

### WP-2.23 — AI profiles
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.13, WP-2.17, WP-1.04, WP-0.06 |
| Chapters | [`14`](./14-customers.md) §4.8; [`41`](./41-privacy-security.md) §3.5 (SEC-028), §4.2; [`11`](./11-advisor.md) §4.2, §4.11 |
| Requirements | CUS-043..CUS-046 |
| Needs from the owner | — |

**Build:**
- `customer_profiles` and `customers.profile.generate` through `ai.object` at call site `customers.profile` (role `helper`, budget `backoffice`), only for eligible customers: `customers.list`, `in_profile_limit`, `mayPersonalise` with use `profile`, and a valid order or linked conversation (CUS-043; prepares BIL-045).
- The profile input built only from the allowed inputs of 14 §4.8, with a fixture test proving that no excluded datum reaches the model fake (CUS-044).
- The profile check of SEC-028: code rejects a summary holding an address, URL, five-digit run, currency amount, the customer's name or a term of the special-category word list, retries once, then marks the profile `failed` (CUS-045). This completes SEC-028, whose pack check WP-0.06 built (PG6).
- Regeneration only after the input hash changed, at most once per customer per day and `customers.profiles.nightly_max` times per shop per night (CUS-046).

**Done when:**
- The fixture test of CUS-044 fails when an excluded field is added to the input builder.
- A model fake returning the customer's name in the summary causes one retry and then `failed`.
- An unchanged input hash causes no model call in the nightly run.

### WP-2.24 — Advisor memory for proven customers
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.13, WP-2.17, WP-1.33, WP-1.22 |
| Chapters | [`11`](./11-advisor.md) §4.5 (tool 12), §4.9; [`14`](./14-customers.md) §4.7; [`21`](./21-auth.md) §4.6 |
| Requirements | ADV-060, ADV-061, ADV-062, CUS-048 |
| Needs from the owner | — |

**Build:**
- `recall_customer_context` offered only when `resolveShopperProof` returns level 2 or higher in this turn, `advisor.memory.enabled` is true, the plan holds `advisor.memory` and `trust.mayPersonalise` allows it (ADV-060); the tool gone from the next turn after a withdrawal or objection.
- `customers.getAdvisorMemory` returning only the fields of 11 §4.9, read fresh on every call, and nothing for an erased, merged-away or objecting person (ADV-061, CUS-048).
- A stored personal-data tool result replayed only while the turn's proof level meets the tool's minimum, else as `{"withheld":true}` (ADV-062).
- The setting `advisor.memory.enabled` subject to the `dpia` rule of WP-2.13; the flag `advisor.memory`; evaluation cases for the tool offered, withheld and withdrawn.

**Done when:**
- A level 1 visitor's turn offers no `recall_customer_context`; a level 2 visitor's turn does.
- A conversation replayed after its link ended shows `{"withheld":true}` in place of the stored result.
- After an objection the next turn has no memory tool and `getAdvisorMemory` returns nothing.

### WP-2.25 — Plays as data, shop plays and their activation
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.17, WP-2.11, WP-1.13, WP-1.31 |
| Chapters | [`16`](./16-outreach.md) §4.1–§4.3, §5; [`02`](./02-product.md) §4.3; [`22`](./22-billing.md) §4.3; [`19`](./19-admin-app.md) §7.2 (`/desk/plays`) |
| Requirements | OUT-001, OUT-003, OUT-061, PRD-007, PRD-008, BIL-044 |
| Needs from the owner | Control share 20 % per play (O26, default) |

**Build:**
- `plays` holding exactly the eight keys of 02 §4.3 with kind and phase, each `definition` passing the `PlayDefinition` schema of 16 §4.1 in CI and on load (OUT-001, PRD-007).
- `shop_plays` with parameters, control share, offer and `default_assignee`, changed only through `outreach.plays.configure`.
- Activation failing with `play_not_available` before the play's phase (PRD-008), else with `play_not_ready` naming the first missing precondition of 16 §4.3: entitlement, `outreach_master` approval, sending domain `ready`, first facts run, `write_discounts` for an offer above 0 % (OUT-003).
- No play switched on while the default sender identity has no confirmed reply address (OUT-061).
- Switching on a play beyond the plan's limit failing with `allowance_reached` (BIL-044); the keys `desk.enabled` and `desk.play.*` of 04 §16.
- `/desk/plays` (Anlässe): state, thresholds with their source, control share; switch and edit.

**Done when:**
- A definition missing a required field fails the schema test in CI.
- Switching on `welcome` in phase 2 fails with `play_not_available`; `accessory_gap` without a confirmed reply address fails with `play_not_ready` naming `sending`.
- Switching on one play more than the plan allows fails with `allowance_reached`.

### WP-2.26 — Step 2 of the set-up wizard: the X-ray
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.22, WP-1.59, WP-1.68 |
| Chapters | [`20`](./20-onboarding.md) §4.5; [`14`](./14-customers.md) §4.1 |
| Requirements | ONB-022, ONB-023 |
| Needs from the owner | — |

**Build:**
- Screen 2.1 with „Kundenanalyse starten“ calling the `activate` intent only after the agreement; declined scopes leave the step `skipped` and later steps usable (ONB-022).
- Import progress from `sync_runs`, and the X-ray rendered inside the wizard on `customers.xray.ready`, with the 60-day notice when `read_all_orders` is missing (ONB-023).
- After a decline the Home checklist keeps „Kundenanalyse starten“ (20 §4.5).

**Done when:**
- Journey E2 passes with step 2 done and with step 2 skipped.
- A development store without `read_all_orders` sees the 60-day notice beside its X-ray.

### WP-2.27 — Customer list, search and detail
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.09, WP-2.17, WP-2.13, WP-2.23, WP-1.12, WP-1.24 |
| Chapters | [`14`](./14-customers.md) §4.2, §4.3, §4.8, §7; [`19`](./19-admin-app.md) §4.6, §7.2; [`04`](./04-api.md) §6 (`/app/customers`, `/app/customers/:id`) |
| Requirements | CUS-038..CUS-042, CUS-063, ADM-029 |
| Needs from the owner | Search by whole words and prefixes only, no sorting by name (O34 b, default) |

**Build:**
- `/customers` with search over `email_hash`, `search_token_hashes`, the order name and the Shopify customer id, never scanning decrypted data (CUS-038); cursor paging of 50 rows and only the sort keys of 14 §7.1 (CUS-039); the entitlement `customers.list`.
- `/customers/:id` with one timeline of orders, refunds, conversations, mails, consent events, links and merges, newest first, 50 entries per page (CUS-040); record opt-out, export and erase through chapter 15's functions.
- Contact data decrypted only in loaders and exports of principals holding `customers.contact.view`, and masked in the loader for everyone else (CUS-041, ADM-029).
- An erased person showing only the tombstone page; a merged-away id redirecting to the survivor (CUS-042).
- The profile summary of WP-2.23 on `/customers/:id` only while `mayPersonalise` with use `profile` holds; after a profiling objection the page shows „Widerspruch gegen Profilbildung“ / "Objection to profiling" and no stage, tier or reorder date, which the facts run of WP-2.17 leaves null (CUS-063).
- The screens in German and English, both colour schemes, with axe and keyboard checks.

**Done when:**
- A whole word of a name, an order name and a Shopify id each find the customer, and a test proves the search path decrypts nothing.
- A `viewer` without `customers.contact.view` receives masked addresses in the loader's data, not only on screen.
- An erased customer's id shows the tombstone page; a merged-away id redirects to the survivor.
- After a profiling objection and the next facts run, the page shows the objection label and no stage, tier or reorder date, while order count and sums stay.

### WP-2.28 — Signal rules and hourly detection
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.25, WP-2.21, WP-2.23 |
| Chapters | [`16`](./16-outreach.md) §4.2, §4.3, §5; [`02`](./02-product.md) §4.3; [`14`](./14-customers.md) §4.4; [`22`](./22-billing.md) §4.9 |
| Requirements | OUT-002, OUT-004, OUT-005, OUT-006, OUT-008, PRD-009, PRD-010, PRD-011, PRD-033, BIL-045 |
| Needs from the owner | — |

**Build:**
- The rules of `consultation_followup`, `accessory_gap` and `second_purchase` (16 §4.2) as pure functions in `packages/core` over facts, parameters and an injected time (OUT-002); every threshold from `shop_measurements` or a `shop_plays` parameter (PRD-009), the pack default below a measurement's minimum base and said so on the item (PRD-010).
- `signals` with one row per episode whose `episode_key` names the order, conversation or product (PRD-011), and `evidence` naming each threshold's source: `measured` with its base, `pack_default` or `param` (OUT-008).
- `outreach.signals.detect` per shop every 60 minutes and after each facts run, plus the event-driven runs and „Jetzt prüfen“ of 16 §4.3; a repeated run creates no second row (OUT-004).
- At stage `audience`, a permanent refusal setting `blocked` with the gate's code and no item, draft or model call (OUT-005); a temporary one leaving the row `detected` until it passes or `window_closed` (OUT-006); every run carrying `signals.outcome`, held out, blocked and skipped runs included (PRD-033).
- The prefilter skipping customers whose `in_profile_limit` is false, so that above the profile limit detection and profiles cover the most recently active customers, while sync, X-ray, consent, erasure and export cover all (BIL-045).

**Done when:**
- Each rule's fixture test passes on the boundary days with the injected clock.
- Two detection runs over the same facts leave one `signals` row per episode.
- A suppressed customer's signal becomes `blocked` with the gate's code, and no `ai_calls` row exists for it.
- A shop above its profile limit gets signals and profiles only for customers within the limit.

### WP-2.29 — Control share draws
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.28 |
| Chapters | [`16`](./16-outreach.md) §4.13; [`18`](./18-proof.md) §4.6 |
| Requirements | OUT-052, OUT-053, OUT-054 |
| Needs from the owner | — |

**Build:**
- The draw after the gate chain passed and before any model call, by a keyed hash of scope and customer with `shops.holdout_salt` (OUT-052).
- Assignments stored and reused for the same customer and scope; a changed share applying to unassigned customers only (OUT-053).
- A held-out run setting `held_out` and creating no Desk item, draft, mail, usage count or push to another tool (OUT-054).

**Done when:**
- Over 10,000 fixture customers the held-out share lies within the binomial bound of the configured 20 %.
- Changing the share from 20 % to 10 % leaves every existing assignment unchanged.
- A held-out run leaves no row in `desk_items`, the drafts, `usage_events` or the outbox.

### WP-2.30 — Shopify review gate 2: access requests
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.22, WP-2.27, WP-1.97 |
| Chapters | [`10`](./10-shopify-app.md) §4.14; [`41`](./41-privacy-security.md) §4.7, §4.19 |
| Requirements | — |
| Needs from the owner | The access requests filed once gate 1 is granted (O7 b, O34) |

**Build:**
- The gate 2 checklist of 10 §4.14 as `docs/qa/shopify-gate-2.md`, every line with evidence.
- A reason per level 2 field: name, e-mail, and the address field kept only as country code for the served-country gate (CUS-007, B15); no phone (O34).
- Level 2's seven written requirements evidenced from the measures of 41 §4.7 (encrypted backups, separate test and production data, the access log among them).
- `read_all_orders` with its demonstrated need: the X-ray on `review-demo` with and without the grant.

**Done when:**
- The requests are filed with the evidence linked in `docs/qa/shopify-gate-2.md`.
- Shopify's approval is recorded there, and a production shop returns the approved fields.

### WP-2.31 — Desk items and their states
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.29 |
| Chapters | [`16`](./16-outreach.md) §4.4, §5; [`04`](./04-api.md) §12 (`outreach.desk.sweep`) |
| Requirements | OUT-007, OUT-009, OUT-010, OUT-011 |
| Needs from the owner | — |

**Build:**
- `desk_items` of the kinds `play_mail` and `manual_mail` (16 §4.4), a person holding at most one play or campaign item in `open`, `snoozed` or `scheduled`, enforced by a partial unique index (OUT-007).
- A candidate passing gates and draw creating its item, setting the outcome `proposed` and enqueuing `outreach.draft.generate` in one transaction (OUT-009).
- The transitions of 16 §4.4 as a pure state machine, any other request answering `409 already_decided` (OUT-010).
- `outreach.desk.sweep` every 10 minutes: due snoozes reopened, items past `expires_at` expired, items whose reason is gone resolved; no read path writes (OUT-011).
- Priority, the groups Now, This week and Later, and assignment as 16 §4.4 defines them.

**Done when:**
- A unit test covers every allowed transition and refuses every other with `already_decided`.
- A second play item for a person with an open item is refused by the index.
- An order placed after detection resolves the open item at the next sweep.

### WP-2.32 — Experiments: launcher test, standing holdout and expected time
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.29, WP-1.82, WP-1.79, WP-1.73 |
| Chapters | [`18`](./18-proof.md) §4.6–§4.8; [`12`](./12-widget.md) §4.9, §5.2 (`adv.x`); [`19`](./19-admin-app.md) §4.7, §7.2 (`/proof/tests`); [`04`](./04-api.md) §12 |
| Requirements | PRF-020..PRF-026 |
| Needs from the owner | The standing holdout off by default and offered at 5 % or 10 % (O38 c, default) |

**Build:**
- The statistics of 18 §4.7 in `packages/core` with its golden values: each unit counted in the arm it was assigned to (PRF-020), and a verdict other than `collecting` only with the minimum counts and the critical value for its look (PRF-021).
- The expected time to a verdict from the shop's own traffic, shown before a test starts (PRF-022).
- The launcher experiment: a browser joins only under the analytics signal, its arm stored only in `adv.x` and served as the bootstrap field `experiment` (PRF-023); one running launcher test per shop (PRF-026); share, duration and outcome fixed, a change ending the test as `inconclusive` (PRF-024).
- The standing holdout, off by default, offered at 5 or 10 % and paused while a time-boxed test runs (PRF-025).
- `proof.experiment.evaluate`, `/proof/tests` and `/proof/tests/:id`, and the notification `proof.test`.

**Done when:**
- The golden values of 18 §4.7 pass, a look below the minimum counts answering `collecting`.
- Without the analytics signal no `adv.x` is written and the browser joins no arm.
- Changing the share of a running test ends it `inconclusive`, and a second launcher test cannot start.

### WP-2.33 — Draft generation
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.31, WP-1.04, WP-1.30, WP-1.39 |
| Chapters | [`16`](./16-outreach.md) §4.5; [`14`](./14-customers.md) §4.7; [`13`](./13-brain.md) §4.4 (`catalog.getSellable`); [`11`](./11-advisor.md) §4.2, §4.14; [`22`](./22-billing.md) §4.5 |
| Requirements | OUT-014..OUT-020, BIL-023, CUS-049 |
| Needs from the owner | — |

**Build:**
- `outreach.draft.generate` through `ai.call` with role `writer`, call site `outreach.draft`, the strict JSON schema of 16 §4.5 and a 60-second timeout; a failing answer retried once, then the draft `failed` (OUT-015).
- The writer prompt holding only the inputs of 16 §4.5 and never a name, address, phone number, order number, amount or Shopify id (OUT-014), with `customers.getWriterContext` returning no name, contact datum, amount, order number, value tier or consent state (CUS-049).
- Greeting, product cards from `catalog.getSellable`, prices, offer, button, signature and legal footer as blocks that code fills and no edit changes (OUT-016); a regeneration keeping the stored products and offer unless the member changed them (OUT-017), at most 5 per item (OUT-018).
- No draft once open drafts plus mails sent in the period reach the AI-mail allowance (OUT-019); with the allowance spent no draft, approval or send of an AI-generated mail, while a mail a person wrote alone stays possible (BIL-023).
- Each draft storing the model call id, prompt version, Brain version and a hash of its inputs (OUT-020); writer cases in the evaluation sets, as G2 asks (see the gaps).

**Done when:**
- The prompt fixture test fails when a name, an order number or an amount enters the prompt.
- A writer fake returning invalid JSON twice leaves the draft `failed` after exactly two calls.
- With the allowance spent no model call is made, and a hand-written manual mail can still be approved.
- The sixth regeneration of one item is refused with `regenerate_limit`.

### WP-2.34 — Checks and fixes
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.33 |
| Chapters | [`16`](./16-outreach.md) §4.6, §10; [`13`](./13-brain.md) §4.4; [`11`](./11-advisor.md) §4.10 |
| Requirements | OUT-021..OUT-024, BRN-014 |
| Needs from the owner | The lawyer's L10 and L12 (O6), or their defaults recorded |

**Build:**
- `evaluateChecks` as one pure function in `packages/core` with the thirteen checks of 16 §4.6, used for the screen, at approval and at send (OUT-021); each check returning `ok`, `hint` or `blocked`, a message key with values and at most one fix (OUT-022).
- Checks older than 15 minutes recomputed before a draft is shown or approved (OUT-023).
- Each fix one idempotent server action that changes the draft, raises its version and re-runs every check (OUT-024).
- A price or availability used in a mail only while the catalog's freshness is `fresh` (BRN-014), read by the checks `price` and `availability`.
- The `moderation` check once per draft version (call site `outreach.moderate`); the stop-word language test measured on 200 drafts per language, as 16 §10 asks.

**Done when:**
- One fixture draft per check and verdict reproduces the table of 16 §4.6.
- Applying the same fix twice yields one new version.
- A draft over a stale catalog is `blocked` by `price` and cannot be approved.

### WP-2.35 — Desk screens: list, review and composer
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.34, WP-1.12, WP-1.47 |
| Chapters | [`16`](./16-outreach.md) §4.7, §4.8, §7; [`19`](./19-admin-app.md) §7.2, §7.3; [`04`](./04-api.md) §6 (`/app/desk*`) |
| Requirements | OUT-012, OUT-013, OUT-029 |
| Needs from the owner | — |

**Build:**
- `/desk` (Eingang) with the groups, filters, „Jetzt prüfen“ and assignment; `/desk/review` (Prüfen) with reason, checks and the review actions; `/desk/compose` for one manual mail to one customer, opened from `/customers/:id`.
- The item's reason rendered from `reason_key` and `evidence` by a catalog template, never written by a model (OUT-012).
- Opening an item for review locking it for that member for 2 minutes, renewed while it stays open (OUT-013).
- `review_ms` stored with every approval as 16 §4.8 defines it (OUT-029).
- The draft preview with inert links (ADM-018); German and English, both colour schemes; axe and keyboard-only checks.

**Done when:**
- A second member opening a locked item sees who holds it and cannot approve until the lock lapses.
- `review_ms` of a fixture approval equals the definition of 16 §4.8 on the fixture clock.
- axe reports no violation on the three screens in either colour scheme.

### WP-2.36 — Approval and scheduling
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.35, WP-2.21 |
| Chapters | [`16`](./16-outreach.md) §4.9, §4.10; [`17`](./17-messaging.md) §4.12 |
| Requirements | OUT-025..OUT-028, OUT-039, OUT-040 |
| Needs from the owner | — |

**Build:**
- An approval naming the draft version the member saw, `409 conflict` for a different current version (OUT-025), and answering `check_failed` or `gate_refused` while a check is `blocked` or the gate chain refuses (OUT-026).
- Approve and schedule acting on exactly one item per request (OUT-027).
- An approval withdrawable while its message is `queued`, an immediate send waiting 10 seconds for that (OUT-028).
- A send time outside the send window of 17 moved to the window's next opening and shown before the approval (OUT-039); at most 30 days ahead, before the item's expiry and at least 48 hours before a fixed offer end (OUT-040).

**Done when:**
- An approval naming an outdated version answers `409 conflict`.
- A request naming two items is refused.
- „Sofort senden“ followed by a withdrawal within 10 seconds sends nothing.
- A time outside the window moves to the next opening and is shown before the approval.

### WP-2.37 — Desk digest, test sends and mail ratings
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.35, WP-1.47, WP-1.75 |
| Chapters | [`16`](./16-outreach.md) §4.14; [`19`](./19-admin-app.md) §4.7; [`18`](./18-proof.md) §4.15 |
| Requirements | OUT-060, ADM-034, PRF-044 |
| Needs from the owner | — |

**Build:**
- `outreach.digest.send` and the notification type `digest.desk`: counts and links only, no customer name, address or mail text (OUT-060), and no digest when nothing waits (ADM-034).
- Test sends („An mich senden“) to the member's own address as 16 §4.14 defines them, marked as tests and counted nowhere.
- Ratings of every sent personal mail by staff on the conversations' scale (PRF-044), shown in the inspector of 18 §4.15.

**Done when:**
- A digest render test finds no customer name, address or mail text.
- A shop with nothing waiting gets no digest on the fixture clock.
- A test send creates no usage row and appears in no figure.

### WP-2.38 — Website, help centre and status page for phase 2
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.35, WP-2.22, WP-1.50, WP-1.60 |
| Chapters | [`30`](./30-site.md) §4.4, §4.5, §4.14; [`31`](./31-docs.md) §4.2, §4.15; [`40`](./40-infrastructure.md) §7 |
| Requirements | — |
| Needs from the owner | — |

**Build:**
- The site's phase 2 content of 30: Customer X-ray, Customers and Desk shown as available, the heading and lead „from P2“, step 4 „Nachfassen“, the Desk section with the shot `home.desk.review`, and the FAQ lines marked P2.
- The help pages of 31 §4.2 marked P2 (`customers/*`, `desk/*`, `sending/domain`, `proof/tests-and-reports`, `account/security`, `troubleshooting/mail`), in German and English, linked from their screens.
- The status-page component „E-Mail-Versand“ / "E-mail sending" of 40 §7, and the developer page `data-export` regenerated for the new export schema (31 §4.8).

**Done when:**
- `pnpm docs:check` and the site checks of 42 §4.7 are green with the phase 2 pages.
- Every phase 2 screen's help link resolves to its page in both languages.

### WP-2.39 — The send pipeline
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.36, WP-2.19, WP-2.20 |
| Chapters | [`16`](./16-outreach.md) §4.9; [`17`](./17-messaging.md) §4.5, §4.12; [`22`](./22-billing.md) §4.5 |
| Requirements | OUT-032..OUT-038, BIL-015 |
| Needs from the owner | — |

**Build:**
- `outreach.send` as the only path from a non-transactional mail to a customer to `mail.deliver` (OUT-032), enforced by a lint.
- `outreach.message.send` on the marketing queue, safe to run twice for one message, with at most one discount code and one accepted delivery (OUT-033); before `mail.deliver` it re-checks approval, blocking checks and the gate chain with consent read fresh, and stops on any refusal or error (OUT-034).
- A retry reusing the approval's `outbound_messages` row and a new approval creating a new row (OUT-035); a message that is `sending`, `uncertain` or accepted never returning to review, open outcomes settled only by 17's reconcile (OUT-036); the customer's current address written to the message before delivery (OUT-037).
- Acceptance marking the item `sent`, raising the signal outcome, calling `billing.count` and inserting `outreach.message.sent` in one transaction, once per message (OUT-038).
- An AI mail counted only for an accepted, non-test marketing message whose text the writer generated, never for a draft, test send, held-out run, refused mail, transactional mail or a mail a person wrote alone (BIL-015).

**Done when:**
- The send job run twice in parallel for one message yields one accepted delivery and one usage count.
- A consent withdrawn between approval and send stops the job before the provider is called and blocks the item.
- A transport failure after the provider accepted leaves the message `uncertain` until the reconcile settles it.
- A test send and a hand-written mail create no AI-mail usage.

### WP-2.40 — The outreach wizard
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.15, WP-2.10, WP-2.25, WP-2.36, WP-2.37 |
| Chapters | [`20`](./20-onboarding.md) §4.2, §4.11, §7.2; [`17`](./17-messaging.md) §4.4; [`16`](./16-outreach.md) §4.3 |
| Requirements | ONB-058..ONB-065 |
| Needs from the owner | Each pilot's attestations, given by the pilot's owner in concierge mode (O3, O6) |

**Build:**
- `/setup/outreach` opening once the set-up wizard is complete and the Customers module is active (ONB-058), with the steps O1 to O6 of 20 §4.2.
- O1 showing imported consents per evidence class and country and leading the owner to record `shopify_form` and attest `evidence_import` (ONB-059).
- O2, the automation check of 20 §4.11: the questions, the discount scan that lists active discounts looking like a shared welcome code where `write_discounts` is granted (ONB-061), the verdict, and `onboarding.automationCheckPassed` true only for `clear` or `switched_off` (ONB-060).
- O3 embedding the sending-domain wizard unchanged, done when the default domain is `ready` with a confirmed reply address (ONB-062); O4 the `outreach_master` approval.
- O5 proposing `consultation_followup`, explaining unmet preconditions in plain words and switching it on through its owner (ONB-063); O6 opening the Desk review on the first draft with „An mich senden“, done at the first `outreach.draft.approved` (ONB-064).
- A screen needing an owner-only act naming who can do it and offering to notify the owners, never ending there (ONB-065).

**Done when:**
- Steps O1 to O6 pass on staging for fixture shop A, with O3 started first and finished last.
- An admin reaching O4 sees who can approve and can notify the owners.
- A shared welcome code keeps the verdict `shared_code` until that automation is switched off.

### WP-2.41 — Discount codes at send
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.39, WP-2.15 |
| Chapters | [`16`](./16-outreach.md) §4.11; [`10`](./10-shopify-app.md) §4.9; [`42`](./42-quality.md) §4.8 (F7) |
| Requirements | OUT-043, OUT-044, OUT-045, OUT-047 |
| Needs from the owner | The lawyer's L10 on personal codes (O6), or its default |

**Build:**
- `discount_codes` and the outbox kind `discount.code`, read before create (SHP-042), a code created only by the send job and never at draft, preview, test send or approval (OUT-043).
- Codes from a cryptographic source with the shop's prefix, single-use, not combinable, limited to the Shopify customer where one exists and scoped to exactly the mail's products and variants, with the inputs the spike found (OUT-044).
- A mail with an offer held until its code's outbox row is `done`; after 30 minutes the item returns with `offer_not_created` (OUT-045).
- One offer value per play or campaign for all its recipients, at most `outreach.offer.max_percent`, never set per person by a model or a score; a member may remove an offer, not change it (OUT-047, O26).
- The states `creating`, `active`, `redeemed`, `expired` and `revoked`; an unredeemed code getting the outbox target "absent" 30 days after its end.

**Done when:**
- Failure case F7 passes: a create that timed out after commit is read before the retry and leaves one code.
- A code row still pending after 30 minutes on the fixture clock returns the item with `offer_not_created`, and nothing is sent.
- A play offer above the shop's maximum is refused when the play is configured.

### WP-2.42 — Offer block and offer page
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.41, WP-1.42, WP-1.44 |
| Chapters | [`16`](./16-outreach.md) §4.11; [`04`](./04-api.md) §4 (`/o/<token>`); [`11`](./11-advisor.md) §4.6 (`advisor.priceReduction`); [`15`](./15-trust.md) §7; [`12`](./12-widget.md) §7.4 |
| Requirements | OUT-046, OUT-048, OUT-049 |
| Needs from the owner | — |

**Build:**
- The offer block printing value, code and deadline only from the `discount_codes` row, naming the code as personal with value, scope, single use and "not combinable", the deadline as a date (OUT-046, honest-offer rules 1 to 3 and 5 of 16 §4.11).
- `/o/<token>` on the link host with a stored random token, the remaining time computed per request and rounded down to whole hours (OUT-048); its button applying the code through `/discount/<code>` with `redirect`; an expired or redeemed code applying nothing and linking to the shop.
- A struck-through price only where `advisor.priceReduction` reports a reduction the shop made (OUT-049).
- The link-page check of WP-1.42 extended to `/u/` and `/o/`: axe in German and English and in every colour scheme a page offers, a keyboard-only path through each, and both pages listed in the widget's conformance statement (WGT-053).

**Done when:**
- The rendered mail holds the deadline as a date and no remaining time; the offer page shows whole hours rounded down on the fixture clock.
- A redeemed code's offer page applies nothing and links to the shop.
- A product without a shop-made reduction shows no struck-through price in the render test.
- axe reports no violation on `/u/` and `/o/` in both languages and every colour scheme, both are operable by keyboard alone, and the conformance statement lists them.

### WP-2.43 — Attribution of mails and offer codes, and play comparisons
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.41, WP-2.32, WP-2.18, WP-1.66 |
| Chapters | [`18`](./18-proof.md) §4.1, §4.2, §4.6; [`16`](./16-outreach.md) §4.11, §4.13; [`15`](./15-trust.md) §4.9 |
| Requirements | PRF-014, OUT-050, PRF-027 |
| Needs from the owner | — |

**Build:**
- Step 5 of 18 §4.2: an order carrying a single-use offer code attributed with path `offer_code` whatever its tokens (PRF-014).
- Step 6: person-level clicks of the ordering customer inside the window giving `mail_click`, and linked visitors giving `customer_match`, both only where `trust.mayPersonalise` with use `measure` holds.
- An order carrying a code of `discount_codes` setting it `redeemed`, with `outreach.offer.redeemed`; the nightly sweep re-matching the orders of the last 35 days (OUT-050).
- A turn's `ref` resolved by `proof.resolveRef` to its message and play, so a conversation started from a mail counts under that mail.
- Play comparisons over the draws of WP-2.29, with a valid order within 30 days as outcome, through the statistics of WP-2.32 (PRF-027).

**Done when:**
- An order carrying a code and a widget token is attributed `offer_code`.
- An order recorded before its code row was `done` is matched by the nightly sweep.
- A customer who objected is never matched by `mail_click` or `customer_match`.

### WP-2.44 — The monthly report with pay-back
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.43, WP-1.86, WP-1.47 |
| Chapters | [`18`](./18-proof.md) §4.13, §4.14; [`19`](./19-admin-app.md) §4.7, §7.2 (`/proof`, `/proof/reports`); [`22`](./22-billing.md) §4.13 |
| Requirements | PRF-039, PRF-040 |
| Needs from the owner | A gross margin of 30 % until a shop sets its own (O38 b, default) |

**Build:**
- `proof.report.generate` on day 3 of each month for the previous calendar month, from a frozen snapshot, stored and never changed (PRF-039); its PDF, `/proof/reports` and the notification `proof.report`.
- Pay-back from credited revenue, the shop's gross-margin setting (5–90 %) and the period's charges, labelled as based on attribution, and „—“ without charges (PRF-040).
- Home and `/proof` gaining the phase 2 figures of 19 §7.2: customers, outreach, cost, pay-back and verdicts, each with its registry key.

**Done when:**
- A later order change alters no stored report, and a report rebuilt from its snapshot shows the same figures.
- A shop without charges shows „—“ as pay-back.

### WP-2.45 — Desk and send journeys, mutation testing and the 10,000-mail load
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.42, WP-2.43, WP-2.40, WP-1.93, WP-1.94, WP-1.95 |
| Chapters | [`42`](./42-quality.md) §1, §4.6, §4.8, §4.9, §4.15, §4.17 |
| Requirements | — |
| Needs from the owner | — |

**Build:**
- Journey E4: one mail in Mailpit with footer, `List-Unsubscribe` and `X-AI-Generated`, one discount code at the fake, `/r/` counting and one-click unsubscribe ending consent; keyboard-only and with axe.
- Journey E8 as far as phase 2 reaches: an allowance changed after the fake confirmation of a plan change; its top-up step follows in phase 3 (see the gaps).
- Load profile S with a send of 10,000 mails across the seeded shops, within the queue lags and budgets of 42 §4.15 and the pass criteria of 42 §4.9.
- The send cases of the failure suite in the nightly run.
- Mutation testing with StrykerJS, its licence checked first (42 §10), over the `packages/core` modules of trust, outreach, proof and billing, reported in CI (see the gaps).
- The writer evaluation cases in the nightly and weekly runs.

**Done when:**
- E4 and E8 are green in the nightly run.
- The 10,000-mail run meets 42 §4.9 with no job dead-lettered, and its report is kept in `docs/qa/`.
- CI reports a mutation score of at least 80 % for the named modules.

### WP-2.46 — Phase 2 data in the shop export and the person's export
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.27, WP-2.39, WP-2.44, WP-1.69, WP-1.53 |
| Chapters | [`04`](./04-api.md) §9 (export sets); [`02`](./02-product.md) H7; [`15`](./15-trust.md) §4.10; [`31`](./31-docs.md) §4.8 (export schema) |
| Requirements | — |
| Needs from the owner | — |

**Build:**
- The shop export of WP-1.69 and its schema in `packages/contracts/export/` gaining the sets 04 §9 marks P2: customers with facts and profile, orders, plays, mail templates, drafts, messages with their events, attributions, experiments, metrics and reports, under a new `schema_version`.
- Contact fields in the export only as the exporting principal's permissions allow (CUS-041).
- The person's access export of 15 §4.10 covering the person's rows in the phase 2 tables.

**Done when:**
- Journey E7's export of fixture shop A holds every phase 2 set and validates against the schema.
- A person's export lists that person's orders and messages and nobody else's data.

### WP-2.47 — Outreach-pilot checklists and gate G2
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.45, WP-2.30, WP-2.46, WP-2.38, WP-2.08, WP-2.24, WP-2.14, WP-2.04, WP-2.44 |
| Chapters | [`42`](./42-quality.md) §4.17; [`41`](./41-privacy-security.md) §4.12, §4.19, §10 |
| Requirements | — |
| Needs from the owner | L10 to L12, L17 and L21 settled (O6); each pilot's legal sign-off; the manual checks of the owner table |

**Build:**
- The outreach-pilot checklist of 41 §4.19 and the G2 column of 42 §4.17 as one gate file in `docs/qa/`, each line with linked evidence.
- The own assessment of 41 §4.12 updated for profiles, advisor memory and outreach; every phase 2 question of 41 §10 on its stated default or answered.
- Lettermint's register entry `active`; the marker checked at a real mailbox; double opt-in, suppression and one-click unsubscribe tested end to end; `dpia` enforced before profiles.
- The pilot shop's phase 2 flags switched on only by that pull request, after the pilot's attestations are recorded.

**Done when:**
- Every line of the outreach-pilot checklist and of the G2 column is ticked with evidence, including 30 days of SLOs and 10 green journey nights with E4 and E8.
- The first outreach pilot's first approved mail is accepted by the provider in production.

## 6. Phase 3 — Public launch

Phase 3 turns the pilot product into one a merchant installs, pays for and runs alone. Its scope is what [`01`](./01-foundation.md) §10 states: self-service from the website and the App Store to live, every plan with trial and top-ups, the five remaining plays, campaigns, the route to the merchant's e-mail tool, guided selling, the answer queue and the improvement loop, benchmarks, the public API with developer documentation, and the public App Store listing. Its exit gate is G3 of [`42`](./42-quality.md) §4.17 with the public-listing checklist of [`41`](./41-privacy-security.md) §4.19, which needs the external penetration test (SEC-048). Packages that touch Shopify surfaces first verified in this phase (single keys in the frame, admin blocks, the customer account extension, Flow) start with a spike. Every capability stays behind its feature flag of [`04`](./04-api.md) §15 until its milestone closes; the site switches to state `listed` only in WP-3.40.

### 6.1 Milestones

| Milestone | Name | Outcome | Work packages (wave) | Waves | Closing check | Owner prerequisites |
| --- | --- | --- | --- | --- | --- | --- |
| M3.1 | Self-service and billing | A merchant goes from install to live without the platform team, with the X-ray on Free, a trial at go-live, self-service plans, top-ups, extra shops and self-service rehearsal. | WP-3.01 (A), WP-3.02 (A), WP-3.18 (B), WP-3.19 (B), WP-3.20 (B), WP-3.32 (C) | A–C | Journey E2 green in self-service mode and E8 with its top-up step ([`42`](./42-quality.md) §4.6) | Trial and top-up numbers (O33); the lawyer's L14 for annual payment |
| M3.2 | Plays, campaigns and fast review | All eight plays run, campaigns send one reviewed personal mail per recipient, and the Desk offers keyboard mode and bulk actions; mail gains its second design and Domain Connect. | WP-3.03 (A), WP-3.04 (A), WP-3.05 (A), WP-3.06 (A), WP-3.21 (B), WP-3.22 (B), WP-3.23 (B), WP-3.24 (B) | A–B | Journey E4 run for a campaign item and keyboard-only; the acceptance checks of [`16`](./16-outreach.md) §9 for campaigns and the new plays | Defaults for the welcome offer and service mail (O26; L10) |
| M3.3 | Integrations, customer account and countries | Segments and events reach the merchant's tools, erasure reaches Shopify, shoppers act in their customer account, staff ask about a customer, and countries beyond DE and AT can be switched on as policy rows. | WP-3.07 (A), WP-3.08 (A), WP-3.09 (A), WP-3.25 (B), WP-3.26 (B), WP-3.27 (B), WP-3.28 (B), WP-3.33 (C) | A–C | Contract tests of the Klaviyo adapter and of the outbox kinds `customer.tags`, `customer.erasure` and `flow.trigger` green; the isolation suite covers every new table | Klaviyo decision (O27) and the lawyer's L15; further countries (O14) |
| M3.4 | Brain and Proof loop | Unanswered questions become published answers, guided-selling flows run in the widget, suggestions are measured before and after, and benchmarks and recommended decisions appear. | WP-3.10 (A), WP-3.11 (A), WP-3.12 (A), WP-3.13 (A), WP-3.14 (A), WP-3.29 (B) | A–B | Acceptance checks 12 and 13 of [`13`](./13-brain.md) §9 green; the benchmark minimum of PRD-038 proven on fixture data | The lawyer's L13 for benchmarks |
| M3.5 | Public API, webhooks, Flow and documentation | Merchants and developers read their data through keys, receive signed webhooks and Flow triggers, and find every phase 3 capability in the help centre and the developer documentation. | WP-3.15 (A), WP-3.30 (B), WP-3.31 (B), WP-3.34 (C), WP-3.38 (D) | A–D | The breaking-change check of QA-020 blocks merges; a reference receiver verifies webhook signatures; `pnpm docs:check` green | Agency interviews (O17); the help-desk decision ([`31`](./31-docs.md) §1) |
| M3.6 | Website and listing | The website is complete for self-service, and the listing text and install link are ready for the public listing. | WP-3.35 (C), WP-3.39 (D) | C–D | Site checks of [`42`](./42-quality.md) §4.7 green with state `listed` built on staging | Website decisions (O40 d, e, g) |
| M3.7 | Operations, security and launch | Production runs at size M under load, one shop can be restored alone, the launch packs pass, the penetration test is closed and gate G3 holds. | WP-3.16 (A), WP-3.17 (A), WP-3.36 (C), WP-3.37 (C), WP-3.40 (E) | A–E | G3 of [`42`](./42-quality.md) §4.17 with [`41`](./41-privacy-security.md) §4.19 (public listing) | Penetration tester (O18, O36 e); launch packs (O20); Shopify's listing review |

Phase 3 is complete when WP-3.40 closes: gate G3 is recorded and the listing is public. Its 40 packages (1 S, 22 M, 17 L) take 56.5 agent-days and about 20 owner-days (7.6 of review and 12.6 of owner tasks); the longest dependency chain inside the phase is 9 agent-days, because most phase 3 packages build on phase 2's packages rather than on each other.

| Wave | Work packages that can run in parallel |
| --- | --- |
| A | WP-3.01, WP-3.02, WP-3.03, WP-3.04, WP-3.05, WP-3.06, WP-3.07, WP-3.08, WP-3.09, WP-3.10, WP-3.11, WP-3.12, WP-3.13, WP-3.14, WP-3.15, WP-3.16, WP-3.17 |
| B | WP-3.18, WP-3.19, WP-3.20, WP-3.21, WP-3.22, WP-3.23, WP-3.24, WP-3.25, WP-3.26, WP-3.27, WP-3.28, WP-3.29, WP-3.30, WP-3.31 |
| C | WP-3.32, WP-3.33, WP-3.34, WP-3.35, WP-3.36, WP-3.37 |
| D | WP-3.38, WP-3.39 |
| E | WP-3.40 |

### 6.2 What the owner must have ready

| What | Question | Needed by | Lead time | Owner effort (days) |
| --- | --- | --- | --- | --- |
| An external penetration test of the scope of [`41`](./41-privacy-security.md) §4.18: tester, budget and date (default a grey-box test by an EU tester on two synthetic shops) | O18, O36 e | WP-3.37 | Book 2–3 months ahead; fixes and the retest take weeks | 1 |
| The packs that ship at the public launch, written and checked | O20 | WP-3.17 | 1–2 weeks per pack | 3 |
| The lawyer's answers L13 (pooled figures), L14 (Data Act and annual payment), L15 (Klaviyo), L16 (Cyber Resilience Act), and every other question of [`41`](./41-privacy-security.md) §10 before the listing | O6 | WP-3.13, WP-3.01, WP-3.33, WP-3.40 | 4–8 weeks | 1 |
| Whether the Klaviyo route is offered at all (default: built, off, switched on by the merchant with an attestation) | O27 | WP-3.33 | — | 0.1 |
| Trial, top-ups and annual payment confirmed: a 30-day trial with 150 conversations and 100 AI mails, top-ups of €40 and €75, no annual plan before L14 | O33 | WP-3.01, WP-3.18 | — | 0.25 |
| Website decisions: pilot results and quotes, the install-time figure, comparison pages and named competitors | O40 d, O40 e, O40 g | WP-3.35 | The lawyer's review of comparison claims | 0.5 |
| The help-desk tool decision, and three agency interviews that decide whether the agency guide is written | O17 | WP-3.38 | Interviews before phase 3 | 1.5 |
| Countries and support languages beyond Germany and Austria; Switzerland only after a review of its policy under Swiss law | O14 | WP-3.09 | The lawyer's review per country, weeks | 0.5 |
| The public listing: texts in German and English, screenshots, the switch from limited to public visibility, Shopify's review of the listing | — ([`10`](./10-shopify-app.md) §4.14, [`30`](./30-site.md) §4.16) | WP-3.39, WP-3.40 | Shopify's review, weeks | 1 |
| Size M ordered in time, with the database on-call for 50 shops; production at size M costs about €343 a month and staging and CI €82 ([`40`](./40-infrastructure.md) §4.17) | O10, O39 | WP-3.36 | Days; Hetzner capacity is short | 0.25 |
| Mistral's written confirmation of zero retention and disabled training for the OCR endpoint, recorded in the register before documents carry shopper data | O36 a | WP-3.02 | Weeks; ask when phase 3 starts | 0.25 |
| Domain Connect: the template admitted at the DNS hosts the spike names | — ([`17`](./17-messaging.md) §10) | WP-3.24 | Weeks per DNS host | 0.25 |
| Manual checks for G3: screen readers on every screen and the site, every mail design in real clients, the staging drill within 90 days, switching tested on a large shop, the notice templates reviewed | — ([`42`](./42-quality.md) §4.17, [`41`](./41-privacy-security.md) §4.19) | WP-3.40 | — | 3 |

The work packages follow in build order.

### WP-3.01 — Self-service plans, trial and annual payment
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.27, WP-1.92 |
| Chapters | [`22`](./22-billing.md) §4.8, §4.10, §4.12; [`04`](./04-api.md) §6 (`/app/plan`), §15 |
| Requirements | BIL-039, BIL-040, BIL-048 |
| Needs from the owner | Trial numbers (O33, default); the lawyer's L14 before annual payment is switched on |

**Build:**
- Self-service subscriptions to Start, Grow and Scale from the plan screen and through the install link, behind `billing.self_service` (22 §4.12).
- The trial of 22 §4.8 behind `billing.trial`: `trialDays: 30` on the first paid self-service subscription of a `shopify_shop_id` without a `trial_grants` row, the row surviving uninstall and purge (BIL-039).
- During the trial Grow's features with caps of 150 conversations and 100 AI mails for 30 days, no top-up, whatever plan follows (BIL-040); „Testphase beenden und Tarif jetzt starten“ at a cap; `billing.trial.ending` 7 days and 1 day before the end.
- Annual payment behind `billing.annual`, off, at 10 times the 30-day price, top-ups then one-time charges approved each time; Shopify's refund behaviour for an annual plan verified on a development store and written to 22 (BIL-048).

**Done when:**
- A reinstalled shop whose `shopify_shop_id` already holds a `trial_grants` row gets no second trial.
- A trial shop reaching 150 conversations meets the cap, and no top-up is offered.
- `billing.annual` cannot be switched on while the lawyer's answer is not recorded.

### WP-3.02 — Uploaded documents and the shop's own translations
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.45, WP-1.41 |
| Chapters | [`13`](./13-brain.md) §4.7, §6; [`11`](./11-advisor.md) §4.1, §4.2 (role `ocr`); [`41`](./41-privacy-security.md) §4.4; [`10`](./10-shopify-app.md) §4.2 (`read_translations`); [`40`](./40-infrastructure.md) §4.3 (body limits) |
| Requirements | BRN-030 |
| Needs from the owner | Mistral's written zero retention and disabled training for the OCR endpoint, recorded in the register (O36 a) |

**Build:**
- Upload through `POST /app/api/brain/sources`, at most 20 MB and 50 pages, read by the job `brain.source.read` with role `ocr` at call site `brain.ocr`, the file deleted from storage once its text is stored (BRN-030); the flag `brain.documents`.
- The intent `upload` of `/app/brain` and `/app/brain/edit` posting to that resource route, the only route with a 25 MB body limit at ingress (40 §4.3).
- The scope `read_translations` and the shop's own translations as a document source behind `catalog.translations`.
- The Mistral adapter's OCR endpoint added to its allowed calls, carrying documents only once the register records zero retention for that endpoint (ADV-004 from P3, SEC-014); until then `packages/ai` refuses the route at start-up and the upload stays off.

**Done when:**
- A 51-page document is refused before any model call.
- After a successful read the uploaded file no longer exists in object storage.
- Without a register record for the OCR endpoint, production refuses the route at start-up.

### WP-3.03 — Spike: phase 3 Shopify surfaces
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-0.02 |
| Chapters | [`19`](./19-admin-app.md) §4.8, §10; [`16`](./16-outreach.md) §10; [`21`](./21-auth.md) §10; [`14`](./14-customers.md) §10; [`10`](./10-shopify-app.md) §4.10, §10; [`13`](./13-brain.md) §10 |
| Requirements | — |
| Needs from the owner | — |

**Build:**
- The single keys of 19 §4.8 and the key `F` of 16 §4.7 re-tested inside the frame and in `<s-app-window>` against WP-0.02's record, with the admin's own shortcuts (19 §10).
- The tokens of admin blocks and of the customer account extension and how the server verifies them (21 §10).
- A Flow trigger from `extensions/flow`: the mutation that fires it and its size limit; customer metafields in the app namespace and their visibility to Flow and segments (14 §10).
- The delivery event behind `setup_help` (16 §10), and the scope that app-owned product metafields need (`write_products` or none, 13 §10).

**Done when:**
- `docs/spikes/shopify-phase3.md` answers each item with a recorded event or response.
- 19 §4.8 states which keys the keyboard mode uses, and 10, 14, 16 and 21 are changed where a fact differs.

### WP-3.04 — The plays `consumable_due`, `high_value_quiet` and `back_in_stock`
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.28, WP-2.42 |
| Chapters | [`16`](./16-outreach.md) §4.2, §4.3; [`13`](./13-brain.md) §4.4 (successors); [`11`](./11-advisor.md) §6 (`advisor.askedUnavailable`); [`14`](./14-customers.md) §4.4 |
| Requirements | — |
| Needs from the owner | — |

**Build:**
- The rules of `consumable_due`, `high_value_quiet` (the function WP-2.22 built) and `back_in_stock` of 16 §4.2 as pure functions with their episode keys, product strategies, item ends and priorities, available from phase 3 (PRD-008).
- `back_in_stock` reading the variants a customer asked about while unavailable through `advisor.askedUnavailable`, with `min_stock` and the successor product named as such.
- `successor_product_id` per product and the catalog action `set_successor` on `/brain/catalog`.
- Their entitlement keys `desk.play.*` from Grow and their help texts on `/desk/plays`.

**Done when:**
- Each rule's fixture test passes on its boundary days with the injected clock.
- A variant asked about while unavailable and restocked to 3 units creates one signal; restocked to 2 creates none.

### WP-3.05 — Audience specification and preview
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.21, WP-2.17 |
| Chapters | [`16`](./16-outreach.md) §4.12; [`14`](./14-customers.md) §4.3 |
| Requirements | OUT-055, OUT-056, OUT-057 |
| Needs from the owner | — |

**Build:**
- The versioned audience specification of 16 §4.12 with its field list; an unknown field, operator or value rejected with `audience_invalid` (OUT-055).
- Matching that applies the gate chain to every person, so a specification only narrows an audience (OUT-056).
- The preview returning `matched`, `with_consent`, `sendable`, `recipients` and `held_out` with the split by language and the count without a first name, SQL only, without a model call and without storing recipients (OUT-057).

**Done when:**
- A specification with an unknown field answers `audience_invalid`.
- A suppressed customer matched by every field never counts as `sendable`.
- A preview leaves no row behind and makes no model call.

### WP-3.06 — The mail design `editorial` and text overrides per template
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.10, WP-2.16 |
| Chapters | [`17`](./17-messaging.md) §4.7; [`42`](./42-quality.md) §4.7 |
| Requirements | — |
| Needs from the owner | — |

**Build:**
- The design `editorial` in `packages/mail/designs` beside `classic`, from the shop's brand tokens, for every block of the vocabulary.
- Text overrides per template in the app, validated against the template's slots and the lints of 17 §4.7.
- Snapshot and lint tests in CI for both designs.

**Done when:**
- Every template renders in both designs without a lint error, light and dark, and passes the accessibility checks of MSG-055 (text part, `lang`, headings, alt text, contrast, button size, axe).
- An override that removes a required slot is refused.

### WP-3.07 — Spike: Klaviyo and Domain Connect
| | |
| --- | --- |
| Size | S (up to half a day) |
| Depends on | — |
| Chapters | [`16`](./16-outreach.md) §4.15, §10; [`17`](./17-messaging.md) §10; [`41`](./41-privacy-security.md) §4.5 |
| Requirements | — |
| Needs from the owner | — |

**Build:**
- Klaviyo's API: endpoints for profile properties and events, rate limits, data location, and how a key is scoped (16 §10).
- How Klaviyo removes a profile's pushed values, which OUT-062 and the erasure plan need.
- Item 8 of 17 §10: which DNS hosts support Domain Connect and how a template is admitted.

**Done when:**
- `docs/spikes/klaviyo-domain-connect.md` answers each item.
- 16 and 17 are changed where a fact differs.

### WP-3.08 — Ask about this customer
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.23, WP-2.27 |
| Chapters | [`14`](./14-customers.md) §4.9; [`11`](./11-advisor.md) §4.2 |
| Requirements | CUS-050, CUS-051, CUS-052 |
| Needs from the owner | — |

**Build:**
- „Fragen zum Kunden“ on `/customers/:id` answering through `ai.call` at call site `customers.ask`, only from the sources of 14 §4.9, with citations that code checks (CUS-050); the flag `customers.ask`.
- Neither question nor answer stored; the audit entry holding the customer id and source counts only (CUS-051).
- At most 20 questions per member, shop and day (`ask_limit_reached`), and none about a person who objected to profiling (CUS-052).

**Done when:**
- An answer citing a source not in the input is rejected by the citation check.
- After the 20th question the next one answers `ask_limit_reached`.
- No table holds the question text after the call.

### WP-3.09 — Further countries, soft opt-in and Swiss German
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.31, WP-1.05 |
| Chapters | [`15`](./15-trust.md) §4.7, §4.15; [`02`](./02-product.md) §4.5; [`11`](./11-advisor.md) §4.8 |
| Requirements | PRD-028, ADV-057 |
| Needs from the owner | Further countries and languages (O14, B15); Switzerland only after a review under Swiss law; L17 for soft opt-in |

**Build:**
- Further countries as reviewed policy versions (15 §4.7): a new version starts `draft` and becomes `active` only after a reviewer other than its creator, with attested texts in its languages.
- Soft opt-in only where the active policy allows it and the owner attests `soft_opt_in` for that country; never in Poland.
- `de-CH` output: the stream guard replacing every "ß" by "ss" (ADV-057) and amounts in the Swiss style, so that rendered `de-CH` text contains no "ß" (PRD-028).

**Done when:**
- A policy version cannot be activated by its creator.
- A widget answer and a mail rendered for `de-CH` contain no "ß" and show amounts in the Swiss format.

### WP-3.10 — The answer queue
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.35, WP-1.55 |
| Chapters | [`13`](./13-brain.md) §4.13; [`19`](./19-admin-app.md) §7.2 (`/brain/questions`) |
| Requirements | BRN-056..BRN-059 |
| Needs from the owner | — |

**Build:**
- Every `advisor.conversation.analyzed` event of a non-test conversation listing unanswered questions, or with the unmet reason `knowledge_gap` or `policy`, feeding the queue (BRN-056); the flag `brain.answer_queue`.
- A question whose fingerprint matches an open, answered or published entry raising that entry's `asked_count` (BRN-057).
- Drafted answers (`brain.answer.draft`) drawing only on the published Brain, shop pages and advisor documents, marked „Keine Antwort in Ihren Daten gefunden“ when they do not answer (BRN-058).
- `/brain/questions` with answer, dismiss and restore; nothing published without a member's explicit action (BRN-059).
- `brain.questions.collect` storing a generic rewrite by the `helper` instead of the shopper's text: one question of at most 160 characters, without names, numbers longer than 4 digits, addresses or details about a person; „Veröffentlichen“ disabled until a member has confirmed or edited it; prepares BRN-070.

**Done when:**
- One question from three conversations is one entry with `asked_count` 3.
- A question the sources cannot answer is drafted as "not found".
- A collected question holding a name and an order number is stored as a rewrite without them, and „Veröffentlichen“ stays disabled until a member confirms it.

### WP-3.11 — Guided-selling flows
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.64, WP-1.65, WP-2.25 |
| Chapters | [`13`](./13-brain.md) §4.14; [`12`](./12-widget.md) §4.8; [`19`](./19-admin-app.md) §7.2 (`/brain/finders`); [`22`](./22-billing.md) §4.3 |
| Requirements | BRN-064, BRN-065, BRN-066, WGT-040 |
| Needs from the owner | — |

**Build:**
- Flows with at most four questions before the first recommendation and a skip to recommendations at every step (BRN-064); every option mapped only to need keys and constraints of the active pack version, option keys never reused (BRN-065).
- `GET /v1/widget/flows/{key}` serving only flows that are switched on and pass the flow check (BRN-066).
- The block `product-finder` running a flow inline and passing its answers to the panel as context (WGT-040); flags `brain.finders` and `widget.finder`.
- `/brain/finders` to create, edit and switch flows; switching on beyond the plan's flow limit failing with `allowance_reached` (BIL-044's phase 3 clause).

**Done when:**
- A flow with five questions fails its check and is not served.
- An answer naming a retired option still parses.
- The panel opened from the block receives the flow's answers as context.

### WP-3.12 — Improvement suggestions, before and after, and the rule library per shop
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-1.82, WP-1.55, WP-2.43 |
| Chapters | [`13`](./13-brain.md) §4.15; [`18`](./18-proof.md) §4.9, §4.16; [`02`](./02-product.md) H4; [`19`](./19-admin-app.md) §7.2 (`/brain/suggestions`) |
| Requirements | BRN-067, BRN-068, PRF-028, PRF-029, PRF-046, PRD-041 |
| Needs from the owner | — |

**Build:**
- `proof.suggestions.generate` weekly for shops entitled to `brain.suggestions` (Scale and above), each suggestion freezing the figures it rests on and taking effect only through acceptance and a publish (PRF-046); an accepted one entering the draft as a proposal with origin `suggestion` (BRN-067).
- `proof.change.measure` nightly: the effect of a published change over the windows of 13 §4.15 and 18 §4.9, read „passt zu“ / "fits with", never as a cause (BRN-068, PRF-028); `not_comparable` when a measurement annotation falls inside either window (PRF-029).
- The effect of a play or library rule computed by the statistics in `packages/core` and shown with base and interval, or as "no verdict yet" (PRD-041).
- `/brain/suggestions` with accept and dismiss, and the flags `proof.suggestions` and `proof.recommendations` kept apart.

**Done when:**
- A suggestion's frozen figures stay unchanged after new orders arrive.
- An annotation inside the after-window yields `not_comparable`.
- An effect without enough base shows "no verdict yet" in both languages.

### WP-3.13 — Benchmarks
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.04 |
| Chapters | [`18`](./18-proof.md) §4.10; [`02`](./02-product.md) H3; [`14`](./14-customers.md) §4.6 |
| Requirements | PRF-032, PRD-038, PRD-039 |
| Needs from the owner | The lawyer's L13 recorded as a cleared `pooling.anonymisation` (O6) |

**Build:**
- `proof.benchmarks.compute` on day 5 over the last three complete months, storing shop count, interval and interval kind (PRF-032), only with a cleared `pooling.anonymisation`; the flag `proof.benchmarks`.
- A benchmark shown only when at least five shops contributed and none supplied more than half of the observations (PRD-038), and only to contributing shops (PRD-039).
- Figures 6 to 8 of the X-ray showing the pooled benchmark where one exists.

**Done when:**
- Four contributing shops yield no benchmark; five with one supplying 60 % yield none either.
- A shop that does not contribute sees no benchmark.

### WP-3.14 — Recommended decisions in the monthly report
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.44 |
| Chapters | [`18`](./18-proof.md) §4.14; [`11`](./11-advisor.md) §4.2 (role `analyst`) |
| Requirements | PRF-041 |
| Needs from the owner | — |

**Build:**
- Three recommendations per report, each citing one metric key of the report's snapshot, from role `analyst` under the flag `proof.recommendations`.
- The model's text containing no digit; code inserts every number (PRF-041); a failing answer leaves the report without recommendations.
- The recommendations shown in the report's PDF and on `/proof/reports` with the metric each cites.

**Done when:**
- A model fake returning a digit is rejected and the report is stored without recommendations.
- Each stored recommendation names a key present in its snapshot.

### WP-3.15 — API keys and the read-only public API
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.46, WP-0.28 |
| Chapters | [`04`](./04-api.md) §9; [`21`](./21-auth.md) §4.7, §4.9; [`19`](./19-admin-app.md) §7.4 (`/settings/integrations`) |
| Requirements | AUT-042 |
| Needs from the owner | — |

**Build:**
- API keys `shk_<live|test>_…` created on `/settings/integrations` (`platform.integrations.manage`, sensitive), at most 10 per shop, shown once, stored as a SHA-256 hash, scoped, revocable at once, accepted only in the `Authorization` header of a request without `Origin` (AUT-042); the flag `auth.api_keys`.
- `GET`-only routes of 04 §9 on `edge` for every resource and its scope, with cursor, `limit` and `updated_since`; contact fields only with `customers.contact.view`; an erased person never returned; `live` keys reading only non-test rows.
- Rate limits and access logs per key; keys never carrying a scope their creator lacks.

**Done when:**
- A request with a key and an `Origin` header is refused.
- A revoked key is refused on the next request.
- A key without `customers.contact.view` receives customers without contact fields.

### WP-3.16 — Single-shop restore
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.77 |
| Chapters | [`40`](./40-infrastructure.md) §4.7, §4.14 |
| Requirements | OPS-046 |
| Needs from the owner | — |

**Build:**
- `pnpm ops:shop-restore`: one shop restored to an earlier time from a point-in-time copy without changing another shop's data (OPS-046), with the trust journal replayed for the restored window.
- Its runbook in `docs/runbooks/`.
- The single-shop restore added to the monthly restore drill of WP-1.77 on staging.

**Done when:**
- On staging, shop A restored to yesterday leaves shop B's rows byte-identical.
- Erasures recorded after the restore point stay erased after the replay.

### WP-3.17 — Launch packs
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-1.64, WP-1.78 |
| Chapters | [`13`](./13-brain.md) §4.11, §4.12; [`11`](./11-advisor.md) §4.14; [`42`](./42-quality.md) §4.10 |
| Requirements | — |
| Needs from the owner | The packs that ship at the public launch (O20) |

**Build:**
- Each launch pack released through the pack life cycle of 13 §4.12 and passing the pack check.
- Its evaluation set with the coverage of 42 §4.10 (at least 40 dialogues per pack), green in the full weekly run.
- `suggestPack` offering each launch pack to new shops of its vertical (13 §6).

**Done when:**
- Every launch pack is released and its set passes the smoke and full runs.
- A new fixture shop of each launch vertical is offered its pack.

### WP-3.18 — Top-ups
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-3.01, WP-1.39, WP-2.45 |
| Chapters | [`22`](./22-billing.md) §4.6, §4.7, §4.10; [`04`](./04-api.md) §12 (`billing.topup.charge`); [`42`](./42-quality.md) §4.6 (E8) |
| Requirements | BIL-026..BIL-029, BIL-036 |
| Needs from the owner | Top-up prices of €40 for 250 conversations and €75 for 250 AI mails (O33, default) |

**Build:**
- `top_ups` and manual top-ups charged only after a member holding `billing.topup.approve` confirmed units and price on the plan screen (BIL-026).
- Automatic top-ups only while `billing.auto_topup` is on and the period's automatic spend plus the price stays within the merchant's monthly cap (BIL-027), and never while the shop has an open `billing.usage_spike` alert (BIL-029).
- The period's top-ups within the plan's count limits per meter, their charges within the subscription's capped amount (BIL-028).
- Usage records created only by `billing.topup.charge`, keyed by the `top_ups` row, and after a transport failure only after reading whether the record exists (BIL-036).
- The top-up step of journey E8.

**Done when:**
- Journey E8 passes with its top-up step: the allowance changes after the fake confirmation.
- A charge retried after a transport failure leaves one usage record.
- An automatic top-up that would exceed the monthly cap is not charged and tells the member why.

### WP-3.19 — Extra shops, shop choice and the set-up service
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-3.01, WP-2.08 |
| Chapters | [`22`](./22-billing.md) §4.12; [`21`](./21-auth.md) §4.3; [`19`](./19-admin-app.md) §4.1; [`04`](./04-api.md) §7 (`/auth/shops`) |
| Requirements | — |
| Needs from the owner | — |

**Build:**
- Extra shops behind `billing.extra_shops`: an `operator_admin` links a shop into an organisation on the written request of both owners; each extra shop holds its own subscription at 50 % of the plan price with its own allowances.
- `GET` and `POST /auth/shops` for users with several active memberships, and the shop switcher in the account menu of the standalone shell.
- The set-up service behind `billing.setup_service`: €990 as a one-time charge, waived with annual Grow, Scale or Enterprise.
- Intent `book_setup_service` on `/app/plan`: a Shopify one-time app charge the merchant approves (none when waived), then a `setup` support request and the switch to mode `concierge`; audit `billing.setup_service.booked` (22 §4.12).

**Done when:**
- A user with two memberships chooses a shop at `/auth/shops` and lands in that shop; without a membership the page `auth.no_shop` shows.
- An extra shop's usage never counts against the other shop's allowance.

### WP-3.20 — Self-service onboarding
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-3.01, WP-2.26, WP-1.80 |
| Chapters | [`20`](./20-onboarding.md) §4.6, §4.10, §4.14; [`14`](./14-customers.md) §4.6; [`22`](./22-billing.md) §4.11 |
| Requirements | ONB-055, ONB-078 |
| Needs from the owner | — |

**Build:**
- The flag `onboarding.self_service`: new shops start in self-service, every installing shop sees its X-ray on Free before any payment.
- Step 8 in self-service preselecting the plan of `recommendPlan` and offering the trial when `trial_grants` holds no row for the shop (ONB-055).
- `onboarding.dropoff` raised when a step's 28-day completion rate falls below 60 % over at least 10 shops (ONB-078), from `onboarding_metrics`.
- The avatar upload of step 3 (`upload`: a square image of at most 512 KB).

**Done when:**
- Journey E2 passes in self-service mode, without an operator, to a trial at go-live.
- Fixture metrics with a step at 55 % over 12 shops raise `onboarding.dropoff`; the same rate over 9 shops does not.

### WP-3.21 — The service play `setup_help` and the `welcome` play
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-3.04, WP-3.03, WP-2.40 |
| Chapters | [`16`](./16-outreach.md) §4.2, §4.3, §4.11; [`02`](./02-product.md) §4.3; [`15`](./15-trust.md) §4.5, §4.7; [`20`](./20-onboarding.md) §4.11; [`10`](./10-shopify-app.md) §4.2 (`read_fulfillments`) |
| Requirements | PRD-012, TRU-031, OUT-051 |
| Needs from the owner | The lawyer's L10 on service mail (O6); the welcome offer value set by each merchant |

**Build:**
- `setup_help` as a `service` play with control share 0: no recommendation, offer or product link (PRD-012), `delay_days` after delivery of a product needing set-up, the delivery event or fulfilment plus `transit_days` as the spike found; the optional scope `read_fulfillments`.
- `catalog.setup_rules` and the per-product mark `mark_setup` for `needs_setup`.
- A service mail passing every gate of a marketing mail until the policy records a lawyer's answer with its reference (TRU-031).
- `welcome` after a confirmed double opt-in, gated by `onboarding.automationCheckPassed`, with no default offer value; at most one offer per shop and normalised address, enforced by a unique index on `offer_identity_hash` (OUT-051).
- A later scan that finds an unanswered e-mail tool reopening step O2, so that `welcome` reports `play_not_ready` with `automation_check`.

**Done when:**
- A `setup_help` draft containing a product link is `blocked`, and the play cannot carry an offer.
- A second welcome code for `name+tag@example.org` after one for `name@example.org` is refused by the index.
- `welcome` cannot be switched on while the automation check's verdict is `shared_code`.

### WP-3.22 — Campaigns
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-3.05, WP-2.39, WP-2.29 |
| Chapters | [`16`](./16-outreach.md) §4.4, §4.12; [`19`](./19-admin-app.md) §7.2 (`/campaigns`); [`04`](./04-api.md) §12 (`outreach.campaign.refresh`), §16 |
| Requirements | OUT-058, OUT-059 |
| Needs from the owner | — |

**Build:**
- `campaigns` with audience, brief of at most 4,000 characters, optional offer, control share and schedule, and the states of 16 §4.12; the flag `outreach.campaigns` and the entitlement `campaigns.enabled` from Grow.
- „Beispiele“: three metered, unstored sample drafts for the most different matched people.
- Starting a campaign materialising one `campaign_recipients` row per customer, once, drawing the control share, every recipient getting an own draft and Desk item of kind `campaign_mail` (OUT-058).
- `outreach.campaign.refresh` nightly: gates re-checked, lost recipients `excluded` with the reason, at most `daily_draft_limit` new items a day, top value tier first; the start dialog stating recipients, days of review and allowance use (OUT-059).
- `/campaigns` and `/campaigns/:id`: audience, brief, offer, schedule and results.

**Done when:**
- A campaign started twice materialises its recipients once.
- With `daily_draft_limit` 50 and 120 recipients, the third night creates the last 20 items.
- The start dialog's figures match the preview and the remaining allowance.

### WP-3.23 — Keyboard review mode and bulk actions
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-3.03, WP-2.35 |
| Chapters | [`16`](./16-outreach.md) §4.7; [`19`](./19-admin-app.md) §4.8 |
| Requirements | OUT-030, OUT-031, ADM-039, ADM-040 |
| Needs from the owner | — |

**Build:**
- The keyboard mode of 16 §4.7 behind `admin.keyboard_mode`, with the keys the spike confirmed: a single key per review action, inactive in text fields, dialogs and menus and with a modifier held (OUT-030, ADM-039); `F` applying the first fix; undo for 10 seconds; the next item prefetched.
- Every shortcut with a visible control of the same effect, a per-member switch to turn shortcuts off, and the sheet `?` generated from `packages/ui/shortcuts.ts` (ADM-040).
- Bulk actions in the list limited to skip, snooze and assign for up to 200 items and regenerate for up to 50 after a confirmation with the count, keyed by item id (OUT-031).
- The end-of-queue summary with decisions and median seconds per approval.

**Done when:**
- Typing `S` in a text field of the editor skips nothing.
- A bulk request naming an approval is refused; a regenerate for 51 items is refused.
- With shortcuts switched off no single key acts, and every action stays reachable by its control.

### WP-3.24 — Domain Connect in the sending-domain wizard
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-3.07, WP-2.07 |
| Chapters | [`17`](./17-messaging.md) §4.4, §10 |
| Requirements | MSG-015 |
| Needs from the owner | The template admitted at the DNS hosts the spike names |

**Build:**
- The platform's Domain Connect template, and the wizard offering it before the manual records where the detected DNS host accepts it (MSG-015), behind `mail.domain_connect`.
- The manual path unchanged as fallback, with the same record checks after the host's confirmation.
- A test proving that the template sets the same records as the manual path for the same mode.

**Done when:**
- A fixture DNS host that supports the template is offered Domain Connect first; one that does not sees the manual records.
- A domain set up through Domain Connect reaches `ready` only through the checks of MSG-010.

### WP-3.25 — The Shopify route: customer tags and metafields
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-3.03, WP-2.17, WP-2.15 |
| Chapters | [`14`](./14-customers.md) §4.11; [`16`](./16-outreach.md) §4.15; [`10`](./10-shopify-app.md) §4.9 |
| Requirements | CUS-060, CUS-061, CUS-062 |
| Needs from the owner | — |

**Build:**
- Customer tags written only through the outbox kind `customer.tags` with the full target set under `customers.shopify_tag_prefix`, so tags without the prefix stay untouched (CUS-060); the segments of 16 §4.15.
- Tags and metafields written only while the route setting `outreach.route.shopify_tags` is on, switched on by an owner or admin, and cleared when it is switched off, when the person objects to profiling, or when the person's consent is not `subscribed`: such a person gets the empty tag set and the five metafields are cleared (CUS-061); flags `customers.writeback` and `outreach.email_tool_route`.
- Customer metafields holding only lifecycle stage, value tier, next reorder date, last consultation date and need keys (CUS-062).

**Done when:**
- A merchant's own tag without the prefix survives every push.
- Switching the route off queues the empty target set for every pushed customer.
- A profiling objection, an unsubscribe and a suppression each clear the person's tags and metafields.

### WP-3.26 — Erasure at Shopify and evidence from the e-mail tool
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-2.15, WP-2.02, WP-3.07 |
| Chapters | [`15`](./15-trust.md) §4.8, §4.11; [`10`](./10-shopify-app.md) §4.2, §4.9 (`customer.erasure`) |
| Requirements | TRU-051 |
| Needs from the owner | — |

**Build:**
- The optional scope `write_customer_data_erasure`, which joins in phase 3 (10 §4.2), requested through the scope update of WP-2.06; without it the forwarding is skipped and Health names the missing grant.
- Erasure started outside Shopify, where the shop's setting allows, pushing `unsubscribed` and then requesting Shopify's erasure (`customerRequestDataErasure`, outbox kind `customer.erasure`); erasure started by Shopify never asking Shopify again (TRU-051).
- The tombstone deleted 30 days after Shopify confirmed the erasure (15 §4.11).
- Step 5 of 15 §4.8: an export from the merchant's e-mail tool (address, opt-in time, confirmation time, IP, form) upgrading matching persons to `doi_proven` under a further attestation.

**Done when:**
- An erasure from `/d/` ends with the Shopify erasure requested once; a `customers/redact` erasure requests nothing.
- An e-mail-tool export without the attestation upgrades nobody.

### WP-3.27 — Customer account extension, proof level 3 and order status
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-3.03, WP-2.13, WP-2.18, WP-1.53 |
| Chapters | [`10`](./10-shopify-app.md) §4.10; [`21`](./21-auth.md) §4.6; [`15`](./15-trust.md) §4.4, §4.10; [`11`](./11-advisor.md) §4.5 (tool 13) |
| Requirements | — |
| Needs from the owner | — |

**Build:**
- `extensions/customer-account` with the consent block (placement `account_extension`) and the person's data requests: export and erasure without a mail round trip.
- Proof level 3 `customer_account` from the extension's token as the spike verified, in `resolveShopperProof`.
- `get_order_status` (tool 13) for the customer's own orders at proof level 3, behind `advisor.order_status`, with the optional scope `read_fulfillments`.
- The advice history the extension lists in 10 §4.10 is not built (see the gaps).

**Done when:**
- A consent change in the customer account writes one `consent_events` row with source `account_extension`.
- `get_order_status` is not offered below proof level 3 and never returns another customer's order.

### WP-3.28 — Admin blocks
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-3.03, WP-2.23 |
| Chapters | [`19`](./19-admin-app.md) §7.6; [`10`](./10-shopify-app.md) §4.10; [`21`](./21-auth.md) §4.2 |
| Requirements | ADM-052 |
| Needs from the owner | — |

**Build:**
- `extensions/admin-blocks` with the profile summary on Shopify's customer and order pages, behind `admin.blocks`.
- The block applying the viewer's permissions, staying under 64 KB and containing no promotion (ADM-052).
- The block's token verified as the spike found (21 §10), and the summary shown only while `trust.mayPersonalise` with use `profile` holds.

**Done when:**
- A staff member without `customers.contact.view` sees no contact datum in the block.
- The block's payload stays under 64 KB for the largest fixture customer.

### WP-3.29 — Published answers on product pages
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-3.10, WP-3.03, WP-1.08, WP-1.34 |
| Chapters | [`13`](./13-brain.md) §4.10, §4.13; [`10`](./10-shopify-app.md) §4.11; [`12`](./12-widget.md) §4.8 |
| Requirements | BRN-060..BRN-063, BRN-070 |
| Needs from the owner | — |

**Build:**
- Publishing an answer as a version equal to the current published version plus that answer, so unrelated draft changes stay unpublished (BRN-060).
- Product-linked answers written to `$app.advisor_answers` through the Shopify outbox, at most 20 per product, newest first (BRN-061), with the scope the spike found; the published-answers block of the theme extension.
- `brain.answer.translate`: a failed translation never blocking publishing, the answer published in the languages present (BRN-062).
- A published answer surviving the erasure of its source conversation, the link to it removed (BRN-063).
- Publishing refused when question or answer matches the personal-data check (the masks of ADV-058 plus names, order numbers and postal addresses); the erasure of a source conversation re-running the check on the published question, a hit unpublishing the entry and notifying the members (BRN-070).

**Done when:**
- Publishing writes at most 20 entries per product, and the last unpublish writes `[]`.
- A draft change made before the publish stays unpublished.
- Erasing the source conversation keeps the answer and removes the link; when the re-run check hits, the entry is unpublished and the members are notified.
- A question or answer holding an order number is refused at publishing.

### WP-3.30 — OpenAPI, breaking-change checks and the API reference
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-3.15, WP-1.91 |
| Chapters | [`31`](./31-docs.md) §4.8, §4.9; [`42`](./42-quality.md) §4.11; [`12`](./12-widget.md) §6.4 |
| Requirements | QA-020, DOC-017, WGT-062 |
| Needs from the owner | — |

**Build:**
- `pnpm api:openapi` generating `packages/contracts/openapi/public-v1.json`, CI failing when the committed file differs from a fresh generation; the API reference and the webhook catalogue rendered from it (DOC-017).
- CI failing on a breaking change against the last published version (QA-020).
- The same additive-only check for the widget's public JavaScript API within a major version (WGT-062).

**Done when:**
- Removing a field from a response fails CI with the breaking-change check.
- A hand edit of `public-v1.json` fails CI.
- Removing a method of the widget's public JavaScript API fails CI.

### WP-3.31 — Outgoing webhooks
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-3.15, WP-2.39, WP-0.40 |
| Chapters | [`04`](./04-api.md) §10; [`40`](./40-infrastructure.md) §4.4, §10; [`21`](./21-auth.md) §4.9 |
| Requirements | — |
| Needs from the owner | One egress rule for merchant endpoints: any public host on port 443, private addresses refused (O44 c, default) |

**Build:**
- `webhook_endpoints` created on `/settings/integrations` (`https://` only, events, a signing secret shown once and stored envelope-encrypted) and `webhook_deliveries` with one row per endpoint and event.
- `platform.events.dispatch` delivering the four event types of 04 §10 with ids and keys only, signed with `Webhook-Id`, `Webhook-Timestamp` and `Webhook-Signature`, timeout 10 seconds, retries after 1 minute, 10 minutes, 1 hour, 6 hours and 24 hours, then `failed`.
- The egress rule of O44 (c) in `infra/egress.yaml`, used only by the webhook delivery.
- A reference receiver in the developer docs' examples that verifies the signature in constant time and deduplicates by `Webhook-Id`.

**Done when:**
- An endpoint resolving to a private address is refused at delivery.
- A receiver returning 500 gets five more attempts on the schedule, then the delivery is `failed`.
- `outreach.signal.detected` is never delivered for a held-out run.

### WP-3.32 — Self-service interview and rehearsal
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-3.20, WP-1.84, WP-1.39 |
| Chapters | [`13`](./13-brain.md) §4.8, §4.9; [`22`](./22-billing.md) §4.5, §4.15 |
| Requirements | BRN-041 |
| Needs from the owner | — |

**Build:**
- The interview and the rehearsal run by the merchant alone, with „Später fortsetzen“ in the interview.
- A self-service rehearsal starting only when `billing.checkAllowance` allows its size on the meter `rehearsal_conversations`, each simulated conversation counted through `billing.count` before it starts, the run stopping when the allowance is used up (BRN-041).
- The rehearsal allowance shown before the start and on the plan screen.

**Done when:**
- A rehearsal larger than the remaining allowance does not start and says why.
- A run that uses up the allowance stops after the last counted conversation, with its partial result kept.

### WP-3.33 — The Klaviyo route
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-3.07, WP-3.25 |
| Chapters | [`16`](./16-outreach.md) §4.15; [`41`](./41-privacy-security.md) §4.5, §4.15; [`15`](./15-trust.md) §4.15 |
| Requirements | OUT-062, OUT-063, OUT-064, SEC-016 |
| Needs from the owner | Whether the route is offered (O27, default built and off) and the lawyer's L15 |

**Build:**
- `integration_connections` with the Klaviyo key envelope-encrypted, and `packages/integrations` with the Klaviyo adapter behind `outreach.klaviyo` and the entitlement `campaigns.email_tool_route`.
- The connector off until an owner attests Klaviyo as the merchant's own processor and names its country (SEC-016, attestation `email_tool_klaviyo`).
- Every push a target-state row in `integration_outbox`, sent by `outreach.integration.push` with the Shopify outbox's retry policy (OUT-064), covering only persons whose consent is `subscribed`, a consent change removing the pushed values (OUT-062).
- No push containing conversation text, mail text, profile text, an amount or a discount code (OUT-063).

**Done when:**
- The adapter passes its contract tests against recorded Klaviyo shapes.
- An unsubscribe queues the removal of the person's pushed values.
- A schema test of the push payload fails when a text or amount field is added.

### WP-3.34 — Shopify Flow triggers
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-3.31, WP-3.03 |
| Chapters | [`04`](./04-api.md) §10; [`10`](./10-shopify-app.md) §4.9, §4.10; [`16`](./16-outreach.md) §4.15 |
| Requirements | — |
| Needs from the owner | — |

**Build:**
- `extensions/flow` with one trigger per handle: `consultation_finished`, `signal_detected`, `personal_mail_sent`, `offer_redeemed`.
- Each firing a `shopify_outbox` row of kind `flow.trigger` whose `subject_key` is the outbox event id, carrying ids and keys only under Shopify's 50,000-byte limit.
- The triggers off until an owner or admin switches the route on (16 §4.15); no Flow actions.

**Done when:**
- Two events never collapse into one outbox row.
- A trigger payload test fails when a personal field is added.

### WP-3.35 — The website for self-service
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-3.01, WP-3.18, WP-3.19, WP-1.29, WP-1.50 |
| Chapters | [`30`](./30-site.md) §4.3, §4.5, §4.9; [`22`](./22-billing.md) §4.12 |
| Requirements | WEB-023, WEB-047 |
| Needs from the owner | Pilot results and quotes, the install-time figure, comparison pages and named competitors (O40 d, O40 e, O40 g) |

**Build:**
- Self-service plan buttons through the install link, and top-ups, trial, extra shops and the yearly price shown only while their mirrors are on (WEB-023).
- The comparison pages of 30 §4.9, first a category page; every comparison claim with a source and a check date, a page unchecked for 120 days leaving the build and the sitemap (WEB-047).
- The phase 3 content of the landing and pricing pages, including the FAQ lines marked P3.

**Done when:**
- A build with `billing.trial` off shows no trial line.
- A comparison page whose check date is 121 days old is absent from the build and the sitemap.

### WP-3.36 — Size M and load profile M
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-2.45, WP-3.22 |
| Chapters | [`40`](./40-infrastructure.md) §4.1, §4.13, §4.17; [`42`](./42-quality.md) §4.9, §4.15 |
| Requirements | — |
| Needs from the owner | Size M ordered (O10, O39); its cost of about €343 a month accepted ([`40`](./40-infrastructure.md) §4.17) |

**Build:**
- Production moved to size M of 40 §4.1 (two `app` nodes, one `work` node, the larger database pair) through infrastructure as code, with the capacity register updated.
- Load profile M with 50 seeded shops, the soak of 8 hours and the spike of 42 §4.9, in the `load` environment.
- The field budgets of 42 §4.15 measured over 28 days in production.

**Done when:**
- Profile M, the soak and the spike pass the criteria of 42 §4.9, with the reports in `docs/qa/`.
- Production runs at size M with no budget breach for 28 days.

### WP-3.37 — External penetration test
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-3.15, WP-3.31, WP-3.27 |
| Chapters | [`41`](./41-privacy-security.md) §4.18 |
| Requirements | SEC-048 |
| Needs from the owner | The tester, budget and date (O18, O36 e) |

**Build:**
- Two synthetic shops on staging with every phase 3 surface and test accounts for a grey-box test.
- The scope of 41 §4.18 handed to the tester: edge, widget, app, sign-in, isolation, injection, link hosts, webhooks and exposed infrastructure.
- Every finding rated medium or higher fixed and retested before the listing becomes public (SEC-048); the findings in the security register.

**Done when:**
- The tester's retest confirms every medium or higher finding as fixed, recorded in `docs/qa/`.
- No finding rated medium or higher is open when WP-3.40 starts.

### WP-3.38 — Help centre and developer documentation for phase 3
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-3.30, WP-3.34, WP-3.22, WP-3.11 |
| Chapters | [`31`](./31-docs.md) §4.2, §4.8, §4.16; [`12`](./12-widget.md) §6.4 |
| Requirements | — |
| Needs from the owner | The help-desk decision; agency interviews (O17) for the agency guide |

**Build:**
- The help pages of 31 §4.2 marked P3 (campaigns, open questions, suggestions, guided selling, integrations, keyboard mode, top-ups and trial), in German and English, linked from their screens.
- The developer pages for the public API, webhooks (`webhooks/overview`, `webhooks/events`), Flow triggers and the widget's `::part` hooks.
- The help-desk decision as an ADR; the agency guide only if O17 asks for it.

**Done when:**
- `pnpm docs:check` is green, and every phase 3 screen's help link resolves in both languages.
- The webhook pages are generated from the OpenAPI `webhooks` section.

### WP-3.39 — The App Store listing
| | |
| --- | --- |
| Size | M (about a day) |
| Depends on | WP-3.35, WP-1.97 |
| Chapters | [`30`](./30-site.md) §4.3, §4.16; [`10`](./10-shopify-app.md) §4.14 |
| Requirements | WEB-008 |
| Needs from the owner | The listing texts, screenshots and the switch to public visibility |

**Build:**
- The listing text in `apps/site/src/content/listing/{en,de}.md` for the public listing, with screenshots of phase 3 screens.
- The site state `listed`, whose build fails unless `install_url` starts with `https://apps.shopify.com/` (WEB-008).
- The listing's limits, badges and UTM parameters as 30 §10 asks to verify.

**Done when:**
- A `listed` build with another `install_url` fails.
- The listing texts pass the site checks in both languages.

### WP-3.40 — Public-listing checklists and gate G3
| | |
| --- | --- |
| Size | L (about two days) |
| Depends on | WP-3.37, WP-3.36, WP-3.16, WP-3.17, WP-3.39, WP-3.38, WP-3.20, WP-3.23 |
| Chapters | [`42`](./42-quality.md) §4.17; [`41`](./41-privacy-security.md) §4.19, §10; [`10`](./10-shopify-app.md) §4.14; [`30`](./30-site.md) §4.16 |
| Requirements | — |
| Needs from the owner | Every question of 41 §10 answered (O6); Shopify's review of the public listing; the manual checks of the owner table |

**Build:**
- The public-listing checklist of 41 §4.19 and the G3 column of 42 §4.17 as one gate file in `docs/qa/`: P0 to P3 traced with 14 days of green pipelines, all journeys, load M with soak and spike, 28 days of field budgets, the staging drill within 90 days, launch packs, every screen and the site with screen readers, at most 15 `sev3`, every mail design in real clients.
- Register, measures, statement, security policy and accessibility statement on the website; switching tested on a large shop; notice templates reviewed.
- The listing switched to public and the site state to `listed` only by that pull request.

**Done when:**
- Every line of the public-listing checklist and of the G3 column is ticked with evidence.
- The listing is public and the site's install button leads to it.

## 7. Phase 4 — Widening

Phase 4 widens a product that is already public: further languages and markets, autopilot for proven plays, inbound replies and letters, voice, pack plays and contributed rules, size L, and channels Shopify may open later ([`01`](./01-foundation.md) §10, [`02`](./02-product.md) §7). This plan gives it only a milestone table and one stub per package; each stub is split into sized packages in the format of sections 5 and 6 when its turn comes, after the owner's decision it names.

**Exit rule.** Phase 4 has no common exit gate (PG26). Each package closes on its own when the G3 column of [`42`](./42-quality.md) §4.17 holds for its area: its requirements traced, its journeys and evaluation sets green, the failure suite green, screen readers on its screens, its mail designs in real clients, no open `sev1` or `sev2`, and, where it processes personal data in a new way, a line of its own added to the checklists of [`41`](./41-privacy-security.md) §4.19 and ticked. 42 §4.17 records this rule before the first phase 4 package starts.

### 7.1 Milestones

| Milestone | Name | Outcome | Work packages (wave) | Waves | Closing check | Owner prerequisites |
| --- | --- | --- | --- | --- | --- | --- |
| M4.1 | Autopilot, replies and letters | Proven plays send without a click under sampled review, customers' replies reach the Desk, and letters become a channel. | WP-4.01 (A), WP-4.02 (A), WP-4.03 (A) | A | The exit rule above, per package | Autopilot thresholds (O26); the letter vendor ([`17`](./17-messaging.md) §10) |
| M4.2 | Languages and countries | Shoppers are advised in further EU languages, and further countries are served. | WP-4.04 (A) | A | The exit rule above, with the language's own evaluation set | Countries and languages (O14); legal texts per language (O6) |
| M4.3 | Advice and Brain | Pack plays, a seasonal calendar and contributed rules join the library, effects are compared across shops, and voice, store suggestions and agent channels exist where decided. | WP-4.05 (A), WP-4.06 (B), WP-4.07 (B), WP-4.08 (A), WP-4.09 (A), WP-4.10 (A) | A–B | The exit rule above, per package | Product decisions per stub; L18 for images (O6) |
| M4.4 | Scale and partners | Production runs at size L with a dedicated database for one tenant where sold, and agencies get a ledger if they asked for one. | WP-4.11 (A), WP-4.12 (A) | A | Load profile L passes ([`42`](./42-quality.md) §4.9) | Size L ordered (O10, O39); agency demand (O17) |

### 7.2 What the owner must have ready

| What | Question | Needed by | Lead time | Owner effort (days) |
| --- | --- | --- | --- | --- |
| The autopilot thresholds and the lawyer's L10 on autopilot | O26, O6 | WP-4.01 | With pilot data | 0.5 |
| The letter vendor, examined for an EU data flow, and how a postal address may be obtained (see the gaps) | — ([`17`](./17-messaging.md) §10), O34 | WP-4.03 | Weeks | 1 |
| Each further language or country: consent texts and legal pages from the lawyer, the policy review, the pack translation and an evaluation set; a help-centre language only by a new decision | O14, O6, O20 | WP-4.04 | Weeks per language | 2 |
| Whether any feature generates images, and the lawyer's L18 | O6 | WP-4.10 | — | 0.25 |
| Voice, the physical-store suggestion and agent channels as product decisions | — ([`02`](./02-product.md) §7) | WP-4.07, WP-4.08, WP-4.09 | — | 0.5 |
| Size L ordered; production at size L costs about €775 a month and staging and CI €116 ([`40`](./40-infrastructure.md) §4.17) | O10, O39 | WP-4.11 | Days | 0.25 |
| Agency demand from the interviews | O17 | WP-4.12 | — | 0.25 |

### WP-4.01 — Autopilot for proven plays
**Chapters:** [`16`](./16-outreach.md) §4.16; [`19`](./19-admin-app.md) §1; [`22`](./22-billing.md) §1. **Requirements:** OUT-065..OUT-068. **Depends on:** WP-2.39, WP-2.34, WP-3.23. A per-play policy `shop_plays.autopilot`, switched by an owner or admin with an attestation while the play qualifies; only unedited drafts whose every check is `ok`, recorded with `mode = autopilot`; a keyed sample of at least 10 % to manual review; breakers that switch it off and notify; flag `outreach.autopilot`, entitlement `desk.autopilot` (Scale).

### WP-4.02 — Customers' replies as Desk items
**Chapters:** [`17`](./17-messaging.md) §4.13; [`16`](./16-outreach.md) §4.4. **Requirements:** MSG-054. **Depends on:** WP-2.11, WP-2.31. `inbound_messages` with the sender encrypted, matching to the outbound message by `In-Reply-To` or `References` only, HTML sanitising, a `mailto:` unsubscribe address, and Desk items of kind `reply` with reply drafts.

### WP-4.03 — Letters as a channel
**Chapters:** [`17`](./17-messaging.md) §4.13, §10; [`22`](./22-billing.md) §1. **Requirements:** —. **Depends on:** WP-2.39, WP-2.21. The port `LetterProvider` in `packages/mail/letters`, the letter order as idempotency anchor, the gate chain with postal rules, and the letters add-on; blocked until the vendor and the source of the postal address are decided (see the gaps).

### WP-4.04 — Further shopper languages and countries
**Chapters:** [`02`](./02-product.md) §4.5; [`11`](./11-advisor.md) §4.8; [`15`](./15-trust.md) §4.7; [`30`](./30-site.md) §1; [`31`](./31-docs.md) §1. **Requirements:** PRD-029. **Depends on:** WP-3.09, WP-3.17. A language switched on by `i18n.shopper.<lang>` only when its catalogs, consent texts, pack translation and evaluation set exist; further countries as reviewed policy rows; site and help-centre languages only by a new decision.

### WP-4.05 — Pack plays, seasonal calendar and contributed rules
**Chapters:** [`13`](./13-brain.md) §1, §4.11; [`16`](./16-outreach.md) §1; [`02`](./02-product.md) H4. **Requirements:** —. **Depends on:** WP-3.21, WP-3.12. Plays shipped in packs, a seasonal calendar, and merchant-contributed rules that enter the next pack version after review.

### WP-4.06 — Effects of library rules across shops
**Chapters:** [`18`](./18-proof.md) §1, §4.10; [`02`](./02-product.md) H3, H4. **Requirements:** —. **Depends on:** WP-3.13, WP-3.12, WP-4.05. Effects of items with a `library_key` compared across contributing shops, under the pooling clearance and the minimums of PRD-038.

### WP-4.07 — Voice
**Chapters:** [`11`](./11-advisor.md) §1; [`12`](./12-widget.md) §1; [`02`](./02-product.md) §7. **Requirements:** —. **Depends on:** WP-4.04. Spoken advice in the widget; no behaviour is specified yet beyond the phase entry.

### WP-4.08 — Suggestion of a physical store
**Chapters:** [`02`](./02-product.md) §7. **Requirements:** —. **Depends on:** —. A capability of the proof of concept postponed to phase 4 (O13); no behaviour is specified yet.

### WP-4.09 — Brain for external agent channels
**Chapters:** [`13`](./13-brain.md) §1; [`02`](./02-product.md) §7. **Requirements:** —. **Depends on:** WP-3.29. The published Brain offered to agent channels only if Shopify offers a way.

### WP-4.10 — Marking of generated images
**Chapters:** [`41`](./41-privacy-security.md) §4.13. **Requirements:** SEC-042. **Depends on:** —. Signed provenance metadata, an imperceptible watermark and a visible label on every generated image; built only together with a feature that generates images, which no chapter specifies yet (see the gaps).

### WP-4.11 — Size L, load profile L and a dedicated database
**Chapters:** [`40`](./40-infrastructure.md) §1, §4.1, §4.18; [`42`](./42-quality.md) §4.9; [`04`](./04-api.md) §16 (`platform.dedicated_database`). **Requirements:** —. **Depends on:** WP-3.36. Production at size L, load profile L at ten times M, and one tenant on its own database for Enterprise (see the gaps on its phase).

### WP-4.12 — Partner ledger for agencies
**Chapters:** [`22`](./22-billing.md) §4.16; [`02`](./02-product.md) §7. **Requirements:** —. **Depends on:** WP-3.19. A ledger for agencies, built only if the interviews of O17 confirm demand.

## 8. Requirement coverage

The table counts, per requirement prefix, the ids each phase holds in section 3 of the chapters, and the packages that name them: for phases 0 and 1 their number (part 1 lists them), for phases 2 to 4 the packages themselves.

| Prefix | Chapter | P0 | P1 | P2 | P3 | P4 | Ids | Packages of phases 0 and 1 (number) | Packages of phases 2 to 4 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PRD | 02 | 0 | 33 | 6 | 5 | 1 | 45 | 18 | WP-2.25, WP-2.28, WP-3.09, WP-3.12, WP-3.13, WP-3.21, WP-4.04 |
| SHP | 10 | 32 | 24 | 3 | 0 | 0 | 59 | 13 | WP-2.06, WP-2.15, WP-2.19 |
| ADV | 11 | 9 | 67 | 3 | 1 | 0 | 80 | 17 | WP-2.24, WP-3.09 |
| WGT | 12 | 0 | 60 | 1 | 2 | 0 | 63 | 10 | WP-2.18, WP-3.11, WP-3.30 |
| BRN | 13 | 1 | 52 | 1 | 16 | 0 | 70 | 9 | WP-2.34, WP-3.02, WP-3.10, WP-3.11, WP-3.12, WP-3.29, WP-3.32 |
| CUS | 14 | 0 | 16 | 41 | 6 | 0 | 63 | 5 | WP-2.06, WP-2.09, WP-2.12, WP-2.13, WP-2.14, WP-2.17, WP-2.22, WP-2.23, WP-2.24, WP-2.27, WP-2.33, WP-3.08, WP-3.25 |
| TRU | 15 | 0 | 59 | 10 | 2 | 0 | 71 | 12 | WP-2.02, WP-2.09, WP-2.13, WP-2.15, WP-2.21, WP-3.21, WP-3.26 |
| OUT | 16 | 0 | 0 | 53 | 11 | 4 | 68 | 0 | WP-2.21, WP-2.25, WP-2.28, WP-2.29, WP-2.31, WP-2.33, WP-2.34, WP-2.35, WP-2.36, WP-2.37, WP-2.39, WP-2.41, WP-2.42, WP-2.43, WP-3.05, WP-3.21, WP-3.22, WP-3.23, WP-3.33, WP-4.01 |
| MSG | 17 | 0 | 32 | 21 | 1 | 1 | 55 | 6 | WP-2.07, WP-2.10, WP-2.11, WP-2.16, WP-2.19, WP-2.20, WP-3.24, WP-4.02 |
| PRF | 18 | 0 | 26 | 15 | 5 | 0 | 46 | 5 | WP-2.04, WP-2.20, WP-2.32, WP-2.37, WP-2.43, WP-2.44, WP-3.12, WP-3.13, WP-3.14 |
| ADM | 19 | 0 | 46 | 3 | 3 | 0 | 52 | 11 | WP-2.08, WP-2.27, WP-2.37, WP-3.23, WP-3.28 |
| ONB | 20 | 0 | 49 | 10 | 2 | 0 | 61 | 9 | WP-2.26, WP-2.40, WP-3.20 |
| AUT | 21 | 35 | 23 | 11 | 1 | 0 | 70 | 19 | WP-2.05, WP-2.08, WP-3.15 |
| BIL | 22 | 0 | 36 | 4 | 8 | 0 | 48 | 5 | WP-2.25, WP-2.28, WP-2.33, WP-2.39, WP-3.01, WP-3.18 |
| WEB | 30 | 0 | 45 | 0 | 3 | 0 | 48 | 7 | WP-3.35, WP-3.39 |
| DOC | 31 | 5 | 41 | 0 | 1 | 0 | 47 | 15 | WP-3.30 |
| OPS | 40 | 37 | 13 | 1 | 1 | 0 | 52 | 20 | WP-2.10, WP-3.16 |
| SEC | 41 | 14 | 35 | 0 | 2 | 1 | 52 | 32 | WP-3.33, WP-3.37, WP-4.10 |
| QA | 42 | 28 | 27 | 0 | 1 | 0 | 56 | 28 | WP-3.30 |
| All | | 161 | 684 | 183 | 71 | 7 | 1106 | | |

The table and the check below come from this script, saved as `cov.sh` and run on 17 December 2026 in `docs/saas` over the chapters and both part files. It takes each id and its tag from the requirement lines of the chapters, reads every package's Requirements row and every phase 4 stub's Requirements entry, and expands ranges.

```sh
# Requirement coverage of the plan. Run in docs/saas: sh cov.sh 50-part1.md 50-part2.md
{ grep -oE '^- \*\*[A-Z]{2,4}-[0-9]{3}[^[]*\[P[0-4]\]' 02-product.md [1-4][0-9]-*.md |
    sed -E 's/^([0-9]{2})-[^:]*:- \*\*([A-Z]+-[0-9]+).*\[P([0-4])\]$/R \2 \3 \1/'
  awk '/^### WP-[0-9]\.[0-9][0-9]/ { wp = $2 }
    /^\| Requirements \|/ { s = $0; sub(/^\| Requirements \| /, "", s); sub(/ \|$/, "", s); print "W", wp, s }
    /^\*\*Chapters:\*\*.*\*\*Requirements:\*\*/ { s = $0; sub(/.*\*\*Requirements:\*\* /, "", s)
      sub(/\. \*\*Depends on:.*/, "", s); print "W", wp, s }' "$@"
} | awk '
function add(id) { cnt[id]++; at[id] = at[id] " " wp
  if (!(id in ph)) { unknown = unknown " " id; return }
  p = pre[id]; if (!((p, wp) in seen)) { seen[p, wp] = 1; list[p, wph] = list[p, wph] ", " wp; nw[p, wph]++ }
  if (ph[id] != wph) dev[ph[id] "->" wph] = dev[ph[id] "->" wph] " " id }
$1 == "R" { ph[$2] = $3; split($2, a, "-"); pre[$2] = a[1]; chap[a[1]] = $4
  if (!(a[1] in tot)) order[++np] = a[1]; tot[a[1]]++; n[a[1], $3]++; ids[++ni] = $2; next }
$1 == "W" { wp = $2; wph = substr(wp, 4, 1); $1 = $2 = ""; m = split($0, t, /[ ,]+/)
  for (i = 1; i <= m; i++) {
    if (t[i] == "" || t[i] == "—") continue
    if (t[i] ~ /^[A-Z]+-[0-9]+\.\.[A-Z]+-[0-9]+$/) { split(t[i], r, /\.\./); q = substr(r[1], 1, index(r[1], "-"))
      for (k = substr(r[1], length(q) + 1) + 0; k <= substr(r[2], length(q) + 1) + 0; k++) add(sprintf("%s%03d", q, k)) }
    else if (t[i] ~ /^[A-Z]+-[0-9]+$/) add(t[i]); else bad = bad " " wp ":" t[i] } }
END {
  print "| Prefix | Chapter | P0 | P1 | P2 | P3 | P4 | Ids | Packages of phases 0 and 1 (number) | Packages of phases 2 to 4 |"
  print "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |"
  for (j = 1; j <= np; j++) { p = order[j]; l = substr(list[p, 2] list[p, 3] list[p, 4], 3)
    printf "| %s | %s | %d | %d | %d | %d | %d | %d | %d | %s |\n", p, chap[p], n[p, "0"], n[p, "1"], n[p, "2"], n[p, "3"], n[p, "4"], tot[p], nw[p, 0] + nw[p, 1], (l == "" ? "—" : l)
    for (k = 0; k <= 4; k++) { N[k] += n[p, k]; W[k] += nw[p, k] } T += tot[p] }
  printf "| All | | %d | %d | %d | %d | %d | %d | | |\n", N[0], N[1], N[2], N[3], N[4], T
  for (i = 1; i <= ni; i++) { id = ids[i]; if (!cnt[id]) miss[ph[id]] = miss[ph[id]] " " id; if (cnt[id] > 1) dup = dup " " id ":" at[id] }
  for (k = 0; k <= 4; k++) printf "check: P%d ids in no package:%s\n", k, (miss[k] == "" ? " none" : miss[k])
  printf "check: ids in more than one package:%s\ncheck: ids in no chapter:%s\ncheck: unreadable tokens:%s\n", (dup == "" ? " none" : dup), (unknown == "" ? " none" : unknown), (bad == "" ? " none" : bad)
  for (d in dev) printf "check: named in a package of another phase (tag->phase) %s:%s\n", d, dev[d] }'
```

**Result of the check.**

- Phases 2 to 4: every one of their 261 ids (183 of phase 2, 71 of phase 3, 7 of phase 4) is named in exactly one package; none is in no package.
- No id is named twice, every named id exists in a chapter, and every entry of a Requirements row reads as an id or a range.
- Named outside their tagged phase: 21 P1 ids in phase 0, as part 1 records; no id is named in a phase later than its tag.
- The chapters changed after part 1 was written. CUS-063 (P2) and BRN-070 (P3) are new and named in WP-2.27 (prepared by WP-2.17) and WP-3.29 (prepared by WP-3.10); SEC-040 moved from P2 to P1 and ADV-073 from P0 to P1; TRU-069, MSG-055 and OPS-094 (P1) and AUT-067 and AUT-068 (P0) are new. Part 1 names them as PG33 and PG34 settle: AUT-067 in WP-0.29, AUT-068 in WP-0.15, MSG-055 and SEC-040 in WP-1.10, TRU-069 in WP-1.42 and OPS-094 in WP-1.57; ADV-073 stays in WP-1.83. The last review fixes added AUT-069 (P0, WP-0.36), TRU-070 (P1, WP-1.63), TRU-071 (P1, WP-1.43), OPS-095 (P1, WP-1.62), SEC-052 (P1, WP-1.69), SHP-059 (P2, WP-2.19) and AUT-070 (P2, WP-2.08), and restored ONB-069 (P1, WP-1.59).
- In all, the chapters hold 1,106 ids: 161 of phase 0, 684 of phase 1, 183 of phase 2, 71 of phase 3 and 7 of phase 4.

## 9. Risks to the schedule

The ten things most likely to delay phases 2 and 3, roughly in the order in which they can first strike. Each has the signal that shows it early and the fallback that keeps the main branch releasable; no fallback widens a legal gate or a send gate.

| # | Risk | Early signal | Fallback |
| --- | --- | --- | --- |
| 1 | **Waiting times at Shopify.** Gate 2's access requests can be filed only after gate 1 is granted, whose review [`10`](./10-shopify-app.md) §4.14 plans at about 30 days with cooldowns after a rejection; level 2 and `read_all_orders` then wait for Shopify's assessment, whose length no chapter can promise. The public listing needs Shopify's review passed ([`41`](./41-privacy-security.md) §4.19). | Gate 1 not granted when phase 2 starts; no answer two weeks after WP-2.30 files; Shopify questions the reason given for a field. | Phase 2 is built and tested on development stores, which return the fields once the form is saved (10 §4.14); without `read_all_orders` the X-ray runs on `last_60_days` (CUS-034). Phase 3 packages depend on phase 2's packages, not on G2, so building goes on while only the pilots' go-live waits. |
| 2 | **The model evaluation fails.** G2 adds writer sets and G3 launch packs to the AI criteria ([`42`](./42-quality.md) §4.17); the EU route may write drafts that the checks block too often or that take too long. | Writer cases of WP-2.33 failing in the nightly run; a rising share of drafts `failed` after the retry (OUT-015) or held by a `blocked` check. | The route per role is configuration ([`11`](./11-advisor.md) §4.2; O8 default), so the writer's route changes without code. Until autopilot in phase 4 a member approves every mail, so a weaker writer slows review but sends nothing unchecked. O8 goes to the owner with the figures. |
| 3 | **Legal texts and the lawyer's answers arrive late.** G2 needs L10 to L12, L17 and L21; G3 needs L13 to L16 and every question of [`41`](./41-privacy-security.md) §10, the legal pages per country and each pilot's legal sign-off (O6). | No answer four weeks after asking (owner tables 5.2 and 6.2); a pilot's own legal texts not reviewed when M2.7 starts. | Every question has a default in 41 §10, and packages build against it (section 1, rule 10). Features whose default is "off" stay off: pooling (L13), Klaviyo (L15), soft opt-in (L17). Only the gate waits for the answer. |
| 4 | **Mail domain warm-up and the pilots' DNS.** A new sending domain reaches 400 mails a day only in its fourth week ([`17`](./17-messaging.md) §4.11), the records depend on each pilot's DNS contact, and complaints or bounces pause a shop (MSG-051). | A pilot's domain not `ready` a week after the wizard started; a stage step-up refused; a pause. | The domain wizard (WP-2.07, wave B) runs for each pilot as soon as it signs, long before the Desk is ready, so the warm-up overlaps the build; concierge mode walks the DNS contact through the records; G2's send of 10,000 mails is a lab load test, not a pilot's domain. Domain Connect arrives only in phase 3 (WP-3.24). |
| 5 | **Capacity at the hosting provider.** Hetzner had a capacity shortage in 2026 (O10); phase 3 needs size M for production and load profile M, about €343 a month for production and €82 for staging and CI ([`40`](./40-infrastructure.md) §4.17). | An order not delivered within days; capacity errors from `tofu apply` in `nbg1`. | Falkenstein (`fsn1`) when `nbg1` lacks capacity (O39 c); size M ordered when phase 3 starts (WP-3.36 is in wave C); size S keeps serving the pilots meanwhile. |
| 6 | **A single owner.** One full-time builder and no second person before phase 3 (O2): the owner reviews and merges every package (about 10 days in phase 2 and 8 in phase 3), does the owner tasks (about 9 and 13 days), runs the manual gate checks and looks after the pilots. | Pull requests waiting more than two working days for review; owner items past their "needed by"; the stand-in for incidents (O2 f) still unnamed when the SLO window of G2 starts. | Agents take other packages of the same wave (section 1, rule 2); a late owner item blocks only the packages that name it (rule 10); fewer packages in parallel rather than unreviewed merges; the second person of O2 (e) for phase 3. |
| 7 | **The calendar windows of the gates.** G2 needs requirements traced for 7 days, journeys green for 10 nights and SLOs over 30 days; G3 needs 14 days, 28 days of field budgets and a staging drill within 90 days (42 §4.17). No agent can shorten them, a red night restarts a streak, and the Black Week freeze in November (O19) stops releases. | A flaky journey in the nightly runs; an SLO burn alert inside the window; a gate date that falls in November. | Flaky tests are fixed first, as `sev3` within 10 working days ([`42`](./42-quality.md) §4.18); the windows start as soon as the last package a criterion needs is merged, not at the end of the phase; gate dates are planned outside the freeze. |
| 8 | **Vendor terms to verify at build time.** Lettermint's answers on its hosted unsubscribe link and on several hundred customer domains, and AhaSend's written EU promise (O28); Mistral's zero retention for OCR before documents in phase 3 (O36 a); Klaviyo's terms (O27); Domain Connect admission at each DNS host. | The spikes WP-2.03 and WP-3.07 find a term unconfirmed; no written answer within the 2–4 weeks of owner table 5.2. | The mail port keeps a second adapter ([`17`](./17-messaging.md) §4.1); a capability whose vendor is unconfirmed stays switched off (O36 a closes the AI route for shopper data until confirmed); without Domain Connect the manual records of the phase 2 wizard remain. |
| 9 | **Too few or too small outreach pilots.** The outreach pilot needs shops that sign its terms, name a person who approves mails every day and a DNS contact, and attest their consent evidence (O3); small shops leave X-ray figures and experiments below their minimum bases. | A pilot without an approving person or DNS contact when M2.3 closes; most X-ray figures showing „Noch zu wenig Daten“; an experiment whose sample estimate exceeds its time box. | G2 is recorded for the first outreach pilot (WP-2.47), so one signed shop suffices; verdicts are not a gate criterion, and small samples are shown as such, never padded; pooled results only once cleared (O16, L13). |
| 10 | **The external penetration test.** G3 requires SEC-048 closed: tester, budget and date (O18, O36 e), the test of [`41`](./41-privacy-security.md) §4.18, fixes and a retest. | No signed tester eight weeks before WP-3.37 can start; a `sev1` or `sev2` finding. | The tester is booked during phase 2 for the date WP-3.37's dependencies give; findings are fixed in packages split off as section 1, rule 9 allows; the public listing waits while the pilots go on under G2. |

## 10. Gaps found while planning

Gaps found while the plan was written; each names the packages concerned and how it is handled.

### Phases 0 and 1

Each gap (numbered PG to keep it apart from the gates G1 to G3) is closed in its owner chapter, by the package named, before that package's code is written (section 1, rule 4). "Open" in [`03`](./03-data-model.md) §19 and [`04`](./04-api.md) §21 and §23 refers to the lists there. The column Status, checked against the chapters on 17 December 2026, names the section that now states what the gap asked for (closed), the packages that settle it without a chapter change, or the question that waits for the owner.

**Contradictions between chapters**

| # | Gap | Packages | How this plan handles it | Status |
| --- | --- | --- | --- | --- |
| PG1 | AUT-032 says the proxy route "writes nothing", while 04 §3 has every valid bootstrap set `last_bootstrap_at`, which the embed check of ONB-047 reads | WP-1.08, WP-1.90 | Settled in 21 and 04 before WP-1.08: either a named exception for one timestamp or the embed check reads the bootstrap from an in-memory or log source | closed: 21 §3.5 (AUT-032 allows the one write of `last_bootstrap_at`) |

**Requirements whose phase does not match what they need**

| # | Gap | Packages | How this plan handles it | Status |
| --- | --- | --- | --- | --- |
| PG2 | ADV-073 is tagged P0, but measurements 4, 5 and 8 of 11 §4.17 need the guardrails and the turn loop of phase 1 | WP-0.49, WP-1.83 | Settled: WP-0.49 prepares ADV-073 with the measurements that need no guardrails; WP-1.83 builds it and completes the ADR before any shop goes `live` | closed: 11 §3.11 (ADV-073 tagged P1) |
| PG3 | 11 §4.17 measures on "one pilot pack" in phase 0, but pilot packs are written with signed pilots (O20) | WP-0.42, WP-1.83 | The synthetic `fixture` pack stands in; WP-1.83 repeats the measurement with the first pilot pack | settled in the plan: WP-0.42, WP-1.83 |
| PG4 | 11 §1 places the evaluation harness in phase 1, while 03 tags the evaluation tables P0 and ADV-073 needs measurements in phase 0 | WP-0.41, WP-1.78 | A minimal harness and measurement driver in phase 0; CI integration in phase 1 | settled in the plan: WP-0.41, WP-1.78 |
| PG5 | CUS-054 (P1) checks `trust.isErased` by Shopify customer id, but `erasure_tombstones` is tagged P2 in 03 | WP-1.22, WP-1.53, WP-2.02 | Settled: 03 and 15 moved `erasure_tombstones` to P1. WP-1.53 builds the table, writes it in `trust.erasePerson` and names CUS-054, whose check `linkVisitor` of WP-1.22 calls; WP-2.02 makes every sync and import ask `trust.isErased` (TRU-050) | closed: 03 §13, §16; 15 §1, §4.11 |
| PG6 | SEC-028 (P1) requires a "profile check", whose subject, customer profiles, arrives in phase 2 (CUS-045) | WP-0.06 | The pack check is built in phase 0; the profile check is built with the profiles in phase 2 and named in part 2 of this plan | settled in the plan: WP-0.06, WP-2.23 (part 2) |
| PG7 | PRD-035 to PRD-037 (P1) govern `pooled_contributions`, while 04 §12 writes pooled month rows only from P2 | WP-1.86 | The table, the opt-in and the switch are built in phase 1 with `proof.pooling` off; rows are written from phase 2 | closed: 18 §4.10; 03 §11 |
| PG8 | The compliance topics must be answered from phase 0 (SHP-026), but data requests (`dsr_requests`, TRU-040) arrive in phase 1 | WP-0.37, WP-1.53 | Phase 0 answers and audits "no personal data held", true while no module stores customer data | settled in the plan: WP-0.37, WP-1.53 |

**Missing definitions**

| # | Gap | Packages | How this plan handles it | Status |
| --- | --- | --- | --- | --- |
| PG9 | 40 places `mon-1` (VPN gateway and telemetry) only in project `prod`, while staging is a separate Hetzner project with its own network; how operators reach staging's private network and where its telemetry goes is not stated | WP-0.11, WP-0.24 | WP-0.11 settles it in 40 first (for example a WireGuard peer on the staging node and telemetry over verified TLS); `mon-1` is built in phase 0 with staging | closed: 40 §4.2 |
| PG10 | The operator task for a manual erasure at a mail provider (TRU-049) has no table and no screen (04 §23, open) | WP-1.53 | Defined in 15 and 03 before WP-1.53, for example as an alert with a runbook | closed: 15 §10 (default of O44 b); 19 §7.5 |
| PG11 | The Health checks „Widget sichtbar“ and „Kundenimport“ have no alert code, so a failing check writes no notification (04 §23, open) | WP-1.47 | One code per check, owned by the check's module, as 19 §10's default says | closed: 04 §18.2 (`widget.not_visible`, `customers.import_failed`) |
| PG12 | Seven runbooks named in 04 §18.4 lack their first steps (OPS-093) | WP-0.53 | Their owner chapters supply the steps before WP-0.53 closes | closed: section 8 of 10, 17, 19, 20 and 22; 40 §4.14; 04 §18.4 |
| PG13 | Columns of `organizations`, `shop_settings`, `shop_settings_history`, `feature_flags`, `shop_feature_flags` and `outbox_events` are not defined (03 §19, K14) | WP-0.09, WP-0.14, WP-0.20 | Defined in 03 by the package that creates each table | closed: 03 §3, §4, §6 (N3, N14, N15, N18) |
| PG14 | Where the purge order is stored (03 §19, K4; `shops.purge_due_at` in 04) | WP-0.37, WP-1.69 | 03 adopts the column of 04 | closed: 03 §3 (`shops.purge_due_at`, N6); 15 §4.14 |
| PG15 | How a mail-provider event finds its shop at intake, and where events of `platform_messages` go (03 §19, K8) | WP-1.42 | Defined in 17 before WP-1.42 | closed: 17 §4.10 |
| PG16 | Mail-provider payloads in `webhook_inbox` hold addresses that `trust.erasePerson` cannot find (K9); support requests are not reached by an erasure and `redactSupportText` leaves names (K11) | WP-1.42, WP-1.53, WP-1.49 | 15 extends the erasure plan or shortens the inbox window for mail payloads; O43 (g) covers support requests | closed: 17 §4.10, §5 (mail payloads); support requests: owner question O43 (g), built on its default |
| PG17 | Step keys of the wizards (03 §19, K13) | WP-1.59 | Defined in 20 before WP-1.59 | closed: 20 §5; 03 §18 (N22) |
| PG18 | Value sets of `infra_inventory.environment` (K16), `security_incidents.source` (K17), `notifications.subject_ref` (K18), `site_requests` options (K19, O43 h) and the shape of `subscriptions.terms` (K20) | WP-1.26, WP-1.62, WP-1.47, WP-1.51, WP-1.13 | Each package defines its values in 03 first | closed: 40 §5, 41 §5, 19 §5, 30 §5, 22 §5; 03 checks |
| PG19 | The search statement of 11 §4.7 has no market filter although ADV-050 and BRN-009 need one, and bounds prices by the primary market (03 §19) | WP-1.54 | 11 §4.7 is corrected before WP-1.54 | closed: 11 §4.7 |
| PG20 | `messages.source_document_ids` (ADV-077) point to Brain item rows that BRN-049 deletes after 90 days, while conversations live 180 days (03 §19) | WP-1.20, WP-1.55 | 11 and 13 decide whether provenance keeps ids only or the rows stay | closed: 11 §5; 13 §5 |
| PG21 | Cart-card lines carry no `recommendation_id`, and widget event payloads are undefined (03 §19) | WP-1.44, WP-1.79 | Defined in 12 and 18 before WP-1.44 | closed: 12 §4.7, §4.10; 04 §2 |
| PG22 | `cost.ai_eur` sums non-test calls but lists the area `tests` (rehearsal and Try-it are `is_test`) (03 §19) | WP-1.86 | 18 fixes the definition before WP-1.86 | closed: 18 §4.13 |
| PG23 | Whether rehearsal transcripts of the run that opened the gate must stay, and whether a replayed rehearsal conversation replaces its row (03 §19; O43 c) | WP-1.84 | Default O43 (c); the replay rule is fixed in 13 first | closed: 13 §4.9, §5 (replay); transcripts: owner question O43 (c), built on its default |
| PG24 | No route serves a proven visitor's earlier conversations (04 §23, open) | — | No phase 1 requirement needs it; left to part 2 | closed: 21 §4.6, §10; 04 §2, §23 (O44 a); see part 2 |
| PG25 | Screens of 19 §7.2 and §7.4 without own requirement ids (Health, the settings and trust pages) have no package of their own | WP-1.47, WP-1.74, WP-1.43, WP-1.53, WP-1.63, WP-1.69, WP-1.19 | Each is built in the package of its module, as listed in those packages | settled in the plan: WP-1.47, WP-1.74, WP-1.43, WP-1.53, WP-1.63, WP-1.69, WP-1.19 |
| PG26 | 42 §4.17 defines gates G1 to G3 only; phase 4 has no exit gate | Section 2 | Left to part 2 of this plan and 42 | closed: 42 §4.17 (phase 4 rule); see part 2 |

### Phases 2 to 4

Numbering continues from part 1 (PG27 on), and each gap is closed the same way: in its owner chapter, by the package named, before that package's code is written (section 1, rule 4). The first table settles the three gaps part 1 left to this part. The column Status is filled as in part 1, checked against the chapters on 17 December 2026.

**Gaps of part 1 settled here**

| # | Gap | Packages | How this plan handles it | Status |
| --- | --- | --- | --- | --- |
| PG6 | SEC-028 (P1) requires a profile check whose subject, customer profiles, arrives in phase 2 | WP-2.23 | Built with the profiles (CUS-045); WP-2.23 completes SEC-028, whose pack check WP-0.06 built | settled in the plan: WP-0.06, WP-2.23 |
| PG24 | No route serves a proven visitor's earlier conversations ([`04`](./04-api.md) §23, open) | WP-3.27 | Not built. O44 (a) decided that a signed-in shopper sees only the open conversation. The level-2 row of [`21`](./21-auth.md) §4.6 ("own earlier conversations"), 21's open point 5, L11 of [`41`](./41-privacy-security.md) §10 (default "yes") and the "advice history" of the customer-account extension in [`10`](./10-shopify-app.md) §4.10 are aligned with O44 (a) before WP-3.27; a list of earlier conversations needs a new owner decision, a requirement and a route in 04 | closed: 21 §4.6, §10; 41 §10 (L11); 10 §4.10; 04 §2, §23 (O44 a) |
| PG26 | [`42`](./42-quality.md) §4.17 defines gates G1 to G3 only; phase 4 has no exit gate | Section 7 | No common gate: each phase 4 package closes on its own under the G3 column for its area, plus its own line in 41 §4.19 where it processes personal data in a new way (section 7, exit rule); 42 §4.17 records the rule before the first phase 4 package | closed: 42 §4.17 |

**Contradictions between chapters**

| # | Gap | Packages | How this plan handles it | Status |
| --- | --- | --- | --- | --- |
| PG27 | [`02`](./02-product.md) §7 puts the Shopify side of erasure in phase 2, and [`10`](./10-shopify-app.md) §1 lists outbox kinds for tags and erasure in phase 2, while TRU-051 and 10 §4.2 and §4.9 put erasure at Shopify and its scope `write_customer_data_erasure` in phase 3; 10 §4.9 also tags `customer.tags` P2, against CUS-060 (P3) and 02 §7 (tags written to Shopify in phase 3) | WP-2.06, WP-3.26, WP-3.25 | The plan follows the requirement tags: the erasure scope, erasure at Shopify and tag writing are phase 3. 02 §7 and 10 §1 and §4.9 are aligned before WP-3.26 | closed: 02 §7; 10 §1, §4.2, §4.9; 03 `shopify_outbox.kind` (`customer.tags` P3) |
| PG28 | `platform.dedicated_database` is an Enterprise entitlement tagged P3 ([`04`](./04-api.md) §16, [`22`](./22-billing.md)), while [`40`](./40-infrastructure.md) §1 places the dedicated database in phase 4, and no table or file maps a shop to its connection ([`03`](./03-data-model.md) §19, K5) | WP-4.11 | Built in phase 4 with size L. 04 §16 and 22 move the key to P4 (or 40 moves the database to phase 3), and 03 names the mapping before WP-4.11 | closed: P4 in 22 §4.2, 04 §16 and 40 §1; 03 §19 K5 (mapping defined with the phase 4 package) |
| PG29 | 04 §12 tags the hourly job `trust.doi.expire` P2, while TRU-015 (P1) needs it to return an expired `pending` consent to `not_subscribed` | WP-1.52 | WP-1.52 builds the job with TRU-015; 04 §12 retags it P1 first | closed: 04 §12.3 (`trust.doi.expire` P1) |

**Requirements whose phase does not match what they need**

| # | Gap | Packages | How this plan handles it | Status |
| --- | --- | --- | --- | --- |
| PG30 | G2 requires journey E8 "Plan change, top-up" ([`42`](./42-quality.md) §4.6, §4.17), but top-ups are phase 3 (BIL-026 to BIL-029) | WP-2.45, WP-3.18 | G2 runs E8's plan change; its top-up step is added in WP-3.18 and counts for G3. 42 §4.17 says so in the G2 column | closed: 42 §4.17 |
| PG31 | 42 §1 puts the Desk and send journeys, mutation testing and gate G2 in phase 2, but no QA requirement is tagged P2 (section 8) | WP-2.45, WP-2.47 | Built without an id in WP-2.45 and checked by WP-2.47; 42 may add ids, which then go into those packages | settled in the plan: WP-2.45, WP-2.47 |
| PG32 | Requirements with a clause for a later phase: BIL-044 (P2) covers guided-selling flows "from P3"; QA-026 and QA-050 (P1, WP-1.95) include load profile M of phase 3 | WP-2.25, WP-3.11, WP-3.36 | Each id stays in the package of its tag; the later clause is built, without naming the id again, in WP-3.11 and WP-3.36 | settled in the plan: WP-2.25, WP-3.11, WP-3.36 |
| PG33 | Changed after part 1 was written: SEC-040 is now P1 (its phase 1 case is the transactional `conversation_summary`), and TRU-069 (P1) is new; both also need phase 2 surfaces, model-drafted mails and the link pages `/u/` and `/o/` | WP-1.10, WP-1.42, WP-1.52, WP-1.53, WP-1.69, WP-1.96, WP-2.16, WP-2.42 | Settled: each id is named in phase 1, the phase of its tag. SEC-040 in WP-1.10, whose renderer marks `conversation_summary`; WP-2.16 marks model-drafted marketing mails on that renderer without naming the id. TRU-069 in WP-1.42, which builds the link-page check for `/c/`, `/d/`, `/d`, `link_invalid` and `shop_gone`; WP-1.52, WP-1.53 and WP-1.69 pass it with the pages they build, WP-1.96 puts the results into the conformance statement, and WP-2.42 adds `/u/` and `/o/` without naming the id (the rule of PG32) | settled in the plan: WP-1.10, WP-1.42, WP-2.16, WP-2.42 |
| PG34 | Four ids added after part 1 was written are in no package (section 8): AUT-067 and AUT-068 (P0), MSG-055 and OPS-094 (P1) | WP-0.15, WP-0.21, WP-0.29, WP-1.08, WP-1.10, WP-1.22, WP-1.57 | Settled: AUT-067 in WP-0.29, with the session-token check of WP-0.21 and the App Proxy check of WP-1.08 under the same rule; AUT-068 in WP-0.15 (the dependency-cruiser rule), which the modules of WP-1.22 pass; MSG-055 in WP-1.10 next to MSG-028; OPS-094 in WP-1.57, on the host baseline of WP-0.17 and the telemetry of WP-0.24, on which it now depends. WP-3.06 holds the design `editorial` to the checks of MSG-055 | settled in the plan: WP-0.15, WP-0.29, WP-1.10, WP-1.57 |

**Missing definitions**

| # | Gap | Packages | How this plan handles it | Status |
| --- | --- | --- | --- | --- |
| PG35 | The mutation score of 80 % for G2 and G3 names neither scope nor tool; StrykerJS's licence is still to be verified (42 §10) | WP-2.45 | WP-2.45 applies it to the `packages/core` modules of trust, outreach, proof and billing, with StrykerJS once its licence is checked; 42 §4.17 states the scope first | closed: 42 §4.17 |
| PG36 | G2 adds "writer sets", but `eval_sets.kind` allows only `dialogue`, `retrieval` and `injection` (03; [`11`](./11-advisor.md) §4.14) | WP-2.33, WP-2.45 | 11 §4.14 and 03 add the kind `writer` and its assertions before WP-2.33 | closed: 11 §4.14; 03 `eval_sets.kind` (`writer` P2) |
| PG37 | Letters take the address from the latest completed order ([`17`](./17-messaging.md) §4.13), but the mirror never stores a street, postal code or city (CUS-003) and the level 2 address field keeps only the country code (O34 a) | WP-4.03 | Blocked until the owner decides where a postal address may come from, and 14 and 41 allow it; the letter vendor stays open (17 §10) | owner question: where a postal address may come from; letters blocked until decided |
| PG38 | SEC-042 (P4) marks generated images, but no chapter specifies a feature that generates images | WP-4.10 | Built only together with such a feature; the default of L18 (images always labelled) stands | closed: 41 §4.13 |
| PG39 | Capabilities that chapters place in phases 2 and 3 without a requirement id of their own: the widget's consent card, the phase 2 export sets, the phase 2 site and help pages, the plays `consumable_due`, `high_value_quiet` and `back_in_stock` (beyond the generic play requirements), extra shops with the shop switcher, `catalog.translations`, the `editorial` design, the customer-account extension with proof level 3 and `get_order_status`, evidence from the merchant's e-mail tool, further countries with soft opt-in, outgoing webhooks, Flow triggers, size M, the phase 3 help centre and developer guides | WP-2.18, WP-2.46, WP-2.38, WP-3.04, WP-3.19, WP-3.02, WP-3.06, WP-3.27, WP-3.26, WP-3.09, WP-3.31, WP-3.34, WP-3.36, WP-3.38 | Built in these packages and checked by their "Done when"; an id the owner chapter adds later moves into the same package (section 1, rule 9) | settled in the plan: the packages listed |
| PG40 | Open points of [`03`](./03-data-model.md) §19 that phase 3 packages meet: the variants a customer asked about while unavailable, which `back_in_stock` needs and only `messages.tool_result` holds; where `proof.change.measure` stores a before-and-after result without a suggestion; the language of improvement-suggestion texts; the columns of `webhook_endpoints` and `webhook_deliveries` beyond 04 §10 (K14) | WP-3.04, WP-3.12, WP-3.31 | Defined in 16 and 11, in 18, and in 03 with 04 §10, before the package that needs each | closed: 16 §4.2 with 11 §6; 18 §4.9, §4.16; 03 §6 (N19) |
