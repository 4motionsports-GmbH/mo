# 41 — Privacy, security and compliance framework

> **Owner of:** the proof that the product is GDPR-conformant by design, and the rules every coding agent follows for it — roles, the data inventory, the data-flow map and the EU-only statement, the sub-processor register, the outline of the data-processing agreement, the technical and organisational measures, the personal-data classes and their handling, privacy rules for code, breach handling and the incident register, the impact-assessment content and our own assessment, the AI Act mapping and the AI marker of mails, the legal rules behind device storage, mail marketing, accessibility and the Data Act, the security programme, the launch-gate checklists, legal clearances, and the questions for the lawyer.
> **Not here:** consent, gates, data-subject requests, erasure, retention classes, purge, the trust journal and the rendering of legal documents ([`15-trust.md`](./15-trust.md)); keys, tokens, the audit-log mechanism and web security ([`21-auth.md`](./21-auth.md)); the widget's storage table ([`12-widget.md`](./12-widget.md)); the advisor's prompt fields ([`11-advisor.md`](./11-advisor.md)); servers, networks, backups and log storage ([`40-infrastructure.md`](./40-infrastructure.md)); test layers ([`42-quality.md`](./42-quality.md)).

This chapter states engineering requirements. It is not legal advice. Legal facts come from [`research/eu-legal-requirements.md`](./research/eu-legal-requirements.md) (16 December 2026); vendor facts from the briefs on hosting, AI providers, mail and tooling (15–16 December 2026). A position marked "assessed" waits for the lawyer (O6); until then the build uses the defaults of section 10.

## 1. Purpose and scope

The product processes the shopper data of many shops for their merchants. This chapter makes that lawful and safe by construction: every personal column is classified, every outbound host is a registered sub-processor, every control has a check, and every launch gate has a checklist. [`15-trust.md`](./15-trust.md) implements the mechanics for people; this chapter sets the frame they serve.

| Capability | Phase |
| --- | --- |
| `pii:` classes and their CI checks; redaction tests; the register with its egress check; isolation beyond the database; separated environments; dependency policy; patch deadlines | P0 |
| Data inventory; EU-only statement; region assertion; agreement clauses and annexes; Art. 30 records; read records; incident register, scope command and notices; impact-assessment template and own assessment; AI-literacy material; `security.txt`; legal clearances; checklist for the first pilot | P1 |
| AI marker in mails; Shopify's level-2 controls; checklist for the outreach pilot | P2 |
| Merchant-instructed transfers (Klaviyo); penetration test; checklist for the public listing | P3 |
| Marking of generated images; further countries | P4 |

## 2. Concepts

| Term | Meaning |
| --- | --- |
| Controller · processor | Who decides why and how data are processed · who processes them on the controller's documented instructions (Art. 4, 28 GDPR). |
| Sub-processor | A company that processes personal data for us while we act as processor, together with its own sub-processors (the chain). |
| Register | `packages/platform/compliance/subprocessors.json`: one versioned entry per external service, with role, locations, data classes and agreement (section 4.5). |
| `pii:` class | The class of a column — `none`, `identifier`, `contact`, `content`, `behaviour`, `sensitive` — which fixes its handling (section 4.2). |
| Data class | A group of personal data with one purpose and one legal basis: a row of the inventory (section 4.3). |
| Egress host | A host name a process may connect to. Each maps to one register entry. |
| Control | A technical or organisational measure with its implementation and its check (section 4.7). |
| Incident · breach | An event that may have compromised the confidentiality, integrity or availability of personal data · an incident where that is confirmed. |
| Legal clearance | A recorded lawyer's answer that changes platform-wide behaviour (`legal_clearances`). Per-country answers are policy versions ([`15-trust.md`](./15-trust.md)). |
| Launch gate | First pilot (P1 live with real shoppers), outreach pilot (P2 live), public listing (P3). |

## 3. Requirements

### 3.1 Roles, agreement, records

- **SEC-001** [P1] The product must process shopper and customer data only on the merchant's documented instructions, and for no purpose of the platform's own except pooled figures under SEC-051, because own use makes the platform a controller.
- **SEC-002** [P1] The data-processing agreement must contain the clauses and annexes of section 4.6, with Annexes 1 to 4 generated per shop from its configuration.
- **SEC-003** [P1] The processor record of Art. 30(2) must be generated per shop from active modules, settings and the register, never written by hand.
- **SEC-004** [P1] The platform's own controller record (Art. 30(1)) must cover every row of section 4.1's controller table and live as a versioned file in `docs/compliance/`.

### 3.2 Classification and inventory

- **SEC-005** [P0] Every column must carry exactly one `pii:` class of section 4.2, and the migration check must fail on a missing or unknown class.
- **SEC-006** [P0] The migration check must fail on `pii:sensitive`, because no feature may store special-category data as a field.
- **SEC-007** [P1] `packages/db/inventory.ts` must map every table with a personal column to a data class of section 4.3; CI must fail on a missing entry, and Annex 1 must be generated from it.
- **SEC-008** [P1] Contact data of shoppers and customers must be stored only encrypted with the shop's data key, `handovers.contact_*` included, with keyed hashes for lookup.
- **SEC-009** [P1] An object holding personal data (exports, evidence files, uploads) must be encrypted with the shop's data key before upload, so deleting the key at purge makes every copy unreadable.

### 3.3 EU-only and sub-processors

- **SEC-010** [P0] No process may send personal data to a host without an `active` register entry, and CI must fail when an egress host in code or configuration has none.
- **SEC-011** [P0] A register entry and an architecture decision record must be merged in the pull request that introduces a service, before any data flows to it.
- **SEC-012** [P1] The daily job `platform.region.assert` must compare the location of every server, volume, bucket, AI route and mail route with the register and raise `platform.region_violation` on a mismatch.
- **SEC-013** [P1] Every public claim about data location must be the statement of section 4.4, with its exceptions and no others.
- **SEC-014** [P1] Zero data retention and the disabled training option of each AI provider must be confirmed in writing and recorded in the register before the first call with shopper data.
- **SEC-015** [P1] A new direct sub-processor must get a new register version and the 30-day notice of TRU-063; a change in a sub-processor's own chain must be announced within 3 working days of its notice to us.
- **SEC-016** [P3] A connector that sends personal data to a service outside the register must stay off until an owner attests that service as the merchant's own processor, naming its country.

### 3.4 Measures and isolation

- **SEC-017** [P0] Every network leg that carries personal data must be encrypted, database, replication, backup and load-balancer-to-application traffic included, because Hetzner's private networks do not encrypt.
- **SEC-018** [P0] Database storage, WAL archives and backups must be encrypted at rest with keys held neither on the encrypted disk nor in the backup bucket.
- **SEC-019** [P0] Every carrier of tenant data outside PostgreSQL must follow the checklist of section 4.8, and the isolation suite must cover caches, object keys, queue payloads and rate-limit keys.
- **SEC-020** [P0] Production personal data must exist only in production; staging, development, CI, fixtures, tickets, pull requests and coding-agent prompts must hold synthetic data only.
- **SEC-021** [P1] Every read of one person's stored data by a member, an operator or a signed-in shopper must write the audit event `data.personal.read`, at most one per actor, subject and hour.
- **SEC-022** [P1] HTTP access logs must carry `request_id`, `shop_id`, route id, `auth_method`, `kid`, `actor_kind`, `actor_id` and `ip_hash`, and must be kept 90 days.
- **SEC-023** [P1] The monthly restore drill and the quarterly review of operator access must each leave a `platform_audit_log` row with result, so an auditor can see them.

### 3.5 Privacy by design in code

- **SEC-024** [P0] Logs, metrics, traces and error reports must hold no `contact`, `content` or `sensitive` value, no Shopify customer id, order name or raw IP address; a redaction test must cover every sink.
- **SEC-025** [P0] Error reports must be scrubbed inside the SDK hook for e-mail patterns, Shopify search phrases such as `email:"…"`, bearer tokens and link-token path segments before leaving the process.
- **SEC-026** [P0] Metric labels must be limited to shop id, role, module, route id, call site, queue and outcome code.
- **SEC-027** [P1] A model input must contain only the classes section 4.9 allows for its call site, proved by one fixture test per call site.
- **SEC-028** [P1] No need key, structured field, profile summary or analysis label may name a special category of Art. 9 GDPR; the pack check and the profile check must reject one.
- **SEC-029** [P1] The widget, the merchant app and every mail must load no third-party script, font, pixel or tracker; the website may run only self-hosted, cookieless Umami.
- **SEC-030** [P1] Product analytics must be counts written by our own servers into our own tables; no device identifier may be read or stored for measurement without the shop's consent signal (WGT-045).

### 3.6 Data-subject rights and incidents

- **SEC-031** [P1] Every right of section 4.10 must have a path the merchant can run without support, finishing inside the deadline stated there.
- **SEC-032** [P1] A suspected incident must become a `security_incidents` row within 1 hour of a person seeing its signal.
- **SEC-033** [P1] `pnpm ops:incident-scope` must list, for a time window and any of credential type, key id, route, actor or shop, every affected shop with persons and data classes touched.
- **SEC-034** [P1] The owners and admins of each affected shop must receive the notice of section 7 by mail and in the app within 24 hours of confirming that the shop is affected.
- **SEC-035** [P1] A notice must carry the content of Art. 33(3) GDPR as far as known, must not wait for a complete investigation, and must be updated at least every 72 hours until closed.
- **SEC-036** [P1] Every incident, including one judged not notifiable, must stay in the register with facts, effects, measures and decision for 5 years.

### 3.7 Impact assessment, profiling, AI Act

- **SEC-037** [P1] The legal centre must offer the pre-filled impact assessment of section 4.12 per shop and language, rendered by [`15-trust.md`](./15-trust.md).
- **SEC-038** [P1] Our own assessment (section 4.12) must be reviewed before each launch gate and whenever a model role, data class or play kind is added.
- **SEC-039** [P1] The product must take no solely automated decision with legal or similarly significant effect on a person, and must compute no price for an individual person.
- **SEC-040** [P2] Every mail whose draft came from a model, edited or not, must carry the marker of section 4.13 in its header and its HTML part, with the header signed by DKIM.
- **SEC-041** [P1] The AI-literacy material of section 4.13 must exist in German and English before the first staff user approves, attests or publishes (TRU-067).
- **SEC-042** [P4] A generated image must carry signed provenance metadata, an imperceptible watermark and a visible label.

### 3.8 Security programme

- **SEC-043** [P0] A new library must be pinned exactly, at least 7 days old unless it is a security fix, under an allowed licence, and free of telemetry or with telemetry switched off.
- **SEC-044** [P0] CI must block a merge on a critical or high finding of OSV-Scanner or Grype that has a fix.
- **SEC-045** [P0] A vulnerability in production must be fixed or mitigated within 72 hours when critical or exploited, 7 days when high, 30 days when medium.
- **SEC-046** [P1] `/.well-known/security.txt` must be served on `www.{{domain}}` and `api.{{domain}}` with contact `security@{{domain}}`, an expiry date and the policy URL.
- **SEC-047** [P1] The injection set of ADV-066 must include exfiltration cases (another person's data, another shop's data, links, encoded secrets), and a bypass must block the release.
- **SEC-048** [P3] An external penetration test of the scope of section 4.18 must be completed, and every finding rated medium or higher fixed and retested, before the listing becomes public.

### 3.9 Gates and clearances

- **SEC-049** [P1] A launch gate must not open before every line of its checklist in section 4.19 is ticked with evidence in the pull request that opens it.
- **SEC-050** [P1] Until a question of section 10 is answered, the build must use its stated default and must not anticipate a more permissive answer.
- **SEC-051** [P1] A lawyer's platform-wide answer must be a `legal_clearances` row; `proof.pooling` must refuse to turn on without a `cleared` row for `pooling.anonymisation`.
