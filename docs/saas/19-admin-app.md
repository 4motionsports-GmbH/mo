# 19 — The merchant app

> **Owner of:** the admin user interface as a whole — the two shells, navigation, the screen inventory, screen states, the URL-state contract, UI terms, formatting, the permission matrix, notifications and digests, keyboard shortcuts, accessibility and performance targets, in-app help, the operator console and the admin blocks.
> **Not here:** what a module computes or stores (chapters [`11-advisor.md`](./11-advisor.md) to [`18-proof.md`](./18-proof.md), [`22-billing.md`](./22-billing.md)); the glossary, staff language and form of address ([`02-product.md`](./02-product.md)); the onboarding wizard ([`20-onboarding.md`](./20-onboarding.md)); sessions, roles, impersonation rules and the audit log ([`21-auth.md`](./21-auth.md)); help content ([`31-docs.md`](./31-docs.md)); how budgets are measured ([`42-quality.md`](./42-quality.md)).

Shopify facts come from [`research/shopify-platform.md`](./research/shopify-platform.md), collected on 15 December 2026.

## 1. Purpose and scope

The merchant app is where shop staff see what the product did, decide what it may do next and show that it was lawful. Its users are not engineers. It runs inside the Shopify admin (embedded shell) and, for invited users, on its own (standalone shell). The same process serves the operator console of the platform team on its own hostname.

| Capability | Phase |
| --- | --- |
| Embedded shell, navigation, screen states, URL state, German and English, formatting, permission matrix | P1 |
| Home, Conversations, Brain, Proof (advisor figures, attributed orders), Sign-ups (captured addresses), Settings, Trust, Health, Plan and usage | P1 |
| Operator console: tenants, budgets, flags, dead letters, capacity register, version watch, support view | P1 |
| Standalone shell; invitations | P2 |
| Desk (list and review), Customers, Customer X-ray, Proof (tests, reports), sending settings, Desk digest | P2 |
| Campaigns, open questions, suggestions, guided selling, integrations, keyboard mode, shop switcher, bulk selection, admin blocks | P3 |
| Autopilot policy per play | P4 |

The empty shell on both hostnames is built in Phase 0.

## 2. Concepts

| Term | Meaning |
| --- | --- |
| Shell | Everything around a screen: navigation, title bar, toasts, save bar, full-screen frame. Two implementations: **embedded** (Shopify App Bridge) and **standalone** (own). |
| Workspace | A screen that covers the whole window: Desk review, mail composer, Brain editor. |
| Screen state | `loading`, `empty`, `error`, `not_configured`, `not_entitled` or `not_permitted` (section 4.3). |
| Permission key | `<module>.<resource>.<action>`. Section 4.6 maps the roles `owner`, `admin`, `editor`, `viewer` of chapter 21 to keys. |
| Attention item | A row in `notifications`: something a person must act on, shown on Home until resolved. |
| Support view | A platform operator looking at one shop's merchant app under the impersonation rules of chapter 21. |

## 3. Requirements

### 3.1 Shell and navigation

- **ADM-001** [P1] Every merchant screen must be a route under `app.{{domain}}/app/*` that renders the same content in both shells.
- **ADM-002** [P1] The embedded shell must draw no sidebar, top bar or global search and declare navigation only through `<s-app-nav>`, because Shopify's review rejects a recreated admin frame.
- **ADM-003** [P2] The standalone shell must render navigation and account menu from the same registry `packages/ui/nav.ts`.
- **ADM-004** [P1] A workspace must open only when the user activates a button or row, never from the navigation or on page load (Shopify requirement 2.2.7).
- **ADM-005** [P1] A screen's loader must read only that screen's data; the root loader only principal, shop summary, flags, entitlements and badge counts.
- **ADM-006** [P1] Navigation badges must be read-only counts that render nothing when their query fails.
- **ADM-007** [P1] Standard screens must be built from Polaris web components; own components are allowed only where section 4.2 lists them.
- **ADM-008** [P1] In the embedded shell no preference, draft or filter may depend on a cookie or web storage, because the app must work in an incognito window.
- **ADM-009** [P1] Screens must reach toast, save bar and workspace only through `useShell()` in `packages/ui/shell`.

### 3.2 Screens and states

- **ADM-010** [P1] Every screen must implement the six states of section 4.3.
- **ADM-011** [P1] Search, filters and actions of a list must stay usable while the list is empty, not configured or in error.
- **ADM-012** [P1] A `not_entitled` screen must name the feature and the lowest plan with it, link to `/app/plan`, and show no invented sample data.
- **ADM-013** [P1] A write action must show a pending state, ignore a second activation, and report failure as a toast with the localised message and `request_id`.
- **ADM-014** [P1] A confirmation dialog must appear only for deletions, sends to more than one person, plan changes and paid runs.
- **ADM-015** [P1] A form with unsaved changes must show the shell's save bar and ask before the user leaves.
- **ADM-016** [P1] Work longer than a request must appear as job progress, polled every 3 seconds, that survives a reload.
- **ADM-017** [P1] A list and its total must come from one query, so filter and count cannot disagree.
- **ADM-018** [P1] Links in a mail preview must be inert, so a click never unsubscribes or confirms anyone; the sandbox is AUT-061.
- **ADM-019** [P1] Records flagged `is_test` must carry a "Test" badge and stay hidden until the user switches test data on.

### 3.3 URL state

- **ADM-020** [P1] Every filter, sort, period, page, tab and selected record must be in the URL as section 4.4 defines.
- **ADM-021** [P1] URL parameters must be language-independent keys, parsed by pure functions in `packages/ui/url-state` that drop unknown values and clamp ranges.
- **ADM-022** [P1] A filter change must navigate and re-run the loader; a selection change must only replace the history entry.

### 3.4 Language and formatting

- **ADM-023** [P1] Markup in `apps/admin` and `packages/ui` must contain no readable string literal; a lint rule sends every string through `packages/i18n`.
- **ADM-024** [P1] When Shopify reports no staff locale, `Accept-Language` must decide the UI language, then `en`.
- **ADM-025** [P1] Numbers, money, dates and durations must be formatted only by `packages/platform/format`; lint must forbid `toLocale*String` and `Intl.*` in `apps/admin`.
- **ADM-026** [P1] Dates must render in the shop's time zone on server and client, so hydration never yields a different string.

### 3.5 Permissions

- **ADM-027** [P1] Every screen route and action must name exactly one permission key of section 4.6 in `requirePermission` (AUT-026).
- **ADM-028** [P1] A user without a permission must not see the action's control and must see `not_permitted` for a whole screen.
- **ADM-029** [P2] Customer contact data must be masked in the loader for a principal without `customers.contact.view`.

### 3.6 Notifications

- **ADM-030** [P1] Home must list all unresolved attention items, critical first, each with one action link.
- **ADM-031** [P1] An attention item must be created once per `dedupe_key` and resolve itself when its condition clears.
- **ADM-032** [P1] Notification mails must contain counts, states and links only, never a customer's name, address or message text.
- **ADM-033** [P1] Each member must be able to switch off each mail type per shop, except the types marked mandatory in section 4.7.
- **ADM-034** [P2] An empty digest must not be sent.

### 3.7 Keyboard, accessibility, performance, help

- **ADM-035** [P1] Every function must work by keyboard alone with visible focus; the target is WCAG 2.2 level AA.
- **ADM-036** [P1] Every screen must pass the axe check in both languages and both colour schemes; each release's keyboard and axe results are the source of the app's conformance statement, which [`31-docs.md`](./31-docs.md) publishes at `trust/app-accessibility` (WEB-030).
- **ADM-037** [P1] Status must never be shown by colour alone; an icon-only button must have an accessible name and a tooltip, not a `title` attribute.
- **ADM-038** [P1] Focus must return to the opening control when a dialog or workspace closes.
- **ADM-039** [P3] A single-key shortcut must act only while focus is in the app, outside text fields, dialogs and menus, with no modifier held.
- **ADM-040** [P3] Every shortcut must have a visible control with the same effect, and each member must be able to switch shortcuts off.
- **ADM-041** [P1] At the 75th percentile in the field every screen must reach LCP ≤ 2.0 s, CLS ≤ 0.1 and INP ≤ 200 ms (Built for Shopify allows 2.5 s).
- **ADM-042** [P1] A list loader must answer in ≤ 400 ms at the 95th percentile; a route's own JavaScript must stay ≤ 150 KB compressed; a list page holds 50 rows.
- **ADM-043** [P1] An explanation must sit behind an InfoTip next to its label; paragraphs are allowed only inside `empty`, `not_configured` and `not_entitled`.
- **ADM-044** [P1] Every screen must link its help page through `packages/ui/help.ts`; CI must fail when a registered page is missing in either language.

### 3.8 Operator console and admin blocks

- **ADM-045** [P1] The operator console must be served only on `ops.{{domain}}`, with own components and no third-party script, because it holds cross-tenant rights.
- **ADM-046** [P1] Every write in the operator console must require a typed reason of at least 10 characters and write an audit entry.
- **ADM-047** [P1] A support view must show the shop name and the banner `auth.support.banner` on every screen.
- **ADM-048** [P1] While `support.access_until` is not in the future, a support view must mask every field of pii class `contact`, `content`, `behaviour` or `sensitive`.
- **ADM-049** [P1] The capacity register must show limit, use, headroom, alarm threshold, owner and last check for every `capacity_limits` row.
- **ADM-050** [P1] The version watch must show the pinned Shopify API version and its end of support, and alert 90 days before.
- **ADM-051** [P1] The dead-letter view must offer retry and discard per job and show ids only.
- **ADM-052** [P3] An admin block must apply the viewer's permissions, stay under 64 KB and contain no promotion.

## 4. Behaviour in detail

### 4.1 The two shells

| Aspect | Embedded | Standalone |
| --- | --- | --- |
| Shop in context | The shop of the session token | The session's active shop; the account menu links to the shop choice of chapter 21 (P3) |
| Navigation | `<s-app-nav>` with `<s-link>` | Own left navigation and account menu |
| Workspace | `<s-app-window>` loads the workspace route; title and actions come from its `<s-page>` | The same route as a full-window page with a close button |
| Toast, save bar | App Bridge | Own components in `packages/ui/shell` |
| Scripts | `app-bridge.js` first, then `polaris-2.js` | `polaris-2.js` only |
| Language | `memberships.locale`, read from Shopify | The account's `locale` |
| Colour scheme | The host's; light unless the host reports dark | The member's choice: `system`, `light`, `dark` |
| Plan changes | In the app | A link to the embedded app, because Shopify confirms the charge |

A deep link carries no shop (AUT-002). A record that is not in the active shop renders `not_found`. When a workspace closes, the opener re-runs its loader. A shop in a country that is not served sees only the screen of PRD-025.

### 4.2 Design system

- **Standard screens** use Polaris web components 2.x directly, typed by `@shopify/polaris-types`. Three patterns: index (toolbar, table, pagination), detail (back action, sections, tabs), settings (sections, save bar). Confirmations are `s-modal`.
- **Until Polaris 2.1 is stable** (release candidate on 11 December 2026) sorting is a toolbar select and bulk selection is not offered.
- **Own components** live in `packages/ui` and exist only for: `DeskWorkspace`, `MailPreview`, `MailEditor`, `TranscriptView`, `BrainEditor`, `Chart` (line, bar, funnel, sparkline), `PeriodPicker`, `InfoTip`, `StateBlock`, `ShortcutSheet`, the standalone shell and the operator console.
- **Tokens** are CSS custom properties in `packages/ui/tokens.css`, each with a light and a dark value that starts from the Polaris look. Colours: `--ui-bg`, `--ui-surface`, `--ui-surface-2`, `--ui-text`, `--ui-text-muted`, `--ui-border`, `--ui-accent`, `--ui-accent-soft`, `--ui-success`, `--ui-warning`, `--ui-critical`, `--ui-info`, `--ui-focus`, `--ui-chart-1` to `-5`. Scales: `--ui-radius-*`, `--ui-space-*`, `--ui-text-*`.
- An own component contains no literal colour, no pixel font size and no branch on the scheme. Dark mode is a token swap.
- One accent colour for interaction; status colours only for status; the system font stack; no web font.
- **Charts** assign the chart tokens per entity in a fixed order, never by rank, and never use a status colour for a series. Each chart offers its values as a table. Number columns use tabular digits.
- **Widths.** Every screen is verified at 1440, 1024 and 375 px. Workspaces stack their panes below 1280 px.

### 4.3 Screen states

| State | Shows | German | English |
| --- | --- | --- | --- |
| `loading` | Skeleton in the final layout; a text line after 10 s | „Das dauert länger als üblich …“ | "This is taking longer than usual …" |
| `empty` | What appears here and when | „Noch keine Gespräche. Sie erscheinen hier, sobald der Berater in Ihrem Shop sichtbar ist.“ | "No conversations yet. They appear here once the advisor is visible in your shop." |
| `empty`, filtered | A reset button | „Keine Treffer für diese Filter.“ · „Filter zurücksetzen“ | "No results for these filters." · "Reset filters" |
| `error` | Retry button, `request_id` to copy | „Das hat nicht geklappt.“ · „Erneut versuchen“ · „Fehler-ID“ | "That did not work." · "Try again" · "Error ID" |
| `not_configured` | One button to the place that fixes it | „Zum Senden fehlt noch die Absender-Domain.“ · „Jetzt einrichten“ | "Sending needs a sender domain first." · "Set up now" |
| `not_entitled` | Feature, lowest plan, link | „Der Eingang ist ab dem Tarif Start enthalten.“ · „Tarife ansehen“ | "The Desk is included from the Start plan." · "View plans" |
| `not_permitted` | Who can grant access | „Für diesen Bereich fehlt Ihnen die Berechtigung. Wenden Sie sich an {owner}.“ | "You do not have permission for this area. Ask {owner}." |

States render through `StateBlock` inside the list or panel area. `not_entitled` follows `entitled(shop, key)`, `not_permitted` follows `can()`. A failing panel shows `error` inside itself while the rest of the screen renders. A screen whose module flag is off has no navigation entry and answers `not_found`.

### 4.4 The URL-state contract

`N` navigates and re-runs the loader; `R` replaces the history entry only.

| Screen | Parameter | Values (default first) | Kind |
| --- | --- | --- | --- |
| every list | `q` · `sort` | search text up to 100 characters · key from the list's registry | N |
| every list | `after` | opaque cursor; an invalid one renders the first page | N |
| Home, Conversations, Proof | `range`, `from`, `to` | `30d`, `7d`, `90d`, `12m`, `custom` with ISO dates | N |
| Desk | `view` | `open`, `later`, `done` | N |
| Desk | `play` · `campaign` · `assignee` | play key · campaign id · `all`, `me`, `none` | N |
| Desk review | `item` | desk item id | R |
| Customers | `view` | `all`, `advised`, `consented`, `open_items`, `new`, `top`, `at_risk`, `leads` | N |
| Customers | `consent`, `stage`, `tier` | keys of [`14-customers.md`](./14-customers.md) | N |
| Customer | `tab` | `overview`, `orders`, `conversations`, `messages`, `consent` | R |
| Conversations | `outcome`, `assessment`, `need`, `lang` | keys of chapter 02 and [`11-advisor.md`](./11-advisor.md) | N |
| Brain · Brain editor | `kind`, `status` · `item` | keys of [`13-brain.md`](./13-brain.md) · item id | N · R |
| Brain versions | `version`, `compare` | version ids | N |
| Campaigns | `status` | `running`, `draft`, `paused`, `ended` | N |
| Proof reports | `report` | report id | R |
| Audit log | `actor`, `event`, `range` | actor id · value of `audit_log.event` · as above | N |
| Settings pages | `#<section>` | section anchor | — |

Only values that differ from the default are written. A record opened by id is shown even when it is not on the current page. A text search in Conversations ignores the period, because "find that chat" must work across the whole history.

### 4.5 Formatting

- Catalog keys are `<navigation key>.<screen>.<element>`; shared strings are `common.*`; the operator console uses `ops.*`.
- The formatting locale is `de-DE` for `de` and `en-IE` for `en`. A staff locale of `de-AT`, `de-CH` or `en-GB` formats in its own style. Default `en-IE`, because it formats euro amounts the European way.
- `createFormatter({ locale, timeZone })` is created once per request from the principal and `shops.iana_timezone`. The client receives the same two values.

| Function | Output (`de-DE` · `en-IE`) |
| --- | --- |
| `number(1234.5)` · `percent(0.123)` | `1.234,5`, `12,3 %` · `1,234.5`, `12.3%` |
| `money(123456n, 'EUR')` | `1.234,56 €` · `€1,234.56` |
| `date(v)` · `dateTime(v)` | `16.12.2026` · `16/12/2026`; time as `14:05` in both, the 24-hour clock set explicitly |
| `relative(v)` | `vor 3 Stunden` · `3 hours ago`; older than 7 days falls back to `date` |
| any, value absent | `—` |

Periods are whole days in the shop's time zone, and the period picker names that zone. Money figures carry the net or gross label of chapter 02, section 4.5.

### 4.6 The permission matrix

Roles, their assignment and who may grant them are owned by [`21-auth.md`](./21-auth.md) (AUT-010, AUT-011, AUT-027). O = owner, A = admin, E = editor, V = viewer. "S" marks a `sensitive` key (AUT-018).

| Permission key | Action | Roles |
| --- | --- | --- |
| `home.screen.view`, `advisor.conversations.view`, `brain.items.view`, `outreach.desk.view`, `outreach.campaigns.view`, `customers.list.view`, `proof.figures.view`, `platform.health.view` | Read the screens of the group | O A E V |
| `customers.contact.view` | See e-mail, phone and postal address unmasked | O A E |
| `outreach.desk.decide` | Approve and send, schedule, skip, snooze, regenerate, edit a draft, assign | O A E |
| `outreach.plays.configure` | Switch a play, change thresholds and control share | O A |
| `trust.consent.record` | Record an opt-out a customer asked for | O A E |
| `customers.person.export` S, `customers.person.erase` S, `customers.merge.decide` | Export, erase or merge a person | O A |
| `customers.person.ask` [P3] | Ask a question about one customer, answered from that customer's record ([`14-customers.md`](./14-customers.md)) | O A E |
| `advisor.conversations.annotate`, `advisor.handovers.resolve` | Rate a conversation, mark a handover done | O A E |
| `advisor.widget.pause` | Pause or resume the advisor | O A |
| `brain.items.edit`, `brain.rehearsal.run` | Change the draft, answer open questions, run a rehearsal | O A E |
| `brain.versions.publish` | Publish the draft, return to an earlier version | O A |
| `outreach.campaigns.edit` | Create and change a campaign draft | O A E |
| `outreach.campaigns.run`, `proof.tests.manage`, `proof.pooling.decide` | Start, pause, end a campaign or a test; write notes on the Proof timeline; join pooled results | O A |
| `platform.settings.view` | Read settings pages | O A E |
| `platform.settings.edit`, `mail.sending.manage` S, `platform.integrations.manage` S | Change settings, sending domain, API keys, webhooks | O A |
| `platform.team.manage` S | Invite, change a role, remove | O A |
| `trust.legal.view`, `trust.texts.attest` S, `trust.agreement.accept` S, `trust.requests.process`, `trust.retention.edit`, `trust.shop.export` S, `platform.audit.view` | Read Trust pages, confirm a legal text, accept the data-processing agreement, answer a data request, change retention, export the shop, read the audit log | O A |
| `platform.support_access.grant` S | Grant or end support access to personal data | O |
| `platform.health.repair` | Re-run a sync or a check | O A |
| `billing.plan.view`, `billing.plan.change` S, `billing.topup.approve` S | Read plan and usage, change plan, approve a top-up or its cap | O A |

The matrix is the one file of AUT-025, with a unit test per cell. An admin can do what the installation needs: accept the agreement and choose the plan. Default: publishing the Brain and starting a campaign need an admin, because both change what many people receive. No workflow needs two people (PRD-006).

### 4.7 Notifications and digests

A subscriber in `packages/platform/notifications` turns domain events and shop-scoped `alerts` into `notifications` rows and enqueues `platform.notification.send`. Mails use the transactional route of [`17-messaging.md`](./17-messaging.md). Only legal and billing types are mandatory (PRD-005).

| Type | Trigger | In app | Mail to (default) | Mandatory | Phase |
| --- | --- | --- | --- | --- | --- |
| `billing.allowance` | Allowance at 80 % and at 100 %; advisor paused; a top-up charged or failed (`billing.topup.charged`, `billing.topup.failed`) | warning, critical | O A | yes | P1 |
| `billing.plan` | Trial ending (`billing.trial.ending`), plan changed, a change scheduled, billing frozen (`billing.plan.changed`) | warning | O A | yes | P1 |
| `trust.attestation` | A legal text needs a new confirmation (`trust.attestation.required`) | critical | O A | yes | P1 |
| `trust.request` | A data request arrives (`trust.request.received`); again 7 days before its deadline | critical | O A | yes | P1 |
| `onboarding.progress`, `onboarding.owner_action` | A set-up step done or waiting; a step that needs the owner; the mails of [`20-onboarding.md`](./20-onboarding.md) 4.12 | info, warning | As 20 4.12: the installing member, the members who opened the wizard, O for `onboarding.owner_action`, O A for `onboarding.live` | no; yes for `onboarding.owner_action` (legal) | P1 |
| `security.incident` | An incident notice for the shop (`incident_notices`); an in-app banner stays until a member chooses „Gelesen“ / "Acknowledge" | critical | O A | yes | P1 |
| `platform.incident` | A `major` or `critical` status post (`platform.status_incident.posted`, [`31-docs.md`](./31-docs.md) 4.15); a banner with the next update time stays until the incident is resolved | warning (`major`), critical (`critical`) | O A, only for `critical` | for `critical` | P1 |
| `platform.restriction` | An operator paused the shop's marketing (`mail.sending_pause.imposed`, [`17-messaging.md`](./17-messaging.md) 4.11) or suspended the shop (`platform.shop.suspended`, [`10-shopify-app.md`](./10-shopify-app.md) section 5); a banner stays until the pause is lifted or the shop reinstated: „Wir haben den Marketing-Versand Ihres Shops pausiert: {reason}. Fragen beantworten wir unter {supportEmail}.“ / "We have paused your shop's marketing mail: {reason}. We answer questions at {supportEmail}." or „Wir haben den Dienst für Ihren Shop ausgesetzt: {reason}. Export und Datenanfragen bleiben verfügbar. Fragen beantworten wir unter {supportEmail}.“ / "We have suspended the service for your shop: {reason}. Export and data requests remain available. We answer questions at {supportEmail}." (`{reason}`: the reason of the act's audit row) | critical | O | yes | P2 |
| alert code of a module | A health check of section 7.3 fails | by check | O A | no | P1 |
| `advisor.handover` | `advisor.handover.requested` | info | O A E | no | P1 |
| `support.view` | A support view started | — | O | no | P1 |
| `digest.weekly` | Monday: the weekly digest of chapter 02, section 4.2 | — | O A E | no | P1 |
| `digest.desk` | Daily: drafts waiting per play, items expiring today | — | E | no | P2 |
| `proof.report`, `proof.test` | Monthly report ready (`proof.report.ready`) · `proof.experiment.concluded` | info | O A | no | P2 |
| `brain.answer_unpublished` | An erasure re-check unpublished a published answer ([`13-brain.md`](./13-brain.md) BRN-070) | warning | O A E | no | P3 |
| `customers.xray` | „Kundenanalyse fertig“ / "Customer X-ray ready" (`customers.xray.ready`, [`14-customers.md`](./14-customers.md) 4.1 step 5) | info | O A | no | P2 |
| `mail.domain` | The sending domain is still unverified 24 hours and 7 days after its records were shown ([`17-messaging.md`](./17-messaging.md) 4.4 step 7) | warning | O A | no | P2 |

`outreach.digest.send` builds the digests at `notifications.digest_time` (default `07:30`, shop time zone) on `notifications.digest_weekdays` (default Monday to Friday). An unresolved condition sends one mail, one reminder after 72 hours, then none.

### 4.8 Keyboard shortcuts

The registry is `packages/ui/shortcuts.ts`; the sheet (`?`) is generated from it. Whether single keys reach the app inside Shopify's frame is not confirmed (section 10). The Desk therefore ships as a list with buttons in P2 and gets its keyboard mode in P3. Shortcuts with a modifier work in text fields.

| Scope | Key | Action |
| --- | --- | --- |
| Everywhere | `?` · `/` | Shortcut sheet · focus the screen's search |
| Desk review | `J` `K` | Next, previous item |
| Desk review | `S` · `A` | Approve and send · schedule |
| Desk review | `X` · `Z` · `R` | Skip · snooze 3 days · regenerate |
| Desk review | `E` · `O` · `Esc` | Edit the draft · open the customer · leave edit mode |
| Conversation | `J` `K` · `B` | Next, previous conversation of the list · improve this answer in the Brain |
| Brain editor | `Mod+S` · `Mod+Enter` | Save the draft · ask the test question |

### 4.9 In-app help

- An InfoTip opens on hover, focus and tap and closes with `Esc`. Its text is the catalog key `<label key>.help`, at most 60 words, and may end with „Mehr erfahren“ / "Learn more".
- Every page has the secondary action „Hilfe“ / "Help": this screen's help page, the shortcut sheet, and „Support kontaktieren“ / "Contact support" with the shop and the last `request_id` attached.
- The help panel shows an owner the state of support access with „Support-Zugriff für 7 Tage erlauben“ / "Allow support access for 7 days" and „Beenden“ / "End" (rule: chapter 21, section 4.4).
- Help pages are `www.{{domain}}/hilfe/<slug>` and `/help/<slug>`; `packages/ui/help.ts` maps each screen to the slug of [`31-docs.md`](./31-docs.md) 4.2. An InfoTip's „Mehr erfahren“ opens the anchor in the catalog key `<label key>.help_anchor`.
- „Support kontaktieren“ opens the support form of [`31-docs.md`](./31-docs.md) 4.16 in the help panel and posts to `/app/api/support-requests`; „Gemeinsam einrichten“ (ONB-005) creates the same row with channel `setup`.

### 4.10 Further rules learned in the PoC

- After a write a screen updates its state or re-runs its loader. It never reloads the window.
- A badge query never writes. Reopening a snoozed item belongs to a job.
- A status page shows states, never a key, a token or another secret value.

PoC reference: `docs/ADMIN_DASHBOARD.md` §2 (rendering model, URL contract, design system, dates) and §3.1 (inbox keys); `src/lib/admin-tabs.mjs`, `admin-datetime.mjs`, `admin-format.mjs`, `admin-customer-filter.mjs`, `admin-conversation-filter.mjs`; `src/app/admin/lib/`.

## 5. Data

The merchant app reads through the public interfaces of the modules. It owns three tables.

| Table | Purpose | Columns (pii class) | Key | Retention |
| --- | --- | --- | --- | --- |
| `notifications` (tenant) | Attention items | `shop_id`, `id`, `type`, `severity`, `subject_ref` (`identifier`; `<table>:<id>`), `dedupe_key`, `created_at`, `resolved_at`, `last_mailed_at`, `mail_count` (mails sent for the open condition: one mail, one reminder) (all others `none`) | unique `(shop_id, dedupe_key)` | 90 days after resolution |
| `member_preferences` (tenant) | A member's UI and mail choices | `shop_id`, `membership_id` (`identifier`), `color_scheme`, `shortcuts_enabled`, `mail_types_off` text[], `show_test_data` (boolean, default `false`, ADM-019) | `(shop_id, membership_id)` | With the membership |
| `platform_deadlines` (platform) | Vendor deadlines of the version watch | `id`, `vendor`, `subject`, `due_on`, `source_url`, `state` (`open`, `done`, `not_applicable`), `owner`, `note` (all `none`) | `id` | Kept |

## 6. Interfaces

- **Screen routes:** sections 7.2, 7.4 and 7.5. Reads are loaders; writes are actions of the same route.
- **Resource routes** under `/app/api/`: `GET jobs/:id` (progress), `POST support-requests` (a `support_requests` row, [`31-docs.md`](./31-docs.md) 4.16; bucket `support.request`), `POST preferences`, `POST vitals` (route id, shell, metric, value; no actor; recorded as OpenTelemetry histograms), `GET blocks/customer/:id` and `GET blocks/order/:id` (P3); and, owned by their modules, `POST ai-literacy` (15), `POST try/turns` with its stop route (11; the stream of the widget turn), `POST brain/sources` (13, P3) and `POST support-access` (21) ([`04-api.md`](./04-api.md) section 6).
- **Error codes shown by screens:** `forbidden`, `stepup_required`, `not_entitled`, `not_found`, `conflict`, `validation_failed`.
- **Jobs:** `platform.notification.send` (new); `outreach.digest.send` (registry).
- **Events consumed:** `billing.allowance.threshold_reached`, `billing.plan.changed`, `billing.trial.ending`, `billing.topup.charged`, `billing.topup.failed`, `trust.request.received`, `trust.attestation.required`, `advisor.handover.requested`, `proof.experiment.concluded`, `proof.report.ready`, `customers.xray.ready`, `platform.status_incident.posted`.
- **Settings:** `notifications.digest_time` (`07:30`), `notifications.digest_weekdays` (`[1,2,3,4,5]`).
- **Feature flags:** `admin.keyboard_mode`, `admin.blocks`. The standalone shell follows `auth.standalone_console`. A navigation entry also names the flag of its module (PRD-002).
- **Entitlement keys asked** (owned by [`22-billing.md`](./22-billing.md), through `entitled(ctx, key)`): `advisor.live`, `customers.list`, `desk.enabled`, `campaigns.enabled`, `proof.tests`, `proof.reports`, `brain.suggestions`.

## 7. User interface

### 7.1 Navigation

The order follows the working day: act, look up, teach, measure, configure. An entry shows when its module flag is on and the user holds the group's view permission. A `not_entitled` entry stays visible.

| # | Key | German | English | Badge |
| --- | --- | --- | --- | --- |
| 1 | `home` | Übersicht | Home | — |
| 2 | `desk` | Eingang | Desk | Open items |
| 3 | `customers` | Kunden | Customers | — |
| 4 | `conversations` | Gespräche | Conversations | Open handovers |
| 5 | `brain` | Beratungswissen | Brain | Open questions |
| 6 | `campaigns` | Kampagnen | Campaigns | — |
| 7 | `proof` | Wirkung | Proof | — |
| 8 | `trust` | Recht & Sicherheit | Trust | Open data requests, missing confirmations |
| 9 | `settings` | Einstellungen | Settings | — |

Health and "Plan and usage" have no entry. They are reached from Home, the Settings index and attention items.

### 7.2 Screen inventory

Routes are below `/app`. "W" marks a workspace.

| Screen (English · German) | Route | Module | Phase | Purpose · main actions |
| --- | --- | --- | --- | --- |
| Home · Übersicht | `/` | all | P1 | State, attention items, figures, the set-up checklist until hidden · open an item, continue set-up |
| Set-up · Einrichtung | `/setup` | onboarding | P1 | The set-up wizard of [`20-onboarding.md`](./20-onboarding.md), a page, not a workspace (20 7.1) · continue, skip, correct, test, request go-live |
| Outreach set-up · Einrichtung Mailversand | `/setup/outreach` | onboarding | P2 | Sending domain, sender, first play · continue, recheck |
| Desk · Eingang | `/desk` | outreach | P2 | Proposed actions by urgency · start review, filter, check now, assign |
| Desk review (W) · Prüfen | `/desk/review` | outreach | P2 | One draft with reason and checks · approve and send, schedule, skip, snooze, regenerate, edit |
| Mail composer (W) · Persönliche Mail | `/desk/compose` | outreach | P2 | One mail to one customer outside the queue · generate, edit, send |
| Plays · Anlässe | `/desk/plays` | outreach | P2 | State, thresholds, control share per play · switch, edit |
| Sign-ups · Erfasste Kontakte | `/customers?view=leads` | customers | P1 | Read-only list of the addresses captured in the widget (summary, contact, newsletter), the `customers` rows without a Shopify id: address, consent state, first seen, the conversation where one is linked; masked for a principal without `customers.contact.view` (ADM-029 applies to it from P1); never gated by an entitlement, because Shopify requirement 5.1.5 applies on every plan; until the Customers entry exists (P2) a link on Conversations opens it; from P2 it is the `leads` view of Customers · open the conversation |
| Customers · Kunden | `/customers` | customers | P2 | The customer base · search, filter, open |
| Customer · Kunde | `/customers/:id` | customers | P2 | One person · write personally, record opt-out, export, erase |
| Merge candidates · Dubletten | `/customers/merges` | customers | P2 | Pairs that may be one person · merge, keep apart |
| Customer X-ray · Kundenanalyse | `/customers/xray` | customers | P2 | The shop's measured order history · recompute, download PDF |
| Conversations · Gespräche | `/conversations` | advisor | P1 | All conversations with outcome · search, filter, open |
| Conversation · Gespräch | `/conversations/:id` | advisor | P1 | Transcript, analysis, outcome · rate, improve the answer, open the customer |
| Handovers · Übergaben | `/conversations/handovers` | advisor | P1 | Shoppers who asked for a person · mark done |
| Brain · Beratungswissen | `/brain` | brain | P1 | Draft against published, items by kind, gaps · edit, publish, rehearse |
| Brain editor (W) · Bearbeiten | `/brain/edit` | brain | P1 | Items of the draft, test question, difference · save, test |
| Try it · Ausprobieren | `/brain/try` | advisor | P1 | Chat with the draft in test mode · ask, correct an answer |
| Interview, Rehearsal · Einarbeitung, Probeberatung | `/brain/interview`, `/brain/rehearsal` | brain | P1 | Teach by answering; simulated conversations · answer, run, correct, sign off |
| Versions · Versionen | `/brain/versions` | brain | P1 | Published versions with author and note · compare, roll back |
| Catalog · Katalog | `/brain/catalog` | catalog | P1 | Sync state, counts, excluded products · resync, exclude |
| Open questions · Offene Fragen | `/brain/questions` | brain | P3 | Questions the advisor could not answer · answer, publish, dismiss |
| Suggestions · Verbesserungen | `/brain/suggestions` | proof | P3 | Proposed improvements with the number each rests on · accept, dismiss |
| Guided selling · Produktfinder | `/brain/finders` | advisor | P3 | Question flows per category · create, edit, switch |
| Campaigns · Kampagnen | `/campaigns`, `/campaigns/:id` | outreach | P3 | Audience, brief, offer, schedule, results · create, edit, start, pause, end, review drafts |
| Proof · Wirkung | `/proof` | proof | P1 | Advisor figures; from P2 customers, outreach, cost, pay-back, verdict |
| Attributed orders · Zugeordnete Bestellungen | `/proof/orders` | proof | P1 | Orders with attribution tier and path · filter |
| Tests · Tests | `/proof/tests`, `/proof/tests/:id` | proof | P2 | Tests with state and verdict · start, stop |
| Reports · Berichte | `/proof/reports` | proof | P2 | Monthly reports · read, download PDF |
| Trust · Recht & Sicherheit | `/trust`, section 7.4 | trust | P1 | Checklist of obligations · open a page |
| Settings · Einstellungen | `/settings`, section 7.4 | all | P1 | Index of the settings pages |
| Health · Systemstatus | `/health` | all | P1 | Checks with state and remedy · re-run |
| Plan and usage · Tarif & Verbrauch | `/plan` | billing | P1 | Plan, allowances, top-ups, AI cost · change plan, approve a top-up |
| My account · Mein Konto | `/account` | auth | P2 | Standalone only: the address, passkeys, second factor, sessions · add, remove, sign out everywhere, change the address, leave the shop ([`21-auth.md`](./21-auth.md) AUT-070, 4.5) |

### 7.3 Screen groups

| Group | Layout and data | Specific states and rules |
| --- | --- | --- |
| Home | Top to bottom: set-up progress with a link to the wizard; status line (advisor live, paused or test · plan · trial days left); attention items; figure tiles; weekly insights. Tiles P1: conversations, share with a recommendation, carts started, open handovers, allowance used. P2 adds drafts waiting, mails sent, attributed revenue by tier. | Before the first conversation the tiles are `empty` and link to the widget check. |
| Desk | Index: view tabs with counts, filters, „Jetzt prüfen“, primary button „Prüfen starten (n)“. Rows grouped Now, This week, Later: play, customer, reason, age, expiry, verdict. Review: three panes — queue; mail (subject, rendered preview, editor); review column (reason with evidence, checks with one fix each, products with price and availability, offer, customer card). Action bar under the mail. | `not_configured` while the sending domain is unverified or a confirmation is missing: drafts stay readable; "send" is disabled and names what is missing. A blocked draft names the blocking check. Approval needs no dialog, because draft, checks and recipient are on screen; a toast offers „Rückgängig“ for 10 seconds. After a decision the next item opens; its preview is prefetched. An item a colleague decided leaves the queue with a toast. |
| Customers | Index: summary line (customers · advised · with consent · with open items), each figure applying its view. Rows: name, e-mail, last activity, orders and revenue, badges (consent, lifecycle stage, value tier, advised n×). Detail: header with badges and actions, five tabs. X-ray: one section per measurement with a chart and the sentence it supports. | `not_configured` while the first import runs (progress from `sync_runs`) or the order history is not granted. A field Shopify withholds renders `—` with one notice. An erased person shows a tombstone page. The X-ray is never `not_entitled`. |
| Conversations | Rows: start, turns, language, outcome label, assessment, one-line summary, proof level as a label. Detail: `TranscriptView` (turns with time, product cards as shown, tool steps collapsed) and a side panel (analysis, need profile, outcome, feedback). | No name appears in the list. „Antwort verbessern“ opens the Brain editor with a prefilled item. |
| Brain | Overview: banner „n unveröffentlichte Änderungen · veröffentlicht: Version n“; items by kind with counts; gaps the draft could not fill; open questions; last rehearsal. Editor: item tree with search, item form, test panel (question, answer, items used), difference to the published version. | "Publish" opens a dialog with the change summary and the deterministic checks; a failing check disables it. |
| Campaigns | Detail: audience rule with funnel (matched → with consent → after caps and suppression → control group), brief, offer, schedule, results. | "Start" confirms with recipient count and allowance use. Drafts are reviewed in the Desk review with `campaign=<id>`. |
| Proof | One headline figure, cost, pay-back, the running test's verdict in words („Noch kein Urteil — voraussichtlich in n Wochen“), one trend chart; the attribution window and the gross margin are set here ([`18-proof.md`](./18-proof.md) 6). | Every figure has an InfoTip with its definition. No figure is written by a model. A new test shows the expected time to a verdict before it starts. |
| Trust | Checklist: obligation, state (done, action needed, not applicable), link. | A missing confirmation is an attention item and disables sending. |
| Health | One card per check: state (ok, warning, failing, not set up), since, the owner module's message, action. P1: Shopify connection (messages in chapter 10), catalog sync, widget visible on the live theme, AI route, privacy-policy block found (from go-live, [`20-onboarding.md`](./20-onboarding.md) 4.8). P2: customer import, sending domain, bounce and complaint rate, write-backs to Shopify. | A failing check is an attention item. |
| Plan and usage | Plan card (price, trial days left, next charge); allowance bars (used, included, projected at period end); top-ups and cap; AI cost of the period; plan comparison; invoices link to Shopify. | Upgrade, downgrade and cancellation work without contacting support, as Shopify's review requires. |

### 7.4 Settings and Trust pages

| Page (English · German) | Route | Contents | Phase |
| --- | --- | --- | --- |
| General · Allgemein | `/settings/general` | Shop name, time zone and currency (read from Shopify), advisor languages, show test data (default: each member's own switch, `member_preferences.show_test_data`, off) | P1 |
| Brand · Marke | `/settings/brand` | Logo, colours, signature, form of address, price note | P1 |
| Advisor · Berater | `/settings/advisor` | Live or paused, persona, greeting, widget look and position, templates without the widget (`widget.templates_excluded`), handover channel | P1 |
| Team · Team | `/settings/team` | Members with role and state, `auth.staff_default_role`, invitations (P2), reset of a member's sign-in (P2) | P1 |
| Notifications · Benachrichtigungen | `/settings/notifications` | Own mail types, digest time, colour scheme, shortcuts | P1 |
| Sending · Versand | `/settings/sending` | Sending domain, sender identities, link host, quiet hours, frequency cap | P2 |
| Integrations · Integrationen | `/settings/integrations` | Route to the e-mail tool, API keys, webhooks | P3 |
| Agreement · Auftragsverarbeitung | `/trust/agreement` | Agreement version, acceptance, PDF, sub-processors; the accepted terms version ([`15-trust.md`](./15-trust.md) TRU-062); an announced change with the objection ([`15-trust.md`](./15-trust.md) TRU-071); the pooling clause with the standing holdout ([`18-proof.md`](./18-proof.md) 6, O38 c) | P1 |
| Legal texts · Rechtstexte | `/trust/texts` | Consent texts per country and language, versions, confirmations | P1 |
| AI notice · KI-Hinweis | `/trust/ai` | What shoppers are told about the AI; read-only | P1 |
| Data requests · Datenanfragen | `/trust/requests` | Requests with deadline · export, erase | P1 |
| Retention · Aufbewahrung | `/trust/retention` | Window per data class | P1 |
| Audit log · Protokoll | `/trust/audit` | Who did what; support actions appear as "Support" | P1 |
| Shop data · Shop-Daten | `/trust/data` | Export everything; what happens after uninstall; announce or withdraw a switch under the Data Act ([`41`](./41-privacy-security.md) 4.17) | P1 |

Agreement, Legal texts and AI notice form the legal centre ("Rechtscenter"). The options on each page are owned by the module chapters; this chapter owns where they sit.

### 7.5 Operator console

Hostname `ops.{{domain}}`, reachable only inside the operator VPN through `mon-1` ([`40-infrastructure.md`](./40-infrastructure.md) OPS-013); routes below it. `/health` and `/capacity` show the firing `alerts` rows of their area above their figures. The audit events of the console's writes (ADM-046) are named in [`04-api.md`](./04-api.md) sections 19.2 and 19.3.

| Screen | Route | Shows · actions |
| --- | --- | --- |
| Tenants | `/tenants` | Shops with plan, state, install date, last activity, failing checks · search, open |
| Shop | `/tenants/:shopId` | Installation, plan and usage, health checks, sync runs, flags, recent errors by code, members by role · start a support view, set a flag, pause the advisor, re-run a job, impose or lift a sending pause (MSG-052), suspend or reinstate the shop (`operator_admin`, [`10-shopify-app.md`](./10-shopify-app.md) SHP-059); the operator acts of [`22-billing.md`](./22-billing.md) 6 (offer, goodwill, shop link, usage spike) |
| Health | `/health` | Per role: instances, queue depth and oldest job, webhook lag, AI latency and error rate, mail events; links to Grafana · re-admit an AI route skipped after a refused key or quota ([`11-advisor.md`](./11-advisor.md) 4.12); close a mail provider's `manual` deletion with its written confirmation ([`15-trust.md`](./15-trust.md) 4.14) |
| Budgets | `/budgets` | `ai_budgets`: spend against cap per shop and for the platform · raise, lower, pause |
| Flags | `/flags` | Registry with defaults and per-shop overrides · set, clear |
| Dead letters | `/dead-letters` | Failed jobs by queue: error code, attempts, shop · retry, discard, retry all of one code |
| Capacity | `/capacity` | `capacity_limits` (ADM-049) · edit limit and threshold, record a manual check |
| Onboarding | `/onboarding` | Shops by set-up step, mode and waiting time; the shop tab „Einrichtung“ · set mode, record an assist, copy a pilot's Brain from its preview store (`operator_admin`) |
| Incidents | `/incidents` | `security_incidents`: status, kind, severity, scope per shop · open, record containment, notify affected shops with confirmation ([`41-privacy-security.md`](./41-privacy-security.md) 4.11) |
| Support | `/support` | `support_requests` by `due_at`: reference, shop, category, level, age, state · open, record the first response, create a request from a member's mail, close with a resolution ([`31-docs.md`](./31-docs.md) 4.16) |
| Requests | `/requests` | Website demo and contact requests ([`30-site.md`](./30-site.md)): reference, kind, locale, country, status and age, without personal data · open the detail behind a typed reason (ADM-046, audited as `data.personal.read` in `platform_audit_log`, target `site_request`), set the status, add a note without personal data |
| Releases | `/releases` | Panel releases and advisor candidates by ring, their beacon rates, holds and the last deploys · promote, hold promotion, withdraw, clear a rollback hold (`operator_admin`, ADM-046; [`42-quality.md`](./42-quality.md) 4.13) |
| Versions | `/versions` | Shopify API version and end date; runtime, Shopify packages, model ids with retirement dates; `platform_deadlines` · add or close a deadline. An `open` deadline due within 90 days raises `platform.deadline_near` (warning, operator, runbook `version-watch`; ADM-050) |
| Audit | `/audit` | Platform audit log and support views · filter, export |
| Operators | `/operators` | Operator accounts · create, disable, change the address (`operator_admin` only; AUT-070) |
| Packs | `/packs` | Pack versions per `pack_key` with status and release kind · release as `normal` or `safety` (`operator_admin`, [`13-brain.md`](./13-brain.md) 4.12) |
| Policies | `/policies` | Jurisdiction policy versions per country with status · create a draft, review it (a second `operator_admin`, [`15-trust.md`](./15-trust.md) 4.7) |
| Clearances | `/clearances` | `legal_clearances` by key and version · record a clearance (`operator_admin`, [`41-privacy-security.md`](./41-privacy-security.md) SEC-051) |

Support view:

1. The operator opens a shop, chooses "Start support view" and types the reason. Chapter 21 creates the impersonation, its role (`viewer`, or `editor` where [`21-auth.md`](./21-auth.md) 4.4 allows it) and its time limit.
2. The merchant app renders under `ops.{{domain}}/support/app/*` in the standalone shell with the banner of ADM-047.
3. The owners get the `support.view` mail; the audit log shows the view as "Support" with the reason.
4. An act that AUT-023 refuses has no control in a support view.

### 7.6 Admin blocks

`extensions/admin-blocks` (P3) adds one block to Shopify's customer page and one to its order page. The customer block shows lifecycle stage, value tier, consent state, the last conversation with its outcome, open Desk items and a link into the app. The order block shows the order's attribution tier and path. Each block fetches from `/app/api/blocks/*` with the ID token.

### 7.7 UI terms

Product terms and their German words are in the glossary of chapter 02. Navigation and screen names are in 7.1, 7.2 and 7.4. The UI terms below are added to `packages/i18n/glossary.json` (PRD-001).

| English | German | English | German |
| --- | --- | --- | --- |
| Draft | Entwurf | Checks | Prüfpunkte |
| Approve and send | Freigeben und senden | Schedule | Einplanen |
| Skip | Überspringen | Snooze | Später |
| Regenerate | Neu erzeugen | Publish | Veröffentlichen |
| Confirmation pending | Double-Opt-in offen | Unsubscribed | Abgemeldet |
| Blocked | Gesperrt | Sending domain | Absender-Domain |
| Erasure | Löschung | Test data | Testdaten |
| Owner | Inhaber:in | Admin | Admin |
| Editor | Bearbeiter:in | Viewer | Lesezugriff |

## 8. Privacy, security and failure behaviour

- **Masking** happens in the loader, never in the browser. A masked e-mail reads `m•••@example.com`.
- **Logs** record the route id, never the raw URL, because `q` can hold a name.
- **Shopper-written text** renders as text with a small Markdown subset, never as HTML: the subset of [`12-widget.md`](./12-widget.md) 4.7 without links, so URLs and Markdown links render as plain, non-clickable text and no remote content loads. Merchant- and model-written text keeps its links, opened with `rel="noopener noreferrer"`.
- **Scripts.** The merchant app loads Shopify's two scripts and nothing else from a third party. The standalone shell's use of Shopify's CDN is an entry in the sub-processor register of [`41-privacy-security.md`](./41-privacy-security.md).

| Failure | Behaviour |
| --- | --- |
| Database unavailable | The `error` page with a link to `status.{{domain}}` |
| Shopify API unavailable | Screens render from the mirror; actions that need Shopify are disabled with the reason |
| Session token expired (embedded) | The shell fetches a new token and repeats the request once |
| Own session expired (standalone) | Sign-in, then back to the same URL |
| `403 stepup_required` (standalone) | The passkey prompt opens; on success the action repeats once |
| `409 conflict` on an edit | The user's text stays in the editor; a notice offers to load the other version |
| Worker backlog | Job progress shows „wartet“ / "queued" |

**Runbook** (template of [`31-docs.md`](./31-docs.md) 4.10; codes in [`04-api.md`](./04-api.md) section 18.4):

| Runbook | Trigger | First five steps |
| --- | --- | --- |
| `version-watch` | `platform.deadline_near` | Open `/versions`: the deadline row (vendor, subject, due date) and the version in use; read the vendor's notice and migration notes; plan the change as a release: an ADR when a library or model is replaced ([`31-docs.md`](./31-docs.md)), the upgrade in a pull request with its contract tests ([`42-quality.md`](./42-quality.md) 4.5); ship it before the due date through staging and the rings (42 4.12, 4.13); `close_deadline` naming the release, and record |

## 9. Acceptance checks

1. Playwright opens every inventory screen in German and English, light and dark, at 1440, 1024 and 375 px: it renders, axe passes, a screenshot is stored.
2. Fixtures force every screen into each of the six states; the toolbar stays usable in `empty`, `not_configured` and `error`.
3. A property test feeds random parameters to every URL parser: unknown values vanish and an invalid cursor gives the first page.
4. A link copied in a German session opens the same view in an English session.
5. A generated test calls every loader and action as each role and compares the status with the matrix.
6. As `viewer`, the response body of Customers contains no fixture e-mail address.
7. The embedded app passes its end-to-end suite with cookies and web storage blocked.
8. Opening `/app/desk` from the navigation opens no workspace; activating „Prüfen starten“ does.
9. With the server in UTC and the browser in `Pacific/Auckland`, no hydration warning occurs and dates match the shop's time zone.
10. Clicking the unsubscribe link in a mail preview writes no `consent_events` row.
11. Two identical threshold events produce one `notifications` row and one mail without a fixture customer name; the row resolves when the condition clears.
12. An operator-console write without a reason is refused. A support view without the grant shows no fixture name or address and has no "send" control.
13. CI fails when a help page or a permission test is missing.
14. Field metrics per route meet ADM-041 at the pilots before the public listing.

## 10. Open points

- OPEN (owner): gender notation in German role names. Default in use: the colon form ("Inhaber:in"). German copy uses "Sie" as chapter 02 sets it.
- OPEN (owner): the operator console in German and English, as the foundation requires for every string, or English only. Default in use: both.
- OPEN (owner): nine navigation entries, with Health and Plan outside the navigation. Default in use: as in section 7.1.
- OPEN (owner): the Health checks „Widget sichtbar“ ("widget visible") and „Kundenimport“ ("customer import") of 7.3 have no alert code, so a failing check writes no notification (4.7). Default: one code per check, owned by the check's module, raised while the check is red: `widget.not_visible` ([`12-widget.md`](./12-widget.md)) and `customers.import_failed` ([`14-customers.md`](./14-customers.md)), both `warning`, audience `shop`, runbook `shopify-sync`.
- To verify at build time: which single keys reach the app in Shopify's frame and in `<s-app-window>`, and conflicts with admin shortcuts (spike before P3).
- To verify at build time: whether `polaris-2.js` renders and may be used outside the Shopify admin. If not, an ADR introduces wrappers in `packages/ui` with a second implementation.
- To verify at build time: whether the host reports a colour scheme; whether `<s-app-nav>` shows badges and limits its entries.
- To verify at build time: App Bridge's calls for toast and save bar; the stable date of Polaris 2.1; whether a plan change needs the embedded app.
- To verify at build time: the admin look Built for Shopify requires by 1 May 2027; how the Shopify mobile app renders screens and workspaces.
