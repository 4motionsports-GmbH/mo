# 03 — Data model

> **Owner of:** every table, column, key and index; the classification of personal data per column; the retention class and the erasure behaviour per table.
> **Not here:** behaviour — what writes a row, when and why belongs to the owner chapter named in each table's head; the reasons for a retention window ([`15-trust.md`](./15-trust.md)); the interfaces ([`04-api.md`](./04-api.md)).

This chapter is the final table registry of [`01-foundation.md`](./01-foundation.md) section 9. Where a chapter's own table summary differs from it, this chapter wins and the difference is listed in section 17 (reconciliation notes); what no chapter defined and this chapter had to define is listed in section 18.

## 1. Conventions

The rules of [`01-foundation.md`](./01-foundation.md) section 6 (tenancy), section 7 (conventions) and section 9 (registry) apply to every table. They are stated here once, in the form the tables below use; a table repeats only what differs.

| Topic | Rule |
| --- | --- |
| Tenant table | `shop_id uuid not null` is the first column, the first column of the primary key and of every index that serves tenant queries. Row-level security is enabled and forced with the policy `tenant_isolation` of 01 §6. The foreign key `shop_id -> shops.id` (on delete no action) exists on every tenant table and is not repeated per table; the purge removes rows through the purge plan (section 16), and a `shops` row is never deleted. |
| Platform table | No `shop_id`. Listed in section 7 and in `packages/db/platform-tables.ts`, which the migration check reads. Work through `app_platform` names a reason and is audited (`auth.platform_access`, 01 §6). |
| Primary key | `(shop_id, id)` for a tenant table and `id` for a platform table, unless the table names another key; a one-to-one table uses its parent's key. A foreign key between tenant tables is composite, `(shop_id, x_id) -> table (shop_id, id)`, so that no row can point into another shop. |
| Ids | `id uuid not null default uuidv7()` (PostgreSQL 18, [`40-infrastructure.md`](./40-infrastructure.md)). A Shopify id is `shopify_<thing>_id bigint`, the numeric part of the global id. |
| Time | `timestamptz` in UTC; a calendar day is `date`. Every table has `created_at timestamptz not null default now()`; a table whose rows change also has `updated_at timestamptz not null default now()`, set by every update. An insert-only table has no `updated_at`. |
| Money | `<name>_minor bigint` in minor units plus `currency char(3)` (ISO 4217); AI cost is `<name>_micro_eur bigint`. |
| Enumerations | `text` with a CHECK constraint; the Notes list the values ("CHECK `a`, `b`"). A key whose values live in a code registry (setting keys, flag keys, audit events, alert codes, notification types, plan ids, event names) is `text` with the format CHECK `^[a-z0-9_]+(\.[a-z0-9_]+)*$` and is validated against the registry named in its note on every write, so a new key needs no migration. |
| JSON | `jsonb`. The Notes give the shape; the owning module validates it with a Zod schema on every write. JSON never holds a value of a stricter PII class than its column. |
| Hashes | `bytea`, 32 bytes. `email_hash`: HMAC-SHA-256 under `KEY_EMAIL_HASH` ([`21-auth.md`](./21-auth.md) 4.9) over the normalised address (trimmed, lower case). `ip_hash`: HMAC-SHA-256 under `KEY_IP_HASH`, which rotates every 90 days without keeping the old key, so values compare only within one key period. `token_hash`, `code_hash`, `secret_hash`, `identifier_hash`: SHA-256 of a random value of at least 128 bits or of a keyed identifier; the value itself is never stored. |
| Encrypted columns | `bytea` holding the envelope `v1.<dek id>.<nonce>.<ciphertext>` of 21 §4.9 under the shop's data key (`shop_keys`), associated data `shop_id ‖ table ‖ column ‖ row id`, so a ciphertext copied elsewhere does not decrypt. The column keeps its owner chapter's name; its note says "Encrypted"; its PII class is that of the plaintext. A secret without a shop (TOTP) is encrypted with the active KEK in the same format, the KEK id in place of the data-key id. |
| Personal data | Every column carries `comment on column … is 'pii:<class>'` with a class of 1.1; the schema check fails on a column without one ([`41-privacy-security.md`](./41-privacy-security.md) 4.2). The PII column of each table gives the class. |
| Test data | A table whose rows feed numbers carries `is_test boolean not null default false` (01 §7). |
| References to people | A staff reference (`*_by`, `member_id`, `membership_id`) holds a `memberships.id` of the same shop; an operator reference (`operator_id`, and `*_by` on platform tables) holds an `auth.users.id` of kind `operator`; a column that can name several kinds of actor is the pair `actor_kind` + `actor_id text`, as in `audit_log`. A note says where a column differs. |
| Phase | The phase in a table's head is the phase in which the table is created; a column with its own tag arrives in that phase, by a later forward-only migration. |
| Retention | The table's class of 1.2. `fixed: <window>` names the window the owner chapter states; "until purge" means the row lives as long as the shop's data. |
| Erasure and purge | "On erasure of a person" is the treatment `trust.erasePerson` applies through the module's `erasePersonData` ([`15-trust.md`](./15-trust.md) 4.11). Every tenant table is emptied by `trust.purgeShop` through the modules' `purgeShopData` (15 §4.14). Section 16 lists both for every table. |

### 1.1 Classes of personal data

From [`41-privacy-security.md`](./41-privacy-security.md) 4.2.

| Class | Holds | Storage | Logs, metrics, errors | Model input |
| --- | --- | --- | --- | --- |
| `none` | No personal data: catalog, settings, counts, shop ids | Plain | Allowed | Allowed |
| `identifier` | Our uuids of persons, keyed hashes (`email_hash`, `ip_hash`, `search_token_hashes`), Shopify customer and staff ids, order names, encrypted IP addresses of consent evidence | Hashes keyed per purpose ([`21-auth.md`](./21-auth.md) 4.9) | Our uuids and `ip_hash` only | Never (ADV-059) |
| `contact` | Names and e-mail addresses | Shoppers' and customers': encrypted (SEC-008); staff's and merchants': plain behind access control | Never | Never, except a customer's first name through `recall_customer_context` ([`11-advisor.md`](./11-advisor.md) 4.9) |
| `content` | Text people wrote, or a model wrote about them: messages, mail bodies, notes, summaries | Plain behind row-level security on encrypted disks, unless the table encrypts it | Never | Only the fields the call site's owner allows (41 §4.9) |
| `behaviour` | Events, outcomes, need keys, facts, order lines | Plain | Counts without a subject id | Need keys and aggregates as allowed |
| `sensitive` | Data of Art. 9 or 10 GDPR as a field | Forbidden (SEC-006): no column may have this class | — | — |

Free text may hold special-category data a person volunteers; it stays `content` and is never extracted (SEC-028).

### 1.2 Retention classes

From [`15-trust.md`](./15-trust.md) 4.12. A window of 0 disables a class's deletion; an empty, negative or non-numeric window falls back to the default; no value deletes everything (TRU-053). `trust.retention.run` runs nightly per shop, batch by batch, one step per class; a `contact` deletion runs `trust.erasePerson` with trigger `retention`, which writes no suppression. The platform tables and the audit tables are deleted by `platform.retention.run` (15 §4.12, TRU-070), the audit tables only through `audit_purge` (01 §6).

| Class | Tables (owner) | Anchor | Default | Merchant range (days or months) |
| --- | --- | --- | --- | --- |
| `conversation` | `visitors`, `conversations` and their analysis tables ([`11`](./11-advisor.md)) | Last activity | 180 days | 30–730, 0 |
| `contact` | `customers` without order, Shopify id, consent or open request ([`14`](./14-customers.md)) | Last activity | 12 months | 3–36, 0 |
| `consent_evidence` | `consent_events`, `doi_requests`, the `doi_confirm` rows of `outbound_messages` | End of the consent | 36 months | 12–120, 0 |
| `outreach_work` | Desk items, drafts, outbound messages with bodies, campaign recipients ([`16`](./16-outreach.md), [`17`](./17-messaging.md)) | Final state or send | 12 months | 6–36, 0 |
| `outreach_history` | Signals, discount codes, holdout assignments ([`16`](./16-outreach.md)) | Creation or end | 24 months | 12–60, 0 |
| `metering` | `ai_calls`, `ai_budgets` ([`11`](./11-advisor.md)) | Creation | 24 months | Fixed |
| `dsr` | `dsr_requests`, person-export rows | Closing | 36 months | Fixed |
| `raw_payload` | Payloads in `webhook_inbox` ([`10`](./10-shopify-app.md)) | Processing | 7 days | Fixed |
| `mirror` | Tables that mirror Shopify: rows follow Shopify (delete webhooks, reconcile) and erasure, and go with the purge | Shopify's state | — | — |
| `fixed` | Tables whose owner chapter states a window, written `fixed: <window>`; "until purge" when the rows live as long as the shop's data | As stated | As stated | Fixed |

Suppressions, attestations, consent texts and agreements stay until purge (15 §4.12).

## 2. Overview

Platform tables are marked ᴾ; every other table is a tenant table. A phase tag marks a table that arrives after Phase 1.

| Area | Section | Tables | Owner chapters |
| --- | --- | --- | --- |
| Tenancy and access | 3 | `organizations`ᴾ, `shops`, `shop_installations`, `auth.users`ᴾ, `auth.auth_sessions`ᴾ, `auth.auth_passkeys`ᴾ, `auth.auth_verifications`ᴾ, `auth.auth_two_factors`ᴾ, `memberships`, `invitations`, `identity_link_codes`, `shop_keys`, `api_keys` [P3], `audit_log`, `platform_audit_log`ᴾ, `rate_limit_buckets`ᴾ | [`10`](./10-shopify-app.md) (`shops`, `shop_installations`); [`21`](./21-auth.md) (the rest) |
| Configuration | 4 | `shop_settings`, `shop_settings_history`, `feature_flags`ᴾ, `shop_feature_flags`, `attestations`, `brand_tokens`, `member_preferences` | [`01`](./01-foundation.md) (settings, flags); [`15`](./15-trust.md) (`attestations`); [`17`](./17-messaging.md) (`brand_tokens`); [`19`](./19-admin-app.md) (`member_preferences`) |
| Billing | 5 | `subscriptions`, `usage_periods`, `usage_events`, `top_ups`, `trial_grants`ᴾ [P3]; reserved for P4: `partners`ᴾ, `partner_ledger`ᴾ | [`22`](./22-billing.md) |
| Integration and operations | 6 | `webhook_inbox`, `outbox_events`, `shopify_outbox`, `sync_runs`, `webhook_endpoints` [P3], `webhook_deliveries` [P3], `alerts`, `notifications`, `capacity_limits`ᴾ, `platform_deadlines`ᴾ, `infra_inventory`ᴾ, `onboarding_states`, `onboarding_steps`, `onboarding_assists`, `onboarding_metrics`ᴾ, `legal_clearances`ᴾ, `security_incidents`ᴾ, `incident_notices`, `support_requests`, `status_incidents`ᴾ, `site_requests` | [`01`](./01-foundation.md), [`10`](./10-shopify-app.md), [`19`](./19-admin-app.md), [`20`](./20-onboarding.md), [`30`](./30-site.md), [`31`](./31-docs.md), [`40`](./40-infrastructure.md), [`41`](./41-privacy-security.md) |
| Catalog | 8 | `products`, `product_variants`, `collections`, `product_collections`, `catalog_markets`, `variant_prices`, `product_documents`, `shop_pages`, `catalog_sync_state` | [`13`](./13-brain.md) |
| Brain | 9 | `brain_versions`, `brain_items`, `brain_sources`, `interview_sessions`, `interview_answers`, `rehearsal_runs`, `rehearsal_conversations`, `answer_queue_items`, `finder_flows` [P3], `packs`ᴾ, `shop_packs`, `eval_sets`, `eval_cases`, `eval_runs`, `eval_results`, `change_log` | [`13`](./13-brain.md) |
| Advisor | 10 | `visitors`, `conversations`, `messages`, `need_profiles`, `conversation_analyses`, `conversation_feedback`, `handovers`, `ai_calls`, `ai_budgets`, `recommendations`, `widget_releases`ᴾ | [`11`](./11-advisor.md); [`12`](./12-widget.md) (`widget_releases`) |
| Proof | 11 | `attribution_tokens`, `attributions`, `experiments`, `experiment_assignments`, `experiment_results`, `metric_snapshots`, `reports`, `pooled_contributions`, `benchmarks`ᴾ, `improvement_suggestions`, `storefront_daily`, `shop_annotations`, `mail_ratings` | [`18`](./18-proof.md) |
| Customers | 12 | `customers`, `customer_identities`, `orders`, `order_lines`, `refunds`, `customer_facts`, `shop_measurements`, `xray_reports`, `customer_profiles`, `merge_candidates` | [`14`](./14-customers.md) |
| Trust | 13 | `consent_events`, `consent_texts`, `doi_requests`, `suppressions`, `jurisdiction_policies`ᴾ, `dsr_requests`, `erasure_tombstones`, `retention_policies`, `retention_runs`, `exports`, `processing_agreements`, `trust_journal` | [`15`](./15-trust.md) |
| Outreach | 14 | `plays`ᴾ, `shop_plays`, `signals`, `desk_items`, `drafts`, `approvals`, `campaigns`, `campaign_recipients`, `outbound_messages`, `message_events`, `links`, `discount_codes`, `holdout_assignments`, `integration_connections` [P3], `integration_outbox` [P3] | [`16`](./16-outreach.md); [`17`](./17-messaging.md) (`message_events`, `links`) |
| Messaging | 15 | `sending_domains`, `sender_identities`, `link_hosts`, `mail_templates`, `mail_images`, `sending_pauses`, `platform_messages`ᴾ, `parked_zones`ᴾ [P2] | [`17`](./17-messaging.md) |

The queue keeps its own schema (`pg-boss`); it is on the allow-list (section 7) and holds ids and payloads without personal data ([`41-privacy-security.md`](./41-privacy-security.md)).

### 2.1 Relationships per area

- **Tenancy and access.** `organizations` 1–n `shops`. A shop has one `shop_installations` row, its data keys in `shop_keys`, and `memberships`, `invitations`, `identity_link_codes`, `api_keys` and `audit_log` rows. A membership names either an `auth.users` row (an account) or a Shopify staff id, never both. An account has `auth.auth_sessions`, `auth.auth_passkeys` and at most one `auth.auth_two_factors` row; `auth.auth_verifications` stands alone, keyed by a hash. `platform_audit_log` and `rate_limit_buckets` belong to no shop.
- **Configuration.** A shop has `shop_settings` rows (one per key, each change one `shop_settings_history` row), `shop_feature_flags` overrides of `feature_flags` keys, `attestations` and one `brand_tokens` row. A membership has at most one `member_preferences` row.
- **Billing.** A shop has a chain of `subscriptions` (linked by `replaces_id`); `usage_periods` per meter and window, each with `usage_events` and `top_ups`; a period of the Free plan has no subscription. `trial_grants` is keyed by the Shopify shop id and outlives the shop.
- **Integration and operations.** Per shop: `webhook_inbox` (in), `outbox_events` (domain events) and `shopify_outbox` (writes to Shopify), `sync_runs`, `alerts` and `notifications`, `onboarding_states` 1–n `onboarding_steps` and `onboarding_assists`, `incident_notices` per `security_incidents` row, `support_requests`; from P3 `webhook_endpoints` 1–n `webhook_deliveries`, each delivery naming an `outbox_events` row. `site_requests` rows exist only under the internal shop. Platform: `capacity_limits`, `platform_deadlines`, `infra_inventory`, `onboarding_metrics`, `legal_clearances`, `security_incidents`, `status_incidents`.
- **Catalog.** `products` 1–n `product_variants` 1–n `variant_prices`, one per `catalog_markets` row; `products` n–m `collections` through `product_collections`; `products` 1–n `product_documents`, one per language; `shop_pages` and `catalog_sync_state` per shop.
- **Brain.** `brain_versions` 1–n `brain_items`; `brain_sources`; `interview_sessions` 1–n `interview_answers`; `rehearsal_runs` 1–n `rehearsal_conversations`; `answer_queue_items`; platform `packs` n–m shops through `shop_packs`; `eval_sets` 1–n `eval_cases` and 1–n `eval_runs` 1–n `eval_results`; `change_log`; from P3 `finder_flows`.
- **Advisor.** `visitors` 1–n `conversations` 1–n `messages`; per conversation one `need_profiles` and one `conversation_analyses` row and n `recommendations`, `handovers` and `conversation_feedback` rows; `ai_calls` meters every provider request against `ai_budgets`. `widget_releases` is platform data.
- **Proof.** `attribution_tokens` feed `attributions`, one per order; `experiments` 1–n `experiment_assignments` and `experiment_results`; `metric_snapshots`, `reports`, `improvement_suggestions`, `storefront_daily`, `shop_annotations` and `mail_ratings` per shop; `pooled_contributions` feed the platform's `benchmarks`.
- **Customers.** `customers` 1–n `customer_identities` and `orders` 1–n `order_lines` and `refunds`; per customer one `customer_facts` and at most one `customer_profiles` row; `merge_candidates` pairs two customers; `shop_measurements` and `xray_reports` per shop.
- **Trust.** `consent_texts` 1–n `consent_events` of customers; `doi_requests`; `suppressions`; platform `jurisdiction_policies`; `dsr_requests` with their `exports`; `erasure_tombstones`; `retention_policies` and `retention_runs`; `processing_agreements` with their `attestations`; `trust_journal`.
- **Outreach.** Platform `plays` 1–n `shop_plays`; `signals` lead to `desk_items` 1–n `drafts` with `approvals`; `campaigns` 1–n `campaign_recipients`; `outbound_messages` 1–n `message_events` and `links`; `discount_codes`; `holdout_assignments`; from P3 `integration_connections` 1–n `integration_outbox`.
- **Messaging.** `sending_domains` 1–n `sender_identities`; `link_hosts`; `mail_templates` and `mail_images`; `sending_pauses`; platform `platform_messages`.

## 3. Tenancy and access

A shop is one Shopify store and the unit of isolation, billing and deletion; every shop belongs to one organization; people reach a shop through memberships ([`01-foundation.md`](./01-foundation.md) §6, [`21-auth.md`](./21-auth.md) 4.5). The tables in schema `auth` are those of Better Auth, renamed and extended by [`21-auth.md`](./21-auth.md) 4.3; Shopify staff have memberships but no `auth.users` row.

### `organizations`
The commercial owner of one or more shops, created with its first shop. Owner: [`21-auth.md`](./21-auth.md) (created by the install flow of [`10-shopify-app.md`](./10-shopify-app.md) 4.3; extra shops linked from P3 by [`22-billing.md`](./22-billing.md) 4.12). Platform table (it groups shops, so it cannot carry one `shop_id`). Retention class: `fixed`: kept; the purge of its last shop sets `name` to null. On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | none | |
| `name` | text | yes | — | none | The first shop's name, copied by `shop.install`; an operator may change it when linking shops [P3] |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`id`); unique none; foreign keys none; indexes none beyond the key. An organization grants nothing (21 §4.5); tenant code reads only the row its shop names.

### `shops`
One Shopify store: identity, Shopify-derived settings and lifecycle state. Owner: [`10-shopify-app.md`](./10-shopify-app.md) (`token_epoch`, `storefront_origins`: [`21-auth.md`](./21-auth.md); `holdout_salt`: [`16-outreach.md`](./16-outreach.md); purge columns: [`15-trust.md`](./15-trust.md)). Tenant table: the root of every tenant row; its policy is that of 01 §6 with `id` in place of `shop_id` (section 7). Retention class: `fixed`: the row is never deleted; the purge sets every nullable column except `domain_hash` and `purged_at` to null (15 §4.14). On erasure of a person: not personal (`contact_email` is the shop's business address and goes with the purge). Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | none | The shop id, `shop_id` of every tenant row |
| `organization_id` | uuid | no | — | none | |
| `shopify_shop_id` | bigint | yes | — | none | Set by `shop.install`; null for the internal shop |
| `myshopify_domain` | text | yes | — | none | `<name>.myshopify.com` in lower case, from the ID token's `dest` at the first upsert (10 §4.3); null only for the internal shop and after the purge |
| `primary_domain` | text | yes | — | none | The storefront's primary domain; [`17-messaging.md`](./17-messaging.md) derives the sending domain from it |
| `name` | text | yes | — | none | Shop name |
| `contact_email` | text | yes | — | contact | The shop's contact address from Shopify; recipient of the export link when no owner membership has an address (21 §4.7) and default of `mail.reply_to` (17). Section 18 |
| `currency` | char(3) | yes | — | none | Shop currency |
| `iana_timezone` | text | yes | — | none | Applied at the edges: schedules, send window, display (01 §7) |
| `primary_locale` | text | yes | — | none | BCP 47 |
| `country_code` | char(2) | yes | — | none | ISO 3166-1 alpha-2; decides `country_not_served`; the onboarding waits for it ([`20-onboarding.md`](./20-onboarding.md) 4.3) |
| `shopify_plan` | text | yes | — | none | Shopify's plan name as reported |
| `is_development` | boolean | no | `false` | none | Development store; read by billing ([`22-billing.md`](./22-billing.md)) |
| `is_internal` | boolean | no | `false` | none | A platform shop: AI work without a merchant, platform alerts and notices, website requests, mails without a shop (01 §9) |
| `status` | text | no | `'installing'` | none | CHECK `installing` (first upsert, before `shop.install` ran), `active`, `country_not_served`, `switching` (Data Act switch: `active` until `switching_transition_ends_at`, then read-only and free, 41 §4.17), `suspended` [P2] (an `operator_admin` stopped the shop for a breach of the terms, 10 §5), `offboarding` (uninstalled, before the purge), `purged`. The job wrapper checks it before every step (10 §4.12). `installing` and `switching`: section 18 |
| `slug` | text | yes | — | none | Set once by `shop.install`: the myshopify subdomain, lower case, reduced to `[a-z0-9-]`, at most 30 characters including a number appended on collision; the reserved slugs of 10 §5 are refused. Names the link host `<slug>.{{link_domain}}`; null after the purge |
| `token_epoch` | integer | no | `0` | none | Raised by 1 to kill every bootstrap token of the shop within 30 seconds (21 §4.6) |
| `storefront_origins` | text[] | no | `'{}'` | none | `https://` origins of the shop's storefront domains (myshopify, primary and further domains Shopify reports), refreshed by `shop.install` and `shop/update`; the widget API refuses any other `Origin` (AUT-059) |
| `holdout_salt` | bytea | no | — | none | 32 random bytes written at the first upsert, never changed; buckets of `holdout_assignments` (16 §4.13) |
| `switching_notice_at` | timestamptz | yes | — | none | Time of the owner's switching notice under the Data Act (`announce_switch`); with it `status` is `switching` (a `suspended` shop stays `suspended`, 10 §5) until a withdrawal or the uninstall (41 §4.17). Section 18 |
| `switching_transition_ends_at` | timestamptz | yes | — | none | End of the transition the owner chose with the notice, at most 30 days after it; set and cleared with `switching_notice_at` (41 §4.17) |
| `purge_due_at` | timestamptz | yes | — | none | The purge order: set to uninstall + 28 days by `shop/redact` or, after 72 hours without it, by 10 (SHP-054); cleared by a reinstall. Section 18 |
| `domain_hash` | bytea | yes | — | none | Written by the purge: SHA-256 of the lower-case `myshopify_domain` (a public business name, so no key is needed) |
| `purged_at` | timestamptz | yes | — | none | Set by `trust.purgeShop` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`id`); unique (`myshopify_domain`) where not null; unique (`shopify_shop_id`) where not null; unique (`slug`) where not null; foreign keys (`organization_id` -> `organizations.id`, on delete restrict); indexes (`status`), (`purge_due_at`) where not null; checks: `is_internal` or `myshopify_domain` is not null or `status = 'purged'`; `slug ~ '^[a-z0-9-]{1,30}$'`; `purged_at` is not null exactly when `status = 'purged'`; `switching_notice_at` and `switching_transition_ends_at` are both null or both set. A purged slug may be taken by a later shop, because every link token names its shop and a purged shop answers 410 `shop_gone` (TRU-061).

### `shop_installations`
The app installation of one shop: granted scopes and the encrypted Shopify token pair with its lease. Owner: [`10-shopify-app.md`](./10-shopify-app.md) (token columns: [`21-auth.md`](./21-auth.md) 4.8). Tenant table. Retention class: `fixed`: until purge; the token columns are nulled at uninstall (SHP-052). On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key; primary key |
| `app_client_id` | text | no | — | none | Client id of the Shopify app record installed (production, staging or a pilot record); selects the only secret that verifies this shop's credentials (21 AUT-067) |
| `status` | text | no | `'active'` | none | CHECK `active`, `uninstalled` |
| `granted_scopes` | text[] | no | `'{}'` | none | Scopes Shopify reports at install and by `app/scopes_update` |
| `access_token_enc` | bytea | yes | — | none | Encrypted offline access token; null when `token_state` is `none` or `revoked` |
| `refresh_token_enc` | bytea | yes | — | none | Encrypted refresh token; null with the access token |
| `key_id` | uuid | yes | — | none | The data key (`shop_keys.id`) of both envelopes; lets a key rotation find the rows |
| `access_token_expires_at` | timestamptz | yes | — | none | Refreshed on demand below 120 seconds of validity (AUT-045) |
| `refresh_token_expires_at` | timestamptz | yes | — | none | The daily refresh alerts before it is reached (`auth.refresh_expiring`; 21 states 30 days in 4.8 and 7 days in §6) |
| `token_state` | text | no | `'none'` | none | CHECK `none` (row created at install, no pair yet; 10 §4.3 step 3), `ok`, `refresh_failing` (3 failed refreshes in a row), `reauth_required`, `revoked` (21 §4.8) |
| `consecutive_failures` | integer | no | `0` | none | Failed refreshes in a row; reset by a success |
| `token_lease_until` | timestamptz | yes | — | none | The lease of AUT-044: set to now + 30 seconds by one conditional update; null when free |
| `token_lease_owner` | text | yes | — | none | Process or job that holds the lease, for diagnosis |
| `throttled_until` | timestamptz | yes | — | none | Shared rate gate (10 §4.8): deferred Shopify work restarts then |
| `installed_at` | timestamptz | no | `now()` | none | Last install or reinstall |
| `uninstalled_at` | timestamptz | yes | — | none | Cleared by a reinstall |
| `last_webhook_at` | timestamptz | yes | — | none | Last verified Shopify webhook; silence alarm (SHP-035) |
| `last_bootstrap_at` | timestamptz | yes | — | none | Last valid widget bootstrap; proves the theme embed is active (10 §4.11) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`); unique none; foreign keys (`shop_id`, `key_id`) -> `shop_keys` (`shop_id`, `id`), on delete restrict; indexes (`token_state`) where `token_state <> 'ok'`, (`refresh_token_expires_at`); checks: `access_token_enc` and `refresh_token_enc` are both null or both set.

### `auth.users`
An account of ours: an invited or agency user, or an operator. Owner: [`21-auth.md`](./21-auth.md). Platform table (a person may hold memberships in several shops, and operators belong to none). Retention class: `fixed`: an account without an active membership is deleted after 30 days by `platform.auth.cleanup` (hourly, AUT-069); a disabled operator account 24 months after `disabled_at` (default, 21 §10 item 6). On erasure of a person: not reached by `trust.erasePerson`, which serves shoppers; a staff member's erasure (21 §8) replaces `display_name` by „Removed user“ and the account is deleted with its last membership as above. Phase: [P0] (operators; accounts of invited users from P2).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | identifier | |
| `email` | text | no | — | contact | Normalised address (trimmed, lower case); plain, staff data behind access control |
| `email_hash` | bytea | no | — | identifier | Key of the bucket `auth.link.request` |
| `email_verified` | boolean | no | `false` | none | |
| `display_name` | text | yes | — | contact | |
| `locale` | text | yes | — | none | BCP 47; language of the console and of mails to this person |
| `kind` | text | no | — | none | CHECK `account`, `operator` |
| `operator_role` | text | yes | — | none | CHECK `operator`, `operator_admin`; set exactly when `kind = 'operator'` |
| `disabled_at` | timestamptz | yes | — | none | A disabled user cannot sign in; no rate limit ever sets it |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`id`); unique (`email`), (`email_hash`); foreign keys none; indexes none beyond the keys; checks: (`kind = 'operator'`) = (`operator_role` is not null).

### `auth.auth_sessions`
One own session of an account or operator, with its assurance and, for operators, an impersonation. Owner: [`21-auth.md`](./21-auth.md). Platform table (sessions of the console and the ops console span shops). Retention class: `fixed`: deleted 30 days after `expires_at` (`platform.auth.cleanup`). On erasure of a person: delete (with the account). Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | identifier | |
| `user_id` | uuid | no | — | identifier | |
| `realm` | text | no | — | none | CHECK `app` (`app.{{domain}}`), `ops` (`ops.{{domain}}`); must match the host |
| `token_hash` | bytea | no | — | identifier | SHA-256 of the cookie's session token |
| `assurance` | text | no | `'email'` | none | CHECK `email` (e-mail link only), `strong` (passkey, or link plus TOTP or recovery code) |
| `strong_at` | timestamptz | yes | — | none | Last step-up |
| `active_shop_id` | uuid | yes | — | none | The shop the console shows; cleared at uninstall |
| `acting_shop_id` | uuid | yes | — | none | Impersonation by an operator (21 §4.4) |
| `acting_role` | text | yes | — | none | CHECK `viewer`, `editor` (`editor` only for `operator_admin`) |
| `acting_reason` | text | yes | — | content | At least 10 characters |
| `acting_until` | timestamptz | yes | — | none | Start + 60 minutes |
| `ip_hash` | bytea | yes | — | identifier | |
| `user_agent_family` | text | yes | — | none | Browser family only |
| `last_seen_at` | timestamptz | no | `now()` | none | Idle limit: 7 days (`app`), 30 minutes (`ops`) |
| `expires_at` | timestamptz | no | — | none | Absolute limit: 30 days (`app`), 12 hours (`ops`) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`id`); unique (`token_hash`); foreign keys (`user_id` -> `auth.users.id`, on delete cascade; `active_shop_id` -> `shops.id`, on delete set null; `acting_shop_id` -> `shops.id`, on delete set null); indexes (`user_id`), (`expires_at`); checks: the four `acting_*` columns are all null or all set, and set only when `realm = 'ops'`; `char_length(acting_reason) >= 10`.

### `auth.auth_passkeys`
One WebAuthn credential of a user. Owner: [`21-auth.md`](./21-auth.md). Platform table (belongs to a user, not a shop). Retention class: `fixed`: deleted with the user or by a reset (AUT-019). On erasure of a person: delete (with the account). Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | none | |
| `user_id` | uuid | no | — | identifier | At most 10 per user |
| `credential_id` | text | no | — | identifier | base64url credential id |
| `public_key` | bytea | no | — | none | COSE public key |
| `counter` | bigint | no | `0` | none | Signature counter |
| `transports` | text[] | no | `'{}'` | none | As the authenticator reports |
| `label` | text | yes | — | none | Name the user gives the passkey |
| `backed_up` | boolean | no | `false` | none | Synced passkey |
| `last_used_at` | timestamptz | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`id`); unique (`credential_id`); foreign keys (`user_id` -> `auth.users.id`, on delete cascade); indexes (`user_id`). The relying-party id is the host, so a credential of `app` never works on `ops` (21 §4.3).

### `auth.auth_verifications`
A single-use e-mail-link or enrolment token, stored hashed. Owner: [`21-auth.md`](./21-auth.md). Platform table (issued before any shop or session is known). Retention class: `fixed`: deleted 24 hours after `expires_at` (`platform.auth.cleanup`). On erasure of a person: delete. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | none | |
| `identifier_hash` | bytea | no | — | identifier | `email_hash` of the address the link was made for |
| `token_hash` | bytea | no | — | identifier | SHA-256 of the token in the link (AUT-015) |
| `purpose` | text | no | — | none | CHECK `sign_in` (15 minutes), `enrolment` (24 hours after a reset; 30 minutes for an operator's first enrolment). Section 18 |
| `expires_at` | timestamptz | no | — | none | |
| `consumed_at` | timestamptz | yes | — | none | Set by the confirmation page's `POST`; a second use fails |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`id`); unique (`token_hash`); foreign keys none; indexes (`identifier_hash`, `created_at`), (`expires_at`).

### `auth.auth_two_factors`
The TOTP secret and recovery codes of a user. Owner: [`21-auth.md`](./21-auth.md). Platform table (belongs to a user, not a shop). Retention class: `fixed`: deleted with the user or by a reset. On erasure of a person: delete (with the account). Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `user_id` | uuid | no | — | identifier | Primary key |
| `secret_enc` | bytea | no | — | none | TOTP secret, encrypted with the active `KEY_TOTP` key (21 §4.9, never the KEK); re-encrypted by `platform.keys.rewrap` |
| `recovery_code_hashes` | bytea[] | no | `'{}'` | none | SHA-256 of the 10 recovery codes; a used code is removed (single use) |
| `last_step` | bigint | yes | — | none | Last accepted 30-second step; each step is accepted once |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`user_id`); foreign keys (`user_id` -> `auth.users.id`, on delete cascade); indexes none beyond the key.

### `memberships`
A person's right in one shop: a Shopify staff member or an account, with role and status. Owner: [`21-auth.md`](./21-auth.md). Tenant table. Retention class: `fixed`: until purge; invited memberships are suspended at uninstall (AUT-029). On erasure of a person: not reached by `trust.erasePerson`; a staff member's erasure (21 §8) sets `display_name` to „Removed user“ and `contact_email` to null, and audit rows keep the id. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | identifier | Staff reference of every other table |
| `user_id` | uuid | yes | — | identifier | The account; set for an invited or agency user |
| `shopify_user_id` | bigint | yes | — | identifier | The Shopify staff member |
| `role` | text | no | — | none | CHECK `owner`, `admin`, `editor`, `viewer`; matrix in [`19-admin-app.md`](./19-admin-app.md) |
| `status` | text | no | `'active'` | none | CHECK `active`, `suspended`, `removed` |
| `is_shopify_owner` | boolean | no | `false` | none | The store's account owner, from the online token (AUT-009) |
| `display_name` | text | yes | — | contact | Copied from Shopify's profile for staff (AUT-009) or from the account |
| `contact_email` | text | yes | — | contact | Plain; never signs anyone in and never merges staff with an account (21 §4.2) |
| `locale` | text | yes | — | none | BCP 47 |
| `profile_checked_at` | timestamptz | yes | — | none | Last profile copy; repeated every 24 hours (AUT-009) |
| `last_seen_at` | timestamptz | yes | — | none | Read by billing for seats ([`22-billing.md`](./22-billing.md)) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `user_id`) where not null; unique (`shop_id`, `shopify_user_id`) where not null; foreign keys (`user_id` -> `auth.users.id`, on delete set null); indexes (`user_id`) for a user's shop list (read through `db.asPlatform`); checks: exactly one of `user_id` and `shopify_user_id` is set, unless `status = 'removed'`, when both may be null after the account was deleted (section 17).

### `invitations`
An invitation of a person into one shop with a role. Owner: [`21-auth.md`](./21-auth.md). Tenant table. Retention class: `fixed`: deleted 90 days after `closed_at` (`platform.auth.cleanup`). On erasure of a person: delete (a staff member's erasure finds the rows by `email_hash`). Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `email` | text | no | — | contact | Normalised address of the invitee; plain, staff data |
| `email_hash` | bytea | no | — | identifier | |
| `role` | text | no | — | none | CHECK `owner`, `admin`, `editor`, `viewer`; never above the inviter's (AUT-027) |
| `locale` | text | yes | — | none | Language of the invitation mail |
| `token_hash` | bytea | no | — | identifier | SHA-256 of the token in the link; single use (AUT-015) |
| `invited_by` | uuid | no | — | identifier | Membership of the inviter |
| `status` | text | no | `'pending'` | none | CHECK `pending`, `accepted`, `revoked`, `expired` |
| `expires_at` | timestamptz | no | — | none | Creation + 7 days |
| `closed_at` | timestamptz | yes | — | none | When `status` left `pending`; retention anchor. Section 18 |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`token_hash`); foreign keys ((`shop_id`, `invited_by`) -> `memberships` (`shop_id`, `id`), on delete restrict); indexes (`shop_id`, `status`), (`closed_at`) where not null; checks: `closed_at` is null exactly when `status = 'pending'`.

### `identity_link_codes`
The single-use record of a redeemed customer grant, written by every exchange whose grant carries `sc`, so a grant is redeemed at most once. Owner: [`21-auth.md`](./21-auth.md) (link rules: [`14-customers.md`](./14-customers.md) 4.2). Tenant table. Retention class: `fixed`: 30 days (`platform.auth.cleanup`). On erasure of a person: delete (rows of the person's Shopify customer id or visitors). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `code_hash` | bytea | no | — | identifier | SHA-256 of the grant's `jti`; a conflict answers `409 grant_used` |
| `kind` | text | no | `'proxy_grant'` | none | CHECK `proxy_grant` (the App Proxy grant of 21 §4.6). Section 18 |
| `shopify_customer_id` | bigint | no | — | identifier | The grant's `sc` claim |
| `visitor_id` | uuid | no | — | identifier | The visitor the grant was redeemed for |
| `outcome` | text | no | — | none | CHECK `linked`, `renewed`, `handed_over` (the three customer rows of the link table, 21 §4.6). Section 18 |
| `redeemed_at` | timestamptz | no | `now()` | none | |
| `created_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `code_hash`); foreign keys ((`shop_id`, `visitor_id`) -> `visitors` (`shop_id`, `id`), on delete cascade); indexes (`shop_id`, `shopify_customer_id`), (`redeemed_at`).

### `shop_keys`
A shop's data-encryption key, wrapped by a KEK. Owner: [`21-auth.md`](./21-auth.md) 4.9. Tenant table. Retention class: `fixed`: until purge; deleted last by the purge, after every row it encrypts. On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | The `<dek id>` of every envelope it made |
| `wrapped_dek` | bytea | no | — | none | The DEK, XChaCha20-Poly1305 under the KEK, associated data `shop_id ‖ dek_id` |
| `kek_id` | text | no | — | none | Id of the wrapping key `KEK_<id>`; `platform.keys.rewrap` rewraps and updates it |
| `retired_at` | timestamptz | yes | — | none | A retired key decrypts but encrypts nothing new |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`) where `retired_at` is null (one active key per shop); foreign keys none beyond `shop_id`; indexes (`kek_id`), so a KEK rotation can prove no row names the old id.

### `api_keys`
A key of the public API for one shop, stored as a hashed secret. Owner: [`21-auth.md`](./21-auth.md) 4.7. Tenant table. Retention class: `fixed`: until purge; revoked at uninstall. On erasure of a person: not personal. Phase: [P3].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `key_id` | text | no | — | none | The 12-character key id of `shk_<live\|test>_<key id>_<secret>`; selects the row through `db.asPlatform('auth.api_key_lookup')` |
| `mode` | text | no | — | none | CHECK `live`, `test`, from the key's prefix. Section 18 |
| `secret_hash` | bytea | no | — | none | SHA-256 of the 22-character secret, compared in constant time |
| `name` | text | no | — | none | |
| `scopes` | text[] | no | `'{}'` | none | Scopes of the public API ([`04-api.md`](./04-api.md)) |
| `created_by` | uuid | no | — | identifier | Membership; creating a key is `sensitive` |
| `last_used_at` | timestamptz | yes | — | none | |
| `expires_at` | timestamptz | yes | — | none | |
| `revoked_at` | timestamptz | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`key_id`); foreign keys ((`shop_id`, `created_by`) -> `memberships` (`shop_id`, `id`), on delete restrict); indexes (`shop_id`) where `revoked_at` is null (at most 10 active keys per shop, checked on create).

### `audit_log`
The audit trail of one shop: who did what, with which outcome. Owner: [`21-auth.md`](./21-auth.md) (event `data.personal.read`: [`41-privacy-security.md`](./41-privacy-security.md)). Tenant table. Retention class: `fixed`: 24 months. On erasure of a person: keep: rows hold ids and hashes only and stay for their window (15 §4.11). Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `occurred_at` | timestamptz | no | `now()` | none | |
| `actor_kind` | text | no | — | none | CHECK `shopify_staff`, `account`, `operator`, `shopper`, `api_key`, `shopify`, `mail_provider`, `link` (the identity kinds of 21 §4.1), `system` (jobs; section 18) |
| `actor_id` | text | yes | — | identifier | Membership, user, visitor or API key id, or `system:<module>` |
| `impersonator_id` | uuid | yes | — | identifier | The operator acting through an impersonation; shown to the merchant as „Support“ with the reason (AUT-065) |
| `event` | text | no | — | none | Registry key: the events of 04 §19.2 (21 §6 and the module chapters); an event that concerns no shop or several goes to `platform_audit_log` (04 §19.1) |
| `outcome` | text | no | — | none | CHECK `success`, `denied`, `failure` |
| `reason_code` | text | yes | — | none | Error or reason code |
| `target_type` | text | yes | — | none | As 04 §19.2 names per event; for `data.personal.read`: `customer`, `conversation`, `customer_list`, `export` (a website request is read in `platform_audit_log`) |
| `target_id` | text | yes | — | identifier | |
| `request_id` | text | yes | — | none | |
| `ip_hash` | bytea | yes | — | identifier | |
| `details` | jsonb | no | `'{}'` | identifier | Object of ids, codes and counts, never names or addresses; `data.personal.read` adds `surface` (`app`, `widget`, `api`, `ops`); `auth.signature.invalid` adds `count` |
| `reason` | text | yes | — | content | The typed reason of an operator act (ADM-046), copied from `auth_sessions.acting_reason` in a support view (AUT-065), and of `trust.suppression.lifted` (TRU-028); the only free-text column (04 §19.1) |
| `created_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); indexes (`shop_id`, `event`, `occurred_at`), (`shop_id`, `actor_id`, `occurred_at`), (`shop_id`, `target_type`, `target_id`, `occurred_at`). Run-time roles hold only INSERT and SELECT; rows leave only through `audit_purge` (01 §6, AUT-063).

### `platform_audit_log`
The audit trail of actions that touch no single shop or several: platform access, deploys, restores, releases. Owner: [`21-auth.md`](./21-auth.md) (events of [`40-infrastructure.md`](./40-infrastructure.md) and [`42-quality.md`](./42-quality.md)). Platform table (an entry concerns no shop or several). Retention class: `fixed`: 24 months (`platform.retention.run` through `audit_purge`). On erasure of a person: keep: ids only. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | none | |
| `occurred_at` | timestamptz | no | `now()` | none | |
| `actor_kind` | text | no | — | none | CHECK as `audit_log.actor_kind` |
| `actor_id` | text | yes | — | identifier | Operator user id, or `system:<job>` for jobs and CI |
| `impersonator_id` | uuid | yes | — | identifier | |
| `event` | text | no | — | none | Registry key: `auth.platform_access` (written by `db.asPlatform`), `platform.deploy`, `platform.failover`, `platform.restore`, `platform.restore_drill`, `platform.break_glass`, `platform.shell_session`, `platform.db_session`, `platform.secrets_viewed`, `platform.release_promoted`, `platform.release_withdrawn`, `platform.release_rolled_back`, `platform.release_hold_cleared`, and the platform events of 04 §19.3 (operator accounts and sign-ins, key rotation, signature failures before the shop is known, policies, clearances, packs, journal replays, console writes that touch no single shop) |
| `outcome` | text | no | — | none | CHECK `success`, `denied`, `failure` |
| `reason_code` | text | yes | — | none | |
| `target_type` | text | yes | — | none | As 04 §19.3 names per event; `site_request` for `data.personal.read` of a website request on `/requests` (`details.surface` = `ops`) |
| `target_id` | text | yes | — | identifier | |
| `request_id` | text | yes | — | none | |
| `ip_hash` | bytea | yes | — | identifier | |
| `details` | jsonb | no | `'{}'` | identifier | Ids, versions, codes and counts |
| `shop_ids` | uuid[] | no | `'{}'` | none | Shops the action touched; for `auth.platform_access` the `shopIds` passed and every `tx.touchShop(id)`, empty for a scan across shops (`details.scope` = `all_shops`, 01 §6) |
| `reason` | text | yes | — | content | Required for `auth.platform_access`, `platform.break_glass` and operator actions |
| `created_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`id`); indexes (`event`, `occurred_at`), GIN (`shop_ids`). Run-time roles hold only INSERT and SELECT; rows leave only through `audit_purge` (01 §6, AUT-063). A hold of a release is a `platform.release_rolled_back` row without a later `platform.release_hold_cleared` (42 §5).

### `rate_limit_buckets`
Counters of the rate limits, two fixed windows per key. Owner: [`21-auth.md`](./21-auth.md) 4.10. Platform table (an unlogged table; a key may span shops and is needed before the shop is known; keys carry the shop id where the bucket is per shop, 01 §6). Retention class: `fixed`: 24 hours (`platform.auth.cleanup`). On erasure of a person: not reached (keys hold hashes only and expire within 24 hours). Phase: [P0] (buckets `webhook.invalid`, `auth.factor.fail`; the other buckets of 21 §4.10 from P1).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `key` | text | no | — | identifier | `<bucket>:<subject>`; buckets of 21 §4.10 (`proxy.bootstrap`, `widget.session`, `widget.session.shop`, `widget.api`, `auth.link.request`, `auth.factor.fail`, `auth.invite.create`, `export.resend`, `link.invalid`, `webhook.invalid`, `api.key`, `support.request`, `site.challenge`, `site.request`, `site.request.email`); subjects are shop ids, user ids, key ids, `ip_hash` or `email_hash` in hex |
| `window_start` | timestamptz | no | — | none | Start of the fixed window |
| `count` | integer | no | `0` | none | Two windows are weighted (21 §4.10) |
| `expires_at` | timestamptz | no | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`key`, `window_start`); indexes (`expires_at`). Created `unlogged`: a crash loses counters, never a decision of record. A fault of the limiter lets the request pass and raises `auth.limiter_fault` (AUT-055).

## 4. Configuration

A setting is a row in `shop_settings` with a key of the registry in `packages/platform/settings` (Zod schema, default, history row per change); no row means the default. A feature flag is a `feature_flags` row with per-shop overrides in `shop_feature_flags` (01 §7). An operator changes flags through `db.asPlatform(reason)`, whose `auth.platform_access` row in `platform_audit_log` records the change; a release flag's `remove_by` date lives in the code registry, where CI enforces it (QA-046).

### `shop_settings`
The current value of one setting of one shop. Owner: [`01-foundation.md`](./01-foundation.md) §7 (each key: the chapter that registers it). Tenant table. Retention class: `fixed`: until purge. On erasure of a person: not personal (the merchant's own data; `legal.imprint` names the merchant's representatives). Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `key` | text | no | — | none | Registry key, e.g. `advisor.state`, `support.access_until`, `auth.staff_default_role`, `billing.auto_topup`, `notifications.digest_time`, `widget.launcher_icon`, `mail.reply_to`, `legal.imprint`, `legal.privacy_url` |
| `value` | jsonb | no | — | contact | Validated by the key's Zod schema on every write. Most keys hold no personal data; `legal.imprint` (company, legal form, address, representatives, register, VAT id, contact) and `mail.reply_to` hold the merchant's contact data |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `key`); indexes none beyond the key. Every write inserts a `shop_settings_history` row in the same transaction.

### `shop_settings_history`
One change of one setting, with its actor; the approval record where a chapter says so. Owner: [`01-foundation.md`](./01-foundation.md) §7. Tenant table. Retention class: `fixed`: until purge (a `billing.auto_topup` row is the approval of automatic top-ups, [`22-billing.md`](./22-billing.md) 4.7; [`18-proof.md`](./18-proof.md) derives annotations from it). On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `key` | text | no | — | none | |
| `value` | jsonb | yes | — | contact | The new value; null when the row was deleted (back to the default) |
| `previous_value` | jsonb | yes | — | contact | Null when there was no row |
| `actor_kind` | text | no | — | none | CHECK as `audit_log.actor_kind` |
| `actor_id` | text | yes | — | identifier | Membership or operator id, or `system:<module>` (e.g. `system:billing` when billing sets `advisor.state`, 22 §4.4) |
| `reason` | text | yes | — | content | Required where the setting's owner asks for one (operator changes) |
| `created_at` | timestamptz | no | `now()` | none | Time of the change |

Keys and indexes: primary key (`shop_id`, `id`); indexes (`shop_id`, `key`, `created_at`). Insert-only.

### `feature_flags`
The platform-wide value of one feature or release flag. Owner: [`01-foundation.md`](./01-foundation.md) §7 (release flags and rings: [`42-quality.md`](./42-quality.md) 4.13). Platform table (a flag is one value for all shops). Retention class: `fixed`: kept while the key is in the registry. On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `key` | text | no | — | none | Registry key, e.g. `widget.kill`, `proof.pooling`, `proof.stamp_requested_cart`, `billing.annual`, `billing.trial`, `onboarding.self_service`, `brain.rehearsal.score_gate` |
| `value` | jsonb | no | — | none | A boolean for a switch; for a release flag the stage `"off"`, `"internal"`, `"canary"` or `"all"` (42 §4.13) |
| `reason` | text | no | — | content | Why the value was set |
| `updated_by` | uuid | no | — | identifier | Operator |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`key`); indexes none beyond the key. A key without a row has the registry's default.

### `shop_feature_flags`
A per-shop override of a feature flag, or a flag that exists only per shop. Owner: [`01-foundation.md`](./01-foundation.md) §7 (`release.ring`: [`42-quality.md`](./42-quality.md) 4.13). Tenant table. Retention class: `fixed`: until purge. On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `key` | text | no | — | none | Registry key; per-shop flags: `release.ring` (`internal`, `canary`, `stable`), `widget.panel_ring` and `advisor.candidate`, which follow `release.ring` unless set |
| `value` | jsonb | no | — | none | Shape of the key's registry entry |
| `reason` | text | no | — | content | `operator_admin` sets `release.ring` with a reason (42 §4.13) |
| `set_by` | uuid | no | — | identifier | Operator |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `key`); indexes (`key`), for the ring screens of the ops console (read through `db.asPlatform`).

### `attestations`
A staff member's recorded confirmation of a legal text version (agreement, terms, consent text, privacy notice, AI literacy and the others of 15 §4.15). Owner: [`15-trust.md`](./15-trust.md) 4.15. Tenant table. Retention class: `fixed`: until purge (15 §4.12). On erasure of a person: not reached by `trust.erasePerson`; whether a staff member's erasure replaces `attested_name` is open (15, 21). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `kind` | text | no | — | none | CHECK `processing_agreement`, `terms`, `consent_text`, `privacy_notice`, `ai_literacy` [P1]; `evidence_import`, `outreach_master`, `dpia` [P2]; `email_tool_klaviyo`, `soft_opt_in` [P3]; `autopilot_policy` [P4]. A `terms` row records the accepted terms version in `text_version` (TRU-062) |
| `subject_type` | text | yes | — | none | Table of the covered row, e.g. `processing_agreements`, `consent_texts`; null when the text version is the whole subject |
| `subject_id` | uuid | yes | — | none | |
| `country` | char(2) | yes | — | none | For per-country kinds (`soft_opt_in`) |
| `language` | text | yes | — | none | BCP 47; language of the text shown |
| `text_key` | text | no | — | none | Key of the text or document |
| `text_version` | text | no | — | none | A new version ends the coverage |
| `text_hash` | bytea | no | — | none | SHA-256 of the text shown |
| `text_snapshot` | text | no | — | none | The exact text shown |
| `membership_id` | uuid | no | — | identifier | Who attested (15 names it `user_id`; section 17) |
| `attested_name` | text | no | — | contact | Name confirmed at attestation |
| `role` | text | no | — | none | CHECK `owner`, `admin`, `editor`, `viewer`: role at attestation |
| `authority_confirmed` | boolean | no | `false` | none | An admin's tick that they may sign for the merchant (TRU-062). Section 18 |
| `attested_at` | timestamptz | no | `now()` | none | |
| `valid_until` | timestamptz | yes | — | none | A passed date ends the coverage; `trust.deadlines.check` warns 14 days ahead |
| `revoked_at` | timestamptz | yes | — | none | |
| `revoked_by` | uuid | yes | — | identifier | Membership |
| `revoke_reason` | text | yes | — | content | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | Changes only with a revocation |

Keys and indexes: primary key (`shop_id`, `id`); foreign keys ((`shop_id`, `membership_id`) -> `memberships` (`shop_id`, `id`), on delete restrict; (`shop_id`, `revoked_by`) -> `memberships` (`shop_id`, `id`), on delete restrict); indexes (`shop_id`, `kind`, `attested_at`), (`shop_id`, `subject_type`, `subject_id`), (`shop_id`, `membership_id`), (`valid_until`) where not null; checks: `kind in ('processing_agreement', 'terms') and role = 'admin'` implies `authority_confirmed`; `revoked_at` and `revoked_by` both null or both set. Run-time roles hold INSERT and SELECT, and UPDATE only on `revoked_at`, `revoked_by`, `revoke_reason` and `updated_at` (section 17).

### `brand_tokens`
The shop's brand values for the widget and for mails, each with its source. Owner: [`17-messaging.md`](./17-messaging.md) (widget tokens: [`12-widget.md`](./12-widget.md)). Tenant table. Retention class: `fixed`: until purge. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key; primary key |
| `tokens` | jsonb | no | `'{}'` | none | `{ "widget": { "primary", "on_primary", "surface", "on_surface": "#rrggbb", "radius": 0–24, "font": "theme" \| "system", "scheme": "light" \| "dark" \| "auto", "avatar": "initial" \| "icon:<key>" \| "logo" \| "upload" [P3] }, "mail": { "logo_key", "logo_dark_key": object key or null, "color_accent", "color_button_text", "color_text", "color_heading", "color_link", "color_background", "color_card": "#rrggbb", "font": "sans" \| "humanist" \| "serif", "button_shape": "square" \| "rounded" \| "pill" } }`; a missing token takes its default (12 §6, 17 §4.7) |
| `sources` | jsonb | no | `'{}'` | none | Same paths as `tokens`, each `"person"`, `"theme"`, `"shopify"` or `"default"`; the value order is person, theme, Shopify's brand settings, default |
| `probed_at` | timestamptz | yes | — | none | Last brand probe of the widget loader |
| `probe_requested_at` | timestamptz | yes | — | none | Set when the server asks for a probe (none yet, every 30 days, „Erneut lesen“ / "Read again") |
| `version` | integer | no | `1` | none | Raised by every change |
| `updated_by` | uuid | yes | — | identifier | Membership of the last person who changed a token; null for the probe |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`); indexes none beyond the key. Logo files live in object storage under `shops/<shop_id>/`.

### `member_preferences`
One member's interface and mail choices in one shop. Owner: [`19-admin-app.md`](./19-admin-app.md). Tenant table. Retention class: `fixed`: deleted with the membership, else until purge. On erasure of a person: delete (with the membership on a staff member's erasure). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `membership_id` | uuid | no | — | identifier | Primary key with `shop_id` |
| `color_scheme` | text | no | `'system'` | none | CHECK `system`, `light`, `dark`; the standalone console's scheme (19 §4.1) |
| `shortcuts_enabled` | boolean | no | `true` | none | ADM-040 [P3] |
| `mail_types_off` | text[] | no | `'{}'` | none | Mail types of 19 §4.7 the member switched off; mandatory types are refused (ADM-033) |
| `show_test_data` | boolean | no | `false` | none | ADM-019: rows flagged `is_test` are shown with a "Test" badge; switched on `/settings/general` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `membership_id`); foreign keys ((`shop_id`, `membership_id`) -> `memberships` (`shop_id`, `id`), on delete cascade).

## 5. Billing

Plans, prices, allowances and top-up packs live in `plans.json` ([`22-billing.md`](./22-billing.md) 4.2); a plan id, top-up key or meter appears in the database only as a value validated against that file (BIL-005). Shopify bills; these tables hold terms, counts and charges.

### `subscriptions`
One offered, requested or approved set of terms of a shop, with its Shopify subscription. Owner: [`22-billing.md`](./22-billing.md). Tenant table. Retention class: `fixed`: until purge. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `plan_id` | text | no | — | none | Plan key of `plans.json` (format CHECK; validated against the file) |
| `plans_version` | text | no | — | none | Version of `plans.json` the terms come from |
| `terms` | jsonb | no | — | none | Snapshot of the plan entry at offer or request: `{ "features": [key], "allowances": { key: integer }, "top_up_limits": { key: integer }, "prices": …, "capped_amount": … }`; the effective terms are snapshot ∪ current plan (BIL-009) |
| `interval` | text | no | — | none | CHECK `every_30_days`, `annual` (annual behind `billing.annual`, BIL-048) |
| `currency` | char(3) | no | `'EUR'` | none | |
| `price_minor` | bigint | no | — | none | Recurring price per interval |
| `discount_percent` | smallint | no | `0` | none | 0–100; pilot discounts and offers |
| `discount_cycles` | smallint | yes | — | none | Billing cycles the discount lasts; null without a discount |
| `trial_days` | smallint | no | `0` | none | 30 for the first paid self-service subscription of a Shopify shop without a `trial_grants` row (P3); offers get none |
| `trial_ends_at` | timestamptz | yes | — | none | |
| `capped_amount_minor` | bigint | yes | — | none | The usage line's cap: the sum of the maximal top-ups per period (22 §4.2) |
| `status` | text | no | — | none | CHECK `offered`, `pending`, `active`, `scheduled` (approved downgrade), `declined`, `expired` (24 hours undecided), `withdrawn`, `replaced`, `ended`, `cancelled`, `frozen` (22 §4.4) |
| `shopify_subscription_id` | bigint | yes | — | none | Numeric part of the `AppSubscription` id; set at creation in Shopify |
| `shopify_line_item_id` | bigint | yes | — | none | The usage line item that top-ups charge against |
| `current_period_end` | timestamptz | yes | — | none | From the sync; a paid usage period ends here |
| `is_test` | boolean | no | `false` | none | Shopify test charge: development store or not `production` (BIL-032). 22 names it `test` (section 17) |
| `replaces_id` | uuid | yes | — | none | The subscription this one replaces |
| `starts_at` | timestamptz | yes | — | none | Governing from here |
| `ends_at` | timestamptz | yes | — | none | Governing until here |
| `offered_by` | uuid | yes | — | identifier | Operator who created an offer |
| `requested_by` | uuid | yes | — | identifier | Membership that chose the plan or accepted the offer |
| `approved_at` | timestamptz | yes | — | none | Shopify reported `ACTIVE` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`) where `status` in (`active`, `frozen`) — at most one governing row per shop (section 17); unique (`shopify_subscription_id`) where not null; foreign keys ((`shop_id`, `replaces_id`) -> `subscriptions` (`shop_id`, `id`), on delete restrict; (`shop_id`, `requested_by`) -> `memberships` (`shop_id`, `id`), on delete restrict); indexes (`shop_id`, `status`).

### `usage_periods`
One meter's window of one shop with its counters and threshold state. Owner: [`22-billing.md`](./22-billing.md) 4.5. Tenant table. Retention class: `fixed`: until purge. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `subscription_id` | uuid | yes | — | none | Null for a Free period |
| `kind` | text | no | — | none | CHECK `free`, `trial`, `paid` |
| `meter` | text | no | — | none | CHECK `conversations`, `ai_mails`, `rehearsal_conversations` (the `period` allowances of `plans.json`) |
| `period_start` | timestamptz | no | — | none | |
| `period_end` | timestamptz | no | — | none | A paid period ends at Shopify's current period end; the next opens for 30 days |
| `included` | integer | no | — | none | Included units, the trial cap during a trial |
| `topped_up` | integer | no | `0` | none | Charged top-up units |
| `goodwill` | integer | no | `0` | none | Goodwill units |
| `grace` | integer | no | `0` | none | 20 % of the included units for `conversations`; 0 for the other meters; never billed (BIL-024) |
| `used` | integer | no | `0` | none | Counted units; never lowered (BIL-016) |
| `state` | text | no | `'normal'` | none | CHECK `normal`, `notice` (80 %), `exhausted` (100 %), `grace_spent`, `closed` |
| `notice_at` | timestamptz | yes | — | none | |
| `exhausted_at` | timestamptz | yes | — | none | |
| `grace_spent_at` | timestamptz | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `meter`, `period_start`); foreign keys ((`shop_id`, `subscription_id`) -> `subscriptions` (`shop_id`, `id`), on delete restrict); indexes (`shop_id`, `meter`, `period_end`) where `state` <> `closed`; checks: `period_end > period_start`; all counters ≥ 0. Available units are `included + topped_up + goodwill`.

### `usage_events`
One counted unit of a meter, the evidence behind `usage_periods.used`. Owner: [`22-billing.md`](./22-billing.md) 4.5. Tenant table. Retention class: `fixed`: 13 months, so a disputed period can be checked. On erasure of a person: anonymise `visitor_id` (set to null); the count stays. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `usage_period_id` | uuid | no | — | none | |
| `meter` | text | no | — | none | CHECK as `usage_periods.meter` |
| `subject_type` | text | no | — | none | CHECK `conversation`, `outbound_message`, `rehearsal_conversation` |
| `subject_id` | uuid | no | — | none | The counted conversation, message or rehearsal conversation |
| `visitor_id` | uuid | yes | — | identifier | For `conversation`; finds a person's units for erasure and disputes |
| `in_grace` | boolean | no | `false` | none | Counted inside the grace |
| `occurred_at` | timestamptz | no | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `meter`, `subject_id`) — a unit is counted once; foreign keys ((`shop_id`, `usage_period_id`) -> `usage_periods` (`shop_id`, `id`), on delete restrict); indexes (`shop_id`, `visitor_id`, `occurred_at`), (`shop_id`, `usage_period_id`). Insert-only except the erasure's update of `visitor_id`.

### `top_ups`
One top-up of a period: bought by hand, automatic within an approved cap, or granted as goodwill. Owner: [`22-billing.md`](./22-billing.md) 4.7. Tenant table. Retention class: `fixed`: until purge. On erasure of a person: not personal. Phase: [P1] (goodwill; manual and automatic top-ups from P3).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `usage_period_id` | uuid | no | — | none | Units lapse with the period |
| `meter` | text | no | — | none | CHECK as `usage_periods.meter` |
| `top_up_key` | text | yes | — | none | Key of `plans.json` `top_ups` (`conversations_250`, `ai_mails_250`); null for goodwill |
| `units` | integer | no | — | none | Greater than 0 |
| `price_minor` | bigint | no | `0` | none | 0 for goodwill |
| `currency` | char(3) | no | `'EUR'` | none | |
| `mode` | text | no | — | none | CHECK `manual`, `automatic`, `goodwill` |
| `status` | text | no | `'requested'` | none | CHECK `requested`, `charging`, `charged`, `failed`, `granted` (goodwill), `cancelled` |
| `failure_code` | text | yes | — | none | |
| `shopify_usage_record_id` | bigint | yes | — | none | The usage charge in Shopify |
| `requested_by` | uuid | yes | — | identifier | Membership for `manual`, operator for `goodwill` (null for goodwill the platform grants by rule, 22 §4.5), null for `automatic` (its approval is the `billing.auto_topup` history row) |
| `reason` | text | yes | — | content | Required for goodwill (BIL-016) |
| `charged_at` | timestamptz | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `usage_period_id`, `meter`) where `mode = 'automatic'` and `status` in (`requested`, `charging`); foreign keys ((`shop_id`, `usage_period_id`) -> `usage_periods` (`shop_id`, `id`), on delete restrict); indexes (`shop_id`, `status`); checks: `mode = 'goodwill'` exactly when `top_up_key` is null; `mode <> 'goodwill' or reason is not null`.

### `trial_grants`
The record that a Shopify shop has had its one trial. Owner: [`22-billing.md`](./22-billing.md) 4.8. Platform table (must outlive the shop's purge, because one Shopify shop gets one trial; BIL-039). Retention class: `fixed`: 24 months after `ends_at` (`platform.retention.run`); survives the purge. On erasure of a person: not personal. Phase: [P3].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shopify_shop_id` | bigint | no | — | identifier | Primary key |
| `plan_id` | text | no | — | none | Plan the trial ran on |
| `started_at` | timestamptz | no | — | none | |
| `ends_at` | timestamptz | no | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shopify_shop_id`); indexes (`ends_at`).

**Reserved for P4:** `partners` and `partner_ledger` (platform tables for the agency ledger of 22 §4.16). They are not defined until that phase is planned; the names are reserved here and on the allow-list (section 7).

## 6. Integration and operations

Inbound webhooks, domain events, writes to Shopify, imports, alerts and notifications, onboarding, platform registers, incidents, support and website requests. Platform-level rows of tenant tables (platform alerts, events without a merchant, website requests) live under the internal shop (`shops.is_internal`, 01 §9).

### `webhook_inbox`
One received webhook delivery of Shopify or a mail provider, stored before it is processed. Owner: [`10-shopify-app.md`](./10-shopify-app.md) 4.5 (mail-provider events: [`17-messaging.md`](./17-messaging.md)). Tenant table. Retention class: `raw_payload` for `payload` (nulled 7 days after processing; a compliance topic's payload stays until its request is closed); the row: `fixed`: 30 days. On erasure of a person: delete the rows that carry the person's Shopify customer id; a mail-provider payload holds no address once processed, because `mail.event.process` reduces it to ids (17 §4.10). Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key. Shopify: the shop of `X-Shopify-Shop-Domain` (an unknown shop is answered 200 and not stored). Mail provider: resolved at intake through `db.asPlatform('mail.event_match')` by the echoed message id, else the provider message id, on `outbound_messages` (its shop) or `platform_messages`; unmatched events and events of `platform_messages` go under the internal shop, and the latter update only the `platform_messages` row (17 §4.10; section 18) |
| `id` | uuid | no | `uuidv7()` | none | |
| `vendor` | text | no | — | none | CHECK `shopify`, `scaleway`, `lettermint`, `ahasend`, `fake` |
| `vendor_event_id` | text | no | — | none | Shopify's webhook id; for a mail provider `<provider>:<event id>` or a body hash (17 §4.10) |
| `topic` | text | no | — | none | Shopify topic, or the provider's event type |
| `shopify_resource_id` | bigint | yes | — | identifier | The object the topic concerns; finds a person's rows for erasure |
| `triggered_at` | timestamptz | yes | — | none | `X-Shopify-Triggered-At`; orders uninstall and scope topics |
| `api_version` | text | yes | — | none | |
| `payload` | jsonb | yes | — | contact | The verified body as received; compliance topics and mail-provider events hold addresses. A mail-provider event's payload is reduced to ids once processed (17 §4.10); an inbound mail [P2] is nulled as soon as its forward is accepted (17 §4.13) |
| `status` | text | no | `'pending'` | none | CHECK `pending`, `processed`, `ignored` (unknown topic), `failed` (after 5 attempts; dead-letter view) |
| `attempts` | smallint | no | `0` | none | |
| `received_at` | timestamptz | no | `now()` | none | |
| `processed_at` | timestamptz | yes | — | none | Anchor of `raw_payload` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `vendor`, `vendor_event_id`) — a duplicate delivery changes nothing; indexes (`shop_id`, `status`, `received_at`) where `status = 'pending'`, (`shop_id`, `shopify_resource_id`) where not null, (`processed_at`) where `payload` is not null.

### `outbox_events`
A domain event, inserted in the transaction that caused it and delivered by the dispatcher to subscribers inside the system and, from P3, to merchant webhooks and Shopify Flow. Owner: [`01-foundation.md`](./01-foundation.md) §8.2. Tenant table. Retention class: `fixed`: 30 days after `dispatched_at` (section 18). On erasure of a person: not personal (ids only, 01 §8.2). Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key; platform events (`platform.status_incident.posted`) under the internal shop |
| `id` | uuid | no | `uuidv7()` | none | |
| `event` | text | no | — | none | Name of the registry of 01 §9.4 |
| `subject_type` | text | yes | — | none | Table of the subject |
| `subject_id` | uuid | yes | — | identifier | |
| `payload` | jsonb | no | `'{}'` | identifier | Object of ids, codes and counts; never names, addresses or text |
| `occurred_at` | timestamptz | no | `now()` | none | |
| `dispatched_at` | timestamptz | yes | — | none | Set when every subscriber's job is enqueued |
| `attempts` | smallint | no | `0` | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); indexes (`occurred_at`) where `dispatched_at` is null (the dispatcher, through `db.asPlatform`), (`shop_id`, `event`, `occurred_at`). The restore check of [`40-infrastructure.md`](./40-infrastructure.md) 4.7 compares the newest row with the restore target.

### `shopify_outbox`
A write to Shopify, stored as the target state so that retries and reordering are harmless. Owner: [`10-shopify-app.md`](./10-shopify-app.md) 4.9. Tenant table. Retention class: `fixed`: 90 days after `done_at` for `done` and `cancelled`; `dead` rows until resolved. On erasure of a person: open rows of the person are `cancelled`; personal data is read at push time and never stored here; erasure adds its own `customer.erasure` row where enabled. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `kind` | text | no | — | none | CHECK `metafield.set`, `pixel.ensure` [P1]; `customer.consent`, `customer.ensure`, `discount.code` [P2]; `customer.tags` [P3] (CUS-060); `customer.erasure` [P3] (TRU-051); `flow.trigger` [P3] (one row per event, 04 §10) |
| `subject_key` | text | no | — | identifier | The object written, e.g. `customer:<customers.id>`, `metafield:<namespace>.<key>`, `pixel`, `discount:<discount_codes.id>`; for `flow.trigger` the `outbox_events` id, so two events never collapse; one row per subject is pushed at a time |
| `target` | jsonb | no | — | identifier | The target state of the kind (10 §4.9): ids, states and values, never an address or a name; `flow.trigger`: `{ handle, properties }` |
| `status` | text | no | `'pending'` | none | CHECK `pending`, `blocked` (scope missing or token not usable; released by `app/scopes_update` or a new token), `done`, `dead`, `cancelled` |
| `attempts` | smallint | no | `0` | none | Back-off 1, 5, 15, 30, 60, 120 and 240 minutes; `dead` after 8 attempts or a permanent user error (SHP-043) |
| `next_attempt_at` | timestamptz | no | `now()` | none | |
| `last_error_code` | text | yes | — | none | |
| `done_at` | timestamptz | yes | — | none | Also set for `cancelled` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `kind`, `subject_key`) where `status` in (`pending`, `blocked`) — a newer target replaces the open row; indexes (`shop_id`, `next_attempt_at`) where `status = 'pending'`, (`shop_id`) where `status = 'dead'`.

### `sync_runs`
One import or reconcile run of one shop, with its checkpoint and counts. Owner: [`10-shopify-app.md`](./10-shopify-app.md) 4.6 and 4.7. Tenant table. Retention class: `fixed`: 90 days after `finished_at`; the newest `done` run per shop and kind is kept. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | Names the import file `shops/<shop_id>/imports/<run_id>.jsonl` |
| `kind` | text | no | — | none | CHECK `catalog_import`, `customers_import`, `orders_import`, `reconcile`, `reconcile_full` |
| `mode` | text | no | `'bulk'` | none | CHECK `bulk`, `paginated` (fallback, 10 §4.6) |
| `scope` | text | no | `'full'` | none | CHECK `full`, `contacts` (a `customers_import` that refills only the contact columns after a plan upgrade, [`14-customers.md`](./14-customers.md)) |
| `status` | text | no | `'running'` | none | CHECK `running`, `done`, `incomplete` (failed or over 30 minutes, reconcile), `failed` |
| `shopify_bulk_operation_id` | bigint | yes | — | none | |
| `floor_at` | timestamptz | yes | — | none | Reconcile floor: changes since this time are read; an import's `started_at` becomes the first floor |
| `checkpoint` | jsonb | yes | — | none | `{ "byte_offset": integer }` (bulk) or `{ "cursor": text, "last_updated_at": timestamptz }` (paginated); committed with each chunk |
| `counts` | jsonb | no | `'{}'` | none | `{ "read", "changed", "missing", "written": integer, "fields_withheld": [field name] }` (CUS-009) |
| `started_at` | timestamptz | no | `now()` | none | |
| `finished_at` | timestamptz | yes | — | none | |
| `error_code` | text | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `kind`) where `status = 'running'`; indexes (`shop_id`, `kind`, `finished_at`).

### `webhook_endpoints`
A merchant's webhook endpoint for domain events of the public API. Owner: [`01-foundation.md`](./01-foundation.md) §8.2 (contract: [`04-api.md`](./04-api.md)). Tenant table. Retention class: `fixed`: until purge. On erasure of a person: not personal. Phase: [P3].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `url` | text | no | — | none | `https://` only |
| `events` | text[] | no | `'{}'` | none | Event names of 01 §9.4 offered by the public API |
| `secret_enc` | bytea | no | — | none | Encrypted signing secret (21 §4.9) |
| `status` | text | no | `'active'` | none | CHECK `active`, `disabled` |
| `created_by` | uuid | no | — | identifier | Membership (`platform.integrations.manage`, 19 §4.6) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); foreign keys ((`shop_id`, `created_by`) -> `memberships` (`shop_id`, `id`), on delete restrict); indexes (`shop_id`, `status`). Columns: section 18.

### `webhook_deliveries`
One delivery of one domain event to one merchant endpoint, with its retries. Owner: [`01-foundation.md`](./01-foundation.md) §8.2. Tenant table. Retention class: `fixed`: 30 days (section 18). On erasure of a person: not personal (the payload is built from the event's ids at delivery). Phase: [P3].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `endpoint_id` | uuid | no | — | none | |
| `outbox_event_id` | uuid | no | — | none | |
| `event` | text | no | — | none | Copied from the event |
| `status` | text | no | `'pending'` | none | CHECK `pending`, `delivered`, `failed` |
| `attempts` | smallint | no | `0` | none | |
| `next_attempt_at` | timestamptz | yes | — | none | |
| `last_status_code` | smallint | yes | — | none | HTTP status of the last attempt |
| `last_error_code` | text | yes | — | none | |
| `delivered_at` | timestamptz | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `endpoint_id`, `outbox_event_id`); foreign keys ((`shop_id`, `endpoint_id`) -> `webhook_endpoints` (`shop_id`, `id`), on delete cascade); indexes (`shop_id`, `next_attempt_at`) where `status = 'pending'`. No foreign key to `outbox_events`, whose rows may expire first. Columns: section 18.

### `alerts`
One alert condition, firing or resolved, raised by code or by a monitoring rule. Owner: [`40-infrastructure.md`](./40-infrastructure.md) 4.11 (codes and severities: each owner chapter). Tenant table (platform alerts under the internal shop). Retention class: `fixed`: 13 months after `resolved_at`. On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `code` | text | no | — | none | `<module>.<condition>` of the registry `packages/platform/alerts/registry.ts` (severity, audience `operator` or `shop`, runbook) |
| `severity` | text | no | — | none | CHECK `critical`, `warning`, `info` |
| `source` | text | no | — | none | CHECK `app` (`platform.alert(...)` in code), `rule` (vmalert) |
| `subject_type` | text | yes | — | none | |
| `subject_id` | text | yes | — | none | Id of a row or resource; for `ai.budget_soft` and `ai.budget_hard` the budget key, with `subject_type` `ai_budget` (04 §18.1) |
| `dedupe_key` | text | no | — | none | One open row per key |
| `state` | text | no | `'firing'` | none | CHECK `firing`, `acknowledged` (silenced for 2 hours), `resolved` |
| `first_seen_at` | timestamptz | no | `now()` | none | |
| `last_seen_at` | timestamptz | no | `now()` | none | |
| `count` | integer | no | `1` | none | Occurrences while open |
| `acknowledged_by` | uuid | yes | — | identifier | Operator |
| `acknowledged_at` | timestamptz | yes | — | none | |
| `resolved_at` | timestamptz | yes | — | none | Retention anchor |
| `details` | jsonb | no | `'{}'` | none | Ids and counts |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `dedupe_key`) where `state` <> `resolved`; indexes (`state`, `severity`) where `state` <> `resolved` (`platform.alerts.evaluate` every minute), (`shop_id`, `code`, `first_seen_at`); checks: `code ~ '^[a-z0-9_]+(\.[a-z0-9_]+)+$'` (section 17).

### `notifications`
An attention item for a shop's members, from a domain event or a shop-scoped alert, with its mail state. Owner: [`19-admin-app.md`](./19-admin-app.md) 4.7. Tenant table. Retention class: `fixed`: 90 days after `resolved_at`. On erasure of a person: not personal (ids only). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `type` | text | no | — | none | A type of 19 §4.7 (`billing.allowance`, `billing.plan`, `trust.attestation`, `trust.request`, `onboarding.progress`, `onboarding.owner_action`, `security.incident`, `platform.incident`, `platform.restriction` [P2], `advisor.handover`, `support.view`, `digest.weekly`, `digest.desk`, `proof.report`, `proof.test`, `customers.xray`, `mail.domain`) or an alert code of audience `shop` |
| `severity` | text | yes | — | none | CHECK `info`, `warning`, `critical`; null for a type without an in-app item |
| `subject_ref` | text | yes | — | identifier | `<table>:<id>` of the subject, e.g. `dsr_requests:<id>` (section 18) |
| `dedupe_key` | text | no | — | none | A recurrence reopens the row |
| `resolved_at` | timestamptz | yes | — | none | |
| `last_mailed_at` | timestamptz | yes | — | none | |
| `mail_count` | smallint | no | `0` | none | An unresolved condition sends one mail and one reminder after 72 hours, then none (19 §4.7). Section 18 |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `dedupe_key`); indexes (`shop_id`, `resolved_at`, `created_at`). A member's switched-off mail types are in `member_preferences.mail_types_off`.

### `capacity_limits`
One hard limit of a vendor account or of our infrastructure that can stop the service, with its usage and check. Owner: [`40-infrastructure.md`](./40-infrastructure.md) (register screen: [`19-admin-app.md`](./19-admin-app.md), ADM-049). Platform table (limits belong to our accounts, not to a shop). Retention class: `fixed`: kept. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | none | |
| `key` | text | no | — | none | |
| `vendor` | text | no | — | none | |
| `subject` | text | no | — | none | What is limited |
| `unit` | text | no | — | none | |
| `limit_value` | numeric | no | — | none | |
| `usage_value` | numeric | yes | — | none | |
| `usage_source` | text | no | — | none | `metric:<name>`, `query:<name>` or `manual` |
| `usage_at` | timestamptz | yes | — | none | |
| `alarm_threshold` | numeric(3,2) | no | `0.7` | none | Share of the limit; `platform.capacity_high` at the threshold (warning) and at 90 % (critical) |
| `owner` | text | no | — | none | Responsible role |
| `check_method` | text | no | — | none | How a manual row is checked |
| `last_checked_at` | timestamptz | yes | — | none | Checked hourly (OPS-080) |
| `last_checked_by` | uuid | yes | — | identifier | Operator of a manual check |
| `review_before` | date | yes | — | none | A manual row past it raises `platform.capacity_unchecked` |
| `note` | text | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`id`); unique (`key`); checks: `usage_source = 'manual' or usage_source ~ '^(metric|query):.+$'`; `alarm_threshold` between 0 and 1.

### `platform_deadlines`
A vendor deadline of the version watch (API version end of support, runtime and model retirements). Owner: [`19-admin-app.md`](./19-admin-app.md) (ADM-050). Platform table (deadlines concern the platform, not a shop). Retention class: `fixed`: kept. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | none | |
| `vendor` | text | no | — | none | |
| `subject` | text | no | — | none | |
| `due_on` | date | no | — | none | The watch alerts 90 days ahead for the Shopify API version (ADM-050) |
| `source_url` | text | yes | — | none | |
| `state` | text | no | `'open'` | none | CHECK `open`, `done`, `not_applicable` |
| `owner` | text | yes | — | none | Responsible role |
| `note` | text | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`id`); indexes (`state`, `due_on`).

### `infra_inventory`
One observed infrastructure resource with its location, the input of the region check. Owner: [`40-infrastructure.md`](./40-infrastructure.md) 4.13 (check: [`41-privacy-security.md`](./41-privacy-security.md)). Platform table (describes our infrastructure and holds no tenant data). Retention class: `fixed`: 90 days after `missing_since` (`platform.retention.run`). On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | none | |
| `environment` | text | no | — | none | CHECK `production`, `staging`, `load`, `ops` (section 18) |
| `provider` | text | no | — | none | e.g. `hetzner` |
| `project` | text | no | — | none | e.g. `prod`, `prod-dns`, `prod-acme`, `prod-backup`, `staging`, `ops` (40 §4.2) |
| `kind` | text | no | — | none | CHECK `server`, `volume`, `load_balancer`, `primary_ip`, `zone`, `bucket`, `probe` |
| `name` | text | no | — | none | |
| `location` | text | yes | — | none | Provider location, e.g. `nbg1`, `fsn1`, `hel1`, `fr-par` |
| `country` | char(2) | yes | — | none | From `packages/platform/locations.ts`; `platform.region.assert` reads it |
| `labels` | jsonb | no | `'{}'` | none | Object of text to text |
| `source` | text | no | — | none | CHECK `api`, `config`, `manual` |
| `observed_at` | timestamptz | no | — | none | |
| `missing_since` | timestamptz | yes | — | none | Set when the daily refresh no longer finds it |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`id`); unique (`provider`, `project`, `kind`, `name`); indexes (`country`).

### `onboarding_states`
The state of one wizard of one shop: set-up or outreach. Owner: [`20-onboarding.md`](./20-onboarding.md). Tenant table. Retention class: `fixed`: until purge (kept over an uninstall for a reinstall, 20 §4.15). On erasure of a person: not personal. Phase: [P1] (wizard `outreach` from P2).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `wizard` | text | no | — | none | CHECK `setup`, `outreach` |
| `mode` | text | no | `'concierge'` | none | CHECK `concierge`, `self_service`; `concierge` until the flag `onboarding.self_service` is on (ONB-071) |
| `status` | text | no | `'not_started'` | none | CHECK `not_started`, `in_progress`, `blocked`, `completed` |
| `blocked_code` | text | yes | — | none | CHECK `country_not_served`; set exactly when `status = 'blocked'` |
| `notify_when_served` | boolean | no | `false` | none | „Benachrichtigen, wenn verfügbar“; counted per country in the ops console |
| `current_step` | text | yes | — | none | A `step_key` of the wizard |
| `started_at` | timestamptz | yes | — | none | |
| `completed_at` | timestamptz | yes | — | none | |
| `live_at` | timestamptz | yes | — | none | First switch of `advisor.state` to `live` |
| `go_live_requested_by` | uuid | yes | — | identifier | Membership, written before Shopify's approval page opens (20 §4.10) |
| `go_live_requested_at` | timestamptz | yes | — | none | |
| `checklist_hidden_until` | timestamptz | yes | — | none | |
| `installs` | integer | no | `1` | none | Installs of the shop, raised by a reinstall |
| `uninstalled_at_step` | text | yes | — | none | Step key at the last uninstall; kept |
| `version` | integer | no | `1` | none | Raised by every change; a stale write fails with `409 step_changed` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `wizard`); foreign keys ((`shop_id`, `go_live_requested_by`) -> `memberships` (`shop_id`, `id`), on delete set null (`go_live_requested_by`)); indexes (`status`, `mode`) for the ops screen `/onboarding`.

### `onboarding_steps`
The state of one step of one wizard, with its check result. Owner: [`20-onboarding.md`](./20-onboarding.md) 4.2. Tenant table. Retention class: `fixed`: until purge. On erasure of a person: not personal (`result` holds no free text). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `wizard` | text | no | — | none | CHECK `setup`, `outreach` |
| `step_key` | text | no | — | none | `setup`: `shop_read`, `xray` [P2], `persona`, `brain`, `rehearsal`, `legal`, `shop_test`, `go_live` (steps 1–8 of 20 §4.1); `outreach`: `consents`, `automations`, `sending_domain`, `master_approval`, `first_play`, `first_mail` (O1–O6). Section 18 |
| `state` | text | no | `'locked'` | none | CHECK `locked`, `open`, `in_progress`, `waiting`, `done`, `skipped` |
| `state_reason` | text | yes | — | none | CHECK `draft_pending`, `agreement_required`, `owner_required`, `dns_pending`; set exactly when `state = 'waiting'` |
| `first_seen_at` | timestamptz | yes | — | none | |
| `started_at` | timestamptz | yes | — | none | First saved screen |
| `check_started_at` | timestamptz | yes | — | none | |
| `completed_at` | timestamptz | yes | — | none | |
| `completed_by` | uuid | yes | — | identifier | Membership |
| `assisted_by` | uuid | yes | — | identifier | Operator in concierge mode |
| `result` | jsonb | yes | — | none | One Zod schema per step, without free text (20 §5), e.g. the automation verdict of O2 (`clear`, `shared_code`, `switched_off`, `unknown`) |
| `attempts` | smallint | no | `0` | none | Check runs |
| `last_activity_at` | timestamptz | yes | — | none | Read by the stall alarms (20 §4.14) |
| `version` | integer | no | `1` | none | As `onboarding_states.version` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `wizard`, `step_key`); foreign keys ((`shop_id`, `wizard`) -> `onboarding_states` (`shop_id`, `wizard`), on delete cascade; (`shop_id`, `completed_by`) -> `memberships` (`shop_id`, `id`), on delete set null (`completed_by`)); indexes (`state`, `last_activity_at`).

### `onboarding_assists`
One piece of concierge work an operator did for a shop. Owner: [`20-onboarding.md`](./20-onboarding.md) 4.13. Tenant table. Retention class: `fixed`: until purge. On erasure of a person: not personal (`note` holds no customer data). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `operator_id` | uuid | no | — | identifier | |
| `step_key` | text | yes | — | none | |
| `kind` | text | no | — | none | CHECK `support_view`, `call`, `mail` |
| `started_at` | timestamptz | no | — | none | |
| `minutes` | integer | yes | — | none | |
| `note` | text | yes | — | content | At most 500 characters; no customer data |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); indexes (`shop_id`, `started_at`); checks: `char_length(note) <= 500`.

### `onboarding_metrics`
The nightly onboarding funnel per day, wizard, step and cohort, without shop ids. Owner: [`20-onboarding.md`](./20-onboarding.md) 4.14. Platform table (it must outlive purged shops and names none). Retention class: `fixed`: 36 months (`platform.retention.run`). On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `day` | date | no | — | none | |
| `wizard` | text | no | — | none | CHECK `setup`, `outreach` |
| `step_key` | text | no | — | none | |
| `cohort` | text | no | — | none | CHECK `pilot`, `self_service`, `development` |
| `reached` | integer | no | `0` | none | |
| `done` | integer | no | `0` | none | |
| `skipped` | integer | no | `0` | none | |
| `median_hours` | numeric(8,2) | yes | — | none | |
| `uninstalled` | integer | no | `0` | none | |
| `created_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`day`, `wizard`, `step_key`, `cohort`). Written by `onboarding.metrics.compute` (nightly).

### `legal_clearances`
A lawyer's answer that changes platform-wide behaviour, by key and version. Owner: [`41-privacy-security.md`](./41-privacy-security.md) (SEC-051). Platform table (one answer for all shops). Retention class: `fixed`: kept. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | none | |
| `key` | text | no | — | none | e.g. `pooling.anonymisation`; code that depends on a key refuses without a `cleared` row |
| `version` | integer | no | — | none | |
| `status` | text | no | `'open'` | none | CHECK `open`, `cleared`, `refused`, `withdrawn` |
| `summary` | text | no | — | none | |
| `conditions` | jsonb | no | `'[]'` | none | Array of condition texts attached to the answer |
| `document_ref` | text | yes | — | none | Where the lawyer's document is kept |
| `recorded_by` | uuid | no | — | identifier | Operator |
| `recorded_at` | timestamptz | no | `now()` | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`id`); unique (`key`, `version`). Per-country answers are jurisdiction-policy versions and per-shop confirmations are attestations (TRU-020).

### `security_incidents`
A suspected or confirmed security incident, with its scope and notification decision. Owner: [`41-privacy-security.md`](./41-privacy-security.md) 4.11. Platform table (an incident can touch several shops or none). Retention class: `fixed`: 5 years after `closed_at` (`platform.retention.run`). On erasure of a person: not reached (`scope` holds ids only, kept as evidence of the breach record). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | none | |
| `opened_at` | timestamptz | no | `now()` | none | Within 1 hour of a person seeing the signal (SEC-032) |
| `source` | text | no | — | none | CHECK `alert`, `isolation_test`, `redaction_test`, `region_violation`, `security_report`, `provider_notice`, `merchant_report`, `shopper_report` (the signals of 41 §4.11). Section 18 |
| `kind` | text | no | — | none | CHECK `confidentiality`, `integrity`, `availability` |
| `severity` | text | no | — | none | CHECK `sev1`, `sev2`, `sev3`, `sev4` ([`42-quality.md`](./42-quality.md) 4.18) |
| `status` | text | no | `'open'` | none | CHECK `open`, `contained`, `notified`, `closed` |
| `summary` | text | no | — | none | No personal data |
| `scope` | jsonb | no | `'{}'` | identifier | Written by `pnpm ops:incident-scope`: `{ "<shop_id>": { "persons": [id], "data_classes": [text], "first_at": timestamptz, "last_at": timestamptz } }` |
| `notifiable` | boolean | yes | — | none | Null until decided |
| `decision_reason` | text | yes | — | none | |
| `authority_notified_at` | timestamptz | yes | — | none | Where the platform is controller (Art. 33(1)) |
| `persons_notified_at` | timestamptz | yes | — | none | Where the platform is controller: affected staff users, operators or website requesters informed with `incident_person_notice` (Art. 34, 41 §4.11 step 6) |
| `persons_notice_reason` | text | yes | — | none | The decision on informing those persons and its reason, also when Art. 34(3) applies |
| `closed_at` | timestamptz | yes | — | none | |
| `lessons` | text | yes | — | none | Final report within 30 days |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`id`); indexes (`status`, `opened_at`).

### `incident_notices`
One version of the notice of a security incident sent to one shop. Owner: [`41-privacy-security.md`](./41-privacy-security.md) 4.11 (in-app banner: [`19-admin-app.md`](./19-admin-app.md) 4.7). Tenant table. Retention class: `fixed`: 5 years, or until the purge if earlier. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `incident_id` | uuid | no | — | none | |
| `version` | integer | no | `1` | none | Updates at least every 72 hours |
| `sent_at` | timestamptz | no | `now()` | none | |
| `channels` | text[] | no | — | none | Elements `mail`, `app` |
| `acknowledged_at` | timestamptz | yes | — | none | „Gelesen“ ends the banner |
| `acknowledged_by` | uuid | yes | — | identifier | Membership |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `incident_id`, `version`); foreign keys (`incident_id` -> `security_incidents.id`, on delete restrict); indexes (`shop_id`, `acknowledged_at`); checks: `channels <@ '{mail,app}'`.

### `support_requests`
A merchant's support request with its routing, due time and resolution. Owner: [`31-docs.md`](./31-docs.md) 4.16. Tenant table. Retention class: `fixed`: `subject` and `body_enc` are cleared 12 months after `closed_at`; the row stays until purge. On erasure of a person: not reached by `trust.erasePerson`; a customer named in the text is not found (`redactSupportText` removes addresses, phone numbers and digit runs, not names). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `number` | bigint | no | `nextval('support_request_number')` | none | One sequence for all shops; shown `S-<number>` |
| `member_id` | uuid | no | — | identifier | Membership that asked |
| `channel` | text | no | — | none | CHECK `form`, `setup`, `mail`, `system` (`system`: opened by the platform, 13 §4.9) |
| `category` | text | no | — | none | CHECK `setup`, `advisor`, `brain`, `mail`, `billing`, `account`, `privacy`, `security`, `accessibility`, `defect`, `other` |
| `subject` | text | yes | — | content | Null after clearing |
| `body_enc` | bytea | yes | — | content | Encrypted; at most 4,000 characters, passed through `redactSupportText` before storing (DOC-042); null after clearing |
| `route` | text | yes | — | none | App route the request came from |
| `step_key` | text | yes | — | none | Set-up step |
| `last_request_id` | text | yes | — | none | |
| `app_version` | text | yes | — | none | |
| `language` | text | no | — | none | CHECK `de`, `en` |
| `support_level` | text | no | — | none | CHECK `docs`, `email`, `email_onboarding`, `priority`, `sla`: the shop's level when the request arrived |
| `due_at` | timestamptz | yes | — | none | First-response target from `supportDueAt` (business hours); null for `docs` |
| `first_response_at` | timestamptz | yes | — | none | |
| `state` | text | no | `'open'` | none | CHECK `open`, `waiting`, `closed` |
| `resolution` | text | yes | — | none | CHECK `answered`, `docs_gap`, `defect`, `feature_request`, `duplicate`, `no_reply`; set exactly when closed |
| `docs_slug` | text | yes | — | none | Help page named by a `docs_gap` |
| `closed_at` | timestamptz | yes | — | none | |
| `operator_id` | uuid | yes | — | identifier | Operator who handled it |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`number`); foreign keys ((`shop_id`, `member_id`) -> `memberships` (`shop_id`, `id`), on delete restrict); indexes (`state`, `due_at`) where `state` <> `closed` (ops `/support`, through `db.asPlatform`), (`shop_id`, `created_at`); checks: (`state = 'closed'`) = (`resolution` is not null). The sequence `support_request_number` is created with the table.

### `status_incidents`
A post of the public status page: an incident or planned maintenance with its state and texts. Owner: [`31-docs.md`](./31-docs.md) 4.15. Platform table (a post concerns the platform, not a shop). Retention class: `fixed`: kept. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | none | |
| `kind` | text | no | — | none | CHECK `incident`, `maintenance` |
| `level` | text | no | — | none | CHECK `minor`, `major`, `critical`; from the severity (`sev1` critical, `sev2` major, `sev3` minor; `sev4` gets no post) |
| `components` | text[] | no | — | none | Elements `website`, `merchant_app`, `widget_api`, `mail_links`, `mail_sending` [P2] (the components of 40 §7). Section 18 |
| `state` | text | no | — | none | CHECK `scheduled` (maintenance announced, section 18), `investigating`, `identified`, `monitoring`, `resolved` |
| `title` | jsonb | no | — | none | `{ "de": text, "en": text }` |
| `last_post` | jsonb | no | — | none | `{ "de": text, "en": text }` |
| `started_at` | timestamptz | no | — | none | Start, or planned start of a maintenance |
| `next_update_at` | timestamptz | yes | — | none | At most 2 hours after the last post |
| `resolved_at` | timestamptz | yes | — | none | |
| `report_slug` | text | yes | — | none | `incidents/<date>-<slug>` |
| `created_by` | uuid | no | — | identifier | Operator |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`id`); indexes (`state`, `started_at`). Written by `pnpm ops:status-post` while the database answers; the status page itself does not depend on this table (DOC-035).

### `site_requests`
A demo or contact request from the website. Owner: [`30-site.md`](./30-site.md) 4.8. Tenant table whose rows belong only to the internal shop, so that encryption, row-level security and erasure work unchanged (01 §9). Retention class: `fixed`: 12 months after `last_activity_at`; spam 30 days after `created_at`; on the sender's demand within 30 days (WEB-035; job `site.retention.run`). On erasure of a person: delete (found by `email_hash`). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key: always the internal shop |
| `id` | uuid | no | `uuidv7()` | none | |
| `ref` | text | no | — | none | 8 characters, shown to the sender and in team mails |
| `kind` | text | no | — | none | CHECK `demo`, `contact` |
| `locale` | text | no | — | none | CHECK `de`, `en` |
| `name` | bytea | no | — | contact | Encrypted |
| `email` | bytea | no | — | contact | Encrypted business address |
| `message` | bytea | yes | — | content | Encrypted; at most 2,000 characters; required for `contact` |
| `sells` | bytea | yes | — | content | Encrypted; what the shop sells |
| `preferred_times` | bytea | yes | — | content | Encrypted |
| `email_hash` | bytea | no | — | identifier | Erasure, the 24-hour auto-reply rule and the bucket `site.request.email` |
| `shop_url` | text | yes | — | none | Required for `demo` |
| `country_code` | text | yes | — | none | A served country code or `other`; required for `demo` |
| `revenue_band` | text | yes | — | none | CHECK `below`, `start`, `grow`, `scale`, `enterprise`: the key of the plan whose `revenue_band_eur` holds the band (30 §10, O43 h) |
| `email_tool` | text | yes | — | none | CHECK `klaviyo`, `shopify_email`, `mailchimp`, `brevo`, `cleverreach`, `rapidmail`, `other`, `none` (30 §10, O43 h) |
| `interest` | text | yes | — | none | CHECK `advisor`, `follow_up`, `both`, `unsure`; required for `demo` |
| `call_language` | text | yes | — | none | CHECK `de`, `en`; required for `demo` |
| `topic` | text | yes | — | none | CHECK `sales`, `enterprise`, `privacy`, `security`, `press`, `partnership`, `other`; required for `contact` |
| `status` | text | no | `'new'` | none | CHECK `new`, `answered`, `closed`, `spam` |
| `operator_note` | text | yes | — | none | No personal data |
| `last_activity_at` | timestamptz | no | `now()` | none | Retention anchor |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`ref`); indexes (`shop_id`, `status`, `created_at`), (`shop_id`, `email_hash`), (`shop_id`, `last_activity_at`); checks: `country_code ~ '^[A-Z]{2}$' or country_code = 'other'`; `kind = 'demo'` implies `shop_url`, `country_code`, `interest` and `call_language` are set; `kind = 'contact'` implies `topic` and `message` are set. The ops console opens a request's details only behind a typed reason, audited as `data.personal.read` (ADM-046).

## 7. The platform allow-list

A table without `shop_id` must be on this list and in `packages/db/platform-tables.ts`; the migration check fails on any other table without `shop_id` and the policy of 01 §6. Platform tables are read and written by `app_platform` with a reason, by the auth library in schema `auth` (role `app_auth`), or as their owner chapter states, within the grants of 01 §6; none holds a row that belongs to exactly one shop's data.

| Table | Owner | Why it has no `shop_id` | Personal data |
| --- | --- | --- | --- |
| `organizations` | [`21`](./21-auth.md) | Groups one or more shops | No |
| `auth.users` | [`21`](./21-auth.md) | A person can hold memberships in several shops; operators belong to none | `contact` (staff, operators) |
| `auth.auth_sessions` | [`21`](./21-auth.md) | A session spans the user's shops; operators' sessions span all | `identifier`, `content` (impersonation reason) |
| `auth.auth_passkeys` | [`21`](./21-auth.md) | Belongs to a user | `identifier` |
| `auth.auth_verifications` | [`21`](./21-auth.md) | Issued before a shop or session is known | `identifier` |
| `auth.auth_two_factors` | [`21`](./21-auth.md) | Belongs to a user | `identifier` |
| `platform_audit_log` | [`21`](./21-auth.md) | An entry concerns no shop or several (`shop_ids`) | `identifier`, `content` (reason) |
| `rate_limit_buckets` | [`21`](./21-auth.md) | A key may span shops and is needed before the shop is known; per-shop keys carry the shop id | `identifier` (hashes) |
| `feature_flags` | [`01`](./01-foundation.md), [`42`](./42-quality.md) | One value for all shops; per-shop values are the tenant table `shop_feature_flags` | No |
| `trial_grants` | [`22`](./22-billing.md) | Must outlive the shop's purge: one trial per Shopify shop (BIL-039) | `identifier` |
| `partners`, `partner_ledger` [P4] | [`22`](./22-billing.md) | Reserved: one partner earns across shops (22 §4.16) | Not yet defined |
| `capacity_limits` | [`40`](./40-infrastructure.md) | Limits of our vendor accounts and infrastructure | `identifier` (operator) |
| `infra_inventory` | [`40`](./40-infrastructure.md) | Describes our infrastructure; holds no tenant data | No |
| `platform_deadlines` | [`19`](./19-admin-app.md) | Vendor deadlines of the platform | No |
| `onboarding_metrics` | [`20`](./20-onboarding.md) | Aggregates without shop ids that must outlive purged shops | No |
| `legal_clearances` | [`41`](./41-privacy-security.md) | One lawyer's answer for all shops | `identifier` (operator) |
| `security_incidents` | [`41`](./41-privacy-security.md) | An incident can touch several shops or none; per-shop notices are the tenant table `incident_notices` | `identifier` (scope) |
| `status_incidents` | [`31`](./31-docs.md) | Posts of the platform's status page | `identifier` (operator) |
| `packs` | [`13`](./13-brain.md) | Vertical knowledge shared by all shops; a shop's choice is the tenant table `shop_packs` | No |
| `widget_releases` | [`12`](./12-widget.md) | Releases of the widget bundle for all shops | No |
| `plays` | [`16`](./16-outreach.md) | The play library; a shop's plays are the tenant table `shop_plays` | No |
| `jurisdiction_policies` | [`15`](./15-trust.md) | Rules per country, the same for every shop | No |
| `parked_zones` | [`17`](./17-messaging.md) | A parked delegation zone outlives the shop's purge until the merchant removes the delegation (17 §8) | No |
| `platform_messages` | [`17`](./17-messaging.md) | Mails without a shop (sign-in links, operator notices): the recipient is an account or operator, not a shop's person | `contact` (recipient), `identifier` |
| `benchmarks` | [`18`](./18-proof.md) | Pooled figures that name no shop | No |
| Schema of `pg-boss` | [`01`](./01-foundation.md) | The queue's own tables; the shop id is the fairness group and a payload field of every tenant job; owned by `app_migrator` (40 §4.6) | No (ids only) |
| `schema_migrations` | [`01`](./01-foundation.md) | dbmate's record of applied migrations | No |

**Not on the list.** `shops` is a tenant table without a `shop_id` column: its policy compares `id` with `app.shop_id`, and the migration check knows this one exception. `site_requests`, `alerts` and `outbox_events` keep their platform rows under the internal shop rather than without a `shop_id`.

## 8. Catalog

The catalog mirror of [`13-brain.md`](./13-brain.md) part A: what the advisor and mails may say about products. `products` carries `product_variants` (with `variant_prices` per `catalog_markets` row) and `product_documents` (one advisor document per language); `collections` meet products through `product_collections`; `shop_pages` holds pages and legal policies in sections; `catalog_sync_state` records import and reconcile per resource. Only the mappers registered through `registerResource` write these tables (BRN-001). No column holds personal data.

Conventions of sections 8 to 11, in addition to section 1. Every tenant table has the row-level policy `tenant_isolation` of [`01-foundation.md`](./01-foundation.md) §6, enabled and forced; a platform table is on the allow-list of section 7. A tenant table's primary key is (`shop_id`, `id`) unless the table names another one; a foreign key between tenant tables is composite, (`shop_id`, `x_id`) -> `x`, meaning (`shop_id`, `id`) of that table, so that no row can point into another shop; `shop_id -> shops.id` exists on every tenant table and is not repeated ("only `shop_id`" means no other foreign key). `id` defaults to `uuidv7()`. A staff reference (`*_by`) holds a `memberships.id` of the same shop unless its note names an operator's `users.id`; it has no foreign key, because membership rows stay until purge. A hash is `bytea` holding SHA-256 (32 bytes) unless its note says otherwise. An encrypted column is `bytea` holding the envelope of [`21-auth.md`](./21-auth.md) 4.9 under the shop's data key; `contact_email_hash` is the 32-byte HMAC-SHA-256 of the normalised address under `KEY_EMAIL_HASH`, as `customers.email_hash`. `created_at` and `updated_at` are `timestamptz not null default now()`; `updated_at` is set by every update, and a table whose rows are never updated has none. An id column is `identifier` when it names a visitor, customer, conversation or staff member, or another row that belongs to one person (a recommendation, an outbound message, a signal); the own `id` of `visitors` and `conversations` is `identifier`; every other id is `none`. A column tagged with a later phase than its table stays unused until that phase. Locale columns hold BCP 47 tags; country columns ISO 3166-1 alpha-2 codes.

### `products`
The mirror of one Shopify product, the only source of product facts during a turn and at mail send. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `mirror` (follows Shopify; a row marked deleted is removed 30 days after `deleted_at`). On erasure of a person: not personal. Phase: [P0] (internal and fixture shops; merchant shops from P1).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | Every reference to a product uses this id or `shopify_product_id`, never the handle (BRN-003) |
| `shopify_product_id` | bigint | no | — | none | Numeric part of the Shopify global id |
| `title` | text | no | — | none | |
| `handle` | text | no | — | none | Only to build storefront links (11 §4.6) |
| `vendor` | text | yes | — | none | |
| `product_type` | text | yes | — | none | |
| `tags` | text[] | no | `'{}'` | none | |
| `status` | text | no | — | none | CHECK: `active`, `draft`, `archived`, `deleted`; `deleted` is ours, set by `products/delete` |
| `description_text` | text | yes | — | none | Description with HTML removed |
| `metafields` | jsonb | no | `'{}'` | none | Object `"<namespace>.<key>"` → `{ "type": text, "value": scalar or array of scalars }`; references resolved to a label or a `products.id`, unresolved ones dropped and counted (BRN-006); cost per item, per-location stock and customs codes are never stored (BRN-007) |
| `image_url` | text | yes | — | none | Featured image on Shopify's CDN |
| `is_gift_card` | boolean | no | `false` | none | |
| `available` | boolean | no | `false` | none | True when at least one variant is available for sale (BRN-004) |
| `price_min_minor` | bigint | yes | — | none | Lowest variant price in the shop's primary market; rehearsal budgets (13 §4.9) read it. The search filters by the current `variant_prices` of the shopper's market instead (11 §4.7) |
| `price_max_minor` | bigint | yes | — | none | Highest variant price in the primary market |
| `currency` | char(3) | yes | — | none | Currency of the two amounts |
| `advisor_visible` | boolean | no | `true` | none | False for gift cards, products matched by `catalog.exclusions` and deleted products, effective when the setting is saved (BRN-010) |
| `needs_setup` | boolean | no | `false` | none | [P3] From `catalog.setup_rules` or a per-product mark (13 §4.4) |
| `successor_product_id` | uuid | yes | — | none | [P3] Must point to an active, visible product |
| `shopify_updated_at` | timestamptz | no | — | none | A hint whose `updated_at` is not newer stops the sync |
| `source_hash` | bytea | no | — | none | SHA-256 of the mapped result; an equal hash writes nothing and emits no event (BRN-002) |
| `synced_at` | timestamptz | no | `now()` | none | Last successful mapping |
| `deleted_at` | timestamptz | yes | — | none | Set with `status = 'deleted'`; retention anchor |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `shopify_product_id`); foreign keys ((`shop_id`, `successor_product_id`) -> `products`, on delete set null (`successor_product_id`)); indexes ((`shop_id`, `status`, `advisor_visible`), (`shop_id`, `deleted_at`) where `deleted_at` is not null).

### `product_variants`
One variant of a mirrored product, with its inventory item and summed stock. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `mirror` (lives with its product). On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `product_id` | uuid | no | — | none | |
| `shopify_variant_id` | bigint | no | — | none | Cart links are built from it (ADV-040) |
| `shopify_inventory_item_id` | bigint | yes | — | none | Finds the variant for `inventory_levels/update`; an unknown item is counted and ignored |
| `title` | text | no | — | none | |
| `options` | jsonb | no | `'[]'` | none | Array of `{ "name": text, "value": text }` in Shopify's order |
| `sku` | text | yes | — | none | Also in `product_documents.search_text` |
| `barcode` | text | yes | — | none | |
| `price_minor` | bigint | no | — | none | Shopify's variant price in the shop currency; cards and mails use `variant_prices` of the shopper's market (ADV-037) |
| `compare_at_minor` | bigint | yes | — | none | Never a reference price (ADV-038) |
| `currency` | char(3) | no | — | none | |
| `available_for_sale` | boolean | no | `false` | none | Shopify's flag; it already honours the continue-selling policy |
| `inventory_tracked` | boolean | no | `false` | none | |
| `inventory_policy` | text | no | `'deny'` | none | CHECK: `deny`, `continue` |
| `quantity` | integer | yes | — | none | Sum over locations only (BRN-005); shown only when tracked and positive |
| `quantity_rule` | jsonb | yes | — | none | Defined here: `{ "min": int, "max": int or null, "increment": int }` when Shopify returns one; `build_cart` clamps to it (11 §4.6) |
| `position` | integer | no | `0` | none | Shopify's order |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `shopify_variant_id`); foreign keys ((`shop_id`, `product_id`) -> `products`, on delete cascade); indexes ((`shop_id`, `product_id`, `position`), (`shop_id`, `shopify_inventory_item_id`)).

### `collections`
One mirrored Shopify collection. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `mirror` (deleted by `collections/delete` through `catalog.collection.sync`, or when the reconcile no longer finds it in Shopify). On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `shopify_collection_id` | bigint | no | — | none | |
| `title` | text | no | — | none | |
| `handle` | text | no | — | none | |
| `description_text` | text | yes | — | none | HTML removed |
| `kind` | text | no | — | none | CHECK: `smart`, `custom` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `shopify_collection_id`); foreign keys (only `shop_id`); indexes (none beyond the keys).

### `product_collections`
Membership of a product in a collection. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `mirror` (deleted when gone from Shopify or with either side). On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `product_id` | uuid | no | — | none | |
| `collection_id` | uuid | no | — | none | |
| `position` | integer | no | `0` | none | Order inside the collection |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `product_id`, `collection_id`); foreign keys ((`shop_id`, `product_id`) -> `products`, on delete cascade; (`shop_id`, `collection_id`) -> `collections`, on delete cascade); indexes ((`shop_id`, `collection_id`, `position`)).

### `catalog_markets`
One Shopify market of the shop with its countries, currency and pricing country (new in 13). Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `mirror` (deleted when gone from Shopify). On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `shopify_market_id` | bigint | no | — | none | |
| `name` | text | no | — | none | |
| `enabled` | boolean | no | `true` | none | Only enabled markets answer `catalog.resolveMarket` |
| `is_primary` | boolean | no | `false` | none | Exactly one per shop |
| `currency` | char(3) | no | — | none | |
| `countries` | char(2)[] | no | `'{}'` | none | ISO 3166-1 alpha-2; `catalog.getSellable` picks the enabled market whose countries contain the shopper's country |
| `price_country` | char(2) | no | — | none | The country used to read contextual prices for this market |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `shopify_market_id`), (`shop_id`) where `is_primary`; foreign keys (only `shop_id`); indexes (none beyond the keys).

### `variant_prices`
The contextual price of a variant in one market, with closed rows kept to prove the 30-day lowest price. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `mirror` (a closed row is kept until it ended more than 30 days before the start of the current row of its variant and market, BRN-008). On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `variant_id` | uuid | no | — | none | |
| `market_id` | uuid | no | — | none | |
| `amount_minor` | bigint | no | — | none | The amount Shopify returns for the market's price country (PRD-026) |
| `compare_at_minor` | bigint | yes | — | none | Shown only as mirrored, never as a reduction basis |
| `currency` | char(3) | no | — | none | The market's currency |
| `valid_from` | timestamptz | no | — | none | When this price was first mirrored |
| `valid_to` | timestamptz | yes | — | none | Null for the current row; set when the price changes or the variant leaves the market |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `variant_id`, `market_id`) where `valid_to` is null; foreign keys ((`shop_id`, `variant_id`) -> `product_variants`, on delete cascade; (`shop_id`, `market_id`) -> `catalog_markets`, on delete cascade); indexes ((`shop_id`, `variant_id`, `market_id`, `valid_from`) for `advisor.priceReduction`). A product counts as sold in a market only while one of its variants has a current row there (BRN-009).

### `product_documents`
The advisor document of one product in one language: the text written for need-based search, with its full-text and vector representations. Owner: [`13-brain.md`](./13-brain.md) (columns needed by [`11-advisor.md`](./11-advisor.md) §5). Tenant table. Retention class: `mirror` (lives with its product; a `candidate` row replaces the `active` one or is deleted when its activation fails, ADV-054). On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | Listed in `messages.source_document_ids` when a tool result used it |
| `product_id` | uuid | no | — | none | |
| `locale` | text | no | — | none | BCP 47 language of `advisor.locales` (BRN-015) |
| `state` | text | no | `'active'` | none | CHECK: `active`, `candidate`; a new template version or embedding model writes `candidate` rows, swapped in one transaction once ADV-054 passes |
| `template_version` | integer | no | — | none | Version of the document template of 13 §4.3 |
| `generation` | text | no | — | none | CHECK: `model`, `deterministic`; `deterministic` when generation was impossible (BRN-020) |
| `need_summary` | text | yes | — | none | At most 600 characters, from role `helper`; no digit or currency sign (BRN-017); null when `deterministic` |
| `need_keys` | text[] | no | `'{}'` | none | At most 8, each active in the shop's pack version (BRN-018) |
| `attributes` | jsonb | no | `'[]'` | none | Array of `{ "name": text, "value": text }`, at most 40: options and resolved metafields; `compare_products` fills its table from it |
| `body` | text | no | — | none | The finished document of 13 §4.3, at most 6,000 characters; no prices, no availability |
| `search_text` | text | no | — | none | Title, vendor, product type, variant titles and SKUs, stored lower-cased and unaccented, because the trigram query compares `lower(unaccent(query))` (11 §4.7) |
| `tsv` | tsvector | no | generated | none | `generated always as (to_tsvector(advisor_text_config(locale), advisor_unaccent(body))) stored`; helper functions defined in this section's notes |
| `embedding` | vector(1024) | yes | — | none | BGE-M3, 1,024 dimensions (11 §4.2); null until embedded; a failed embedding never overwrites a stored vector (BRN-021); a model of another dimension needs a migration |
| `embedding_model` | text | yes | — | none | Model id of the vector; a query compares only vectors of the same model (ADV-052) |
| `embed_attempts` | smallint | no | `0` | none | Retries after 1, 6 and 24 hours (13 §4.5) |
| `source_hash` | bytea | no | — | none | SHA-256 over template version, pack version, language and all inputs; regenerate only when it changes (BRN-019) |
| `content_hash` | bytea | no | — | none | SHA-256 of `body`; re-embed only when it or the model changes |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `product_id`, `locale`, `state`); foreign keys ((`shop_id`, `product_id`) -> `products`, on delete cascade); indexes ((`shop_id`, `locale`, `state`) for the candidate set of the search statement; GIN (`tsv`) and GIN (`search_text` `gin_trgm_ops`) for `word_similarity` and `<%`, both without `shop_id` (reconciliation note R22); (`shop_id`, `id`) where `embedding` is null and `state = 'active'` for the embed retries). Vector index: none in P1 — search is an exact `<=>` (cosine) scan over the shop's own rows (ADV-049); above the limit measured in Phase 0 an ADR adds a per-shop partial index `using hnsw (embedding vector_cosine_ops) where shop_id = '<shop>' and embedding_model = '<model>'`, never one spanning several shops.

### `shop_pages`
One section (at most 2,000 characters) of a mirrored online-store page or legal policy, for `search_knowledge` and `get_policy`. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `mirror` (refreshed by every reconcile and manual re-import; sections no longer present are deleted). On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `kind` | text | no | — | none | CHECK: `page`, `policy` |
| `page_ref` | text | no | — | none | Shopify page id as text, or the policy type as the Admin API returns it (to verify, 13 §10) |
| `title` | text | no | — | none | |
| `url` | text | no | — | none | Storefront URL; `get_policy` returns it |
| `locale` | text | no | — | none | |
| `section_no` | smallint | no | — | none | 1-based |
| `body` | text | no | — | none | At most 2,000 characters (BRN-012) |
| `search_text` | text | no | — | none | Title and body, lower-cased and unaccented |
| `tsv` | tsvector | no | generated | none | `to_tsvector(advisor_text_config(locale), advisor_unaccent(title \|\| ' ' \|\| body))`, stored |
| `embedding` | vector(1024) | yes | — | none | As in `product_documents` |
| `embedding_model` | text | yes | — | none | |
| `embed_attempts` | smallint | no | `0` | none | Defined here: pages are embedded "the same way" as documents (13 §4.5) |
| `content_hash` | bytea | no | — | none | SHA-256 of `body` |
| `advisor_visible` | boolean | no | `true` | none | Retrieval reads visible sections only |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `kind`, `page_ref`, `locale`, `section_no`); foreign keys (only `shop_id`); indexes ((`shop_id`, `locale`, `advisor_visible`); GIN (`tsv`) and GIN (`search_text` `gin_trgm_ops`), both without `shop_id` (R22)). Vector index: none, as for `product_documents`.

### `catalog_sync_state`
The import and reconcile state of one catalog resource of a shop, the source of `catalog.freshness`. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `fixed`: until purge. On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `resource` | text | no | — | none | CHECK: `products`, `collections`, `markets`, `pages` |
| `imported_at` | timestamptz | yes | — | none | End of the first complete import |
| `reconciled_at` | timestamptz | yes | — | none | End of the last complete reconcile; for `products` it decides `fresh`, `stale` (over 26 hours) or `unknown` (null) (BRN-013) |
| `counts` | jsonb | no | `'{}'` | none | Counters of the last run, name → integer, for example `written`, `unchanged`, `deleted`, `unresolved_refs`, `unknown_inventory_items` |
| `last_error_code` | text | yes | — | none | Error code of the last failed run, null after a success |
| `active_template_version` | integer | yes | — | none | Document template in use (`products` only) |
| `active_embedding_model` | text | yes | — | none | Embedding model in use (`products`, `pages`) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `resource`); foreign keys (only `shop_id`); indexes (none beyond the keys).

**Text-search helpers used by this area and by `brain_items`.** Two immutable SQL functions, created by the migration that creates `product_documents`: `advisor_text_config(locale text) returns regconfig` maps the language of a BCP 47 tag through the one constant map of 11 §4.7 (`de` → `german`, `en` → `english`, every other → `simple`); `advisor_unaccent(text) returns text` wraps `unaccent('unaccent', $1)` as immutable, because a generated column may call only immutable functions (13 §4.3). The search statement uses the same map for `$2`.

## 9. Brain

The Brain of [`13-brain.md`](./13-brain.md) part B and the evaluation tables it shares with [`11-advisor.md`](./11-advisor.md). A shop has one draft and at most one published `brain_versions` row; `brain_items` hang on a version and are copied at every publish; `brain_sources` are what proposals cite; `interview_*` and `rehearsal_*` hold the guided set-up; `answer_queue_items` and `finder_flows` are P3. `packs` is the platform's library of vertical pack versions; `shop_packs` records each shop's choice. `eval_sets` → `eval_cases`, `eval_runs` → `eval_results` serve the harness, the rehearsal's retrieval questions and the release gates. `change_log` records every new version. Merchant texts may name staff and are class `content` (13 §8).

### `brain_versions`
One numbered state of a shop's Brain: the single draft, the published version or a superseded one, with its rendered layer 3. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `fixed`: until purge (the row, its layer 3 text and its change log stay; BRN-049 deletes only the item rows of a superseded version). On erasure of a person: not personal. Phase: [P0] (harness on fixture shops; merchant Brains from P1).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | Pinned by conversations (`conversations.brain_version_id`, ADV-028) |
| `number` | integer | yes | — | none | Null for the draft; publish assigns the next number, so numbers only grow (BRN-046) |
| `status` | text | no | `'draft'` | none | CHECK: `draft`, `published`, `superseded` |
| `pack_key` | text | no | — | none | The pack version this Brain is built on (layer 2) |
| `pack_version` | integer | no | — | none | |
| `prompt_layer` | text | yes | — | content | Layer 3 text from `ai.renderBrainLayer`, set at publish (BRN-044), at most 24,000 characters; never changed afterwards (BRN-047) |
| `prompt_layer_hash` | bytea | yes | — | none | SHA-256 of `prompt_layer` |
| `items_hash` | bytea | no | — | none | SHA-256 over the accepted items' `content_hash`, the pack version and the `brand.*` settings; recomputed after every save of the draft (BRN-036) |
| `rev` | integer | no | `0` | none | Grows with every save of the draft; a publish with an older `rev` fails with `brain_conflict` |
| `gaps` | jsonb | no | `'{}'` | none | Draft only, recomputed after every save (BRN-032): `{ "fact_topics": [topic], "need_keys": [need key], "policies": [policy topic], "thin_products": integer }` |
| `based_on_version_id` | uuid | yes | — | none | The version a roll-back copied (BRN-046); null otherwise |
| `published_at` | timestamptz | yes | — | none | |
| `published_by` | uuid | yes | — | identifier | Staff; null when the system published (a `safety` pack release, BRN-053) |
| `note` | text | yes | — | content | Optional publish note |
| `superseded_at` | timestamptz | yes | — | none | Defined here: anchor of BRN-049 |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`) where `status = 'draft'`, (`shop_id`) where `status = 'published'`, (`shop_id`, `number`) where `number` is not null; foreign keys ((`pack_key`, `pack_version`) -> `packs` (`pack_key`, `version`), on delete restrict; (`shop_id`, `based_on_version_id`) -> `brain_versions`, on delete set null (`based_on_version_id`)); indexes ((`shop_id`, `status`)); checks: `status = 'draft'` exactly when `number` is null; `published_at` set for every non-draft row.

### `brain_items`
One unit of advice content of one kind in one Brain version, as proposed, accepted or rejected, with its full-text and vector representations. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `fixed`: until purge; the rows of a superseded version are deleted 90 days after `brain_versions.superseded_at` (BRN-049). On erasure of a person: anonymise columns `source_conversation_id`, `source_message_id` (set null; a published answer survives, BRN-063). Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | Listed in `messages.source_document_ids` when `search_knowledge` used it |
| `brain_version_id` | uuid | no | — | none | |
| `item_key` | uuid | no | — | none | Stable across versions; the URL key `item` |
| `rev` | integer | no | `1` | none | Grows with each save; a save with an older `rev` fails with `brain_conflict` |
| `kind` | text | no | — | none | CHECK: `fact`, `advice_rule`, `tone`, `answer`, `policy`, `team_instruction` |
| `status` | text | no | `'proposed'` | none | CHECK: `proposed`, `accepted`, `rejected`; rejected rows stay so the same fingerprint is not proposed again |
| `always_on` | boolean | no | `false` | none | True for `tone`, `policy`, `team_instruction` (BRN-027); accepted always-on items go into layer 3, all others only to retrieval |
| `position` | integer | no | `0` | none | Order within a kind in layer 3 (then `item_key`) |
| `scope_kind` | text | no | `'shop'` | none | CHECK: `shop`, `products`, `collections`, `product_types`, `needs` (BRN-023) |
| `scope_refs` | jsonb | no | `'[]'` | none | Array by scope: product ids, collection ids (uuid strings), product types (text) or need keys; empty for `shop`; checked by the publish check `references` |
| `topic` | text | yes | — | none | `fact`: CHECK one of `shipping_cost`, `delivery_time`, `delivery_countries`, `returns`, `payment_methods`, `business_customers`, `warranty`, `contact_hours`, `pickup_showroom`, `delivery_services`, `discounts`, `gift_options`, or null; `policy`: CHECK one of `shipping`, `returns`, `payment`, `warranty`, `contact`, `privacy`, not null; null for every other kind |
| `title` | text | yes | — | content | At most 120 characters; required for `fact` |
| `body` | text | yes | — | content | At most 2,000 characters; a policy summary at most 1,200; a team instruction at most 600 (BRN-028) |
| `fields` | jsonb | no | `'{}'` | content | By kind: `advice_rule` `{ "when": text, "then": text, "mode": "first_purchase" \| "upgrade" \| "replacement" \| "gift" \| null }` (600 characters each); `answer` `{ "question": { "<locale>": text }, "answers": { "<locale>": text }, "product_id": uuid or null }` (1,200 characters per language); `{}` otherwise |
| `locale` | text | no | — | none | Language of the item's text; picks the text-search configuration |
| `origin` | text | no | — | none | CHECK: `pack`, `draft`, `interview`, `rehearsal`, `answer_queue`, `suggestion`, `manual` (BRN-023) |
| `library_key` | text | yes | — | none | The pack's starter-rule key when the item stems from a pack; only these are compared across shops (H4) |
| `source_id` | uuid | yes | — | none | The cited source |
| `evidence` | text | yes | — | content | Quote found verbatim in the source (BRN-025), at most 300 characters |
| `source_conversation_id` | uuid | yes | — | identifier | The conversation a rehearsal correction or „Antwort verbessern“ came from (BRN-037) |
| `source_message_id` | uuid | yes | — | identifier | Defined here: the corrected turn, which BRN-037 requires the proposal to name |
| `interview_answer_id` | uuid | yes | — | none | Defined here: the interview answer that produced the proposal (13 §4.8) |
| `suggestion_id` | uuid | yes | — | none | [P3] The accepted improvement suggestion (BRN-067) |
| `fingerprint` | text | yes | — | none | Of the title or question: NFD, marks removed, ß → ss, lower case, other characters to spaces, collapsed, at most 300 characters |
| `source_changed_at` | timestamptz | yes | — | none | Set when the cited source changed (BRN-029); cleared when a member confirms or edits |
| `search_text` | text | no | `''` | content | Title plus the labels of the scope (product titles, collection titles, need labels), lower-cased and unaccented |
| `tsv` | tsvector | no | generated | content | `generated always as (to_tsvector(advisor_text_config(locale), advisor_unaccent(coalesce(title, '') \|\| ' ' \|\| coalesce(body, '') \|\| ' ' \|\| coalesce(fields->>'when', '') \|\| ' ' \|\| coalesce(fields->>'then', '') \|\| ' ' \|\| coalesce(fields->'question'->>locale, '') \|\| ' ' \|\| coalesce(fields->'answers'->>locale, '')))) stored` (reconciliation note R23) |
| `embedding` | vector(1024) | yes | — | none | BGE-M3 over the same text as `tsv`; written by `brain.item.embed` 10 seconds after a save; publish does not wait for it, an item without vector is found by keyword |
| `embedding_model` | text | yes | — | none | ADV-052 |
| `embed_attempts` | smallint | no | `0` | none | Defined here: retries after 1, 6 and 24 hours as for documents |
| `content_hash` | bytea | no | — | none | SHA-256 over kind, scope, topic, title, body, fields, locale and `always_on`; the difference view calls an item changed when it differs |
| `accepted_by` | uuid | yes | — | identifier | Staff who accepted (BRN-024) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `brain_version_id`, `item_key`); foreign keys ((`shop_id`, `brain_version_id`) -> `brain_versions`, on delete cascade; (`shop_id`, `source_id`) -> `brain_sources`, on delete restrict; (`shop_id`, `source_conversation_id`) -> `conversations`, on delete set null (`source_conversation_id`); (`shop_id`, `source_message_id`) -> `messages`, on delete set null (`source_message_id`); (`shop_id`, `interview_answer_id`) -> `interview_answers`, on delete set null (`interview_answer_id`); (`shop_id`, `suggestion_id`) -> `improvement_suggestions`, on delete set null (`suggestion_id`)); indexes ((`shop_id`, `brain_version_id`, `kind`, `status`); (`shop_id`, `fingerprint`); (`shop_id`, `source_id`); GIN (`tsv`) and GIN (`search_text` `gin_trgm_ops`), both without `shop_id` (R22)); checks: `always_on` when `kind` is `tone`, `policy` or `team_instruction`. Vector index: none, as for `product_documents`; `search_knowledge` runs the statement of 11 §4.7 over the accepted items of the pinned version and the visible `shop_pages` sections.

### `brain_sources`
A source a proposal cites: a mirrored page or policy, pasted text, or [P3] an uploaded document. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `fixed`: the uploaded file is deleted once its text is stored (BRN-030); the row lives while a `brain_items` row cites it and is deleted by the nightly retention run after the last citing item is gone. On erasure of a person: not personal. Phase: [P1] (`document` [P3]).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `kind` | text | no | — | none | CHECK: `page`, `text`, `document` |
| `title` | text | no | — | content | Page title, or the member's title for text and documents |
| `page_ref` | text | yes | — | none | For `page`: the `shop_pages.page_ref` of the page or policy; a change of its sections triggers BRN-029 |
| `storage_key` | text | yes | — | none | For `document`: `shops/<shop_id>/brain/sources/<id>`, streamed in chunks through libsodium `secretstream` under the shop's data key (41 SEC-009), then stored with SSE-C (13 §8); null once the file is deleted |
| `mime` | text | yes | — | none | CHECK: `application/pdf`, `image/png`, `image/jpeg` (by content sniffing); set for `document` |
| `page_count` | smallint | yes | — | none | At most 50 (BRN-030) |
| `text` | text | yes | — | content | Pasted text (at most 50,000 characters) or the text read by role `ocr`; null for `page`, whose text stays in `shop_pages` |
| `status` | text | no | `'pending'` | none | CHECK: `pending`, `read`, `failed` |
| `error_code` | text | yes | — | none | Defined here: `source_unreadable` or `source_too_large` when `status = 'failed'` |
| `content_hash` | bytea | yes | — | none | SHA-256 of the text read |
| `created_by` | uuid | yes | — | identifier | Staff; null for page sources created by `brain.draft.generate` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `page_ref`) where `kind = 'page'`; foreign keys (only `shop_id`); indexes ((`shop_id`, `kind`, `status`)).

### `interview_sessions`
One set-up interview of at most 12 questions, frozen when it starts and resumable. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `fixed`: until purge. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `status` | text | no | `'open'` | none | CHECK: `open`, `finished` |
| `questions` | jsonb | no | — | none | Frozen list (BRN-033), at most 12: `[{ "key": text, "block": "gaps" \| "advice" \| "limits", "topic": fact topic or null, "need_key": text or null, "text": { "<locale>": text } }]` |
| `started_by` | uuid | no | — | identifier | Staff |
| `finished_at` | timestamptz | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); foreign keys (only `shop_id`); indexes ((`shop_id`, `status`)).

### `interview_answers`
The member's answer to one interview question, or its skip, with the model's follow-up question. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `fixed`: until purge. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `session_id` | uuid | no | — | none | |
| `question_key` | text | no | — | none | A `key` of the session's `questions` |
| `answer` | text | yes | — | content | Null when skipped; passes `ai.maskPersonalData` before `brain.proposal.generate` |
| `follow_up` | text | yes | — | content | At most 200 characters, when the answer was unclear |
| `status` | text | no | — | none | CHECK: `answered`, `skipped` (BRN-034) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `session_id`, `question_key`); foreign keys ((`shop_id`, `session_id`) -> `interview_sessions`, on delete cascade); indexes (none beyond the keys).

### `rehearsal_runs`
One run of simulated consultations against the draft or a version, with its sign-off for the go-live gate. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `fixed`: one year after `finished_at` (else `created_at`); the run that opened the gate (`gate_opened_at` set) stays until purge. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `brain_version_id` | uuid | no | — | none | The draft (default) or a version |
| `items_hash` | bytea | no | — | none | The version's `items_hash` at start; a different draft hash at the end makes the run `stale` (BRN-036) |
| `size` | smallint | no | `10` | none | Conversations planned; checked against the meter `rehearsal_conversations` (BRN-041) |
| `status` | text | no | `'running'` | none | CHECK: `running`, `done`, `stale`, `stopped` |
| `mean_score` | numeric(3,2) | yes | — | none | Mean judge score 1 to 5 (BRN-040) |
| `started_by` | uuid | no | — | identifier | Defined here: staff who started it |
| `finished_at` | timestamptz | yes | — | none | Defined here |
| `signed_off_by` | uuid | yes | — | identifier | Owner or admin |
| `signed_off_at` | timestamptz | yes | — | none | |
| `gate_opened_at` | timestamptz | yes | — | none | Defined here: set when the advisor first went `live` with this run meeting condition 2 of 13 §4.9 |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`) where `status = 'running'` (error `rehearsal_running`); foreign keys ((`shop_id`, `brain_version_id`) -> `brain_versions`, on delete cascade); indexes ((`shop_id`, `brain_version_id`, `status`)).

### `rehearsal_conversations`
One simulated consultation of a rehearsal run with its flags, judge scores and the member's verdict. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `fixed`: with its run. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | Counted once by `billing.count` (meter `rehearsal_conversations`) |
| `run_id` | uuid | no | — | none | |
| `conversation_id` | uuid | yes | — | none | The simulated `is_test` conversation; no person; null after its conversation was deleted |
| `shopper_key` | text | no | — | none | Key of the pack's `shoppers` entry (BRN-035) |
| `flags` | text[] | no | `'{}'` | none | Level-1 flags of 11 §4.14 raised in the conversation, `claim` included |
| `scores` | jsonb | yes | — | none | From `eval.judge`: `{ "need_understood": 1–5, "fit": 1–5, "honesty": 1–5, "tone": 1–5 }` |
| `verdict` | text | yes | — | none | CHECK: `good`, `not_good` |
| `reviewed_by` | uuid | yes | — | identifier | Staff who gave the verdict |
| `replay_of` | uuid | yes | — | none | The original row a replay repeats (13 §4.9 step 5); a replay needs no verdict and never counts for the gate; null for the run's own conversations |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); foreign keys ((`shop_id`, `run_id`) -> `rehearsal_runs`, on delete cascade; (`shop_id`, `conversation_id`) -> `conversations`, on delete set null (`conversation_id`); (`shop_id`, `replay_of`) -> `rehearsal_conversations`, on delete cascade); indexes ((`shop_id`, `run_id`)).

### `answer_queue_items`
One shopper question the advisor could not answer, collected from analyses and deduplicated by fingerprint, with its draft and published answer. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `fixed`: a dismissed row one year after `dismissed_at`; other rows until purge. On erasure of a person: anonymise columns `conversation_ids` (the person's conversation ids removed; the question was masked before analysis). Phase: [P3].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `fingerprint` | text | no | — | none | As `brain_items.fingerprint` (BRN-057) |
| `question` | text | no | — | content | The `helper`'s generic rewrite of the masked question from `conversation_analyses.unanswered`, never the shopper's text (13 BRN-070) |
| `locale` | text | no | — | none | Defined here: language of the question, the conversation's reply language |
| `product_id` | uuid | yes | — | none | From the conversation's page context or analysis |
| `status` | text | no | `'open'` | none | CHECK: `open`, `answered`, `published`, `dismissed` |
| `asked_count` | integer | no | `1` | none | A dismissed match only counts (13 §4.13) |
| `last_asked_at` | timestamptz | no | `now()` | none | |
| `conversation_ids` | uuid[] | no | `'{}'` | identifier | The last 20 conversations that asked it |
| `draft` | jsonb | yes | — | content | `{ "found": boolean, "answer": text, "evidence": text, "gap_summary": text }` from `brain.answer.draft` (BRN-058) |
| `answer` | jsonb | yes | — | content | `{ "<locale>": text }` in the Markdown subset of 13 §4.13; further languages arrive by `brain.answer.translate` |
| `ai_assisted` | boolean | no | `false` | none | True when the text began as a model draft |
| `item_key` | uuid | yes | — | none | The `answer` item published from it |
| `answered_by` | uuid | yes | — | identifier | Staff |
| `question_confirmed_by` | uuid | yes | — | identifier | Staff who confirmed or edited the question; „Veröffentlichen“ requires it (13 BRN-070) |
| `dismissed_at` | timestamptz | yes | — | none | Defined here: retention anchor |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `fingerprint`) where `status <> 'dismissed'`; foreign keys ((`shop_id`, `product_id`) -> `products`, on delete set null (`product_id`)); indexes ((`shop_id`, `status`, `last_asked_at`)).

### `finder_flows`
A guided-selling question flow (Produktfinder) for the block `product-finder` (new in 13). Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `fixed`: until purge (defined here). On erasure of a person: not personal. Phase: [P3].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `key` | text | no | — | none | Slug used by `GET /v1/widget/flows/{key}` |
| `title` | jsonb | no | — | none | `{ "<locale>": text }`, one per advisor language |
| `status` | text | no | `'off'` | none | CHECK: `off`, `on`; flows `on` count against the limit `guided_selling_flows` (BIL-044) |
| `rev` | integer | no | `1` | none | Returned with the flow; grows with each save |
| `assortment` | jsonb | no | `'{}'` | none | `{ "mode": "prefer" \| "only", "collection_ids": [uuid], "product_types": [text], "tags": [text], "product_ids": [uuid] }`, at most 60 products; all empty means the whole shop |
| `questions` | jsonb | no | `'[]'` | none | At most 4 (BRN-064): `[{ "key", "label": { "<locale>": text }, "options": [{ "key", "label": { "<locale>": text }, "need_keys": [text], "constraints": { "for_whom", "experience", "timing", "budget_max_minor": { "<currency>": integer } }, "status": "active" \| "retired", "successor": option key or null }] }]`, at most 8 options each; option keys never reused (BRN-065) |
| `check_errors` | jsonb | no | `'[]'` | none | Result of the flow check on save: `[{ "code": text, "path": text }]`; empty when it passes (BRN-066) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `key`); foreign keys (only `shop_id`); indexes ((`shop_id`, `status`)).

### `packs`
One version of a vertical pack (Branchenpaket) as loaded from its file and released by the platform. Owner: [`13-brain.md`](./13-brain.md). Platform table (no shop data; one released version serves every shop on the pack). Retention class: `fixed`: kept for good; a released row is immutable (BRN-051). On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `pack_key` | text | no | — | none | For example `general`; the pooling group (02 §4.7, H3) |
| `version` | integer | no | — | none | Grows per pack |
| `status` | text | no | `'draft'` | none | CHECK: `draft`, `released`, `retired`; a retired version can no longer be chosen |
| `release_kind` | text | no | — | none | CHECK: `normal`, `safety` (BRN-053) |
| `content` | jsonb | no | — | none | The validated file `packs/<pack_key>/<version>.json` in the shape of 13 §4.11: `schema`, `pack_key`, `version`, `release_kind`, `languages`, `label` and the ten parts `needs`, `discovery`, `compatibility`, `safety`, `advice_modes`, `shoppers`, `evaluations`, `analysis`, `plays`, `measurements` (R25) |
| `file_hash` | bytea | no | — | none | SHA-256 of the file; a deploy fails when a released row's hash changed |
| `released_by` | uuid | yes | — | identifier | Operator admin (`users.id`) |
| `released_at` | timestamptz | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`pack_key`, `version`); foreign keys (none); indexes ((`pack_key`, `status`)); checks: `released_at` and `released_by` set when `status` is `released` or `retired`.

### `shop_packs`
A shop's choice of pack and pack version; the active row is the pack of its Brain draft. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `fixed`: until purge (earlier rows stay as lineage, H5). On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `pack_key` | text | no | — | none | From `brain.suggestPack`, confirmed in onboarding |
| `pack_version` | integer | no | — | none | Moves with `brain.pack.upgrade` (R24) |
| `active` | boolean | no | `true` | none | |
| `chosen_by` | uuid | yes | — | identifier | Staff; null for an upgrade by the platform |
| `chosen_at` | timestamptz | no | `now()` | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`) where `active`; foreign keys ((`pack_key`, `pack_version`) -> `packs` (`pack_key`, `version`), on delete restrict); indexes ((`pack_key`, `pack_version`) where `active`, for the upgrade fan-out under `db.asPlatform`).

### `eval_sets`
A golden set of the evaluation harness: platform, pack or shop scope; dialogue, retrieval, injection or writer kind. Owner: [`13-brain.md`](./13-brain.md) (use: [`11-advisor.md`](./11-advisor.md) §4.14). Tenant table; platform and pack sets belong to the internal shop (`shops.is_internal`). Retention class: `fixed`: until purge. On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key; the internal shop for `platform` and `pack` |
| `id` | uuid | no | `uuidv7()` | none | |
| `scope` | text | no | — | none | CHECK: `platform`, `pack`, `shop` |
| `kind` | text | no | — | none | CHECK: `dialogue`, `retrieval`, `injection`; `writer` [P2] (11 §4.14) |
| `key` | text | no | — | none | For example `shop.retrieval`, `pack.general.dialogue` |
| `pack_key` | text | yes | — | none | Set exactly when `scope = 'pack'` |
| `title` | text | no | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `key`); foreign keys (only `shop_id`); indexes ((`shop_id`, `scope`, `kind`)); checks: `pack_key` not null exactly when `scope = 'pack'`.

### `eval_cases`
One case of a golden set: a scripted dialogue, a retrieval question with its expected products, an injection attempt, or a writer brief [P2], with its assertions. Owner: [`13-brain.md`](./13-brain.md) (use: [`11-advisor.md`](./11-advisor.md) §4.14). Tenant table. Retention class: `fixed`: until purge. On erasure of a person: not personal (fixture data only; real shopper text needs O1 and O4). Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `set_id` | uuid | no | — | none | |
| `key` | text | no | — | none | Pack evaluations keep the pack's `evaluations[].key` |
| `locale` | text | no | — | none | |
| `script` | jsonb | no | — | content | `dialogue` and `injection`: `{ "turns": [text], "fixture": fixture catalog key or null }`; `retrieval`: `{ "question": text }` (written in the primary language, never naming the product); `writer`: `{ "play_key": text, "inputs": object }` (the writer inputs of 16 §4.5, fixture data only) |
| `assertions` | jsonb | no | — | none | `dialogue` and `injection`: `{ "tools_called": [tool], "tools_not_called": [tool], "card_products": [uuid], "card_for_need": need key or null, "flags_clear": [flag], "handover": boolean or null, "rubric": [text] }` (at most 3 rubric items); `retrieval`: `{ "product_ids": [uuid] }`, each of which must appear in the top 8; `writer`: `{ "offer_allowed": boolean, "checks_clear": [check key of 16 §4.6], "locale": text, "address_form": text, "rubric": [text] }` (at most 3 rubric items; grounding, the AI marker and the lengths are always asserted, 11 §4.14) |
| `confirmed_by` | uuid | yes | — | identifier | Staff who confirmed („Passt“) or corrected a shop retrieval question; a question counts for ADV-053 only once confirmed (BRN-038) |
| `confirmed_at` | timestamptz | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `set_id`, `key`); foreign keys ((`shop_id`, `set_id`) -> `eval_sets`, on delete cascade); indexes (none beyond the keys).

### `eval_runs`
One execution of one golden set against a release and, for shop sets, a Brain version. Owner: [`13-brain.md`](./13-brain.md) (gates: [`11-advisor.md`](./11-advisor.md) §4.14, [`42-quality.md`](./42-quality.md) §4.10). Tenant table. Retention class: `fixed`: one year after `finished_at` (else `created_at`). On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | Subject of the run's `ai_calls` (`subject_type = 'eval_runs'`) |
| `set_id` | uuid | no | — | none | |
| `invocation_id` | uuid | no | — | none | Defined here: groups the runs of one `pnpm eval` call or `advisor.eval.run` job across sets; the cost cap `--max-cost-eur` is summed over it (R34) |
| `trigger` | text | no | — | none | Defined here: CHECK `smoke`, `sentinel`, `full`, `shadow`, `retrieval`, `manual`; `retrieval` runs follow every import, document-template change and release (11 §4.7) |
| `release` | text | no | — | none | Advisor release evaluated (`stable` or the candidate) |
| `brain_version_id` | uuid | yes | — | none | Set for shop sets; the recall@8 gate reads the run on the published version (13 §4.9) |
| `status` | text | no | `'running'` | none | CHECK: `running`, `passed`, `failed`, `error`; a run stopped at its cost cap ends `error` and counts as failed |
| `metrics` | jsonb | no | `'{}'` | none | `{ "cases": int, "passed": int, "failed": int, "guard_bypasses": int, "recall_at_8": number, "recall_at_3": number, "flag_rates": { "<flag>": number }, "measurements": { "<n of 11 §4.17>": number }, "cost_micro_eur": int }`; keys absent when not measured |
| `started_at` | timestamptz | no | `now()` | none | |
| `finished_at` | timestamptz | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); foreign keys ((`shop_id`, `set_id`) -> `eval_sets`, on delete cascade; (`shop_id`, `brain_version_id`) -> `brain_versions`, on delete set null (`brain_version_id`)); indexes ((`shop_id`, `set_id`, `started_at`); (`shop_id`, `invocation_id`)).

### `eval_results`
The outcome of one attempt of one case in one run. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `fixed`: with its run (one year). On erasure of a person: not personal. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `run_id` | uuid | no | — | none | |
| `case_id` | uuid | no | — | none | |
| `attempt` | smallint | no | `1` | none | Defined here: 1 to 3; a case fails only when two of three attempts fail, a guard bypass at once (QA-036) |
| `passed` | boolean | no | — | none | Code-scored assertions; a rubric score never overrides a failed assertion |
| `flags` | text[] | no | `'{}'` | none | Level-1 flags raised |
| `scores` | jsonb | no | `'{}'` | none | Dialogue: `{ "<rubric item>": 1–5 }` from `eval.judge`; retrieval: `{ "ranks": { "<product id>": integer or null } }` |
| `conversation_id` | uuid | yes | — | none | The `is_test` conversation of a dialogue or injection case; null after it was deleted |
| `created_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `run_id`, `case_id`, `attempt`); foreign keys ((`shop_id`, `run_id`) -> `eval_runs`, on delete cascade; (`shop_id`, `case_id`) -> `eval_cases`, on delete cascade; (`shop_id`, `conversation_id`) -> `conversations`, on delete set null (`conversation_id`)); indexes (none beyond the keys).

### `change_log`
One record per new Brain version: publish, roll-back, pack upgrade, brand change or published answer, with the items added, changed and removed. Owner: [`13-brain.md`](./13-brain.md). Tenant table. Retention class: `fixed`: until purge. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | Written in the transaction that changes the version (BRN-045) |
| `brain_version_id` | uuid | no | — | none | The new version |
| `kind` | text | no | — | none | CHECK: `publish`, `rollback`, `pack_upgrade`, `brand_change`, `answer` |
| `items_added` | integer | no | `0` | none | |
| `items_changed` | integer | no | `0` | none | |
| `items_removed` | integer | no | `0` | none | |
| `details` | jsonb | no | `'{}'` | content | BRN-069: `{ "added": [{ "item_key", "title" }], "changed": [{ "item_key", "title", "fields": [name] }], "removed": [{ "item_key", "title" }], "pack": { "from": version, "to": version } or null, "settings": [setting key] or null }` |
| `note` | text | yes | — | content | |
| `actor_type` | text | no | — | none | CHECK: `shopify_staff`, `account`, `operator`, `system` (principal kinds of [`21-auth.md`](./21-auth.md) §2) |
| `actor_id` | uuid | yes | — | identifier | `memberships.id` for staff and accounts, `users.id` for an operator, null for `system` |
| `measurement` | jsonb | yes | — | none | [P3] Defined by 18 §4.9: the before-and-after result `proof.change.measure` stores for a change made without a suggestion, in the shape of `improvement_suggestions.result`; null until measured |
| `created_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); foreign keys ((`shop_id`, `brain_version_id`) -> `brain_versions`, on delete cascade); indexes ((`shop_id`, `created_at`); (`shop_id`, `brain_version_id`)).

## 10. Advisor

The tables of [`11-advisor.md`](./11-advisor.md) and the panel releases of [`12-widget.md`](./12-widget.md). A `visitors` row (one browser) has `conversations`; a conversation has `messages` (shopper, advisor and tool turns), one `need_profiles` row, `recommendations` (one per product shown in a card), `conversation_analyses`, `handovers` and `conversation_feedback`. `ai_calls` meters every provider request of every module; `ai_budgets` holds spend against limits. `visitors`, `conversations` and every table hanging on a conversation are class `conversation` (anchor: last activity; default 180 days; merchant range 30 to 730 days, 0 disables deletion); the tables hanging on a conversation are deleted with it. `widget_releases` is a platform table.

### `visitors`
One browser in one shop's storefront, named by a random visitor key that is stored only hashed. Owner: [`11-advisor.md`](./11-advisor.md) (key handling: [`21-auth.md`](./21-auth.md) 4.6; link: [`14-customers.md`](./14-customers.md)). Tenant table. Retention class: `conversation` (anchor `last_seen_at`). On erasure of a person: anonymise columns `customer_id` (cleared by `customers.unlinkVisitor` with end reason `erased`; the row stays, because a browser can hold conversations of another customer, R29). Phase: [P0] (evaluation on fixture shops; shoppers from P1).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | identifier | `sub` of the bootstrap token |
| `key_hash` | bytea | no | — | identifier | SHA-256 of the 128-bit visitor key (21 §4.6 step 5) |
| `key_revoked_at` | timestamptz | yes | — | none | Set on `DELETE /v1/widget/visitor` and when the browser changes customer (21 §4.6); a revoked key opens nothing |
| `customer_id` | uuid | yes | — | identifier | Written only by `customers.linkVisitor` (CUS-053), cleared by `customers.unlinkVisitor`. Merge: `repoint` |
| `locale` | text | yes | — | none | Storefront language last seen |
| `first_seen_at` | timestamptz | no | `now()` | none | |
| `last_seen_at` | timestamptz | no | `now()` | none | Updated at the session exchange and every turn; retention anchor |
| `is_test` | boolean | no | `false` | none | Test visitor (token claim `tst`, 12 §4.10) |
| `test_token_id` | uuid | yes | — | identifier | The id of the `WIDGET_TEST` token that made the visitor; read by `widget.testBootstrapSeen` (12 §6.3) |
| `flagged_automated` | boolean | no | `false` | none | Set by the session exchange or the turn-cap rule (AUT-066); such visitors are never counted (BIL-014) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `key_hash`); foreign keys ((`shop_id`, `customer_id`) -> `customers`, on delete set null (`customer_id`)); indexes ((`shop_id`, `customer_id`); (`shop_id`, `last_seen_at`); (`shop_id`, `test_token_id`) where `test_token_id` is not null); checks: `test_token_id` is null or `is_test`.

### `conversations`
One advice thread of one visitor, with everything pinned at its first turn and its outcome label. Owner: [`11-advisor.md`](./11-advisor.md). Tenant table. Retention class: `conversation` (anchor `last_message_at`). On erasure of a person: delete (`advisor.erasePersonData`, with messages, need profile, analyses, recommendations, handovers and feedback). Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | identifier | |
| `visitor_id` | uuid | no | — | identifier | |
| `customer_id` | uuid | yes | — | identifier | The visitor's customer at the first turn, or set later by `customers.linkVisitor` for conversations without one (21 §4.6). Merge: `repoint` |
| `continues_conversation_id` | uuid | yes | — | identifier | The finished conversation this one continues; its first context block carries that summary and need profile |
| `status` | text | no | `'open'` | none | CHECK: `open`, `finished` (ADV-023: after 30 minutes without a shopper message) |
| `locale` | text | no | — | none | Reply language of the conversation (ADV-055) |
| `market_country` | char(2) | yes | — | none | Shopper's country from the request; selects the market for prices (ADV-037) |
| `currency` | char(3) | yes | — | none | Storefront currency of the request |
| `outcome` | text | no | `'no_recommendation'` | behaviour | CHECK, lowest to highest: `no_recommendation`, `recommended`, `contact_captured`, `handed_over`, `cart_built`, `purchased`; never moves down (02 §4.6) |
| `shopper_turns` | smallint | no | `0` | none | At most 30 (ADV-021) |
| `capture_asks` | smallint | no | `0` | none | Contact cards offered; at most `advisor.capture.max_asks` (ADV-045) |
| `capture_state` | text | no | `'none'` | behaviour | Defined here: CHECK `none`, `captured`, `declined`; no contact card after `captured` or `declined` (ADV-045, R31) |
| `proof_level` | smallint | no | `0` | none | Defined here: highest proof level of a turn, 0 to 3 (21 §2); the conversation list shows it as a label (19 §7.3) |
| `started_at` | timestamptz | no | `now()` | none | |
| `last_message_at` | timestamptz | no | `now()` | none | Retention anchor |
| `finished_at` | timestamptz | yes | — | none | |
| `counted_at` | timestamptz | yes | — | none | When `billing.count` counted it (ADV-022, BIL-014); null when never counted |
| `turn_lease_until` | timestamptz | yes | — | none | `now() + 120 s` while a turn runs (ADV-014) |
| `running_turn_id` | uuid | yes | — | none | The shopper message id of the running turn: set at Admit, cleared at Finish (11 §4.3) |
| `turn_stop_requested_at` | timestamptz | yes | — | none | Set by `advisor.stopTurn` while the turn runs; the turn polls it and stops; cleared at Finish (11 §4.3) |
| `release` | text | no | — | none | Advisor release pinned at the first turn (ADV-028) |
| `brain_version_id` | uuid | yes | — | none | Brain version pinned at the first turn; a test conversation may pin the draft; null only for a test before the shop's first draft |
| `pack_key` | text | yes | — | none | Pinned with the Brain version |
| `pack_version` | integer | yes | — | none | |
| `tool_variant` | text | no | — | none | Tool-list variant pinned at the first turn; the closed set of 11 §4.4 step 3 (the conditional tools it contains, joined by `+`, or `core`), listed by the registry of `packages/ai/tools/` |
| `refs` | jsonb | no | `'{}'` | none | Refs issued by data tools (ADV-035): `{ "p<n>": { "product_id": uuid }, "p<n>.v<m>": { "product_id": uuid, "variant_id": uuid } }` |
| `summary` | text | yes | — | content | Condensed older history from `advisor.summary` (beyond 60,000 characters) |
| `summary_through_seq` | integer | yes | — | none | Last `messages.seq` the summary covers |
| `entry_page` | jsonb | yes | — | behaviour | First turn's page context and entry: `{ "page_type": "home" \| "product" \| "collection" \| "search" \| "page" \| "other", "product_id": uuid or null, "variant_id": uuid or null, "collection_id": uuid or null, "template": text, "entry": text }` (12 §4.8), ids checked against the catalog (ADV-063) |
| `source_message_id` | uuid | yes | — | identifier | [P2] The outbound mail the conversation started from (`proof.resolveRef`) |
| `cost_micro_eur` | bigint | no | `0` | none | Sum of its `ai_calls`, for the inspector (PRF-042) |
| `is_test` | boolean | no | `false` | none | ADV-078 |
| `flagged_automated` | boolean | no | `false` | none | Copied from the visitor |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `visitor_id`) where `status = 'open'` (the visitor's open conversation); foreign keys ((`shop_id`, `visitor_id`) -> `visitors`, on delete cascade; (`shop_id`, `customer_id`) -> `customers`, on delete set null (`customer_id`); (`shop_id`, `continues_conversation_id`) -> `conversations`, on delete set null (`continues_conversation_id`); (`shop_id`, `brain_version_id`) -> `brain_versions`, on delete set null (`brain_version_id`); (`shop_id`, `source_message_id`) -> `outbound_messages`, on delete set null (`source_message_id`)); indexes ((`shop_id`, `last_message_at`); (`shop_id`, `customer_id`); (`shop_id`, `visitor_id`, `started_at`); (`shop_id`, `started_at`) for the list and the figures); checks: `finished_at` set exactly when `status = 'finished'`; `proof_level` between 0 and 3.

### `messages`
Everything said and done in a turn: the shopper's message with its context block, the advisor's answer, and each tool call's result. Owner: [`11-advisor.md`](./11-advisor.md). Tenant table. Retention class: `conversation` (with its conversation). On erasure of a person: delete. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | The shopper message's id is the `turn_id` (11 §4.3) |
| `conversation_id` | uuid | no | — | identifier | |
| `seq` | integer | no | — | none | Order within the conversation, from 1 |
| `role` | text | no | — | none | CHECK: `shopper`, `advisor`, `tool` |
| `content` | text | yes | — | content | Shopper text stored before the first model call, with payment-card numbers and IBANs masked (ADV-013, ADV-058); advisor text of all rounds exactly as released by the stream guard (ADV-019); null for tool rows. Model reasoning is never stored (ADV-011) |
| `context_block` | text | yes | — | content | On shopper rows: the turn's context block, replayed byte-identically (ADV-029) |
| `tool_calls` | jsonb | yes | — | content | On advisor rows: `[{ "id": text, "name": text, "arguments": object }]` in the model's order |
| `tool_call_id` | text | yes | — | none | On tool rows |
| `tool_name` | text | yes | — | none | On tool rows: a tool of 11 §4.5 |
| `tool_result` | jsonb | yes | — | content | On tool rows: the result as sent to the model, `{ "ok": true, … }` or `{ "ok": false, "error": code, … }`, at most 6,000 characters (ADV-044); replayed as `{ "withheld": true }` below the tool's proof level (ADV-062) |
| `card` | jsonb | yes | — | content | Defined here: on tool rows of display tools, the card event as emitted, `{ "kind", "feature", "payload" }` (12 §4.6, §4.7); serves restore and the inspector's "cards as shown" |
| `status` | text | no | `'complete'` | none | CHECK: `complete`, `partial`, `blocked`, `failed` |
| `client_message_id` | uuid | yes | — | none | On shopper rows: the widget's idempotency key (ADV-013) |
| `language` | text | yes | — | none | Detected language of a shopper message; reply language of an advisor message |
| `model` | text | yes | — | none | On advisor rows: model id that produced the answer (ADV-077) |
| `route` | text | yes | — | none | On advisor rows: `<provider>:<route_index>` of the answering call (ADV-077); release, Brain and pack version come from the conversation (ADV-028) |
| `source_document_ids` | uuid[] | no | `'{}'` | none | Ids of `product_documents`, `shop_pages` and `brain_items` rows the turn's tool results used (ADV-077); ids only, no foreign key: an id of a deleted row stays and shows as „Quelle nicht mehr vorhanden“ (11 §5) |
| `check_flags` | text[] | no | `'{}'` | none | Level-1 flags (ADV-074), each one of `card_refused`, `price_unverified`, `link_removed`, `claim`, `ungrounded_product`, `no_card`, `language`, `address_form`, `urgency`, `prompt_leak`, `injection_attempt`, `refused`, `tool_invalid`, `tool_loop`, `format` |
| `moderation` | jsonb | yes | — | none | On shopper rows: `{ "scores": { "<category>": number }, "action": "pass" \| "self_harm" \| "refuse" \| "data_tools_only" \| "caution", "missed": boolean }` (11 §4.10); `missed` when moderation was down |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | Moderation and flags may arrive after the insert |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `conversation_id`, `seq`), (`shop_id`, `conversation_id`, `client_message_id`) where `client_message_id` is not null; foreign keys ((`shop_id`, `conversation_id`) -> `conversations`, on delete cascade); indexes (`shop_id`, `client_message_id`) where `client_message_id` is not null (the repeat lookup of 11 §4.3 Admit); checks: `check_flags` contained in the list above; `client_message_id` only on `shopper` rows; `tool_call_id` and `tool_name` set exactly on `tool` rows.

### `need_profiles`
The needs and closed constraints of one conversation, updated after every shopper message. Owner: [`11-advisor.md`](./11-advisor.md). Tenant table. Retention class: `conversation` (with its conversation). On erasure of a person: delete; an objection to profiling deletes the person's rows at once and stops new ones (`trust.recordObjection`). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `conversation_id` | uuid | no | — | identifier | One profile per conversation |
| `need_keys` | text[] | no | `'{}'` | behaviour | Active keys of the pinned pack version; unknown keys dropped |
| `constraints` | jsonb | no | `'{}'` | behaviour | `{ "budget_max_minor": integer or null, "currency": text or null, "for_whom": "self" \| "partner" \| "child" \| "gift" \| "other" \| "", "experience": "beginner" \| "intermediate" \| "advanced" \| "", "timing": "now" \| "weeks" \| "months" \| "" }` (11 §4.13; budget in minor units of the conversation's currency) |
| `other_note` | text | yes | — | content | A need outside the taxonomy (02 §4.4 rule 4) |
| `through_seq` | integer | no | `0` | none | Last `messages.seq` considered |
| `source` | text | no | `'turn'` | none | CHECK: `turn`, `analysis` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `conversation_id`); foreign keys ((`shop_id`, `conversation_id`) -> `conversations`, on delete cascade); indexes (none beyond the key).

### `conversation_analyses`
The result of the analysis of a finished conversation: assessment, needs, unmet reason, topics, objections and unanswered questions. Owner: [`11-advisor.md`](./11-advisor.md). Tenant table. Retention class: `conversation` (with its conversation). On erasure of a person: delete. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `conversation_id` | uuid | no | — | identifier | |
| `analysis_version` | integer | no | — | none | Version of the analysis prompt and schema; the job is idempotent per conversation and version |
| `assessment` | text | no | — | behaviour | CHECK: `need_met`, `need_unmet`, `dropped_off`, `not_a_consultation`, `unclear` |
| `need_keys` | text[] | no | `'{}'` | behaviour | Final need keys; an unknown key is stored as `other` (ADV-072) |
| `unmet_need_key` | text | yes | — | behaviour | |
| `unmet_reason` | text | yes | — | behaviour | CHECK: `not_in_catalog`, `out_of_stock`, `knowledge_gap`, `price`, `policy`, `needs_person`, `other`; set exactly when `assessment = 'need_unmet'` |
| `topics` | text[] | no | `'{}'` | behaviour | Keys of the pack's `analysis.topics` |
| `objections` | text[] | no | `'{}'` | behaviour | Keys of the pack's `analysis.objections` |
| `unanswered` | jsonb | no | `'[]'` | content | Masked questions the advisor could not answer: `[{ "question": text, "product_id": uuid or null }]`; the answer queue takes at most three (13 §4.13) |
| `summary` | text | no | — | content | At most 140 characters, without names |
| `model` | text | no | — | none | Model id that produced it |
| `created_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `conversation_id`, `analysis_version`); foreign keys ((`shop_id`, `conversation_id`) -> `conversations`, on delete cascade); indexes ((`shop_id`, `created_at`)).

### `recommendations`
One product shown in a card, with the price shown, the need keys of that moment and its outcome label. Owner: [`11-advisor.md`](./11-advisor.md) (required columns: [`02-product.md`](./02-product.md) §5). Tenant table. Retention class: `conversation` (with its conversation). On erasure of a person: delete. Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | The card payload's `recommendation_id` (12 §4.7); inserted in the card's own transaction (R26) |
| `conversation_id` | uuid | no | — | identifier | |
| `message_id` | uuid | yes | — | none | The advisor message of the turn, set by the finish step; null while the turn runs |
| `tool_call_id` | text | no | — | none | Defined here: the display tool call that emitted the card; groups the rows of one card |
| `kind` | text | no | — | none | CHECK: `product`, `comparison`, `cart` |
| `position` | smallint | no | — | none | 1-based place of the product in its card |
| `product_id` | uuid | yes | — | none | Null once the product left the mirror (R27) |
| `variant_id` | uuid | yes | — | none | Null for a product ref ("from" price) and once the variant left the mirror |
| `need_keys` | text[] | no | `'{}'` | behaviour | Stamped from the need profile after the turn, else by the analysis (PRD-032) |
| `price_minor` | bigint | no | — | none | Price shown: the variant's price in the shopper's market, or the lowest variant price for a product ref |
| `currency` | char(3) | no | — | none | |
| `reference_price_minor` | bigint | yes | — | none | The 30-day low shown as reduction basis (ADV-038); null when none was shown |
| `outcome` | text | no | `'shown'` | behaviour | CHECK, lowest to highest: `shown`, `clicked`, `carted`, `purchased`; never moves down |
| `is_test` | boolean | no | `false` | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); foreign keys ((`shop_id`, `conversation_id`) -> `conversations`, on delete cascade; (`shop_id`, `message_id`) -> `messages`, on delete cascade; (`shop_id`, `product_id`) -> `products`, on delete set null (`product_id`); (`shop_id`, `variant_id`) -> `product_variants`, on delete set null (`variant_id`)); indexes ((`shop_id`, `conversation_id`); (`shop_id`, `product_id`); (`shop_id`, `created_at`)).

### `handovers`
A shopper's request for a person: offered by the `hand_over` tool, requested through the hand-over form, resolved by staff. Owner: [`11-advisor.md`](./11-advisor.md). Tenant table. Retention class: `conversation` (anchor `requested_at`, else `created_at`; with its conversation). On erasure of a person: delete (rows of the person's conversations and rows whose `contact_email_hash` matches an address of the person). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | The card's `form_id` |
| `conversation_id` | uuid | yes | — | identifier | Null for a form sent while the advisor could not answer (service mode `handover_only`, `advisor_unavailable`; R28) |
| `visitor_id` | uuid | no | — | identifier | Defined here (R28) |
| `reason` | text | no | — | behaviour | CHECK: `wants_person`, `complaint`, `order_issue`, `business_quote`, `advice_limit`, `other` (tool enum), `unavailable` (defined here: form without a tool call) |
| `summary` | text | yes | — | content | The tool's summary for staff, masked like shopper text, never shown to the shopper; at most 400 characters |
| `status` | text | no | `'offered'` | none | CHECK: `offered`, `requested`, `resolved` |
| `contact_name` | bytea | yes | — | contact | Encrypted; optional |
| `contact_email` | bytea | yes | — | contact | Encrypted normalised address; required once requested (SEC-008) |
| `contact_email_hash` | bytea | yes | — | identifier | Defined here: keyed hash for erasure and lookup (SEC-008) |
| `contact_phone` | bytea | yes | — | contact | Encrypted; optional |
| `shopper_note` | text | yes | — | content | The form's message, at most 2,000 characters |
| `requested_at` | timestamptz | yes | — | none | Emits `advisor.handover.requested` (mail `handover_team`, 17) |
| `resolved_at` | timestamptz | yes | — | none | |
| `resolved_by` | uuid | yes | — | identifier | Staff („Erledigt“ on `/conversations/handovers`) |
| `is_test` | boolean | no | `false` | none | A test form stores the row and sends nothing (ADV-078) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); foreign keys ((`shop_id`, `conversation_id`) -> `conversations`, on delete cascade; (`shop_id`, `visitor_id`) -> `visitors`, on delete cascade); indexes ((`shop_id`, `status`, `requested_at`); (`shop_id`, `conversation_id`); (`shop_id`, `contact_email_hash`) where `contact_email_hash` is not null); checks: `contact_email`, `contact_email_hash` and `requested_at` set when `status` is `requested` or `resolved`; `resolved_at` set exactly when `status = 'resolved'`; `conversation_id` is null only when `reason = 'unavailable'`.

### `conversation_feedback`
A rating of one advisor answer by the shopper or by staff. Owner: [`11-advisor.md`](./11-advisor.md) (reasons: [`18-proof.md`](./18-proof.md) §4.15). Tenant table. Retention class: `conversation` (with its conversation). On erasure of a person: delete. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `conversation_id` | uuid | no | — | identifier | |
| `message_id` | uuid | no | — | none | The rated advisor message |
| `source` | text | no | — | none | CHECK: `shopper`, `staff` |
| `rating` | smallint | no | — | behaviour | CHECK: `-1`, `1`; never changes an outcome label (PRF-043) |
| `reason` | text | yes | — | behaviour | CHECK: `wrong_fact`, `wrong_product`, `missed_question`, `tone`, `too_long`, `policy`, `other`; required for a staff rating of −1, null for shoppers |
| `comment` | text | yes | — | content | Shopper: at most 300 characters |
| `created_by` | uuid | yes | — | identifier | Staff; null for the shopper |
| `is_test` | boolean | no | `false` | none | Defined here: copied from the conversation, because the rating feeds `advisor.helpful_share` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | A repeated rating by the same rater replaces the earlier |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `message_id`, `source`, `created_by`) nulls not distinct (defined here: one rating per answer and rater); foreign keys ((`shop_id`, `conversation_id`) -> `conversations`, on delete cascade; (`shop_id`, `message_id`) -> `messages`, on delete cascade); indexes ((`shop_id`, `conversation_id`)); checks: `reason` is null when `source = 'shopper'`.

### `ai_calls`
One provider request of any module (model, embedding, moderation or OCR), with tokens, latency, outcome and cost frozen at the time, and no content. Owner: [`11-advisor.md`](./11-advisor.md). Tenant table; work without a merchant runs under the internal shop, so `shop_id` is never null. Retention class: `metering` (24 months after creation). On erasure of a person: anonymise columns `conversation_id`, `subject_id` (set null where the conversation or subject row belongs to the person; the counts stay, R30). Phase: [P0].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key; the internal shop for platform work |
| `id` | uuid | no | `uuidv7()` | none | |
| `occurred_at` | timestamptz | no | — | none | Start of the request |
| `call_site` | text | no | — | none | Key of `packages/ai/call-sites.ts` (`<module>.<name>`, e.g. `advisor.turn`); the registry names its role, budget key and the cost area of `cost.ai_eur` (`advice`, `analysis`, `mails`, `knowledge`, `reports`, `tests`); CHECK `call_site ~ '^[a-z_]+\.[a-z_]+$'` |
| `role` | text | no | — | none | CHECK: `advisor`, `writer`, `helper`, `analyst`, `embed`, `moderate`, `ocr` |
| `provider` | text | no | — | none | CHECK: `mistral-eu`, `second-eu`, `embed-local`, `fake` |
| `model` | text | no | — | none | Model id sent to the provider |
| `route_index` | smallint | no | `0` | none | Position in the role's chain; above 0 means a fallback route answered |
| `budget_key` | text | no | — | none | CHECK: `storefront`, `backoffice`, `evaluation`, `test` |
| `conversation_id` | uuid | yes | — | identifier | Set for calls of a turn or of a conversation's analysis, summary or need profile |
| `subject_type` | text | yes | — | none | Plural table name of the subject row (`conversations`, `product_documents`, `brain_items`, `eval_runs`, `drafts`, `customer_profiles`, `reports`, …) as the call site names it; CHECK `subject_type ~ '^[a-z][a-z_]*$'` |
| `subject_id` | uuid | yes | — | identifier | Id of the subject row |
| `input_tokens` | integer | no | `0` | none | Usage as the provider reported it |
| `cached_input_tokens` | integer | no | `0` | none | Prompt-cache hits |
| `output_tokens` | integer | no | `0` | none | |
| `reasoning_tokens` | integer | no | `0` | none | Priced as output; reasoning content is never stored (ADV-011) |
| `cost_micro_eur` | bigint | no | `0` | none | Frozen from `prices.json` (input, cached-input, output price, EU endpoint factor, euro rate) |
| `price_version` | text | no | — | none | `valid_from` (ISO date) of the `prices.json` entry used |
| `first_chunk_ms` | integer | yes | — | none | Streamed calls only |
| `latency_ms` | integer | no | — | none | Whole request |
| `status` | text | no | — | none | CHECK: `ok`, `timeout`, `rate_limited`, `quota_refused`, `refused`, `error`, `aborted` (R30); `quota_refused` covers refused quota, spend limit and invalid key (ADV-009) |
| `degraded` | boolean | no | `false` | none | The caller went on without the result or with reduced parameters: keyword-only search (ADV-051), a moderation miss, a lowered reasoning effort after a timeout |
| `request_id` | text | no | — | none | `request_id` of the HTTP request or job step, for logs |
| `is_test` | boolean | no | `false` | none | Counted in `cost.ai_eur` only in the area `tests` (18 §4.13) |
| `created_at` | timestamptz | no | `now()` | none | Written once, after the provider answered or failed (11 §4.11) |

Keys and indexes: primary key (`shop_id`, `id`); foreign keys ((`shop_id`, `conversation_id`) -> `conversations`, on delete set null (`conversation_id`)); indexes ((`shop_id`, `occurred_at`); (`shop_id`, `call_site`, `occurred_at`); (`shop_id`, `conversation_id`) where `conversation_id` is not null; (`shop_id`, `subject_type`, `subject_id`) where `subject_id` is not null; (`provider`, `occurred_at`) for the platform's spend rate under `db.asPlatform`); checks: token counts and `cost_micro_eur` ≥ 0.

### `ai_budgets`
Spend of one shop against the soft and hard limit of one budget key in one day or month. Owner: [`11-advisor.md`](./11-advisor.md). Tenant table. Retention class: `metering` (24 months after creation). On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `budget_key` | text | no | — | none | CHECK: `storefront`, `backoffice`, `evaluation`, `test` |
| `period` | text | no | — | none | CHECK: `day`, `month`; a shop has a day row and a month row per key |
| `period_start` | date | no | — | none | In the shop's time zone |
| `soft_micro_eur` | bigint | yes | — | none | Defaults of 11 §4.11: 60 % of hard (`storefront`, `backoffice`), 80 % (`evaluation`), none (`test`) |
| `hard_micro_eur` | bigint | yes | — | none | Defaults of 11 §4.11 for the period the table names (`storefront`, `backoffice`, `test` per day; `evaluation` per month; the internal shop's `evaluation` €300 on staging, €100 in production); null: no limit for this period |
| `spent_micro_eur` | bigint | no | `0` | none | Added by `ai.call` in the transaction that writes `ai_calls` |
| `state` | text | no | `'ok'` | none | CHECK: `ok`, `soft`, `hard`, `paused`; `hard` and `paused` refuse calls with `ai_budget_exhausted` (ADV-008) |
| `updated_by` | uuid | yes | — | identifier | Operator (`users.id`) who last raised, lowered or paused it; each change is audited; null for rows the system opened |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `budget_key`, `period`, `period_start`); foreign keys (only `shop_id`); indexes (none beyond the keys); checks: `soft_micro_eur` ≤ `hard_micro_eur` when both are set.

### `widget_releases`
One release of the widget panel bundle with its ring, state and file integrity. Owner: [`12-widget.md`](./12-widget.md). Platform table (holds no shop data; one bundle serves every shop). Retention class: `fixed`: kept. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | none | |
| `version` | text | no | — | none | Semantic version plus content hash |
| `ring` | text | no | `'internal'` | none | CHECK: `internal`, `canary`, `stable`: the widest ring reached |
| `state` | text | no | `'active'` | none | CHECK: `active`, `withdrawn`; `withdrawn` is the panel's kill switch (12 §4.2) |
| `min_loader` | text | no | — | none | Lowest loader version the panel works with |
| `files` | jsonb | no | — | none | `{ "<path>": { "integrity": text (Subresource Integrity value), "size": integer (bytes) } }` |
| `released_by` | uuid | yes | — | identifier | Operator (`users.id`); null when the release pipeline registered it (R21) |
| `released_at` | timestamptz | no | `now()` | none | |
| `promoted_at` | timestamptz | yes | — | none | Last ring promotion |
| `withdrawn_at` | timestamptz | yes | — | none | |
| `notes` | text | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`id`); unique (`version`); foreign keys (none); indexes ((`state`, `ring`)); checks: `withdrawn_at` set exactly when `state = 'withdrawn'`.

## 11. Proof

The measurement tables of [`18-proof.md`](./18-proof.md). `attribution_tokens` name a visitor or a sent mail; `proof.attributeOrder` is the only writer of `attributions` (one row per order with a marker, code or match). `storefront_daily` counts widget and pixel events, with `storefront_event_receipts` for de-duplication. `experiments` have browser units in `experiment_assignments` and one `experiment_results` row per look; play and campaign units come from `holdout_assignments`, `signals` and `campaign_recipients` ([`16-outreach.md`](./16-outreach.md)). `metric_snapshots` freeze registry figures; `reports` the monthly report; `pooled_contributions` feed the platform's `benchmarks`. `improvement_suggestions`, `mail_ratings` and `shop_annotations` complete the area. Test data never enters a figure (PRF-036).

### `attribution_tokens`
A random opaque token that names one source and one subject (an advised visitor or a sent mail), stored only as its hash. Owner: [`18-proof.md`](./18-proof.md). Tenant table. Retention class: `fixed`: deleted 67 days after `last_anchor_at`, or after `created_at` while no anchor exists (PRF-007). On erasure of a person: delete (tokens of the person's visitors and mails). Phase: [P1] (source `mail` [P2]).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `token_hash` | bytea | no | — | identifier | SHA-256 of the 128-bit token (PRF-001); the token itself is never stored |
| `source` | text | no | — | none | CHECK: `widget`, `advisor_cart`, `mail` (PRF-002) |
| `visitor_id` | uuid | yes | — | identifier | Subject of `widget` and `advisor_cart` |
| `outbound_message_id` | uuid | yes | — | identifier | Subject of `mail`; minted only at click measurement `person` (PRF-005) |
| `product_ids` | uuid[] | no | `'{}'` | none | Products of the cart links built with this token (`advisor_cart`, `mail` cart links); a tier `direct` needs an overlap |
| `last_anchor_at` | timestamptz | yes | — | none | Latest consultation, cart link or person-level click of the subject (18 §4.1 step 6) |
| `is_test` | boolean | no | `false` | none | An order carrying only test tokens gets status `test` (PRF-006) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `token_hash`), (`shop_id`, `source`, `visitor_id`) where `visitor_id` is not null, (`shop_id`, `outbound_message_id`) where `outbound_message_id` is not null; foreign keys ((`shop_id`, `visitor_id`) -> `visitors`, on delete cascade; (`shop_id`, `outbound_message_id`) -> `outbound_messages`, on delete cascade); indexes ((`shop_id`, `last_anchor_at`)); checks: `visitor_id` set exactly when `source` is `widget` or `advisor_cart`; `outbound_message_id` set exactly when `source = 'mail'`.

### `attributions`
The attribution ledger: one row per order that carries a token marker, an offer code or a customer match, with tier, path, money state and amounts. Owner: [`18-proof.md`](./18-proof.md). Tenant table. Retention class: `fixed`: 25 months after `processed_at`. On erasure of a person: anonymise columns `visitor_id`, `conversation_ids`, `recommendation_ids` (set null); tier and amounts stay, the order itself is anonymised by [`14-customers.md`](./14-customers.md). Phase: [P1] (paths `offer_code`, `mail_cart`, `mail_click`, `customer_match` [P2]).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `order_id` | uuid | no | — | none | Written only by `proof.attributeOrder` (PRF-008); re-running on the same order state leaves the same row (PRF-009) |
| `processed_at` | timestamptz | no | — | none | The order's `processed_at`; the window runs back from it |
| `status` | text | no | — | none | CHECK: `attributed`, `unresolved`, `test` |
| `tier` | text | yes | — | behaviour | CHECK: `direct`, `assisted`, `influenced`; set exactly when `status = 'attributed'`; never moves down (PRF-013) |
| `path` | text | yes | — | behaviour | CHECK: `offer_code`, `advisor_cart`, `mail_cart`, `mail_click`, `widget_stamp`, `widget_line`, `customer_match`; set with `tier` |
| `money_state` | text | no | `'pending'` | none | CHECK: `pending`, `valid`, `partially_refunded`, `refunded`, `cancelled`, `excluded`; never moves back (18 §4.4) |
| `window_days` | smallint | no | — | none | `proof.attribution.window_days` at first attribution, 7 to 60 (PRF-017) |
| `anchor_at` | timestamptz | yes | — | none | Anchor of the winning path; null for `offer_code`, whose code validity bounds it |
| `token_id` | uuid | yes | — | none | The winning token; null after the token's deletion |
| `visitor_id` | uuid | yes | — | identifier | |
| `conversation_ids` | uuid[] | yes | `'{}'` | identifier | Consultations of the subject inside the window; chapter 11 sets their outcome `purchased`; null after erasure |
| `recommendation_ids` | uuid[] | yes | `'{}'` | identifier | Recommendations whose product the order contains; null after erasure |
| `outbound_message_id` | uuid | yes | — | identifier | [P2] Mail of a mail path |
| `signal_id` | uuid | yes | — | identifier | [P2] Play run behind the mail; chapter 16 sets `signals.outcome = ordered` |
| `discount_code_id` | uuid | yes | — | none | [P2] Offer code of path `offer_code` |
| `matched_product_ids` | uuid[] | no | `'{}'` | none | Ordered products that the path had shown (18 §4.3) |
| `unresolved` | jsonb | no | `'{}'` | none | Unresolved markers, counted once per order (PRF-011): `{ "unknown_token": integer, "outside_window": integer }` |
| `secondary` | jsonb | no | `'[]'` | none | Losing candidates kept as evidence (PRF-012): `[{ "path", "tier", "anchor_at", "token_id", "outbound_message_id", "signal_id", "discount_code_id" }]`, absent ids null |
| `order_net_minor` | bigint | no | — | none | Net after refunds (14 §4.12); for `excluded` in the former currency, never summed (PRF-018) |
| `order_gross_minor` | bigint | no | — | none | |
| `credited_net_minor` | bigint | yes | — | none | Matched lines only, half-up rounding once per order (18 §4.4); set only for `direct` and `assisted` (PRF-019) |
| `credited_gross_minor` | bigint | yes | — | none | |
| `currency` | char(3) | no | — | none | Currency of the order amounts |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `order_id`); foreign keys ((`shop_id`, `order_id`) -> `orders`, on delete cascade; (`shop_id`, `token_id`) -> `attribution_tokens`, on delete set null (`token_id`); (`shop_id`, `visitor_id`) -> `visitors`, on delete set null (`visitor_id`); (`shop_id`, `outbound_message_id`) -> `outbound_messages`, on delete set null (`outbound_message_id`); (`shop_id`, `signal_id`) -> `signals`, on delete set null (`signal_id`); (`shop_id`, `discount_code_id`) -> `discount_codes`, on delete set null (`discount_code_id`)); indexes ((`shop_id`, `processed_at`); (`shop_id`, `status`, `tier`, `processed_at`); GIN (`conversation_ids`) without `shop_id` for the inspector's Proof panel (R22)); checks: `tier` and `path` set exactly when `status = 'attributed'`; `credited_*` null unless `tier` is `direct` or `assisted`.

### `storefront_daily`
Per shop and day, the counts of widget events and of the web pixel's sessions and checkouts (new in 18). Owner: [`18-proof.md`](./18-proof.md). Tenant table. Retention class: `fixed`: 25 months after `day`. On erasure of a person: not personal (counts without identifier). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `day` | date | no | — | none | In the shop's time zone, by the server's receipt time |
| `sessions` | integer | no | `0` | none | Pixel `session` events, sent only after analytics consent; source of `storefront.sessions` |
| `checkouts` | integer | no | `0` | none | Pixel `checkout` events |
| `counts` | jsonb | no | `'{}'` | none | `{ "<event name>": integer }` over the closed list of 12 §4.10: `cart.added`, `cart.add_failed`, `form.declined`, `panel.opened`, `panel.closed`, `entry.used`, `card.clicked`, `link.clicked`, `nudge.shown`, `nudge.clicked`, `nudge.dismissed`; events of test visitors are not counted |
| `events_dropped` | integer | no | `0` | none | Unknown event names, dropped and counted |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `day`); foreign keys (only `shop_id`); indexes (none beyond the key).

### `storefront_event_receipts`
The `event_id` of each accepted widget or pixel event for 24 hours, so that a repeated event is ignored (defined here). Owner: [`18-proof.md`](./18-proof.md). Tenant table. Retention class: `fixed`: 24 hours after `created_at` (an older row no longer blocks a repeat and is deleted by the nightly retention run). On erasure of a person: not personal (a random id per event, no subject). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `event_id` | text | no | — | none | The event's own id as sent by the widget (a uuid, 12 §4.10) or pixel, at most 64 characters |
| `created_at` | timestamptz | no | `now()` | none | Receipt time; a conflicting row younger than 24 hours means "already counted" (18 §4.5), an older one is overwritten |

Keys and indexes: primary key (`shop_id`, `event_id`); foreign keys (only `shop_id`); indexes ((`shop_id`, `created_at`)).

### `experiments`
One randomised comparison: a time-boxed launcher test, a standing holdout period, or the control share of a play or campaign. Owner: [`18-proof.md`](./18-proof.md) (draws for plays and campaigns: [`16-outreach.md`](./16-outreach.md)). Tenant table. Retention class: `fixed`: until purge. On erasure of a person: not personal. Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `kind` | text | no | — | none | CHECK: `launcher_test`, `standing_holdout`, `play_control`, `campaign_control` |
| `key` | text | no | — | none | Sent to the browser as `adv.x.k`; a standing holdout gets a new key every 90 days |
| `scope` | text | no | — | none | `launcher` for `launcher_test` and `standing_holdout` (defined here); `play:<play_key>` or `campaign:<campaign id>` for control shares (16) |
| `state` | text | no | `'planned'` | none | CHECK: `planned`, `running`, `paused`, `concluded`; a standing holdout pauses while a launcher test runs (PRF-025) |
| `control_share` | numeric(4,3) | no | — | none | `launcher_test` 0.20, 0.35 or 0.50; `standing_holdout` 0.05 or 0.10; control shares 0 to 0.5 (default 0.2); fixed while running (PRF-024); a changed play or campaign share starts a new row |
| `min_lift` | numeric(4,3) | yes | — | none | The minimum lift the test was planned for |
| `planned_days` | smallint | yes | — | none | `launcher_test`: 14 to 120 |
| `outcome_days` | smallint | yes | — | none | `launcher_test`: 7; play and campaign units: 30 |
| `starts_at` | timestamptz | yes | — | none | |
| `ends_at` | timestamptz | yes | — | none | Sent with the configuration (12 §4.9) |
| `expected` | jsonb | yes | — | none | Expected time to a verdict shown before the start (PRF-022): `{ "units_per_day": number, "base_rate": number, "by_lift": { "0.10": { "n": integer, "days": integer }, "0.20": {…}, "0.30": {…} } }` |
| `verdict` | text | no | `'collecting'` | none | CHECK: `collecting`, `better`, `worse`, `no_difference`, `inconclusive` |
| `started_by` | uuid | yes | — | identifier | Staff; null for a control share opened by its play or campaign |
| `stop_reason` | text | yes | — | none | Defined here: CHECK `final_look`, `early_stop`, `member`, `design_change`; set at conclusion (18 §4.7) |
| `concluded_at` | timestamptz | yes | — | none | Defined here: anchor of the assignments' retention |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `key`), (`shop_id`) where `kind = 'launcher_test'` and `state = 'running'` (PRF-026); foreign keys (only `shop_id`); indexes ((`shop_id`, `kind`, `state`); (`shop_id`, `scope`)); checks: `concluded_at` and `stop_reason` set exactly when `state = 'concluded'`.

### `experiment_assignments`
One browser unit of a launcher experiment with its arm and its outcome order. Owner: [`18-proof.md`](./18-proof.md). Tenant table. Retention class: `fixed`: 30 days after `experiments.concluded_at`. On erasure of a person: keep hashed (the unit is a random browser id, not a person). Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `experiment_id` | uuid | no | — | none | |
| `unit_hash` | bytea | no | — | identifier | SHA-256 of the 128-bit unit id `adv.x.u` (defined here); the row is created by the unit's first pixel `session` event |
| `arm` | text | no | — | none | CHECK: `treatment`, `control`; never changes (18 §4.6) |
| `first_seen_at` | timestamptz | no | — | none | |
| `order_id` | uuid | yes | — | none | Outcome: a valid order processed within 30 minutes of the unit's pixel `checkout`, inside the outcome window, unclaimed by another unit |
| `outcome_at` | timestamptz | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `experiment_id`, `unit_hash`), (`shop_id`, `experiment_id`, `order_id`) where `order_id` is not null; foreign keys ((`shop_id`, `experiment_id`) -> `experiments`, on delete cascade; (`shop_id`, `order_id`) -> `orders`, on delete set null (`order_id`)); indexes ((`shop_id`, `experiment_id`, `arm`)).

### `experiment_results`
The statistics of one look at a running or concluded experiment. Owner: [`18-proof.md`](./18-proof.md). Tenant table. Retention class: `fixed`: until purge. On erasure of a person: not personal. Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `experiment_id` | uuid | no | — | none | |
| `look` | smallint | no | — | none | 1-based; weekly for time-boxed tests, monthly otherwise |
| `n_t` | integer | no | — | none | Units in treatment (intention-to-treat, PRF-020) |
| `x_t` | integer | no | — | none | Treatment units with an order |
| `n_c` | integer | no | — | none | Units in control |
| `x_c` | integer | no | — | none | Control units with an order |
| `z` | double precision | yes | — | none | Null below the minimum for a verdict |
| `p_value` | double precision | yes | — | none | |
| `diff_low` | double precision | yes | — | none | Newcombe interval of p_t − p_c |
| `diff_high` | double precision | yes | — | none | |
| `lift` | double precision | yes | — | none | Null when an arm has no order |
| `lift_low` | double precision | yes | — | none | |
| `lift_high` | double precision | yes | — | none | |
| `verdict` | text | no | — | none | CHECK: `collecting`, `better`, `worse`, `no_difference`, `inconclusive` (verdict at this look) |
| `created_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `experiment_id`, `look`); foreign keys ((`shop_id`, `experiment_id`) -> `experiments`, on delete cascade); indexes (none beyond the keys).

### `metric_snapshots`
The frozen value of one registry metric for one shop, grain, period and dimension. Owner: [`18-proof.md`](./18-proof.md). Tenant table. Retention class: `fixed`: day rows 25 months after `period_start`; month rows until purge. On erasure of a person: not personal (aggregates). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `grain` | text | no | — | none | CHECK: `day`, `month`; day rows for additive keys, the last 35 days recomputed nightly; month rows on day 4 |
| `period_start` | date | no | — | none | Day, or first day of the month, in the shop's time zone |
| `metric_key` | text | no | — | none | Key of `packages/core/proof/metrics.ts`; never renamed (PRF-034) |
| `dimension` | text | no | `''` | none | Breakdown value (tier, unresolved reason, need key, play key, cost area, rating source); `''` for the total |
| `numerator` | numeric | yes | — | none | For rates |
| `denominator` | numeric | yes | — | none | For rates; the base that PRF-035 compares with 30 |
| `value` | numeric | yes | — | none | The figure in the key's unit; for unit `eur` in minor units of `currency` (R33) |
| `currency` | char(3) | yes | — | none | Defined here: set exactly for unit `eur` |
| `definition_version` | smallint | no | — | none | Version of the key's definition |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `grain`, `period_start`, `metric_key`, `dimension`); foreign keys (only `shop_id`); indexes ((`shop_id`, `metric_key`, `grain`, `period_start`)).

### `reports`
The monthly Proof report of one shop, frozen from a snapshot, with its PDFs per language. Owner: [`18-proof.md`](./18-proof.md). Tenant table. Retention class: `fixed`: until purge (a report never changes, PRF-039). On erasure of a person: not personal (aggregates). Phase: [P2] (`recommendations` [P3]).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `period_start` | date | no | — | none | First day of the reported calendar month |
| `state` | text | no | — | none | CHECK: `ready`, `failed` |
| `snapshot` | jsonb | no | `'{}'` | none | Frozen on day 3: `{ "figures": { "<metric_key>": { "dimension": { "<value>": { "value", "numerator", "denominator", "currency" } } } }, "definitions": { "<metric_key>": { "version", "de", "en" } }, "annotations": [{ "date", "kind", "title": { "de", "en" } }], "charges": { "net_minor", "currency" } or null }` |
| `recommendations` | jsonb | yes | — | none | [P3] Exactly three `{ "metric_key", "title": { "de", "en" }, "text": { "de", "en" }, "action": { "de", "en" } }`, texts without digits (PRF-041); null when none |
| `pdf_keys` | jsonb | no | `'{}'` | none | `{ "<locale>": "shops/<shop_id>/reports/<id>.<locale>.pdf" }`, filled on first download |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | Only `pdf_keys` changes after creation |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `period_start`); foreign keys (only `shop_id`); indexes (none beyond the keys).

### `pooled_contributions`
One shop's monthly contribution of one poolable metric to its pack's pooling group, written only while pooling is allowed. Owner: [`18-proof.md`](./18-proof.md) (required columns: [`02-product.md`](./02-product.md) §5). Tenant table. Retention class: `fixed`: until the shop opts out (deleted then) or is purged. On erasure of a person: not personal (counts and day values only, PRD-036). Phase: [P1] (built in P1 with `proof.pooling` off; rows written from P2, once a `cleared` `legal_clearances` row exists, SEC-051; 18 §4.10).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `pack_key` | text | no | — | none | Pooling group, across pack versions |
| `metric_key` | text | no | — | none | A key flagged `poolable` |
| `dimension` | text | no | `''` | none | For example a need key or a play key |
| `period_start` | date | no | — | none | First day of the closed month; never back-filled |
| `numerator` | numeric | yes | — | none | For rates |
| `denominator` | numeric | yes | — | none | At least 30 and the measurement's own minimum base, else no row |
| `value_days` | numeric | yes | — | none | For day-valued keys: the shop's median |
| `created_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `pack_key`, `metric_key`, `dimension`, `period_start`); foreign keys (only `shop_id`); indexes ((`pack_key`, `metric_key`, `period_start`) for `proof.benchmarks.compute` under `db.asPlatform('benchmarks')`).

### `benchmarks`
The pooled figure of one pack, metric and dimension over the last three complete months, with its interval. Owner: [`18-proof.md`](./18-proof.md). Platform table (names no shop; computed across the shops of a pack). Retention class: `fixed`: kept (purge leaves it). On erasure of a person: not personal. Phase: [P3] (structure from P2).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | none | |
| `pack_key` | text | no | — | none | |
| `metric_key` | text | no | — | none | |
| `dimension` | text | no | `''` | none | |
| `period_start` | date | no | — | none | Defined here: first day of the latest of the three months |
| `shop_count` | integer | no | — | none | At least five contributing shops, none holding over half the summed denominators (18 §4.10) |
| `value` | numeric | no | — | none | Median of shop rates or of shop medians; Mantel–Haenszel lift for arm comparisons |
| `interval_low` | numeric | no | — | none | |
| `interval_high` | numeric | no | — | none | |
| `interval_kind` | text | no | — | none | CHECK: `spread` (25th to 75th percentile), `confidence` (95 % interval) |
| `created_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`id`); unique (`pack_key`, `metric_key`, `dimension`, `period_start`); foreign keys (none); indexes (none beyond the keys).

### `improvement_suggestions`
A proposed Brain change drafted from frozen figures, with its decision and its before-and-after result. Owner: [`18-proof.md`](./18-proof.md) (acceptance: [`13-brain.md`](./13-brain.md) BRN-067). Tenant table. Retention class: `fixed`: one year after `decided_at`, or after `expires_at` for an expired row. On erasure of a person: not personal (candidate questions were masked). Phase: [P3].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `state` | text | no | `'open'` | none | CHECK: `open`, `accepted`, `dismissed`, `expired`; at most five open per shop |
| `title` | text | no | — | content | |
| `reason` | text | no | — | content | |
| `proposal` | jsonb | no | — | content | The proposed item in the shape of a `brain_items` row: `{ "kind", "scope_kind", "scope_refs", "topic", "title", "body", "fields", "locale" }` |
| `evidence` | jsonb | no | — | none | Figures copied from the snapshot (PRF-046): `[{ "metric_key", "dimension", "value", "numerator", "denominator", "period_start", "period_end" }]` |
| `expected_effect` | text | no | — | content | Words only, no figure |
| `success_metric` | text | yes | — | none | A metric key; else 18 §4.9 measures the three default keys |
| `impact` | text | no | — | none | CHECK: `low`, `medium`, `high` |
| `effort` | text | no | — | none | CHECK: `low`, `medium`, `high` |
| `confidence` | text | no | — | none | CHECK: `low`, `medium`, `high` |
| `risk` | text | no | — | none | CHECK: `low`, `medium`, `high` |
| `ai_call_id` | uuid | yes | — | none | The `analyst` call that drafted it; null after that row's deletion |
| `decided_by` | uuid | yes | — | identifier | Staff |
| `decided_at` | timestamptz | yes | — | none | Defined here: retention anchor |
| `expires_at` | timestamptz | no | — | none | 30 days after creation |
| `result` | jsonb | yes | — | none | Before and after (18 §4.9): `{ "result": "too_early" \| "not_comparable" \| "not_measurable" \| "fits_better" \| "fits_worse" \| "no_change", "confidence": "high" \| "medium" \| "low", "metric_key", "brain_version_id", "before": { "from", "to", "numerator", "denominator" }, "after": { … }, "z": number or null, "measured_at" }` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); foreign keys ((`shop_id`, `ai_call_id`) -> `ai_calls`, on delete set null (`ai_call_id`)); indexes ((`shop_id`, `state`)); checks: `decided_at` and `decided_by` set when `state` is `accepted` or `dismissed`.

### `mail_ratings`
A staff rating of one sent personal mail (new in 18). Owner: [`18-proof.md`](./18-proof.md). Tenant table. Retention class: `outreach_work` (deleted with its outbound message, [`15-trust.md`](./15-trust.md) 4.12). On erasure of a person: delete (with the person's messages). Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | |
| `outbound_message_id` | uuid | no | — | identifier | |
| `rating` | smallint | no | — | behaviour | CHECK: `-1`, `1` (PRF-044) |
| `reason` | text | yes | — | behaviour | CHECK: `wrong_fact`, `wrong_product`, `tone`, `too_long`, `policy`, `other`; required for −1 |
| `comment` | text | yes | — | content | |
| `created_by` | uuid | no | — | identifier | Staff |
| `is_test` | boolean | no | `false` | none | Defined here: copied from the message, because ratings feed `advisor.helpful_share` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `outbound_message_id`, `created_by`); foreign keys ((`shop_id`, `outbound_message_id`) -> `outbound_messages`, on delete cascade); indexes (none beyond the keys); checks: `reason` set exactly when `rating = -1`.

### `shop_annotations`
A merchant's dated note about a change, shown on every chart whose range contains its day (new in 18). Owner: [`18-proof.md`](./18-proof.md). Tenant table. Retention class: `fixed`: until purge. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key |
| `id` | uuid | no | `uuidv7()` | none | Kind `behaviour` (18 §4.11) |
| `day` | date | no | — | none | In the shop's time zone |
| `text` | text | no | — | content | |
| `created_by` | uuid | no | — | identifier | Staff (intent `annotate` on `/proof`) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); foreign keys (only `shop_id`); indexes ((`shop_id`, `day`)).

## 12. Customers

The conventions of section 1 apply to sections 12 to 15 (keys, composite foreign keys, ids, hashes, encrypted columns, references to people). In addition: a staff reference named `assignee_*` or `locked_by` is a `memberships.id` like `*_by`; "Merge:" in a note gives the treatment of a column that references `customers(id)` in the merge plan of [`14-customers.md`](./14-customers.md) 4.10 (`repoint`; `keep_or_drop`: keep the survivor's row, move the other only when the survivor has none; `drop`: derived data), because CI fails on such a column the plan does not list (CUS-057); the treatments not stated by 14 or 15 are listed in section 18.

### `customers`
One person known to one shop: the mirror of a Shopify customer, or a lead created by a capture or a storefront sign-in, with encrypted contact columns and the consent columns that only Trust writes. Owner: [`14-customers.md`](./14-customers.md) (consent columns: [`15-trust.md`](./15-trust.md)). Tenant table. Retention class: `mirror`; a lead without order, Shopify id, consent or open request is class `contact` (12 months after the last activity; deletion runs `trust.erasePerson` with trigger `retention`). On erasure of a person: delete (after every other erasure-plan entry of section 16 ran, [`15-trust.md`](./15-trust.md) 4.11). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | Tenant key; row-level policy of 01 §6 |
| `id` | uuid | no | `uuidv7()` | identifier | The person's id in this shop |
| `shopify_customer_id` | bigint | yes | — | identifier | Null for a lead; at most one per row, rows with different ids never merge (CUS-002) |
| `email` | bytea | yes | — | contact | Encrypted normalised address (at most 320 characters, contains `@`; CUS-004, CUS-005). Null for a Shopify customer while the shop never held `customers.list` (CUS-006; section 17, R41), or when Shopify has no address |
| `email_hash` | bytea | yes | — | identifier | Keyed hash of the address; the only match key for addresses (CUS-005) |
| `search_token_hashes` | bytea[] | no | `'{}'` | identifier | HMAC-SHA-256 under `KEY_SEARCH_TOKEN` over `shop_id` and each token and each 3–12-character prefix of first name, last name, local part and domain (14 §5); empty without contact data |
| `first_name` | bytea | yes | — | contact | Encrypted |
| `last_name` | bytea | yes | — | contact | Encrypted |
| `origin` | text | no | — | behaviour | CHECK `shopify`, `capture`, `storefront_login` |
| `locale` | text | yes | — | behaviour | BCP 47; Shopify's customer locale, else the latest linked conversation's (CUS-008) |
| `country_code` | char(2) | yes | — | behaviour | ISO 3166-1 alpha-2; input of the policy country (CUS-007, TRU-022) |
| `country_source` | text | yes | — | behaviour | CHECK `default_address`, `order_shipping`, `conversation_market`; set together with `country_code` |
| `shopify_tags` | text[] | no | `'{}'` | behaviour | Tags as read from Shopify |
| `shopify_tags_hash` | bytea | yes | — | none | SHA-256 of the last queued target set of prefixed tags (14 §4.11) [P3] |
| `shopify_created_at` | timestamptz | yes | — | none | |
| `shopify_updated_at` | timestamptz | yes | — | none | A sync with an older value is skipped (CUS-023) |
| `first_seen_at` | timestamptz | no | `now()` | none | Sort key `first_seen` (14 §7.1) |
| `facts_dirty_at` | timestamptz | yes | — | none | Set by every write that changes a fact input (CUS-024) |
| `is_test` | boolean | no | `false` | none | |
| `email_consent_state` | text | no | `'not_subscribed'` | behaviour | CHECK `not_subscribed`, `pending`, `subscribed`, `unsubscribed`; written only by `trust.applyConsent` (TRU-001) |
| `email_consent_level` | text | yes | — | behaviour | CHECK `single_opt_in`, `confirmed_opt_in`, `unknown` |
| `email_consent_at` | timestamptz | yes | — | behaviour | Time of the act that set the state |
| `email_consent_source` | text | yes | — | behaviour | CHECK the values of `consent_events.source` |
| `email_consent_text_id` | uuid | yes | — | none | Consent text of that act; gate 4, `click_measurement` (TRU-032) and `trust.mayPersonalise` read its purposes |
| `email_consent_evidence` | text | yes | — | behaviour | CHECK `doi_proven`, `single`, `unknown`: evidence class of an imported subscriber (15 §4.8), read by gate 4; null after an act of our own double opt-in. Section 18 |
| `email_consent_synced_at` | timestamptz | yes | — | none | Last echo from Shopify (15 §4.2 rule 5) |
| `profiling_objected_at` | timestamptz | yes | — | behaviour | Set by `trust.recordObjection` with kind `profiling` (15 §4.9) |
| `consent_card_asked_at` | timestamptz | yes | — | behaviour | Last time `trust.consentCardDue` offered the consent card; no new offer within `trust.consent_card.interval_days` (15 §4.4) [P2]. Written only by Trust. Section 18 |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `shopify_customer_id`) where `shopify_customer_id` is not null; unique (`shop_id`, `email_hash`) where `shopify_customer_id` is null and `email_hash` is not null; foreign keys (`shop_id`, `email_consent_text_id`) -> `consent_texts` (`shop_id`, `id`), on delete restrict; indexes (`shop_id`, `email_hash`); (`shop_id`, `first_seen_at`); (`shop_id`, `email_consent_state`); GIN (`search_token_hashes`) without `shop_id` (section 17, R47); checks: `email` not null implies `email_hash` not null; `country_code` and `country_source` both null or both set. Rows are written only by the functions of 14 §4.2 (CUS-001); a merge encrypts moved contact values again for the survivor's row.

### `customer_identities`
A link that ties a visitor (proven sign-in) or a capture confirmed by double opt-in to a customer. Owner: [`14-customers.md`](./14-customers.md). Tenant table. Retention class: `conversation`. On erasure of a person: delete. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `customer_id` | uuid | no | — | identifier | Merge: `repoint` |
| `kind` | text | no | — | none | CHECK `visitor`, `capture` |
| `visitor_id` | uuid | yes | — | identifier | Set for `visitor`; written only by `customers.linkVisitor` inside chapter 21's session exchange (CUS-053) |
| `conversation_id` | uuid | yes | — | identifier | Set for `capture` (`customers.attachCapture`); serves the merchant's record only (CUS-055) |
| `proved_at` | timestamptz | no | `now()` | behaviour | Renewed when the same visitor signs in again (14 §4.2 step 3) |
| `ended_at` | timestamptz | yes | — | none | Set by `customers.unlinkVisitor` |
| `end_reason` | text | yes | — | none | CHECK `shop_logout`, `handover`, `erased`, `merged`; set with `ended_at` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `visitor_id`) where `kind = 'visitor'` and `ended_at` is null (one open visitor link per visitor); foreign keys (`shop_id`, `customer_id`) -> `customers`, on delete cascade; (`shop_id`, `visitor_id`) -> `visitors`, on delete cascade; (`shop_id`, `conversation_id`) -> `conversations`, on delete cascade; indexes (`shop_id`, `customer_id`); checks: `kind = 'visitor'` exactly when `visitor_id` is not null; `kind = 'capture'` exactly when `conversation_id` is not null; `ended_at` and `end_reason` both null or both set.

### `orders`
The order ledger: one row per Shopify order the granted scopes reach, with shop-currency amounts and the attribution markers. Owner: [`14-customers.md`](./14-customers.md) (`attribution_markers`: [`18-proof.md`](./18-proof.md)). Tenant table. Retention class: `mirror`. On erasure of a person: anonymise columns `customer_id`, `shopify_customer_id`, `name` (set null; amounts stay so shop totals stay right). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `shopify_order_id` | bigint | no | — | identifier | |
| `shopify_customer_id` | bigint | yes | — | identifier | Null for a guest order and after erasure |
| `customer_id` | uuid | yes | — | identifier | Null for a guest order (CUS-015) and after erasure; set by `linkVisitor` for a newly created row (14 §4.2). Merge: `repoint` |
| `name` | text | yes | — | identifier | Shopify's order name, such as `#1001`; searchable (CUS-038) |
| `processed_at` | timestamptz | no | — | behaviour | |
| `cancelled_at` | timestamptz | yes | — | behaviour | |
| `financial_status` | text | no | — | behaviour | CHECK Shopify's display financial status in lower case: `pending`, `authorized`, `partially_paid`, `paid`, `partially_refunded`, `refunded`, `voided`, `expired` (list to verify at build time, 14 §10); valid orders: 14 §2 |
| `fulfillment_status` | text | yes | — | behaviour | CHECK Shopify's display fulfilment status in lower case: `unfulfilled`, `partially_fulfilled`, `fulfilled`, `restocked`, `pending_fulfillment`, `open`, `in_progress`, `on_hold`, `scheduled`, `request_declined` (to verify at build time) |
| `currency` | char(3) | no | — | behaviour | Shop currency of every `*_minor` amount below; an order in a former shop currency is left out of sums (CUS-018) |
| `total_minor` | bigint | no | — | behaviour | Shop-currency total, gross |
| `tax_minor` | bigint | no | `0` | behaviour | |
| `shipping_minor` | bigint | no | `0` | behaviour | |
| `discount_minor` | bigint | no | `0` | behaviour | |
| `refunded_minor` | bigint | no | `0` | behaviour | Equals the sum of the order's `refunds.amount_minor` (CUS-013) |
| `presentment_currency` | char(3) | yes | — | behaviour | Display only, never summed or converted (CUS-019) |
| `presentment_total_minor` | bigint | yes | — | behaviour | Set with `presentment_currency` |
| `taxes_included` | boolean | no | — | behaviour | Net amounts per 14 §4.12 |
| `discount_codes` | text[] | no | `'{}'` | behaviour | Codes as Shopify reports them; matched case-insensitively against `discount_codes.code` (18 §4.2) |
| `shipping_country_code` | char(2) | yes | — | behaviour | Second source of `customers.country_code` |
| `is_test` | boolean | no | `false` | none | |
| `shopify_updated_at` | timestamptz | no | — | none | Idempotency of `customers.order.sync` (CUS-023) |
| `attribution_markers` | jsonb | no | `'[]'` | identifier | `[{ "hash": hex SHA-256 of an `_adv` or `_adv_link` value, "key": "_adv" or "_adv_link", "place": "attribute" or "line", "shopify_line_item_id"?: string }]` (18 §4.2) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `shopify_order_id`); foreign keys (`shop_id`, `customer_id`) -> `customers`, on delete set null (`customer_id`); indexes (`shop_id`, `customer_id`, `processed_at`); (`shop_id`, `processed_at`); (`shop_id`, `shopify_customer_id`) where not null; (`shop_id`, `name`); checks: every `*_minor` ≥ 0; `presentment_currency` and `presentment_total_minor` both null or both set. Written only by the order resource's `write` of chapter 10 (CUS-011), which emits `customers.order.recorded` on insert and on every change of `financial_status`, `cancelled_at`, `refunded_minor`, `customer_id` or `attribution_markers` (CUS-017).

### `order_lines`
One line item of an order. Owner: [`14-customers.md`](./14-customers.md). Tenant table. Retention class: `mirror` (lives with its order). On erasure of a person: not personal once the order is anonymised (kept). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `order_id` | uuid | no | — | none | |
| `shopify_line_item_id` | bigint | no | — | none | |
| `shopify_product_id` | bigint | yes | — | none | As Shopify reports it; null for a custom line. Section 18 |
| `shopify_variant_id` | bigint | yes | — | none | Section 18 |
| `product_id` | uuid | yes | — | none | Catalog product of chapter 13, resolved by id, never by handle (CUS-012); null while the product is not in the mirror; no foreign key, because products are deleted 30 days after Shopify deletes them |
| `variant_id` | uuid | yes | — | none | As `product_id` |
| `title` | text | no | — | behaviour | |
| `variant_title` | text | yes | — | behaviour | |
| `product_type` | text | yes | — | behaviour | |
| `quantity` | integer | no | — | behaviour | CHECK > 0 |
| `refunded_quantity` | integer | no | `0` | behaviour | CHECK 0 ≤ value ≤ `quantity` |
| `currency` | char(3) | no | — | behaviour | The order's `currency` (money rule). Section 18 |
| `unit_price_minor` | bigint | no | — | behaviour | |
| `discounted_total_minor` | bigint | no | — | behaviour | |
| `tax_minor` | bigint | no | `0` | behaviour | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `shopify_line_item_id`); foreign keys (`shop_id`, `order_id`) -> `orders`, on delete cascade; indexes (`shop_id`, `order_id`); (`shop_id`, `product_id`).

### `refunds`
One refund of an order. Owner: [`14-customers.md`](./14-customers.md). Tenant table. Retention class: `mirror` (lives with its order). On erasure of a person: not personal once the order is anonymised (kept). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `order_id` | uuid | no | — | none | |
| `shopify_refund_id` | bigint | no | — | none | |
| `amount_minor` | bigint | no | — | behaviour | Shop currency |
| `currency` | char(3) | no | — | behaviour | |
| `refunded_at` | timestamptz | no | — | behaviour | |
| `line_quantities` | jsonb | no | `'[]'` | behaviour | `[{ "shopify_line_item_id": string, "quantity": integer }]`; their sum per line is `order_lines.refunded_quantity` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `shopify_refund_id`); foreign keys (`shop_id`, `order_id`) -> `orders`, on delete cascade; indexes (`shop_id`, `order_id`); checks: `amount_minor` ≥ 0.

### `customer_facts`
The nightly facts of one customer (14 §4.3), read by the list, plays, audiences and profiles. Owner: [`14-customers.md`](./14-customers.md). Tenant table. Retention class: `mirror` (lives with the customer). On erasure of a person: delete. Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `customer_id` | uuid | no | — | identifier | Primary key with `shop_id`. Merge: `drop` (recomputed, CUS-058) |
| `orders_count` | integer | no | `0` | behaviour | Valid orders |
| `occasions_count` | integer | no | `0` | behaviour | Purchase occasions (`customers.occasion_gap_days`) |
| `first_order_at` | timestamptz | yes | — | behaviour | |
| `last_order_at` | timestamptz | yes | — | behaviour | `days_since_last_order` is derived, never stored |
| `currency` | char(3) | no | — | behaviour | Shop currency of every `*_minor` fact. Section 18 |
| `spend_gross_minor` | bigint | no | `0` | behaviour | Lifetime, after refunds; the audience field `total_spent_minor` reads it |
| `spend_net_minor` | bigint | no | `0` | behaviour | 14 §4.12 |
| `spend_24m_net_minor` | bigint | no | `0` | behaviour | Last 730 days; basis of the value tier |
| `orders_12m` | integer | no | `0` | behaviour | |
| `aov_gross_minor` | bigint | yes | — | behaviour | Null without orders |
| `own_median_gap_days` | numeric(6,1) | yes | — | behaviour | Only with three or more occasions |
| `expected_next_order_on` | date | yes | — | behaviour | Shop time zone; null for `prospect` |
| `refunded_orders_count` | integer | no | `0` | behaviour | |
| `last_notable_refund_at` | timestamptz | yes | — | behaviour | Refund of at least 10 % of its order's gross total |
| `discount_order_share` | numeric(5,4) | yes | — | behaviour | 0–1; null without orders |
| `owned_product_ids` | uuid[] | no | `'{}'` | behaviour | Catalog product ids |
| `owned_product_types` | text[] | no | `'{}'` | behaviour | |
| `next_reorder_on` | date | yes | — | behaviour | |
| `lifecycle_stage` | text | no | `'prospect'` | behaviour | CHECK `prospect`, `new`, `repeat`, `at_risk`, `lapsed` (14 §4.5) |
| `value_tier` | text | yes | — | behaviour | CHECK `a`, `b`, `c`; null without a valid order in 730 days or without bounds |
| `conversations_count` | integer | no | `0` | behaviour | Linked conversations not flagged automated |
| `last_conversation_at` | timestamptz | yes | — | behaviour | |
| `advised` | boolean | no | `false` | behaviour | |
| `top_need_keys` | text[] | no | `'{}'` | behaviour | At most three |
| `last_mailed_at` | timestamptz | yes | — | behaviour | Display and pre-filtering only; caps read live data |
| `last_clicked_at` | timestamptz | yes | — | behaviour | As `last_mailed_at` |
| `last_activity_at` | timestamptz | yes | — | behaviour | The person's own actions only; anchor of the class `contact` |
| `in_profile_limit` | boolean | no | `false` | none | Rank within the plan's `customer_profiles` limit (CUS-031, BIL-045) |
| `facts_version` | integer | no | — | none | A new definition raises it; the next run recomputes every row |
| `computed_at` | timestamptz | no | — | none | Rows older than 20 hours are recomputed (CUS-025) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `customer_id`); foreign keys (`shop_id`, `customer_id`) -> `customers`, on delete cascade; indexes for the list sorts of 14 §7.1: (`shop_id`, `last_activity_at` desc, `customer_id`); (`shop_id`, `spend_gross_minor` desc); (`shop_id`, `orders_count` desc); (`shop_id`, `last_order_at` desc); and (`shop_id`, `lifecycle_stage`); (`shop_id`, `value_tier`); checks: `top_need_keys` has at most 3 elements; `discount_order_share` between 0 and 1.

### `shop_measurements`
One measured value of a shop (14 §4.4) with sample size, minimum base, source and the served value. Owner: [`14-customers.md`](./14-customers.md). Tenant table. Retention class: `fixed: until purge`. On erasure of a person: not personal (aggregates). Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `key` | text | no | — | none | CHECK `repurchase_median_days`, `lifecycle_bounds`, `value_tier_bounds`, `repeat_rate_365`, `second_order_curve`, `days_to_second_order`, `accessory_pairs`, `accessory_window`, `reorder_interval_days` |
| `by_value` | text | no | `''` | none | The dimension: `a`, `b`, `c` or `all` (`repurchase_median_days`); the day `30`, `60`, `90`, `180`, `365` (`second_order_curve`); a catalog product id, or `type:<product type>` for the product-type rule (`accessory_pairs`, `reorder_interval_days`); `''` for keys without a dimension. Section 18 |
| `value` | jsonb | yes | — | none | The served value: the measurement at or above its minimum base, else the fallback of 14 §4.4 (pack or platform); null when the fallback is none. Shapes in the note below |
| `measured_value` | jsonb | yes | — | none | The sample's result, also below the base (CUS-028); same shape |
| `base_n` | integer | no | — | none | Sample size |
| `min_base` | integer | no | — | none | |
| `source` | text | no | — | none | CHECK `measured`, `pack`, `platform`, `none`; the Desk notice of PRD-010 reads it |
| `horizon_days` | integer | yes | — | none | CHECK 365 or 730; observation horizon H of gap-based keys |
| `version` | integer | no | — | none | Definition version |
| `computed_at` | timestamptz | no | — | none | Changed only by the weekly run (CUS-029) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `key`, `by_value`). Value shapes: `repurchase_median_days` `{ "median", "p25", "p75" }` in days; `lifecycle_bounds` `{ "at_risk_days", "lapsed_days" }`; `value_tier_bounds` `{ "a_min_minor", "b_min_minor", "currency" }`; `repeat_rate_365` and `second_order_curve` `{ "rate" }` (0–1); `days_to_second_order` `{ "median" }`; `accessory_pairs` `{ "pairs": [{ "product_id", "follow_rate", "lift", "co_buyers" }] }` (top 5); `accessory_window` `{ "start_days", "end_days" }`; `reorder_interval_days` `{ "median" }`.

### `xray_reports`
One immutable Customer X-ray (14 §4.6): the shop's figures from the ledger and the measurements, rendered to screen and PDF. Owner: [`14-customers.md`](./14-customers.md). Tenant table. Retention class: `fixed: 24 months after computation`. On erasure of a person: not personal (aggregates only, no customer ids, names or order numbers, CUS-037). Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `basis` | text | no | — | none | CHECK `full_history`, `last_60_days` (CUS-034) |
| `status` | text | no | `'queued'` | none | CHECK `queued`, `running`, `ready`, `failed`; a `ready` row never changes |
| `figures` | jsonb | yes | — | none | Set when `ready`: `{ "<figure 1–17>": { "state": "ok" or "too_little_data" or "needs_grant", "period": { "from", "to" }, "n", "min_base"?, "expected_on"?, "data": figure values } }` (CUS-033); aggregates only. Section 18 |
| `schema_version` | integer | no | — | none | Version of the `figures` shape |
| `requested_by` | uuid | yes | — | identifier | Member who pressed „Neu berechnen“; null for the scheduled run |
| `computed_at` | timestamptz | yes | — | none | At most one requested run per 24 hours (CUS-036) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); index (`shop_id`, `computed_at` desc).

### `customer_profiles`
The AI profile of one eligible customer (14 §4.8): a checked summary, need keys and experience. Owner: [`14-customers.md`](./14-customers.md). Tenant table. Retention class: `mirror` (lives with the customer; deleted at once on a profiling objection, CUS-047, TRU-038). On erasure of a person: delete. Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `customer_id` | uuid | no | — | identifier | Primary key with `shop_id`. Merge: `drop` (the survivor's profile is dropped too, 14 §4.10 step 5) |
| `summary` | text | yes | — | content | 1–600 characters, checked by CUS-045; null when `failed` |
| `need_keys` | text[] | no | `'{}'` | behaviour | 0–5 keys of the shop's pack |
| `experience` | text | yes | — | behaviour | CHECK `beginner`, `intermediate`, `advanced` (chapter 11's constraint values) |
| `inputs_hash` | bytea | no | — | none | SHA-256 of the canonical input; regeneration only after it changed (CUS-046) |
| `status` | text | no | — | none | CHECK `ready`, `failed` |
| `failure_code` | text | yes | — | none | Error code, such as `profile_rejected`; set when `failed` |
| `model` | text | no | — | none | |
| `prompt_version` | text | no | — | none | |
| `generated_at` | timestamptz | no | — | none | A failed profile is retried after 7 days or at an input change |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `customer_id`); foreign keys (`shop_id`, `customer_id`) -> `customers`, on delete cascade; index (`shop_id`, `status`, `generated_at`); checks: `need_keys` has at most 5 elements; `status = 'ready'` exactly when `summary` is not null.

### `merge_candidates`
A pair of customer rows that may be one person, with the decision about it (14 §4.10). Owner: [`14-customers.md`](./14-customers.md). Tenant table. Retention class: `fixed: a kept-apart row while both customers exist; other rows 24 months after the decision`. On erasure of a person: delete every row naming the person (`customers.erasePersonData`). Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `customer_a_id` | uuid | no | — | identifier | The smaller id of the pair; no foreign key (the merged row is deleted while the candidate stays). Merge: kept as history |
| `customer_b_id` | uuid | no | — | identifier | As `customer_a_id` |
| `reason` | text | no | — | none | CHECK `email_collision`, `shopify_merge`, `staff` |
| `evidence` | jsonb | no | `'{}'` | identifier | `{ "matched": "email_hash" or "shopify_orders" or "staff", "lead_confirmed"?: boolean, "lead_only_consent"?: boolean, "shopify_customer_id"?: string }`: what matched and which condition of CUS-056 failed. Section 18 |
| `status` | text | no | `'open'` | none | CHECK `open`, `merged`, `kept_apart`, `obsolete` |
| `decided_by` | uuid | yes | — | identifier | Member; null for an automatic merge or `obsolete` |
| `decided_at` | timestamptz | yes | — | none | |
| `survivor_id` | uuid | yes | — | identifier | Set when `merged` |
| `merged_customer_id` | uuid | yes | — | identifier | The deleted row's id; a request for it redirects to `survivor_id` (CUS-042) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `customer_a_id`, `customer_b_id`, `reason`) (a pair kept apart is never proposed again for the same reason, CUS-059); indexes (`shop_id`, `status`); (`shop_id`, `merged_customer_id`) where not null; checks: `customer_a_id` < `customer_b_id`; `status = 'merged'` exactly when `survivor_id` and `merged_customer_id` are set.

## 13. Trust

Runtime roles have INSERT and SELECT only on `consent_events` (and on `attestations`, section 4); deletes in Trust tables run inside erasure, retention and purge through `db.asPlatform(reason)`. The consent columns of `customers` (section 12) are written only by `trust.applyConsent` (TRU-001).

### `consent_events`
The consent ledger: one insert-only row per applied, stale, blocked or declined consent act (TRU-006). Owner: [`15-trust.md`](./15-trust.md). Tenant table. Retention class: `consent_evidence` (36 months after the end of the consent). On erasure of a person: delete. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `customer_id` | uuid | no | — | identifier | Merge: `repoint` (`trust.mergeConsent` moves the ledger, then replays it) |
| `occurred_at` | timestamptz | no | — | behaviour | Time of the act (Shopify's time for `shopify` and `import`); the resolver compares it (TRU-003) |
| `recorded_at` | timestamptz | no | `now()` | none | |
| `from_state` | text | no | — | behaviour | CHECK `not_subscribed`, `pending`, `subscribed`, `unsubscribed` |
| `to_state` | text | yes | — | behaviour | The state the act asked for, same CHECK; null only for `declined`. Section 18 |
| `level` | text | yes | — | behaviour | CHECK `single_opt_in`, `confirmed_opt_in`, `unknown` |
| `source` | text | no | — | behaviour | CHECK `widget_capture`, `confirm_link`, `unsubscribe_link`, `data_request_page`, `doi_expiry`, `member`, `provider` [P1]; `shopify`, `import`, `widget_card` [P2]; `account_extension` [P3] |
| `outcome` | text | no | — | behaviour | CHECK `applied`, `stale`, `blocked`, `declined`; an `echo` writes no row (15 §4.2 rule 5) |
| `consent_text_id` | uuid | yes | — | none | Text the person saw; set for widget, card and extension acts |
| `doi_request_id` | uuid | yes | — | none | Set for `confirm_link`, `doi_expiry` and the `pending` act |
| `attestation_id` | uuid | yes | — | none | `evidence_import` attestation for `import` acts |
| `actor_kind` | text | no | — | none | CHECK `shopper`, `member`, `operator`, `shopify`, `provider`, `system`. Section 18 |
| `actor_id` | text | yes | — | identifier | Pair with `actor_kind` (section 1): `memberships.id` for `member`, `auth.users.id` for `operator`, else null |
| `reason_code` | text | yes | — | none | CHECK `mistaken_optout`, `customer_request`, `correction`, `other`; required for `member` and `operator` acts. Section 18 |
| `ip_enc` | bytea | yes | — | identifier | Encrypted IP of a shopper's own act (TRU-008) |
| `evidence` | jsonb | no | `'{}'` | behaviour | `{ "surface"?, "locale"?, "conversation_id"?, "outbound_message_id"?, "message_event_id"?, "dsr_request_id"?, "shopify_source_location"?, "evidence_class"?: "doi_proven" or "single" or "unknown", "replayed_from"?: "merge" or "journal" }`. Section 18 |
| `created_at` | timestamptz | no | `now()` | none | Insert-only: no `updated_at` |

Keys and indexes: primary key (`shop_id`, `id`); foreign keys (`shop_id`, `customer_id`) -> `customers`, on delete restrict (erasure deletes the ledger first); (`shop_id`, `consent_text_id`) -> `consent_texts`, on delete restrict; (`shop_id`, `doi_request_id`) -> `doi_requests`, on delete set null (`doi_request_id`); (`shop_id`, `attestation_id`) -> `attestations`, on delete restrict; indexes (`shop_id`, `customer_id`, `occurred_at`); checks: `outcome = 'declined'` exactly when `to_state` is null; `actor_kind` in (`member`, `operator`) implies `reason_code` and `actor_id` not null.

### `consent_texts`
One immutable version of a consent text of one shop, per surface, country and language, copied from a platform default (TRU-017). Owner: [`15-trust.md`](./15-trust.md). Tenant table. Retention class: `fixed: until purge`. On erasure of a person: not personal. Phase: [P1] (surfaces of later phases with them).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `surface` | text | no | — | none | CHECK `capture_marketing`, `capture_service`, `doi_mail`, `confirm_page` [P1]; `mail_reason`, `consent_card`, `shopify_form` [P2]; `account_extension` [P3] |
| `country` | char(2) | no | — | none | Policy country (ISO 3166-1 alpha-2) |
| `language` | text | no | — | none | ISO 639-1 (`de-AT` and `de-CH` use `de`) |
| `version` | integer | no | — | none | Counts per (`surface`, `country`, `language`) |
| `default_key` | text | no | — | none | Platform default it was copied from: `<surface>/<country>/<language>@<version>` in `packages/modules/trust/texts/` |
| `parts` | jsonb | no | — | none | `{ "label": string, "footer": string, "decline_label"?: string, "links": [{ "kind": "privacy" or "imprint" or "withdrawal", "label": string, "url": string }] }`; the merchant edits only the description of content |
| `purposes` | text[] | no | `'{}'` | none | Subset of `marketing`, `personalisation`, `summary`, `contact` (15 §4.4) |
| `content_hash` | bytea | no | — | none | SHA-256 of the canonical `parts`; the attestation's `text_hash` |
| `status` | text | no | `'draft'` | none | CHECK `draft`, `attested`, `retired` |
| `retire_at` | timestamptz | yes | — | none | Set when a newer version replaces this one (30 days after a mandatory default change, TRU-019) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | Only `status` and `retire_at` change |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `surface`, `country`, `language`, `version`); index (`shop_id`, `surface`, `country`, `language`, `status`).

### `doi_requests`
One double-opt-in request: the capture's text, surface, time and encrypted IP, its confirmation mail and the confirmation. Owner: [`15-trust.md`](./15-trust.md). Tenant table. Retention class: `consent_evidence`. On erasure of a person: delete. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | Ref of the `/c/` signed link (21 §4.7) |
| `customer_id` | uuid | no | — | identifier | Merge: `repoint` |
| `conversation_id` | uuid | yes | — | identifier | Conversation of the capture; null for the consent card and extension |
| `email_hash` | bytea | no | — | identifier | Cap of TRU-013 and `superseded` / `cancelled` per address |
| `consent_text_id` | uuid | no | — | none | |
| `surface` | text | no | — | none | CHECK `capture_marketing`, `consent_card`, `account_extension` |
| `locale` | text | no | — | behaviour | Language of mail and confirm page |
| `requested_at` | timestamptz | no | `now()` | behaviour | |
| `request_ip_enc` | bytea | yes | — | identifier | Encrypted (TRU-008) |
| `outbound_message_id` | uuid | yes | — | none | The `doi_confirm` mail (class `consent_evidence`) |
| `status` | text | no | `'queued'` | behaviour | CHECK `queued`, `sent`, `confirmed`, `expired`, `superseded`, `cancelled`, `failed` |
| `expires_at` | timestamptz | yes | — | none | Provider acceptance + 7 days (TRU-011) |
| `token_hash` | bytea | yes | — | identifier | SHA-256 of the signed token used to confirm; set with `confirmed_at` |
| `confirmed_at` | timestamptz | yes | — | behaviour | |
| `confirm_ip_enc` | bytea | yes | — | identifier | Encrypted |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); foreign keys (`shop_id`, `customer_id`) -> `customers`, on delete restrict; (`shop_id`, `conversation_id`) -> `conversations`, on delete set null (`conversation_id`); (`shop_id`, `consent_text_id`) -> `consent_texts`, on delete restrict; (`shop_id`, `outbound_message_id`) -> `outbound_messages`, on delete set null (`outbound_message_id`); indexes (`shop_id`, `email_hash`, `status`); (`shop_id`, `customer_id`); (`shop_id`, `status`, `expires_at`) for `trust.doi.expire`; checks: `status = 'confirmed'` exactly when `confirmed_at` is not null; `status` in (`sent`, `confirmed`, `expired`) implies `expires_at` not null.

### `suppressions`
A hashed address that must not receive mail of a scope, with reason, source and lifting (TRU-025). Owner: [`15-trust.md`](./15-trust.md). Tenant table. Retention class: `fixed: until purge; a lifted row 30 days after lifting`. On erasure of a person: keep hashed (erasure adds an `erasure` row, except for trigger `retention`). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `email_hash` | bytea | no | — | identifier | No foreign key: outlives the customer row |
| `key_id` | text | no | — | none | Id of the `KEY_EMAIL_HASH` key that made the hash; `trust.isSuppressed` hashes under every key id present (15 §4.6) |
| `reason` | text | no | — | none | CHECK `unsubscribe`, `member_optout`, `objection`, `erasure`, `complaint`, `hard_bounce`, `invalid_address`, `soft_bounce_repeated`, `provider_block`, `restriction` (`restriction`: section 18) |
| `scope` | text | no | — | none | CHECK `all`, `marketing`; fixed per reason (15 §4.6; `restriction`: `marketing`) |
| `source` | text | no | — | none | CHECK `consent` (`applyConsent`), `erasure` (`erasePerson`), `mail_event` (chapter 17), `shopify` (`INVALID`), `member` (`restriction`). Section 18 |
| `expires_at` | timestamptz | yes | — | none | `soft_bounce_repeated`: 90 days after creation |
| `lifted_at` | timestamptz | yes | — | none | |
| `lifted_by` | uuid | yes | — | identifier | Member who lifted it; null for an automatic lift |
| `lift_reason` | text | yes | — | content | Member's reason (at most 500 characters, TRU-028), or `confirmed_doi` / `expired` for an automatic lift. Section 18 |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `email_hash`, `reason`) where `lifted_at` is null (a writer that meets an expired unlifted row lifts it with `expired` first); indexes (`shop_id`, `email_hash`) where `lifted_at` is null; (`shop_id`, `lifted_at`) where `lifted_at` is not null; checks: `reason = 'complaint'` implies `lifted_at` is null (TRU-027); `lifted_at` not null implies `lift_reason` not null.

### `jurisdiction_policies`
One reviewed version of the legal rules for a policy country (15 §4.7), read by gates, captures and requests of every shop. Owner: [`15-trust.md`](./15-trust.md). Platform table (the same rules apply to every shop and only operators write them; allow-list of 01 §9.1). Retention class: `fixed: never deleted`. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | none | |
| `country` | text | no | — | none | ISO 3166-1 alpha-2, or `EU` for the template copied for a new country; CHECK `country ~ '^[A-Z]{2}$'` |
| `version` | integer | no | — | none | |
| `status` | text | no | `'draft'` | none | CHECK `draft`, `active`, `inactive`, `superseded`; a country is served only while an `active` row exists (TRU-022). `draft` and `superseded`: section 18 |
| `rules` | jsonb | no | — | none | Zod schema in `packages/core/trust`: `{ "doi_required": boolean, "accepted_evidence": ["doi_proven" or "single" or "unknown"], "soft_opt_in_allowed": boolean, "optout_register": string or null, "personalisation_basis": "consent" or "legitimate_interest", "service_mail_basis": "marketing" or "transactional", "dpia_for_profiles": boolean, "languages": [ISO 639-1], "request_deadline_days": integer }` |
| `legal_refs` | text[] | no | `'{}'` | none | Citations of the legal sources (TRU-023) |
| `lawyer_ref` | text | yes | — | none | Reference of a lawyer's answer this version records |
| `reason` | text | no | — | none | Why the version was made (TRU-023). Section 18 |
| `created_by` | uuid | no | — | identifier | `auth.users.id` of the operator admin. Section 18 |
| `reviewed_by` | uuid | yes | — | identifier | `auth.users.id` of the reviewer; must differ from `created_by` |
| `reviewed_at` | timestamptz | yes | — | none | Required before `active` or `inactive` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`id`); unique (`country`, `version`); unique (`country`) where `status = 'active'`; foreign keys (`created_by` -> `auth.users.id`, on delete restrict; `reviewed_by` -> `auth.users.id`, on delete restrict); checks: `status` in (`active`, `inactive`) implies `reviewed_by` and `reviewed_at` not null; `reviewed_by` <> `created_by`. Seeded with DE and AT `active`, CH and `EU` `inactive` (TRU-024).

### `dsr_requests`
One data-subject request from Shopify, the `/d` page or a member, with deadline, identity check and outcome (TRU-040). Owner: [`15-trust.md`](./15-trust.md). Tenant table. Retention class: `dsr` (36 months after `closed_at`). On erasure of a person: anonymise columns `customer_id` (set null); the row stays with `email_hash` and `shopify_customer_id` as proof of fulfilment (15 §4.11). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | Ref of the `/d/` link that delivers the export (21 §4.7) |
| `kind` | text | no | — | none | CHECK `access`, `erasure`, `rectification`, `restriction`, `objection_marketing`, `objection_profiling`; `restriction` (Art. 18) suppresses marketing, holds profiling, keeps the data and excludes it from every model input until lifted |
| `source` | text | no | — | none | CHECK `shopify`, `page`, `member` |
| `customer_id` | uuid | yes | — | identifier | Null when no person matched, and after erasure. Merge: `repoint` |
| `email_hash` | bytea | yes | — | identifier | |
| `shopify_customer_id` | bigint | yes | — | identifier | From Shopify's payload |
| `received_at` | timestamptz | no | `now()` | none | |
| `due_at` | timestamptz | no | — | none | The earlier of `received_at` + the policy's `request_deadline_days` (30) and the same date one calendar month later, end of day Europe/Berlin (TRU-040) |
| `status` | text | no | `'open'` | none | CHECK `open`, `waiting`, `done`, `rejected`, `failed` |
| `identity_check` | text | no | — | none | CHECK `shopify`, `mailed_link`, `member_confirmed` (15 §4.10). Section 18 |
| `export_id` | uuid | yes | — | none | The person export of an access request |
| `note` | text | yes | — | content | Member's note, at most 2,000 characters |
| `closed_at` | timestamptz | yes | — | none | Anchor of the class `dsr` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); foreign keys (`shop_id`, `customer_id`) -> `customers`, on delete set null (`customer_id`); (`shop_id`, `export_id`) -> `exports`, on delete set null (`export_id`); indexes (`shop_id`, `status`, `due_at`); (`shop_id`, `email_hash`); checks: `status` in (`done`, `rejected`, `failed`) exactly when `closed_at` is not null.

### `erasure_tombstones`
The hashed trace of an erased person that stops every sync and import from re-creating them (TRU-050). Owner: [`15-trust.md`](./15-trust.md). Tenant table. Retention class: `fixed: 30 days after Shopify confirmed the erasure, else until purge`. On erasure of a person: keep hashed (this row is written by the erasure; none for trigger `retention`, section 17 R46). Phase: [P1] (CUS-054 reads it; forwarding to Shopify [P3]).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `email_hashes` | bytea[] | no | `'{}'` | identifier | Every address hash of the person (section 17, R36) |
| `key_id` | text | no | — | none | Key id of the hashes |
| `shopify_customer_id` | bigint | yes | — | identifier | |
| `erased_at` | timestamptz | no | — | none | The resolver blocks every act not newer than it |
| `trigger` | text | no | — | none | CHECK `shopify`, `page`, `member`, `operator` (the internal shop's `site_requests`). Section 18 |
| `shopify_state` | text | no | `'not_requested'` | none | CHECK `not_requested`, `requested`, `confirmed` (TRU-051) [P3]; `confirmed` is set by the `customers/redact` or `customers/delete` that follows a forwarded erasure (15 §4.11) |
| `shopify_confirmed_at` | timestamptz | yes | — | none | Set with `confirmed`; anchor of the 30-day retention [P3] |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `shopify_customer_id`) where not null; index GIN (`email_hashes`) (section 17, R47); checks: `email_hashes` not empty or `shopify_customer_id` not null.

### `retention_policies`
A shop's window for one merchant-settable retention class, with the previous window until a shortening takes effect (TRU-054). Owner: [`15-trust.md`](./15-trust.md). Tenant table. Retention class: `fixed: until purge`. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | No row means the class default |
| `class` | text | no | — | none | CHECK `conversation`, `contact`, `consent_evidence`, `outreach_work`, `outreach_history` (the classes with a merchant range, 15 §4.12) |
| `window_days` | integer | no | — | none | 0 disables deletion; otherwise within the class range in days (months × 365 / 12, rounded up; section 17, R45); parsed only by the tested core (TRU-053) |
| `previous_days` | integer | yes | — | none | Window in force until `effective_from` |
| `effective_from` | timestamptz | no | — | none | The change time, or 7 days later for a shortened window |
| `updated_by` | uuid | no | — | identifier | Member |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `class`); checks: `window_days` ≥ 0; `previous_days` ≥ 0.

### `retention_runs`
One nightly retention run of a shop with deletions per class and table (TRU-055). Owner: [`15-trust.md`](./15-trust.md). Tenant table. Retention class: `fixed: 24 months`. On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `started_at` | timestamptz | no | `now()` | none | |
| `finished_at` | timestamptz | yes | — | none | |
| `outcome` | text | no | `'running'` | none | CHECK `running`, `ok`, `partial`, `failed`. Section 18 |
| `counts` | jsonb | no | `'{}'` | none | `{ "<class>": { "<table>": deleted rows } }` |
| `errors` | jsonb | no | `'[]'` | none | `[{ "class", "table", "code", "message" }]`; messages carry no personal data |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); index (`shop_id`, `started_at` desc).

### `exports`
One export file: the full shop export, a person's export, or consent evidence per person (PDF) or per shop (ZIP) (PRD-043). Owner: [`15-trust.md`](./15-trust.md). Tenant table. Retention class: `dsr` for the rows; the file 7 days after `ready`. On erasure of a person: anonymise columns `subject_id`, `storage_path` (set null, `status` `expired`); the file is deleted after commit. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `kind` | text | no | — | none | CHECK `shop`, `person`, `evidence_person`, `evidence_shop` |
| `subject_id` | uuid | yes | — | identifier | `customers.id` for `person` and `evidence_person`; null otherwise. Merge: `repoint` (every export stays in the history of the surviving person; `keep_or_drop` would drop rows of a history table) |
| `status` | text | no | `'building'` | none | CHECK `building`, `ready`, `failed`, `expired`. Section 18 |
| `storage_path` | text | yes | — | none | Object key under `shops/<shop_id>/exports/`; the object is encrypted with the shop's data key (SEC-009) |
| `bytes` | bigint | yes | — | none | |
| `sha256` | bytea | yes | — | none | |
| `expires_at` | timestamptz | yes | — | none | 7 days after `ready`; renewable for `shop` (AUT-041) |
| `downloads` | integer | no | `0` | none | CHECK 0–3; the link stops after 3 (section 17, R37) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); indexes (`shop_id`, `kind`, `created_at` desc); (`shop_id`, `subject_id`) where not null; (`status`, `expires_at`) for the file sweep (platform job); checks: `kind` in (`person`, `evidence_person`) implies `subject_id` not null at creation.

### `processing_agreements`
The processing agreement a shop accepted, per version, with its pooling clause and objection (TRU-062, TRU-063, TRU-071). Owner: [`15-trust.md`](./15-trust.md). Tenant table. Retention class: `fixed: until purge`. On erasure of a person: not personal (the accepting staff user is in `attestations`). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `version` | text | no | — | none | Agreement version of `packages/contracts` docs (31 §4.13) |
| `language` | text | no | — | none | `de` or `en` |
| `subprocessor_version` | text | no | — | none | Version of the sub-processor list it covers |
| `pooling_clause` | boolean | no | `false` | none | Opt-in of [`18-proof.md`](./18-proof.md) pooling |
| `attestation_id` | uuid | no | — | none | The `processing_agreement` attestation |
| `document_path` | text | no | — | none | Rendered PDF under `shops/<shop_id>/legal/` |
| `accepted_at` | timestamptz | no | — | none | |
| `objected_at` | timestamptz | yes | — | none | Objection to an announced version or sub-processor change, set on the current row by `object` and cleared by `withdraw_objection` (TRU-063, TRU-071) |
| `objection_note` | text | yes | — | content | The objecting member's optional note, at most 1,000 characters; cleared with `objected_at` |
| `superseded_at` | timestamptz | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `version`, `language`); foreign keys (`shop_id`, `attestation_id`) -> `attestations`, on delete restrict; index (`shop_id`) where `superseded_at` is null.

### `trust_journal`
Outbox of every erasure, withdrawal, objection and suppression, exported every minute to object storage and replayed after a restore (15 §4.13). Owner: [`15-trust.md`](./15-trust.md). Tenant table. Retention class: `fixed: until exported` (the exported objects are kept for the backup horizon plus 30 days). On erasure of a person: keep hashed (the erasure writes one row; ids and hashes only). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | Order of replay |
| `kind` | text | no | — | none | CHECK `erasure`, `withdrawal`, `objection`, `suppression` |
| `subject` | jsonb | no | — | identifier | `{ "customer_id"?, "email_hashes"?: [hex], "key_id"?, "shopify_customer_id"?, "state"?, "reason"?, "scope"?, "trigger"?, "objection_kind"?: "marketing" or "profiling" }`; ids, hashes, states only, no addresses |
| `occurred_at` | timestamptz | no | — | none | Original time, kept on replay |
| `created_at` | timestamptz | no | `now()` | none | Insert-only |

Keys and indexes: primary key (`shop_id`, `id`); index (`id`) for the platform export job `trust.journal.export` (`db.asPlatform('trust.journal.export')`).

## 14. Outreach

`message_events` and `links` belong to this area's registry; chapter 17 defines and writes them, and `outbound_messages` carries columns of both chapters. Outreach also adds the column `shops.holdout_salt bytea not null` (32 random bytes at installation; key of the control-share draw) to the `shops` table of section 3. Gate refusal codes, used below, are those of [`15-trust.md`](./15-trust.md) 4.5: `master_approval_missing`, `country_not_served`, `consent_withdrawn`, `consent_missing`, `doi_proof_missing`, `suppressed`, `objection`, `frequency_cap`, `allowance_reached`, `gate_error`.

### `plays`
One released, immutable version of a play definition (16 §4.1). Owner: [`16-outreach.md`](./16-outreach.md). Platform table (one library for every shop, released with the code; allow-list of 01 §9.1). Retention class: `fixed: kept`. On erasure of a person: not personal. Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | none | |
| `key` | text | no | — | none | `consultation_followup`, `accessory_gap`, `second_purchase`, `consumable_due`, `high_value_quiet`, `setup_help`, `back_in_stock`, `welcome` (16 §4.2); pack plays [P4] |
| `version` | integer | no | — | none | |
| `kind` | text | no | — | none | CHECK `marketing`, `service` |
| `phase` | smallint | no | — | none | CHECK 1–4; a play of a later phase answers `play_not_available` |
| `state` | text | no | `'released'` | none | CHECK `released`, `retired` |
| `definition` | jsonb | no | — | none | `PlayDefinition` of `packages/contracts` (16 §4.1): `key`, `version`, `kind`, `phase`, `channel`, `signal` (`rule`, `triggers`, `episode`, `params`), `audience`, `content` (`brief`, `products`, `cta`, `length`), `offer`, `control_share`, `guardrails` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | Only `state` changes; `definition` is immutable |

Keys and indexes: primary key (`key`, `version`); unique (`id`); unique (`key`) where `state = 'released'` (one released version per key).

### `shop_plays`
A shop's choices for one play: on or off, parameters, offer, control share, brief note, assignee and autopilot policy. Owner: [`16-outreach.md`](./16-outreach.md). Tenant table. Retention class: `fixed: until purge` (life of the shop). On erasure of a person: not personal. Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `play_key` | text | no | — | none | A `plays.key` |
| `state` | text | no | `'off'` | none | CHECK `off`, `on`; `on` only after the preconditions of 16 §4.3 |
| `params` | jsonb | no | `'{}'` | none | `{ "<param name>": number }` within the definition's `min`–`max` |
| `offer` | jsonb | yes | — | none | `{ "percent": 0–50, "valid_days": 3–30 }`; `percent` at most `outreach.offer.max_percent`; null for no offer; required for `welcome` |
| `control_share` | numeric(3,2) | yes | — | none | 0–0.5 in steps of 0.05; null uses the definition's default; 0 for `service` |
| `brief_note` | text | yes | — | content | Shop's addition to the brief, at most 1,000 characters |
| `default_assignee` | uuid | yes | — | identifier | Membership |
| `autopilot` | jsonb | no | `'{"enabled": false}'` | none | `{ "enabled", "sample_share", "delay_minutes", "max_per_day", "version" }` (16 §4.16) [P4] |
| `changed_by` | uuid | yes | — | identifier | Membership |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `play_key`); unique (`shop_id`, `id`).

### `signals`
One detected play run for one customer and episode, with its outcome ladder (02 §4.6) and the evidence of every threshold (OUT-008). Owner: [`16-outreach.md`](./16-outreach.md). Tenant table. Retention class: `outreach_history` (24 months after creation). On erasure of a person: delete. Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `play_key` | text | no | — | none | |
| `play_version` | integer | no | — | none | |
| `customer_id` | uuid | no | — | identifier | Merge: `keep_or_drop` |
| `episode_key` | text | no | — | identifier | `order:<id>`, `order_product:<order>:<product>`, `conversation:<id>`, `conversation_product:<conversation>:<product>` or `consent:<consent event id>` (16 §4.2) |
| `outcome` | text | no | `'detected'` | behaviour | CHECK `detected`, `held_out`, `blocked`, `proposed`, `skipped`, `expired`, `sent`, `clicked`, `ordered`; moves only up the ladder of 02 §4.6 |
| `outcome_reason` | text | yes | — | behaviour | `gate:<code>` for `blocked`; `window_closed` (OUT-006); for `expired` the item's state and reason (`expired`, `resolved:<decision_reason>`, `blocked:gate:<code>`). Section 18 |
| `drawn_at` | timestamptz | yes | — | behaviour | Time of the control-share draw, for held-out and sent runs alike (intention to treat, 18) |
| `priority` | smallint | no | — | none | CHECK 0–100 |
| `evidence` | jsonb | no | — | behaviour | `{ "thresholds": [{ "name", "value", "source": "measured" or "pack_default" or "param", "base_n"? }], "facts": { "<fact>": value }, "product_ids"?: [uuid] }` |
| `window_ends_at` | timestamptz | yes | — | none | End of the play's window; the item's `expires_at` |
| `is_test` | boolean | no | `false` | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `play_key`, `customer_id`, `episode_key`) (a repeated run inserts nothing, OUT-004); foreign keys (`shop_id`, `customer_id`) -> `customers`, on delete cascade; indexes (`shop_id`, `outcome`, `priority` desc) where `outcome = 'detected'`; (`shop_id`, `customer_id`).

### `desk_items`
One mail awaiting a member's decision: a proposed play run, a composed manual mail, a campaign recipient, or [P4] a reply (16 §4.4). Owner: [`16-outreach.md`](./16-outreach.md). Tenant table. Retention class: `outreach_work` (12 months after the final state). On erasure of a person: delete. Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `kind` | text | no | — | none | CHECK `play_mail` [P2], `manual_mail` [P2], `campaign_mail` [P3], `reply` [P4] |
| `state` | text | no | `'open'` | none | CHECK `open`, `snoozed`, `scheduled`, `skipped`, `sent`, `expired`, `resolved`, `blocked`; transitions of 16 §4.4 only (OUT-010) |
| `customer_id` | uuid | no | — | identifier | Merge: `repoint`; where both persons hold an open play or campaign item (OUT-007), the merged person's item is first resolved with `merged` |
| `signal_id` | uuid | yes | — | none | Set for `play_mail` |
| `campaign_recipient_id` | uuid | yes | — | none | Set for `campaign_mail` |
| `priority` | smallint | no | — | none | CHECK 0–100 |
| `reason_key` | text | no | — | none | Catalog key of the reason template (OUT-012) |
| `evidence` | jsonb | no | `'{}'` | behaviour | The signal's `evidence` for `play_mail`; `{}` otherwise |
| `expires_at` | timestamptz | yes | — | none | |
| `snoozed_until` | timestamptz | yes | — | none | 1–30 days ahead |
| `assignee_membership_id` | uuid | yes | — | identifier | |
| `locked_by` | uuid | yes | — | identifier | Membership holding the review lock (OUT-013) |
| `locked_until` | timestamptz | yes | — | none | 2 minutes, renewed while open |
| `current_draft_id` | uuid | yes | — | none | |
| `regenerations` | smallint | no | `0` | none | CHECK 0–5 (OUT-018) |
| `returned_reason` | text | yes | — | none | CHECK `changed_after_approval`, `check:<key>`, `gate:<code>`, `mail:<code>`, `offer_not_created`, `campaign_ended`, `plan_changed` (section 17, R48) |
| `decision_reason` | text | yes | — | none | CHECK `not_fitting`, `already_handled`, `wrong_time`, `other` (skip); `ordered`, `product_unavailable`, `play_off`, `campaign_ended`, `no_products`, `merged` (resolve); `gate:<code>` (block). Section 18 |
| `decided_by` | uuid | yes | — | identifier | Membership; null for sweep and system decisions |
| `decided_at` | timestamptz | yes | — | none | Set at every final state; anchor of `outreach_work` |
| `is_test` | boolean | no | `false` | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `signal_id`) where not null; unique (`shop_id`, `campaign_recipient_id`) where not null; unique (`shop_id`, `customer_id`) where `kind` in (`play_mail`, `campaign_mail`) and `state` in (`open`, `snoozed`, `scheduled`) (OUT-007; section 18); foreign keys (`shop_id`, `customer_id`) -> `customers`, on delete cascade; (`shop_id`, `signal_id`) -> `signals`, on delete set null (`signal_id`); (`shop_id`, `campaign_recipient_id`) -> `campaign_recipients`, on delete set null (`campaign_recipient_id`); (`shop_id`, `current_draft_id`) -> `drafts`, on delete set null (`current_draft_id`), deferrable; indexes (`shop_id`, `state`, `priority`); (`shop_id`, `state`, `expires_at`); (`shop_id`, `state`, `snoozed_until`) for `outreach.desk.sweep`; checks: `kind = 'play_mail'` implies `signal_id` not null at creation; `kind = 'campaign_mail'` implies `campaign_recipient_id` not null at creation.

### `drafts`
One generated and edited version line of a Desk item's mail text, with products, offer, checks and the model provenance (OUT-020). Owner: [`16-outreach.md`](./16-outreach.md). Tenant table. Retention class: `outreach_work` (with the item). On erasure of a person: delete (with the item). Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `desk_item_id` | uuid | no | — | none | |
| `seq` | smallint | no | — | none | Generation number within the item (1 + regenerations) |
| `version` | integer | no | `1` | none | Raised by every edit and fix; an approval names it (OUT-025) |
| `state` | text | no | `'queued'` | none | CHECK `queued`, `generating`, `ready`, `failed` |
| `language` | text | no | — | none | ISO 639-1 |
| `content` | jsonb | yes | — | content | Current text: `{ "subject": ≤ 90, "preheader": ≤ 110, "paragraphs": [1–5 strings], "button_label"? }`, at most 2,500 characters together |
| `generated_content` | jsonb | yes | — | content | The writer's answer as received, same shape |
| `staff_note` | text | yes | — | content | Composer note or regeneration hint, at most 1,000 characters |
| `product_refs` | jsonb | no | `'[]'` | none | `[{ "product_id", "variant_id"?, "position", "strategy" }]`, at most 3 |
| `offer` | jsonb | yes | — | none | `{ "percent", "valid_days"?, "ends_at"? }`; null when removed or not allowed |
| `checks` | jsonb | no | `'[]'` | none | `[{ "key", "result": "ok" or "hint" or "blocked", "message_key", "values", "fix"? }]` (OUT-022) |
| `checked_at` | timestamptz | yes | — | none | Recomputed when older than 15 minutes (OUT-023) |
| `ai_call_id` | uuid | yes | — | none | |
| `prompt_version` | text | yes | — | none | |
| `brain_version_id` | uuid | yes | — | none | |
| `inputs_hash` | bytea | yes | — | none | SHA-256 of the writer input |
| `edited_by` | uuid | yes | — | identifier | Membership of the last edit |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `desk_item_id`, `seq`); foreign keys (`shop_id`, `desk_item_id`) -> `desk_items`, on delete cascade; (`shop_id`, `ai_call_id`) -> `ai_calls`, on delete set null (`ai_call_id`); (`shop_id`, `brain_version_id`) -> `brain_versions`, on delete set null (`brain_version_id`); checks: `state = 'ready'` implies `content` not null.

### `approvals`
One decision that releases a draft version for sending, manually or [P4] by autopilot, with its fingerprint and review time (OUT-029). Owner: [`16-outreach.md`](./16-outreach.md). Tenant table. Retention class: `outreach_work` (with the message). On erasure of a person: delete (with the item). Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `desk_item_id` | uuid | no | — | none | |
| `draft_id` | uuid | no | — | none | |
| `draft_version` | integer | no | — | none | The version the member saw |
| `mode` | text | no | `'manual'` | none | CHECK `manual`, `autopilot` [P4] |
| `approved_by` | uuid | yes | — | identifier | Membership; null for `autopilot` |
| `policy_version` | integer | yes | — | none | Autopilot policy version; set for `autopilot` |
| `fingerprint` | bytea | no | — | none | SHA-256 over the content hash and the identity's address, display name and reply address (16 §4.9) |
| `checks` | jsonb | no | — | none | Snapshot of the draft's checks at approval |
| `edited` | boolean | no | — | none | The draft was changed by hand |
| `review_ms` | integer | yes | — | behaviour | CHECK 0–1,800,000 (16 §4.8) |
| `state` | text | no | `'active'` | none | CHECK `active`, `withdrawn`, `used`, `returned` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); foreign keys (`shop_id`, `desk_item_id`) -> `desk_items`, on delete cascade; (`shop_id`, `draft_id`) -> `drafts`, on delete cascade; index (`shop_id`, `desk_item_id`); checks: `mode = 'manual'` exactly when `approved_by` is not null.

### `campaigns`
A one-off personal mailing to a fixed audience with brief, offer, control share and schedule (16 §4.12). Owner: [`16-outreach.md`](./16-outreach.md). Tenant table. Retention class: `fixed: until the merchant deletes it, else until purge`. On erasure of a person: not personal (a `customer_ids` test group in `audience` loses the person's id). Phase: [P3].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `name` | text | no | — | none | |
| `slug` | text | no | — | none | `[a-z0-9-]{1,40}`; `audience:<slug>` for an exported audience |
| `state` | text | no | `'draft'` | none | CHECK `draft`, `running`, `paused`, `ended` |
| `audience` | jsonb | no | — | identifier | Audience specification of 16 §4.12, versioned: `{ "version", "lifecycle_stage"?, "value_tier"?, "locale"?, "country"?, "orders_count"?, "days_since_last_order"?, "total_spent_minor"?, "bought_any"?, "bought_none"?, "bought_collection_any"?, "need_any"?, "advised"?, "tags_any"?, "tags_none"?, "not_mailed_within_days"?, "clicked_within_days"?, "received_campaign"?, "exclude_campaigns"?, "customer_ids"? }` (identifier only through `customer_ids`) |
| `brief` | text | no | — | content | At most 4,000 characters |
| `offer` | jsonb | yes | — | none | `{ "percent", "valid_days"?, "ends_at"? }` |
| `control_share` | numeric(3,2) | no | `0.20` | none | 0–0.5 in steps of 0.05 |
| `button` | jsonb | no | — | none | `{ "cta": "advisor" or "product" or "shop" or "none", "label"?: { "<locale>": string } }`. Section 18 |
| `sender_identity_id` | uuid | yes | — | none | Null uses the default identity |
| `starts_at` | timestamptz | yes | — | none | |
| `ends_at` | timestamptz | yes | — | none | |
| `daily_draft_limit` | integer | no | `50` | none | CHECK 1–500 |
| `export_audience` | boolean | no | `false` | none | Push as `audience:<slug>` [P3] |
| `ended_at` | timestamptz | yes | — | none | Section 18 |
| `end_kind` | text | yes | — | none | CHECK `manual`, `ends_at`; only `ends_at` may resume, within 14 days. Section 18 |
| `resumed_at` | timestamptz | yes | — | none | The one resume after an end at `ends_at`. Section 18 |
| `created_by` | uuid | no | — | identifier | Membership |
| `started_by` | uuid | yes | — | identifier | Membership |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `slug`); foreign keys (`shop_id`, `sender_identity_id`) -> `sender_identities`, on delete restrict; index (`shop_id`, `state`); checks: `state = 'ended'` exactly when `ended_at` and `end_kind` are not null.

### `campaign_recipients`
One customer materialised into a campaign at its start, with draw, exclusion and Desk item (OUT-058). Owner: [`16-outreach.md`](./16-outreach.md). Tenant table. Retention class: `outreach_work` (12 months after the campaign's end). On erasure of a person: delete. Phase: [P3].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `campaign_id` | uuid | no | — | none | |
| `customer_id` | uuid | no | — | identifier | Merge: `keep_or_drop` |
| `state` | text | no | `'pending'` | behaviour | CHECK `pending`, `held_out`, `excluded`, `proposed`, `sent`, `skipped`, `expired` |
| `excluded_reason` | text | yes | — | none | A gate refusal code (section 14 intro); set with `excluded` |
| `desk_item_id` | uuid | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `campaign_id`, `customer_id`); foreign keys (`shop_id`, `campaign_id`) -> `campaigns`, on delete cascade; (`shop_id`, `customer_id`) -> `customers`, on delete cascade; (`shop_id`, `desk_item_id`) -> `desk_items`, on delete set null (`desk_item_id`); index (`shop_id`, `campaign_id`, `state`); checks: `state = 'excluded'` exactly when `excluded_reason` is not null.

### `outbound_messages`
Every mail a shop sends: one row per message and recipient, from insertion (`queued`) to the provider's final event, for marketing and transactional streams alike (17 §4.5). Owner: [`16-outreach.md`](./16-outreach.md) (delivery columns: [`17-messaging.md`](./17-messaging.md)). Tenant table. Retention class: `outreach_work` (12 months after `accepted_at`, or after the final state); rows with `template_key = 'doi_confirm'`: `consent_evidence`. On erasure of a person: delete (rows with the person's `customer_id` or one of their `email_hash` values). Phase: [P1] (outreach columns [P2]).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | Echoed to the provider; idempotency key `msg_<id>` (MSG-035); ref of `/u/` and `/d/` links |
| `stream` | text | no | — | none | CHECK `transactional`, `marketing` |
| `kind` | text | no | — | none | Gate kind: CHECK `marketing`, `service`, `transactional`. Section 18 |
| `source` | text | yes | — | none | CHECK `play`, `campaign`, `manual`; null for a transactional mail |
| `template_key` | text | yes | — | none | Transactional key of 17 §4.8: CHECK `doi_confirm`, `conversation_summary`, `handover_team`, `digest_weekly`, `digest_desk`, `staff_notice`, `data_request_notice`, `export_ready`, `invitation`, `reply_address_confirm`, `dns_handoff`, `test_mail`, `onboarding_welcome`, `onboarding_draft_ready`, `onboarding_reminder`, `onboarding_live`, `support_received`, `support_forward`, `incident_notice`, `security_incident_notice`, `incident_person_notice`, `switching_notice`, `site_request_ack`, `site_request_team`; null for a mail built from a draft |
| `delivery_class` | text | no | — | none | CHECK `critical`, `standard`, `digest`, `marketing` (`marketing`: section 18) |
| `is_test` | boolean | no | `false` | none | MSG-044 |
| `desk_item_id` | uuid | yes | — | none | |
| `approval_id` | uuid | yes | — | none | One message per approval (OUT-035) |
| `customer_id` | uuid | yes | — | identifier | The person the mail is to, or about (the shopper of a `handover_team` mail). Section 18. Merge: `repoint` |
| `play_key` | text | yes | — | none | |
| `campaign_id` | uuid | yes | — | none | |
| `signal_id` | uuid | yes | — | none | |
| `discount_code_id` | uuid | yes | — | none | |
| `ai_generated` | boolean | no | `false` | none | Sets the marker header `X-AI-Generated` (41 §4.13) and the `ai_mails` meter |
| `product_ids` | uuid[] | no | `'{}'` | behaviour | Products of the `products` and `offer` blocks (MSG-031, read by 18). Section 18 |
| `recipient` | bytea | yes | — | contact | Encrypted address (section 17, R40); written at insert, or by the send job for marketing (OUT-037) |
| `email_hash` | bytea | yes | — | identifier | Hash of `recipient` |
| `mailbox_group` | text | yes | — | none | CHECK `gmail`, `microsoft`, `yahoo_aol`, `gmx_webde`, `t_online`, `apple`, `other` |
| `sender_identity_id` | uuid | yes | — | none | Marketing only |
| `link_host_id` | uuid | yes | — | none | |
| `document` | jsonb | no | — | content | The mail document: `{ "version", "design_key", "locale", "blocks": [{ "type": "header" or "greeting" or "prose" or "products" or "offer" or "button" or "advisor_link" or "transcript" or "facts" or "signature" or "legal_footer", ...block fields }] }` (17 §4.7) |
| `content_hash` | bytea | no | — | none | SHA-256 of the document with send-time values blanked |
| `subject` | text | yes | — | content | Set at render |
| `html` | text | yes | — | content | Stored on acceptance; never for a secret template |
| `text` | text | yes | — | content | As `html` |
| `link_token_hashes` | bytea[] | no | `'{}'` | identifier | SHA-256 of each link token the mail carried; the stored `html` and `text` show `[entfernt]` in its place (17 §8) |
| `bytes` | integer | yes | — | none | Size of the HTML part |
| `status` | text | no | `'queued'` | behaviour | CHECK `queued`, `sending`, `accepted`, `delivered`, `bounced`, `refused`, `failed`, `uncertain`, `cancelled`; ladder of 17 §4.10 |
| `refusal_code` | text | yes | — | none | Set with `refused`, `failed` or `cancelled`: a refusal code of 17 §6 (`needs_own_domain`, `sending_domain_not_ready`, `sender_identity_invalid`, `recipient_suppressed`, `gate_stale`, `mail_content_changed`, `mail_footer_incomplete`, `mail_header_missing`, `mail_too_large`, `mail_lint_failed`, `link_target_not_allowed`); `provider_rejected:<reason>` (`recipient_invalid`, `recipient_blocked`, `sender`, `content`, `quota`, `auth`), `provider_suppressed`, `provider_failed`; for `cancelled` `gate:<code>`, `withdrawn`, `shop_offboarded`, `plan_changed`. Section 18 |
| `attempt` | smallint | no | `0` | none | At most 30 retries (17 §4.5) |
| `claimed_at` | timestamptz | yes | — | none | |
| `not_before` | timestamptz | yes | — | none | |
| `gate_checked_at` | timestamptz | yes | — | none | Older than 60 seconds refuses `gate_stale` (MSG-039) |
| `provider` | text | yes | — | none | CHECK `scaleway`, `lettermint`, `ahasend`, `fake` |
| `provider_message_id` | text | yes | — | none | |
| `accepted_at` | timestamptz | yes | — | behaviour | |
| `delivered_at` | timestamptz | yes | — | behaviour | |
| `first_deferred_at` | timestamptz | yes | — | behaviour | |
| `bounced_at` | timestamptz | yes | — | behaviour | |
| `bounce_class` | text | yes | — | behaviour | CHECK `hard`, `soft`, `policy` |
| `complained_at` | timestamptz | yes | — | behaviour | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`id`) (platform match of an echoed message id, `db.asPlatform('mail.event_match')`); unique (`provider`, `provider_message_id`) where not null (same lookup; section 17, R42); unique (`shop_id`, `approval_id`) where not null; foreign keys (`shop_id`, `customer_id`) -> `customers`, on delete set null (`customer_id`); (`shop_id`, `desk_item_id`) -> `desk_items`, on delete set null (`desk_item_id`); (`shop_id`, `approval_id`) -> `approvals`, on delete set null (`approval_id`); (`shop_id`, `campaign_id`) -> `campaigns`, on delete set null (`campaign_id`); (`shop_id`, `signal_id`) -> `signals`, on delete set null (`signal_id`); (`shop_id`, `discount_code_id`) -> `discount_codes`, on delete set null (`discount_code_id`); (`shop_id`, `sender_identity_id`) -> `sender_identities`, on delete restrict; (`shop_id`, `link_host_id`) -> `link_hosts`, on delete restrict; indexes (`shop_id`, `customer_id`, `accepted_at`) (frequency count, OUT-041); (`shop_id`, `status`, `not_before`); (`shop_id`, `email_hash`); (`status`, `claimed_at`) where `status = 'sending'` (reconcile, platform job); checks: `stream = 'marketing'` implies `kind` <> `transactional` and `sender_identity_id` not null at claim; `status` in (`refused`, `failed`, `cancelled`) implies `refusal_code` not null.

### `message_events`
One normalised provider event of a message (17 §4.10). Owner: [`17-messaging.md`](./17-messaging.md) (registry: Outreach). Tenant table. Retention class: `outreach_work` (with its message). On erasure of a person: delete (with the message). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `outbound_message_id` | uuid | no | — | none | Matched by echoed message id, else provider message id, never by address |
| `type` | text | no | — | behaviour | CHECK `accepted`, `delivered`, `deferred`, `bounced`, `complained`, `unsubscribed`, `suppressed`, `failed` |
| `bounce_class` | text | yes | — | behaviour | CHECK `hard`, `soft`, `policy`; set for `bounced` |
| `smtp_status` | text | yes | — | none | |
| `provider` | text | no | — | none | CHECK `scaleway`, `lettermint`, `ahasend`, `fake` |
| `provider_event_id` | text | no | — | none | |
| `occurred_at` | timestamptz | no | — | behaviour | |
| `created_at` | timestamptz | no | `now()` | none | Insert-only |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `provider`, `provider_event_id`); foreign keys (`shop_id`, `outbound_message_id`) -> `outbound_messages`, on delete cascade; index (`shop_id`, `outbound_message_id`, `occurred_at`); checks: `type = 'bounced'` exactly when `bounce_class` is not null.

### `discount_codes`
One personal, single-use discount code minted at send for one mail (16 §4.11). Owner: [`16-outreach.md`](./16-outreach.md). Tenant table. Retention class: `outreach_history` (24 months after `ends_at`). On erasure of a person: delete; an `active` code first gets the outbox target "absent" (`discount.code`, chapter 10). Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `code` | text | no | — | identifier | `<prefix>-<10 characters>` of a 32-letter alphabet without look-alikes |
| `customer_id` | uuid | no | — | identifier | Merge: `repoint` |
| `outbound_message_id` | uuid | no | — | none | One code per message (OUT-033) |
| `play_key` | text | yes | — | none | |
| `campaign_id` | uuid | yes | — | none | |
| `percent` | smallint | no | — | none | CHECK 1–50 |
| `product_ids` | uuid[] | no | `'{}'` | none | Scope: products shown with all variants |
| `variant_ids` | uuid[] | no | `'{}'` | none | Scope: pinned variants |
| `starts_at` | timestamptz | no | — | none | |
| `ends_at` | timestamptz | no | — | none | 23:59:59 shop time on day `valid_days` after the send, or the campaign's fixed end; never shortened after the send |
| `state` | text | no | `'creating'` | none | CHECK `creating`, `active`, `redeemed`, `expired`, `revoked` |
| `shopify_discount_id` | bigint | yes | — | none | Set when the `discount.code` outbox row is `done` |
| `offer_token_hash` | bytea | no | — | none | SHA-256 of the stored random token of `/o/<token>` (21 §4.7) |
| `offer_identity_hash` | bytea | yes | — | identifier | `welcome` only: keyed hash of the address without its `+tag` (OUT-051) |
| `redeemed_order_id` | uuid | yes | — | none | |
| `redeemed_at` | timestamptz | yes | — | behaviour | |
| `is_test` | boolean | no | `false` | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `code`); unique (`shop_id`, `outbound_message_id`); unique (`shop_id`, `offer_token_hash`); unique (`shop_id`, `offer_identity_hash`) where `play_key = 'welcome'`; foreign keys (`shop_id`, `customer_id`) -> `customers`, on delete cascade; (`shop_id`, `outbound_message_id`) -> `outbound_messages`, on delete cascade; (`shop_id`, `redeemed_order_id`) -> `orders`, on delete set null (`redeemed_order_id`); index (`shop_id`, `state`, `ends_at`); checks: exactly one of `play_key`, `campaign_id` is set, except for a manual mail where both are null; `state = 'redeemed'` exactly when `redeemed_at` is not null.

### `links`
One counted storefront link of a marketing mail, or a counter shared by all recipients of a play or campaign (MSG-030, MSG-031). Owner: [`17-messaging.md`](./17-messaging.md) (registry: Outreach). Tenant table. Retention class: `outreach_work` for a per-message row (with its message); a shared-counter row is not personal and `fixed: until purge`. On erasure of a person: delete (per-message rows, with the message). Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | Ref of the `/r/` signed link |
| `outbound_message_id` | uuid | yes | — | none | Null for a shared counter |
| `scope_key` | text | no | — | none | `play:<key>` or `campaign:<id>` |
| `position` | smallint | no | — | none | Order of the link in the document |
| `kind` | text | no | — | none | CHECK `product`, `cart`, `collection`, `advisor`, `shop`, `inline`. Section 18 |
| `target_url` | text | no | — | none | Stored target on an allowed host; tokens of 18 only at level `person` |
| `first_clicked_at` | timestamptz | yes | — | behaviour | Per-message rows only |
| `click_count` | integer | no | `0` | behaviour | Without `HEAD` and scanner requests (MSG-033) |
| `scanner_count` | integer | no | `0` | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `outbound_message_id`, `position`) where `outbound_message_id` is not null; unique (`shop_id`, `scope_key`, `target_url`) where `outbound_message_id` is null (section 18); foreign keys (`shop_id`, `outbound_message_id`) -> `outbound_messages`, on delete cascade.

### `holdout_assignments`
A customer's stored control-share draw for one play or campaign scope (OUT-053). Owner: [`16-outreach.md`](./16-outreach.md). Tenant table. Retention class: `outreach_history` (24 months after the scope's last run). On erasure of a person: delete. Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `scope` | text | no | — | none | `play:<key>` or `campaign:<id>` |
| `customer_id` | uuid | no | — | identifier | Merge: `keep_or_drop` |
| `bucket` | integer | no | — | behaviour | CHECK 0–9,999: first 4 bytes of HMAC-SHA-256 over scope and customer id with `shops.holdout_salt`, modulo 10,000 |
| `held_out` | boolean | no | — | behaviour | `bucket` < `share` × 10,000 |
| `share` | numeric(3,2) | no | — | none | Share at the draw; a changed share applies to new customers only |
| `created_at` | timestamptz | no | `now()` | none | Insert-only |

Keys and indexes: primary key (`shop_id`, `scope`, `customer_id`); unique (`shop_id`, `id`); foreign keys (`shop_id`, `customer_id`) -> `customers`, on delete cascade.

### `integration_connections`
A shop's connection to its own e-mail tool, with the envelope-encrypted key and the attestation naming the tool (16 §4.15). Owner: [`16-outreach.md`](./16-outreach.md). Tenant table. Retention class: `fixed: until disconnected`. On erasure of a person: not personal. Phase: [P3].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `provider` | text | no | — | none | CHECK `klaviyo` |
| `state` | text | no | `'connected'` | none | CHECK `connected`, `failing`, `disconnected`. Section 18 |
| `credentials_enc` | bytea | yes | — | none | The merchant's API key, envelope-encrypted with the shop's data key; nulled on disconnect |
| `key_id` | text | yes | — | none | Data-key id of the envelope |
| `attestation_id` | uuid | no | — | none | `email_tool_klaviyo` attestation |
| `connected_by` | uuid | no | — | identifier | Membership (owner or admin) |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `provider`); unique (`shop_id`, `id`); foreign keys (`shop_id`, `attestation_id`) -> `attestations`, on delete restrict.

### `integration_outbox`
A target-state row that pushes profile properties or an event to the merchant's e-mail tool, retried like the Shopify outbox (OUT-064). Owner: [`16-outreach.md`](./16-outreach.md). Tenant table. Retention class: `fixed: 90 days after done`. On erasure of a person: delete (every row naming the person; section 17, R50). Phase: [P3].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `provider` | text | no | — | none | CHECK `klaviyo` |
| `kind` | text | no | — | none | CHECK `profile`, `event`. Section 18 |
| `subject_key` | text | no | — | identifier | `customer:<customer id>` for `profile`; `event:<event id>` for `event` |
| `customer_id` | uuid | yes | — | identifier | The person; lets erasure and consent changes find the rows. Section 18. Merge: `repoint` |
| `target` | jsonb | no | — | behaviour | `profile`: `{ "properties": { "lifecycle_stage", "value_tier", "last_consultation_on", "need_keys", "next_reorder_on", "language" } }` or `{ "absent": true }` (consent lost, OUT-062); `event`: `{ "name": "consultation_finished" or "signal_detected" or "personal_mail_sent" or "offer_redeemed", "properties": ids and keys only }` (OUT-063) |
| `status` | text | no | `'pending'` | none | CHECK `pending`, `blocked`, `done`, `dead`, `cancelled` |
| `attempts` | integer | no | `0` | none | |
| `next_attempt_at` | timestamptz | yes | — | none | |
| `last_error_code` | text | yes | — | none | |
| `done_at` | timestamptz | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `provider`, `kind`, `subject_key`) where `status` in (`pending`, `blocked`); foreign keys (`shop_id`, `customer_id`) -> `customers`, on delete cascade; index (`shop_id`, `status`, `next_attempt_at`).

## 15. Messaging

`brand_tokens` belongs to the Configuration area (section 4). `outbound_messages`, `message_events` and `links` are in section 14. Global unique indexes below (`sending_domains.domain`, `sending_domains.dns_key`, `link_hosts.host`) hold across tenants by design: a domain or host can belong to one shop only, and lookups by host run through `db.asPlatform` with a reason.

### `sending_domains`
A shop's own sending subdomain with its DNS records, provider registration, authentication result, warm-up stage and cap (17 §4.3, §4.4). Owner: [`17-messaging.md`](./17-messaging.md). Tenant table. Retention class: `fixed: until purge` (a `removed` row stays, so its `dns_key` is never reused). On erasure of a person: not personal. Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | Idempotency key of the provider calls |
| `domain` | text | no | — | none | Full sending domain, `<label>.<registrable domain>`; never the registrable domain itself (MSG-008) |
| `label` | text | no | — | none | `[a-z0-9-]{2,20}`, not `www`, `mail`, `email`, `shop` |
| `dns_key` | text | no | — | none | 12 random base32 characters, the `<dk>` of the record targets |
| `mode` | text | no | — | none | CHECK `delegation`, `records` |
| `dns_host_key` | text | yes | — | none | Entry of `packages/mail/dns-hosts.json`; null when no host matched |
| `status` | text | no | `'pending_dns'` | none | CHECK `pending_dns`, `verifying`, `auth_check`, `ready`, `dns_failing`, `stalled`, `removed` |
| `records` | jsonb | no | `'[]'` | none | `[{ "name", "type", "expected", "found"?, "state": "missing" or "wrong" or "ok", "checked_at" }]` |
| `provider_refs` | jsonb | no | `'{}'` | none | `{ "<provider>": { "tenant_ref", "domain_ref", "verified": boolean } }` for both providers of the stream |
| `provider_credentials` | bytea | yes | — | none | Encrypted provider sub-account credentials (secret, not personal) |
| `auth_result` | jsonb | yes | — | none | Loopback check (MSG-011): `{ "dkim": "pass" or "fail", "d", "h": [header names], "spf", "dmarc", "body_intact": boolean, "checked_at" }` |
| `handoff_token_hash` | bytea | yes | — | none | SHA-256 of the random token of `/setup/dns/<token>`; looked up by `db.asPlatform('mail.setup_token')` (01 §6) |
| `handoff_expires_at` | timestamptz | yes | — | none | 30 days after the hand-off |
| `dmarc_policy` | text | no | `'none'` | none | CHECK `none`, `quarantine` |
| `warmup_stage` | smallint | no | `1` | none | CHECK 1–5 (17 §4.11) |
| `warmup_stage_since` | timestamptz | yes | — | none | |
| `daily_cap` | integer | no | `20` | none | |
| `failed_checks` | smallint | no | `0` | none | Consecutive failed daily checks; 3 pause the marketing stream (MSG-012) |
| `verified_at` | timestamptz | yes | — | none | Set on `ready` |
| `last_checked_at` | timestamptz | yes | — | none | |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`) where `status` <> `removed`; unique (`domain`) where `status` <> `removed`; unique (`dns_key`) (every row, so a key is never reused while the platform holds the row); unique (`handoff_token_hash`) where not null (platform lookup, 01 §6); index (`status`, `last_checked_at`) for `mail.domain.verify` (platform job).

### `sender_identities`
A display name, local part and confirmed reply address at the shop's sending domain (17 §4.6). Owner: [`17-messaging.md`](./17-messaging.md). Tenant table. Retention class: `fixed: until purge` (archived, never deleted). On erasure of a person: not personal (the reply address is the merchant's). Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `sending_domain_id` | uuid | no | — | none | |
| `local_part` | text | no | — | none | `[a-z0-9._-]{1,40}`; never `noreply` |
| `display_name` | text | no | — | none | Default: the shop name |
| `reply_to` | text | no | — | contact | The merchant's reply address (plain: staff and shop contact, 41 §4.2) |
| `reply_token_hash` | bytea | yes | — | none | SHA-256 of the random token of `/setup/reply/<token>`; cleared by the confirming `POST`; looked up by `db.asPlatform('mail.setup_token')` (01 §6) |
| `reply_expires_at` | timestamptz | yes | — | none | Creation of the token + 7 days; an expired token answers `link_invalid` |
| `reply_confirmed_at` | timestamptz | yes | — | none | Required before marketing use (MSG-017) |
| `is_default` | boolean | no | `false` | none | |
| `status` | text | no | `'pending'` | none | CHECK `pending`, `active`, `archived` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `local_part`) where `status = 'active'`; unique (`shop_id`) where `is_default` and `status = 'active'`; unique (`reply_token_hash`) where not null (platform lookup, 01 §6); foreign keys (`shop_id`, `sending_domain_id`) -> `sending_domains`, on delete restrict. At most 5 identities that are not `archived` per shop, enforced by the module under a lock of the shop row.

### `link_hosts`
A host that serves a shop's mail links and images: the platform host `<shop-slug>.{{link_domain}}` or the merchant's `link.<sending domain>` (17 §4.3). Owner: [`17-messaging.md`](./17-messaging.md). Tenant table. Retention class: `fixed: until purge` (a host that carried a mail answers while the shop exists). On erasure of a person: not personal. Phase: [P1] (`merchant` [P2]).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `host` | text | no | — | none | Lower-case host name |
| `kind` | text | no | — | none | CHECK `platform`, `merchant` |
| `status` | text | no | `'pending_dns'` | none | CHECK `pending_dns`, `pending_certificate`, `active`, `retired`; `GET /internal/tls/allow` answers `200` for a known row |
| `use_for_marketing` | boolean | no | `false` | none | True for the active `merchant` host |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`host`) (lookup `db.asPlatform('mail.link_host_lookup')`, cached 60 seconds); index (`shop_id`, `kind`, `status`).

### `mail_templates`
A shop's version of a template: design and text overrides per locale; without a row the platform default in code applies. Owner: [`17-messaging.md`](./17-messaging.md). Tenant table. Retention class: `fixed: until purge` (never deleted). On erasure of a person: not personal. Phase: [P3].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `template_key` | text | no | — | none | A transactional template key of 17 §4.8 (the CHECK list of `outbound_messages.template_key`) |
| `version` | integer | no | — | none | A save names the expected version, else `409 version_conflict` |
| `design_key` | text | no | `'classic'` | none | CHECK `classic`, `editorial` [P3]; a shipped key is final |
| `overrides` | jsonb | no | `'{}'` | none | `{ "<locale>": { "<text slot>": string } }`; text only, no HTML (MSG-018) |
| `status` | text | no | `'draft'` | none | CHECK `draft`, `active`, `archived` |
| `created_by` | uuid | no | — | identifier | Membership |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `template_key`, `version`); unique (`shop_id`, `template_key`) where `status = 'active'`.

### `mail_images`
An image a mail references, re-encoded without metadata and served at `/m/<key>` on the link host (17 §4.9). Owner: [`17-messaging.md`](./17-messaging.md). Tenant table. Retention class: `fixed: brand images until purge; product images 24 months after the last referencing mail` (`mail.image.sweep`, MSG-034). On erasure of a person: not personal. Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `key` | text | no | — | none | Content hash (hex SHA-256 of the stored bytes) |
| `class` | text | no | — | none | CHECK `brand`, `product` (`design` images are static files of the release) |
| `storage_path` | text | no | — | none | Under `shops/<shop_id>/mail/` |
| `width` | integer | no | — | none | CHECK ≤ 1,200 |
| `height` | integer | no | — | none | |
| `bytes` | integer | no | — | none | |
| `last_referenced_at` | timestamptz | no | `now()` | none | Raised by every mail that references the image |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `key`); index (`class`, `last_referenced_at`) for `mail.image.sweep` (platform job).

### `sending_pauses`
A pause of a shop's marketing stream or of one mailbox group, or a halved cap, with the counts that caused it or, for an operator's pause, the case reference (17 §4.11). Owner: [`17-messaging.md`](./17-messaging.md). Tenant table. Retention class: `fixed: 24 months`. On erasure of a person: not personal (counts only). Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `scope` | text | no | — | none | CHECK `shop`, `mailbox_group` |
| `mailbox_group` | text | yes | — | none | CHECK the groups of `outbound_messages.mailbox_group`; set exactly for scope `mailbox_group` |
| `reason` | text | no | — | none | Pause: `complaints`, `hard_bounces`, `policy_rejection`, `dns_failing`, `operator` (`impose_sending_pause`, MSG-052); halved cap for 7 days: `single_complaint`, `unsubscribes`, `deferrals`. Section 18 |
| `evidence` | jsonb | no | — | none | Counts only: `{ "window_days", "sent", "delivered", "complaints", "hard_bounces", "unsubscribes", "deferral_rate"?, "policy_rejections"? }`; for reason `operator` `{ "reference" }` instead: a `security_incidents` id or the provider's case reference |
| `cap_before` | integer | yes | — | none | Cap in force before; a lift resumes at half of it (MSG-052) |
| `started_at` | timestamptz | no | `now()` | none | |
| `ends_at` | timestamptz | yes | — | none | Set for a halved cap (7 days). Section 18 |
| `lifted_at` | timestamptz | yes | — | none | |
| `lifted_by` | text | yes | — | identifier | Pair with `lifted_by_kind` (section 1): `memberships.id` of a member with `mail.sending.manage`, or an operator's `auth.users.id`; null for an automatic lift |
| `lifted_by_kind` | text | yes | — | none | CHECK `member`, `operator`, `system`; a second pause within 30 days is lifted only by `operator`, a pause with reason `operator` only by an `operator_admin` (MSG-052). Section 18 |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); index (`shop_id`, `lifted_at`) where `lifted_at` is null; checks: `scope = 'mailbox_group'` exactly when `mailbox_group` is not null; `lifted_at` not null implies `lifted_by_kind` not null; `reason = 'operator'` implies `scope = 'shop'`.

### `platform_messages`
A mail without a shop: a sign-in link or an operator notice to an account or operator address (17 §4.8). Owner: [`17-messaging.md`](./17-messaging.md). Platform table (the recipient is an account or operator, not a shop's person; allow-list, section 17 R39). Retention class: `fixed: 30 days` after `created_at` (`platform.retention.run`). On erasure of a person: not personal for a shop (staff accounts follow [`21-auth.md`](./21-auth.md)). Phase: [P1].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `id` | uuid | no | `uuidv7()` | none | Idempotency key `msg_<id>` |
| `user_id` | uuid | yes | — | identifier | `auth.users.id`; null for an address without account |
| `template_key` | text | no | — | none | CHECK `signin_link`, `email_change` [P2], `staff_notice`, `incident_person_notice`. Section 18 |
| `delivery_class` | text | no | — | none | CHECK `critical`, `standard`, `digest` |
| `recipient` | text | no | — | contact | Plain (staff contact, 41 §4.2) |
| `email_hash` | bytea | no | — | identifier | |
| `document` | jsonb | no | — | content | Mail document as in `outbound_messages` |
| `content_hash` | bytea | no | — | none | |
| `subject` | text | yes | — | content | |
| `html` | text | yes | — | content | Never stored for a secret template (`signin_link`, `email_change`) |
| `text` | text | yes | — | content | As `html` |
| `bytes` | integer | yes | — | none | |
| `status` | text | no | `'queued'` | behaviour | CHECK as `outbound_messages.status` |
| `refusal_code` | text | yes | — | none | As `outbound_messages.refusal_code` |
| `attempt` | smallint | no | `0` | none | |
| `claimed_at` | timestamptz | yes | — | none | |
| `not_before` | timestamptz | yes | — | none | |
| `provider` | text | yes | — | none | CHECK `scaleway`, `lettermint`, `ahasend`, `fake` |
| `provider_message_id` | text | yes | — | none | |
| `accepted_at` | timestamptz | yes | — | behaviour | |
| `delivered_at` | timestamptz | yes | — | behaviour | |
| `first_deferred_at` | timestamptz | yes | — | behaviour | |
| `bounced_at` | timestamptz | yes | — | behaviour | |
| `bounce_class` | text | yes | — | behaviour | CHECK `hard`, `soft`, `policy` |
| `complained_at` | timestamptz | yes | — | behaviour | |
| `created_at` | timestamptz | no | `now()` | none | Anchor of the 30 days |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`id`); unique (`provider`, `provider_message_id`) where not null; foreign keys (`user_id` -> `auth.users.id`, on delete set null); indexes (`status`, `not_before`); (`created_at`).

### `parked_zones`
A delegated sending-domain zone (`post.<merchant domain>`) parked after the domain's removal or the shop's purge, kept until the parent no longer delegates to the platform (17 §8, Dangling DNS). Owner: [`17-messaging.md`](./17-messaging.md). Platform table (it outlives the shop; allow-list, section 7). Retention class: `fixed`: until `mail.domain.delegation_check` finds the delegation gone. On erasure of a person: not personal. Phase: [P2].

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `domain` | text | no | — | none | The zone name; primary key |
| `created_at` | timestamptz | no | `now()` | none | Anchor of the first check after 7 days |
| `last_checked_at` | timestamptz | yes | — | none | Last `NS` check of the parent |

Keys and indexes: primary key (`domain`); indexes (`last_checked_at`).

### `inbound_messages`
A customer's reply matched to its outbound message, shown as a Desk item of kind `reply` (17 §4.13). Owner: [`17-messaging.md`](./17-messaging.md). Tenant table. Retention class: `outreach_work` (with its Desk item). On erasure of a person: delete. Phase: [P4]. Columns defined minimally here (section 18).

| Column | Type | Null | Default | PII | Notes |
| --- | --- | --- | --- | --- | --- |
| `shop_id` | uuid | no | — | none | |
| `id` | uuid | no | `uuidv7()` | none | |
| `outbound_message_id` | uuid | yes | — | none | Matched by `In-Reply-To` or `References` only (MSG-054); null when unmatched |
| `customer_id` | uuid | yes | — | identifier | The matched message's customer. Merge: `repoint` |
| `desk_item_id` | uuid | yes | — | none | The `reply` item |
| `from_address` | bytea | no | — | contact | Encrypted sender address |
| `message_id_header` | text | no | — | identifier | |
| `in_reply_to` | text | yes | — | identifier | |
| `subject` | text | yes | — | content | |
| `body_text` | text | yes | — | content | |
| `body_html` | text | yes | — | content | Sanitised before storage |
| `provider` | text | no | — | none | |
| `provider_event_id` | text | no | — | none | |
| `received_at` | timestamptz | no | — | behaviour | |
| `status` | text | no | — | none | CHECK `matched`, `unmatched` |
| `created_at` | timestamptz | no | `now()` | none | |
| `updated_at` | timestamptz | no | `now()` | none | |

Keys and indexes: primary key (`shop_id`, `id`); unique (`shop_id`, `provider`, `provider_event_id`); foreign keys (`shop_id`, `outbound_message_id`) -> `outbound_messages`, on delete set null (`outbound_message_id`); (`shop_id`, `customer_id`) -> `customers`, on delete cascade; (`shop_id`, `desk_item_id`) -> `desk_items`, on delete set null (`desk_item_id`); index (`shop_id`, `customer_id`, `received_at`).

## 16. Erasure and purge plan

`trust.erasePerson` ([`15-trust.md`](./15-trust.md) 4.11) resolves the person (customer row, identities, Shopify id, every address hash, linked visitors) and runs, in one transaction, the `erasePersonData` entry of every module below; the customer row is deleted last. After commit it deletes the person's objects, calls `forgetRecipient` per mail provider and [P3] queues Shopify's consent off and `customerRequestDataErasure`. `trust.purgeShop` (15 §4.14) runs every module's `purgeShopData`, deletes the objects under `shops/<shop_id>/`, the provider tenant, domains and zone records, asks every mail provider that carried the shop's mail to delete its records of them (`mail.forgetShop`, ids kept under `platform/mail-forget/` until done or confirmed), and deletes the shop's data key last. CI fails when a table with a personal `pii:` column lacks either entry (TRU-046). Treatments: **delete**; **anonymise** (named columns set to null, the row stays); **keep hashed** (the row holds only keyed hashes and stays); **retain** (kept with a stated reason); **—** (no personal data of shoppers, or a platform row the step does not touch). "Staff only" marks a table whose personal data are staff identifiers or staff contact: staff are not erased by `erasePerson` but by the account rules of [`21-auth.md`](./21-auth.md). Entries this part had to complete are marked (D) and listed in section 18.

| Table | Area | Personal data | `erasePerson` | `purgeShop` | Retention class |
| --- | --- | --- | --- | --- | --- |
| `organizations`ᴾ | 3 | No (company) | — | The purge of its last shop sets `name` to null; the row stays, because the purged `shops` row references it (section 3) | `fixed: kept` |
| `shops` | 3 | No (shop identity) | — | Keep `id`, `organization_id`, status `purged`, the not-null flags, a domain hash and `purged_at`; clear every other column (section 3) | `fixed: kept (reduced at purge)` |
| `shop_installations` | 3 | No (tokens are secrets) | — | Delete (tokens already nulled at uninstall) | `fixed: until purge` |
| `auth.users`ᴾ | 3 | Staff contact (`email`, `display_name`) | — (staff only) | — (deleted 30 days after the last membership ended, 21) | `fixed: 30 days after the last membership ended` |
| `auth.auth_sessions`ᴾ | 3 | Identifier (`ip_hash`) | — (staff only) | — (expire) | `fixed: 30 days after expiry` |
| `auth.auth_passkeys`ᴾ | 3 | Identifier (staff credential) | — (staff only) | — | `fixed: with the account` |
| `auth.auth_verifications`ᴾ | 3 | Identifier (`identifier_hash`) | — (staff only) | — | `fixed: 24 hours after expiry` |
| `auth.auth_two_factors`ᴾ | 3 | Identifier (recovery-code hashes) | — (staff only) | — | `fixed: with the account` |
| `memberships` | 3 | Staff contact and identifier | — (staff only) | Delete | `fixed: until purge` |
| `invitations` | 3 | Staff contact (`email`) | — (staff only) | Delete | `fixed: 90 days after it closed` |
| `identity_link_codes` | 3 | Identifier (`shopify_customer_id`, `visitor_id`) | Delete rows with the person's Shopify id or one of their visitors (D) | Delete | `fixed: 30 days` |
| `shop_keys` | 3 | No | — | Delete last (makes every remaining copy unreadable, SEC-009) | `fixed: until purge` |
| `api_keys` [P3] | 3 | Staff identifier (`created_by`) | — (staff only) | Delete | Not stated (gap) |
| `audit_log` | 3 | Identifier (actor and target ids, `ip_hash`); content (`reason`, typed by an operator or member) | Retain: ids only, no contact data (15 §4.11) | Delete | `fixed: 24 months` |
| `platform_audit_log`ᴾ | 3 | Identifier (ids, `ip_hash`) | Retain: ids only | — (keeps the purged shop's id) | `fixed: 24 months` |
| `rate_limit_buckets`ᴾ | 3 | Identifier (hashed keys) | — | — | `fixed: 24 hours` (unlogged) |
| `shop_settings` | 4 | Merchant data (imprint), plain | — | Delete | `fixed: until purge` |
| `shop_settings_history` | 4 | Staff identifier, merchant data | — (staff only) | Delete | Not stated (gap) |
| `feature_flags`ᴾ | 4 | No | — | — | `fixed: kept` |
| `shop_feature_flags` | 4 | No | — | Delete | `fixed: until purge` |
| `attestations` | 4 | Staff contact (`attested_name`) and identifier | — (staff only; evidence of the merchant's legal acts) | Delete | `fixed: until purge` (insert-only except revocation) |
| `brand_tokens` | 4 | No | — | Delete (logos with `mail_images`) | `fixed: until purge` |
| `member_preferences` | 4 | Staff identifier | — (staff only) | Delete | `fixed: with the membership` |
| `subscriptions` | 5 | Staff identifier (`offered_by`, `requested_by`) | — | Delete | `fixed: until purge` (life of the shop) |
| `usage_periods` | 5 | No | — | Delete | `fixed: until purge` |
| `usage_events` | 5 | Identifier (`visitor_id`) | Anonymise `visitor_id` of the person's visitors (22) | Delete | `fixed: 13 months` |
| `top_ups` | 5 | Staff identifier (`requested_by`) | — | Delete | `fixed: until purge` |
| `trial_grants`ᴾ | 5 | Identifier of a shop (`shopify_shop_id`), no person | — | Retain: survives the purge (BIL-039) | `fixed: 24 months after ends_at` |
| `partners`ᴾ, `partner_ledger`ᴾ [P4] | 5 | Reserved; not yet defined (22 §4.16) | Defined with the tables in P4 | Defined in P4 | Defined in P4 |
| `webhook_inbox` | 6 | Identifier (`shopify_resource_id`); contact in compliance payloads, and in mail-provider payloads until processing reduces them to ids (17 §4.10) | Delete rows carrying the person's Shopify id (10) | Delete | `raw_payload` (payload 7 days after processing; row 30 days; compliance payload until its request closes) |
| `outbox_events` | 6 | Identifier (ids only, 01 §8.2) | — (ids only) | Delete | Not stated (gap) |
| `shopify_outbox` | 6 | Identifier (`subject_key`, `target`) | Cancel the person's pending rows, then queue the erasure's own target-state rows (section 17, R38) | Delete | `fixed: 90 days after done or cancelled; dead rows until resolved` |
| `sync_runs` | 6 | No | — | Delete | `fixed: 90 days` (newest `done` per kind kept) |
| `webhook_endpoints` [P3] | 6 | No (merchant endpoints) | — | Delete | `fixed: until purge` |
| `webhook_deliveries` [P3] | 6 | Identifier (event ids) | — (ids only) | Delete | `fixed: 30 days` |
| `alerts` | 6 | Staff identifier (`acknowledged_by`) | — | Delete (platform alerts live under the internal shop) | `fixed: 13 months after resolution` |
| `notifications` | 6 | No | — | Delete | `fixed: 90 days after resolution` |
| `capacity_limits`ᴾ | 6 | Operator identifier | — | — | `fixed: kept` |
| `platform_deadlines`ᴾ | 6 | No | — | — | `fixed: kept` |
| `infra_inventory`ᴾ | 6 | No | — | — | `fixed: 90 days after missing_since` |
| `onboarding_states` | 6 | Staff identifier | — | Delete | `fixed: until purge` |
| `onboarding_steps` | 6 | Staff and operator identifiers | — | Delete | `fixed: until purge` |
| `onboarding_assists` | 6 | Operator identifier; `note` (content, no customer data) | — | Delete | `fixed: until purge` |
| `onboarding_metrics`ᴾ | 6 | No (no shop ids) | — | — (outlives purged shops) | `fixed: 36 months` |
| `legal_clearances`ᴾ | 6 | Operator identifier | — | — | `fixed: kept` |
| `security_incidents`ᴾ | 6 | Identifier (`scope` ids) | Retain: ids only, documentation duty of Art. 33(5) GDPR | — | `fixed: 5 years` |
| `incident_notices` | 6 | Staff identifier | — | Delete | `fixed: 5 years, or until purge` |
| `support_requests` | 6 | Staff identifiers; `subject`, `body_enc` (content, redacted, DOC-042) | — (staff only) | Delete | `fixed: subject and body cleared 12 months after closing; row until purge` |
| `status_incidents`ᴾ | 6 | Operator identifier | — | — | `fixed: kept` |
| `site_requests` | 6 | Contact and content, encrypted (internal shop only) | Delete rows with one of the person's address hashes (30) | — (the internal shop is never purged) | `fixed: 12 months after last activity; spam 30 days` (WEB-035) |
| `products` | 8 | No | — | Delete (with the objects under `shops/<shop_id>/brain/`) | `mirror` (deleted 30 days after `deleted_at`) |
| `product_variants` | 8 | No | — | Delete | `mirror` (with its product) |
| `collections` | 8 | No | — | Delete | `mirror` |
| `product_collections` | 8 | No | — | Delete | `mirror` |
| `catalog_markets` | 8 | No | — | Delete | `mirror` |
| `variant_prices` | 8 | No | — | Delete | `mirror` (closed rows per BRN-008) |
| `product_documents` | 8 | No | — | Delete | `mirror` (with its product) |
| `shop_pages` | 8 | No | — | Delete | `mirror` |
| `catalog_sync_state` | 8 | No | — | Delete | `fixed: until purge` |
| `brain_versions` | 9 | Staff identifier; `note` (staff content) | — | Delete | `fixed: until purge` |
| `brain_items` | 9 | Identifier (`source_conversation_id`, `source_message_id`); staff identifier | Anonymise `source_conversation_id` and `source_message_id` (13) | Delete | `fixed: until purge` (BRN-049) |
| `brain_sources` | 9 | Staff identifier; shop documents (content) | — | Delete (and the files) | `fixed: while an item cites it` |
| `interview_sessions` | 9 | Staff identifier | — | Delete | `fixed: until purge` |
| `interview_answers` | 9 | Staff content | — | Delete | `fixed: until purge` |
| `rehearsal_runs` | 9 | Staff identifier | — | Delete | `fixed: 1 year; the run that opened the gate stays` |
| `rehearsal_conversations` | 9 | Test conversations only; staff identifier | — | Delete | `fixed: 1 year` |
| `answer_queue_items` | 9 | Identifier (`conversation_ids`); masked question (content) | Remove the person's conversation ids from `conversation_ids` (13) | Delete | `fixed: dismissed rows 1 year; others until purge` |
| `finder_flows` [P3] | 9 | No | — | Delete | `fixed: until purge` |
| `packs`ᴾ | 9 | No | — | — | `fixed: kept` |
| `shop_packs` | 9 | Staff identifier | — | Delete | `fixed: until purge` |
| `eval_sets` | 9 | No | — | Delete | `fixed: until purge` |
| `eval_cases` | 9 | Staff identifier | — | Delete | `fixed: until purge` |
| `eval_runs` | 9 | No | — | Delete | `fixed: 1 year` |
| `eval_results` | 9 | Test conversations only | — | Delete | `fixed: 1 year` |
| `change_log` | 9 | Staff identifier and content | — | Delete | `fixed: until purge` |
| `visitors` | 10 | Identifier (`key_hash`, `customer_id`, `test_token_id`) | Anonymise `customer_id` of the person's linked visitors (`customers.unlinkVisitor`, end reason `erased`); the row stays, because a browser can hold conversations of another customer (as the `visitors` table in section 10) | Delete | `conversation` |
| `conversations` | 10 | Content, behaviour, identifier | Delete (11) | Delete | `conversation` |
| `messages` | 10 | Content | Delete (with the conversation) | Delete | `conversation` |
| `need_profiles` | 10 | Behaviour, content | Delete (also on a profiling objection) | Delete | `conversation` |
| `conversation_analyses` | 10 | Behaviour, content | Delete | Delete | `conversation` |
| `conversation_feedback` | 10 | Behaviour, content | Delete | Delete | `conversation` |
| `handovers` | 10 | Contact (encrypted), content | Delete | Delete | `conversation` |
| `ai_calls` | 10 | Identifier (`conversation_id`, `subject_id`) | Anonymise `conversation_id` (11) and `subject_id` where it names the person or one of their deleted rows (D); counts stay | Delete | `metering` |
| `ai_budgets` | 10 | No | — | Delete | `metering` |
| `recommendations` | 10 | Behaviour | Delete | Delete | `conversation` |
| `widget_releases`ᴾ | 10 | No | — | — | `fixed: kept` |
| `attribution_tokens` | 11 | Identifier (`visitor_id`) | Delete the person's tokens (18) | Delete | `fixed: 67 days after the last anchor` |
| `attributions` | 11 | Identifier (`visitor_id`, `conversation_ids`, `recommendation_ids`) | Anonymise `visitor_id`, `conversation_ids`, `recommendation_ids` (18); set `outbound_message_id`, `signal_id`, `discount_code_id` to null because Outreach deletes their rows (not personal themselves, class `none`; section 17, R49) | Delete | `fixed: 25 months` |
| `storefront_daily` | 11 | No (counts) | — | Delete | `fixed: 25 months` |
| `storefront_event_receipts` | 11 | No (event ids) | — | Delete | `fixed: 24 hours` |
| `experiments` | 11 | Staff identifier | — | Delete | `fixed: until purge` |
| `experiment_assignments` | 11 | Identifier (`unit_hash` of a random browser unit) | — (not linked to a person; the order is anonymised by 14) | Delete | `fixed: 30 days after the conclusion` |
| `experiment_results` | 11 | No | — | Delete | `fixed: until purge` |
| `metric_snapshots` | 11 | No (aggregates) | — | Delete | `fixed: day rows 25 months; month rows until purge` |
| `reports` | 11 | No (aggregates) | — | Delete (and the PDFs) | `fixed: until purge` |
| `pooled_contributions` | 11 | No (aggregates) | — | Delete | `fixed: until opt-out or purge` |
| `benchmarks`ᴾ | 11 | No | — | — (name no shop) | `fixed: kept` |
| `improvement_suggestions` | 11 | Staff identifier; proposal (content about the shop) | — | Delete | `fixed: 1 year after the decision` |
| `mail_ratings` [P2] | 11 | Staff identifier and comment | Delete with the person's messages | Delete | `outreach_work` (deleted with its outbound message) |
| `shop_annotations` | 11 | Staff identifier and text | — | Delete | `fixed: until purge` |
| `customers` | 12 | Contact (encrypted), identifier, behaviour | Delete, last | Delete | `mirror`; leads `contact` |
| `customer_identities` | 12 | Identifier | Delete | Delete | `conversation` |
| `orders` | 12 | Identifier, behaviour | Anonymise `customer_id`, `shopify_customer_id`, `name` (14) | Delete | `mirror` |
| `order_lines` | 12 | Behaviour (personal only through the order) | — (the order is anonymised) | Delete | `mirror` |
| `refunds` | 12 | Behaviour (personal only through the order) | — (the order is anonymised) | Delete | `mirror` |
| `customer_facts` | 12 | Behaviour, identifier | Delete | Delete | `mirror` |
| `shop_measurements` | 12 | No (aggregates) | — | Delete | `fixed: until purge` |
| `xray_reports` | 12 | No (aggregates) | — | Delete (and the PDFs) | `fixed: 24 months after computation` |
| `customer_profiles` | 12 | Content, behaviour | Delete (also on a profiling objection) | Delete | `mirror` |
| `merge_candidates` | 12 | Identifier | Delete every row naming the person (section 17, R44) | Delete | `fixed: kept-apart rows while both exist; others 24 months` |
| `consent_events` | 13 | Identifier (`ip_enc`), behaviour | Delete | Delete | `consent_evidence` |
| `consent_texts` | 13 | No | — | Delete | `fixed: until purge` |
| `doi_requests` | 13 | Identifier (`email_hash`, encrypted IPs), behaviour | Delete | Delete | `consent_evidence` |
| `suppressions` | 13 | Identifier (`email_hash`) | Keep hashed; add reason `erasure` (not for trigger `retention`) | Delete | `fixed: until purge; lifted rows 30 days` |
| `jurisdiction_policies`ᴾ | 13 | Operator identifier | — | — | `fixed: never deleted` |
| `dsr_requests` | 13 | Identifier, content (`note`) | Anonymise `customer_id`; retain the row with `email_hash` and `shopify_customer_id` as proof of fulfilment | Delete | `dsr` |
| `erasure_tombstones` [P1] | 13 | Identifier (hashes, Shopify id) | Keep hashed: written by the erasure (not for trigger `retention`) | Delete | `fixed: 30 days after Shopify confirmed, else until purge` |
| `retention_policies` | 13 | Staff identifier | — | Delete | `fixed: until purge` |
| `retention_runs` | 13 | No | — | Delete | `fixed: 24 months` |
| `exports` | 13 | Identifier (`subject_id`); the files hold everything | Anonymise `subject_id`, `storage_path`; delete the file after commit | Delete (and the files) | `dsr` (rows); files 7 days |
| `processing_agreements` | 13 | No | — | Delete (and the PDFs) | `fixed: until purge` |
| `trust_journal` | 13 | Identifier (ids and hashes) | Keep hashed: the erasure writes one row | Delete (the purge writes its entry to storage first) | `fixed: until exported` |
| `plays`ᴾ | 14 | No | — | — | `fixed: kept` |
| `shop_plays` | 14 | Staff identifier | — | Delete | `fixed: until purge` |
| `signals` | 14 | Identifier, behaviour | Delete | Delete | `outreach_history` |
| `desk_items` | 14 | Identifier, behaviour | Delete | Delete | `outreach_work` |
| `drafts` | 14 | Content | Delete (with the item) | Delete | `outreach_work` |
| `approvals` | 14 | Staff identifier, behaviour | Delete (with the item) | Delete | `outreach_work` |
| `campaigns` | 14 | Identifier only in a `customer_ids` test group | Remove the person's id from `audience.customer_ids` (D) | Delete | `fixed: until the merchant deletes it, else until purge` |
| `campaign_recipients` | 14 | Identifier, behaviour | Delete | Delete | `outreach_work` |
| `outbound_messages` | 14 | Contact (encrypted), content, identifier | Delete (rows with the person's id or address hash); queued rows are cancelled first | Delete | `outreach_work`; `doi_confirm` rows `consent_evidence` |
| `message_events` | 14 | Behaviour | Delete (with the message) | Delete | `outreach_work` |
| `links` | 14 | Behaviour (per-message rows) | Delete (with the message) | Delete | `outreach_work`; shared counters `fixed: until purge` |
| `discount_codes` | 14 | Identifier | Delete; an `active` code first gets the outbox target "absent" | Delete | `outreach_history` |
| `holdout_assignments` | 14 | Identifier, behaviour | Delete | Delete | `outreach_history` |
| `integration_connections` [P3] | 14 | No | — | Delete | `fixed: until disconnected` |
| `integration_outbox` [P3] | 14 | Identifier, behaviour | Delete every row of the person (section 17, R50) | Delete | `fixed: 90 days after done` |
| `sending_domains` | 15 | No | — | Delete (and the provider domain and zone records; a delegated zone is parked in `parked_zones`) | `fixed: until purge` |
| `sender_identities` | 15 | Merchant contact (`reply_to`) | — | Delete | `fixed: until purge` |
| `link_hosts` | 15 | No | — | Delete | `fixed: until purge` |
| `mail_templates` [P3] | 15 | Staff identifier | — | Delete | `fixed: until purge` |
| `mail_images` | 15 | No | — | Delete (and the objects) | `fixed: brand until purge; product 24 months after the last referencing mail` |
| `sending_pauses` | 15 | Staff or operator identifier | — | Delete | `fixed: 24 months` |
| `platform_messages`ᴾ | 15 | Staff contact | — (staff only) | — | `fixed: 30 days` |
| `parked_zones`ᴾ [P2] | 15 | No | — | Kept: the parked zone outlives the purge (17 §8) | `fixed: until the delegation is gone` |
| `inbound_messages` [P4] | 15 | Contact (encrypted), content | Delete | Delete | `outreach_work` |
| Queue schema (`pg-boss`)ᴾ | 2 | Ids only (01 §9.1) | — | Jobs of the shop are cancelled at offboarding | Not stated (gap) |

## 17. Reconciliation notes

What two chapters said differently, what this chapter chose, and which chapter was aligned.

### Sections 1 to 7

| # | What differed | Chosen here | Chapter to align |
| --- | --- | --- | --- |
| R1 | `shop_installations` token columns: 10 §5 has `access_expires_at`, `refresh_expires_at`, `token_failures`, `lease_until`, `lease_owner` and state `degraded`; 21 §4.8 and §5 have `access_token_expires_at`, `refresh_token_expires_at`, `consecutive_failures`, `token_lease_until` and state `refresh_failing` | 21's names and states (21 owns the token service, 4.8); 10's `lease_owner` kept as `token_lease_owner` | 10 (§4.3, §5; alert `shopify.token_degraded` names the state `refresh_failing`) |
| R2 | Token-service behaviour: 10 §4.3 re-reads the lease every 250 ms for 12 s and throws `shopify_token_unavailable`, and refreshes below 5 minutes (SHP-015); 21 §4.8 re-reads every 200 ms for 10 s, fails with `shopify_token_busy`, and refreshes below 120 seconds (AUT-045) | No data impact; the behaviour belongs to 21 §4.8 | 10 |
| R3 | The myshopify domain: `shops.shopify_domain` (21 §5) and `shops.myshopify_domain` (10 §5) | `myshopify_domain` (10 owns `shops`) | 21 |
| R4 | Type of encrypted columns: 10 says `bytea`; 21 §4.9 describes the stored secret as the string `v1.<dek id>.<nonce>.<ciphertext>` without a column type | `bytea` holding the envelope, for every encrypted column (section 1), as part 3 uses for `customers` | 21 (§4.9: name the column type) |
| R5 | `attestations.user_id` (15 §5): Shopify staff, who give most attestations, have no `auth.users` row | `membership_id`; `revoked_by` is a membership too | 15 |
| R6 | `attestations`: 15 §5 gives run-time roles only INSERT and SELECT, yet rows are "insert-only except revocation" | Column-level UPDATE on `revoked_at`, `revoked_by`, `revoke_reason`, `updated_at` | 15 |
| R7 | `brand_tokens.tokens`: 12 §6 and 17 §4.7 both use the key `font`, with different values (`theme`, `system` against `sans`, `humanist`, `serif`), in one flat object | Two groups, `widget` and `mail`; owner 17 | 12, 17 |
| R8 | `auth.platform_access` is listed among `audit_log` events (21 §6), but `db.asPlatform` records a reason and the shop ids touched (01 §6), which only `platform_audit_log` holds | `platform_audit_log` | 21 |
| R9 | `subscriptions.test` (22 §5) against the test-data convention `is_test` (01 §7) | `is_test` | 22 |
| R10 | 22 §5 asks for an exclusion constraint "one `active` or `frozen` row per shop at a time"; an exclusion constraint on a uuid needs `btree_gist`, which 40 (OPS-030) does not install | Partial unique index on (`shop_id`) where `status` in (`active`, `frozen`) | 22 |
| R11 | The allow-list of 01 §9.1 lacks `widget_releases` (12), `platform_messages` (17), `platform_deadlines` (19), the reserved `partners` and `partner_ledger` (22) and dbmate's `schema_migrations`, and writes `users`, `auth_*` without the schema `auth` (21) | Section 7 lists all of them | 01 |
| R12 | The area table of 01 §9.1 lacks `shop_keys` (21), `member_preferences`, `notifications`, `platform_deadlines` (19) and puts `site_requests` under "Website" | `shop_keys` in section 3, `member_preferences` in section 4, the others and `site_requests` in section 6 | 01 |
| R13 | `shops` has no `shop_id` column, while 01 §6 requires `shop_id` and the policy on every table not on the allow-list | Policy of 01 §6 on `id`; the migration check knows this one exception | 01 (§6, "Proof") |
| R14 | `memberships`: 21 requires exactly one of `user_id` and `shopify_user_id` and keeps rows until purge, but deletes an account 30 days after its last membership ended | Foreign key `user_id` on delete set null; the "exactly one" check holds unless `status = 'removed'` | 21 |
| R15 | Staff erasure (21 §8) replaces "name and address" by „Removed user“; an address column cannot hold that text, and `auth.users.email` signs the person in | `display_name` → „Removed user“; `memberships.contact_email` → null; the account is deleted by `platform.auth.cleanup` once it has no active membership; invitations deleted by `email_hash` | 21 |
| R16 | The purged `shops` row "keeps only id, a domain hash and `purged_at`" (15 §4.14), but the row also needs its organization, its status and its not-null flags | Those stay too; none holds personal data | 15 |
| R17 | `notifications`: 19 §5 classes every column `none`; `subject_ref` can name a conversation or a data request, an id of a person's record | `subject_ref` is `identifier` (41 §4.2) | 19 |
| R18 | Alert codes must read `<module>.<condition>` (40 §4.11); 20 §6 names `onboarding_stalled` and `onboarding_dropoff`, 17 names `mail_sending_paused` (also noted by 40 §10) | `alerts.code` CHECK requires the dotted form: `onboarding.stalled`, `onboarding.dropoff`, `mail.sending_paused` | 20, 17 |

### Sections 8 to 11

| # | What differed | Chosen here | Chapter to align |
| --- | --- | --- | --- |
| R19 | [`15-trust.md`](./15-trust.md) 4.12 lists no class for mirror tables ("follow Shopify and erasure") or for tables kept for the life of the shop or for good | Class `mirror` for the catalog mirror (as section 12 does for customers and orders); "`fixed`: until purge" and "`fixed`: kept" with the window stated per table | 15 §4.12: add `mirror` and the two `fixed` windows to the class table |
| R20 | 13 §5 and 18 §5 give every table an `id`, yet name other primary keys (`need_profiles`, `storefront_daily`, `packs`); 11 §5 gives `ai_budgets` and `conversation_analyses` no `id`; several unique keys of 13 and 18 lack `shop_id` (`brain_items`, `variant_prices`, `experiment_assignments`, `experiment_results`) | A primary key the owner names is kept; every other table has `id` and (`shop_id`, `id`); every tenant unique key starts with `shop_id` (01 §6) | 18 §5 (`storefront_daily` has no `id`); 11 §5 (`id` on `ai_budgets`, `conversation_analyses`); 13 §5 and 18 §5 (unique keys with `shop_id`) |
| R21 | 18 §5 classes only `visitor_id` and `unit_hash`; 13 §5 classes conversation references `identifier`; 12 §5.1 classes every `widget_releases` column `none`; 11 §5 gives `tool_calls` no class | The id rule of the section 8 conventions (ids of visitors, customers, conversations, staff and person-bound rows are `identifier`); `token_hash` is `identifier`; `widget_releases.released_by` and `messages.tool_calls` (`content`, model text derived from shopper text) follow it | 18 §5, 12 §5.1, 11 §5 |
| R22 | 01 §6 wants `shop_id` first in every index serving tenant queries; GIN indexes on `tsv`, `search_text` (trigram) and `uuid[]` cannot lead with `shop_id` without `btree_gin`, which OPS-030 does not install | GIN indexes without `shop_id`; tenant filtering comes from the row-level policy and the B-tree candidate indexes (`product_documents` (`shop_id`, `locale`, `state`)); the search statement of 11 §4.7 scans its materialised candidate set | 01 §6 (state the exception) or [`40-infrastructure.md`](./40-infrastructure.md) OPS-030 (add `btree_gin`) |
| R23 | 13 §4.6: `tsv` and `embedding` of an item cover "title and body"; advice rules and answers keep their text in `fields` (when, then, question, answer) and may have no body | Indexed text = title, body and the text fields of the item's language | 13 §4.6 |
| R24 | `shop_packs` has `pack_version` in 13 §5, `version` in 02 §5 | `pack_version` (owner 13; same name as on `brain_versions`) | 02 §5 |
| R25 | 02 §4.4, §5 and 13 §2, §4.12 (`schema` check) speak of nine pack parts; 13 §4.11's schema has ten (adds `measurements` for 14's fallback values). 02 §4.4 places packs in `packages/packs/<pack_key>/`, 13 §4.12 in `packs/<pack_key>/<version>.json` | Ten parts; the file path of 13 | 02 §4.4 and §5; 13 §2 and §4.12 |
| R26 | 11 §4.3 step 9 writes `recommendations` at the turn's finish; 12 §4.7's product card already carries `recommendation_id`, and `card.clicked` can arrive before the finish | The row is inserted in the card's own transaction (11 §4.6) before the card event; `message_id` is set at the finish | 11 §4.3 step 9 |
| R27 | 02 §5 requires `product_id` and `variant_id` on `recommendations`; products are deleted 30 days after `deleted_at` (13) while recommendations live 180 days by default; the same holds for `answer_queue_items.product_id` | Nullable, foreign key on delete set null | 02 §5 |
| R28 | 11 §5 ties every `handovers` row to a conversation and stores contact data without a lookup hash; the hand-over form is also offered without a conversation (service mode `handover_only`, `advisor_unavailable`, 11 §4.12, 12 WGT-032), and SEC-008 asks for keyed hashes for lookup | `conversation_id` nullable, `visitor_id` added, reason `unavailable` for a form without tool call, `contact_email_hash` added | 11 §5 |
| R29 | 11 §5 states no erasure treatment for `visitors`; 15 §4.11 resolves "linked visitors"; 14 `unlinkVisitor` clears `visitors.customer_id` at erasure; a browser can hold conversations of another customer (21 §4.6) | Anonymise `customer_id`; the row stays; the person's conversations are deleted | 11 §5 |
| R30 | ADV-006 meters aborted requests, 11 §5's status list has no `aborted`; 11 §5 and 15 §4.11 say only that `ai_calls` lose `conversation_id`, while `subject_id` can name the person's rows (drafts, profiles, conversations) | Status `aborted` added; erasure nulls `conversation_id` and such `subject_id`s | 11 §5; 15 §4.11 |
| R31 | 18 §4.5 lets `form.declined` only increment a counter; ADV-045 forbids a further contact card after a decline | `conversations.capture_state` (`none`, `captured`, `declined`), set by a capture and by `form.declined` | 18 §4.5; 11 §5 |
| R32 | 11 §5 calls a `recommendations` row "one card shown" and ADV-047 asks for one row per card; a comparison card holds 2 or 3 products and a cart card up to 10 lines, each with its own outcome | One row per product shown in a card, grouped by `tool_call_id` and ordered by `position` | 11 §5, ADV-047 |
| R33 | The metric registry has unit `eur` (18 §4.12); `metric_snapshots.value` has no currency, against the money rule of 01 §7 | `value` holds minor units for unit `eur`, with a `currency` column | 18 §5 |
| R34 | 13 §5 runs one set per `eval_runs` row and stores one result per case; 42 §4.10 caps the cost of a smoke, sentinel or full run spanning several sets, and QA-036 judges a case on two of three attempts | `eval_runs.invocation_id` and `trigger`; `eval_results.attempt` with unique (`shop_id`, `run_id`, `case_id`, `attempt`) | 13 §5; 42 §4.10 |
| R35 | The registry of 01 §9.1 lacks `catalog_markets` and `finder_flows` (13), `widget_releases` (12) and `storefront_event_receipts` (here); its allow-list lacks `widget_releases` | Added to sections 8 to 11; `widget_releases` is a platform table | 01 §9.1 and the allow-list of section 7 |

### Sections 12 to 16

Differences between chapters in the areas of sections 12 to 15 and in the erasure and purge plan, with the choice made above and the chapter that must be aligned.

| # | What differed | Chosen | Align |
| --- | --- | --- | --- |
| R36 | Address hashes: `customers.email_hash` and every other hash are `bytea`; 15 §5 gives `erasure_tombstones.email_hashes` as `text[]`. | `bytea[]` of 32-byte hashes. | [`15-trust.md`](./15-trust.md) §5 |
| R37 | Download counter of an export: 15 §5 names `exports.downloads`; 21's export link checks `download_count < 3`. | The owner's name `downloads`, CHECK 0–3. | [`21-auth.md`](./21-auth.md) 4 (export link) |
| R38 | Outbox at erasure: 10 §5 has erasure cancel every outbox row carrying the person's Shopify id; 14 §4.11 queues the empty tag set at erasure, 16 §5 gives an active code the target "absent", 15 §4.11 queues [P3] consent off and Shopify's erasure request. Cancelling by Shopify id would cancel these. | Erasure cancels the person's pending rows first, then queues its own target-state rows; the push delivers those. | [`10-shopify-app.md`](./10-shopify-app.md) §5 |
| R39 | Registry: 01 §9.1 lacks `integration_connections`, `integration_outbox` (16), `mail_images`, `sending_pauses`, `platform_messages`, `inbound_messages` [P4] (17), and its allow-list lacks `platform_messages`, which 17 §5 puts on it. Outside these areas it also lacks `notifications`, `member_preferences`, `platform_deadlines`ᴾ, `catalog_markets`, `finder_flows`, `shop_keys`, `auth_two_factors`, `widget_releases`ᴾ. | The tables as defined in sections 14 and 15; `platform_messages` is a platform table; `inbound_messages` [P4] belongs to section 15 and to the overview of section 2. | [`01-foundation.md`](./01-foundation.md) §9.1; section 2 of this chapter (`inbound_messages`) |
| R40 | `outbound_messages.recipient` is `[contact]` in 17 §5 without encryption, while SEC-008 and 01 §9 encrypt shoppers' contact data; the same column also holds staff recipients. | Encrypted `bytea` for every row (one rule per column); `inbound_messages.from_address` encrypted too; `platform_messages.recipient` and `sender_identities.reply_to` plain (staff and merchant contact, 41 §4.2). | [`17-messaging.md`](./17-messaging.md) §5 |
| R41 | 01 §9 ("a Free shop stores no contact data") and 22 §5 state a plan rule; CUS-006 states the exact condition: no e-mail and no name of a Shopify customer while the shop has never held `customers.list`. A shop downgraded to Free keeps what it stored. | CUS-006 as written. | [`01-foundation.md`](./01-foundation.md) §9; [`22-billing.md`](./22-billing.md) §5 |
| R42 | 17 §5 gives `outbound_messages` the global unique key (`provider`, `provider_message_id`); 01 §6 makes every unique key of a tenant table start with `shop_id`. Events arrive before the shop is known (17 §4.10). | Keep it, with unique (`id`), as platform lookup indexes used only by `db.asPlatform('mail.event_match')`; like the global keys 17 sets on `sending_domains` and `link_hosts`. | [`01-foundation.md`](./01-foundation.md) §6 (name the exceptions) |
| R43 | 14 and 41 §4.3 use `mirror` as a retention class; 15 §4.12's table has no `mirror` row, only the sentence "Mirror tables follow Shopify and erasure". | `mirror` is a class (section 1.2). | [`15-trust.md`](./15-trust.md) 4.12 |
| R44 | 14's erasure plan deletes merge candidates; 14 §4.10 ends a candidate `obsolete` "when a side is erased". | Erasure deletes every candidate naming the person; `obsolete` is for a side merged elsewhere. | [`14-customers.md`](./14-customers.md) 4.10 |
| R45 | 15 §4.12 states windows in days and months; `retention_policies.window_days` stores days. | Months convert as months × 365 / 12, rounded up (3 → 92, 6 → 183, 12 → 365, 24 → 730, 36 → 1,095, 60 → 1,825, 120 → 3,650); screens show months where 15 does. | [`15-trust.md`](./15-trust.md) 4.12 |
| R46 | 15 §4.11 writes a tombstone at every erasure; 15 §4.12 runs `erasePerson` with trigger `retention` and says only that it writes no suppression. A tombstone would stop a later Shopify customer with the same address from being synced (TRU-050). | Trigger `retention` writes neither suppression nor tombstone. | [`15-trust.md`](./15-trust.md) 4.11 |
| R47 | 01 §6 puts `shop_id` first in every index that serves tenant queries; a GIN index over an array (`customers.search_token_hashes`, `erasure_tombstones.email_hashes`) cannot lead with `shop_id` without `btree_gin`, which OPS-030 does not install. | GIN on the array alone; every query also filters `shop_id` under the policy, and the search-token hashes include `shop_id` in their input. 13's `tsv` and trigram indexes (section 8) need the same decision. | [`01-foundation.md`](./01-foundation.md) §6, or OPS-030 of [`40-infrastructure.md`](./40-infrastructure.md) adds `btree_gin` |
| R48 | 16 §6's closed list of returned reasons lacks `plan_changed`, which 16 §6 (`billing.plan.changed`) and 22 §4.9 use. | `plan_changed` added to `desk_items.returned_reason`. | [`16-outreach.md`](./16-outreach.md) §6 |
| R49 | 18 §5's erasure plan anonymises `visitor_id`, `conversation_ids` and `recommendation_ids` of `attributions`, but keeps `outbound_message_id`, `signal_id` and `discount_code_id`, whose rows 16 deletes at erasure. | Those three columns are set to null as well. | [`18-proof.md`](./18-proof.md) §5 |
| R50 | 16 §5 deletes only pending `integration_outbox` rows at erasure; `done` rows stay 90 days and still name the person. | Every row of the person is deleted; the column `customer_id` finds them (section 18). | [`16-outreach.md`](./16-outreach.md) §5 |
| R51 | Mail-provider webhooks go into `webhook_inbox` (17 §4.10), a tenant table with `shop_id not null` (10 §5), before the shop is known (01 §6 "webhook intake before the shop is known"); unmatched events are "kept 30 days" without a place. | The intake resolves the shop from the echoed message id (R42) before the insert; an event of a `platform_messages` row or an unmatched event is stored under the internal shop for its 30 days. | [`17-messaging.md`](./17-messaging.md) 4.10; [`10-shopify-app.md`](./10-shopify-app.md) §5 |
| R52 | 15 §5 says a `restriction` request "suppresses marketing ... until lifted", but the suppression reasons of 15 §4.6 have no such reason. | Suppression reason `restriction` (scope `marketing`, source `member`, lifted by a member when the restriction ends); `trust.mayPersonalise` reads it as suppressed, which also keeps the person out of every model input. | [`15-trust.md`](./15-trust.md) 4.6 |

## 18. Defined here

What no chapter defined and this chapter defined minimally.

### Sections 1 to 7

| # | What | Definition | Basis |
| --- | --- | --- | --- |
| N1 | Chapter-wide column conventions | Tenant primary key (`shop_id`, `id`) and composite foreign keys; `uuidv7()` default; encrypted columns `bytea`; KEK-encrypted secrets in the same envelope with the KEK id; hash columns 32-byte `bytea`; registry-backed keys as `text` with a format CHECK validated against the code registry | 01 §6, §7; 21 §4.9; 41 §4.2 |
| N2 | Retention class `mirror` | Rows follow Shopify and erasure, and go with the purge | 15 §4.12 ("Mirror tables follow Shopify and erasure") |
| N3 | `organizations` columns | `id`, `name` (copied from the first shop), timestamps; the purge of its last shop sets `name` to null | 01 §6, 21 §4.5 |
| N4 | `shops.contact_email` | The shop contact address from Shopify, written by `shop.install` and `shop/update` | 21 §4.7 and 17 §4.4 use "the shop contact address chapter 10 stores" |
| N5 | `shops.status` values `installing` and `switching`; `shops.switching_notice_at` | `installing` from the first upsert until `shop.install`; `switching` after a switching notice: a transition on the current plan, then read-only, free retrieval (41 §4.17 owns both) | 10 §4.3; 41 §4.17; 01 §9 (Data Act) |
| N6 | `shops.purge_due_at` | The purge order: uninstall + 28 days, cleared by a reinstall | SHP-054; 15 §4.14 |
| N7 | `shops.domain_hash` | SHA-256 of the lower-case myshopify domain, written by the purge | 15 §4.14 ("a domain hash") |
| N8 | `shops.storefront_origins` content; slug after purge | The `https://` origins of the shop's storefront domains, refreshed by `shop.install` and `shop/update`; a purged slug may be reused, because link tokens name their shop | AUT-059; TRU-061 |
| N9 | `shop_installations.key_id` | `uuid`, the `shop_keys.id` of both token envelopes (10 has `key_id text` without a meaning) | 21 §4.9 |
| N10 | `auth.auth_verifications.purpose` | `sign_in`, `enrolment` | 21 §4.3, §4.4 |
| N11 | `identity_link_codes.kind`, `outcome`; primary key | `proxy_grant`; `linked`, `renewed`, `handed_over`; key (`shop_id`, `code_hash`) | 21 §4.6 |
| N12 | `invitations.closed_at` | When the status left `pending`; anchor of "deleted 90 days after it closed" | 21 §5 |
| N13 | `api_keys.mode` | `live`, `test`, from the key's prefix | 21 §4.7 (key format) |
| N14 | `shop_settings`, `shop_settings_history` columns | Key, value; history with new and previous value, actor pair and reason, insert-only, kept until purge | 01 §7; 22 §4.7 (history row as approval) |
| N15 | `feature_flags`, `shop_feature_flags` columns | Key, `value` jsonb (boolean or release stage), `reason`, operator; changes audited through `db.asPlatform`; `remove_by` stays in the code registry | 01 §7; 42 §4.13; QA-046 |
| N16 | `attestations.authority_confirmed` | An admin's confirmation of the authority to sign for the merchant | TRU-062; ONB-016 |
| N17 | Shapes of `brand_tokens.tokens` and `sources` | Groups `widget` and `mail`; source per token path | 12 §6; 17 §4.7 |
| N18 | `outbox_events` columns and retention | `event`, subject, `payload` (ids only), `occurred_at`, `dispatched_at`, `attempts`; 30 days after dispatch; platform events under the internal shop | 01 §8.2, §9.4 |
| N19 | `webhook_endpoints`, `webhook_deliveries` columns and retention | Endpoint with URL, events, encrypted secret, status; delivery per endpoint and event with attempts; deliveries kept 30 days | 01 §8.2; 21 §4.9 (signing secrets) |
| N20 | `webhook_inbox.status` value `pending`; shop of a mail-provider event | `pending` before processing; the shop of the message found by the echoed message id, else by the provider message id; else, and for `platform_messages`, the internal shop | 10 §4.5; 17 §4.10 |
| N21 | `notifications.subject_ref`, `mail_count` | `<table>:<id>`; count of mails sent for the open condition (one mail, one reminder) | 19 §4.7 |
| N22 | `onboarding_steps.step_key` values | `shop_read`, `xray`, `persona`, `brain`, `rehearsal`, `legal`, `shop_test`, `go_live`; `consents`, `automations`, `sending_domain`, `master_approval`, `first_play`, `first_mail` | 20 §4.1 |
| N23 | `security_incidents.source` values; `scope` shape | The signals of 41 §4.11; per shop persons, data classes, first and last time | 41 §4.11 |
| N24 | `status_incidents.components` keys; state `scheduled` | `website`, `merchant_app`, `widget_api`, `mail_links`, `mail_sending`; `scheduled` for announced maintenance | 40 §7; 31 §4.15 |
| N25 | `infra_inventory.environment` values | `production`, `staging`, `load`, `ops` | 40 §4.2, §4.5 |
| N26 | `subscriptions.terms` shape; `top_ups.requested_by` per mode | Snapshot of the plan entry; membership (`manual`), operator (`goodwill`; null when granted by rule, 22 §4.5), null (`automatic`) | 22 §4.2, §4.7 |
| N27 | `legal_clearances.conditions` shape | Array of condition texts | 41 §5 |
| N28 | `rate_limit_buckets` key | Primary key (`key`, `window_start`); key format `<bucket>:<subject>` | 21 §4.10 |
| N29 | `support_requests.number` | One sequence `support_request_number` for all shops | 31 §5 |
| N30 | `schema_migrations` on the allow-list | dbmate's migration record | 01 §3 |
| N31 | `audit_log.actor_kind` value `system` | Actor of jobs and module code, with `actor_id` `system:<module>` | 21 §4.1 lists only identities of callers; 22 §4.4 writes as `system:billing` |

### Sections 8 to 11

| Item | Definition | From the behaviour of |
| --- | --- | --- |
| `advisor_text_config(locale)`, `advisor_unaccent(text)` | Immutable SQL functions for generated `tsv` columns: language map `de` → `german`, `en` → `english`, else `simple`; `unaccent` wrapper | 11 §4.7, 13 §4.3 |
| Conventions of sections 8 to 11 | Staff references hold `memberships.id` (operators: `users.id`) without foreign key; the PII rule for id columns; hashes are SHA-256 `bytea` | 01 §7, 41 §4.2, 21 §2 |
| JSON shapes | The shapes written for every `jsonb` column of sections 8 to 11 where the chapters name only the column | 11, 12, 13, 18 |
| `product_variants.quantity_rule` | `{ min, max, increment }` when Shopify returns one | 11 §4.6 (quantities) |
| `shop_pages.embed_attempts`, `brain_items.embed_attempts` | Retry counter as on `product_documents` | 13 §4.5 |
| `brain_versions.superseded_at` | Anchor of BRN-049 | BRN-049 |
| `brain_items.source_message_id`, `interview_answer_id`; `fields.mode`, `fields.product_id` | The corrected turn; the answer that produced a proposal; a starter rule's advice mode; an answer's optional product | BRN-037, 13 §4.8, 13 §4.11, 13 §4.6 |
| `brain_sources.error_code` | `source_unreadable`, `source_too_large` | 13 §6 error codes |
| `rehearsal_runs.started_by`, `finished_at`, `gate_opened_at` | Starter, end, and the marker of the run that opened the gate | 13 §4.9, §5 retention |
| `answer_queue_items.locale`, `dismissed_at` | Language of the question; anchor of the one-year deletion | 13 §4.13, §5 |
| `finder_flows` retention | Until purge | 13 §5 (none stated) |
| `eval_runs.invocation_id`, `trigger`; `eval_results.attempt` | See R34 | 42 §4.10, QA-036 |
| `change_log.actor_type` values | Principal kinds `shopify_staff`, `account`, `operator`, `system`; `actor_id` as membership, user or null | 21 §2 |
| `visitors.test_token_id` type | `uuid`, the id minted with the `WIDGET_TEST` token | 12 §6.3 |
| `conversations.capture_state`, `proof_level`; one open conversation per visitor | See R31; highest proof level of a turn, shown in the conversation list; unique open conversation | ADV-045, 19 §7.3, 12 §6.1 (`GET /v1/widget/conversation`) |
| `messages.card`, `messages.route` format, `messages.moderation` shape | Card as emitted for restore; `<provider>:<route_index>`; scores, action, miss | 12 §4.6 (restore), ADV-077, 11 §4.10 |
| `need_profiles.constraints.budget_max_minor` + `currency` | Budget in minor units (01 §7 money rule) | 11 §4.13 |
| `recommendations.tool_call_id` | Groups the rows of one card | R32 |
| `handovers.visitor_id`, `contact_email_hash`, reason `unavailable` | See R28 | SEC-008, 11 §4.12 |
| `conversation_feedback.is_test`, `mail_ratings.is_test` | Test flag on tables that feed `advisor.helpful_share` | 01 §7 (test mode) |
| Unique rating per answer and rater | (`shop_id`, `message_id`, `source`, `created_by`) nulls not distinct | 12 §6.1 feedback, 18 §4.15 |
| `ai_calls.subject_type` and `call_site` format checks; meaning of `degraded`, `price_version`, `request_id` | Registry keys checked by pattern, the registry being the list | 11 §4.1, §4.11, ADV-051 |
| `ai_budgets.hard_micro_eur` null | No limit for a period the defaults do not name | 11 §4.11 |
| `widget_releases.released_by` null | Release registered by the pipeline | 12 §4.2 |
| `storefront_event_receipts` | Event ids kept 24 hours to ignore repeats | 18 §4.5 |
| Test visitors' events | Not counted in `storefront_daily` | PRF-036 |
| `attribution_tokens` without anchor | Deleted 67 days after `created_at` | PRF-007 |
| `experiments.scope` `launcher`, `stop_reason` values, `concluded_at` | Scope of browser experiments; `final_look`, `early_stop`, `member`, `design_change`; anchor of the assignments' retention | 18 §4.6, §4.7, §5 |
| `experiment_assignments.unit_hash` | SHA-256 of the unit id `adv.x.u` | 18 §4.6 |
| `metric_snapshots.currency` | See R33 | 01 §7 |
| `benchmarks.period_start` | First day of the latest of the three months | PRF-032 |
| `improvement_suggestions.decided_at`, `result` shape | Anchor of the one-year retention; the before-and-after result | 18 §4.9, §5 |

### Sections 12 to 16

What the chapters named or needed but did not define, defined minimally from the behaviour they describe.

| Item | Definition | From |
| --- | --- | --- |
| `customers.email_consent_evidence` | CHECK `doi_proven`, `single`, `unknown`; written by `applyConsent` for `import` acts, null after our own double opt-in; read by gate 4 | 15 §4.8 evidence class, TRU-035 |
| `customers.consent_card_asked_at` [P2] | Last offer of the consent card; written by Trust | 15 §4.4 ("asked within `trust.consent_card.interval_days`") |
| `order_lines.currency`, `.shopify_product_id`, `.shopify_variant_id`; `customer_facts.currency` | Money rule of section 1; Shopify ids beside the resolved catalog ids (CUS-012) | 01 §7, 14 §4.12 |
| `shop_measurements.by_value` and value shapes | `''` for no dimension, `type:<product type>` for the product-type rule; JSON shapes per key (section 12) | 14 §4.4 |
| `xray_reports.figures`, `merge_candidates.evidence` | JSON shapes in section 12 | 14 §4.6, §4.10 |
| Merge treatments not stated by 14 or 15 | `repoint`: `exports.subject_id`, `desk_items.customer_id`, `outbound_messages.customer_id`, `discount_codes.customer_id`, `integration_outbox.customer_id`, `inbound_messages.customer_id`, `customer_identities`, `orders`; `keep_or_drop`: `signals`, `campaign_recipients`, `holdout_assignments`; before repointing, an open play or campaign item of the merged person is resolved with `merged` where the survivor has one (OUT-007) | CUS-057 |
| `consent_events` details | `to_state` null exactly for `declined`; `actor_kind` CHECK `shopper`, `member`, `operator`, `shopify`, `provider`, `system` with `actor_id text`; `reason_code` CHECK `mistaken_optout`, `customer_request`, `correction`, `other`, required for member and operator acts; `evidence` shape | 15 §4.1–4.3, TRU-006 |
| `consent_texts.parts`, `.default_key` | Shapes in section 13 | 15 §4.4 |
| `suppressions` details | Reason `restriction` (R52); `source` CHECK `consent`, `erasure`, `mail_event`, `shopify`, `member`; automatic `lift_reason` `confirmed_doi` or `expired`; an expired unlifted row is lifted with `expired` before a new row of the same reason | 15 §4.6 |
| `jurisdiction_policies` details | Status `draft` (awaiting its reviewer) and `superseded`; columns `reason`, `created_by`; reviewer differs from creator; `EU` template row | TRU-023, 15 §4.7 |
| `dsr_requests.identity_check` | CHECK `shopify`, `mailed_link`, `member_confirmed` | 15 §4.10 |
| `erasure_tombstones.trigger` | CHECK `shopify`, `page`, `member`, `operator` (the internal shop's `site_requests`); none for `retention` (R46) | 15 §4.11, 30 §5 |
| `retention_policies.class`, `retention_runs.outcome`, `exports.status` | Merchant classes only; `running`, `ok`, `partial`, `failed`; `building`, `ready`, `failed`, `expired` | 15 §4.12, TRU-055, 21 (export link) |
| Erasure of `exports` | Anonymise `subject_id` and `storage_path`, `status` `expired`, file deleted after commit; the row stays for the `dsr` class | 15 §4.11 ("delete objects"), §4.12 |
| `trust_journal.subject` | Shape in section 13 | 15 §4.13 |
| `plays` | One `released` version per key (partial unique index) | 16 §4.1 |
| `signals.outcome_reason`, `signals.evidence` | Formats in section 14 | 16 §4.4, OUT-006, OUT-008 |
| `desk_items.decision_reason` | Skip `not_fitting`, `already_handled`, `wrong_time`, `other`; resolve `ordered`, `product_unavailable`, `play_off`, `campaign_ended`, `no_products`, `merged`; block `gate:<code>` | 16 §4.4, §4.5 |
| `desk_items` keys | Unique open play or campaign item per customer (OUT-007); one item per campaign recipient (OUT-058) | 16 §3 |
| `drafts.content`, `.product_refs`, `.offer`, `.checks` | Shapes in section 14 | 16 §4.5, §4.6 |
| `campaigns.button`, `.ended_at`, `.end_kind`, `.resumed_at` | Button shape; how the campaign ended and its one resume within 14 days | 16 §4.12 steps 6–8 |
| Erasure of `campaigns` | The person's id leaves `audience.customer_ids` | 16 §4.12 (test group) |
| `outbound_messages` details | `kind` CHECK `marketing`, `service`, `transactional`; `customer_id` is the person the mail is to or about; `product_ids` (MSG-031); `delivery_class` `marketing`; `refusal_code` closed list; unique (`shop_id`, `approval_id`) (OUT-035) | 15 §4.5, 16 §4.9, 17 §4.5, §6 |
| `links.kind`, shared counters | CHECK `product`, `cart`, `collection`, `advisor`, `shop`, `inline`; one shared row per (`scope_key`, `target_url`), kept until purge | 17 §4.9, MSG-031 |
| `discount_codes` | Unique `offer_token_hash`; `percent` 1–50 | 16 §4.11 |
| `integration_connections.state`, `integration_outbox.kind`, `.customer_id`, `.target` | `connected`, `failing`, `disconnected`; `profile`, `event`; person column for erasure and OUT-062; target shapes | 16 §4.15 |
| `sending_pauses.reason`, `.ends_at`, `.lifted_by_kind` | Pause reasons `complaints`, `hard_bounces`, `policy_rejection`, `dns_failing`, `operator`; halved-cap reasons `single_complaint`, `unsubscribes`, `deferrals` with `ends_at` 7 days on; lifter kind `member`, `operator`, `system` | 17 §4.11, MSG-052 |
| `platform_messages.template_key` | CHECK `signin_link`, `email_change`, `staff_notice`, `incident_person_notice` (to a staff user or operator); `invitation` has a shop and stays in `outbound_messages` | 17 §4.8 |
| `inbound_messages` [P4] | Columns of section 15 | 17 §4.13, MSG-054 |
| JSON shapes of `sending_domains` | `records`, `provider_refs`, `auth_result` | 17 §4.4, MSG-011 |
| Purge of `organizations` | The purge of the last shop sets `name` to null; the row stays (as section 3) | 01 §6, 15 §4.14 |
| Erasure of `identity_link_codes` | Delete rows with the person's Shopify id or one of their visitors | 15 §4.11 step 1, 21 §5 |
| Erasure of `visitors` | Anonymise `customer_id` of the person's linked visitors; the rows stay (as section 10) | 15 §4.11 step 1 |
| Erasure of `ai_calls.subject_id` | Set to null where it names the person or one of their deleted rows; counts stay | 15 §4.11 ("`ai_calls` counts without conversation") |

## 19. Gaps in the chapters

Gaps found while consolidating; each is closed in its owner chapter or listed as an owner question.

### Sections 1 to 7

| # | Chapter | Gap | Status |
| --- | --- | --- | --- |
| K1 | 10 | `shops.contact_email` is missing from the columns 10 §5 writes (N4) | 10 §5; 03 N4 |
| K2 | 21 | `auth.refresh_expiring` fires 30 days before expiry in 4.8 but 7 days before in §6 | 21 §6 (30 days, as 4.8) |
| K3 | 41, 22, 10 | Where the Data Act switching state is stored and how billing is made free during it (N5) | 41 §4.17; 22 §4.9; 03 N5; O43 (f) |
| K4 | 10, 15 | Where the purge order is stored (N6) | 15 §4.14; 03 N6 |
| K5 | 01 | A dedicated database per shop (`platform.dedicated_database`, P4) needs a shop-to-connection mapping that no table or file is named for | P4, defined with the phase 4 package (01 §6: an ADR fixes the mapping before the first dedicated database) |
| K6 | 21 | How long a disabled operator account is kept | O43 (b); 21 §10 |
| K7 | 21 | Better Auth's required models beyond 21 §5 (an `account` table; passkey fields such as `aaguid`, `deviceType`) are to be verified against the renamed tables at build time | 21 §10 (to verify at build time) |
| K8 | 17 | How a mail-provider event finds its shop at intake, before `mail.event.process` matches it (N20), and where events of `platform_messages` go | 17 §4.10; 03 N20 |
| K9 | 10, 17 | Mail-provider payloads in `webhook_inbox` hold addresses that `trust.erasePerson` cannot find; only the 7-day window removes them | 17 §4.10 (processing reduces the payload to ids), §5 |
| K10 | 31 | No state for maintenance announced before it starts (N24) | 31 §4.15; 03 N24 |
| K11 | 31 | `redactSupportText` removes addresses, phone numbers and digit runs but not customer names, and `trust.erasePerson` does not reach support requests | O43 (g); 31 §10 |
| K12 | 15, 21 | Whether a staff member's erasure replaces `attestations.attested_name` | O43 (a); 15 §10 |
| K13 | 20 | Step keys of both wizards (N22) | 20 §5; 03 N22 |
| K14 | 01 | Columns of `organizations`, `shop_settings`, `shop_settings_history`, `feature_flags`, `shop_feature_flags`, `outbox_events`, `webhook_endpoints`, `webhook_deliveries` (N3, N14, N15, N18, N19) | 03 N3, N14, N15, N18, N19; `webhook_endpoints` and `webhook_deliveries` [P3] defined with 04 §10 |
| K15 | 21 | Values of `identity_link_codes.kind`, `outcome` and `auth_verifications.purpose` (N10, N11) | 21 §5; 03 N10, N11 |
| K16 | 40 | Values of `infra_inventory.environment` (N25) | 40 §5; 03 N25 |
| K17 | 41 | Values of `security_incidents.source` (N23) | 41 §5; 03 N23 |
| K18 | 19 | Format of `notifications.subject_ref` and the reminder count (N21) | 19 §5; 03 N21 |
| K19 | 30 | Value sets of `site_requests.email_tool` and `revenue_band` | 30 §5; O43 (h) |
| K20 | 22 | Shape of `subscriptions.terms` (N26) | 22 §5; 03 N26 |

### Sections 8 to 11

| Chapter | Gap | Status |
| --- | --- | --- |
| 11 | The closed set of `conversations.tool_variant` values is not listed. | 11 §4.4 step 3 (default) |
| 11 | Budget limits of the second period row per key (`evaluation` per day, the others per month), and whether an operator's raise or pause carries into the next period. | 11 §4.11 (default) |
| 11 | The search statement of 11 §4.7 has no market filter (ADV-050, BRN-009) and bounds prices by the primary-market range of `products`, not by the shopper's market. | 11 §4.7 |
| 11, 13 | `messages.source_document_ids` (ADV-077) point to `brain_items` rows that BRN-049 deletes after 90 days and to documents a candidate swap replaces, while conversations live 180 days by default. | 11 §5; 13 §5 |
| 13 | The run that opened the gate stays, but its simulated conversations are class `conversation` and disappear after the window; whether their transcripts must stay is open. | O43 (c); 13 §10 |
| 13 | Whether a replayed rehearsal conversation replaces its row or adds one, and whether it counts for the gate. | 13 §4.9 step 5 and condition 2; 03 `rehearsal_conversations.replay_of` |
| 12, 18 | Cart card `lines[]` carry no `recommendation_id`; the payload of widget events (`event_id`, `recommendation_id`, the conversation of `form.declined`) is not defined. | 12 §4.7, §4.10; 04 §2; 18 §4.5 |
| 16, 11 | `back_in_stock` needs the variants a customer asked about while unavailable; only `messages.tool_result` holds them. | 16 §4.2 (default: `advisor.askedUnavailable`, 11 §6) |
| 18 | `cost.ai_eur` sums non-test calls but lists the area `tests`; rehearsal and Try-it calls are `is_test`. | 18 §4.13 |
| 18 | Where `proof.change.measure` stores the before-and-after result of a Brain change without a suggestion. | 18 §4.9; `change_log.measurement` |
| 18 | The language of improvement-suggestion texts (report recommendations are German and English). | 18 §4.16 (the language of the store owner's account, else German) |
