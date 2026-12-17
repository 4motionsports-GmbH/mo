# 15 — Trust: consent, data-subject rights, retention

> **Owner of:** the product mechanics of lawful processing — the e-mail-marketing consent shared with Shopify, its ledger, evidence and single write path, double opt-in, the consent-text registry, jurisdiction policies, evidence import, what a suppression means, the gate chain, consent write-back rules, objections, data-subject requests, erasure with tombstones and replay after a restore, retention classes and the retention engine, offboarding and shop purge, attestations, the AI-disclosure rules, the documents of the legal centre, and what the confirm, unsubscribe and data-request pages do.
> **Not here:** the legal framework, controls and checklists ([`41-privacy-security.md`](./41-privacy-security.md)); the customer record, identities and facts ([`14-customers.md`](./14-customers.md)); who gets which mail ([`16-outreach.md`](./16-outreach.md)); how a mail is built and sent and which provider events suppress ([`17-messaging.md`](./17-messaging.md)); webhook intake and the Shopify outbox ([`10-shopify-app.md`](./10-shopify-app.md)); link tokens, keys and the audit-log mechanism ([`21-auth.md`](./21-auth.md)); screen frame, notifications and permissions ([`19-admin-app.md`](./19-admin-app.md)); backups and restores ([`40-infrastructure.md`](./40-infrastructure.md)).

Legal facts come from [`research/eu-legal-requirements.md`](./research/eu-legal-requirements.md) (16 December 2026), Shopify facts from [`research/shopify-platform.md`](./research/shopify-platform.md). Nothing in this chapter reaches real shoppers before the lawyer has answered ([`00-decisions.md`](./00-decisions.md) O6).

## 1. Purpose and scope

`packages/modules/trust` („Recht & Sicherheit“) decides whether the platform may store, use or mail a person's data. It keeps the evidence and removes data when a person, a merchant or a retention window demands it. Other modules ask it; none decides alone. The merchant is the controller, the vendor its processor.

| Capability | Phase |
| --- | --- |
| Consent model, resolver, ledger, `trust.applyConsent`; consent texts with attestation; widget capture with double opt-in; confirm and unsubscribe pages; suppression | P1 |
| Jurisdiction policies DE and AT plus the strict EU template; gate chain for transactional mail | P1 |
| Data requests from Shopify, the data-request page and the admin; erasure of what the platform holds; erasure tombstones (CUS-054); erasure and purge plans; retention engine; trust journal and replay; offboarding, shop export, shop purge | P1 |
| Processing agreement before the first import; legal-centre documents; AI-disclosure rules; AI-literacy acknowledgement | P1 |
| Shopify consent intake and write-back; evidence import with attestation; full gate chain for marketing; objections; `trust.mayPersonalise`; consent card; erasure across the customer mirror | P2 |
| Erasure request to Shopify; soft opt-in where a policy allows it; e-mail-tool evidence; further countries as policy rows; consent and data requests in the customer account | P3 |

## 2. Concepts

| Term | Meaning |
| --- | --- |
| Act | One statement about a person's consent from one source (widget, link, Shopify, import, member, mail event). The resolver, a pure function, turns acts into the state. |
| Evidence | What proves an act: the text version verbatim, surface, language, time and IP of request and confirmation, token hash, the confirmation mail as sent; for imports the batch and its attestation. |
| Consent text | An immutable, versioned text for one surface, country and language. Served only while attested. |
| Purpose | What a consent text covers: `marketing`, `personalisation` (personal recommendations from purchase and conversation data: the content of mails, the advisor's memory in later visits, and the evaluation of which recommendations the person clicks and buys; 4.4), `summary`, `contact`. |
| Jurisdiction policy | A platform row per country: served or not, and the rules for consent, evidence and requests. |
| Policy country | The country whose policy governs a person: the default address country, else the storefront market of the capture, else the shop's country. |
| Evidence class | How well an imported consent is proven: `doi_proven`, `single`, `unknown`. |
| Suppression scope | `all` stops every mail to the address; `marketing` stops marketing and service mail. |
| Erasure plan · purge plan | Registries in which every module names, per table with personal data, what erasing a person and purging a shop does. |
| Tombstone | A minimal record (hash, Shopify id, time) that a person was erased, so no sync re-creates them. |
| Trust journal | A copy of erasures, withdrawals, objections, suppressions and purges outside the database, replayed after a restore. |
| Retention class | A named group of tables with one window and one anchor date. |

## 3. Requirements

### 3.1 Consent and its write path

- **TRU-001** [P1] A consent must change only inside `trust.applyConsent`, which writes consent columns, ledger row, suppressions, write-back and event in one transaction, so state and evidence never disagree.
- **TRU-002** [P1] The resolver must be a pure function in `packages/core/trust` with a unit test for every rule of section 4.2.
- **TRU-003** [P1] An act must change the state only when newer than the current one, ties going to the more restrictive state, so a delayed webhook cannot undo a withdrawal.
- **TRU-004** [P1] After a complaint, every act to `subscribed` or `pending` must end as `blocked`.
- **TRU-005** [P1] `pending` must never replace `subscribed`.
- **TRU-006** [P1] Every applied, stale, blocked or declined act must leave one `consent_events` row, and only erasure, retention and purge may delete one.
- **TRU-007** [P1] A widget act must be refused with `409 consent_text_stale` unless it names the text currently served and attested for its surface, country and language.
- **TRU-008** [P1] The IP addresses of request and confirmation must be stored encrypted with the shop's data key, because a hash proves nothing in a dispute.

### 3.2 Double opt-in

- **TRU-009** [P1] A marketing consent from a shopper-facing surface must stay `pending` until the person confirms through the link of a `doi_confirm` mail.
- **TRU-010** [P1] The state must turn `pending` only after the mail provider accepted the confirmation mail.
- **TRU-011** [P1] A confirmation link must expire 7 days after its mail, and must never subscribe a person who unsubscribed, was suppressed or was erased after the request.
- **TRU-012** [P1] Confirmation must happen by `POST` from the confirm page and must be idempotent, because mail scanners open links.
- **TRU-013** [P1] At most 3 confirmation mails per address and shop must leave within 7 days, at least 30 minutes apart; further captures must send nothing and answer `pending`.
- **TRU-014** [P1] A capture for a `subscribed` address must send no mail and answer `confirmed`.
- **TRU-015** [P1] A `pending` consent must return to `not_subscribed` one day after its last link expired, locally and without write-back.
- **TRU-016** [P1] The confirmation mail must contain the consent text the person saw, one button and the service footer, and nothing that advertises.

### 3.3 Consent texts and attestations

- **TRU-017** [P1] A consent text must be immutable; a change must create a new version.
- **TRU-018** [P1] A consent text must be served only while an unrevoked attestation covers its exact version; without one the surface must show no consent control.
- **TRU-019** [P1] A mandatory new version of a platform default text must notify owners and admins at once (`trust.attestation`) and retire the older versions after 30 days.
- **TRU-020** [P1] Every legal permission must be an attestation row, a jurisdiction-policy field or, for a platform-wide lawyer's answer, a `legal_clearances` row ([`41-privacy-security.md`](./41-privacy-security.md) SEC-051), never an environment variable, flag or code default, and a missing row must refuse.
- **TRU-021** [P1] An attestation must store the person, role, time and the verbatim text with its hash, and an impersonating operator must not be able to create one.

### 3.4 Jurisdiction policies

- **TRU-022** [P1] A country must count as served only while `jurisdiction_policies` holds an active row for it, for the merchant's country at install and for each recipient's policy country.
- **TRU-023** [P1] A policy change must be a new version made by an operator admin with a reason, a reviewer and a reference to its legal source.
- **TRU-024** [P1] DE and AT must be active from P1 with double opt-in required, soft opt-in off and only `doi_proven` evidence accepted; CH and unreviewed countries must stay inactive.

### 3.5 Suppression

- **TRU-025** [P1] A suppression must hold the address only as `email_hash` with its key id, plus reason, scope, source and time.
- **TRU-026** [P1] `trust.isSuppressed` must answer true when it cannot read, because the send path fails closed.
- **TRU-027** [P1] An opt-out or erasure suppression must be lifted only by a confirmed double opt-in newer than it, and a complaint suppression never.
- **TRU-028** [P1] A member must be able to lift a bounce suppression only with a reason, recorded in the audit log.

### 3.6 Gate chain

- **TRU-029** [P1] `trust.checkGates` must apply the gates in the order of section 4.5 and return the first refusal with `code` and `permanent`, or `ok` with `click_measurement`.
- **TRU-030** [P1] The gate chain must read consent, suppression and objection fresh at every stage, at `send` inside the claim transaction, and must refuse with `gate_error` on any error.
- **TRU-031** [P3] A service mail must pass the gates of a marketing mail until the policy records a lawyer's answer with its reference (PRD-012).
- **TRU-032** [P2] `click_measurement` must be `person` only when the confirmed consent text includes `personalisation`, else `shared`.

### 3.7 Shopify consent and evidence import

- **TRU-033** [P2] Every consent value from Shopify must pass through `trust.applyConsent` with Shopify's time, and an unchanged value must write no ledger row.
- **TRU-034** [P2] Only `subscribed` (with level and time) and `unsubscribed` must be written back to Shopify, and a Shopify value losing against a newer local one must be pushed back.
- **TRU-035** [P2] Imported consent must count as double-opt-in proof only where the policy accepts its evidence class and an `evidence_import` attestation names the form text in use.
- **TRU-036** [P2] A subscriber without accepted evidence must receive no marketing mail and no mail asking for consent.

### 3.8 Objection and personalisation

- **TRU-037** [P2] An unsubscribe or a marketing objection must also end every marketing use of the person's profile, as Art. 21(3) GDPR requires.
- **TRU-038** [P2] A profiling objection must delete the person's AI and need profiles, stop advisor memory and keep the person out of every play and campaign.
- **TRU-039** [P2] `trust.mayPersonalise` must answer false after an objection, unsubscribe or erasure, and true only under a consent text with `personalisation`, unless the policy records another basis; it takes a `use` (`advice`, `measure`), and [`18-proof.md`](./18-proof.md) asks `measure` before matching an order to a person or storing a person-level mail click.

### 3.9 Data requests

- **TRU-040** [P1] Every request, from Shopify, the data-request page or a member, must become a `dsr_requests` row due at the earlier of `received_at` + 30 days and the same date one calendar month later (or the last day of that month if it has no such date), at end of day Europe/Berlin, which meets both Shopify's and the GDPR's deadline.
- **TRU-041** [P1] Owners and admins must be notified on arrival and 7 days before the deadline (`trust.request`), and an overdue request must alert the operator.
- **TRU-042** [P1] `customers/redact` must erase without waiting for a member, and `customers/data_request` must build the person's export for the merchant.
- **TRU-043** [P1] A data-request link must act only for the address it was mailed to and must change nothing on `GET`.
- **TRU-044** [P1] A data request, an erasure and an unsubscribe must proceed whatever the plan, flags, entitlements, token state or shop state before purge (BIL-010, SHP-026).

### 3.10 Erasure

- **TRU-045** [P1] A person must be erased only through `trust.erasePerson`, which applies every erasure-plan entry in one transaction and starts external deletions after commit.
- **TRU-046** [P1] CI must fail when a table with a personal `pii:` column lacks an erasure-plan or a purge-plan entry.
- **TRU-047** [P1] Erasure on request must leave an `erasure` suppression, so no later import mails the person without a new confirmed double opt-in.
- **TRU-048** [P1] Erasure must be idempotent and answer `done` or `failed`, and a failure must be retried and never reported as done.
- **TRU-049** [P1] Erasure must ask every mail provider to forget the address, and a `manual` answer must open an operator task.
- **TRU-050** [P2] A tombstone must stop every sync and import from re-creating an erased person.
- **TRU-051** [P3] Erasure started outside Shopify must, where the shop's setting allows, push `unsubscribed` and then request Shopify's erasure; erasure started by Shopify must not ask Shopify again.

### 3.11 Retention and restore

- **TRU-052** [P1] Every table must name a retention class, and the retention run must delete only by class window and anchor.
- **TRU-053** [P1] A window of 0 must disable deletion, and an empty, negative or non-numeric window must fall back to the default; no value may delete everything.
- **TRU-054** [P1] A shortened window must take effect 7 days after the change, and the page must show how many records it will delete.
- **TRU-055** [P1] A failing retention step must alert without stopping the other steps, and each run must record counts per class.
- **TRU-056** [P1] Every erasure, withdrawal, objection, suppression and purge must reach the trust journal outside the database within 5 minutes.
- **TRU-057** [P1] After any restore, the journal entries newer than the restore point must be replayed before the restored data serves a request.

### 3.12 Offboarding and purge

- **TRU-058** [P1] On uninstall, `shop.offboard` must stop sends and jobs, make the data read-only, build the full export and mail the export link to the owners.
- **TRU-059** [P1] A shop must be purged 28 days after uninstall unless a newer installation exists, checked again immediately before deletion.
- **TRU-060** [P1] A purge must delete every tenant row and object of the shop, its provider tenant and domain, the providers' records of its mails (`mail.forgetShop`, 4.14), and last its data key.
- **TRU-061** [P1] After a purge, every link of the shop must answer the static page `shop_gone` with status 410.

### 3.13 Agreement, legal centre, audit and AI

- **TRU-062** [P1] Importing or storing customer, order or conversation data and going live must wait until an owner, or an admin who ticks that they may sign for the merchant, has accepted the current terms and the current processing agreement, a version that took effect after its notice counting as accepted ([`31-docs.md`](./31-docs.md) 4.13, TRU-071); each agreement version comes with a plain-language summary shown beside it (O37).
- **TRU-063** [P1] A new agreement version or sub-processor must be announced to every owner 30 days before it applies, with a way to object.
- **TRU-064** [P1] The legal centre must generate every document of section 4.16 per shop and language from the shop's configuration.
- **TRU-065** [P1] Every trust action of a member or operator must write an audit entry through `platform.audit`.
- **TRU-066** [P1] The AI notice, the AI label and the machine-readable marker must stay whatever the settings, plan or text edits.
- **TRU-067** [P1] A staff user must acknowledge the AI-literacy material before their first approval, attestation or Brain publication.
- **TRU-068** [P2] Profiles and advisor memory must stay off where the policy requires an impact assessment, until an owner attests one (`dpia`).
- **TRU-069** [P1] Every link page (`/c/`, `/u/`, `/d/`, `/d`, `/o/` and the static pages `link_invalid` and `shop_gone`) must meet WCAG 2.2 AA (legal floor 2.1 AA, EN 301 549), pass axe in both languages and in every colour scheme it offers, work by keyboard alone, and appear in the widget's conformance statement (WGT-053).
- **TRU-070** [P1] The nightly platform job `platform.retention.run` must delete the rows of the platform tables by their `fixed` windows in [`03-data-model.md`](./03-data-model.md): `platform_messages` 30 days after `created_at`, `infra_inventory` 90 days after `missing_since`, `onboarding_metrics` 36 months after `day`, `security_incidents` 5 years after `closed_at`, `trial_grants` [P3] 24 months after `ends_at`, and, only through `audit_purge` ([`01-foundation.md`](./01-foundation.md) section 6), the rows of `audit_log` and `platform_audit_log` older than 24 months; a failing step must alert without stopping the others.
- **TRU-071** [P1] Until an announced agreement version or sub-processor change takes effect, a member who may accept the agreement (TRU-062) must be able to record an objection on the agreement page, and the page must then offer to end the contract free of charge before that date through the switching path of [`41-privacy-security.md`](./41-privacy-security.md) 4.17, with `switching_transition_ends_at` no later than the day before `effective_on`; otherwise the new version applies at `effective_on` and counts as accepted (default, to verify with the lawyer: L22 of 41).

## 4. Behaviour in detail

### 4.1 States, levels and sources

The states `not_subscribed`, `pending`, `subscribed`, `unsubscribed` and the levels `single_opt_in`, `confirmed_opt_in`, `unknown` mirror Shopify's `marketingState` and `marketingOptInLevel`. Shopify `INVALID` adds suppression `invalid_address` and leaves the state; `REDACTED` is ignored because `customers/redact` erases.

Sources: `widget_capture`, `confirm_link`, `unsubscribe_link`, `data_request_page`, `doi_expiry`, `member`, `provider` (complaint or provider-hosted unsubscribe, [`17-messaging.md`](./17-messaging.md)) [P1]; `shopify`, `import`, `widget_card` [P2]; `account_extension` [P3]. A member's or operator's act carries a reason code: `mistaken_optout`, `customer_request`, `correction` or `other`.

### 4.2 Resolver rules

Input: the current state with time and level, active suppressions, erasure time, the act. Output: outcome (`applied`, `stale`, `blocked`, `declined`, `echo`) and effects.

1. Hard blocks first: a complaint blocks every act to `subscribed` or `pending`; an erasure blocks every act not newer than it.
2. The newer act wins. At equal times the more restrictive wins: `subscribed` < `pending` < `not_subscribed` < `unsubscribed`.
3. An act without a time only fills an empty state.
4. `pending` never replaces `subscribed`.
5. A Shopify value equal to the local state is an echo: no ledger row, `email_consent_synced_at` is set.
6. The level follows the act: a confirmation through our link sets `confirmed_opt_in`; Shopify and import acts bring Shopify's level.
7. Effects: an `unsubscribed` from a person or member adds an opt-out suppression; a confirmed subscribe lifts older opt-out and erasure suppressions. Local `subscribed` and `unsubscribed` are written back [P2], and a Shopify value losing against a newer local one is pushed back; `pending` and `not_subscribed` stay local.

Default: a member may undo their own mistaken opt-out within 24 hours, with a reason. Any other opt-out returns only through a new confirmed double opt-in, which alone proves a new will.

**Merge.** Inside the merge transaction of [`14-customers.md`](./14-customers.md) (CUS-058), `trust.mergeConsent(tx, { survivorId, mergedId })` moves the merged person's ledger, requests and objection to the survivor. It then replays all acts through the resolver in time order.

### 4.3 Capture and double opt-in

1. The widget calls `GET /v1/widget/consent-texts?surface=&locale=&country=`. The country is the storefront market, else the shop's country; `de-AT` and `de-CH` use `de`. Without an attested text the answer is `404 consent_text_missing` (TRU-018).
2. `POST /v1/widget/captures` checks proof-of-work, the served country and `consent_text_id` (TRU-007). Only the literal `marketing: true` counts.
3. The customer is found or created by `email_hash` ([`14-customers.md`](./14-customers.md)). The purposes `summary` and `contact` are served under the contract and change no consent.
4. With `marketing: true`: a scope-`all` suppression answers `none` and sends nothing; `subscribed` answers `confirmed`; an open request younger than 30 minutes or a reached cap answers `pending` and sends nothing; so does a `pending` state written from Shopify (`email_consent_source` Shopify) less than 7 days old, because the person already has Shopify's own confirmation mail. Otherwise a `doi_requests` row (`queued`) stores text, surface, locale, time and encrypted IP, `doi_confirm` is queued in the same transaction, and the answer is `pending`.
5. When the provider accepts the mail, the row turns `sent` with `expires_at` 7 days later, and `applyConsent(pending)` runs. A failed mail turns it `failed`; the state stays. So does a mail that ends `uncertain` or `cancelled`, unless the provider lookup of MSG-049 later reports it accepted, which then applies this step with `expires_at` = acceptance + 7 days.
6. `GET /c/<token>` (ref: the `doi_requests` row, [`21-auth.md`](./21-auth.md)) shows the shop name, the text verbatim and one button. `POST` updates `sent` → `confirmed` conditionally, stores time, encrypted IP and token hash, and applies `subscribed` with `confirmed_opt_in`; `customers.attachCapture` links the capture's conversation. Other open requests of the address turn `superseded`.
7. [P2] The write-back queues `customer.ensure` when no Shopify customer exists, then `customer.consent` ([`10-shopify-app.md`](./10-shopify-app.md)).
8. `trust.doi.expire` (hourly) marks rows `expired` and, one day later, applies `not_subscribed` from `doi_expiry` when no other request is open. It also turns `queued` rows older than 24 hours `failed`.

An unsubscribe, a suppression or an erasure turns every open request of the address `cancelled`. During offboarding the confirm page answers that the shop no longer takes sign-ups.

### 4.4 Consent texts

Platform defaults are versioned files in `packages/modules/trust/texts/`, one per surface, country and language, reviewed by the lawyer. A shop's text is a copy in `consent_texts` with the shop name filled in. The merchant may edit only the description of content; purpose, withdrawal right, controller line and links are fixed. Attesting happens in the onboarding wizard ([`20-onboarding.md`](./20-onboarding.md)) or at `/trust/texts`.

| Surface | Used by | Purposes | Phase |
| --- | --- | --- | --- |
| `capture_marketing` | Marketing checkbox of the capture form | `marketing`, `personalisation` | P1 |
| `capture_service` | Info line of the summary, contact and hand-over forms | `summary`, `contact` | P1 |
| `doi_mail`, `confirm_page` | Confirmation mail and page | — | P1 |
| `mail_reason` | Reason line of the marketing footer | — | P2 |
| `consent_card` | Card for signed-in customers | `marketing`, `personalisation` | P2 |
| `shopify_form` | Record of the text the shop's own forms show | as attested | P2 |
| `account_extension` | Customer-account block | `marketing`, `personalisation` | P3 |

Every text with the purpose `personalisation` (`capture_marketing`, `consent_card`, `account_extension`) names each use the purpose grants: mail content chosen from purchases and conversations; the advisor's memory of conversations and purchases in later visits (ADV-060, use `advice`); and the evaluation of which recommendations the person clicks and buys (TRU-032, use `measure`). The sentence naming the uses is a fixed part of the text, like the purpose. Default: one purpose and one checkbox for all three, because whether a plain newsletter consent covers profiling is open (lawyer question 3; whether one checkbox suffices: [`41-privacy-security.md`](./41-privacy-security.md) L21).

The `capture_service` text says that the address is kept with the request and for how long, because a `summary` or `contact` capture finds or creates a customer row (4.3 step 3). `{period}` is filled in when the text is served: the longest of the shop's windows `contact`, `conversation` and `outreach_work` (4.12), in months, rounded up. With any of them at 0, the clause from „und löscht“ reads „und löscht sie, wenn Sie es verlangen.“ / "and deletes it when you ask."

`trust.consentCardDue` offers the consent card to a signed-in customer (proof level 2) who is `not_subscribed` and unsuppressed. It skips anyone with a `declined` or opt-out in 12 months or asked within `trust.consent_card.interval_days` (`customers.consent_card_asked_at`, set by Trust whenever the card is offered). „Ja“ still starts a double opt-in, because a shop session proves the account, not the mailbox; „Nein“ writes a `declined` row and changes nothing. The widget learns that the card is due from `consent_card_due` in the answer of the session exchange [P2] and sends the answer `yes` or `no` to `POST /v1/widget/consent` ([`04-api.md`](./04-api.md) section 2).

### 4.5 Gate chain

`trust.checkGates({ customerId, kind, stage })` loads its inputs and calls the pure `gateChain`. Stages: `audience`, `draft`, `approval`, `send`. Kinds: `marketing`, `service` (treated as marketing while the policy's `service_mail_basis` is `marketing`), `transactional` (gates 2 and 5 only).

| # | Gate | Refusal code | Permanent |
| --- | --- | --- | --- |
| 1 | Attestation `outreach_master` active | `master_approval_missing` | no |
| 2 | Policy country served | `country_not_served` | yes |
| 3 | State `subscribed`, read fresh | `consent_withdrawn` (unsubscribed) · `consent_missing` | yes · no |
| 4 | Double-opt-in proof where the policy requires it: `confirmed_opt_in` or accepted evidence | `doi_proof_missing` | no |
| 5 | No suppression in scope | `suppressed` | yes; no for `soft_bounce_repeated` |
| 6 | No profiling objection | `objection` | yes |
| 7 | Frequency cap: settings `outreach.frequency.*` and the count of OUT-041 ([`16-outreach.md`](./16-outreach.md)) | `frequency_cap` | no |
| 8 | AI-mail allowance when `ai_generated`: `billing.checkAllowance(tx, shopId, 'ai_mails', { pending })` ([`22-billing.md`](./22-billing.md) 4.5) | `allowance_reached` | no |

A pass returns `{ ok: true, click_measurement }`.

### 4.6 Suppressions

| Reason | Scope | Set by | Lifted by |
| --- | --- | --- | --- |
| `unsubscribe`, `member_optout`, `objection` | marketing | `applyConsent` | Confirmed double opt-in newer than it |
| `erasure` | marketing | `erasePerson` | Confirmed double opt-in newer than it |
| `complaint` | all | `mail.message.complained` (17), which also applies `unsubscribed` | Never |
| `hard_bounce`, `invalid_address` | all | 17; Shopify `INVALID` | A member, with reason |
| `soft_bounce_repeated` | all | 17 | Expiry after 90 days |
| `provider_block` | marketing | 17 | A member, with reason |
| `restriction` | marketing | A member, for a `restriction` request (4.10; source `member`) | A member, when the restriction ends |

An automatic lift records `confirmed_doi` or `expired`; a writer that meets an expired, unlifted row of the same reason lifts it with `expired` before inserting the new one. `trust.isSuppressed` hashes the address under every key id present in the shop's suppressions, so rows written under an older `EMAIL_HASH` key stay effective.

### 4.7 Jurisdiction policies

`rules` is checked by a Zod schema in `packages/core/trust`. `personalisation_basis` takes `consent` or `legitimate_interest`; `service_mail_basis` takes `marketing` or `transactional`.

| Field | DE | AT | CH | EU template |
| --- | --- | --- | --- | --- |
| Status | active | active | inactive: Swiss law not researched | inactive; copied for a new country |
| `doi_required` | yes | yes | yes | yes |
| `accepted_evidence` | `doi_proven` | `doi_proven` | `doi_proven` | `doi_proven` |
| `soft_opt_in_allowed` | no | no | no | no |
| `optout_register` | — | RTR „ECG-Liste“ | — | — |
| `personalisation_basis` · `service_mail_basis` | consent · marketing | consent · marketing | consent · marketing | consent · marketing |
| `dpia_for_profiles` | yes (DSK list no. 11) | yes | yes | yes |
| `languages` | de, en | de, en | de, fr, it, en | country language, en |
| `request_deadline_days` | 30 | 30 | 30 | 30 |

Soft opt-in stays off until the lawyer confirms the conditions of § 7(3) UWG and § 174(4) TKG 2021; Poland never gets it. Another country goes live through a reviewed policy version plus attested texts in its languages. A new version starts as `draft`, becomes `active` or `inactive` only once a reviewer other than its creator has reviewed it, and turns the version it replaces `superseded`. Both acts happen on the ops screen `/policies` (`create_version`, then `review` by another `operator_admin`; [`04-api.md`](./04-api.md) section 8).

### 4.8 Evidence import [P2]

1. After the agreement (TRU-062), `customers.import.run` passes every Shopify consent through `applyConsent` (source `import`, with Shopify's time, level and `sourceLocation`).
2. Each subscriber gets an evidence class: `doi_proven` (`CONFIRMED_OPT_IN` with a consent time), `single`, `unknown`, stored in `customers.email_consent_evidence` and read by gate 4; a double opt-in confirmed through our own link clears it.
3. `/trust/texts` shows counts per class and country. The owner records the text the shop's forms showed (`shopify_form`) and attests `evidence_import`. Step O1 of the outreach wizard prefills the texts from the storefront scan and asks for them ([`20-onboarding.md`](./20-onboarding.md) 4.11).
4. Until then every imported subscriber fails gate 4.
5. [P3] An export from the merchant's e-mail tool (address, opt-in time, confirmation time, IP, form) upgrades matching persons to `doi_proven` under a further attestation.

### 4.9 Objections and personalisation

`trust.recordObjection({ customerId, kind })`: `marketing` applies `unsubscribed` with suppression `objection`; `profiling` sets `customers.profiling_objected_at`, has 14 and 11 delete the AI and need profiles, stops 14's derived facts (CUS-063), and emits `trust.consent.changed` with `change: objection`. `trust.mayPersonalise({ customerId, use })`, `use` ∈ `advice` (11), `profile` (14), `measure`: false when erased, objected, unsubscribed or suppressed; true when subscribed under a text with `personalisation`; otherwise as `personalisation_basis` says.

### 4.10 Data requests

| Source | Kinds | Identity | Processing |
| --- | --- | --- | --- |
| `customers/data_request` | access | Shopify | Export built at once; merchant notified to hand it over |
| `customers/redact` | erasure | Shopify | `erasePerson` at once |
| `customers/delete` | erasure | Shopify | `erasePerson` after the merge check of CUS-010 found no merge ([`14-customers.md`](./14-customers.md)) |
| Page `/d/` | access, erasure, objections | Link mailed to the address | Per `trust.requests.mode` |
| Member, `/trust/requests` or customer page | all, also rectification | Member confirms the identity check | The member acts |

`customers/data_request` exports the orders with the payload's Shopify id and the ids in `orders_requested`, also when no `customers` row matched.

Default: `trust.requests.mode` is `automatic`, under the agreement's standing instruction; `review` holds page requests for a member's click within the deadline. Rectification happens in Shopify or on the customer; transcripts are records and are not rewritten.

1. Every mail carries `/d/<token>` (ref: its `outbound_messages` row). `/d` without a token takes an address and mails `data_request_notice` with a link; the answer is always „Falls wir Daten zu dieser Adresse haben, erhalten Sie eine E-Mail.“
2. `GET` shows the options; `POST` creates the request. Access: `trust.export.build` writes JSON Lines with a readable HTML index in the person's language and the file `schema.json` (the export schema of `packages/contracts/export/` with its `schema_version`, [`31-docs.md`](./31-docs.md)); `data_request_notice` links to it (ref: the `dsr_requests` row), 7 days, 3 downloads.
3. Erasure needs a second confirmation on the page and finishes within one hour.

Unsubscribe: `GET /u/<token>` (ref: its `outbound_messages` row) shows the shop and one button; the page `POST` or the one-click `POST` (RFC 8058) applies `unsubscribed` at once, during offboarding too. No mail confirms it. A token whose message no longer exists shows the unsubscribed page, because that person is already suppressed or gone.

### 4.11 Erasure

`trust.erasePerson({ customerId | emailHash | shopifyCustomerId, orderIds?, trigger, requestId })`:

1. Resolve the person: customer row, identities, Shopify id, address hashes, linked visitors. For `customers/redact` pass the payload's `customer.id`, the hash of `customer.email` and `orders_to_redact`; for `customers/delete` the Shopify id. The person is the union of what any of them finds. Without a `customers` row the erasure still runs every module's `erasePersonData` for the Shopify id and the order ids: [`14-customers.md`](./14-customers.md) anonymises every `orders` row whose `shopify_customer_id` matches or whose `shopify_order_id` is in `orderIds`, and [`18-proof.md`](./18-proof.md) nulls the visitor and conversation links of their attributions.
2. In one transaction, cancel the person's pending outbox rows and queued messages, then run every erasure-plan entry (`<module>.erasePersonData(tx, person)`, treatment `delete`, `anonymise` or `retain` with reason; the target-state rows an entry queues, such as the empty tag set, are delivered) and delete ledger, requests and customer. The same transaction writes suppression `erasure` and tombstone, neither for trigger `retention` (4.12), and the journal row, and emits `trust.person.erased`.
3. After commit: delete objects, call `forgetRecipient` per provider, and [P3] queue Shopify's consent off, then `customerRequestDataErasure` (TRU-051).
4. Close the request. A failure retries with backoff and alerts after 24 hours (`trust.erasure_failing`, warning).

`trust.isErased(tx, { shopifyCustomerId?, email? })` holds when a tombstone of the shop has that Shopify customer id or shares a hash with the address, or an unlifted suppression with reason `erasure` holds the address's hash; suppressions of other reasons do not count. It hashes the address under every key id present, as `isSuppressed` does (4.6). Every path that would create or link a person asks it first (CUS-054, TRU-050).

Retained: `ai_calls` counts without conversation and without a `subject_id` that names the person or one of their deleted rows, billing usage (`billing.erasePersonData` nulls `usage_events.visitor_id` and keeps the counts), audit entries with ids only, the `dsr_requests` row with the hash, and the person's `exports` rows without `subject_id` and `storage_path` (status `expired`; the files are deleted after commit). A tombstone is deleted 30 days after Shopify confirmed its erasure, else at purge. [P3] A `customers/redact` or `customers/delete` for a Shopify id whose tombstone is `requested` sets `shopify_state = 'confirmed'` and `shopify_confirmed_at = now()` and erases nothing further. A tombstone `requested` for more than 10 days raises `trust.shopify_erasure_unconfirmed` (warning, audience `shop`, so a Trust attention item; checked by `trust.deadlines.check`).

### 4.12 Retention classes

| Class | Tables (owner) | Anchor | Default | Merchant range |
| --- | --- | --- | --- | --- |
| `conversation` | visitors, conversations and their analysis tables (11) | last activity | 180 days | 30–730, 0 |
| `contact` | customers without order, Shopify id, consent or open request (14) | last activity | 12 months | 3–36, 0 |
| `consent_evidence` | `consent_events`, `doi_requests`, the `doi_confirm` rows of `outbound_messages` | end of the consent | 36 months | 12–120, 0 |
| `outreach_work` | desk items, drafts, outbound messages with bodies, campaign recipients (16, 17) | final state or send | 12 months | 6–36, 0 |
| `outreach_history` | signals, discount codes, holdout assignments (16) | creation or end | 24 months | 12–60, 0 |
| `metering` | `ai_calls`, `ai_budgets` (11) | creation | 24 months | fixed |
| `dsr` | `dsr_requests`, person-export rows | closing | 36 months | fixed |
| `raw_payload` | payloads in `webhook_inbox` (10) | processing | 7 days | fixed |
| `mirror` | tables that mirror Shopify: the catalog (13); customers, orders, order lines and refunds with their facts and profiles (14); rows follow Shopify (delete webhooks, reconcile) and erasure, and go with the purge | Shopify's state | — | — |
| `fixed` | tables whose owner chapter states a window, written `fixed: <window>`, e.g. the measurement tables of [`18-proof.md`](./18-proof.md) section 5 (`attribution_tokens` 67 days after the last anchor, `attributions` and `storefront_daily` 25 months, `experiment_assignments` 30 days after the conclusion); `fixed: until purge` for rows that live as long as the shop's data, `fixed: kept` for platform rows that no purge deletes | as stated | as stated | fixed |

A window stated in months is stored in days (`retention_policies.window_days`) as months × 365 / 12, rounded up (3 → 92, 6 → 183, 12 → 365, 24 → 730, 36 → 1,095, 60 → 1,825, 120 → 3,650); screens show months. A `contact` deletion runs `trust.erasePerson` with trigger `retention`, which writes neither suppression nor tombstone. Before the run deletes `outbound_messages` rows of the classes `consent_evidence` and `outreach_work`, it appends their provider message ids to `platform/mail-forget/<month>/<shop_id>.jsonl`; on the first night of a month it calls `mail.forgetShop` with the previous month's ids and treats `done` and `manual` as the purge does (4.14), with one alert per provider and month. Suppressions, attestations, texts and agreements stay until purge. `trust.retention.run` runs nightly per shop, batch by batch, one step per class. The platform tables and the audit tables are deleted by the platform job `platform.retention.run` (TRU-070), the audit tables only through `audit_purge` ([`01-foundation.md`](./01-foundation.md) section 6).

### 4.13 Trust journal and replay

1. `applyConsent` (to `unsubscribed`), `recordObjection`, `suppress` and `erasePerson` insert a `trust_journal` row in their transaction; `purgeShop` writes its entry to storage before deleting.
2. `trust.journal.export` (every minute) writes unexported rows as one JSON Lines object to `platform/trust-journal/<date>/` in both storage locations, then deletes them.
3. The restore runbook ([`40-infrastructure.md`](./40-infrastructure.md)) runs `trust.journal.replay` with the restore point before traffic resumes. Entries are re-applied in order with their original times; replay is idempotent.
4. Objects hold ids, hashes, states and times, no addresses, and are kept for the backup horizon plus 30 days.

When the database is down, the edge writes a verified unsubscribe to `platform/trust-journal/inbound/`; `trust.journal.replay` applies those every 5 minutes.

### 4.14 Offboarding and purge

| Day | What happens |
| --- | --- |
| 0 | Uninstall ([`10-shopify-app.md`](./10-shopify-app.md) SHP-052). `shop.offboard`: sends and jobs stop, state `offboarding`, data read-only, full export, `export_ready` to the owners. Unsubscribe and data-request links keep working. |
| 2 | `shop/redact` creates the purge order (`shops.purge_due_at` = uninstall + 28 days); without it, chapter 10 creates it after 72 hours. |
| 0–28 | The export link lasts 7 days and is renewable to stored owner addresses (AUT-041). |
| 28 | `shop.purge` re-checks for a newer installation, then calls `trust.purgeShop`. |

The purge deletes per purge plan (`<module>.purgeShopData`), the objects under `shops/<shop_id>/`, provider tenant, domain and zone records (a delegated zone is parked, [`17-messaging.md`](./17-messaging.md) section 8), and the data key last. Before the shop's `outbound_messages` rows go, it writes their provider message ids per provider to `platform/mail-forget/<shop_id>/<provider>.json`, outside `shops/<shop_id>/`, and calls `mail.forgetShop(shopId, providerMessageIds)` on every provider that carried the shop's mail ([`17-messaging.md`](./17-messaging.md) 4.2); a `done` deletes the file. A provider without a deletion API answers `manual`, which raises one `trust.erasure_failing` (critical) per provider and purge under the internal shop, naming the shop, the provider, the message count and the file. It is due 30 days after the uninstall; the operator settles it with the provider under the runbook `data-request-overdue` and closes it only with the provider's written confirmation (`confirm_provider_deletion` on the ops console's `/health`, [`19-admin-app.md`](./19-admin-app.md) 7.5), which deletes the file. No address is kept for the task (O44 b). The shop row keeps only id, organization, status `purged`, its not-null flags, a domain hash (`domain_hash`, SHA-256 of the lower-case `myshopify_domain`) and `purged_at`, and the trial record of [`22-billing.md`](./22-billing.md) remains; the purge of an organization's last shop clears the organization's name and keeps its row. `shop.purged` is emitted. Default grace period: 28 days, because Shopify's API terms require deletion within 30 days of uninstall and 2 days absorb a failed run. A reinstall before day 28 cancels the order (clears `purge_due_at`) and revokes the export link; data return as they were, with sends off until the owner resumes them. The consent evidence is part of the full export and, on every plan, downloadable alone: per person as PDF, per shop as ZIP (PRD-043). A Data Act switch ([`41-privacy-security.md`](./41-privacy-security.md) 4.17) ends by withdrawal or by an uninstall, which starts this timeline at day 0.

### 4.15 Attestations

| Kind | Who | Covers | Phase |
| --- | --- | --- | --- |
| `processing_agreement` | owner, or admin with the authority confirmation | Agreement version, pooling clause | P1 |
| `terms` | owner, or admin with the authority confirmation | Terms version and language (`/agb`, `/en/terms`; [`31-docs.md`](./31-docs.md) 4.13) | P1 |
| `consent_text` | owner, admin | One text version | P1 |
| `privacy_notice` | owner, admin | Privacy-policy block added to the shop's policy; the block's first sentence is the fixed marker `privacy_block.marker` (section 7), the same in every block version of a language, by which the checks of [`20-onboarding.md`](./20-onboarding.md) 4.8 find it | P1 |
| `ai_literacy` | each staff user | Material version | P1 |
| `evidence_import` · `outreach_master` · `dpia` | owner | Section 4.8 · 16 · impact assessment | P2 |
| `email_tool_klaviyo` · `soft_opt_in` | owner | 16 · per country | P3 |
| `autopilot_policy` | owner | 16 | P4 |

A new text version, a passed `valid_until` or a revocation ends the coverage; `trust.deadlines.check` warns 14 days ahead. For a new version of a contract document it also sends the 30-day notice of TRU-063 from the version's `meta.json` (`announced_on`, `summary`; [`31-docs.md`](./31-docs.md) 4.13). Until `effective_on` the agreement page takes an objection to a new agreement version or sub-processor change (TRU-071): it is recorded on the shop's current `processing_agreements` row, raises `trust.agreement_objected` for the operators, and the page then offers „Anbieterwechsel ankündigen“ / "Announce a switch" of [`41-privacy-security.md`](./41-privacy-security.md) 4.17 with a transition end no later than the day before `effective_on`. One acceptance, on screen 1.3 of [`20-onboarding.md`](./20-onboarding.md) or with `accept` on the agreement page, takes the current terms and the current agreement: it writes the `terms` and `processing_agreement` attestations and the `processing_agreements` row in one transaction, audited as `trust.terms.accepted` and `trust.agreement.accepted`; a newer terms version alone is accepted the same way. A lawyer's answer that changes platform behaviour becomes a policy version with `lawyer_ref`, not an attestation.

### 4.16 AI disclosure and legal-centre documents

- The widget shows the notice at each conversation start, the label and `data-ai-generated` (WGT-027); answers carry `aiGenerated` (11). `/trust/ai` shows the texts read-only.
- A mail with `ai_generated` carries the machine-readable marker of 17 and no visible label: a member approves every mail, and the brief places approved marketing mail outside Art. 50(4).

Documents are rendered by Gotenberg from the shop's configuration, versioned, in German and English; a configuration change creates a new version:

| Document | Content |
| --- | --- |
| Processing agreement | Art. 28 terms, standing instruction for requests, pooling clause as opt-in ([`18-proof.md`](./18-proof.md)), AI Act roles |
| Sub-processor list | Full chain with purpose and region, public on the website ([`30-site.md`](./30-site.md)) |
| Privacy-policy block | Per active module: advisor, AI notice, profiling and objection right, mail, the widget's storage keys |
| Art. 30(2) record · impact-assessment template | Processor record; pre-filled assessment for the advisor with profiles |

The website's `/avv` and `/en/dpa` show the generic agreement: the same template rendered without a shop by the pure `renderAgreement(version, locale)` (`packages/core/trust`), with the annexes from the register and the measures file of [`41`](./41-privacy-security.md), so the published text and the accepted text cannot drift ([`30-site.md`](./30-site.md)).

**PoC reference:** `docs/CONSENT_FLOW.md`, `docs/DATA_RETENTION.md`, `docs/ANWALTSDOSSIER.md`, `docs/frontend/CONSENT_CONTRACT.md`, `src/lib/consent-core.mjs`, `src/lib/retention-options.mjs`, `src/lib/customer-erasure-core.mjs`, `src/lib/customer-erasure.ts`.

## 5. Data

pii class in brackets where it is not `none`; `_enc` columns are encrypted with the shop's data key. Exact shapes: [`03-data-model.md`](./03-data-model.md).

| Table | Columns | Keys, retention |
| --- | --- | --- |
| `consent_events` | `shop_id`, `id`, `customer_id` [identifier], `occurred_at`, `recorded_at`, `from_state`, `to_state`, `level`, `source`, `outcome`, `consent_text_id`, `doi_request_id`, `attestation_id`, `actor_kind`, `actor_id`, `reason_code`, `ip_enc` [identifier], `evidence` jsonb [behaviour] | Index `(shop_id, customer_id, occurred_at)`; insert-only; `consent_evidence` |
| `consent_texts` | `shop_id`, `id`, `surface`, `country`, `language`, `version`, `default_key`, `parts` jsonb (label, footer, decline label, links), `purposes` text[], `content_hash`, `status` (`draft`, `attested`, `retired`), `retire_at` | Unique `(shop_id, surface, country, language, version)`; until purge |
| `doi_requests` | `shop_id`, `id`, `customer_id`, `conversation_id`, `email_hash`, `consent_text_id`, `surface`, `locale`, `requested_at`, `request_ip_enc` [identifier], `outbound_message_id`, `status` (`queued`, `sent`, `confirmed`, `expired`, `superseded`, `cancelled`, `failed`), `expires_at`, `token_hash`, `confirmed_at`, `confirm_ip_enc` [identifier] | Index `(shop_id, email_hash, status)`; `consent_evidence` |
| `suppressions` | `shop_id`, `id`, `email_hash`, `key_id`, `reason`, `scope`, `source`, `created_at`, `expires_at`, `lifted_at`, `lifted_by`, `lift_reason` | One unlifted row per `(shop_id, email_hash, reason)`; until purge; lifted rows 30 days |
| `jurisdiction_policies` (platform) | `country`, `version`, `status`, `rules` jsonb, `legal_refs`, `lawyer_ref`, `reviewed_by`, `reviewed_at` | One active row per country; never deleted |
| `dsr_requests` | `shop_id`, `id`, `kind` (`access`, `erasure`, `rectification`, `restriction`, `objection_marketing`, `objection_profiling`; `restriction` under Art. 18 suppresses marketing, holds profiling, keeps the data and excludes it from every model input until lifted), `source` (`shopify`, `page`, `member`), `customer_id`, `email_hash`, `shopify_customer_id`, `received_at`, `due_at`, `status` (`open`, `waiting`, `done`, `rejected`, `failed`), `identity_check`, `export_id`, `note` [content], `closed_at` | Index `(shop_id, status, due_at)`; `dsr` |
| `erasure_tombstones` | `shop_id`, `id`, `email_hashes` bytea[] (32-byte hashes), `key_id`, `shopify_customer_id`, `erased_at`, `trigger`, `shopify_state` (`not_requested`, `requested`, `confirmed`) [P3], `shopify_confirmed_at` [P3] | Unique `(shop_id, shopify_customer_id)`; section 4.11 |
| `retention_policies` | `shop_id`, `class`, `window_days`, `previous_days`, `effective_from`, `updated_by` | Unique `(shop_id, class)`; no row means the default |
| `retention_runs` | `shop_id`, `id`, `started_at`, `finished_at`, `outcome`, `counts` jsonb, `errors` jsonb | 24 months |
| `exports` | `shop_id`, `id`, `kind` (`shop`, `person`, `evidence_person`, `evidence_shop`), `subject_id`, `status`, `storage_path`, `bytes`, `sha256`, `expires_at`, `downloads` | Files 7 days; rows `dsr` |
| `processing_agreements` | `shop_id`, `id`, `version`, `language`, `subprocessor_version`, `pooling_clause` (bool), `attestation_id`, `document_path`, `accepted_at`, `objected_at`, `superseded_at` | Until purge |
| `attestations` | `shop_id`, `id`, `kind`, `subject_type`, `subject_id`, `country`, `language`, `text_key`, `text_version`, `text_hash`, `text_snapshot`, `membership_id` [identifier], `attested_name` [contact], `role`, `authority_confirmed`, `attested_at`, `valid_until`, `revoked_at`, `revoked_by` (membership), `revoke_reason` | Insert-only except revocation; until purge |
| `trust_journal` (new) | `shop_id`, `id`, `kind` (`erasure`, `withdrawal`, `objection`, `suppression`), `subject` jsonb (ids, hashes, state), `occurred_at` | Deleted once exported |

Columns on `customers` ([`14-customers.md`](./14-customers.md)), written only by Trust: `email_consent_state` (default `not_subscribed`), `email_consent_level`, `email_consent_at`, `email_consent_source`, `email_consent_text_id`, `email_consent_synced_at`, `email_consent_evidence` (4.8), `consent_card_asked_at` [P2] (4.4), `profiling_objected_at`.

Runtime roles get INSERT and SELECT on `consent_events` and `attestations`, and on `attestations` UPDATE of `revoked_at`, `revoked_by`, `revoke_reason` and `updated_at` only, for a revocation. Deletes run inside erasure, retention and purge through `db.asPlatform` with a reason.

## 6. Interfaces

**Module functions** (`packages/modules/trust/index.ts`): `applyConsent`, `mergeConsent`, `recordObjection`, `checkGates`, `isSuppressed`, `suppress`, `liftSuppression`, `mayPersonalise`, `consentCardDue`, `isErased(tx, { shopifyCustomerId?, email? })` (4.11), `isCountryServed`, `erasePerson`, `purgeShop`. Each module registers its `erasePersonData`, `purgeShopData` and retention steps; the CI check of TRU-046 reads that registry.

| Route | Purpose |
| --- | --- |
| `GET /v1/widget/consent-texts?surface=&locale=&country=` | `consent_text_id`, `version`, `labels`, `footer`, `links` (`privacy_url`, `imprint_url`); `404 consent_text_missing` |
| `POST /v1/widget/captures` | Route of [`12-widget.md`](./12-widget.md), behaviour of 4.3; `marketing.status`; `409 consent_text_stale`; `403 country_not_served` |
| `POST /v1/widget/consent` [P2] | Card answer `{ consent_text_id, answer: "yes" \| "no" }` |
| `GET`, `POST /c/<token>` · `/u/<token>` · `/d/<token>` · `/d` | Link pages of 4.3 and 4.10; one-click `POST` on `/u/` |
| Merchant app `/trust/*` | Pages of [`19-admin-app.md`](./19-admin-app.md) with its permission keys |

**Jobs:** `trust.dsr.process`, `trust.retention.run` (nightly per shop), `platform.retention.run` (nightly: platform and audit tables, TRU-070), `trust.export.build`, `shop.offboard`, `shop.purge`; new: `trust.doi.expire` (hourly), `trust.journal.export` (every minute), `trust.journal.replay` (every 5 minutes, and on demand with a restore point), `trust.deadlines.check` (daily: request deadlines, attestation expiry, text retirement, agreement notices).

**Events:** emits `trust.consent.changed` (`customer_id`, `change`: `state` or `objection`), `trust.person.erased`, `shop.purged`, and the new `trust.request.received` and `trust.attestation.required`, which feed the notifications `trust.request` and `trust.attestation`. Consumes `shop.uninstalled` and `mail.message.complained`. **Alert codes:** `trust.journal_backlog` (warning: unexported journal rows older than 5 minutes; critical: older than 10 minutes), `trust.retention_step_failed` (warning), `trust.request_overdue` (critical: a data request 3 days before its deadline without an answer), `trust.erasure_failing` (warning: an erasure still failing 24 hours after it started; also a provider's `manual` answer to an erasure, a purge (critical) or the monthly retention batch, 4.12 and 4.14), `trust.shopify_erasure_unconfirmed` [P3] (warning, audience `shop`: an erasure requested at Shopify unconfirmed after 10 days, 4.11), `trust.agreement_objected` (warning, operators: an objection to an announced agreement version or sub-processor change, TRU-071; runbook `legal-version`).

**Settings:** `legal.imprint` (company, legal form, address, representatives, register, VAT id, contact), `legal.imprint_url`, `legal.privacy_url` [P1]; `trust.requests.mode` (`automatic`) [P1]; `trust.consent_card.interval_days` (90; 0 disables) [P2]; `trust.shopify_erasure` (`false`) [P3].

**Audit events** through `platform.audit`, one per member or operator action, readable by owners and admins at `/trust/audit` (AUT-065): `trust.consent.recorded`, `trust.suppression.lifted`, `trust.text.attested`, `trust.attestation.revoked`, `trust.agreement.accepted`, `trust.terms.accepted`, `trust.agreement.objected`, `trust.agreement.objection_withdrawn`, `trust.request.closed`, `trust.person.erased`, `trust.retention.changed`, `trust.export.downloaded`. `trust.policy.changed`, `trust.journal.replayed` and `trust.provider_deletion.confirmed` (4.14) concern no single shop and go to `platform_audit_log`; a one-shop restore [P3] writes the shop's row ([`04-api.md`](./04-api.md) section 19).

**Feature flags and entitlement keys:** none. A legal permission is never a flag (TRU-020), and nothing here is gated by a plan (BIL-010).

**Error codes:** `consent_text_missing`, `consent_text_stale`, `country_not_served`, `agreement_required`, `shop_gone`, `gate_error` and the gate codes of 4.5.

## 7. User interface

Screen frame and permissions: [`19-admin-app.md`](./19-admin-app.md).

- **Checklist** (`/trust`): agreement accepted; texts attested for each active country and language; imprint complete; privacy block added, shown as action needed while the weekly read of [`20-onboarding.md`](./20-onboarding.md) 4.8 misses its marker; AI literacy per member; [P2] evidence import, impact assessment, master approval. A missing item names the gate it keeps closed.
- **Rechtstexte** (`/trust/texts`): surface × country × language with version, state, attestation and the difference to the platform default; „Bestätigen“ / "Confirm", „Beschreibung bearbeiten“ / "Edit description".
- **Datenanfragen** (`/trust/requests`): deadline, kind, source, state; „Export erstellen“, „Löschen“, „Als erledigt markieren“, „Anfrage erfassen“.
- **Aufbewahrung** (`/trust/retention`): one row per class, anchor in an `InfoTip`; a shorter window shows „In 7 Tagen werden {n} Einträge gelöscht.“ / "In 7 days, {n} records will be deleted."
- **Shop-Daten** (`/trust/data`): „Alle Daten exportieren“ / "Export all data" and the timeline of 4.14; „Anbieterwechsel ankündigen“ / "Announce a switch" and „Wechsel zurücknehmen“ / "Withdraw the switch" ([`41-privacy-security.md`](./41-privacy-security.md) 4.17).
- **Customer, tab Einwilligung:** state, level, source, date, text version, ledger timeline; „Nachweis herunterladen (PDF)“ / "Download evidence (PDF)"; „Abmeldung erfassen“ / "Record opt-out" with a reason.

Shopper pages follow `brand.address_form`; the lines show „Sie“.

| Key | German | English |
| --- | --- | --- |
| `text.capture_marketing` (default) | Ja, ich möchte von {shop} per E-Mail persönliche Empfehlungen und Angebote erhalten, abgestimmt auf meine Einkäufe und meine Gespräche mit dem Berater. Dafür darf sich der Berater bei späteren Besuchen an meine Gespräche und Käufe erinnern, und {shop} darf auswerten, welche Empfehlungen ich anklicke und kaufe. Abmelden kann ich mich jederzeit über den Link in jeder E-Mail. | Yes, I want personal recommendations and offers from {shop} by e-mail, based on my purchases and my conversations with the advisor. For this, the advisor may remember my conversations and purchases on later visits, and {shop} may evaluate which recommendations I click and buy. I can unsubscribe at any time through the link in every e-mail. |
| `text.capture_service` (default) | Wir verwenden Ihre Angaben, um Ihre Anfrage zu beantworten. {shop} speichert Ihre Adresse mit der Anfrage und löscht sie spätestens {period} nach Ihrem letzten Kontakt, sofern Sie bis dahin nichts bestellen und keine E-Mails abonnieren. | We use your details to answer your request. {shop} keeps your address with the request and deletes it at the latest {period} after your last contact, unless you order or subscribe to e-mails by then. |
| `confirm.button` · `confirm.done` | Anmeldung bestätigen · Danke, Ihre Anmeldung ist bestätigt. | Confirm sign-up · Thank you, your sign-up is confirmed. |
| `confirm.expired` | Dieser Link ist abgelaufen. Sie können sich im Shop erneut eintragen. | This link has expired. You can sign up again in the shop. |
| `unsubscribe.button` · `unsubscribe.done` | Abmelden · Sie sind abgemeldet und erhalten keine Werbe-E-Mails mehr von {shop}. | Unsubscribe · You are unsubscribed and will receive no more marketing e-mails from {shop}. |
| `data.options` | Meine Daten anfordern · Keine Werbung mehr · Keine persönlichen Empfehlungen mehr · Meine Daten löschen | Request my data · No more marketing · No more personal recommendations · Delete my data |
| `data.erase_confirm` | Wir löschen alle Daten, die {shop} über diesen Dienst zu Ihnen gespeichert hat. Das lässt sich nicht rückgängig machen. Wir behalten nur einen nicht umkehrbaren Vermerk Ihrer Adresse, damit Sie keine Werbung mehr erhalten, und den Nachweis dieser Anfrage. Sicherungskopien laufen nach spätestens 35 Tagen aus. | We delete all data {shop} holds about you in this service. This cannot be undone. We keep only an irreversible note of your address, so that you receive no more marketing, and the record of this request. Backup copies expire after 35 days at the latest. |
| `privacy_block.marker` | Für die Produktberatung in diesem Shop setzen wir {{product_name}} ein, einen KI-gestützten Einkaufsberater von {{company}}. | For product advice in this shop we use {{product_name}}, an AI shopping advisor provided by {{company}}. |
| `shop_gone` | Dieser Shop nutzt den Dienst nicht mehr. Seine Daten sind gelöscht; Sicherungskopien laufen nach spätestens 35 Tagen aus. Sie erhalten keine E-Mails mehr. | This shop no longer uses this service. Its data are deleted; backup copies expire after 35 days at the latest. You will receive no more e-mails. |

## 8. Privacy, security and failure behaviour

- **Fail closed:** suppression check, gate chain, texts, attestations, policies and the agreement refuse when unsure; imports answer `agreement_required`.
- **Fail soft:** retention steps, object deletion after erasure, evidence PDFs and journal export retry and alert; a journal backlog older than 5 minutes alerts the operator (`trust.journal_backlog`, warning; critical after 10 minutes).
- **Database down:** unsubscribes go to the inbound journal (4.13); confirm and data-request pages show the static page.
- **Abuse:** proof-of-work on captures and the caps of TRU-013. `/d` link requests: at most 3 per address hash a day and 10 per IP hash an hour (bucket `link.data_request`, [`21-auth.md`](./21-auth.md) 4.10); no answer reveals whether an address is known.
- **Minimisation:** tokens name rows, never addresses; events and journal carry ids and hashes; deleting the shop key at purge makes encrypted columns in backups unreadable.
- **Operators:** an impersonating operator cannot attest, export or erase (AUT-023).

## 9. Acceptance checks

1. Resolver: a Shopify `subscribed` older than a local unsubscribe ends `stale`; equal times keep `unsubscribed`; a complaint blocks a later capture; an act older than an erasure ends `blocked`.
2. A capture with an outdated `consent_text_id` gets 409; a shop without an attested text gets 404, and the widget shows no checkbox.
3. `pending` appears only after the fake provider accepts; a lost answer leaves the state unchanged.
4. `GET /c/` changes nothing; two `POST`s write one ledger row; after an unsubscribe the older link no longer subscribes.
5. A fourth capture within 7 days sends nothing and answers `pending`; eight days after an unclicked mail the state is `not_subscribed` with no outbox row.
6. Unsubscribed and over the cap gives `consent_withdrawn`, permanent; a database fault gives `gate_error`, and `isSuppressed` true.
7. CI fails on a new table with a `contact` column and no plan entries, and on an environment key shaped like a legal approval (`*_APPROVED`, `*_ALLOW_*`).
8. Erasing twice answers `done` twice and leaves one suppression; a provider's `manual` answer opens a task.
9. Restore drill on staging: after a restore to before an erasure, an unsubscribe and a purge, replay re-applies all three before the first request.
10. Retention: window 0 deletes nothing; `-5` uses the default; a shortened window deletes nothing for 7 days.
11. On day 28 the isolation suite finds no row and no object of the purged shop besides its open `platform/mail-forget/` file; its links answer 410 `shop_gone`. A reinstall on day 10 cancels the purge. The fake provider's `manual` answer to `mail.forgetShop` raises one `trust.erasure_failing` per provider with the shop's message count, and only `confirm_provider_deletion` closes it.
12. `customers/data_request` creates a request due by TRU-040, a notification and an export; the due-date tests of `packages/core/trust` give 28 February for a request of 31 January and 29 March for one of 29 February.
13. Imported `CONFIRMED_OPT_IN` passes gate 4 only after `evidence_import`; `SINGLE_OPT_IN` fails with `doi_proof_missing`.
14. A mandatory text version unattested for 30 days removes the capture control and marks the checklist item.
15. Objection: after a profiling objection the next facts run leaves `lifecycle_stage`, `value_tier` and `next_reorder_on` null and keeps the order aggregates (CUS-063); after a profiling objection, an unsubscribe or a marketing objection the next run queues the empty tag set and clears the five metafields (CUS-061).

## 10. Open points

- **OPEN (owner):** grace period of 28 days. Lawyer: does export before uninstall and during these 28 days meet the Data Act's retrieval period, given Shopify's 30-day deletion rule?
- **OPEN (owner):** consent evidence kept 36 months after the consent ended; hashed suppressions survive erasure and go at purge (lawyer question 6).
- **OPEN (owner):** Shopify single-opt-in subscribers get no marketing and no consent request by mail (question 5); profiles and advisor memory need consent with `personalisation` until question 3 is answered.
- **OPEN (owner):** page requests run automatically under the standing instruction. `trust.shopify_erasure` is off, because the merchant as controller decides what Shopify erases. Sub-processor changes get 30 days' notice. A confirmed subscriber gets a Shopify customer (`customer.ensure`).
- **OPEN (owner):** approved AI mails carry only the machine-readable marker (question 7); CH stays inactive until Swiss law is checked (question 15).
- **OPEN (owner):** whether a staff member's erasure ([`21-auth.md`](./21-auth.md)) replaces `attestations.attested_name`. Default: no; the name stays until purge as evidence of the merchant's legal act, while `memberships.display_name` becomes "Removed user".
- **OPEN (owner):** the operator task that a provider's `manual` answer opens (TRU-049, 4.11 step 3) has no table of its own, and the address is gone once the erasure has committed. Default: a `manual` answer raises `trust.erasure_failing` with the `dsr_requests` id and the provider, and the operator settles it with the provider under the runbook `data-request-overdue`; no address is kept for the task, so a provider that cannot erase by API needs this decision before its adapter is admitted. The purge and the monthly retention batch use the same alert with the provider's message ids, closed only with the provider's written confirmation (4.12, 4.14); the operator closes the alert with `confirm_provider_deletion` on the console's `/health` ([`19-admin-app.md`](./19-admin-app.md) 7.5).
- **Conflict with [`21-auth.md`](./21-auth.md):** "after a leak every row is re-hashed" cannot apply to suppressions, tombstones and the journal, which hold only hashes. Default here: the old `EMAIL_HASH` key stays usable for verifying them (4.6).
- **To verify at build time:** whether writing `PENDING` to Shopify starts Shopify's own confirmation mail (never written here); whether `shop/redact` still arrives after a reinstall within 48 hours; what `sourceLocation` contains; how the RTR „ECG-Liste“ can be checked; each mail provider's forget function; the backup horizon of chapter 40.
