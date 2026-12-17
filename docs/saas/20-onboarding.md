# 20 — Integration and onboarding

> **Owner of:** the path from first contact to a live advisor and the first approved mail: both wizards („Einrichtung“), their steps, checks and copy; `onboarding.goLiveCheck`; the automation check; the storefront scan; the persona step; the Home checklist; onboarding mails; resume; concierge mode; measures and alarms; re-install and uninstall; the integration in five sentences.
> **Not here:** install, scopes, proxy ([`10-shopify-app.md`](./10-shopify-app.md)); `advisor.state`, test mode ([`11-advisor.md`](./11-advisor.md)); widget, test token, brand probe ([`12-widget.md`](./12-widget.md)); catalog, Brain draft, interview, rehearsal, packs ([`13-brain.md`](./13-brain.md)); X-ray ([`14-customers.md`](./14-customers.md)); agreement, attestations, consent texts, offboarding ([`15-trust.md`](./15-trust.md)); plays ([`16-outreach.md`](./16-outreach.md)); sending domains, mail ([`17-messaging.md`](./17-messaging.md)); attribution ([`18-proof.md`](./18-proof.md)); screens, permissions, ops console ([`19-admin-app.md`](./19-admin-app.md)); impersonation ([`21-auth.md`](./21-auth.md)); plans, offers, trial ([`22-billing.md`](./22-billing.md)); website, help ([`30-site.md`](./30-site.md), [`31-docs.md`](./31-docs.md)).

## 1. Purpose and scope

A shop owner who has never heard of us must reach a live advisor alone, in their language, without code, terminal or DNS, with a person one click away. This chapter orders the other modules' work into two wizards, checks each step and records where shops stop.

| Capability | Phase |
| --- | --- |
| Install, country gate; set-up wizard steps 1 and 3–8; scan and detections; go-live check; Home checklist; mails; resume; concierge mode; measures; re-install | P1 |
| Step 2 (X-ray); outreach wizard | P2 |
| Self-service from website and App Store to live; trial at go-live; plan recommendation; drop-off alarms; avatar upload | P3 |
| Further languages and countries | P4 |

## 2. Concepts

| Term (German UI) | Meaning |
| --- | --- |
| Wizard (Einrichtung) | Ordered steps per shop: `setup` (P1) ends with the advisor live, `outreach` (P2) with the first approved mail |
| Step (Schritt) | Screens of one decision each, with one check; state `locked`, `open`, `in_progress`, `waiting`, `done`, `skipped` |
| Check (Prüfung) | The automatic test that decides whether a step is done |
| Go-live check | `onboarding.goLiveCheck(shopId)`: every condition for `advisor.state = live` |
| Shop test (Shoptest) | A member's test session in the storefront with a `WIDGET_TEST` token ([`12-widget.md`](./12-widget.md)) |
| Automation check | The record of what already reacts in the shop when someone subscribes |
| Concierge mode (Begleitete Einrichtung) | The platform team prepares steps; acts of a named person stay with the merchant |

## 3. Requirements

### 3.1 Frame

- **ONB-001** [P1] A step must never require theme code, a terminal, an API key or DNS before the advisor is live, because the user is a non-technical owner working alone.
- **ONB-002** [P1] Every screen must ask for at most one decision, in the member's language (`de` or `en`), and show the progress and the minutes left.
- **ONB-003** [P1] A step must count as done only when its check passes, and a failed check must say in plain words what to do next.
- **ONB-004** [P1] Progress must be saved on the server after every screen, so that any member resumes on any device at the first unfinished screen.
- **ONB-005** [P1] Every screen must offer „Gemeinsam einrichten“ / "Set it up with us", which reaches the platform team with shop, step and last `request_id` as a `support_requests` row with channel `setup` ([`31-docs.md`](./31-docs.md) 4.16).
- **ONB-006** [P1] Every effect must go through its owner module's function or route action, and `modules/onboarding` must write only its own tables.

### 3.2 Install and country

- **ONB-010** [P1] The first request after install must show the wizard at once, with „Wir verbinden Ihren Shop …“ until `shop.install` has filled the shop row.
- **ONB-011** [P1] A shop in a country that `trust.isCountryServed` rejects must see only the `country_not_served` screen, and no import must run for it (PRD-025).
- **ONB-012** [P1] The country gate must run again on `shop/update` and on a policy activation, so that a newly served shop needs no reinstall.

### 3.3 Reading the shop (step 1)

- **ONB-015** [P1] Step 1 must collect the member's AI-literacy acknowledgement before the wizard's first attestation (TRU-067).
- **ONB-016** [P1] Step 1 must let an owner or admin accept the current processing agreement with an authority confirmation; „Später“ must keep every step that stores customer, order or conversation data waiting (TRU-062).
- **ONB-018** [P1] Every detection of section 4.4 must show its source and a correction control, and a member's correction must win over later detections.
- **ONB-019** [P1] The storefront scan must make at most one public GET of the primary domain (10 s, 2 MB, 3 redirects), keep only the detected values and never block a step.
- **ONB-020** [P1] The member must confirm the pack of `brain.suggestPack`, shown with its share of matching products, or choose another released pack or `general` (PRD-013).

### 3.4 Customer X-ray (step 2)

- **ONB-022** [P2] Step 2 must start the customer module's activation only after the agreement; declined scopes must leave the step `skipped` and later steps usable.
- **ONB-023** [P2] Step 2 must show import progress and open the X-ray on `customers.xray.ready`, with the 60-day notice when `read_all_orders` is missing.

### 3.5 Persona (step 3)

- **ONB-026** [P1] Every field of section 4.6 must be prefilled, so that „Passt so“ finishes each screen in one click.
- **ONB-027** [P1] `brand.address_form` must be asked on its own screen, `formal` preselected, with one shopper-facing sample per option.
- **ONB-028** [P1] Colours and logo must come from the brand probe of the first shop test and fill only tokens no person has set.

### 3.6 Brain (steps 4 and 5)

- **ONB-032** [P1] Step 4 must wait with visible progress until `brain.draft.ready` and offer steps 3 and 6 meanwhile.
- **ONB-033** [P1] Step 4 must be done when no proposal is `proposed` and the interview is finished or skipped.
- **ONB-034** [P1] In concierge mode the interview must be a call with the platform team on the same screen; in self-service it must offer „Später fortsetzen“.
- **ONB-035** [P1] Step 5 must let the member confirm or correct the 20 retrieval questions and show the reasons of `brain.goLiveStatus` in plain words until it answers ready (ADV-053).
- **ONB-036** [P1] Sign-off and publication must be done by an owner or admin; an editor must see who can do it and a button that notifies them.

### 3.7 Legal step (step 6)

- **ONB-038** [P1] Step 6 must prefill `legal.imprint`, `legal.imprint_url` and `legal.privacy_url` from the shop's policies, keep an extracted value only if it appears verbatim, and let an owner or admin confirm each field.
- **ONB-039** [P1] Step 6 must offer the privacy-policy block with a copy button, look for its marker sentence in the shop's privacy policy, and attest `privacy_notice` only on a member's confirmation.
- **ONB-040** [P1] Step 6 must attest `capture_service` for every language of `advisor.locales` on one screen, and `capture_marketing`, `doi_mail` and `confirm_page` together on a skippable second screen.
- **ONB-041** [P1] Step 6 must show the AI notice, label and marker as shoppers see them, without a control that changes them (TRU-066).
- **ONB-042** [P1] Every legal screen must say in at most three sentences what the member confirms and why, with the full document one click away, because a merchant must understand what they sign.

### 3.8 Shop test (step 7)

- **ONB-044** [P1] Opening step 7 must set `advisor.state` from `off` to `test`, so that only test visitors see the widget (WGT-059).
- **ONB-045** [P1] Step 7 must offer a deep link that opens the published theme's editor with the embed `advisor-embed` switched on, and name the one action left.
- **ONB-046** [P1] „Im Shop testen“ / "Test in my shop" must mint a `WIDGET_TEST` token for the member and open the storefront with `?advisor_test=<token>&advisor=open` in a new tab.
- **ONB-047** [P1] The embed check must pass on a bootstrap with that token after the check started, and show the diagnosis of section 4.9 after 90 seconds without one.
- **ONB-048** [P1] The test checklist must be ticked from the member's `is_test` conversation (panel opened, answer with a product card, cart link built), never by a click.
- **ONB-049** [P1] The test order must be optional and pass when an order carries a test attribution token of this shop test ([`18-proof.md`](./18-proof.md)).
- **ONB-050** [P1] Step 7 must call `/apps/{{app_handle}}/ping` on the primary domain once and report a failing proxy apart from the embed.

### 3.9 Plan and go live (step 8)

- **ONB-052** [P1] Every action that sets `advisor.state` to `live` must pass `onboarding.goLiveCheck` in the same transaction or be refused with `go_live_blocked` naming each missing condition.
- **ONB-053** [P1] Step 8 must open only when the check misses nothing but the plan, so that no paid time or trial starts while work is open.
- **ONB-054** [P1] In concierge mode step 8 must show the operator's offer and accept it with `accept_offer` (BIL-041).
- **ONB-055** [P3] In self-service step 8 must preselect the plan of `recommendPlan` and offer the trial when `trial_grants` holds no row for the shop (BIL-039).
- **ONB-056** [P1] On return with the subscription `ACTIVE`, the wizard must run the check again and set `live` only if it passes, recording who asked.

### 3.10 Outreach wizard

- **ONB-058** [P2] The outreach wizard must open once the set-up wizard is complete and the customer module is active.
- **ONB-059** [P2] The consent step must show imported consents per evidence class and country and lead the owner to record `shopify_form` and attest `evidence_import`.
- **ONB-060** [P2] `onboarding.automationCheckPassed(shopId)` must answer true only for an automation check with verdict `clear` or `switched_off`.
- **ONB-061** [P2] With `write_discounts` granted, the automation check must list active discounts that look like a shared welcome code.
- **ONB-062** [P2] The sending-domain step must embed the wizard of [`17-messaging.md`](./17-messaging.md) unchanged and be done when the default domain is `ready` with a confirmed reply address.
- **ONB-063** [P2] The first-play step must propose `consultation_followup`, explain unmet preconditions in plain words and switch the play on through its owner.
- **ONB-064** [P2] The last step must open the Desk review on the first draft, offer „An mich senden“, and be done at the first `outreach.draft.approved`.
- **ONB-065** [P2] A screen that needs an owner-only act must name who can do it and offer to notify the owners, never end there.

### 3.11 Checklist, mails and resume

- **ONB-067** [P1] Home must show the open wizard's checklist until it is complete; the outreach checklist may be hidden for 30 days.
- **ONB-068** [P1] Onboarding mails except `onboarding.owner_action` must be switchable per member (PRD-005), with at most one per member per day and two reminders per stalled step.

### 3.12 Concierge mode

- **ONB-071** [P1] New shops must start in mode `concierge` until flag `onboarding.self_service` is on; an operator may switch the mode with a typed reason.
- **ONB-072** [P1] Agreement, attestations, proposal acceptance, publication, plan, go-live and approvals must stay with a named member (AUT-023), and the wizard must show which acts wait for them.
- **ONB-073** [P1] A step finished in a support view must record `assisted_by`, and every call or mail of the platform team must be an `onboarding_assists` row with minutes.
- **ONB-074** [P1] An operator admin must be able to copy a pilot preview store's accepted Brain items into the production shop's draft as proposals, on the owner's recorded request.

### 3.13 Measures

- **ONB-076** [P1] A nightly job must compute, per wizard and step, shops reached, done and skipped and the median hours, plus time to first value and to live, excluding `review-demo` and internal shops.
- **ONB-077** [P1] A concierge shop's step without progress for 7 days must raise `onboarding.stalled`.
- **ONB-078** [P3] A step whose 28-day completion rate falls below 60 % over at least 10 shops must raise `onboarding.dropoff`.

### 3.14 Re-install and uninstall

- **ONB-080** [P1] A reinstall before the purge must keep finished content steps and repeat shop test, plan and go-live with `advisor.state` at `test`; after the purge the wizard must start anew without a second trial.
- **ONB-082** [P1] `/settings/general` must explain what an uninstall does and offer the shop export before it.

## 4. Behaviour in detail

### 4.1 The journey

Member time excludes waiting for imports and DNS.

| # | Step (German) | Who acts | What the system does alone | Member time | What can go wrong | How it is checked |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | Installieren | Owner or staff | Install, `shop.install`, country gate | 2 min | Unserved country | Shop row complete |
| 1 | Shop lesen | Member; owner or admin for the agreement | Catalog, policies, scan, pack suggestion; orders after the agreement | 10 min | Agreement postponed | Import done; detections and pack confirmed |
| 2 | Kundenanalyse [P2] | Owner or admin | Customer import, X-ray | 2 min | Scopes declined | `customers.xray.ready` |
| 3 | Berater gestalten | Member | Prefills | 5 min | Low contrast | Settings saved |
| 4 | Beratungswissen | Member; team in concierge mode | Draft, gaps, interview questions | 45 min | Thin product texts | No open proposal; interview closed |
| 5 | Probeberatung | Member; owner or admin signs off | Simulated shoppers, retrieval questions | 30 min | Recall below 85 % | `brain.goLiveStatus` ready |
| 6 | Rechtliches | Owner or admin | Prefills, privacy block, marker search | 15 min | Block not pasted | Settings complete; attestations active |
| 7 | Im Shop testen | Member | State `test`, deep link, token, checks, brand probe | 10 min | Embed not saved | Test bootstrap; conversation with card and cart link |
| 8 | Tarif und Start | Owner or admin | Offer or plan, go-live check, switch | 3 min | Approval declined | `ACTIVE`; `advisor.state = live` |

| # | Outreach step (P2) | Who acts | What the system does alone | Member time | What can go wrong | How it is checked |
| --- | --- | --- | --- | --- | --- | --- |
| O1 | Einwilligungen | Owner | Consent import, evidence classes per country | 10 min | Single opt-in only | `evidence_import` attested or skipped |
| O2 | Automationen | Owner or admin | Detected tool, discount list | 5 min | „Weiß ich nicht“ | Verdict stored |
| O3 | Absender-Domain | Owner or admin, IT contact | The wizard of 17 | 20–30 min at the DNS host | Wrong records | Domain `ready`, reply address confirmed |
| O4 | Freigabe | Owner | — | 5 min | — | `outreach_master` active |
| O5 | Erster Anlass | Owner or admin | Play preconditions | 3 min | `play_not_ready` | Play on |
| O6 | Erste Mail | Owner, admin or editor | First draft | 5 min, days after O5 | No signal yet | First `outreach.draft.approved` |

### 4.2 Steps, states and order

`locked` until the prerequisite holds, then `open`; the first saved screen makes it `in_progress`; the check makes it `done`. `waiting` names its cause in `state_reason` (`draft_pending`, `agreement_required`, `owner_required`, `dns_pending`). Until the wizard completes, a check that fails later reopens its step; afterwards Health and Trust follow up.

| Step | Opens when | Skippable |
| --- | --- | --- |
| 1, 3, 6 | Country served (3 and 6 after screen 1.2) | Marketing texts in 6 |
| 2 [P2] | Agreement accepted | Yes |
| 4 | Pack confirmed; `waiting` until `brain.draft.ready` | Interview |
| 5 | Step 4 done; agreement accepted, because rehearsals store test conversations | No |
| 7 | Brain published; agreement accepted; step 3 done | Test order |
| 8 | The go-live check misses only `plan_missing` | No |

The wizard proposes the first open step; the step rail opens any other.

### 4.3 Install and country gate

1. P1–P2: the platform team sends each pilot an install link, on a preview store until Shopify's first review ([`10-shopify-app.md`](./10-shopify-app.md)). P3: the website's install button leads to the App Store listing ([`30-site.md`](./30-site.md)).
2. Shopify's grant screen lists the P1 scopes; the app opens on `/app/setup`.
3. Screen 0 polls every 3 seconds until `shops.country_code` is set; after 120 seconds it offers „Erneut versuchen“.
4. Unserved: `status = blocked`, `blocked_code = country_not_served`; the screen offers „Benachrichtigen, wenn verfügbar“, counted per country in the ops console.
5. Served: step 1 opens; the installing member is `admin` unless account owner (AUT-011).

### 4.4 Reading the shop (step 1)

Screens: 1.1 welcome with import progress, kept as a bar on later screens; 1.2 AI literacy; 1.3 agreement; 1.4 detections; 1.5 pack. Screen 1.3 shows the agreement's plain summary ([`15-trust.md`](./15-trust.md)), the sub-processor list, the PDF and the box „Ich bin berechtigt, für {company} Verträge abzuschließen“. Default: `pooling_clause = false`, because pooling is a second decision, taken later on `/trust/agreement` ([`18-proof.md`](./18-proof.md)).

| Detection | Source | Used for | When not found |
| --- | --- | --- | --- |
| Languages | Primary locale; locales of the market's web presence | `advisor.locales` ∩ `de`, `en` | Primary locale if supported |
| Market, currency | Primary market, `shops.currency` | PRD-027; P1–P2 primary market only | Go-live code `market_unsupported` |
| Price display | The shop's taxes-included setting | Default of `brand.price_note` | Including VAT |
| Legal pages | `read_legal_policies` | Step 6; policy facts of 13 | Step 6 asks |
| Theme name, password page | Scan | Help links; step 7 hints | — |
| E-mail tool, other chat widget | Scan against `packages/modules/onboarding/detect/*.json` | Automation check; `widget.position` advice | None |
| Consent figures [P2] | Customer import ([`14-customers.md`](./14-customers.md)) | Steps 2 and O1 | — |
| Pack | `brain.suggestPack` after `catalog.import.completed` | Screen 1.5 | `general` |

The scan runs on `shop.installed`, at the start of O2 and monthly while `welcome` is on, with a neutral user agent.

### 4.5 Customer X-ray (step 2) [P2]

1. Screen 2.1 explains the X-ray; „Kundenanalyse starten“ calls the `activate` intent of `/app/customers`.
2. Chapter 10 requests the optional scopes (SHP-008) and Shopify shows its grant dialog; progress comes from `sync_runs`.
3. On `customers.xray.ready` the X-ray of 14 renders inside the wizard.
4. On decline the step is `skipped`; the Home checklist keeps „Kundenanalyse starten“.

### 4.6 Persona (step 3)

Screens: 3.1 name and avatar; 3.2 form of address; 3.3 voice; 3.4 greeting and starters; 3.5 position and launcher; each with the static widget preview of [`12-widget.md`](./12-widget.md). They are the first-run part of `/settings/advisor` and `/settings/brand` and save through the same actions.

| Field | Setting | Prefill | Rule |
| --- | --- | --- | --- |
| Name | `brand.persona_name` (new) | „{shop} Beratung“ / "{shop} advice" | 1–24 characters; „KI-Berater“ stays beside it |
| Avatar | `brand_tokens.avatar` | `initial` | `initial`, `icon:<key>`, `logo` after the probe, `upload` [P3] (square image, 512 KB) |
| Form of address | `brand.address_form` | `formal` | PRD-024 |
| Voice | `brand.voice` (new) | `friendly` | `factual`, `friendly`, `casual`; rendered into layer 3 ([`11-advisor.md`](./11-advisor.md)) |
| Greeting | `widget.greeting` | Catalog text for the address form | 300 characters per locale |
| Starters | `widget.starters` | Up to 4 by the `helper` (call site `onboarding.starters`) from pack and top categories | 60 characters each |
| Position, launcher | `widget.position`, `widget.launcher_icon`, `widget.launcher_label` | `bottom-right`, `chat`, „Beratung“ / "Advice" | Ranges of 12 |
| Colours, font | `brand_tokens` | Neutral until the probe | WGT-056 |

After the first probe, step 3 shows „Farben aus Ihrem Shop übernommen – ansehen“.

### 4.7 Brain (steps 4 and 5)

Step 4 uses the screens of [`13-brain.md`](./13-brain.md) for draft and gaps, proposals and interview; step 5 those for rehearsal, corrections, the 20 retrieval questions, sign-off and publication.

- Concierge mode: the interview is a call; the operator types in a support view as `editor`; the member accepts the proposals (BRN-024).
- Rehearsals count against the rehearsal allowance; in concierge mode the operator grants goodwill units ([`22-billing.md`](./22-billing.md)) for re-runs.
- `copy_brain` (ONB-074) copies the accepted items of the preview store's published version as proposals with origin `transfer`, maps products by handle, lists dropped references and copies no conversation.

### 4.8 Legal step (step 6)

Screens: 6.0 agreement, if postponed; 6.1 imprint; 6.2 privacy policy; 6.3 service note (`capture_service`); 6.4 newsletter texts (skippable); 6.5 AI labelling (read-only).

1. `onboarding.policies.read` reads the legal-notice and contact policies; the `helper` (call site `onboarding.imprint`) proposes the fields of `legal.imprint`, and code keeps a value only if it occurs verbatim. Policy URLs fill `legal.privacy_url` and `legal.imprint_url`.
2. Screen 6.2 shows the legal centre's block for the active modules with „Kopieren“ and a link to Shopify's policy settings; „Prüfen“ looks for the block's first sentence. Not found: „Erneut prüfen“ or „An anderer Stelle eingefügt“ with a URL. Confirmation attests `privacy_notice` for the block version.
3. Screens 6.3 and 6.4 show each text in every language of `advisor.locales` side by side; only the description of content is editable; „Bestätigen“ attests every version shown.

### 4.9 Shop test (step 7)

1. Opening the step sets `advisor.state` to `test` through 11's setter.
2. Screen 7.1 opens `onboarding.embedDeepLink(shop)` in a new tab.
3. Screen 7.2 mints the test link and polls the embed check every 3 seconds; the test bootstrap carries `brand_probe: true` while no probe exists. `onboarding.checks.run` calls the proxy ping: `ok`, `password_page` or `failed`.
4. Screen 7.3 ticks the checklist; screen 7.4 offers the test order.

| After 90 s without a test bootstrap | Message |
| --- | --- |
| Proxy ping failed | Connection broken; Health offers the repair |
| Password page | Enter the shop password, then test again |
| Language not in `advisor.locales` | Switch the language or add it |
| Market or currency unsupported | PRD-027 in plain words |
| Template excluded | Open the home page |
| Nothing found | „Im Theme-Editor gespeichert?“, the link again, „Gemeinsam einrichten“ |

### 4.10 Plan and go live (step 8)

`onboarding.goLiveCheck(shopId)` answers `{ ready, missing: [{ code, step }] }`:

| Code | Condition | Owner |
| --- | --- | --- |
| `brain_not_ready` | `brain.goLiveStatus` not ready, ADV-053 included | 13 |
| `plan_missing` | `entitled(ctx, 'advisor.live')` false | 22 |
| `agreement_missing` | No accepted current agreement | 15 |
| `imprint_incomplete` | A required field of `legal.imprint`, or `legal.imprint_url`, empty | 15 |
| `privacy_notice_missing` | No `privacy_notice` for the current block version | 15 |
| `consent_text_missing` | `capture_service` unattested for a language of `advisor.locales` | 15 |
| `ai_literacy_missing` | The requesting member has not acknowledged | 15 |
| `embed_not_seen` | No test bootstrap since the last install | 10, 12 |
| `market_unsupported` | Country or currency of the primary market not supported | 02 |
| `shop_inactive` | Shop not active | 10 |
| `check_error` | A condition could not be evaluated | — |

1. Screen 8.1 shows the operator's offer („Angebot annehmen und live schalten“, `accept_offer`) or, in self-service [P3], the plans with `recommendPlan` preselected and the trial line (`choose_plan`).
2. Before Shopify's page opens, member and time go into `go_live_requested_by` and `go_live_requested_at`.
3. `/app/plan/confirm` with `ACTIVE` returns to `/app/setup`; the check runs again; on pass 11's setter writes `live` and screen 8.2 follows; on fail the screen lists what is missing.
4. Declined: back to 8.1. Already entitled: only „Live schalten“.

`recommendPlan(revenue60dMinor, currency, plans)` is pure (`packages/core/onboarding`): it annualises the 60-day revenue (× 365/60) and calls `planForYearlyRevenue` of `packages/plans` ([`22-billing.md`](./22-billing.md) 4.2), which compares it, in whole euros, with the plans' `revenue_band_eur` and gives the lowest self-service plan whose band holds it; below every band, without orders or in a currency other than EUR it gives Start; above Scale, Scale with „Enterprise anfragen“.

### 4.11 Outreach wizard [P2]

O1 shows consent counts per evidence class (`doi_proven`, `single`, `unknown`) and country; skipped, imported subscribers keep failing gate 4 ([`15-trust.md`](./15-trust.md)). O3 may start at any time, because DNS takes hours. O5 offers further plays when entitled. The automation check (O2):

1. Q1 (copy in 7.2): `nothing`, `shopify_mail`, `tool_mail`, `unknown`.
2. Q2, after a mail answer: `no`, `shared_code`, `personal_code`, `unknown`.
3. With `write_discounts`: active code discounts with one code, no once-per-customer limit and a word of `detect/welcome-words.json` in title or code; the member marks each as part of the welcome mail or not.
4. Verdict: `clear` (nothing, no code, personal codes); `shared_code` until the member switches that automation off, then `switched_off`; `unknown` until answered.
5. A later scan that finds an e-mail tool missing from the result reopens O2; `welcome` then reports `play_not_ready` with `automation_check`.

Default: the check does not hold back consent write-back, because a withdrawal must reach Shopify at once.

### 4.12 Checklist, mails, resume and test mode

Home shows the open wizard's checklist on top ([`19-admin-app.md`](./19-admin-app.md)). Mails go through the notifications of 19 and the transactional route of 17:

| Mail | Trigger | To | Switchable |
| --- | --- | --- | --- |
| `onboarding.welcome` | Install complete | Installing member | Yes |
| `onboarding.draft_ready` | `brain.draft.ready`, no member active for 30 minutes | Members who opened the wizard | Yes |
| `onboarding.reminder` | A step without progress for 3, then 10 days | Same | Yes |
| `onboarding.owner_action` | An owner-only act waits | Owners | No (legal) |
| `onboarding.live` | First `live` | Owners and admins | Yes |

Inputs are saved on „Weiter“ into `onboarding_steps.result`. Test conversations are `is_test` on budget key `test` ([`11-advisor.md`](./11-advisor.md)); when it is spent, the wizard says so and the test continues the next day.

### 4.13 Concierge mode

| The platform team may | Only a named member may (AUT-023) |
| --- | --- |
| Check import and catalog, prepare the pack, review the draft, run the interview call, start rehearsals, check the embed, guide DNS with the IT contact, configure the first play | Accept the agreement, attest, acknowledge AI literacy, accept proposals, sign off and publish, choose a plan or offer, go live, approve mails |

Operators work in a support view ([`21-auth.md`](./21-auth.md)); personal data needs the owner's grant.

### 4.14 Measures and alarms

| Measure | Definition | Default target |
| --- | --- | --- |
| Time to first value | Install to `brain.draft.ready` (P1), to `customers.xray.ready` (P2) | X-ray within 60 minutes (median) |
| Time to live | Install to first `live` | 5 days (median) |
| Time to first approved mail | O1 opened to O6 done | 14 days |
| Completion per step | Done or skipped ÷ reached, 28-day cohort | 80 % |
| Shops live without assist | Count | 3 before the listing (business plan 9.3) |

The ops screen „Einrichtung“ shows funnel, shops per step and alerts from `onboarding_metrics`.

### 4.15 Re-install and uninstall

1. Uninstall: `shop.offboard` ([`15-trust.md`](./15-trust.md)) sends the owners the export link; `uninstalled_at_step` is kept.
2. Reinstall before the purge: „Willkommen zurück“; steps 1 and 3–6 stay done while their checks pass; step 7 reopens to see the embed afresh, step 8 because a reinstall starts on Free; `advisor.state` is `test`; sends stay off until the owner resumes them; suspended invitations wait for the owner (AUT-029).
3. After the purge: a new wizard; `trial_grants` blocks a second trial.
4. „App entfernen“ on `/settings/general` explains the purge after 28 days and offers „Daten exportieren“; the app has no uninstall button.

### 4.16 PoC reference

The PoC was set up by hand. Its lesson for the automation check: a consent written to Shopify started the shop's own welcome automation, whose shared code leaked.

- `docs/DISCOUNTS.md` (welcome codes), `docs/CUSTOMERS.md` (welcome discount, retired)
- `docs/frontend/tasks/OPTIN_REWARD_2026-10-08.md` (unique single-use code)
- `scripts/check-welcome-code.mjs`, `src/lib/welcome-code-check.mjs`

## 5. Data

`result` follows one Zod schema per step without free text, so it holds no personal data.

| Table | Purpose | Columns (pii class `none` unless named) | Keys | Retention |
| --- | --- | --- | --- | --- |
| `onboarding_states` | One row per shop and wizard | `shop_id`, `id`, `wizard` (`setup`, `outreach`), `mode` (`concierge`, `self_service`), `status` (`not_started`, `in_progress`, `blocked`, `completed`), `blocked_code`, `notify_when_served` bool, `current_step`, `started_at`, `completed_at`, `live_at`, `go_live_requested_by` (identifier), `go_live_requested_at`, `checklist_hidden_until`, `installs` int, `uninstalled_at_step`, `version` int | Unique `(shop_id, wizard)` | `fixed`, until purge |
| `onboarding_steps` (new) | One row per step | `shop_id`, `id`, `wizard`, `step_key` (steps 1 to 8: `shop_read`, `xray`, `persona`, `brain`, `rehearsal`, `legal`, `shop_test`, `go_live`; O1 to O6: `consents`, `automations`, `sending_domain`, `master_approval`, `first_play`, `first_mail`), `state`, `state_reason`, `first_seen_at`, `started_at`, `check_started_at`, `completed_at`, `completed_by` (identifier), `assisted_by` (identifier), `result` jsonb, `attempts` int, `last_activity_at`, `version` int | Unique `(shop_id, wizard, step_key)` | `fixed`, until purge |
| `onboarding_assists` (new) | Concierge work | `shop_id`, `id`, `operator_id` (identifier), `step_key`, `kind` (`support_view`, `call`, `mail`), `started_at`, `minutes` int, `note` (content, 500 characters, no customer data) | Index `(shop_id, started_at)` | `fixed`, until purge |
| `onboarding_metrics` (new, platform) | Nightly funnel without shop ids | `day`, `wizard`, `step_key`, `cohort` (`pilot`, `self_service`, `development`), `reached`, `done`, `skipped`, `median_hours`, `uninstalled` | Unique `(day, wizard, step_key, cohort)` | `fixed`, 36 months |

`onboarding_metrics` joins the platform allow-list, because it must outlive purged shops.

## 6. Interfaces

| Kind | Names |
| --- | --- |
| Routes (below `/app`) | `/setup`, `/setup/outreach` [P2]; intents `continue`, `skip`, `correct_detection`, `choose_pack`, `mint_test_link`, `recheck`, `answer_automation`, `notify_owner`, `hide_checklist`, `request_go_live` |
| Ops console | Screen `/onboarding`; shop tab „Einrichtung“; intents `set_mode`, `record_assist`, `copy_brain` (`operator_admin`), each with a typed reason |
| Functions | `onboarding.goLiveCheck(shopId)`, `onboarding.automationCheckPassed(shopId)`, `onboarding.embedDeepLink(shop)`; pure `recommendPlan` |
| Jobs | `onboarding.storefront.scan`, `onboarding.policies.read`, `onboarding.checks.run`, `onboarding.reminders.send` (daily per shop), `onboarding.metrics.compute` (nightly, platform) |
| Events consumed | `shop.installed`, `shop.uninstalled`, `catalog.import.completed`, `brain.draft.ready`, `brain.version.published`, `customers.xray.ready`, `billing.plan.changed`, `outreach.draft.approved`, `trust.attestation.required` |
| Events emitted | `onboarding.step.completed`, `onboarding.wizard.completed` |
| Settings (new) | `brand.persona_name` (empty renders „{shop} Beratung“), `brand.voice` (`friendly`) |
| Feature flags | `onboarding.self_service` (off until P3), `onboarding.storefront_scan` (on) |
| Entitlement asked | `advisor.live` |
| AI call sites | `onboarding.imprint`, `onboarding.starters` (role `helper`, through `ai.call`) |
| Notifications, alerts | Types `onboarding.progress` (the other mails of 4.12) and `onboarding.owner_action`; alerts `onboarding.stalled`, `onboarding.dropoff` |
| Error codes | `go_live_blocked` (409, `details.missing`), `step_locked` (409), `step_changed` (409), `owner_required` (403) |

Permissions are those of the acting module (19); a viewer sees the wizard read-only.

## 7. User interface

### 7.1 Layout

`/app/setup` is a page, not a workspace: step rail (number, name, state), screen, footer with the primary action, „Später“ where allowed, „Gemeinsam einrichten“ and „Hilfe“. Home shows „Einrichtung: {done} von {total} Schritten“ / "Set-up: {done} of {total} steps" with „Weiter“.

### 7.2 Copy

Keys are `onboarding.<screen>.<element>`; copy of 13, 14, 15, 17 and 22 is reused.

| Screen | German | English |
| --- | --- | --- |
| Connect | Wir verbinden Ihren Shop … | Connecting your shop … |
| Country | {{product_name}} ist in {country} noch nicht verfügbar. Wir beraten derzeit in: {countries}. · Benachrichtigen, wenn verfügbar | {{product_name}} is not yet available in {country}. We currently serve: {countries}. · Notify me when available |
| Reading | Wir lesen Ihren Shop: {done} von {total} Produkten. Sie können die Seite verlassen. | Reading your shop: {done} of {total} products. You can leave this page. |
| AI literacy | So arbeitet Ihr KI-Berater · Verstanden | How your AI advisor works · Understood |
| Agreement | Ihr Berater verarbeitet Daten Ihrer Kunden in Ihrem Auftrag; dafür ist dieser Vertrag. Wo die Daten verarbeitet werden, steht in unserer EU-Erklärung (`compliance.eu_statement`, [`41`](./41-privacy-security.md) 4.4). · Ich bin berechtigt, für {company} Verträge abzuschließen. · Vertrag annehmen · Später: bis dahin lesen wir nur Ihren Katalog. | Your advisor processes your customers' data on your behalf; this agreement covers that. Where the data is processed is set out in our EU statement. · I am authorised to sign contracts for {company}. · Accept agreement · Later: until then we only read your catalog. |
| Detections | Das haben wir gefunden · Stimmt so · Ändern | What we found · That's right · Change |
| Pack | Ihr Sortiment passt zu „{pack}“ ({share} % der Produkte). · Anderes Paket · Allgemein | Your range fits "{pack}" ({share} % of products). · Another pack · General |
| X-ray | Sehen Sie, wie Ihre Kunden wiederkaufen. Shopify fragt Sie gleich, ob wir Kunden und Bestellungen lesen dürfen. · Kundenanalyse starten | See how your customers buy again. Shopify will ask whether we may read customers and orders. · Start Customer X-ray |
| Name | Wie soll Ihr Berater heißen? · Passt so | What should your advisor be called? · Looks good |
| Address | Wie sprechen Sie Ihre Kunden an? · Sie: „Gern helfe ich Ihnen bei der Auswahl.“ · Du: „Gern helfe ich dir bei der Auswahl.“ | How do you address customers in German? · Formal · Informal |
| Voice | Wie soll Ihr Berater klingen? · Sachlich · Freundlich · Locker | How should your advisor sound? · Factual · Friendly · Casual |
| Draft waiting | Ihr Beratungswissen entsteht. Wir schreiben Ihnen, sobald der Entwurf bereitliegt. Gestalten Sie inzwischen Ihren Berater. | Your Brain draft is being written. We will e-mail you when it is ready. Meanwhile, design your advisor. |
| Waiting for others | Noch nicht bereit: {items} · Das bestätigt die Inhaber:in des Shops. · Freigeben können: {names} · Benachrichtigen | Not ready yet: {items} · The shop owner confirms this. · Can sign off: {names} · Notify |
| Imprint | Ihr Impressum – aus Ihrer Shopify-Seite übernommen. Bitte prüfen Sie jedes Feld. | Your legal notice – taken from your Shopify page. Please check every field. |
| Privacy | Fügen Sie diesen Abschnitt in Ihre Datenschutzerklärung ein. · Kopieren · In Shopify öffnen · Prüfen · Gefunden. · Noch nicht gefunden. · An anderer Stelle eingefügt | Add this section to your privacy policy. · Copy · Open in Shopify · Check · Found. · Not found yet. · Added elsewhere |
| Service note | Diesen Hinweis sehen Kunden, bevor sie Ihnen eine Nachricht hinterlassen. · Bestätigen | Customers see this note before they leave you a message. · Confirm |
| Newsletter | Möchten Sie über den Berater Newsletter-Anmeldungen sammeln? · Ja, Texte bestätigen · Nicht jetzt | Collect newsletter sign-ups through the advisor? · Yes, confirm texts · Not now |
| AI label | So erkennen Kunden, dass sie mit einer KI sprechen. Das ist Pflicht und immer an. | This is how customers know they are talking to an AI. It is required and always on. |
| Embed | Berater im Theme einschalten · Theme-Editor öffnen · Dort nur noch auf Speichern klicken. | Switch the advisor on in your theme · Open theme editor · Then just click Save there. |
| Shop test | Im Shop testen · Nur Sie sehen den Berater, Ihre Kunden noch nicht. · Fenster geöffnet · Antwort mit Produkt · Warenkorb-Link erstellt · Testbestellung (optional) · Überspringen | Test in my shop · Only you see the advisor, your customers don't yet. · Panel opened · Answer with a product · Cart link built · Test order (optional) · Skip |
| Plan | Angebot annehmen und live schalten · {Tarif} wählen und live schalten · Live schalten | Accept offer and go live · Choose {plan} and go live · Go live |
| Live | Ihr Berater ist live. · Shop ansehen · Pausieren | Your advisor is live. · View shop · Pause |
| Automations | Was passiert heute, wenn sich jemand für Ihren Newsletter anmeldet? · Nichts · Shopify sendet eine Mail · Unser Newsletter-Tool sendet eine Mail · Weiß ich nicht · Enthält diese Mail einen Rabattcode? · Nein · Ja, für alle derselbe · Ja, persönliche Codes | What happens today when someone subscribes to your newsletter? · Nothing · Shopify sends a mail · Our newsletter tool sends a mail · I don't know · Does this mail contain a discount code? · No · Yes, the same for everyone · Yes, personal codes |
| Shared code | Ein Code für alle landet schnell auf Gutschein-Seiten. Schalten Sie diese Mail aus oder stellen Sie auf persönliche Codes um. · Ist ausgeschaltet | One code for everyone soon ends up on coupon sites. Switch this mail off or move to personal codes. · It is off |
| Common | Weiter · Später · Gemeinsam einrichten · Vorbereitet vom {{product_name}}-Team | Continue · Later · Set it up with us · Prepared by the {{product_name}} team |
| Mail subjects | Willkommen – so geht es weiter · Ihr Beratungswissen ist bereit · Ihre Einrichtung wartet bei: {step} · Ihre Bestätigung wird gebraucht · Ihr Berater ist live | Welcome – what happens next · Your Brain draft is ready · Your set-up is waiting at: {step} · Your confirmation is needed · Your advisor is live |

### 7.3 The integration in five sentences (website)

The five sentences are the catalog keys `onboarding.integration.s1` to `s5` (`de`, `en`); the website renders them ([`30-site.md`](./30-site.md)) and never restates them.

| German | English |
| --- | --- |
| Sie installieren {{product_name}} aus dem Shopify App Store – ohne Code und ohne Änderung an Ihrem Theme. | You install {{product_name}} from the Shopify App Store – no code, no change to your theme. |
| Noch am selben Tag zeigt Ihnen die Kundenanalyse, wie Ihre Kunden wiederkaufen. | The same day, the Customer X-ray shows you how your customers buy again. |
| Ihr Berater lernt aus Katalog, Richtlinien und einer kurzen Einarbeitung; Sie prüfen ihn in Probeberatungen und im eigenen Shop, bevor ein Kunde ihn sieht. | Your advisor learns from your catalog, your policies and a short interview; you test it in rehearsals and in your own shop before any customer sees it. |
| Vertrag, Impressum und Datenschutz-Baustein erledigen Sie in der App, verständlich erklärt; wo Ihre Daten verarbeitet werden, sagt unsere EU-Erklärung. | Agreement, legal notice and privacy text are done in the app, explained in plain words; our EU statement says where your data is processed. |
| Ein Klick im Theme-Editor schaltet den Berater ein, und persönliche Mails gehen erst nach Ihrer Freigabe hinaus. | One click in the theme editor switches the advisor on, and personal mails go out only after your approval. |

## 8. Privacy, security and failure behaviour

- **Personal data.** The wizard's tables hold member ids and short operator notes. The scan reads one public page without cookies and keeps detected keys only. The AI call sites see policy text and category names, never customer data.
- **Access.** Acts run their owner module's permission check; ops-console intents need a typed reason.
- **Fails closed.** `onboarding.goLiveCheck` runs in the transaction that writes `advisor.state`; a condition it cannot evaluate counts as missing (`check_error`).
- **Fails soft.** Scan, policy read, proxy ping, reminders and metrics log and continue; a failing owner module leaves its step `waiting` with that module's message and „Erneut versuchen“.
- **Declined approval, uninstall mid-way.** `advisor.state` stays `test` and nothing is charged; `shop.offboard` stops the jobs, and the state row keeps the step reached.

**Runbook** (template of [`31-docs.md`](./31-docs.md) 4.10; codes in [`04-api.md`](./04-api.md) section 18.4):

| Runbook | Trigger | First five steps |
| --- | --- | --- |
| `onboarding-follow-up` | `onboarding.stalled`, `onboarding.dropoff` [P3] | Open `/onboarding` and the shop's tab „Einrichtung“: step, mode, waiting time, `blocked_code`; read the step's checks and the set-up mails sent (4.12) to find the blocker; contact the owner (the concierge call of ONB-034 or a mail) and record it with `record_assist`; remove a platform-side blocker: re-run the failed check, goodwill units for rehearsal re-runs ([`22-billing.md`](./22-billing.md)), `copy_brain` for a pilot (`operator_admin`); `onboarding.dropoff`: compare the step's measures (ONB-076), open a defect or a copy change for the step and record the cause |

## 9. Acceptance checks

1. A German development store sees the wizard before `shop.install` ends; the catalog import runs; the order import waits for the agreement.
2. A US store sees only `country_not_served` and gets no import job; a `shop/update` to DE opens step 1.
3. Agreement postponed: steps 2, 5 and 7 wait with `agreement_required`; an admin's acceptance releases them.
4. A corrected detection survives a rescan; the probe changes no token a member set.
5. Recall below 85 %: setting `live` on `/settings/advisor` answers `go_live_blocked` with `brain_not_ready`.
6. An imprint value absent from the policy stays empty; a found marker sentence leads to `privacy_notice`.
7. Embed saved: the test bootstrap is seen and the checklist ticks from the `is_test` conversation; not saved: the diagnosis appears after 90 seconds.
8. A concierge pilot accepts the offer; `/app/plan/confirm` reads `ACTIVE`; the check passes; `advisor.state` is `live`; `onboarding.wizard.completed` is emitted.
9. An impersonating operator is refused agreement, attestation, publication, plan and go-live; a step finished in a support view records `assisted_by`.
10. Verdict `shared_code`: `welcome` answers `play_not_ready` with `automation_check` until `switched_off`.
11. Reinstall on day 10: content steps stay done, steps 7 and 8 reopen, state `test`; after the purge a new wizard without a trial.
12. A stale save of a second member gets `409 step_changed`; a concierge step idle for 7 days raises `onboarding.stalled`.
13. A keyboard-only run passes the accessibility check; its screenshots feed the help pages.

## 10. Open points

- OPEN (owner): who may accept the processing agreement — [`19-admin-app.md`](./19-admin-app.md) says owner or admin, [`15-trust.md`](./15-trust.md) (TRU-062) owner. Default: owner or admin with the authority confirmation; otherwise screen 1.3 becomes an owner hand-off.
- OPEN (owner): Free's 10 rehearsal conversations a month allow one gate run, and a later correction makes it stale. Default: goodwill units in concierge mode; for P3, 30 in a shop's first period ([`22-billing.md`](./22-billing.md)).
- OPEN (owner, with the lawyer): a human first name as persona name. Default: allowed, with „KI-Berater“ always beside it (TRU-066).
- OPEN (owner): `copy_brain` for pilots and the targets of 4.14. Default: as written.
- To verify at build time: the deep link that switches on `advisor-embed`, and whether the merchant must still save; the App Bridge call for optional scopes; whether the embed survives uninstall and reinstall; whether app embeds render on the password page; the theme name in storefront HTML; Shopify's policy types for legal notice and contact data; the taxes-included field; whether brand settings (logo, colours) are readable without a theme scope, which would prefill step 3 before the probe; test payments; reading code discounts with `write_discounts`; market locales with `read_markets`; a plan hint in the install link; whether Shopify's own e-mail automations are readable.

Changes other chapters must make:

- [`10`](./10-shopify-app.md), [`13`](./13-brain.md): no import for an unserved country (ONB-011).
- [`11`](./11-advisor.md): admit test visitors without `advisor.live`, or the shop test fails on Free; the state setter calls `onboarding.goLiveCheck` for `live`; a reinstall turns `live` and `paused` into `test`; layer 3 renders `brand.persona_name` and `brand.voice`.
- [`12`](./12-widget.md): the `brand_tokens.avatar` values of 4.6; a test-bootstrap lookup by token.
- [`13`](./13-brain.md): origin `transfer` for `copy_brain`; no publication for a `brand.*` change before the first one.
- [`14`](./14-customers.md): the gross order revenue of the last 60 days for `recommendPlan`.
- [`15`](./15-trust.md): owner or admin for the agreement; a plain summary per version; the privacy block's marker sentence.
- [`17`](./17-messaging.md): the templates of 4.12; the sending wizard embeddable in `/setup/outreach`.
- [`18`](./18-proof.md): a signal for an order with a test attribution token.
- [`19`](./19-admin-app.md): `/setup`, `/setup/outreach`, the ops screen „Einrichtung“, the notification types, the Home checklist, excluded templates on `/settings/advisor`.
- [`22`](./22-billing.md): revenue bands in `plans.json`; goodwill rehearsal units.
- [`01`](./01-foundation.md): the new tables, jobs and events, `onboarding_metrics` on the allow-list; [`30`](./30-site.md): the install button and 7.3.

<!-- status: complete -->
