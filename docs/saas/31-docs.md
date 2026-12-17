# 31 — Documentation

> **Owner of:** documentation as a product — the merchant help centre (German and English), the developer documentation, the engineering documentation in the repository (keeping the specification true, ADRs, the runbook template and index, change entries, release notes, onboarding notes), the documentation checks, the localisation workflow of documentation, versions and archive of legal documents, the widget's conformance statement, the content of the status page and incident communication, and the support process.
> **Not here:** the help action, InfoTip and help panel in the app ([`19-admin-app.md`](./19-admin-app.md) 4.9); the website and its legal pages ([`30-site.md`](./30-site.md)); what legal documents say and the notice rule for changes ([`15-trust.md`](./15-trust.md) TRU-063, [`41-privacy-security.md`](./41-privacy-security.md)); support levels per plan ([`22-billing.md`](./22-billing.md)); probes, alerting and infrastructure runbook contents ([`40-infrastructure.md`](./40-infrastructure.md)); test layers and the release process ([`42-quality.md`](./42-quality.md)); the public contracts themselves ([`04-api.md`](./04-api.md), [`12-widget.md`](./12-widget.md), [`16-outreach.md`](./16-outreach.md)).

Tooling facts come from [`research/eu-tooling.md`](./research/eu-tooling.md) (15 December 2026).

## 1. Purpose and scope

Merchants are not engineers. They learn the product from the app's own words and from pages that never contradict it. Developers build against contracts that must not break silently. The platform team, one founder at first, must find the rule, the decision and the next step at night. This chapter makes documentation a build artefact: each fact is written once, pages are generated from the source that owns the fact, and CI fails when a page is missing, stale or wrong.

| Capability | Phase |
| --- | --- |
| Documentation pipeline: Starlight site, fact components, `pnpm docs:check`, `pnpm docs:spec-check`; specification in `docs/`, ADRs, onboarding notes | P0 |
| Help centre pages of P1 capabilities in German and English; screenshots from tests; search; the slug contract of `help.ts` | P1 |
| Developer pages: JavaScript API, events, theme blocks, deep links, data export, versioning, changelog, theme-developer guide | P1 |
| Runbook template and index; change entries and release notes; status-page components and incident templates; support process; legal document versions and archive; conformance statement | P1 |
| Help pages of P2 capabilities (customers, Desk, sending, tests, reports) | P2 |
| Public API, webhooks, Flow triggers, agency guide; help pages of P3 capabilities; decision on a help-desk tool | P3 |
| Help pages of P4 capabilities; a further help-centre language only by a new decision | P4 |

## 2. Concepts

| Term | Meaning |
| --- | --- |
| Help centre (Hilfe) | Merchant pages under `www.{{domain}}/hilfe` (German) and `/help` (English) |
| Developer documentation | English pages under `www.{{domain}}/developers` |
| Slug | The language-independent path of a help page, the same under `/hilfe/` and `/help/` |
| Help anchor | A stable, language-independent anchor id inside a page, set with `<HelpAnchor>` |
| Page template | One of four page structures: how-to, concept, reference, troubleshooting (4.3) |
| Fact component | An MDX component that renders a fact from the file that owns it (4.5) |
| Generated page | A page whose body is rendered from a source file at build time |
| Doc shot | A screenshot taken by a Playwright test through `docShot`, never by hand |
| Public contract | What code outside ours relies on: JavaScript API, events, deep links, theme block settings, REST API, webhooks, Flow triggers, export schema |
| Change entry | A file in `docs/changes/` that describes one noticeable change for one or more audiences |
| Release notes | The internal record of one production release, generated from change entries |
| Legal document version | An immutable, numbered version of a legal document with a date of effect |
| Support request | One request from a member to the platform team; a row of `support_requests` |
| Business hours | Monday to Friday, 09:00–17:00 Europe/Berlin, except German nationwide public holidays, 24 and 31 December |
| Incident level | `minor`, `major`, `critical`: how widely an incident is communicated (4.14); not the alert severity of [`40`](./40-infrastructure.md) |

## 3. Requirements

### 3.1 Help centre

- **DOC-001** [P1] The help centre must be static pages built by `apps/site` with Starlight under `www.{{domain}}/hilfe/<slug>` and `/help/<slug>`, with the same slug in both languages, because `packages/ui/help.ts` maps each screen to one slug.
- **DOC-002** [P1] A page must be built for production only with `status: published`, and CI must fail when a published help page lacks its counterpart in the other language (PRD-019).
- **DOC-003** [P1] Every help page must follow one of the four templates of section 4.3, with the template's required sections in order.
- **DOC-004** [P1] `pnpm docs:check` must fail on a sentence over 25 words, an informal German pronoun, a forbidden synonym of the glossary (PRD-001) or a word of the banned list of section 4.4.
- **DOC-005** [P1] UI labels, setting defaults, plan figures, metric definitions, permissions and error messages must appear in pages only through the fact components of section 4.5, and CI must fail when a page quotes a catalog string verbatim outside them.
- **DOC-006** [P1] A page marked "generated" in section 4.2 or 4.8 must be rendered from its source at build time and contain no hand-written fact of that source.
- **DOC-007** [P1] Every screenshot must be produced by `docShot` in a Playwright test and regenerated by `pnpm docs:shots` in every release build, and a production build must fail on a missing shot.
- **DOC-008** [P1] Screenshots must show only the synthetic fixture shops of `packages/testing` at the frozen fixture time, crop to the screen's content, exist per language and carry alt text from the catalog.
- **DOC-009** [P1] Search must run in the browser on Pagefind indexes built per language, and no documentation page may load a script, font, image or request from a third-party host (SEC-029).
- **DOC-010** [P1] A page of the group `trust/` must be published in a language only after the lawyer (O6) has reviewed that language version after its last content change, and it must say that it is not legal advice.

### 3.2 Links from the merchant app

- **DOC-011** [P1] `packages/ui/help.ts` must map every screen route of [`19-admin-app.md`](./19-admin-app.md) sections 7.2 and 7.4, and `/setup`, to the slug section 4.2 names, and every InfoTip that ends with „Mehr erfahren“ / "Learn more" to a slug and a help anchor.
- **DOC-012** [P1] `pnpm docs:check` must fail when a slug or anchor named in `help.ts` is missing in either language (ADM-044).
- **DOC-013** [P1] A help link must open the page in the member's UI language in a new browser tab and carry no shop, member, session or request identifier in its URL.
- **DOC-014** [P1] A help anchor must never be renamed or removed while `help.ts` names it; a moved section keeps its old id as an alias.

### 3.3 Developer documentation

- **DOC-015** [P1] The developer documentation must be English only, under `www.{{domain}}/developers`, with the pages of section 4.8 for every capability that is live for any shop.
- **DOC-016** [P1] The pages on `window.ShopAdvisor`, the `shopadvisor:*` events, deep links and theme blocks must be generated from `packages/contracts/widget/public-api.ts` and the Liquid schemas in `extensions/theme/blocks/`.
- **DOC-017** [P3] The API reference and the webhook catalogue must be rendered from `packages/contracts/openapi/public-v1.json`, generated by `pnpm api:openapi`, and CI must fail when the committed file differs from a fresh generation.
- **DOC-018** [P1] CI must fail when a change removes, renames or narrows a part of a released public contract within its major version (section 4.9).
- **DOC-019** [P1] A deprecated part of a public contract must keep working for at least 12 months after its deprecation appears in the changelog and may be removed only in a new major version, except to close a vulnerability (SEC-045).
- **DOC-020** [P1] Every change to a public contract must carry a change entry for the audience `developers`, and the changelog page and its Atom feed must be generated from those entries.
- **DOC-021** [P1] `/developers/data-export` must be generated from the export schema that `trust.export.build` writes into every export as `schema.json`.
- **DOC-022** [P1] Each stable widget release must publish its conformance statement (WGT-053) at the slug `trust/widget-accessibility` in both languages, generated from the release's checklist results, and keep every earlier statement at a URL that names its panel version.

### 3.4 Engineering documentation

- **DOC-023** [P0] The specification must live in `docs/` of the repository, and a pull request that changes behaviour must change the owner chapter in the same pull request ([`AGENTS.md`](./AGENTS.md)).
- **DOC-024** [P0] `pnpm docs:spec-check` must fail on a duplicate or unregistered requirement id, a requirement without a phase tag, a broken relative link or anchor, an `OPEN (owner)` line without a default, or a test that names a requirement id that does not exist.
- **DOC-025** [P0] Every architecture decision must be an ADR in `docs/adr/` in the template of section 4.10, and a pull request that adds a service, adds a library with a network call or replaces a stack row of [`01-foundation.md`](./01-foundation.md) must contain one (SEC-011).
- **DOC-026** [P1] Every runbook must exist under `docs/runbooks/` in the template of section 4.10, the index `docs/runbooks/README.md` must be generated from the runbooks' front matter, and CI must fail when an alert code names a missing runbook (OPS-093).
- **DOC-027** [P1] A merged pull request that changes something a merchant, a developer or the platform team can notice must add a change entry under `docs/changes/`.
- **DOC-028** [P1] Every production release must produce `docs/releases/<release tag>.md` from its change entries, listing migrations, flag changes, requirement ids and manual steps.
- **DOC-029** [P0] The commands in `docs/engineering/onboarding.md` must run weekly in CI on a fresh clone, so that the onboarding notes cannot go stale.

### 3.5 Localisation

- **DOC-030** [P1] German must be the source language of the help centre, and a pull request that changes one language of a help page must change the other language in the same pull request.
- **DOC-031** [P1] A translation drafted by a model must be reviewed by a person fluent in the target language before publication, recorded as `translation_review` in the page's front matter.

### 3.6 Legal documents

- **DOC-032** [P1] Every legal document of section 4.12 must exist as immutable, numbered versions in `packages/modules/trust/legal/`, each with a date of effect, German and English text, and a change summary of at most 150 words per language.
- **DOC-033** [P1] A version must count as `material` unless the lawyer's review records it as `editorial`, and CI must refuse a `material` version whose date of effect is less than 30 days after its announcement date (TRU-063).
- **DOC-034** [P1] Every published version must stay retrievable at a stable versioned URL, with a comparison to its predecessor, and must never be deleted.

### 3.7 Status page and incidents

- **DOC-035** [P0] `status.{{domain}}` must show the components of section 4.14 with German and English names (OPS-074).
- **DOC-036** [P1] For a `major` or `critical` incident the first status post must appear within 30 minutes of the alert's acknowledgement, each post must name the time of the next update, and a resolution post must close the incident.
- **DOC-037** [P1] Status posts, banners and incident mails must be written from the templates of section 7.3 and must name no shop, person or personal data.
- **DOC-038** [P1] A `critical` incident must reach the owners and admins of the affected shops in the app and by mail, and a `major` one in the app.
- **DOC-039** [P1] Every `major` or `critical` incident must get a post-incident report on the status page within 5 business days.

### 3.8 Support

- **DOC-040** [P1] Channels and first-response targets must follow the `support` object of `plans.json` as section 4.15 maps it, counted in business hours.
- **DOC-041** [P1] „Support kontaktieren“ ([`19`](./19-admin-app.md) 4.9) and „Gemeinsam einrichten“ (ONB-005) must create a `support_requests` row with screen or step, last `request_id`, category and support level, and confirm it to the member by mail with its reference.
- **DOC-042** [P1] Request text must pass `redactSupportText` before it is stored or forwarded, so that e-mail addresses and phone numbers in it are replaced, and the member must be told.
- **DOC-043** [P1] `due_at` must come from the pure function `supportDueAt`, and a request without a first response at `due_at` must raise `support.target_missed`.
- **DOC-044** [P1] A request must be closed only with a `resolution`, and the resolution `docs_gap` must name a slug or `new_page` and open a documentation task that holds no personal data (SEC-020).
- **DOC-045** [P1] The platform team must never ask a merchant for a password, a sign-in code or a screenshot that shows customer data, and must see personal data only under the support-access grant (AUT-022).
- **DOC-046** [P1] An FAQ entry must answer a question asked by at least two shops and link the page that answers it in full.

### 3.9 Definition of done

- **DOC-047** [P1] A work package must not be merged until its pull request ticks the documentation checklist of section 4.16 and `pnpm docs:check` and `pnpm docs:spec-check` are green.
