# 41 — Privacy, security and compliance framework

> **Owner of:** roles; data inventory and flows; the EU-only statement; the sub-processor register; the agreement's outline; technical and organisational measures; `pii:` classes; privacy rules for code; incidents; impact assessments; the AI Act mapping and the mail AI marker; the legal frame of device storage, mail marketing, accessibility and the Data Act; the security programme; launch-gate checklists; legal clearances; questions for the lawyer.
> **Not here:** consent, gates, data-subject requests, erasure, retention classes, purge, the trust journal and the rendering of legal documents ([`15-trust.md`](./15-trust.md)); keys, tokens, the audit-log mechanism and web security ([`21-auth.md`](./21-auth.md)); the widget's storage table ([`12-widget.md`](./12-widget.md)); the advisor's prompt fields ([`11-advisor.md`](./11-advisor.md)); servers, networks, backups and log storage ([`40-infrastructure.md`](./40-infrastructure.md)); test layers ([`42-quality.md`](./42-quality.md)).

This chapter states engineering requirements. It is not legal advice. Legal facts come from [`research/eu-legal-requirements.md`](./research/eu-legal-requirements.md) (16 December 2026); vendor facts from the other briefs. A position marked "assessed" waits for the lawyer (O6); until then the build uses the defaults of section 10.

## 1. Purpose and scope

Every personal column is classified, every outbound host is a registered sub-processor, every control has a check and every launch gate a checklist. [`15-trust.md`](./15-trust.md) implements the mechanics for people.

| Capability | Phase |
| --- | --- |
| `pii:` classes and checks, redaction tests, register and egress check, isolation beyond the database, separated environments, dependency and patch policy | P0 |
| Inventory, statement, region assertion, agreement, Art. 30 records, read records, incidents, impact assessments, AI literacy, `security.txt`, clearances, first-pilot checklist | P1 |
| AI marker in mails; Shopify's level-2 controls; checklist for the outreach pilot | P2 |
| Merchant-instructed transfers (Klaviyo); penetration test; checklist for the public listing | P3 |
| Marking of generated images; further countries | P4 |

## 2. Concepts

| Term | Meaning |
| --- | --- |
| Sub-processor | A company that processes personal data for us while we act as processor, together with its own sub-processors (the chain). |
| Register | `packages/platform/compliance/subprocessors.json`: one versioned entry per external service, with role, locations, data classes and agreement (section 4.5). |
| `pii:` class | The class of a column — `none`, `identifier`, `contact`, `content`, `behaviour`, `sensitive` — which fixes its handling (section 4.2). |
| Data class | A group of personal data with one purpose and one legal basis: a row of the inventory (section 4.3). |
| Egress host | A host name a process may connect to. Each maps to one register entry. |
| Incident · breach | An event that may have compromised the confidentiality, integrity or availability of personal data · an incident where that is confirmed. |
| Legal clearance | A recorded lawyer's answer that changes platform-wide behaviour (`legal_clearances`). Per-country answers are policy versions ([`15-trust.md`](./15-trust.md)). |
| Launch gate | First pilot (P1 live with real shoppers), outreach pilot (P2 live), public listing (P3). |

## 3. Requirements

### 3.1 Roles, agreement, records

- **SEC-001** [P1] A shop's personal data must be processed only on the merchant's documented instructions, with no own purpose except pooled figures (SEC-051), because own use makes the platform a controller.
- **SEC-002** [P1] The data-processing agreement must contain the clauses and annexes of section 4.6, with Annexes 1 to 4 generated per shop from its configuration.
- **SEC-003** [P1] The processor record of Art. 30(2) must be generated per shop from active modules, settings and the register, never written by hand.
- **SEC-004** [P1] The platform's own controller record (Art. 30(1)) must cover every row of section 4.1's controller table and live as a versioned file in `docs/compliance/`.

### 3.2 Classification and inventory

- **SEC-005** [P0] Every column must carry exactly one `pii:` class of section 4.2, and the migration check must fail on a missing or unknown class.
- **SEC-006** [P0] The migration check must fail on `pii:sensitive`, because no feature may store special-category data as a field.
- **SEC-007** [P1] `packages/db/inventory.ts` must map every table with a personal column to a data class of section 4.3, with CI failing on a gap; Annex 1 is generated from it and takes each table's window from its retention class in [`03-data-model.md`](./03-data-model.md), never from a row of section 4.3.
- **SEC-008** [P1] Contact data of shoppers and customers must be stored only encrypted with the shop's data key, `handovers.contact_*` included, with keyed hashes for lookup.
- **SEC-009** [P1] An object holding personal data (exports, evidence files, uploads) must be encrypted with the shop's data key before upload, so deleting the key at purge makes every copy unreadable.

### 3.3 EU-only and sub-processors

- **SEC-010** [P0] No process may send personal data to a host without an `active` register entry, and CI must fail when an egress host in code or configuration has none.
- **SEC-011** [P0] A register entry and an architecture decision record must be merged in the pull request that introduces a service, before any data flows to it.
- **SEC-012** [P1] The daily job `platform.region.assert` must compare the location of every server, volume, bucket, AI route and mail route with the register and raise `platform.region_violation` on a mismatch, and also when a chain member lists a location outside the EU/EFTA that is not a named exception of section 4.4.
- **SEC-013** [P1] Every public claim about data location must be the statement of section 4.4, with its exceptions and no others.
- **SEC-014** [P1] An AI route must carry no shopper data before the register records zero retention and disabled training for that route's endpoint, confirmed by the provider in writing, because section 4.4 promises both; in production `packages/ai` refuses at start-up any route whose endpoint has no such record ([`11-advisor.md`](./11-advisor.md) 4.1). A route to our own servers (`embed-local`) needs none.
- **SEC-015** [P1] A new direct sub-processor must get TRU-063's 30-day notice and a new register version; a chain change must be announced within 3 working days of the sub-processor's notice.
- **SEC-016** [P3] A connector that sends personal data to a service outside the register must stay off until an owner attests that service as the merchant's own processor, naming its country.

### 3.4 Measures and isolation

- **SEC-017** [P0] Every network leg that carries personal data must be encrypted, database, replication, backup and load-balancer-to-application traffic included, because Hetzner's private networks do not encrypt.
- **SEC-018** [P0] Database storage, WAL archives and backups must be encrypted at rest with keys held neither on the encrypted disk nor in the backup bucket.
- **SEC-019** [P0] Every carrier of tenant data outside PostgreSQL must follow the checklist of section 4.8, and the isolation suite must cover caches, object keys, queue payloads and rate-limit keys.
- **SEC-020** [P0] Production personal data must exist only in production; staging, development, CI, fixtures, tickets, pull requests and coding-agent prompts must hold synthetic data only.
- **SEC-021** [P1] Every read of one person's stored data by a member, operator or signed-in shopper must write `data.personal.read`, at most one per actor, subject and hour.
- **SEC-022** [P1] HTTP access logs must carry `request_id`, `shop_id`, route id, `auth_method`, `kid`, `actor_kind`, `actor_id` and `ip_hash`, and must be kept 90 days.
- **SEC-023** [P1] The monthly restore drill and the quarterly review of operator access must each leave a `platform_audit_log` row with result, so an auditor can see them.

### 3.5 Privacy by design in code

- **SEC-024** [P0] No log, metric, trace or error report may hold a `contact`, `content` or `sensitive` value, Shopify customer id, order name or IP address; a redaction test covers each sink.
- **SEC-025** [P0] Error reports must be scrubbed inside the SDK hook for e-mail patterns, Shopify search phrases such as `email:"…"`, bearer tokens and link-token path segments before leaving the process.
- **SEC-026** [P0] Labels of application metrics must be limited to shop id, role, module, route id, call site, queue, outcome code, release ring and release version; host and database exporters may add instance and location ([`40-infrastructure.md`](./40-infrastructure.md)).
- **SEC-027** [P1] A model input must contain only the classes section 4.9 allows for its call site, proved by one fixture test per call site.
- **SEC-028** [P1] No need key, structured field, profile summary or analysis label may name a special category of Art. 9 GDPR; the pack check and the profile check must reject one.
- **SEC-029** [P1] The widget, the merchant app and every mail must load no third-party script, font, pixel or tracker other than Shopify's own; the website may run only self-hosted, cookieless Umami.
- **SEC-030** [P1] Product analytics must be counts our servers write into our tables; no device identifier may be read or stored for measurement without the shop's consent signal (WGT-045).

### 3.6 Data-subject rights and incidents

- **SEC-031** [P1] Every right of section 4.10 must have a path the merchant can run without support, finishing inside the deadline stated there.
- **SEC-032** [P1] A suspected incident must become a `security_incidents` row within 1 hour of a person seeing its signal.
- **SEC-033** [P1] `pnpm ops:incident-scope` must list, for a time window and any of credential type, key id, route, actor or shop, every affected shop with persons and data classes touched.
- **SEC-034** [P1] Owners and admins of an affected shop must receive the notice of section 7 by mail and in the app within 24 hours of confirming the shop as affected.
- **SEC-035** [P1] A notice must give the Art. 33(3) GDPR content known so far, without waiting for the investigation's end, and be updated at least every 72 hours until closed.
- **SEC-036** [P1] Every incident, including one judged not notifiable, must stay in the register with facts, effects, measures and decision for 5 years.

### 3.7 Impact assessment, profiling, AI Act

- **SEC-037** [P1] The legal centre must offer the pre-filled impact assessment of section 4.12 per shop and language, rendered by [`15-trust.md`](./15-trust.md).
- **SEC-038** [P1] Our own assessment (section 4.12) must be reviewed before each launch gate and whenever a model role, data class or play kind is added.
- **SEC-039** [P1] The product must take no solely automated decision with legal or similarly significant effect on a person, and must compute no price for an individual person.
- **SEC-040** [P1] Every transactional mail whose template renders model text, and from P2 every mail drafted by a model, edited or not, must carry the marker of section 4.13 in its header and HTML part, the header signed by DKIM.
- **SEC-041** [P1] The AI-literacy material of section 4.13 must exist in German and English before the first staff user approves, attests or publishes (TRU-067).
- **SEC-042** [P4] A generated image must carry signed provenance metadata, an imperceptible watermark and a visible label.

### 3.8 Security programme

- **SEC-043** [P0] A new library must be pinned exactly, at least 7 days old unless a security fix, under an allowed licence, and without telemetry or with it switched off.
- **SEC-044** [P0] CI must block a merge on a critical or high finding of OSV-Scanner or Grype that has a fix.
- **SEC-045** [P0] A vulnerability in production must be fixed or mitigated within 72 hours when critical or exploited, 7 days when high, 30 days when medium.
- **SEC-046** [P1] `/.well-known/security.txt` must be served on `www.{{domain}}` and `api.{{domain}}` with contact `security@{{domain}}`, an expiry date and the policy URL.
- **SEC-047** [P1] The injection set of ADV-066 must include exfiltration cases (another person's data, another shop's data, links, encoded secrets), and a bypass must block the release.
- **SEC-048** [P3] An external penetration test of the scope of section 4.18 must be completed, and every finding rated medium or higher fixed and retested, before the listing becomes public.

### 3.9 Gates and clearances

- **SEC-049** [P1] A launch gate must not open before every line of its checklist in section 4.19 is ticked with evidence in the pull request that opens it.
- **SEC-050** [P1] Until a question of section 10 is answered, the build must use its stated default and must not anticipate a more permissive answer.
- **SEC-051** [P1] A lawyer's platform-wide answer must be a `legal_clearances` row; `proof.pooling` must refuse to turn on without a `cleared` row for `pooling.anonymisation`.
- **SEC-052** [P1] A shop must be able to switch provider as 4.17 states, without support: the owner announces a switch with a transition end at most 30 days ahead and may withdraw it before that day; until then every function runs on the current plan; from the transition end the subscription is cancelled without charge and the shop is read-only, with free and unlimited exports, for at least 30 days.

## 4. Behaviour in detail

### 4.1 Roles

| Processing | Merchant | Platform (`{{company}}`) | Others |
| --- | --- | --- | --- |
| Advice, customers, consent, outreach and proof for a shop | Controller | Processor under the agreement | Register entries: sub-processors |
| The shop's Shopify data | Controller | Reads and writes through the app's access | Shopify: the merchant's own processor |
| Connector the merchant switches on (Klaviyo, P3) | Controller | Transmits on instruction | The tool: the merchant's processor |
| Advisor and writer under the AI Act | Deployer | Provider of the AI system | Mistral: provider of the general-purpose model |

The platform is controller, with its own privacy notice and Art. 30(1) record, for: website visitors; website requests; staff accounts, memberships and sign-in; operators; billing state; support correspondence; security logs, audit and abuse control. Assessed bases: Art. 6(1)(b) for accounts and billing, 6(1)(f) for security and the website. Pooled figures would be own use; the lawyer decides that role first (L13). Website requests (the demo and contact forms of [`30`](./30-site.md)) are a record of their own: name, address, message and shop details; Art. 6(1)(b) for steps before a contract, 6(1)(f) for other questions; deleted 12 months after the last activity (WEB-035).

### 4.2 `pii:` classes

| Class | Holds | Storage | Logs, metrics, errors | Model input |
| --- | --- | --- | --- | --- |
| `none` | No personal data: catalog, settings, counts | Plain | Allowed | Allowed |
| `identifier` | Our uuids, keyed hashes (`email_hash`, `ip_hash`, `search_token_hashes`), Shopify customer ids, order names, encrypted IPs of consent evidence | Hashes keyed per purpose ([`21`](./21-auth.md)) | Our uuids and `ip_hash` only | Never (ADV-059) |
| `contact` | Names and e-mail addresses | Shoppers' and customers': encrypted (SEC-008); staff's: plain behind access control | Never | Never, except the first name through `recall_customer_context` ([`11`](./11-advisor.md) 4.9) |
| `content` | Text people wrote, or a model wrote about them: messages, mail bodies, notes, summaries | Plain, behind row-level security on encrypted disks | Never | Only the fields the call site's owner allows (4.9) |
| `behaviour` | Events, outcomes, need keys, facts, order lines | Plain | Counts without a subject id | Need keys and aggregates as allowed |
| `sensitive` | Art. 9 or 10 data as a field | Forbidden (SEC-006) | — | — |

Free text may hold special-category data a shopper volunteers; it stays `content` and is never extracted (SEC-028).

### 4.3 Data inventory

Legal bases are those the merchant relies on, as assessed (Art. 6(1) GDPR). Access uses the roles O A E V and, for personal data, operators only inside a support view with the owner's grant (AUT-022). Retention classes: [`15-trust.md`](./15-trust.md) 4.12; each table's class and window: [`03-data-model.md`](./03-data-model.md), which the cells below follow.

| Data class | Source | Purpose · basis | Tables | Access | Retention | Leaves the EU/EFTA |
| --- | --- | --- | --- | --- | --- | --- |
| Visit and conversation | Widget, from the first interaction | Requested advice · (f) (L1) | `visitors`, `conversations`, `messages`, `need_profiles`, `recommendations`, `conversation_analyses`, `conversation_feedback` | O A E V | `conversation` | No |
| Typed contact | Capture, summary, hand-over forms | Reply, hand-over, double opt-in · (b) | `customers` (encrypted), `handovers`, `doi_requests` | O A E | `customers` mirror, leads `contact`; `handovers` `conversation`; `doi_requests` `consent_evidence` | No; mails reach the recipient's mailbox |
| Customer identity | Shopify, capture, storefront sign-in | Know the customer, X-ray · (f) (L2) | `customers`, `customer_identities`, `identity_link_codes`, `merge_candidates` | O A E V; contact O A E | `customers` mirror, leads `contact`; `customer_identities` `conversation`; `identity_link_codes` 30 days; `merge_candidates` 24 months after the decision, a kept-apart row while both customers exist | No; writes follow Shopify's path |
| Orders | Shopify | Facts, X-ray, attribution · (f) | `orders`, `order_lines`, `refunds`, `customer_facts`, `attributions` | O A E V | Mirror; `attributions` 25 months after `processed_at` | No |
| Profile and memory | Orders, conversations | Personal advice and mails · (a) with `personalisation`, impact assessment | `customer_profiles` | O A E V | Mirror; deleted on objection | No |
| Consent evidence | Widget, links, Shopify, import | Prove consent, Art. 7(1) · (c) | `consent_events`, `doi_requests`, `consent_texts`, `attestations` | O A; state O A E V | `consent_events`, `doi_requests`: `consent_evidence`; `consent_texts`, `attestations`: until purge | State written to Shopify |
| Suppression, tombstone | Opt-out, complaint, erasure | Never mail or re-create · (c), (f) | `suppressions`, `erasure_tombstones`, `trust_journal` | O A | `suppressions` until purge, a lifted row 30 days after lifting; `erasure_tombstones` 30 days after Shopify confirmed the erasure, else until purge; `trust_journal` until exported (objects: backup horizon plus 30 days) | No |
| Mail work | Drafts, approvals, provider events | Personal mail · (a) marketing, (b) transactional | `desk_items`, `drafts`, `approvals`, `outbound_messages`, `message_events`, `links`, `discount_codes`, `signals` | O A E V | `outreach_work`; `discount_codes`, `signals` `outreach_history`; `doi_confirm` messages `consent_evidence`; shared-counter `links` until purge | Recipient's mailbox |
| Measurement | Widget events, clicks, assignments, cart stamps | Attribution, experiments · (f); device storage per 4.14 | `attribution_tokens`, `experiment_assignments`, `holdout_assignments`, `metric_snapshots` | Aggregated | `attribution_tokens` 67 days after the last anchor; `experiment_assignments` 30 days after the conclusion; `holdout_assignments` `outreach_history`; `metric_snapshots` day rows 25 months, month rows until purge | No |
| Data requests | Shopify, `/d` page, members | Fulfil rights · (c) | `dsr_requests`, `exports` | O A | `dsr`; export files 7 days after `ready` | No |
| Staff | Shopify, invitations | Accounts · platform as controller | `users`, `memberships`, `invitations`, `auth_*` | The person; O A; operators | `users` 30 days after the last active membership, a disabled operator 24 months after `disabled_at`; `memberships` until purge; `invitations` 90 days after `closed_at`; `auth_sessions` 30 days and `auth_verifications` 24 hours after `expires_at`; factors with the user | Standalone shell loads Shopify's CDN |
| Audit, security, telemetry | Changes, requests, reads, processes | Art. 32 · (f) | `audit_log`, `platform_audit_log`, access logs, `rate_limit_buckets`; logs and traces ([`40`](./40-infrastructure.md)) | O A (own shop); operators | `audit_log`, `platform_audit_log` 24 months; `rate_limit_buckets` 24 hours; access logs 90 days; host and database access logs 12 months (OPS-094) | No |
| AI metering | Every model call | Cost, budgets · (f) | `ai_calls`, `ai_budgets` | Operators; O A as cost | `metering` | No |
| Billing | Shopify Billing API | Charge · contract | `subscriptions`, `usage_periods`, `usage_events`, `top_ups`, `trial_grants` | O A; operators | Until purge; `usage_events` 13 months; `trial_grants` 24 months after `ends_at`, beyond the purge | Shopify's path |

### 4.4 Data flows and the EU-only statement

```
Shopper ─▶ api.{{domain}} (Hetzner DE) ─▶ PostgreSQL (Hetzner DE, standby DE) ─▶ backups (Hetzner DE + FI)
                 ├─▶ Mistral EU endpoint (EU/EFTA) · Hetzner Inference API (EU, to verify)
                 ├─▶ Scaleway (FR) · Lettermint (EU) ─▶ recipient's mailbox provider (anywhere)
                 └─▶ Shopify Admin API (merchant's processor: Europe, with transfers to CA and US)
Staff ─▶ app.{{domain}} (Hetzner DE); standalone shell: scripts from Shopify's CDN
```

The statement, verbatim, on the website, in the agreement and in the app. It is held once, as the catalog key `compliance.eu_statement` (`de`, `en`), which the site, the agreement render of [`15`](./15-trust.md), the wizard and the docs read instead of restating it. Its wording changes only through this chapter, and only after every entry it names has `verified_at`:

> **DE** „Wir speichern die personenbezogenen Daten Ihres Shops in der EU und verarbeiten sie in der EU und in EFTA-Staaten. Unsere Server betreibt Hetzner in Deutschland; Sicherungskopien liegen auch in Finnland. KI-Anfragen verarbeiten Mistral AI, ein französischer Anbieter, und Hetzner in Rechenzentren in der EU und den EFTA-Staaten, ohne sie zu speichern und ohne damit zu trainieren. E-Mails versenden europäische Anbieter. Manche dieser Rechenzentren gehören europäischen Tochtergesellschaften US-amerikanischer Konzerne; unsere Liste der Unterauftragsverarbeiter nennt jedes Unternehmen der Kette. Nicht in unserer Hand sind: was Sie mit Shopify austauschen, was Sie selbst an andere Werkzeuge senden, und E-Mails auf dem Weg ins Postfach der Empfänger.“
>
> **EN** "We store your shop's personal data in the EU and process it in the EU and the EFTA states. Our servers are run by Hetzner in Germany; backup copies are also kept in Finland. Mistral AI, a French provider, and Hetzner process AI requests in data centres in the EU and the EFTA states, without storing them and without training on them. E-mails are sent by European providers. Some of these data centres belong to European subsidiaries of US groups; our list of sub-processors names every company in the chain. Outside our control: what you exchange with Shopify, what you send to other tools yourself, and e-mails on their way to the recipient's mailbox."

If both German locations are lost, compute is restored in Helsinki (Finland, [`40-infrastructure.md`](./40-infrastructure.md) 4.12): merchants get a notice the same day, and the sentence on servers reads „in Deutschland und vorübergehend in Finnland“ / "in Germany and temporarily in Finland" until compute is back in Germany.

The honest exceptions are exactly these: Shopify as the merchant's platform; recipients' mailbox providers; connectors the merchant enables (SEC-016); EU data centres of US groups in Mistral's chain (O9); Shopify's CDN for the standalone shell; source-code hosting at GitHub, which holds no personal data (SEC-020).

A website sentence outside the statement that names a place, the EU or a server (WEB-012) needs an entry in `apps/site/claims-allow.json` with reviewer and date. The reviewer is the person who keeps the register (default: the founder); an entry that makes a legal claim also needs the lawyer.

### 4.5 Sub-processor register

Each entry holds `key`, legal entity and seat, role (`subprocessor`, `merchant_processor`, `own_controller`, `recipient_side`, `no_personal_data`), locations, purpose, data classes, subjects, agreement, `chain: [{ entity, address, contact, locations[], function, source, checked_at }]` (every company in the chain, rendered by WEB-025 and Annex 3), hosts, status (`planned`, `active`, `retired`), `zdr: [{ endpoint, confirmed_at, evidence }]` (zero retention, one record per endpoint), `verified_at` and `certificates` (name, holder, scope, valid until, the date we checked it; the trust page shows them as the provider's, never as ours). The site, Annex 3 and `platform.region.assert` read the same file. The provider of the mailboxes `hello@`, `support@`, `security@` and `privacy@{{domain}}` (O36 b) gets its entry, with a signed agreement, before the first message reaches them; so does any scheduler, help desk, video-meeting or screen-sharing tool before its first use ([`31-docs.md`](./31-docs.md) 4.16).

| Key | Entity · seat | Where | Purpose · data | Agreement · state |
| --- | --- | --- | --- | --- |
| `hetzner-cloud` | Hetzner Online GmbH, Gunzenhausen, DE | Nuremberg, Falkenstein; Helsinki for the second backup copy, the bucket mirrors and, without personal data, `ci-1` and the operations buckets ([`40-infrastructure.md`](./40-infrastructure.md) 4.1, 4.8) | Servers, database, object storage, load balancer, DNS · all classes | DPA v1.1 (10 Feb 2025) concluded online; chain Hetzner Finland Oy, Hetzner US LLC (US sites only); ISO/IEC 27001:2022, BSI C5:2020 Type 2 · P0 |
| `mistral` | Mistral AI SAS, Paris, FR | `api.eu.mistral.ai`: EU and EFTA data centres; chain per Mistral's list (third-party reading: Microsoft Azure SE/NO, Google Cloud NL/BE, CoreWeave EEA, Mistral Compute FR) | All model roles · masked text, Brain, catalog, profile summaries, need keys | Data Processing Addendum; zero retention on request, granted per endpoint; training option off; SOC 2 Type II, ISO 27001, 27701 · P1 |
| `hetzner-inference` | Hetzner Online GmbH | "European data centres", site to verify | Second chat route; document embeddings once BGE-M3 is listed ([`11-advisor.md`](./11-advisor.md) 4.2) · catalog text, fallback prompts with masked shopper text | Coverage by the DPA, site and no-retention to verify · P1 |
| `scaleway-tem` | Scaleway SAS, Paris, FR | `fr-par` only, logs and backups included; no non-EU sub-processor | Transactional mail · address, subject, body | DPA in the contract; body deleted at acceptance, first hard bounce or after 36 hours; metadata kept while the domain exists; deletion path: no deletion API, so `mail.forgetShop` answers `manual` and an operator has the records of a purged shop and of each monthly retention batch deleted by ticket, closed with Scaleway's written confirmation ([`15-trust.md`](./15-trust.md) 4.12, 4.14) · P1 |
| `lettermint` | Lettermint B.V., Zwolle, NL | EU only; chain UpCloud, OVHcloud, Postmastery | Marketing mail; transactional fallback · address, subject, body | DPA online · P2 (O28) |
| `ahasend` | AhaSend B.V., Amsterdam, NL | Germany, Finland (Hetzner); chain also BG, NO; optional US site unused | Second marketing route · address, subject, body | DPA online; EU-only not confirmed in writing · off until O28 |

Entries with another role, listed for honesty: Shopify International Ltd (merchant's processor); Shopify's CDN (our controller role; staff IP address and browser); Klaviyo [P3] (SEC-016); GitHub (code only); the uptime probe, status page, paging relay and secondary DNS at a second EU provider (default Scaleway, `fr-par`, role `no_personal_data`); Let's Encrypt (certificates; host names only); AI coding agents (synthetic data); recipients' mailbox providers. The support mailbox and a demo scheduler get entries before first use.

### 4.6 Data-processing agreement

The agreement follows Art. 28(3) GDPR. 15 renders it per shop and version; acceptance is TRU-062.

1. **Roles and subject** — section 4.1; Annex 1; runs from install until the purge.
2. **Instructions** — this agreement, the shop's settings (Annex 4) and written requests; we say so when an instruction seems unlawful.
3. **Confidentiality** — staff and operators bound in writing; operators see personal data only in a granted support view.
4. **Security** — Annex 2.
5. **Sub-processors** — general written authorisation; Annex 3; notice per SEC-015; an objection allows termination without charge before the change ([`15-trust.md`](./15-trust.md) TRU-071).
6. **Assistance** — self-service requests ([`15-trust.md`](./15-trust.md)), the assessment kit (4.12), incident notices (4.11).
7. **Deletion and return** — export at any time; purge 28 days after uninstall (O32); backups age out ([`40`](./40-infrastructure.md)).
8. **Audits** — documents, certificates and the latest test summary on request; one on-site audit a year at the merchant's cost, 30 days' notice.
9. **Transfers and AI** — none outside the EU and the EEA beyond section 4.4; no training on shop data (PRD-004); SEC-014.
10. **Pooled figures** — a separate opt-in clause, inactive until SEC-051.
11. **Switching** — the Data Act terms of 4.17.

Annexes: (1) description of processing (SEC-007); (2) the measures of 4.7; (3) the register version; (4) standing instructions: request mode, retention windows, pooling opt-in, connectors, support access; (5) AI transparency: model roles, providers, what never enters a model.

### 4.7 Technical and organisational measures

The table is kept once, as the versioned data file `packages/platform/compliance/measures.json` (`version`; per measure id, control and implementation in `de` and `en`, check); Annex 2 of the agreement and the site's measures page render it.

| Id | Control | Implementation | Check |
| --- | --- | --- | --- |
| C-01 | Transit | TLS at the edge with HSTS; TLS or WireGuard on every private leg (SEC-017) | Configuration test |
| C-02 | Rest | Encrypted volumes, WAL and backups; SSE-C on object storage (SEC-018) | Restore drill |
| C-03 | Per-shop keys | Shop data key wraps tokens, contact data, objects (AUT-050, SEC-008, SEC-009) | Cross-shop decrypt test fails |
| C-04 | Tenant isolation | Row-level security; `db.asPlatform(reason)` audited; 4.8 | Isolation suite ([`42`](./42-quality.md)) |
| C-05 | Access | Roles; passkeys; operator TOTP; granted support view (AUT-022, AUT-023); logged shell, database and secrets sessions (OPS-094) | Permission tests; quarterly review, the session logs of OPS-094 included |
| C-06 | Records | Audit logs, `data.personal.read`, access logs (SEC-021, SEC-022) | Test per write path |
| C-07 | Recovery | Point-in-time recovery, copy in Finland, journal replay | Monthly drill (SEC-023) |
| C-08 | Pseudonymisation | Keyed hashes per purpose, `KEY_SEARCH_TOKEN` included | Rotation test ([`21`](./21-auth.md)) |
| C-09 | Deletion | `trust.erasePerson`, retention, purge; data key deleted last | Erasure-plan test |
| C-10 | Separation | Own accounts and keys per environment (SEC-020) | No production key outside production |
| C-11 | Staff | Named accounts; `ops.{{domain}}` behind VPN; least privilege | Quarterly review |
| C-12 | Vulnerabilities | SEC-043 to SEC-045; signed images | CI |
| C-13 | Incidents · minimisation | 4.11 · CUS-003, ADV-058, ADV-059, SHP-022 | Exercise per gate · SEC-027 |

Shopify's protected customer data, level 1: (1) minimum data — C-13; (2) inform merchants — Annex 1, SEC-003; (3) stated purposes — SEC-001; (4) consent decisions — 15; (5) sale opt-outs — nothing is sold, WGT-045; (6) automated decisions — SEC-039; (7) agreements — SEC-002; (8) retention — 15; (9) encryption — C-01, C-02. Level 2: (1) encrypted backups — C-02; (2) separate test data — C-10; (3) loss prevention — SEC-010, SEC-024, C-07; (4) staff access — C-05, C-11; (5) strong staff authentication — passkeys and TOTP ([`21`](./21-auth.md)); (6) access logs — SEC-021, SEC-022; (7) incident policy — 4.11.

### 4.8 Isolation beyond the database

- Every cache key, object key, queue payload, rate-limit key and vector query carries `shop_id`, checked against the request's or job's shop.
- Object keys start with `shops/<shop_id>/`. Private buckets are encrypted with customer-provided keys (SSE-C), so no browser reads a bucket directly: downloads stream through `edge` or `admin` behind our own signed link, valid at most 15 minutes.
- Job payloads carry ids, never personal values; the worker sets `app.shop_id` before its first query.
- A model call serves one shop's context.
- Provider webhooks resolve the shop through the message id, never through an address.
- An export holds one person or one shop.

### 4.9 Code rules

Model input: each call site's owner lists its fields — advisor and analysis (ADV-058, ADV-059), writer (OUT-014), profile summary (CUS-043 to CUS-049), Brain ([`13`](./13-brain.md)). Everywhere: masked text; never e-mail, phone, postal address, order number, amount, Shopify id, person id, value tier or consent state; shop texts enter as data (ADV-065).

Telemetry: attributes from an allow-list; no request or response bodies; `sendDefaultPii` off plus the scrubber of SEC-025; no session replay.

Test data: generated, names from a fixed fictional list, addresses on `example.com` or `.test`.

Analytics: Umami on the website without cookies; in the product only server-side counts (SEC-030); no heatmaps or recordings.

### 4.10 Data-subject rights

Mechanics, identity checks and the `/d` page belong to [`15-trust.md`](./15-trust.md). Art. 12(3) allows one month; the product sets the earlier of 30 days and one calendar month (TRU-040).

| Right | Path | Deadline |
| --- | --- | --- |
| Information (Art. 13, 14) | Privacy-policy block (15), AI notice (12) | At collection |
| Access, portability (Art. 15, 20) | Export in JSON Lines | 30 days; automatic under the standing instruction (O32) |
| Rectification (Art. 16) | Member edits; Shopify fields at Shopify | 30 days |
| Erasure (Art. 17) | `trust.erasePerson`, Shopify's `customers/redact` included | 30 days |
| Restriction (Art. 18) | Default: suppression, profiling hold, no model use, data kept (L8) | 30 days |
| Objection (Art. 21) · withdrawal (Art. 7(3)) | `trust.recordObjection` · one-click link, widget, `/d` | Immediately |
| Automated decisions (Art. 22) | None taken (SEC-039) | — |

Staff and website visitors write to `privacy@{{domain}}`; the same deadlines apply.

### 4.11 Incidents and breaches

Signals: alerts ([`40`](./40-infrastructure.md)), isolation or redaction failures, `platform.region_violation`, reports to `security@{{domain}}`, provider notices (the notice mailbox of [`40`](./40-infrastructure.md) OPS-095), merchant or shopper reports.

1. Open the row within 1 hour (SEC-032); contain by revoking or rotating the affected keys and tokens ([`21`](./21-auth.md)).
2. Within 12 hours run `pnpm ops:incident-scope`. It reads `audit_log`, `platform_audit_log`, access logs, the host and database access logs of OPS-094, `ai_calls` and `message_events`, and stores per shop the persons, data classes, first and last time.
3. On confirmation, `pnpm ops:incident-notify <id>` sends the notice of section 7 and writes `incident_notices`. The merchant decides on Art. 33 and 34; the notice attaches drafts for the authority and the persons, pre-filled with the scope.
4. Updates follow at least every 72 hours; a final report with causes and lessons follows within 30 days.
5. Where the platform is controller, it notifies its own supervisory authority within 72 hours of awareness, unless a risk is unlikely (Art. 33(1)); the authority follows the seat (O5).
6. Where the platform is controller and the breach is likely to result in a high risk, it informs the affected staff users, operators or website requesters without undue delay, in clear language and with the content of Art. 34(2), using the template `incident_person_notice` ([`17-messaging.md`](./17-messaging.md) 4.8), unless Art. 34(3) applies. The decision and its reason are recorded on the incident row (`persons_notified_at`, `persons_notice_reason`).

### 4.12 Impact assessment

The German authorities' list (DSK, no. 11) names AI that steers interaction with persons or evaluates personal aspects. Default: attestation `dpia` before profiles or memory in every served country (TRU-068, O32); for the advisor alone, the template is recommended to German shops until L4 is answered.

The template, pre-filled per shop, follows Art. 35(7): description from Annex 1, necessity, risks (wrong or pushy advice, opaque profiling, volunteered health data, re-identification, breach, injection), measures from 4.7, residual risk, decision, review date.

Our own assessment, `docs/compliance/assessment-advisor-profiling.md`, covers advisor, analysis, profiles, writer and autopilot. Assessed: recommendations, mails and codes from merchant-set plays have no legal or similarly significant effect, so Art. 22 does not apply (SEC-039). Autopilot (P4) waits for L10.

### 4.13 AI Act

The system is placed on the market after 2 August 2026, so Art. 50 applies from its first release. Germany's market surveillance authority is the Bundesnetzagentur (KI-MIG).

| Duty | Since | Product |
| --- | --- | --- |
| Literacy, Art. 4 | 2 Feb 2025 | Our staff trained; merchants read the material below and attest (TRU-067) |
| Prohibited practices, Art. 5 | 2 Feb 2025 | No manipulative technique, exploitation of age or vulnerability, social scoring, emotion recognition or biometric categorisation |
| Interaction notice, Art. 50(1) | Release | Notice at each conversation start, header „KI-Berater“ (12); a clause in the terms is not enough (guidelines C/2026/6005) |
| Marking, Art. 50(2) | Release | Chat: `aiGenerated` (11), `data-ai-generated="true"` (12); mails below; images SEC-042 |
| Public-interest text, Art. 50(4) | — | Not applicable; no visible label on approved mails (O32) |
| High-risk, Annex III | 2 Dec 2027 | No listed use; re-checked for each new use |

SEC-042 applies once a feature that generates images exists; no chapter specifies one yet, and L18's default stands: every generated image is labelled.

The mail marker. `mail.deliver` sets it from `outbound_messages.ai_generated` and from the template's `model_text` ([`17-messaging.md`](./17-messaging.md) 4.8); no member can remove it.

- Header `X-AI-Generated: assisted; reviewed=human` on every mail whose draft came from a model and a member approved, edited or not (P2). Autopilot mails (P4): `X-AI-Generated: generated; reviewed=sample`. A transactional mail whose body contains model output (its template declares `model_text: true`) carries `X-AI-Generated: generated; reviewed=none` in the DKIM `h=` list, the meta element with that value, and `data-ai-generated="true"` on each element that wraps model text; P1 case: `conversation_summary`. A mail without model text carries no marker.
- The header is in the DKIM `h=` list; the signature's `t=` tag dates it. This is signed, time-stamped metadata; for free text one layer suffices under the code of practice on marking.
- HTML part: `<meta name="ai-generated" content="assisted; reviewed=human">` in `<head>`, mirroring the header, and `data-ai-generated="true"` on the element wrapping the drafted text. The text part carries no marker.
- To verify at build time: whether a registered header or standard e-mail field has emerged (interoperable detection is due by 2 February 2027); if so, send it as well.

AI-literacy material, DE/EN, 15 minutes in the app: limits of advisor and writer; checking drafts for facts, prices and promises; signs of injection; when to stop a play; notice and marker.

### 4.14 Device storage

§ 25 TDDDG, and Art. 5(3) of the ePrivacy Directive elsewhere: storing or reading on a device needs consent unless strictly necessary for a service the user expressly requested. Rule: an entry without consent serves a function the shopper's own action started, from that moment; everything else waits for the shop's consent signal (WGT-045). The entries and their reasons are 12's table; a new entry needs a row there and falls under L3.

### 4.15 Mail marketing law

Policy data are 15's (`jurisdiction_policies`); DE and AT are active, the rest wait for P4 and a lawyer's check.

| Country | Consent | Soft opt-in |
| --- | --- | --- |
| DE | § 7(2) UWG; burden shifts after double opt-in (BGH I ZR 164/09) | § 7(3), four cumulative conditions |
| AT | § 174(3) TKG 2021 | § 174(4); check RTR's ECG list |
| FR | L.34-5 CPCE | Yes; for the CNIL an account without purchase is not enough |
| NL · IT · ES · BE · DK · SE | Art. 11.7 Tw · Art. 130 Codice · Art. 21(1) LSSI · Art. XII.13 CDE · § 10(1) MFL · § 19 MFL | Yes · narrow · Art. 21(2) · yes · § 10(2) · yes |
| PL | Art. 398 PKE | Do not rely on it |

CJEU C-654/23 (13 Nov 2025) holds that a free account can be a "sale". Defaults: separate unticked opt-in; double opt-in; no advertising in the confirmation (LG Berlin II, 29 Jan 2025); no account coupled to consent (OLG München, 23 Apr 2026); soft opt-in only by attestation `soft_opt_in`; one-click unsubscribe; no open pixel (CNIL, 14 Apr 2026).

### 4.16 Accessibility

The BFSG (since 28 June 2025) binds the shop operator; micro-enterprises are exempt for services. The widget is part of the shop's service, so it is built to WCAG 2.2 AA, above the WCAG 2.1 AA of EN 301 549 (version to verify). The merchant app follows.

### 4.17 Data Act

Chapter VI applies since 12 September 2025. The terms of service state: notice of at most 2 months; transition of at most 30 days; export of all exportable data in documented machine-readable formats (PRD-042 to PRD-045); retrieval for at least 30 days; no switching charges (banned from 12 January 2027; the product never charges them). Default: the retrieval period runs while the app stays installed, read-only and free, because Shopify's 30-day deletion rule caps the time after uninstall. Uninstalling earlier starts the 28-day purge; the app warns of it (L14).

The switch, on `/app/trust/data` ([`19-admin-app.md`](./19-admin-app.md) 7.4):

1. **Notice.** The owner chooses „Anbieterwechsel ankündigen“ / "Announce a switch" (intent `announce_switch`; owner only, with re-authentication: a `sensitive` permission, AUT-018) and picks the transition end, a day at most 30 days ahead. One transaction sets `shops.switching_notice_at`, `shops.switching_transition_ends_at` (the end of that day in the shop's time zone) and `status = 'switching'`, writes the audit event `trust.switch.announced`, emits `trust.switch.changed` (`change: announced`) and mails the owners and admins the template `switching_notice` ([`17-messaging.md`](./17-messaging.md) 4.8).
2. **Transition**, until `switching_transition_ends_at`: every function runs on the current plan; a `switching` shop counts as `active` for every check.
3. **Retrieval**, from the transition end: billing cancels the subscription without charge ([`22-billing.md`](./22-billing.md) 4.9). The shop is read-only: no sends, plays, campaigns or imports, and jobs not marked † in [`04-api.md`](./04-api.md) section 12 end `skipped`; the widget offers only the hand-over form (`handover_only`, [`12-widget.md`](./12-widget.md) WGT-032). Sign-in, the merchant app, links and data requests keep working, and the shop and person exports are free and unlimited. The retrieval period lasts at least 30 days from the transition end, while the app stays installed.
4. **Withdrawal.** Before the transition end the owner may choose „Wechsel zurücknehmen“ / "Withdraw the switch" (intent `withdraw_switch`; owner only, with re-authentication): the shop returns to `active`, both columns are cleared, the audit event `trust.switch.withdrawn` is written and `trust.switch.changed` (`change: withdrawn`) is emitted.
5. **Reminder.** The daily job `trust.switching.remind` mails the owners `switching_notice` as a reminder 7 days before the 30th day of the retrieval period.
6. **End.** The state ends only by withdrawal or by uninstall; the uninstall starts the offboarding and purge of [`15-trust.md`](./15-trust.md) 4.14.

A `suspended` shop ([`10-shopify-app.md`](./10-shopify-app.md) section 5) may announce and withdraw a switch: steps 1 and 4 set and clear the columns and leave the status `suspended`, and the cancellation of step 3 runs at the transition end all the same.

### 4.18 Security programme

| Threat | Main controls |
| --- | --- |
| Tenant isolation failure | Row-level security, audited platform role, 4.8, isolation suite |
| Injection and exfiltration through the model | Shop texts as data (ADV-065); tools bound to the conversation's shop and person; links only from the catalog; SEC-047 |
| Token or key theft | Envelope encryption, short-lived tokens, rotation ([`21`](./21-auth.md)); secret scanning in CI |
| Widget abuse, cost exhaustion | Origin checks, proof-of-work, rate limits, budgets and spend alarms ([`11`](./11-advisor.md)) |
| Supply chain | SEC-043, SEC-044, own CI runner, signed images |
| Operator misuse | Support grant, audit, quarterly review |

Rules for coding agents, mirrored in `AGENTS.md`:

- Synthetic data only; no personal data in prompts, tickets or pull requests.
- Classify every column; register every host with a decision record.
- Write personal data only through the foundation's single write paths.
- A `GET` never changes state, because link scanners follow links.
- Never weaken row-level security, a check or a test to pass a build.
- Changes to sign-in, policies, cryptography, egress or `trust.*` need the owner's review.

Disclosure: acknowledgement within 3 working days, coordinated publication after the fix and at most 90 days, safe harbour for good-faith research, no bounty. Penetration test (O18): grey-box, by an EU tester, on two synthetic shops: edge, widget, app, sign-in, isolation, injection, link hosts, webhooks, exposed infrastructure. Certification: none until a customer requires it. NIS2: outside the thresholds of § 28 BSIG (50 staff or €10 million), checked yearly. Cyber Resilience Act: the service is outside; the theme extension may be a product (L16).

### 4.19 Launch-gate checklists

First pilot: agreement accepted (TRU-062); entries `active` with `verified_at`; SEC-014 recorded; region assertion green 7 days; isolation, redaction and injection sets green; read records, scope command and notice tested on a synthetic incident; erasure-plan test, Shopify compliance webhooks and restore drill with replay passed; privacy block, AI notice, literacy material, controller record, own assessment and `security.txt` live; Shopify level 1 met; L1 to L9 and L18 to L20 answered or defaults recorded.

Outreach pilot: Lettermint `active`; marker checked at a real mailbox; double opt-in, suppression and one-click unsubscribe tested end to end; `dpia` enforced before profiles; own assessment updated; Shopify level 2 met; L10 to L12, L17 and L21 settled.

Public listing: SEC-048 met; Shopify review passed; register, measures, statement, security policy and accessibility statement on the website; switching tested on a large shop; notice templates reviewed; every question of section 10 answered.

PoC reference:

- `src/lib/observability.ts` — error-report scrubber; a Shopify search phrase once carried an address.
- `src/lib/admin-access-log.ts`, `migrations/0028_admin_access_log.sql` — access trail with plain IP addresses; list and memory reads went unrecorded, so after two sign-in flaws read access could not be excluded.
- `src/lib/customer-erasure-core.mjs`, `src/lib/customer-erasure.ts`, `src/lib/retention-options.mjs` — single erasure path; window 0 disables.
- `docs/ANWALTSDOSSIER.md`, `docs/DATA_RETENTION.md` — dossier for the lawyer, retention clusters.

## 5. Data

| Table (level) | Columns | Retention |
| --- | --- | --- |
| `legal_clearances` (platform) | `id`, `key` (such as `pooling.anonymisation`), `version`, `status` (`open`, `cleared`, `refused`, `withdrawn`), `summary`, `conditions` jsonb, `document_ref`, `recorded_by`, `recorded_at`; unique (`key`, `version`) | Kept |
| `security_incidents` (platform) | `id`, `opened_at`, `source` (`alert`, `isolation_test`, `redaction_test`, `region_violation`, `security_report`, `provider_notice`, `merchant_report`, `shopper_report`: the signals of 4.11), `kind` (`confidentiality`, `integrity`, `availability`), `severity` (`sev1` to `sev4` of [`42-quality.md`](./42-quality.md) 4.18), `status` (`open`, `contained`, `notified`, `closed`), `summary` (pii:none), `scope` jsonb (pii:identifier), `notifiable`, `decision_reason`, `authority_notified_at`, `closed_at`, `lessons` | 5 years |
| `incident_notices` (tenant) | `shop_id`, `id`, `incident_id`, `version`, `sent_at`, `channels`, `acknowledged_at`, `acknowledged_by` | 5 years or purge |

`data.personal.read` is an `audit_log` event with `target_type` (`customer`, `conversation`, `customer_list`, `export`), `target_id` and `surface` (`app`, `widget`, `api`, `ops`); a read of a website request on the ops screen `/requests` has no shop and goes to `platform_audit_log` with `target_type = 'site_request'` and `surface = 'ops'` ([`04-api.md`](./04-api.md) section 19). An `operator_admin` records a `legal_clearances` row on the ops screen `/clearances` (`record`, audited as `platform.clearance.recorded`); the quarterly access review of SEC-023 writes `platform.access_review`. Files: the register, `packages/db/inventory.ts`, and `docs/compliance/` (controller record, own assessment, incident runbook). The switch of 4.17 lives in `shops.status`, `shops.switching_notice_at` and `shops.switching_transition_ends_at` ([`03-data-model.md`](./03-data-model.md)).

## 6. Interfaces

- Job `platform.region.assert`, daily; alerts `platform.region_violation` (critical), `platform.register_stale` (`verified_at` older than 12 months).
- Commands `pnpm ops:incident-scope`, `pnpm ops:incident-notify <id>`, and `pnpm compliance:check` in CI.
- Notification type `security.incident` (critical, owners and admins, never muted); transactional template `security_incident_notice`.
- `GET /.well-known/security.txt` on `www` and `api`; `security@{{domain}}`, `privacy@{{domain}}`; header `X-AI-Generated`.
- The switch of 4.17: intents `announce_switch` and `withdraw_switch` on `/app/trust/data`; job `trust.switching.remind` (daily); event `trust.switch.changed`; audit events `trust.switch.announced` and `trust.switch.withdrawn`; template `switching_notice`.

## 7. User interface

The incident notice goes by mail and as an in-app banner until acknowledged; its sections follow Art. 33(3) GDPR.

| Element | DE | EN |
| --- | --- | --- |
| Subject | „Sicherheitsvorfall mit Daten Ihres Shops (Vorgang {id})“ | "Security incident involving your shop's data (case {id})" |
| Your steps | „Als Verantwortlicher entscheiden Sie über eine Meldung an die Aufsichtsbehörde (Art. 33 DSGVO, 72 Stunden ab Kenntnis) und an Betroffene (Art. 34 DSGVO). Entwürfe liegen bei.“ | "As controller you decide whether to notify the authority (Art. 33 GDPR, 72 hours from awareness) and the persons (Art. 34 GDPR). Drafts are attached." |
| Button | „Gelesen“ | "Acknowledge" |

The ops console gains `/incidents`: list, scope, notify with confirmation ([`19`](./19-admin-app.md)). [`30`](./30-site.md) publishes statement, register, measures, security policy and accessibility statement.

## 8. Privacy, security and failure behaviour

- Mistral's chain runs partly on EU subsidiaries of US groups: named, L6; the Hetzner route stays ready.
- Volunteered health data in free text: `content` only (L5).
- An endpoint without a zero-retention record keeps its routes closed until the owner decides; until the moderation endpoint has one, `moderate` runs on its classifier fallback ([`11-advisor.md`](./11-advisor.md) 4.2).
- The widget's open shadow root ([`12`](./12-widget.md)) lets the shop's own scripts read the conversation; Annex 1 places this in the merchant's sphere.
- Compliance checks fail closed; the region job and scope command only read. Without tooling, the runbook is followed by hand.

## 9. Acceptance checks

1. A column without class or with `pii:sensitive`, and a call to an unregistered host, fail CI (SEC-005, SEC-006, SEC-010).
2. An error containing `email:"a@b.test"` reaches GlitchTip without the address (SEC-025).
3. No call site's fixture input holds an e-mail, phone or order number (SEC-027).
4. Opening one customer twice within an hour writes one `data.personal.read` (SEC-021).
5. On a synthetic incident, scoping by `kid` lists exactly the shops that used the key; notifying reaches their owners and admins (SEC-033, SEC-034).
6. An edited, model-drafted mail arrives with the header inside DKIM `h=` and the meta element; a typed mail has neither; a `conversation_summary` arrives with `generated; reviewed=none` and each advisor reply wrapped in `data-ai-generated="true"`, a `doi_confirm` without a marker (SEC-040).
7. A staging bucket outside the register raises `platform.region_violation` (SEC-012).
8. `proof.pooling` refuses without a cleared row (SEC-051).
9. Switch (4.17): an owner announces a switch with a transition end 10 days ahead; every function runs until then; at the transition end the subscription is cancelled without a charge, sends, plays, campaigns and imports stop, the widget offers only the hand-over form and the shop export still works; a withdrawal before the end returns the shop to `active`; an uninstall during retrieval starts the offboarding, and on day 28 the purge leaves no row of the shop.

## 10. Open points

Questions for the lawyer (O6), with the default used until answered (SEC-050):

- **L1** Conversations and model calls without consent: basis (b) or (f) (brief Q1)? Default: (f), 180-day window, balancing documented.
- **L2** Facts and X-ray from orders under (f)? Default: yes; profiles and memory only with `personalisation` (O32).
- **L3** 12 §10 and brief Q2: `adv.v` (30 days) and `adv.open` as necessary, stamp mode `consent_or_requested_cart`, `adv.ui` as preferences signal, AI-notice wording. Default: as 12 builds.
- **L4** Does DSK no. 11 require an assessment for the advisor alone? Default: recommended, not enforced.
- **L5** Volunteered health data: storage within the window acceptable? Default: yes, never extracted.
- **L6** Is 4.4 sufficient on Mistral's chain, mailbox providers and Shopify (brief Q15); is a transfer assessment needed? Default: named; none.
- **L7** Is notice 24 hours after confirmation "without undue delay"? Default: yes.
- **L8** Restriction as suppression, profiling hold and no model use? Default: yes.
- **L9** The defaults of O32. Default: as listed.
- **L10** 16 §10: personal codes (§ 11 PAngV, Art. 246a EGBGB), service mail, edited mails, autopilot, `offer_identity_hash`. Default: as 16; edited mails marked; hash deleted.
- **L11** Withdrawn by O44 (a): a level-2 shop session shows only the open conversation; a list of earlier conversations is not planned (21 4.6).
- **L12** „zzgl. MwSt. und Versand“ for tax-exclusive shops? Default: yes (02).
- **L13** Pooled figures: anonymous, own use or opt-in? Default: off (SEC-051).
- **L14** Data Act: scope, annual plans, net prices (O33), purge versus retrieval period. Default: 4.17; no annual plan. E-invoicing (brief Q16) goes to the tax adviser.
- **L15** Klaviyo (O27): does SEC-016 suffice? Default: off until attested.
- **L16** Is the theme extension a product under the Cyber Resilience Act? Default: yes; exploited vulnerabilities are reported.
- **L17** Soft opt-in per country after C-654/23 (brief Q4)? Default: off unless attested; never in Poland.
- **L18** Our AI Act role (brief Q9); generated product images as deep fakes (Q8)? Default: provider of the system, no model duties; images always labelled.
- **L19** Is the widget the merchant's service under the BFSG, and what do we warrant (brief Q11)? Default: yes; WCAG 2.2 AA. The lawyer also reviews the wording of the published conformance statements ([`31-docs.md`](./31-docs.md) 4.14).
- **L20** Liability for advisor statements (brief Q13)? Default: the merchant answers for its Brain, we for the system.
- **L21** One consent with the purpose `personalisation` covers mail content, the advisor's memory in later visits and the evaluation of clicked and bought recommendations, each named in its text ([`15-trust.md`](./15-trust.md) 4.4). Does one checkbox suffice, or do memory and person-level measurement need consents of their own? Default: one checkbox that names every use.
- **L22** May an owner who objects to a new agreement version or sub-processor end the contract free of charge before the change applies, and does the new version otherwise apply at `effective_on` without a new acceptance? Default: yes to both ([`15-trust.md`](./15-trust.md) TRU-071, through the switching path of 4.17).
- **L23** Does a `material` version of the terms bind an existing merchant at `effective_on` after the 30-day notice without a new acceptance, while the app asks for an explicit acceptance at the next visit? Default: yes ([`31-docs.md`](./31-docs.md) 4.13; [`15-trust.md`](./15-trust.md) TRU-062).

OPEN (owner): the seat of `{{company}}`, which fixes our authority (O5); the support-mailbox provider; the penetration tester (O18). Default: the first EU option that signs an agreement.

To verify at build time: Hetzner's certificates and Inference API terms; Mistral's zero retention per endpoint (chat completions, embeddings, moderation and, for P3, OCR), training default and chain; AhaSend's EU-only promise; a standard AI mail header; the EN 301 549 version; Shopify's level wording.

Conflicts: Hetzner's 14-day notice against our 30 days (SEC-015); the 28-day purge (O32) against the Data Act's 30-day retrieval minimum (4.17, L14).
