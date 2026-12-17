# 31 — Documentation

> **Owner of:** documentation as a product — the merchant help centre (German and English), the developer documentation, the engineering documentation in the repository (keeping the specification true, ADRs, the runbook template and index, change entries, release notes, onboarding notes), the documentation checks, the localisation workflow of documentation, versions and archive of legal documents, the conformance statements of widget and merchant app, incident communication, and the support process.
> **Not here:** the help action, InfoTip and help panel in the app ([`19-admin-app.md`](./19-admin-app.md) 4.9); the website, its legal pages and its accessibility statement ([`30-site.md`](./30-site.md)); what legal documents say and the notice rule for changes ([`15-trust.md`](./15-trust.md) TRU-063, [`41-privacy-security.md`](./41-privacy-security.md)); support levels per plan ([`22-billing.md`](./22-billing.md)); status-page components, probes, alerting and infrastructure runbook contents ([`40-infrastructure.md`](./40-infrastructure.md)); test layers and the release process ([`42-quality.md`](./42-quality.md)); the public contracts themselves ([`04-api.md`](./04-api.md), [`12-widget.md`](./12-widget.md), [`16-outreach.md`](./16-outreach.md)).

Tooling facts come from [`research/eu-tooling.md`](./research/eu-tooling.md) (15 December 2026).

## 1. Purpose and scope

Merchants learn the product from the app's words and from pages that must never contradict them. Developers need contracts that never break silently. The founder needs the rule and the next step at night. So documentation is a build artefact: each fact is written once, pages render from the fact's owner, and CI fails on a missing, stale or wrong page.

| Capability | Phase |
| --- | --- |
| Documentation pipeline: Starlight site, fact components, `pnpm docs:check`, `pnpm docs:spec-check`; specification in `docs/`, ADRs, onboarding notes | P0 |
| Help centre pages of P1 capabilities in German and English; screenshots from tests; search; the slug contract of `help.ts` | P1 |
| Developer pages: JavaScript API, events, theme blocks, deep links, data export, versioning, changelog, theme-developer guide | P1 |
| Runbook template and index; change entries and release notes; incident levels and templates; support process; legal document versions and archive; conformance statements | P1 |
| Help pages of P2 capabilities (customers, Desk, sending, tests, reports) | P2 |
| Public API, webhooks, Flow triggers, agency guide; help pages of P3 capabilities; decision on a help-desk tool | P3 |
| Help pages of P4 capabilities; a further help-centre language only by a new decision | P4 |

## 2. Concepts

| Term | Meaning |
| --- | --- |
| Help centre (Hilfe) | Merchant pages under `www.{{domain}}/hilfe` (German) and `/help` (English, outside the `/en/` prefix; `/en/help/*` answers 301 to `/help/*`, [`30-site.md`](./30-site.md) 4.2) |
| Developer documentation | English pages under `www.{{domain}}/developers` |
| Slug | The language-independent path of a help page, the same under `/hilfe/` and `/help/` |
| Help anchor | A stable, language-independent anchor id inside a page, set with `<HelpAnchor>` |
| Fact component | An MDX component that renders a fact from the file that owns it (4.5) |
| Public contract | What code outside ours relies on: JavaScript API, events, deep links, theme block settings, REST API, webhooks, Flow triggers, export schema |
| Change entry | A file in `docs/changes/` describing one noticeable change for its audiences (4.11) |
| Business hours | Monday to Friday, 09:00–17:00 Europe/Berlin, except German nationwide public holidays, 24 and 31 December |
| Incident level | `minor`, `major`, `critical`: how widely an incident is communicated (4.15); not the alert severity of [`40-infrastructure.md`](./40-infrastructure.md) |

## 3. Requirements

### 3.1 Help centre

- **DOC-001** [P1] The help centre must be static Starlight pages of `apps/site` under `www.{{domain}}/hilfe/<slug>` and `/help/<slug>`, one slug for both languages, because `help.ts` maps each screen to one slug.
- **DOC-002** [P1] A page must be built for production only with `status: published`, and CI must fail when a published help page lacks its counterpart in the other language (PRD-019).
- **DOC-003** [P1] Every help page must follow one of the four templates of section 4.3, with the template's required sections in order.
- **DOC-004** [P1] `pnpm docs:check` must fail on a sentence over 25 words, an informal German pronoun, a forbidden glossary synonym (PRD-001) or a banned word of section 4.4.
- **DOC-005** [P1] Labels, defaults, plan figures, metric definitions, permissions and error messages must reach pages only through the fact components of section 4.5, and CI must fail on a catalog string quoted outside them.
- **DOC-006** [P1] A page marked "generated" in section 4.2 or 4.8 must be rendered from its source at build time and contain no hand-written fact of that source.
- **DOC-007** [P1] Every screenshot must be produced by `docShot` in a Playwright test and regenerated by `pnpm docs:shots` in every release build, and a production build must fail on a missing shot.
- **DOC-008** [P1] Screenshots must show only the synthetic fixture shops of `packages/testing` under a fixed clock, crop to the screen's content, exist per language and carry alt text from the catalog.
- **DOC-009** [P1] Search must run in the browser on Pagefind indexes built per language, and no documentation page may load a script, font, image or request from a third-party host (SEC-029).
- **DOC-010** [P1] A `trust/` page must build for production only with a `lawyer_review` newer than its last change in that language (O6), and must say that it is not legal advice.

### 3.2 Links from the merchant app

- **DOC-011** [P1] `packages/ui/help.ts` must map every screen route of [`19-admin-app.md`](./19-admin-app.md) 7.2 and 7.4 to its slug in section 4.2, and every InfoTip ending in „Mehr erfahren“ / "Learn more" to a slug and anchor.
- **DOC-012** [P1] `pnpm docs:check` must fail when a slug or anchor named in `help.ts` is missing in either language (ADM-044).
- **DOC-013** [P1] A help link must open the page in the member's UI language in a new browser tab and carry no shop, member, session or request identifier in its URL.
- **DOC-014** [P1] A help anchor must never be renamed or removed while `help.ts` names it; a moved section keeps its old id as an alias.

### 3.3 Developer documentation

- **DOC-015** [P1] The developer documentation must be English only, under `www.{{domain}}/developers`, with the pages of section 4.8 for every capability that is live for any shop.
- **DOC-016** [P1] The pages on `window.ShopAdvisor`, the `shopadvisor:*` events, deep links and theme blocks must be generated from `packages/contracts/widget/public-api.ts` and the Liquid schemas in `extensions/theme/blocks/`.
- **DOC-017** [P3] The API reference and the webhook catalogue must be rendered from `packages/contracts/openapi/public-v1.json`, generated by `pnpm api:openapi`, and CI must fail when the committed file differs from a fresh generation.
- **DOC-018** [P1] CI must fail when a change removes, renames or narrows a part of a released public contract within its major version (section 4.9).
- **DOC-019** [P1] A deprecated part of a public contract must keep working for 12 months after the changelog announces it and leave only with a new major version, unless a vulnerability forces it (SEC-045).
- **DOC-020** [P1] Every change to a public contract must carry a change entry for the audience `developers`, and the changelog page and its Atom feed must be generated from those entries.
- **DOC-021** [P1] `/developers/data-export` must be generated from `packages/contracts/export/`, the schema that `trust.export.build` writes into every export as `schema.json`.
- **DOC-022** [P1] Each stable widget release (WGT-053) and merchant-app release must publish a conformance statement generated from its check results, in both languages under section 4.14's slugs, keeping earlier ones at versioned URLs.

### 3.4 Engineering documentation

- **DOC-023** [P0] The specification must live in `docs/` of the repository, and a pull request that changes behaviour must change the owner chapter in the same pull request ([`AGENTS.md`](./AGENTS.md)).
- **DOC-024** [P0] `pnpm docs:spec-check` must fail on duplicate requirement ids, an id used again after its `removed` or `not used` line, a number missing inside the chapter's sequence or a subsection's block without such a line ([`01-foundation.md`](./01-foundation.md) section 11), missing phase tags, broken relative links or anchors, `OPEN (owner)` lines without a default, and tests naming unknown ids.
- **DOC-025** [P0] A pull request that adds a service or a networked library, or replaces a stack row of [`01-foundation.md`](./01-foundation.md), must contain an ADR in the template of section 4.10 (SEC-011).
- **DOC-026** [P1] Every runbook must follow the template of section 4.10 in `docs/runbooks/` with a generated index, and CI must fail when an alert code names a missing runbook (OPS-093).
- **DOC-027** [P1] A merged pull request that changes something a merchant, a developer or the platform team can notice must add a change entry under `docs/changes/`.
- **DOC-028** [P1] Every production release must produce `docs/releases/<release tag>.md` from its change entries, listing migrations, flag changes, requirement ids and manual steps.
- **DOC-029** [P0] The commands in `docs/engineering/onboarding.md` must run weekly in CI on a fresh clone, so that the onboarding notes cannot go stale.

### 3.5 Localisation

- **DOC-030** [P1] A pull request that changes one language of a help page must change the other in the same pull request, German being the source language.
- **DOC-031** [P1] A translation drafted by a model must be reviewed by a person fluent in the target language before publication, recorded as `translation_review` in the page's front matter.

### 3.6 Legal documents

- **DOC-032** [P1] Every version of the terms and the processing agreement must be an immutable folder `packages/modules/trust/legal/<doc>/v<N>/` with German and English text and a `meta.json` of section 4.13.
- **DOC-033** [P1] A contract-document version must count as `material` unless the lawyer records it as `editorial`, and CI must refuse a `material` version taking effect under 30 days after its announcement (TRU-063).
- **DOC-034** [P1] Every published version must stay retrievable at a stable versioned URL, with a comparison to its predecessor, and must never be deleted.

### 3.7 Status page and incidents

- **DOC-035** [P0] `status.{{domain}}` must show the components of [`40-infrastructure.md`](./40-infrastructure.md) section 7 in German and English and must accept posts while every Hetzner host is down (OPS-074).
- **DOC-036** [P1] A `major` or `critical` incident must get its first status post within 30 minutes of the alert's acknowledgement, a named time for each next update, and a closing resolution post.
- **DOC-037** [P1] Status posts, banners and incident mails must be written from the templates of section 7 and must name no shop, person or personal data.
- **DOC-038** [P1] A `critical` incident must reach the owners and admins of the affected shops in the app and by mail, and a `major` one in the app.
- **DOC-039** [P1] Every `major` or `critical` incident must get a post-incident report in both languages, linked from the status page, within 5 business days.

### 3.8 Support

- **DOC-040** [P1] Channels and first-response targets must follow the `support` object of `plans.json` as section 4.16 maps it, counted in business hours.
- **DOC-041** [P1] „Support kontaktieren“ ([`19-admin-app.md`](./19-admin-app.md) 4.9) and „Gemeinsam einrichten“ (ONB-005) must create a `support_requests` row with route or step, last `request_id`, category and level, confirmed to the member by mail with its reference.
- **DOC-042** [P1] Request text must pass `redactSupportText` before it is stored or forwarded, so that e-mail addresses and phone numbers in it are replaced, and the member must be told.
- **DOC-043** [P1] `due_at` must come from the pure function `supportDueAt`, and a request without a first response at `due_at` must raise `platform.support_overdue`.
- **DOC-044** [P1] A request must be closed only with a `resolution`, and the resolution `docs_gap` must name a slug or `new_page` and open a documentation task that holds no personal data (SEC-020).
- **DOC-045** [P1] The platform team must never ask for a password, a sign-in code or a screenshot showing customer data, and must see personal data only under the support-access grant (AUT-022).
- **DOC-046** [P1] An FAQ entry must answer a question asked by at least two shops and link the page that answers it in full.

### 3.9 Definition of done

- **DOC-047** [P1] A work package must not be merged until its pull request ticks the documentation checklist of section 4.17 and `pnpm docs:check` and `pnpm docs:spec-check` are green.

## 4. Behaviour in detail

### 4.1 Build and sources

`apps/site` builds the website of [`30-site.md`](./30-site.md), the help centre and the developer documentation in one Astro build; Starlight renders the two documentation collections. Default: one build, because one deploy, link check and search then serve all three. Fallback: a second Starlight integration with its own base path takes `/developers`.

| Source | Holds |
| --- | --- |
| `apps/site/src/content/help/{de,en}/<slug>.mdx` | Help pages |
| `apps/site/src/content/developers/<slug>.mdx` | Developer pages; code samples as files a test runs |
| `apps/site/src/content/incidents/{de,en}/<date>-<slug>.mdx` | Post-incident reports |
| `packages/i18n/<lang>/docs.json`, `support.json` | Alt texts and component labels; the support form |
| `apps/site/scripts/docs-lint.ts` | The checks of `pnpm docs:check` |

Front matter, validated by a Zod schema at build time:

| Field | Rule |
| --- | --- |
| `title`, `description` | At most 60 and 155 characters (WEB-042) |
| `type` | `howto`, `concept`, `reference`, `troubleshooting` |
| `screens` | Routes that open the page; must equal `help.ts` |
| `phase` | The page builds once the site's `phase` ([`30-site.md`](./30-site.md) 4.3) reaches it |
| `status` | `draft`, `published`, `retired`; a retired slug redirects to its `successor` |
| `owner_chapter` | The chapter whose behaviour the page explains |
| `search_terms` | Words merchants use that the glossary bans from copy |
| `lawyer_review`, `translation_review` | Who reviewed, when, reference |

### 4.2 Help-centre page tree

Slugs are English kebab case, identical in both languages; titles are translated. "Gen." marks a generated page (DOC-006). `help.ts` maps each route in the second column to its slug.

| Slug | Opened from | Answers | Phase |
| --- | --- | --- | --- |
| `start/overview` | `/` | What does it do in my shop, what does it need? | P1 |
| `start/install` | — | How do I install; who accepts the agreement; how do I open the app? Its anchor `app-oeffnen` says „Sie öffnen {{product_name}} in Ihrem Shopify-Admin unter ‚Apps‘.“ / "You open {{product_name}} in your Shopify admin under 'Apps'." | P1 |
| `start/setup` | `/setup` | Which steps, in which order; can you help? | P1 |
| `start/go-live` | — | How do I test unseen, then switch on? | P1 |
| `start/roles` (gen.) | `/settings/team` | Who may do what? | P1 |
| `advisor/how-it-answers` | `/settings/advisor`, `/trust/ai` | What does it say, never do; how is AI labelled? | P1 |
| `advisor/placement` | — | How do I place launcher and buttons, open it by link? | P1 |
| `advisor/conversations` | `/conversations`, `/conversations/:id` | How do I read, rate, improve an answer? | P1 |
| `advisor/handovers` | `/conversations/handovers` | How do shoppers reach a person? | P1 |
| `advisor/product-finder` | `/brain/finders` | How do I build a question flow? | P3 |
| `brain/overview` | `/brain` | What is draft, what is published? | P1 |
| `brain/edit` | `/brain/edit`, `/brain/try` | How do I change, test and publish an answer? | P1 |
| `brain/rehearsal` | `/brain/interview`, `/brain/rehearsal` | How do I teach and check before go-live? | P1 |
| `brain/versions` | `/brain/versions` | How do I compare and roll back? | P1 |
| `brain/catalog` | `/brain/catalog` | Why is a product missing; how do I exclude one? | P1 |
| `brain/improve` | `/brain/questions`, `/brain/suggestions` | What went unanswered; what should change? | P3 |
| `customers/sign-ups` | `/customers?view=leads` | Which addresses did the advisor collect, and what may I do with them? | P1 |
| `customers/overview` | `/customers`, `/customers/:id` | Where do data come from; what do badges mean? | P2 |
| `customers/xray` | `/customers/xray` | What does the X-ray measure? | P2 |
| `customers/duplicates` | `/customers/merges` | When are two records one person? | P2 |
| `desk/overview` | `/desk`, `/desk/plays` | Why a proposal; what are plays and control groups? | P2 |
| `desk/review` | `/desk/review`, `/desk/compose` | How do I check, change, approve, skip, write one mail? | P2 |
| `desk/before-first-mail` | — (linked from steps O2 and O4 of `/setup/outreach`) | Which automations must I switch off; what do I confirm before the first mail? (consents: `trust/consent`) | P2 |
| `campaigns/overview` | `/campaigns`, `/campaigns/:id` | How do I set audience, brief, offer, schedule? | P3 |
| `sending/domain` | `/setup/outreach`, `/settings/sending` | How do I connect my domain; why is sending blocked? | P2 |
| `proof/overview` | `/proof`, `/proof/orders` | How is an order attributed; what do tiers mean? | P1 |
| `proof/metrics` (gen.) | InfoTips | How is each figure defined? | P1 |
| `proof/tests-and-reports` | `/proof/tests`, `/proof/tests/:id`, `/proof/reports` | When is there a verdict; what is in a report? | P2 |
| `trust/overview` | `/trust` | Which duties does my shop have? | P1 |
| `trust/agreement` | `/trust/agreement` | How do I accept, learn of changes, object? | P1 |
| `trust/consent` | `/trust/texts` | Which texts do I confirm; when may I send marketing mail? | P1 |
| `trust/privacy-policy` | — | What must my privacy policy add? | P1 |
| `trust/impact-assessment` | — (linked from its item in the `/trust` checklist) | Why an impact assessment; what does the template contain; what do I confirm? | P2 |
| `trust/data-requests` | `/trust/requests` | How are access and erasure handled, by when? | P1 |
| `trust/retention` | `/trust/retention` | How long is what kept; what does 0 mean? | P1 |
| `trust/audit-and-support-access` | `/trust/audit` | Who did what; how do I grant or end support access? | P1 |
| `trust/export-and-uninstall` | `/trust/data` | How do I export; what happens after uninstalling? | P1 |
| `trust/browser-storage` (gen.) | — | What does the widget store in the browser? | P1 |
| `trust/widget-accessibility`, `trust/app-accessibility` (gen.) | — | Conformance statements (4.14) | P1 |
| `settings/overview` | `/settings`, `/settings/general`, `/settings/brand`, `/settings/notifications` | What can I set; what are the defaults? | P1 |
| `settings/integrations` | `/settings/integrations` | How do I create keys and webhooks; how do I hand audiences and events to my e-mail tool (Shopify tags and Flow, Klaviyo)? | P3 |
| `account/security` | `/account` | How do I sign in outside Shopify, end sessions? | P2 |
| `plans/plans` (gen.) | `/plan` | What does each plan include; what happens at 100 %? | P1 |
| `plans/billing` | — | How do charges work; how do I change or cancel? | P1 |
| `troubleshooting/health` (gen.) | `/health` | What does a failing check mean? | P1 |
| `troubleshooting/widget` | — | Why is the advisor not visible? | P1 |
| `troubleshooting/answers` | — | Why was an answer wrong or missing? | P1 |
| `troubleshooting/shopify` | — | What if the Shopify connection fails? | P1 |
| `troubleshooting/mail` | — | Why did a mail not arrive? | P2 |
| `troubleshooting/errors` (gen.) | Error pages | What does an error code mean? | P1 |
| `faq` | — | Questions of at least two shops (DOC-046) | P1 |
| `support` | Help panel | How do I reach support, how fast, what never to send? | P1 |
| `status` | — | Where do I see disruptions and reports? | P1 |
| `glossary`, `whats-new`, `shortcuts` (gen.) | Help panel | Terms; changes; keyboard shortcuts | P1 |

### 4.3 Page templates

| Template | Required sections, in order |
| --- | --- |
| `howto` | The result in one sentence; „Bevor Sie beginnen“ / "Before you start" (role, plan, phase); numbered steps, one action each, at most nine; „Ergebnis prüfen“ / "Check the result"; „Wenn es nicht klappt“ / "If it does not work" |
| `concept` | What it is in two sentences; how it works, with at most one diagram; what it means for the shop; limits; related tasks |
| `reference` | One-line purpose; the table; the meaning of each value |
| `troubleshooting` | The symptom as the merchant sees it; causes by likelihood, each with a check and a fix; when to contact support and what to send |

### 4.4 Tone

- „Sie“, the colon form („Inhaber:in“) and the exact glossary terms (O21, PRD-001); British English.
- Start with what the reader gets. Aim for 15 words per sentence; 25 is the hard limit (DOC-004).
- Name a control through `<Ui>`, in bold; never by colour or position alone.
- Explain a technical term at first use in one clause, or link the glossary.
- `trust/` pages state „Keine Rechtsberatung“ / "Not legal advice" and link the reviewed legal text instead of paraphrasing it.
- Banned, because they blame the reader or promise too much: „einfach“, „natürlich“, „selbstverständlich“, „kinderleicht“, "simply", "just", "easy", "obviously".
- Where data is stored or processed is said only through `<Claim>`, never in a shorter sentence of a page's own (SEC-013); the word lint of WEB-012 also runs on documentation.

### 4.5 Fact components

An unknown key fails the build.

| Component | Renders | Source |
| --- | --- | --- |
| `<Ui k>` | A label exactly as the app shows it | `packages/i18n/<lang>/*.json` |
| `<Setting k>` | Name, default, allowed values | `packages/platform/settings` |
| `<Plan feature>` | Plans that include it; allowances | `plans.json` (BIL-001) |
| `<Metric k>` | A figure's definition | `packages/core/proof/metrics.ts` |
| `<Permission p>` | Roles that may | The matrix file of AUT-025 |
| `<ErrorCode c>` | Message and remedy | `packages/platform/errors` |
| `<Claim k>` | A whole sentence of the EU statement, verbatim | `compliance.eu_statement` ([`41-privacy-security.md`](./41-privacy-security.md) 4.4) |
| `<Term t>` | A glossary term with its definition | `packages/i18n/glossary.json` |
| `<Shot id>` | A screenshot with alt text | Section 4.6 |
| `<HelpAnchor id>` | A stable anchor | — |

Generated pages use the same sources. The health page reads the check registry of [`19-admin-app.md`](./19-admin-app.md) 7.3, the storage page the widget's storage keys ([`12-widget.md`](./12-widget.md) 5.2), `shortcuts` `packages/ui/shortcuts.ts`, `whats-new` the change entries (4.11).

### 4.6 Screenshots

- A Playwright test calls `docShot(page, '<slug>.<name>', { root })` from `packages/testing` in the state the page describes. The screen tests of [`19-admin-app.md`](./19-admin-app.md) acceptance 1 already reach these states, so a shot is one line.
- `pnpm docs:shots` runs those tests on the two fixture shops in both languages, light scheme, 1440 px (widget 375 px), and writes PNG files cropped to `[data-shot-root]` into `apps/site/src/assets/shots/<lang>/`.
- Default: shots are a CI artefact, not committed, because a set made by each release build cannot go stale. Development builds show a placeholder.
- A pull request lists the shots that changed by more than 1 % of pixels.
- Alt text is `docs.shots.<id>.alt` in both catalogs. The website's shots (WEB-046) use the same helper.

### 4.7 Links from the app and search

- `packages/ui/help.ts` maps route ids to `{ slug, anchors }` and offers `helpUrl(slug, anchor, lang)`; [`19-admin-app.md`](./19-admin-app.md) calls it for „Hilfe“ and „Mehr erfahren“.
- The URL is `https://www.{{domain}}/hilfe/<slug>#<anchor>` for German and `/help/…` for English, chosen by the UI language, never by the browser.
- An InfoTip names its anchor in the catalog key `<label key>.help_anchor`; the check of DOC-012 reads these keys.
- Search: Pagefind builds one index per language; `search_terms` count as page text. Queries stay in the browser and are not counted.

### 4.8 Developer documentation

| Page | Content · source | Phase |
| --- | --- | --- |
| `index` | What can be built; contract list | P1 |
| `storefront/js-api`, `storefront/events` | `window.ShopAdvisor` and `shopadvisor:*` with detail fields (gen. from `packages/contracts/widget/public-api.ts`; WGT-061) | P1 |
| `storefront/theme-blocks` | Blocks and settings (gen. from the Liquid schemas) | P1; finder and answers P3 |
| `storefront/deep-links` | Open, prefill and test links of [`12-widget.md`](./12-widget.md) | P1 |
| `storefront/styling` | `::part(launcher)`, `::part(panel)` | P3 |
| `storefront/performance-and-privacy` | Hosts and files loaded, sizes, storage keys, content-security entries | P1 |
| `api/overview`, `authentication`, `rate-limits`, `errors`, `pagination-and-idempotency`, `reference` | Key format (AUT-042), bucket `api.key`, error envelope, cursors, `Idempotency-Key`; reference via `starlight-openapi` | P3 |
| `webhooks/overview`, `webhooks/events` | Signature, retries, payloads (gen. from the OpenAPI `webhooks`) | P3 |
| `shopify-flow` | Triggers of [`16-outreach.md`](./16-outreach.md) and their fields (gen. from `extensions/flow`); no actions exist | P3 |
| `data-export` | Files, columns, `schema_version` (gen. from `packages/contracts/export/`) | P1 |
| `versioning` | Section 4.9 | P1 |
| `changelog` and `changelog.xml` (Atom) | Entries for `developers` (4.11) | P1 |
| `guides/theme-developers` | Blocks, quick views with `setContext`, events, test links | P1 |
| `guides/agencies` | Working for client shops with existing roles and keys; nothing agency-specific is built (O17) | P3 |

### 4.9 Versioning and deprecation

Compatible within a version: new optional fields, events, enum values, endpoints and blocks; clients must ignore what they do not know, and `versioning` says so. Breaking: removing, renaming or narrowing anything, making an input required, changing a meaning.

| Contract | Version | Breaking change | Check in CI |
| --- | --- | --- | --- |
| JavaScript API, events, deep links | Major of `ShopAdvisor.version` | New major; old names keep working 12 months beside the new | Diff of `public-api.ts` against the last release |
| Theme blocks | Block schema | A new block; the old one stays and shows a notice in the theme editor | Schema diff of `extensions/theme/blocks/` |
| REST API, webhooks [P3] | `/v1/` | `/v2/` beside `/v1/` for 12 months; `Deprecation` and `Sunset` headers | `pnpm api:breaking` against the last release |
| Flow triggers [P3] | Trigger handle | A new handle `…_v2`; the old one fires 12 months more | Diff of `extensions/flow/` |
| Data export | `schema_version` | New major `schema_version` | Diff of `packages/contracts/export/` |

A deprecation shows its removal date in the changelog and on the generated page.

### 4.10 Engineering documentation

**The specification.** `docs/` holds the chapters, `adr/`, `runbooks/`, `changes/`, `releases/`, `engineering/` and `compliance/` ([`41-privacy-security.md`](./41-privacy-security.md)). Documents describe behaviour and defaults, never what is live; live state is in the ops console and the flags. `pnpm docs:spec-check` (DOC-024) also writes `docs/trace.json`: requirement id → tests whose title names it.

**ADR template** (`docs/adr/NNNN-<slug>.md`): status (`proposed`, `accepted`, `superseded by NNNN`), date, context, decision, options with the reason each lost, consequences, data and region (with the register entry of SEC-011), specification changes. An accepted ADR changes only in its status line.

**Runbook template** (`docs/runbooks/<name>.md`): front matter `alert_codes`, `owner_chapter`, `last_exercised`; then trigger, first five steps ([`40-infrastructure.md`](./40-infrastructure.md) 4.14), diagnosis, fix, communication (incident level and template, 4.15), closing (audit row, cause note). The generated index marks runbooks not exercised for 12 months. The owner chapter writes the content.

Required beyond [`40-infrastructure.md`](./40-infrastructure.md) 4.14:

| Runbook | Trigger | Owner |
| --- | --- | --- |
| `shopify-webhooks-silent` | `shopify.webhooks_platform_silent` | [`10-shopify-app.md`](./10-shopify-app.md) |
| `ai-route-down` | AI route failing or its budget exhausted | [`11-advisor.md`](./11-advisor.md) |
| `widget-rollback` | Panel errors after a release | [`12-widget.md`](./12-widget.md) |
| `brain-bad-publication` | Wrong answers after a Brain or pack release | [`13-brain.md`](./13-brain.md) |
| `consent-sync-failing` | Consent write-back to Shopify failing | [`14-customers.md`](./14-customers.md) |
| `data-request-overdue` | A data request near its deadline | [`15-trust.md`](./15-trust.md) |
| `send-stop` | A wrong mail sent or about to be | [`16-outreach.md`](./16-outreach.md) |
| `mail-reputation` | Bounce or complaint rate above its threshold | [`17-messaging.md`](./17-messaging.md) |
| `billing-sync-failing` | Subscription or usage charge failing | [`22-billing.md`](./22-billing.md) |
| `region-violation` | `platform.region_violation` | [`41-privacy-security.md`](./41-privacy-security.md) |
| `status-communication` | Any `major` or `critical` incident | 31 |
| `support-overdue` | `platform.support_overdue` | 31 |
| `legal-version` | A new legal document version; `trust.agreement_objected` | 31 |
| `shopify-sync` | Shopify sync and token codes of [`04-api.md`](./04-api.md) section 18.4 | [`10-shopify-app.md`](./10-shopify-app.md) |
| `cost-review` | `ai.cost_per_conversation`, `billing.usage_spike`, `billing.cost_ratio`, `auth.session_flood` | [`22-billing.md`](./22-billing.md) |
| `mail-delivery` | `mail.outcome_uncertain`, `mail.webhook_silent` | [`17-messaging.md`](./17-messaging.md) |
| `onboarding-follow-up` | `onboarding.stalled`, `onboarding.dropoff` | [`20-onboarding.md`](./20-onboarding.md) |
| `version-watch` | `platform.deadline_near` | [`19-admin-app.md`](./19-admin-app.md) |

**Onboarding notes.** `docs/engineering/onboarding.md` gives an engineer or coding agent the reading order: [`README.md`](./README.md), [`AGENTS.md`](./AGENTS.md), [`01-foundation.md`](./01-foundation.md), the task's owner chapter. It lists set-up and test commands, the fixture shops and how to find a fact's owner; DOC-029 keeps it runnable.

### 4.11 Change entries and release notes

A change entry `docs/changes/<pr>-<slug>.md` carries `audiences` (`internal`, `merchants`, `developers`), `kind` (`added`, `changed`, `deprecated`, `removed`, `fixed`, `security`), `requirements`, `migrations`, `flags` and `manual_steps`. The body is English; a `merchants` entry adds German and English texts of at most 60 words in merchants' words.

`pnpm docs:release <tag>` moves a release's entries into `docs/releases/<tag>.md` and feeds `whats-new` (12 months) and the developer `changelog`. The tag format is [`42-quality.md`](./42-quality.md)'s. A merchant entry for a flagged feature is written when the flag reaches every shop. A `security` entry says what changed, never how to exploit it.

### 4.12 Localisation

- German is written first; English follows in the same pull request (DOC-030). Developer pages are English only ([`02-product.md`](./02-product.md) 4.5).
- A model may draft; a fluent person reviews (DOC-031). A new term enters `glossary.json` in both languages before a page uses it.
- A further language (P4) needs a decision in [`00-decisions.md`](./00-decisions.md), a named reviewer, complete catalogs, a Starlight locale and its own Pagefind index; it goes live only complete.

### 4.13 Legal document versions

| Contract document | Text and version | Pages ([`30-site.md`](./30-site.md) 4.7) |
| --- | --- | --- |
| Terms (B2B) | `packages/modules/trust/legal/terms/v<N>/` | `/agb`, `/en/terms` |
| Processing agreement | `packages/modules/trust/legal/dpa/v<N>/`, rendered per shop by [`15-trust.md`](./15-trust.md) 4.16 | `/avv`, `/en/dpa` |
| Measures (Annex 2) | The Annex 2 file of [`41-privacy-security.md`](./41-privacy-security.md) 4.7, own version number | `/rechtliches/tom`, `/en/legal/measures` |
| Sub-processor list | The register's version (SEC-015) | `/rechtliches/unterauftragsverarbeiter`, `/en/legal/subprocessors` |

`meta.json` holds `version`, `kind`, `announced_on`, `effective_on`, `lawyer_review`, a summary of at most 150 words per language and a `sha256` per language.

1. CI fails when a published text differs from its version's hash.
2. `editorial` (spelling, layout, a link) needs the lawyer's record; everything else is `material`. Default: the 30-day notice of TRU-063 also covers the terms, because one rule is easier to keep. A `material` terms version applies at `effective_on` after that notice and counts as accepted for TRU-062; an owner's or admin's next visit shows it for acceptance through the notification `trust.attestation` ([`19-admin-app.md`](./19-admin-app.md) 4.7) and `accept` on `/app/trust/agreement` (default, to verify with the lawyer: L23 of [`41-privacy-security.md`](./41-privacy-security.md)).
3. On `announced_on`, `trust.deadlines.check` sends the notice with the summary and the way to object: for the agreement and the sub-processor list, a link to the objection on `/app/trust/agreement` ([`15-trust.md`](./15-trust.md) TRU-071).
4. Every version stays at `<page path>/v<N>` with a comparison to its predecessor, linked from the current page; [`30-site.md`](./30-site.md) owns the paths and the register's Atom feed (WEB-025).
5. A wrong version is superseded, never removed.

Imprint, privacy policy (website and accounts), security policy and accessibility statement are site documents of [`30-site.md`](./30-site.md) with its `version` and `valid_from` front matter. Default: they are not versioned here, because they bind no merchant contract; the repository keeps their history.

### 4.14 Conformance statements

The widget's release pipeline writes `a11y-report.json`: each check of [`12-widget.md`](./12-widget.md) 7.4 with its result, the axe summary, the panel version, the date and the standard's version. The build renders `trust/widget-accessibility` from the newest stable release and `trust/widget-accessibility/<version>` for earlier ones. A statement names the standard (WCAG 2.1 AA through EN 301 549), the date and the feedback route (support category `accessibility`). Its status is `conformant` when every check passes, otherwise `partially conformant` with each failing check, its effect and the planned fix. `trust/app-accessibility` follows from the keyboard and axe results of [`19-admin-app.md`](./19-admin-app.md). The wording is reviewed with L19 ([`41-privacy-security.md`](./41-privacy-security.md)).

### 4.15 Status page and incidents

| Level | Meaning | Channels |
| --- | --- | --- |
| `minor` | A function slow or failing for some shops; a workaround exists | Status page |
| `major` | A component failing for many shops | Status page, app banner |
| `critical` | Widget, app or sending down for all shops, or any outage above 4 hours | Status page, banner, mail to owners and admins |

The level follows the severity of [`42-quality.md`](./42-quality.md) 4.18: `sev1` is `critical`, `sev2` `major`, `sev3` `minor`; a `sev4` gets no status post.

1. The on-call person acknowledges the alert ([`40-infrastructure.md`](./40-infrastructure.md) 4.11) and opens `status-communication`.
2. `pnpm ops:status-post` publishes the post through Gatus on `probe-1`; while the database answers it also writes `status_incidents` and emits `platform.status_incident.posted`, which drives banner and mail.
3. States: `investigating` → `identified` → `monitoring` → `resolved`; an update follows at the time the last post named, at most 2 hours later.
4. The report under `incidents/<date>-<slug>`: summary, impact, timeline (Europe/Berlin), cause, fix, prevention.
5. Planned maintenance is posted 5 business days ahead, in state `scheduled` until it starts, and avoids November (O19), except security fixes.

A security incident follows [`41-privacy-security.md`](./41-privacy-security.md) 4.11; its status post names only the affected function.

### 4.16 Support process

| `support.level` | Channels | First response |
| --- | --- | --- |
| `docs` (Free) | Help centre; the form for `billing`, `account`, `privacy`, `security`, `accessibility` | No target; privacy and security as [`41-privacy-security.md`](./41-privacy-security.md) requires |
| `email` (Start) | Form, `support@{{domain}}` | 16 business hours |
| `email_onboarding` (Grow) | As Start; one onboarding call | 8 business hours |
| `priority` (Scale) | As Start, answered first; named contact | 4 business hours |
| `sla` (Enterprise) | By contract | By contract |

- A shop in its trial gets the level of the plan in `features_of`. Languages: German and English (O14).
- The platform opens a request itself, with channel `system`, when a rehearsal run holds a system flag ([`13-brain.md`](./13-brain.md) 4.9).
- A request with channel `setup` or `system`, or with category `setup`, from a shop whose set-up wizard is not `completed` gets level `email_onboarding` (first response within 8 business hours) on every plan, and the form offers category `setup` to such a shop on every plan. „Gemeinsam einrichten“ is free and never books the set-up service ([`22-billing.md`](./22-billing.md) 4.12).
- The form takes category (`setup`, `advisor`, `brain`, `mail`, `billing`, `account`, `privacy`, `security`, `accessibility`, `defect`, `other`), subject and up to 4,000 characters, no attachments. It adds shop, member, route, set-up step, last `request_id`, app version, UI language and level.
- `redactSupportText` replaces e-mail addresses, phone numbers and runs of 9 or more digits with „[entfernt]“ / "[removed]" (DOC-042).
- `platform.support.forward` mails the request to `support@{{domain}}` with subject `[S-<number>] <category> · <shop domain>`; `support_received` confirms to the member with reference and target.
- The founder answers from the shared mailbox, keeping the reference. Ops `/support` lists requests by `due_at`, records the first response, creates a row from a member's mail and closes with a resolution: `answered`, `docs_gap`, `defect`, `feature_request`, `duplicate`, `no_reply`.
- `docs_gap` opens a documentation issue naming the slug; `defect` opens an issue with a synthetic reproduction (SEC-020). A monthly review of categories and gaps feeds the help centre and the FAQ (DOC-046).
- Default: the onboarding call is offered by mail with three time slots, because a scheduler is a further sub-processor that first needs a register entry ([`41-privacy-security.md`](./41-privacy-security.md)).
- No phone line and no live chat. A question that needs shop data waits for the support-access grant (AUT-022), which the help panel offers.
- Default: the shared mailbox of the provider chosen under O36 (b), with a processing agreement and register entry, plus `support_requests`, because pilot volume needs no help desk. P3: an ADR on a self-hosted help desk (candidates in [`research/eu-tooling.md`](./research/eu-tooling.md)) once requests exceed 30 a week or a second person answers.

### 4.17 Definition of done for documentation

The pull-request template ([`AGENTS.md`](./AGENTS.md)) carries this checklist:

1. The owner chapter changed first; requirement ids named.
2. Help pages of every changed screen or behaviour updated in both languages; a new screen has a `help.ts` entry and a page.
3. Shots regenerated and looked at; alt texts in both catalogs.
4. New terms in the glossary; new labels in both catalogs.
5. A changed public contract: developer page or source updated, change entry for `developers`, compatibility check green.
6. A new setting, plan feature, metric, error code or health check: its source has a description in both languages.
7. A new alert code has a runbook; a new service or networked library has an ADR and a register entry.
8. A changed contract document has a new version with `meta.json` and lawyer review.
9. A change entry with its audiences.

**PoC reference.** The PoC kept each fact in one owner document and live status in one file. Its screenshots were manual and went stale. Its widget contract changed only additively, never renamed an event read by name, and listed changes with dates. Files: `docs/README.md`, `docs/FEATURE_INVENTORY.md`, `docs/frontend/API_CONTRACT.md` (section 0, appendix A), `docs/screenshots/`, `CLAUDE.md`.

## 5. Data

| Table (level) | Columns | Retention |
| --- | --- | --- |
| `support_requests` (tenant) | `shop_id`, `id`, `number` (unique; shown `S-<number>`), `member_id` (identifier), `channel` (`form`, `setup`, `mail`, `system`), `category`, `subject` (content), `body_enc` (content, redacted), `route`, `step_key`, `last_request_id`, `app_version`, `language`, `support_level`, `created_at`, `due_at`, `first_response_at`, `state` (`open`, `waiting`, `closed`), `resolution`, `docs_slug`, `closed_at`, `operator_id` (identifier) | `subject`, `body_enc` cleared 12 months after `closed_at`; row until purge |
| `status_incidents` (platform) | `id`, `kind` (`incident`, `maintenance`), `level`, `components` text[], `state`, `title` and `last_post` jsonb (de, en), `started_at`, `next_update_at`, `resolved_at`, `report_slug`, `created_by` (identifier) | Kept |

Files: `packages/core/support/` (`supportDueAt`, `redactSupportText`, business calendar), `packages/ui/help.ts`, `packages/modules/trust/legal/`, `packages/contracts/widget/public-api.ts`, `packages/contracts/export/`, `docs/{adr,runbooks,changes,releases,engineering}/`.

## 6. Interfaces

- **Routes:** `POST app.{{domain}}/app/api/support-requests` (member session; bucket `support.request`, 10 per hour per shop); ops screen `/support`.
- **Jobs:** `platform.support.forward` (on create); `platform.support.check` (every 15 minutes; raises `platform.support_overdue`, warning, audience `operator`, runbook `support-overdue`).
- **Events:** `platform.support_request.created`, `platform.status_incident.posted`.
- **Notification type** for [`19-admin-app.md`](./19-admin-app.md) 4.7: `platform.incident` on `major` (in app) and `critical` (in app and mail to O A, mandatory).
- **Templates** for [`17-messaging.md`](./17-messaging.md): `support_received` (member), `support_forward` (mailbox).
- **Commands:** `pnpm docs:check`, `pnpm docs:spec-check` (both in `pnpm check`), `pnpm docs:shots`, `pnpm docs:release <tag>`, `pnpm ops:status-post`; [P3] `pnpm api:openapi`, `pnpm api:breaking`.
- **Environment:** `SUPPORT_MAILBOX` (default `support@{{domain}}`), the forwarding address.

## 7. User interface

The help panel is [`19-admin-app.md`](./19-admin-app.md) 4.9's. Ops `/support` lists reference, shop, category, level, age, `due_at`, state · open, record answer, create from mail, close.

| Element | DE | EN |
| --- | --- | --- |
| Form | „Anfrage an den Support“ · „Worum geht es?“ | "Contact support" · "What is it about?" |
| Text hint | „Was wollten Sie tun, und was ist passiert? Bitte keine Passwörter und keine Kundendaten.“ | "What did you want to do, and what happened? No passwords and no customer data, please." |
| Notes | „E-Mail-Adressen und Telefonnummern ersetzen wir durch [entfernt]. Mitgesendet: Shop, Seite, Version, Anfrage-ID.“ | "We replace e-mail addresses and phone numbers with [removed]. Sent along: shop, page, version, request ID." |
| Target | „Erste Antwort innerhalb von {hours} Stunden während unserer Geschäftszeiten (Montag bis Freitag, 9–17 Uhr deutscher Zeit).“ | "First answer within {hours} business hours (Monday to Friday, 9:00–17:00 Berlin time)." |
| Free | „Ihr Tarif enthält das Hilfe-Center. Fragen zu Abrechnung, Konto, Datenschutz, Sicherheit und Barrierefreiheit beantworten wir immer.“ | "Your plan includes the help centre. We always answer questions on billing, account, privacy, security and accessibility." |
| Set-up | „Während der Einrichtung helfen wir Ihnen in jedem Tarif – erste Antwort innerhalb von 8 Stunden während unserer Geschäftszeiten.“ | "During set-up we help you on every plan – first answer within 8 business hours." |
| Sent | „Anfrage {reference} ist eingegangen.“ | "Request {reference} received." |
| Banner | „Störung bei {component}. Nächstes Update: {time} Uhr.“ · „Status ansehen“ | "Disruption affecting {component}. Next update: {time}." · "View status" |
| Maintenance | „Wartung am {date}, {from}–{to} Uhr: {component} kurz nicht erreichbar.“ | "Maintenance on {date}, {from}–{to}: {component} briefly unavailable." |
| `investigating` | „Wir untersuchen eine Störung bei {component}. Betroffen: {impact}. Nächstes Update bis {time} Uhr.“ | "We are investigating a disruption affecting {component}. Impact: {impact}. Next update by {time}." |
| `identified` | „Ursache gefunden: {cause}. Wir beheben sie. Nächstes Update bis {time} Uhr.“ | "Cause found: {cause}. We are fixing it. Next update by {time}." |
| `monitoring` | „Behoben. Wir beobachten {component} bis {time} Uhr.“ | "Fixed. We are watching {component} until {time}." |
| `resolved` | „Gelöst. Dauer: {from}–{to} Uhr. Bericht bis {date}.“ | "Resolved. Duration: {from}–{to}. Report by {date}." |
| Incident mail subject | „Störung bei {component} – aktueller Stand“ | "Disruption affecting {component} – current state" |
| Legal archive | „Version {n}, gültig ab {date}“ · „Was sich ändert“ | "Version {n}, valid from {date}" · "What changes" |

## 8. Privacy, security and failure behaviour

- Documentation sets no cookie and loads nothing from other hosts (WEB-036, WEB-037). Help links carry no identifiers (DOC-013).
- Support bodies are redacted, encrypted with the shop's data key and cleared after 12 months; the mailbox deletes on the same schedule. The platform is controller for support correspondence ([`41-privacy-security.md`](./41-privacy-security.md)).
- Shots, samples, issues and pull requests hold fixture data only (SEC-020).
- A missing page, anchor, shot, key or legal version fails the build, never the running app.
- The form cannot store: it shows `support@{{domain}}` instead. Forwarding fails: the job retries and the row stays visible in ops `/support`.
- Database down: `pnpm ops:status-post` still publishes on `probe-1` and records the row once the database is back. `www` down: help links fail; the support form still works, because it posts to `app`.

## 9. Acceptance checks

1. Removing the English version of a published page, or a slug or anchor named in `help.ts`, fails CI (DOC-002, DOC-012).
2. A page with „du“, a banned word, a forbidden synonym or a 26-word sentence fails `pnpm docs:check` (DOC-004).
3. Changing an allowance in `plans.json` changes `plans/plans` and every `<Plan>` without a page edit (DOC-005, DOC-006).
4. Renaming a button changes its shot and its `<Ui>` text in the next build, and the pull request lists the shot (DOC-007).
5. A crawl of the build finds no broken link or anchor and no request to another host (DOC-009).
6. Removing a field from a released `shopadvisor:*` event fails CI (DOC-018).
7. Changing a published contract text without a new version fails CI; a `material` version with 29 days' notice fails (DOC-032, DOC-033).
8. A request containing an e-mail address and a phone number is stored and forwarded with both replaced (DOC-042).
9. A Start request created at 16:00 on the Friday before Whit Monday gets `due_at` Wednesday 16:00; without a first response then, `platform.support_overdue` fires (DOC-043).
10. With the database stopped, `pnpm ops:status-post` publishes on `status.{{domain}}` (DOC-035).
11. A `critical` post notifies owners and admins of every active shop in the app and by mail; a `major` one only in the app (DOC-038).
12. A duplicated requirement id and a test naming an unknown id fail `pnpm docs:spec-check` (DOC-024).

## 10. Open points

**OPEN (owner):**
1. The binding language of terms and agreement (with O6). Default: German binds; English is a translation.
2. Public post-incident reports. Default: published for every `major` and `critical` incident.
3. Support hours (O14). Default: Monday to Friday, 09:00–17:00 Europe/Berlin, in German and English.
4. Support requests can name a shop's customer, whom `redactSupportText` does not remove and `trust.erasePerson` does not reach. Default: accepted; the form's redaction notice asks members not to name customers, and `subject` and `body_enc` are cleared 12 months after `closed_at`.

**To verify at build time:** Starlight serving `/hilfe` and `/help` as locales of one collection beside an English-only one; Pagefind per language with front-matter terms; `starlight-openapi` rendering OpenAPI 3.1 `webhooks`; Gatus announcements, their languages and how to post them; external links opening in a new tab from Shopify's admin frame; the EN 301 549 version; the `Deprecation` and `Sunset` header formats; Shopify's rules for changing a released Flow trigger; a fixed clock in the fixture shops; versions and licences of the help-desk candidates.

**Conflicts and requests:**
- The research proposed `/docs`; the foundation's `/hilfe`, `/help` and `/developers` are used.
- [`README.md`](./README.md) and [`40-infrastructure.md`](./40-infrastructure.md) make 40 the owner of runbooks; here 31 owns template, index and required list, and owner chapters write the content.
- [`40-infrastructure.md`](./40-infrastructure.md) section 7: add the component „E-Mail-Versand“ / "E-mail sending" [P2].
- [`19-admin-app.md`](./19-admin-app.md): ops `/support`, type `platform.incident`, the `support-requests` route, accessibility results, `help.ts` per 4.2, `.help_anchor` keys.
- [`12-widget.md`](./12-widget.md): `public-api.ts`, a storage-key registry, `a11y-report.json`. [`17-messaging.md`](./17-messaging.md): two templates. [`22-billing.md`](./22-billing.md): the trial's support level. [`41-privacy-security.md`](./41-privacy-security.md): register entries for mailbox and scheduler; a version number in the Annex 2 file. [`30-site.md`](./30-site.md): archive pages `<page path>/v<N>`. [`15-trust.md`](./15-trust.md): the export schema in `packages/contracts/export/`. [`16-outreach.md`](./16-outreach.md): Flow has no actions. [`42-quality.md`](./42-quality.md): tag format, `docShot`. [`04-api.md`](./04-api.md): OpenAPI file and headers. [`01-foundation.md`](./01-foundation.md): the two tables, jobs and events; `status_incidents` on the platform allow-list.
