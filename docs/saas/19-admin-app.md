# 19 — The merchant app

> **Owner of:** the admin user interface as a whole — the two shells, navigation, the screen inventory, screen states, the URL-state contract, the bilingual UI and its terminology, formatting, roles and the permission matrix, notifications and digests, keyboard shortcuts, accessibility and performance targets, in-app help, and the operator console of the platform team.
> **Not here:** what a module computes or stores (chapters [`11-advisor.md`](./11-advisor.md) to [`18-proof.md`](./18-proof.md), [`22-billing.md`](./22-billing.md)); the onboarding wizard ([`20-onboarding.md`](./20-onboarding.md)); how an identity is proven and a session kept ([`21-auth.md`](./21-auth.md)); help-centre content ([`31-docs.md`](./31-docs.md)); how budgets are measured in CI ([`42-quality.md`](./42-quality.md)).

Shopify facts come from [`research/shopify-platform.md`](./research/shopify-platform.md), collected on 15 December 2026.

## 1. Purpose and scope

The merchant app is where shop staff see what the product did, decide what it may do next and show that it was lawful. Its users are not engineers. It runs inside the Shopify admin (embedded shell) and, for invited users without a Shopify staff account, on its own (standalone shell). The same process serves the operator console of the platform team on its own hostname.

| Capability | Phase |
| --- | --- |
| Embedded shell, navigation, screen states, URL state, German and English, formatting, roles | P1 |
| Home, Conversations, Brain, Proof (advisor figures), Settings, Legal centre, Health, Plan and usage | P1 |
| Operator console: tenants, budgets, flags, dead letters, capacity register, version watch, read-only support view | P1 |
| Standalone shell with shop switcher; invitations | P2 |
| Desk (list and review), Customers, Customer X-ray, Proof (attribution, tests, reports), sending settings, digests | P2 |
| Operator console: support view with write access, platform health | P2 |
| Campaigns, open questions, suggestions, integrations, keyboard mode, bulk selection in lists | P3 |
| Autopilot policy per play | P4 |

The empty shell on both hostnames is built in Phase 0.

## 2. Concepts

| Term | Meaning |
| --- | --- |
| Shell | Everything around a screen: navigation, title bar, toasts, save bar, full-screen frame. Two implementations: **embedded** (Shopify App Bridge) and **standalone** (own). |
| Workspace | A screen that covers the whole window: Desk review, mail composer, Brain editor. |
| Screen state | `loading`, `empty`, `error`, `not_configured`, `not_entitled` or `not_permitted` (section 4.3). |
| Role | `owner`, `admin`, `operator` or `viewer`, per user and shop in `memberships.role`. |
| Permission key | A string such as `desk.decide`. Code asks `can(principal, key)` and never compares role names. |
| Platform operator | A member of the platform team in the operator console. Not the shop role `operator`. |
| Attention item | A row in `notifications`: something a person must act on, shown on Home until resolved. |
| Support view | A platform operator looking at one shop's merchant app, time-limited and audited. |

## 3. Requirements

### 3.1 Shell and navigation

- **ADM-001** [P1] Every merchant screen must be a route under `app.{{domain}}/app/*` that renders the same content in both shells.
- **ADM-002** [P1] The embedded shell must draw no sidebar, top bar or global search and declare navigation only through `<s-app-nav>`, because Shopify's review rejects a recreated admin frame.
- **ADM-003** [P2] The standalone shell must render navigation, shop switcher and account menu from the same registry `packages/ui/nav.ts`.
- **ADM-004** [P1] A workspace must open only when the user activates a button or row, never from the navigation or on page load (Shopify requirement 2.2.7).
- **ADM-005** [P1] A screen's loader must read only that screen's data; the root loader only principal, shop summary, flags, entitlements and badge counts.
- **ADM-006** [P1] Navigation badges must be read-only counts that render nothing when their query fails.
- **ADM-007** [P1] Standard screens must be built from Polaris web components; own components are allowed only where section 4.2 lists them.
- **ADM-008** [P1] In the embedded shell nothing may depend on a cookie or web storage, because the app must work in an incognito window.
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
- **ADM-018** [P1] A mail preview must render in a sandboxed frame with inert links, so a click never unsubscribes or confirms anyone.
- **ADM-019** [P1] Records flagged `is_test` must carry a "Test" badge and stay hidden until the user switches test data on.

### 3.3 URL state

- **ADM-020** [P1] Every filter, sort, period, page, tab and selected record must be in the URL as section 4.4 defines.
- **ADM-021** [P1] URL parameters must be language-independent keys, parsed by pure functions in `packages/ui/url-state` that drop unknown values and clamp ranges.
- **ADM-022** [P1] A filter change must navigate and re-run the loader; a selection change must only replace the history entry.

### 3.4 Language and formatting

- **ADM-023** [P1] Every visible string must come from `packages/i18n` in German and English; CI must fail on a missing key or a string literal in markup.
- **ADM-024** [P1] The UI language must be the user's stored choice, else Shopify's staff locale, else `Accept-Language`, else `de` for shops in Germany, Austria and Switzerland, else `en`.
- **ADM-025** [P1] Numbers, money, dates and durations must be formatted only by `packages/platform/format`; lint must forbid `toLocale*String` and `Intl.*` in `apps/admin`.
- **ADM-026** [P1] Dates must render in the shop's time zone on server and client, so hydration never yields a different string.
- **ADM-027** [P1] German copy must use the terms of section 7.6 and address the user as "Sie".

### 3.5 Roles

- **ADM-028** [P1] Every loader and action must call `can(principal, key)` from `packages/core/permissions` and answer `403 forbidden` on false.
- **ADM-029** [P1] A user without a permission must not see the action's control and must see `not_permitted` for a whole screen.
- **ADM-030** [P2] Customer contact data must be masked in the loader for a principal without `customers.view_contact`.
- **ADM-031** [P1] The last `owner` of a shop must not be removable or downgradable.

### 3.6 Notifications

- **ADM-032** [P1] Home must list all unresolved attention items, critical first, each with one action link.
- **ADM-033** [P1] An attention item must be created once per `dedupe_key` and resolve itself when its condition clears.
- **ADM-034** [P1] Notification mails must contain counts, states and links only, never a customer's name, address or message text.
- **ADM-035** [P1] Each user must be able to switch off each mail type per shop, except the mandatory types of section 4.7.
- **ADM-036** [P2] An empty digest must not be sent.

### 3.7 Keyboard, accessibility, performance, help

- **ADM-037** [P1] Every function must work by keyboard alone with visible focus; the target is WCAG 2.2 level AA.
- **ADM-038** [P1] Every screen must pass the axe check in both languages and both colour schemes.
- **ADM-039** [P1] Status must never be shown by colour alone; an icon-only button must have an accessible name and a tooltip, not a `title` attribute.
- **ADM-040** [P1] Focus must return to the opening control when a dialog or workspace closes.
- **ADM-041** [P3] A single-key shortcut must act only while focus is in the app, outside text fields, dialogs and menus, with no modifier held.
- **ADM-042** [P3] Every shortcut must have a visible control with the same effect, and each user must be able to switch shortcuts off.
- **ADM-043** [P1] At the 75th percentile in the field every screen must reach LCP ≤ 2.0 s, CLS ≤ 0.1 and INP ≤ 200 ms (Built for Shopify allows 2.5 s).
- **ADM-044** [P1] A list loader must answer in ≤ 400 ms at the 95th percentile; a route's own JavaScript must stay ≤ 150 KB compressed; a list page holds 50 rows.
- **ADM-045** [P1] An explanation must sit behind an InfoTip next to its label; paragraphs are allowed only inside `empty`, `not_configured` and `not_entitled`.
- **ADM-046** [P1] Every screen must link its help page through `packages/ui/help.ts`; CI must fail when a registered page is missing in either language.

### 3.8 Operator console

- **ADM-047** [P1] The operator console must be served only on `ops.{{domain}}`, with own components and no third-party script, because it holds cross-tenant rights.
- **ADM-048** [P1] Every write in the operator console must require a typed reason of at least 10 characters and write an `audit_log` row.
- **ADM-049** [P1] A support view must be read-only, end after 30 minutes, show a banner on every screen and appear in the merchant's audit log.
- **ADM-050** [P2] A support view with write access must exist only while the shop's setting `support.write_access_allowed` is true.
- **ADM-051** [P1] The capacity register must show limit, use, headroom, alarm threshold, owner and last check for every `capacity_limits` row.
- **ADM-052** [P1] The version watch must show the pinned Shopify API version and its end of support, and alert 90 days before.
- **ADM-053** [P1] The dead-letter view must offer retry and discard per job and show ids only.

## 4. Behaviour in detail

### 4.1 The two shells

| Aspect | Embedded | Standalone |
| --- | --- | --- |
| Shop in context | The shop of the session token | `?shop=<slug>`; without it the user's last shop |
| Navigation | `<s-app-nav>` with `<s-link>` | Own left navigation, shop switcher, account menu |
| Workspace | `<s-app-window>` loads the workspace route; title and actions come from its `<s-page>` | The same route as a full-window page with a close button |
| Toast, save bar | App Bridge | Own components in `packages/ui/shell` |
| Scripts | `app-bridge.js` first, then `polaris-2.js` | `polaris-2.js` only |
| Colour scheme | The host's; light unless the host reports dark | The user's choice: `system`, `light`, `dark` |
| Preferences | `user_preferences` | `user_preferences`; the scheme also in a cookie, so the server renders without a flash |

A `shop` slug without a membership renders `not_found`, so the app never confirms that a shop exists. When a workspace closes, the opener re-runs its loader.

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
| `empty` | What appears here and when | „Noch keine Gespräche. Sie erscheinen hier, sobald der Berater im Shop sichtbar ist.“ | "No conversations yet. They appear here once the advisor is visible in your shop." |
| `empty`, filtered | A reset button | „Keine Treffer für diese Filter.“ · „Filter zurücksetzen“ | "No results for these filters." · "Reset filters" |
| `error` | Retry button, `request_id` to copy | „Das hat nicht geklappt.“ · „Erneut versuchen“ · „Fehler-ID“ | "That did not work." · "Try again" · "Error ID" |
| `not_configured` | One button to the place that fixes it | „Zum Senden fehlt noch die Absender-Domain.“ · „Jetzt einrichten“ | "Sending needs a sender domain first." · "Set up now" |
| `not_entitled` | Feature, lowest plan, link | „Der Eingang ist ab dem Tarif Start enthalten.“ · „Tarife ansehen“ | "The Desk is included from the Start plan." · "View plans" |
| `not_permitted` | Who can grant access | „Für diesen Bereich fehlt Ihnen die Berechtigung. Bitte wenden Sie sich an {{owner}}.“ | "You do not have permission for this area. Please ask {{owner}}." |

States render through `StateBlock` inside the list or panel area. `not_entitled` follows `entitled(shop, key)`, `not_permitted` follows `can()`. A failing panel shows `error` inside itself while the rest of the screen renders. A screen whose module flag is off has no navigation entry and answers `not_found`.

### 4.4 The URL-state contract

`N` navigates and re-runs the loader; `R` replaces the history entry only.

| Screen | Parameter | Values (default first) | Kind |
| --- | --- | --- | --- |
| all, standalone | `shop` | shop slug | N |
| every list | `q` · `sort` | search text up to 100 characters · key from the list's registry | N |
| every list | `after` | opaque cursor; an invalid one renders the first page | N |
| Home, Conversations, Proof | `range`, `from`, `to` | `30d`, `7d`, `90d`, `12m`, `custom` with ISO dates | N |
| Desk | `view` | `open`, `later`, `done` | N |
| Desk | `play` · `campaign` · `assignee` | play key · campaign id · `all`, `me`, `none` | N |
| Desk review | `item` | desk item id | R |
| Customers | `view` | `all`, `advised`, `consented`, `open_items`, `new`, `top`, `at_risk`, `leads` | N |
| Customers | `consent`, `stage`, `tier` | keys of [`14-customers.md`](./14-customers.md) | N |
| Customer | `tab` | `overview`, `orders`, `conversations`, `messages`, `consent` | R |
| Conversations | `outcome`, `quality`, `topic`, `lang` | keys of [`11-advisor.md`](./11-advisor.md) | N |
| Brain · Brain editor | `kind`, `status` · `item` | keys of [`13-brain.md`](./13-brain.md) · item id | N · R |
| Brain versions | `version`, `compare` | version ids | N |
| Campaigns | `status` | `running`, `draft`, `paused`, `ended` | N |
| Proof reports | `report` | report id | R |
| Audit log | `actor`, `action` | user id · action key | N |
| Settings pages | `#<section>` | section anchor | — |

Only values that differ from the default are written. A record opened by id is shown even when it is not on the current page. A text search in Conversations ignores the period, because "find that chat" must work across the whole history.

### 4.5 Language and formatting

- Catalog keys are `<navigation key>.<screen>.<element>`; shared strings are `common.*`; the operator console uses `ops.*`.
- The formatting locale is the user's full tag when it is `de-DE`, `de-AT`, `de-CH`, `en-IE` or `en-GB`. Otherwise `de` maps to `de-DE` and `en` to `en-IE`. Default: `en-IE`, because it formats euro amounts the European way.
- `createFormatter({ locale, timeZone })` is created once per request from the principal and `shops.iana_timezone`. The client receives the same two values.

| Function | Output (`de-DE` · `en-IE`) |
| --- | --- |
| `number(1234.5)` · `percent(0.123)` | `1.234,5`, `12,3 %` · `1,234.5`, `12.3%` |
| `money(123456n, 'EUR')` | `1.234,56 €` · `€1,234.56` |
| `date(v)` · `dateTime(v)` | `16.12.2026` · `16/12/2026`; time as `14:05` in both, the 24-hour clock set explicitly |
| `relative(v)` | `vor 3 Stunden` · `3 hours ago`; older than 7 days falls back to `date` |
| any, value absent | `—` |

Periods are whole days in the shop's time zone, and the period picker names that zone. A revenue figure carries the label "brutto" or "netto" ("incl. VAT", "excl. VAT") that [`18-proof.md`](./18-proof.md) gives it.

### 4.6 Roles and the permission matrix

Default mapping, enforced by [`21-auth.md`](./21-auth.md): the installing account and the Shopify account owner become `owner`. Other Shopify staff get the setting `team.default_staff_role` (default `viewer`, because a person must grant the right to send). Invited users get the role named in the invitation.

O = owner, A = admin, Op = operator, V = viewer.

| Permission key | Action | Roles |
| --- | --- | --- |
| `home.view`, `health.view`, `proof.view`, `brain.view`, `conversations.view`, `desk.view`, `customers.view`, `campaigns.view` | Read the screens of the group | O A Op V |
| `customers.view_contact` | See e-mail, phone and postal address unmasked | O A Op |
| `desk.decide` | Approve and send, schedule, skip, snooze, regenerate, edit a draft, assign | O A Op |
| `desk.plays.configure` | Switch a play, change thresholds and control share | O A |
| `customers.consent.record` | Record an opt-out a customer asked for | O A Op |
| `customers.export`, `customers.erase` | Export or erase one person | O A |
| `conversations.annotate`, `handovers.resolve` | Rate a conversation, mark a hand-over done | O A Op |
| `advisor.pause` | Pause or resume the advisor | O A |
| `brain.edit`, `brain.rehearse` | Change the draft, answer open questions, run a rehearsal | O A Op |
| `brain.publish`, `brain.rollback` | Publish the draft, return to an earlier version | O A |
| `campaigns.edit` | Create and change a campaign draft | O A Op |
| `campaigns.run`, `proof.tests.manage` | Start, pause, end a campaign or a test | O A |
| `settings.view` | Read settings pages | O A Op |
| `settings.edit`, `sending.manage`, `integrations.manage` | Change settings, sending domain, API keys, webhooks | O A |
| `team.manage` | Invite, change a role, remove; only an owner grants or removes `owner` | O A |
| `legal.view`, `legal.attest`, `legal.requests.process`, `legal.retention.edit` | Read the legal centre and audit log, confirm a legal text, answer a data request, change retention | O A |
| `legal.agreement.accept`, `legal.shop.export`, `support.access.allow`, `proof.pooling.decide` | Accept the data-processing agreement, export the shop, allow support write access, join pooled results | O |
| `health.repair` | Re-run a sync or a check | O A |
| `plan.view` | Read plan and usage | O A |
| `plan.change`, `plan.topup.approve` | Change plan, approve a top-up or its cap | O |

The matrix is one constant in `packages/core/permissions` with a unit test per cell.

### 4.7 Notifications and digests

A subscriber in `packages/platform/notifications` turns domain events and failing health checks into `notifications` rows and enqueues `platform.notification.send`. Mails use the transactional route of [`17-messaging.md`](./17-messaging.md).

| Type | Trigger | In app | Mail to (default) | Mandatory | Phase |
| --- | --- | --- | --- | --- | --- |
| `advisor.paused` | Allowance or budget stop | critical | O A | yes | P1 |
| `billing.allowance_80` | `billing.allowance.threshold_reached` | warning | O A | no | P1 |
| `health.<check>` | A health check of section 7.3 fails | by check | O A | critical checks | P1 |
| `advisor.handover` | `advisor.handover.requested` | info | O A Op | no | P1 |
| `trust.request` | A data request arrives; again 7 days before its deadline | critical | O A | yes | P1 |
| `security.access` | Member added, role changed, support view started | — | O | yes | P1 |
| `brain.weekly` | Monday digest: unanswered questions, requested products missing in the catalog, objections, suggestions waiting | — | O A Op | no | P1 |
| `desk.daily` | Daily digest: drafts waiting per play, items expiring today | — | Op | no | P2 |
| `proof.report`, `proof.test` | Monthly report ready · `proof.experiment.concluded` | info | O A | no | P2 |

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
- Help pages are `www.{{domain}}/hilfe/<slug>` and `/help/<slug>`; `packages/ui/help.ts` maps each screen to its slug.

### 4.10 Further rules learned in the PoC

- After a write a screen updates its state or re-runs its loader. It never reloads the window.
- A badge query never writes. Reopening a snoozed item belongs to a job.
- A status page shows states, never a key, a token or another secret value.

PoC reference: `docs/ADMIN_DASHBOARD.md` §2 (rendering model, URL contract, design system, dates) and §3.1 (inbox keys); `src/lib/admin-tabs.mjs`, `admin-datetime.mjs`, `admin-format.mjs`, `admin-customer-filter.mjs`, `admin-conversation-filter.mjs`; `src/app/admin/lib/`.

## 5. Data

The merchant app reads through the public interfaces of the modules. It owns five tables.

| Table | Purpose | Columns (pii class) | Key | Retention |
| --- | --- | --- | --- | --- |
| `notifications` (tenant) | Attention items | `shop_id`, `id`, `type`, `severity`, `subject_ref`, `dedupe_key`, `created_at`, `resolved_at`, `last_mailed_at` (all `none`) | unique `(shop_id, dedupe_key)` | 90 days after resolution |
| `notification_preferences` (tenant) | A user's mail choices per shop | `shop_id`, `user_id` (`identifier`), `type`, `mail_enabled` | `(shop_id, user_id, type)` | With the membership |
| `user_preferences` (platform) | UI choices of a user | `user_id` (`identifier`), `locale`, `color_scheme`, `shortcuts_enabled` | `user_id` | With the user |
| `impersonation_sessions` (tenant) | Support views | `shop_id`, `id`, `operator_user_id` (`identifier`), `reason`, `mode` (`read`, `write`), `started_at`, `expires_at`, `ended_at` | `(shop_id, id)` | 3 years |
| `platform_deadlines` (platform) | Vendor deadlines of the version watch | `id`, `vendor`, `subject`, `due_on`, `source_url`, `state` (`open`, `done`, `not_applicable`), `owner_user_id`, `note` | `id` | Kept |

## 6. Interfaces

- **Screen routes:** sections 7.2, 7.4 and 7.5. Reads are loaders; writes are actions of the same route.
- **Resource routes** under `/app/api/`: `GET jobs/:id` (progress), `POST preferences`, `POST vitals` (route id, shell, metric, value; no user id; recorded as OpenTelemetry histograms).
- **Error codes shown by screens:** `forbidden`, `not_entitled`, `not_found`, `conflict`, `validation_failed`, `support_read_only`.
- **Jobs:** `platform.notification.send` (new); `outreach.digest.send` (registry).
- **Events consumed:** `billing.allowance.threshold_reached`, `billing.plan.changed`, `advisor.handover.requested`, `proof.experiment.concluded`.
- **Settings:** `team.default_staff_role` (`viewer`), `notifications.digest_time` (`07:30`), `notifications.digest_weekdays` (`[1,2,3,4,5]`), `support.write_access_allowed` (`false`).
- **Feature flags:** `admin.standalone_shell`, `admin.keyboard_mode`. A navigation entry also names the flag of its module.
- **Entitlement keys asked** (owned by [`22-billing.md`](./22-billing.md); names assumed): `advisor.live`, `customers.list`, `desk.enabled`, `campaigns.enabled`, `proof.tests`, `proof.reports`, `proof.suggestions`.

## 7. User interface

### 7.1 Navigation

The order follows the working day: act, look up, teach, measure, configure. An entry shows when its module flag is on and the user holds the group's view permission. A `not_entitled` entry stays visible.

| # | Key | German | English | Badge |
| --- | --- | --- | --- | --- |
| 1 | `home` | Start | Home | — |
| 2 | `desk` | Eingang | Desk | Open items |
| 3 | `customers` | Kunden | Customers | — |
| 4 | `conversations` | Gespräche | Conversations | Open hand-overs |
| 5 | `brain` | Beratungswissen | Brain | Open questions |
| 6 | `campaigns` | Kampagnen | Campaigns | — |
| 7 | `proof` | Wirkung | Proof | — |
| 8 | `legal` | Recht & Sicherheit | Legal & security | Open data requests, missing confirmations |
| 9 | `settings` | Einstellungen | Settings | — |

Health and "Plan and usage" have no entry. They are reached from Home, the Settings index and attention items.

### 7.2 Screen inventory

Routes are below `/app`. "W" marks a workspace.

| Screen (English · German) | Route | Module | Phase | Purpose · main actions |
| --- | --- | --- | --- | --- |
| Home · Start | `/` | all | P1 | State, attention items, figures · open an item, continue set-up |
| Desk · Eingang | `/desk` | outreach | P2 | Proposed actions by urgency · start review, filter, check now, assign |
| Desk review (W) · Prüfen | `/desk/review` | outreach | P2 | One draft with reason and checks · approve and send, schedule, skip, snooze, regenerate, edit |
| Mail composer (W) · Persönliche Mail | `/desk/compose` | outreach | P2 | One mail to one customer outside the queue · generate, edit, send |
| Plays · Anlässe | `/desk/plays` | outreach | P2 | State, thresholds, control share per play · switch, edit |
| Customers · Kunden | `/customers` | customers | P2 | The customer base · search, filter, open |
| Customer · Kunde | `/customers/:id` | customers | P2 | One person · write personally, record opt-out, export, erase |
| Customer X-ray · Kundenanalyse | `/customers/xray` | customers | P2 | Measured repurchase, lifecycle, value tiers, mailable share · recompute, download PDF |
| Conversations · Gespräche | `/conversations` | advisor | P1 | All conversations with outcome · search, filter, open |
| Conversation · Gespräch | `/conversations/:id` | advisor | P1 | Transcript, analysis, outcome · rate, improve the answer, open the customer |
| Hand-overs · Übergaben | `/conversations/handovers` | advisor | P1 | Shoppers who asked for a person · mark done |
| Brain · Beratungswissen | `/brain` | brain | P1 | Draft against published, items by kind, gaps · edit, publish, rehearse |
| Brain editor (W) · Bearbeiten | `/brain/edit` | brain | P1 | Items of the draft, test question, difference · save, test |
| Try it · Ausprobieren | `/brain/try` | advisor | P1 | Chat with the draft in test mode · ask, correct an answer |
| Interview, Rehearsal · Einarbeitung, Probeberatung | `/brain/interview`, `/brain/rehearsal` | brain | P1 | Teach by answering; simulated conversations · answer, run, correct, sign off |
| Open questions · Offene Fragen | `/brain/questions` | brain | P3 | Questions the advisor could not answer · answer, publish, dismiss |
| Versions · Versionen | `/brain/versions` | brain | P1 | Published versions with author and note · compare, roll back |
| Catalog · Katalog | `/brain/catalog` | catalog | P1 | Sync state, counts, excluded products · resync, exclude |
| Campaigns · Kampagnen | `/campaigns` | outreach | P3 | Campaigns by status · create, open |
| Campaign · Kampagne | `/campaigns/:id` | outreach | P3 | Audience, brief, offer, schedule, results · edit, start, pause, end, review drafts |
| Proof · Wirkung | `/proof` | proof | P1 | Advisor figures; from P2 attributed revenue, cost, pay-back, verdict |
| Tests · Tests | `/proof/tests`, `/proof/tests/:id` | proof | P2 | Tests with state and verdict · start, stop |
| Reports · Berichte | `/proof/reports` | proof | P2 | Monthly reports · read, download PDF |
| Attributed orders · Zugeordnete Bestellungen | `/proof/orders` | proof | P2 | Orders with tier and path · filter |
| Suggestions · Vorschläge | `/proof/suggestions` | proof | P3 | Proposed improvements with the number each rests on · accept, dismiss |
| Legal centre · Recht & Sicherheit | `/legal`, section 7.4 | trust | P1 | Checklist of obligations · open a page |
| Settings · Einstellungen | `/settings`, section 7.4 | all | P1 | Index of the settings pages |
| Health · Systemstatus | `/health` | all | P1 | Checks with state and remedy · re-run |
| Plan and usage · Tarif & Verbrauch | `/plan` | billing | P1 | Plan, allowances, top-ups, AI cost · change plan, approve a top-up |

### 7.3 Screen groups

| Group | Layout and data | Specific states and rules |
| --- | --- | --- |
| Home | Top to bottom: set-up progress with a link to the wizard; status line (advisor live, paused or test · plan · trial days left); attention items; figure tiles; weekly insights. Tiles P1: conversations, share with a recommendation, carts started, open hand-overs, allowance used. P2 adds drafts waiting, mails sent, attributed revenue by tier. | Before the first conversation the tiles are `empty` and link to the widget check. |
| Desk | Index: view tabs with counts, filters, „Jetzt prüfen“, primary button „Prüfen starten (n)“. Rows grouped Now, This week, Later: priority, play, customer, reason, age, expiry, verdict. Review: three panes — queue; mail (subject, rendered preview, editor); review column (reason with evidence, checks with one fix each, products with price and availability, offer, customer card). Action bar under the mail. | `not_configured` while the sending domain is unverified or a confirmation is missing: drafts stay readable; "send" is disabled and names what is missing. A blocked draft names the blocking check. Approval needs no dialog, because draft, checks and recipient are on screen; a toast offers „Rückgängig“ for 10 seconds. After a decision the next item opens; its preview is prefetched. An item a colleague decided leaves the queue with a toast. |
| Customers | Index: summary line (customers · advised · with consent · with open items), each figure applying its view. Rows: name, e-mail, last activity, orders and revenue, badges (consent, lifecycle stage, value tier, advised n×). Detail: header with badges and actions, five tabs. X-ray: one section per measurement with a chart and the sentence it supports. | `not_configured` while the first import runs (progress from `sync_runs`) or the order history is not granted. A field Shopify withholds renders `—` with one notice. An erased person shows a tombstone page. The X-ray is never `not_entitled`. |
| Conversations | Rows: start, turns, language, outcome badges, one-line summary, identity tier as a label. Detail: `TranscriptView` (turns with time, product cards as shown, tool steps collapsed) and a side panel (analysis, need profile, outcome, feedback). | No name appears in the list. „Antwort verbessern“ opens the Brain editor with a prefilled item. |
| Brain | Overview: banner „n unveröffentlichte Änderungen · veröffentlicht: Version n“; items by kind with counts; gaps the draft could not fill; open questions; last rehearsal. Editor: item tree with search, item form, test panel (question, answer, items used), difference to the published version. | "Publish" opens a dialog with the change summary and the deterministic checks; a failing check disables it. |
| Campaigns | Detail: audience rule with funnel (matched → with consent → after caps and suppression → control group), brief, offer, schedule, results. | "Start" confirms with recipient count and allowance use. Drafts are reviewed in the Desk review with `campaign=<id>`. |
| Proof | One headline figure, cost, pay-back, the running test's verdict in words („Noch kein Urteil — voraussichtlich in n Wochen“), one trend chart. | Every figure has an InfoTip with its definition. No figure is written by a model. A new test shows the expected time to a verdict before it starts. |
| Legal centre | Checklist: obligation, state (done, action needed, not applicable), link. | A missing confirmation is an attention item and disables sending. |
| Health | Table: check, state (ok, warning, failing, not set up), since, meaning, action. P1: Shopify connection and scopes, webhooks received, last reconcile, catalog sync, widget visible on the live theme, AI route. P2: customer import, sending domain, bounce and complaint rate, write-backs to Shopify. | A failing check is an attention item. |
| Plan and usage | Plan card (price, trial days left, next charge); allowance bars (used, included, projected at period end); top-ups and cap; AI cost of the period; plan comparison; invoices link to Shopify. | Upgrade, downgrade and cancellation work without contacting support, as Shopify's review requires. |

### 7.4 Settings and legal pages

| Page (English · German) | Route | Contents | Phase |
| --- | --- | --- | --- |
| General · Allgemein | `/settings/general` | Shop name, time zone and currency (read from Shopify), default customer language, show test data | P1 |
| Brand · Marke | `/settings/brand` | Logo, colours, signature (`brand_tokens`) | P1 |
| Advisor · Berater | `/settings/advisor` | Live or paused, persona name, greeting, widget look and position, hand-over channel | P1 |
| Team · Team | `/settings/team` | Members and roles, default staff role, invitations (P2), support access (P2) | P1 |
| Notifications · Benachrichtigungen | `/settings/notifications` | Own mail types, digest time, UI language, shortcuts | P1 |
| Sending · Versand | `/settings/sending` | Sending domain, sender identities, link host, quiet hours, frequency cap | P2 |
| Integrations · Integrationen | `/settings/integrations` | Route to the e-mail tool, API keys, webhooks | P3 |
| Agreement · Auftragsverarbeitung | `/legal/agreement` | Agreement version, acceptance, PDF, sub-processors | P1 |
| Legal texts · Rechtstexte | `/legal/texts` | Consent texts per country and language, versions, confirmations | P1 |
| AI notice · KI-Hinweis | `/legal/ai` | What shoppers are told about the AI; read-only | P1 |
| Data requests · Betroffenenanfragen | `/legal/requests` | Requests with deadline · export, erase | P1 |
| Retention · Aufbewahrung | `/legal/retention` | Window per data class | P2 |
| Audit log · Protokoll | `/legal/audit` | Who did what, support views included | P1 |
| Shop data · Shop-Daten | `/legal/data` | Export everything; what happens after uninstall | P1 |

The options on each page are owned by the module chapters; this chapter owns where they sit.

### 7.5 Operator console

Hostname `ops.{{domain}}`; routes below it.

| Screen | Route | Shows · actions |
| --- | --- | --- |
| Tenants | `/tenants` | Shops with plan, state, install date, last activity, failing checks · search, open |
| Shop | `/tenants/:shopId` | Installation, plan and usage, health checks, sync runs, flags, recent errors by code, members by role · start a support view, set a flag, pause the advisor, re-run a job |
| Health | `/health` | Per role: instances, queue depth and oldest job, webhook lag, AI latency and error rate, mail events; links to Grafana |
| Budgets | `/budgets` | `ai_budgets`: spend against cap per shop and for the platform · raise, lower, pause |
| Flags | `/flags` | Registry with defaults and per-shop overrides · set, clear |
| Dead letters | `/dead-letters` | Failed jobs by queue: error code, attempts, shop · retry, discard, retry all of one code |
| Capacity | `/capacity` | `capacity_limits` (ADM-051) · edit limit and threshold, record a manual check |
| Versions | `/versions` | Shopify API version and end date; runtime, Shopify packages, model ids with retirement dates; `platform_deadlines` · add or close a deadline |
| Audit | `/audit` | Platform audit log and support views · filter, export |

Support view:

1. The operator opens a shop, chooses "Start support view" and types the reason.
2. The app writes `impersonation_sessions` (`read`, 30 minutes) and an audit row. The shop's owners get the `security.access` mail.
3. The merchant app renders under `ops.{{domain}}/support/<session id>/app/*` in the standalone shell with a banner: shop, "read only", end time.
4. Contact data is masked as for a `viewer`. Every action answers `403 support_read_only`.
5. In write mode (P2) the operator never holds `desk.decide`, `customers.erase`, `plan.*` or `legal.*`, because nobody outside the shop may send, erase, buy or confirm for it.

### 7.6 Terminology

Navigation and screen names are in 7.1, 7.2 and 7.4. German copy uses the German word without exception.

| English | German | English | German |
| --- | --- | --- | --- |
| Advisor | Berater | Play | Anlass |
| Draft | Entwurf | Checks | Prüfpunkte |
| Approve and send | Freigeben und senden | Schedule | Einplanen |
| Skip | Überspringen | Snooze | Später |
| Hand-over | Übergabe | Consent | Einwilligung |
| Confirmation pending | Bestätigung offen | Unsubscribed | Abgemeldet |
| Blocked | Gesperrt | Lifecycle stage | Lebenszyklus |
| Publish | Veröffentlichen | Control group | Kontrollgruppe |
| No verdict yet | Noch kein Urteil | Allowance | Kontingent |
| Top-up | Aufstockung | Sending domain | Absender-Domain |
| Erasure | Löschung | Test data | Testdaten |
| Owner | Inhaber:in | Admin | Admin |
| Operator | Bearbeiter:in | Viewer | Lesezugriff |

## 8. Privacy, security and failure behaviour

- **Masking** happens in the loader, never in the browser. A masked e-mail reads `m•••@example.com`.
- **Logs** record the route id, never the raw URL, because `q` can hold a name.
- **Shopper-written text** renders as text with a small Markdown subset, never as HTML.
- **Scripts.** The merchant app loads Shopify's two scripts and nothing else from a third party. The standalone shell's use of Shopify's CDN is an entry in the sub-processor register of [`41-privacy-security.md`](./41-privacy-security.md). Frame and content-security headers are owned by [`21-auth.md`](./21-auth.md).

| Failure | Behaviour |
| --- | --- |
| Database unavailable | The `error` page with a link to `status.{{domain}}` |
| Shopify API unavailable | Screens render from the mirror; actions that need Shopify are disabled with the reason |
| Session token expired (embedded) | The shell fetches a new token and repeats the request once |
| Own session expired (standalone) | Sign-in, then back to the same URL |
| `409 conflict` on an edit | The user's text stays in the editor; a notice offers to load the other version |
| Worker backlog | Job progress shows „wartet“ / "queued" |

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
12. An operator-console write without a reason is refused. A support view ends after 30 minutes, answers an action with `support_read_only`, and appears in the shop's audit log.
13. CI fails when a catalog key, a help page or a permission test is missing.
14. Field metrics per route meet ADM-043 at the pilots before the public listing.

## 10. Open points

- OPEN (owner): default role of Shopify staff who open the app. Default in use: `viewer`. `operator` would save a step and let any staff member send.
- OPEN (owner): gender notation in German role names. Default in use: the colon form ("Inhaber:in").
- OPEN (owner): the operator console in German and English, as the foundation requires for every string, or English only. Default in use: both.
- OPEN (owner): the English navigation label of Trust. Default in use: "Legal & security".
- To verify at build time: which single keys reach the app in Shopify's frame and in `<s-app-window>`, and conflicts with admin shortcuts (spike before P3).
- To verify at build time: whether `polaris-2.js` renders and may be used outside the Shopify admin. If not, an ADR introduces wrappers in `packages/ui` with a second implementation.
- To verify at build time: whether the host reports a colour scheme; whether `<s-app-nav>` shows badges and limits its entries.
- To verify at build time: where Shopify reports the staff locale; App Bridge's calls for toast and save bar; the stable date of Polaris 2.1.
- To verify at build time: the admin look Built for Shopify requires by 1 May 2027; how the Shopify mobile app renders screens and workspaces.
