# 17 — Messaging infrastructure

> **Owner of:** how a mail is built, sent and tracked — the mail provider port and its vendors, sending domains and their wizard, sender identities, link hosts, required headers, rendering (brand tokens, designs, blocks, lints), the catalogue of transactional mails, mail images, redirect links and click counting, provider webhooks and event processing, the triggers of automatic suppression, warm-up, pause rules, queue fairness and delivery idempotency.
> **Not here:** who gets which mail and why, drafts, approval, discount codes ([`16-outreach.md`](./16-outreach.md)); consent, the gate chain, what a suppression means, what the confirm, unsubscribe and data-request pages do ([`15-trust.md`](./15-trust.md)); link token format and signing keys ([`21-auth.md`](./21-auth.md)); notification types and digest content ([`19-admin-app.md`](./19-admin-app.md)); certificates and DNS hosting ([`40-infrastructure.md`](./40-infrastructure.md)); the sub-processor register ([`41-privacy-security.md`](./41-privacy-security.md)).

Vendor and mailbox-provider facts come from [`research/eu-email-delivery.md`](./research/eu-email-delivery.md) (15 and 16 December 2026). Most were seen as extracts, not at the source; section 10 lists what must be confirmed before a contract or adapter code.

## 1. Purpose and scope

`packages/mail` turns a mail document into a delivered, authenticated mail and reports what happened to it. It serves two streams that never share a domain or a pause: transactional mail from the platform domain, marketing mail from each shop's own subdomain. It decides nothing about recipients.

| Capability | Phase |
| --- | --- |
| Provider port, fault-injecting fake, adapters `scaleway` and `lettermint`; transactional stream; idempotent delivery; webhook intake, event processing, suppression triggers | P1 |
| Rendering: brand tokens, design `classic`, block model, lints, size budget, dark mode, text part | P1 |
| Transactional mails: confirmation, conversation summary, hand-over, weekly digest, staff notice, data-request notice, export ready, test mail | P1 |
| Default link host per shop, mail images | P1 |
| Sending-domain wizard, sender identities, marketing stream, redirect links with click counting, link host on the merchant's domain, warm-up, pause rules, adapter `ahasend`; sign-in link, invitation and Desk digest mails | P2 |
| Domain Connect; design `editorial`; text overrides per template in the app | P3 |
| Further shopper languages; inbound mail into the Desk; letters | P4 |

## 2. Concepts

| Term | Meaning |
| --- | --- |
| Stream | `transactional` or `marketing`. It fixes provider, From domain, headers and whether pause rules apply. |
| Delivery class | Queue priority: `critical` (confirmation, sign-in link, data request, export), `standard`, `digest`, `marketing`. |
| Sending domain | A subdomain of the merchant's domain, by default `post.<merchant domain>`, used only for the shop's marketing mail. |
| Delegation zone | The platform DNS zone `dns.{{link_domain}}`. Merchant records point into it; it points at the provider in use. |
| Link host | Host of every URL and image in a mail: `<shop-slug>.{{link_domain}}`, or `link.<sending domain>` once active. |
| Mail document | The JSON a mail is rendered from: design key, locale, address form and a list of blocks. A deterministic block takes its content from records and code, never from a model or free text. |
| Brand tokens | Logo, colours, font key and button shape of a shop, read from its storefront and editable (`brand_tokens`). |
| Mailbox group | The mailbox provider behind an address: `gmail`, `microsoft`, `yahoo_aol`, `gmx_webde`, `t_online`, `apple`, `other`. |

## 3. Requirements

### 3.1 Port, vendors and streams

- **MSG-001** [P1] Every call to a mail vendor must go through the `MailProvider` port; only `packages/mail` may import a vendor client.
- **MSG-002** [P1] The port must ship with the adapters `scaleway` and `lettermint` and a `fake` that can lose answers, return rate limits and repeat or reorder webhooks.
- **MSG-003** [P2] An adapter `ahasend` must pass the contract suite before the first marketing mail, because Scaleway forbids marketing mail and cannot be that stream's fallback.
- **MSG-004** [P1] Transactional mail must leave from `notify.{{domain}}`, never from a shop's sending domain, so a pause there cannot stop a confirmation mail.
- **MSG-005** [P2] Marketing mail must leave only from the shop's own sending domain in state `ready`; no shared marketing domain may exist.
- **MSG-006** [P1] Every send must switch the provider's open and click tracking off.
- **MSG-007** [P1] The provider of a stream must be the flag `mail.route.<stream>`; changing it must need no DNS change at any merchant.

### 3.2 Sending domains and identities

- **MSG-008** [P2] The wizard must propose a subdomain and never accept the registrable domain itself.
- **MSG-009** [P2] Every DNS record shown to a merchant must target the platform's name servers or delegation zone, unless a provider's check demands a direct value.
- **MSG-010** [P2] A sending domain must become `ready` only after the record checks, the provider's check and the loopback check have passed.
- **MSG-011** [P2] The loopback check must fail unless DKIM passes with `d=` equal to the From domain, `h=` covers `From`, `Subject`, `Feedback-ID` and both unsubscribe headers, and the body arrives unchanged.
- **MSG-012** [P2] A `ready` domain must be re-checked daily; three failed checks 10 minutes apart must pause the shop's marketing stream until a check passes.
- **MSG-013** [P2] The wizard must name the detected DNS host, show its steps, and state per record whether it is missing, wrong (with the value found) or correct.
- **MSG-014** [P2] The merchant must be able to mail the records to another person, who sees them and their live state on a read-only page without an account.
- **MSG-015** [P3] Where the DNS host accepts the platform's Domain Connect template, the wizard must offer it before the manual records.
- **MSG-016** [P2] A sender identity (display name, local part, reply address) must be resolved at send time; an invalid one must refuse the mail with `sender_identity_invalid` instead of falling back to another sender.
- **MSG-017** [P2] A reply address must be confirmed by a `POST` from a link mailed to it before a marketing mail uses it.

### 3.3 Building a mail

- **MSG-018** [P1] A mail must be rendered only from a mail document of the blocks of section 4.7; no path may accept HTML from a model, a merchant or a file.
- **MSG-019** [P1] Product names, prices, images, codes, deadlines, the footer and every link must come from deterministic blocks that editable text can neither change nor remove.
- **MSG-020** [P1] Every shopper-facing mail must end with exactly one legal footer carrying the shop's imprint lines; without them the mail is refused with `mail_footer_incomplete`.
- **MSG-021** [P2] Every marketing mail must carry `List-Unsubscribe` with one HTTPS URL, `List-Unsubscribe-Post: List-Unsubscribe=One-Click`, `Feedback-ID` and a visible unsubscribe link, or be refused with `mail_header_missing`.
- **MSG-022** [P1] HTML above 90,000 bytes must be refused with `mail_too_large`, because Gmail clips at 102 KB and would hide the footer.
- **MSG-023** [P1] Every mail must have a text part, generated from the document, that contains every link of the HTML part.
- **MSG-024** [P1] A mail must reference no remote font, style sheet or script, and every image URL must be `https` on the shop's link host.
- **MSG-025** [P1] A greeting without a known first name must be the neutral greeting of [`02-product.md`](./02-product.md), and a fallback text must never be a name.
- **MSG-026** [P1] The confirmation mail must contain no image, product, offer or promotional sentence, because the legal brief requires it free of advertising (LG Berlin II, 29 January 2025).
- **MSG-027** [P1] Brand tokens must pass format and contrast validation or fall back to defaults, and a later read must never overwrite a value a person set.
- **MSG-028** [P1] CI must render every template in every design, locale and address form, in light and forced dark, and fail on any lint error.

### 3.4 Links and images

- **MSG-029** [P1] A mail must contain no open pixel and no image URL that differs per recipient.
- **MSG-030** [P2] A redirect must take its target from the `links` row only; a target host outside the shop's allow-list must fail the render with `link_target_not_allowed`.
- **MSG-031** [P2] A click must be stored per recipient only if the gate result carries `click_measurement = 'person'`; otherwise only a counter shared by all recipients rises. Only at `person` does rendering add `attributes[_adv_link]=<token>` to cart-link targets and `advisor_ref=<token>` to other storefront targets, tokens minted by `proof.mintToken` (source `mail`, [`18-proof.md`](./18-proof.md)); each message records the product ids of its product and offer blocks.
- **MSG-032** [P1] Legal, unsubscribe, data-request, `mailto:` and `tel:` links and every link of a transactional mail must never pass through the redirect.
- **MSG-033** [P2] A `HEAD` request and a request matched by the scanner rules must be redirected but not counted.
- **MSG-034** [P1] Images must be copied to object storage as JPEG or PNG, at most 1,200 px wide, and served for 24 months after the last mail that references them.

### 3.5 Delivery

- **MSG-035** [P1] `mail.deliver` must be the only caller of `MailProvider.send` and must pass the idempotency key `msg_<message id>`, identical on every retry.
- **MSG-036** [P1] A message a provider accepted must never be sent again or moved to an earlier state.
- **MSG-037** [P1] An unknown outcome must be resolved by a same-key retry or a lookup; failing both, the message becomes `uncertain` and is never re-sent automatically.
- **MSG-038** [P1] `mail.deliver` must check the suppression list in the transaction that claims the message and refuse with `recipient_suppressed`.
- **MSG-039** [P2] `mail.deliver` must refuse a marketing message whose gate check is older than 60 seconds (`gate_stale`) or whose content hash differs from the approved one (`mail_content_changed`).
- **MSG-040** [P1] Transactional sends must have their own queue and reserved workers, so a marketing backlog never delays a confirmation mail.
- **MSG-041** [P1] All workers must share one token bucket per provider account, filled from `capacity_limits`.
- **MSG-042** [P1] At 70 % of a provider's monthly quota an alert must fire; at 95 % marketing sends must be held while transactional sends continue.
- **MSG-043** [P2] On the marketing queue a shop must not send twice in a row while another shop's message waits.
- **MSG-044** [P1] A test mail must go only to a member of the shop, be flagged `is_test`, and change no consent, figure or reputation counter.

### 3.6 Events, suppression and reputation

- **MSG-045** [P1] A provider webhook must be verified, stored in `webhook_inbox` under the provider's event id and acknowledged before processing; a duplicate must change nothing.
- **MSG-046** [P1] Events must set one first stamp per kind and move the status only up the ladder of section 4.10.
- **MSG-047** [P1] A hard bounce or a complaint must suppress the address in the transaction that records the event.
- **MSG-048** [P1] A policy rejection must never suppress the recipient, because it judges the sender.
- **MSG-049** [P1] A message accepted more than 24 hours ago without a final event must be looked up at the provider, because webhooks are a hint.
- **MSG-050** [P2] A new sending domain must follow the warm-up caps of section 4.11; a message above the cap must be held, never dropped.
- **MSG-051** [P2] Pause rules must count events per shop over rolling 30 days and must never pause the transactional stream.
- **MSG-052** [P2] A pause must be lifted only by a person with `mail.sending.manage` or an operator, resume at half the last cap, and be audited; an `operator_admin` must be able to pause a shop's marketing stream with a typed reason (reason `operator`), and only an `operator_admin` may lift such a pause.
- **MSG-053** [P2] Mail addressed to a sending domain must be forwarded to the identity's reply address and not stored.
- **MSG-054** [P4] An inbound reply must be matched to its outbound message by `In-Reply-To` or `References` only, never by sender address alone.
- **MSG-055** [P1] Every shopper mail template must have a text part equivalent to its HTML, `lang` on the root, a heading structure, alt text on every image, a contrast of at least 4.5:1 and buttons of at least 44 × 44 px, and its template tests must run axe on the rendered HTML.

## 4. Behaviour in detail

### 4.1 Vendors and routes

| Stream | From domain | Primary | Second | Switch |
| --- | --- | --- | --- | --- |
| `transactional` | `notify.{{domain}}` | `scaleway` — Scaleway Transactional Email, region `fr-par` | `lettermint`, route type `transactional` | Automatic for class `critical` after 60 seconds of definite refusals; otherwise by flag |
| `marketing` | `post.<merchant domain>` | `lettermint` — route type `broadcast`, one project per shop | `ahasend` — domain type `marketing` | By flag per shop, set by an operator; never automatic, because reputation is earned per provider |

- Default: these vendors, because the research brief found an EU-only data flow in writing for Scaleway and Lettermint only.
- Both providers of a stream stay verified for a domain. Each provider gets two DKIM selectors: `s1`, `s2` for the primary, `s3`, `s4` for the second; rotation uses each provider's own second selector.
- `ahasend` is switched on only after it confirmed in writing that mail data stays in the EU.

### 4.2 The port

```ts
// packages/mail/port.ts
export type Stream = 'transactional' | 'marketing';

export interface MailProvider {
  readonly key: 'scaleway' | 'lettermint' | 'ahasend' | 'fake';
  readonly caps: {
    streams: readonly Stream[];
    idempotencyWindowHours: number | null;   // null: keys are ignored
    lookupByReference: boolean;
    tenants: boolean;                         // project or sub-account per shop
    inbound: boolean;
    maxMessageBytes: number;
  };
  send(m: SendRequest): Promise<SendResult>;
  findByReference(tenant: TenantRef | null, messageId: string): Promise<ProviderMessage | null>;
  createTenant(shopKey: string): Promise<TenantRef>;
  createDomain(tenant: TenantRef | null, domain: string): Promise<ProviderDomain>;
  getDomain(ref: DomainRef): Promise<ProviderDomain>;   // records and their state
  deleteDomain(ref: DomainRef): Promise<void>;
  forgetRecipient(tenant: TenantRef | null, address: string): Promise<'done' | 'manual'>;
  forgetMessages(tenant: TenantRef | null, providerMessageIds: string[]): Promise<'done' | 'manual'>;  // records of sent mails
  verifyWebhook(rawBody: Uint8Array, headers: Headers): boolean;
  parseWebhook(rawBody: Uint8Array): ProviderEvent[];
}

export interface SendRequest {
  stream: Stream; tenant: TenantRef | null;
  idempotencyKey: string; messageId: string;   // ours, echoed in metadata
  from: { address: string; name: string }; replyTo: string | null;
  to: string;                                    // one recipient
  subject: string; html: string; text: string;
  headers: Record<string, string>;
  tracking: { opens: false; clicks: false };
}

export type SendResult =
  | { kind: 'accepted'; providerMessageId: string }
  | { kind: 'rejected'; reason: 'recipient_invalid' | 'recipient_blocked' | 'sender' | 'content' | 'quota' | 'auth' }
  | { kind: 'rate_limited'; retryAfterMs: number }
  | { kind: 'unknown'; cause: 'timeout' | 'network' | 'server_error' };

export interface ProviderEvent {
  eventId: string; messageId: string | null; providerMessageId: string;
  type: 'accepted' | 'delivered' | 'deferred' | 'bounced' | 'complained'
      | 'unsubscribed' | 'suppressed' | 'failed' | 'inbound';
  bounceClass?: 'hard' | 'soft' | 'policy';
  smtpStatus?: string; occurredAt: string;
}
```

`send` times out after 30 seconds; no answer by then is `unknown`. The contract suite in `packages/mail/contract` runs every adapter against recorded vendor responses, and nightly against the vendor's sandbox as a scheduled pipeline of [`42-quality.md`](./42-quality.md). The `fake` answers by address: a local part starting with `bounce` gives a hard bounce, `soft` a soft bounce, `complaint` an accepted mail followed by a complaint event; nothing addressed to a `.invalid` domain leaves it.

### 4.3 Names and DNS

The registrable domain is derived from `shops.primary_domain` with the Public Suffix List. A shop whose only domain ends in `myshopify.com` cannot send marketing mail (`needs_own_domain`).

**Mode `delegation`** (preferred): the merchant adds two `NS` records for `post` naming the platform's name servers. The platform hosts the zone `post.<merchant domain>` and writes every record itself. After a removal or the purge the zone is parked, not deleted (section 8, Dangling DNS).

**Mode `records`** (DNS hosts without subdomain delegation): eight records. `<dk>` is `sending_domains.dns_key`, 12 random base32 characters.

| Name at the merchant | Type | Target | Purpose |
| --- | --- | --- | --- |
| `s1._domainkey.post` to `s4._domainkey.post` | CNAME | `s1.<dk>.dkim.dns.{{link_domain}}` to `s4.…` | DKIM with `d=post.<merchant domain>`: `s1`, `s2` the primary's, `s3`, `s4` the second's |
| `bounce.post` | CNAME | `<dk>.bounce.dns.{{link_domain}}` | Return path; SPF aligned in relaxed mode |
| `_dmarc.post` | CNAME | `<dk>.dmarc.dns.{{link_domain}}` | DMARC record managed by the platform |
| `link.post` | CNAME | `<dk>.link.dns.{{link_domain}}`, which points at `ingress.{{link_domain}}` ([`40-infrastructure.md`](./40-infrastructure.md)) | Link host on the merchant's name |
| `post` | MX 10 | `mx.dns.{{link_domain}}` | Makes the From domain resolvable; inbound (section 4.13) |

- DMARC is `v=DMARC1; p=none` during warm-up and `p=quarantine` after 30 days at the full cap without a pause. The deprecated `pct` tag is never written.
- `link.post.<merchant domain>` becomes a `link_hosts` row, `active` once its certificate exists ([`40-infrastructure.md`](./40-infrastructure.md)). Marketing mail uses it from then on.
- Default: transactional mail always uses `<shop-slug>.{{link_domain}}`, because its links must survive a merchant deleting DNS records.
- A link host that ever carried a mail keeps answering while the shop exists.

**Platform domain `notify.{{domain}}`** (records in OpenTofu, zone `{{domain}}` of project `prod`, [`40-infrastructure.md`](./40-infrastructure.md) 4.2):

| Name | Type | Content | Purpose |
| --- | --- | --- | --- |
| The DKIM names Scaleway and Lettermint each return | As returned | Each provider's DKIM key | DKIM with `d=notify.{{domain}}` for both providers |
| `notify`; the return-path name Lettermint returns | TXT; CNAME | Scaleway's SPF include; Lettermint's return path | SPF aligned in relaxed mode for both providers |
| `_dmarc.notify` | TXT | `v=DMARC1; p=none; rua=<the address of to-verify item 7>`; `p=quarantine` after 30 days without a failure | DMARC |
| `notify` | MX | The inbound route of section 4.13, or a null MX | Makes the From domain resolvable |

Both providers are verified for `notify.{{domain}}` before P1. Warm-up: from 6 weeks before the first pilot, daily sends through both providers to the team's own mailboxes at Gmail, Outlook.com, GMX, WEB.DE and T-Online.

### 4.4 The sending-domain wizard

Target: 20 to 30 minutes at the DNS host, plus waiting. Screen `/app/settings/sending`; permission `mail.sending.manage`. The wizard is one component of `packages/ui` that the outreach wizard of [`20-onboarding.md`](./20-onboarding.md) embeds in `/app/setup/outreach` with the same state, so progress made in one place shows in the other.

1. **Explain** (copy in section 7).
2. **Propose** the first label of `post`, `nachricht`, `hallo` (English shops: `post`, `hello`, `notes`) with no DNS record at or below it. A typed label must match `[a-z0-9-]{2,20}` and not be `www`, `mail`, `email` or `shop`.
3. **Detect the DNS host** by matching the domain's `NS` records against `packages/mail/dns-hosts.json` (per host: name, name-server suffixes, delegation support, Domain Connect support, record-name convention, help page). The host row picks the mode; no match gives mode `records` with generic steps.
4. **Create.** Insert `sending_domains` (`pending_dns`); create provider tenant and domain through the port, idempotent on the row id; write the delegation zone; store the record set.
5. **Show the records**: type, name written the way this host expects, value, copy button, state; beside them this host's steps with screenshots. From P3 the Domain Connect button comes first.
6. **Hand-off.** "Send to my IT contact" takes an address; `dns_handoff` carries the records as text and a link to `app.{{domain}}/setup/dns/<token>`, valid 30 days.
7. **Poll.** `mail.domain.verify` asks the authoritative name servers, not a cache: every 60 seconds for 30 minutes after the page was opened or "Check now" pressed, every 15 minutes for 24 hours, hourly until day 14, then `stalled`. Staff notices (notification type `mail.domain`) follow after 24 hours and 7 days.
8. **Diagnose.** A wrong record shows the value found and the value expected, with separate messages for the domain appended twice, a proxied CNAME and a missing underscore label.
9. **Provider check** (`verifying`): poll `getDomain` until the provider reports the domain verified.
10. **Loopback check** (`auth_check`): send a probe from the new domain to `<nonce>@probe.{{link_domain}}`, an inbound route at the provider that did not send it. Verify the raw message received with a DKIM, SPF and DMARC library and apply MSG-011. No arrival within 10 minutes fails the step.
11. **Identity**: display name (default: shop name), local part (default `beratung`, English `hello`; never `noreply`), reply address (default: the shop contact address). `reply_address_confirm` is sent; its link `/setup/reply/<token>` is valid 7 days and once.
12. **Test mail** to the signed-in member, rendered like a customer mail. The screen shows the results and the warm-up plan in plain words. The domain is `ready`.

`sending_domains.status`: `pending_dns` → `verifying` → `auth_check` → `ready` ⇄ `dns_failing`; `stalled` from `pending_dns`; `removed` on request or purge, after which the provider domain is deleted.

### 4.5 Delivery

1. The caller inserts the `outbound_messages` row (`queued`) with stream, template key, delivery class, recipient, document and content hash. In the same transaction it enqueues `mail.message.send` (transactional) or `outreach.message.send` (marketing; chapter 16 runs the gate chain, stamps `gate_checked_at`, then calls `mail.deliver`).
2. **Claim**, one tenant transaction: check suppression; for marketing also domain state, identity, pause, send window, cap, gate age and content hash; insert the `links` rows; set `sending`, `attempt + 1`, `claimed_at`. A refusal sets `refused` with its code. A hold (pause, window, cap) changes nothing and returns `held` with a time.
3. **Send**, outside any transaction: render, lint, take a token from the provider bucket, call `send`. The provider bucket is `rate_limit_hit('mail.provider', '<provider>:<account>', <limit>, '1 second')`, called directly, without the in-process counter of [`21-auth.md`](./21-auth.md) 4.10; `<limit>` is the `capacity_limits` value `mail.<provider>.sends_per_second`, read at most every 60 seconds. A refusal returns the message to `queued` with `not_before` at the next window.
4. **Record**, one short transaction:

| Outcome | Action |
| --- | --- |
| `accepted` | `accepted`, provider, provider message id, `accepted_at`; HTML and text stored with link tokens removed (section 8), except for secret templates |
| `rejected` | `failed` with the reason; `recipient_invalid` also suppresses the address |
| `rate_limited` | Back to `queued` with `not_before` from the provider answer |
| `unknown` | Stays `sending`; `mail.message.reconcile` takes over |

5. **Reconcile** takes rows in `sending` older than 60 seconds, including a crashed worker's. With provider idempotency it retries under the same key: back-off 20 seconds to 5 minutes, at most 30 attempts, none within the last hour of the key window (Lettermint: 24 hours). Without it (Scaleway) it calls `findByReference` twice, 15 minutes apart. Still unresolved, a tolerant template (section 4.8) is sent again; any other becomes `uncertain`, alerts, and waits for a person.

The content hash covers the document with send-time values (code, link tokens) blanked. A price or availability that changed after approval returns the mail to review.

**Headers.** `<shop key>` is 10 base32 characters derived from the shop id; `<sender id>` is the constant `{{product_name}}` in lower case.

| Header | Marketing | Transactional to shoppers | To staff |
| --- | --- | --- | --- |
| `From` | Identity at the sending domain | `"<shop name>" <<shop-slug>@notify.{{domain}}>` | `"{{product_name}}" <team@notify.{{domain}}>` |
| `Reply-To` | The identity's confirmed address | `mail.reply_to` | `support@{{domain}}`; hand-over: the shopper's address |
| `Message-ID` | `<message id>@<From domain>`, where the provider allows it | same | same |
| `List-Unsubscribe` | `<https://<link host>/u/<token>>` | — | — |
| `List-Unsubscribe-Post` | `List-Unsubscribe=One-Click` | — | — |
| `Feedback-ID` | `<play or campaign key>:mkt:<shop key>:<sender id>` | `<template key>:txn:<shop key>:<sender id>` | same |
| `X-Auto-Response-Suppress` | `OOF, AutoReply` | `All` | `All` |

`To` holds one address; `Cc` and `Bcc` are never used. Only `Message-ID` identifies the message. The AI marker header `X-AI-Generated` (`assisted; reviewed=human`, from P4 also `generated; reviewed=sample`) is set from `outbound_messages.ai_generated`, and `generated; reviewed=none` from a transactional template's `model_text` (4.8), listed in the DKIM `h=` tag and mirrored in the HTML part, as [`41-privacy-security.md`](./41-privacy-security.md) 4.13 defines. No `mailto:` unsubscribe exists before P4.

### 4.6 Sender identities

At most 5 per shop, one default; local part `[a-z0-9._-]{1,40}`. Address, display name and reply address belong to chapter 16's approval fingerprint, so a changed identity returns approved mails to review.

### 4.7 Rendering

`mail.render(document, context)` is pure: validate the document against the block vocabulary → MJML of the design → HTML → lints → text part. The same input gives the same bytes. Designs are code modules in `packages/mail/designs`: `classic` (P1) and `editorial` (P3), both one 600 px column. A shipped design key is final; a redesign gets a new key.

**Brand tokens.** The group `mail` of `brand_tokens.tokens`; the group `widget` belongs to [`12-widget.md`](./12-widget.md). Value order: set by a person, read from the theme, Shopify's brand settings, default.

| Token | Default | Rule |
| --- | --- | --- |
| `logo_key`, `logo_dark_key` | None: the shop name as text | At most 200 px wide; without a dark logo the logo sits on a white plate |
| `color_accent`, `color_button_text` | `#1f2937`, `#ffffff` | Below 3 : 1 the button text becomes black or white, whichever reads |
| `color_text`, `color_heading`, `color_link` | `#111827`, `#111827`, the accent | Below 4.5 : 1 on `color_card` the default is used |
| `color_background`, `color_card` | `#f4f4f5`, `#ffffff` | `#rrggbb` only |
| `font`, `button_shape` | `sans`, `rounded` | `sans` (Arial), `humanist` (Verdana), `serif` (Georgia); `square`, `rounded`, `pill` |

The app holds no theme scope, so the widget loader reads the theme. When the bootstrap response carries `brand_probe: true`, the loader posts the computed styles of body, first heading, first primary button, first link and the header logo to `POST /v1/widget/brand-probe`, without personal data. The server asks when no probe exists, every 30 days, and on "Read again". The logo is fetched by the worker job `brand.logo.fetch`, never by `edge`, which only enqueues it with the probe's `logo_url`. Allowed URLs: `https://cdn.shopify.com/…` and `https://<the shop's primary or myshopify domain>/cdn/shop/…`; no redirects; every resolved address must be public (no private, loopback or link-local range); at most 2 MB and 5 seconds. Only PNG, JPEG or WebP by content sniffing, never SVG; the image is decoded and re-encoded to PNG at most 400 px wide, without metadata, before storage. The stored copy is served only from our hosts, each with a fixed `Content-Type: image/png` and `X-Content-Type-Options: nosniff`: `/m/<content hash>` in mails (4.9) and `https://api.{{domain}}/widget/assets/<shop_id>/<sha256>.png` in the widget ([`12-widget.md`](./12-widget.md) 5.3). An upload [P3] passes the same decoding and re-encoding.

**Blocks.**

| Block | Content | Source | Editable |
| --- | --- | --- | --- |
| `header` | Logo or shop name, linked to the storefront | Brand tokens | no |
| `greeting` | Salutation in the shop's address form, or the neutral greeting | Customer record | no |
| `prose` | Paragraphs, bold, bullet lists, links; at most 2,500 characters | Draft or template text | yes |
| `products` | 1 to 3 cards: image, title, price with the price note, button | Catalog mirror, read at send | no |
| `offer` | Code, benefit, conditions, deadline as a date | `discount_codes`, minted at send (chapter 16) | no |
| `button`, `advisor_link` | One call to action; the invitation to continue with the advisor | Template, settings | label only |
| `transcript`, `facts` | Up to 20 turns of a conversation; label–value rows | `messages`, caller | no |
| `signature` | Name and role of the sender | Identity, member | no |
| `legal_footer` | Imprint lines, reason line, unsubscribe, data request, privacy link | Settings, consent record | no |

- `prose` is a restricted Markdown. HTML in it is escaped, never parsed.
- A product sold out at send is dropped; a `products` block left empty is dropped with its heading. Both change the content hash.
- A deadline is a date ("Gültig bis 15.11.2027" / "Valid until 15 November 2027"), never a remaining time or a countdown image, because a mail is read days after rendering.
- Footer variants and copy: section 7.

**Lints.** An error blocks the send (`mail_lint_failed`) and fails CI; a warning shows in the preview.

| Level | Rules |
| --- | --- |
| Error: structure | HTML above 90,000 bytes; subject empty or above 150 characters; not exactly one footer, or footer not last; a text part lacking a link of the HTML part; an empty name in a greeting ("Hallo ,") |
| Error: resources | An image without numeric `width` (at most 600) or `alt`, not `https` on the link host, or WebP, AVIF or SVG; `<link>`, `<script>`, `<form>`, `<base>`, `<iframe>`, `@import`; a URL with `http:`, `javascript:` or `data:`; a leftover `{{` or `%7B%7B` |
| Error: Outlook and dark mode | Padding on `<p>` or `<span>`; a button that is not a table cell with `bgcolor`; `flex`, `grid`, `position`, `background-image`; a font stack whose first family is not Windows-safe; the 96-DPI Outlook head missing; a text cell without explicit colour and background |
| Warning | HTML above 80,000 bytes; subject above 60 characters, mostly capitals or with two "!"; no preheader; more than 30 links; contrast below 4.5 : 1 |

**Dark mode.** The head declares `color-scheme: light dark`. Code derives a dark palette (card `#18181b`, text `#f4f4f5`, accent lightened to 4.5 : 1) for `prefers-color-scheme: dark`. Clients that re-colour by themselves cannot be steered; explicit colour pairs keep the result legible.

**Text part.** Reading order; a link as "label: URL"; a product as "name — price" plus link; the full footer; lines wrapped at 78 characters. **Preview** is the same function with `mode: 'preview'`: links are inert and nothing is minted.

### 4.8 Transactional mails

Mails to shoppers follow PRD-023 and `brand.address_form`; mails to staff use the member's locale (`de`, `en`). "Secret": the body holds a live token and is never stored. "Tolerant": a duplicate is harmless. Each template declares `model_text` (default `false`); a template whose body renders a model-written field declares `true` and its mail carries the AI marker of [`41-privacy-security.md`](./41-privacy-security.md) 4.13 (P1: `conversation_summary`); `test_mail` follows the template tested.

| Key | Trigger (owner chapter) | Recipient | Class | Footer | Cap per address | Phase |
| --- | --- | --- | --- | --- | --- | --- |
| `doi_confirm` | A `doi_requests` row (15) | The address entered | critical, tolerant | service | chapter 15 | P1 |
| `conversation_summary` | The shopper asks in the widget (11) | The address typed | standard | service | 2 a day per shop | P1 |
| `handover_team` | `advisor.handover.requested` (11, 19) | Hand-over address (`advisor.handover.address`), subscribed members | standard | staff | — | P1 |
| `digest_weekly`, `digest_desk` | `outreach.digest.send` (19) | Subscribed members | digest | staff | 1 per run | P1, P2 |
| `staff_notice` | `platform.notification.send` (19) | Members by type | standard; critical for legal and billing | staff | chapter 19 | P1 |
| `data_request_notice` | `trust.dsr.process` (15) | The requester | critical, secret | service | — | P1 |
| `export_ready` | `trust.export.build`, `shop.offboard` (15, 21) | Owners | critical, secret | staff | 3 a day | P1 |
| `signin_link`, `invitation`, `email_change` | Chapter 21 | The account address; for `email_change` the new address (AUT-070) | critical, secret, tolerant | staff | chapter 21 | P2 |
| `reply_address_confirm` | An identity is saved | The reply address | standard, secret | external | 3 a day | P2 |
| `dns_handoff` | The wizard | The address typed | standard | external | 5 a day per shop | P2 |
| `test_mail` | Wizard or preview | The requesting member | standard | as the template tested | 20 a day per shop | P1 |
| `onboarding_welcome`, `onboarding_draft_ready`, `onboarding_reminder`, `onboarding_live` | The set-up mails of [`20`](./20-onboarding.md) 4.12, through `platform.notification.send` | As 20 says | standard | staff | `onboarding_reminder`: 2 per step | P1 |
| `support_received` | `platform.support_request.created` ([`31`](./31-docs.md)) | The requesting member | standard | staff | — | P1 |
| `support_forward` | `platform.support.forward` (31) | `SUPPORT_MAILBOX` | standard | staff | — | P1 |
| `incident_notice` | A `critical` status post (31 4.15) | Owners and admins of every affected shop | critical | staff | 1 per post | P1 |
| `security_incident_notice` | An `incident_notices` row for the shop ([`41`](./41-privacy-security.md) 4.11; notification `security.incident` of 19) | Owners and admins of the shop | critical | staff | 1 per notice version | P1 |
| `incident_person_notice` | `notify` on the ops console's `/incidents`, where the platform is controller ([`41`](./41-privacy-security.md) 4.11 step 6) | Affected staff users, operators or website requesters | critical | staff; external for website requesters | 1 per person and incident | P1 |
| `switching_notice` | `announce_switch` and `trust.switching.remind` ([`41`](./41-privacy-security.md) 4.17) | Owners and admins; the reminder owners only | critical | staff | 1 per notice and 1 reminder | P1 |
| `site_request_ack` | `site.request.notify` ([`30`](./30-site.md)) | The address typed in the website form | standard | service | 1 per address per 24 hours | P1 |
| `site_request_team` | `site.request.notify` (30) | `hello@{{domain}}` | standard | staff | — | P1 |

- `doi_confirm` has a plain layout: shop name as text, the consent text of chapter 15, one button, the footer. When the provider accepts it, the send step reports the acceptance to Trust in the same transaction, so the `doi_requests` row turns `sent` and the consent `pending` (TRU-010); a refusal, failure, `uncertain` or `cancelled` outcome reports `failed`. Its `outbound_messages` row belongs to the retention class `consent_evidence` of chapter 15, not to the class of other mails.
- `conversation_summary` holds the transcript and the products recommended in it; no offer, no further product.
- Default: no mail confirms an unsubscribe, because a further mail to someone who just left is unwelcome.
- Mails without a shop (`signin_link`, `email_change`; `staff_notice` to an operator; `incident_person_notice` to a staff user or operator) are recorded in `platform_messages`; an `invitation` has a shop and stays in `outbound_messages`.
- `support_forward` carries the redacted text of the request (DOC-042) and the subject `[S-<number>] <category> · <shop domain>`; `incident_notice` uses the subject „Störung bei {component} – aktueller Stand“ / "Disruption affecting {component} – current state" ([`31`](./31-docs.md) 7).
- `site_request_ack` and `site_request_team`, and an `incident_person_notice` to a website requester, are sent under the internal shop (`shops.is_internal`); the team mail carries only the request's reference, its kind and a link to `/requests` in the ops console, never the sender's details.

### 4.9 Links and images

| Link | Form | Counted |
| --- | --- | --- |
| Storefront target in a marketing mail (product, cart, collection, advisor) | `/r/<token>` | Per person or shared counter (MSG-031) |
| Unsubscribe, data request, confirm | `/u/`, `/d/`, `/c/<token>` | Never |
| Imprint, privacy, `mailto:`, `tel:`; every link of a transactional mail | Direct | Never |

- Allowed target hosts: the shop's `primary_domain`, `myshopify_domain`, link hosts, and `mail.link_allowed_hosts`.
- `/r/<token>` answers `302` to the stored target plus `utm_source=<sender id>` (4.5), `utm_medium=email` and `utm_campaign=<play or campaign key>`; none holds a person or message id. Chapter 18's attribution parameter is added only at level `person`.
- The response sets `Referrer-Policy: no-referrer` and `Cache-Control: no-store`. A valid token whose row is gone leads to the storefront's home page.
- Scanner rules: no count for `HEAD`, for a user agent on the list in `packages/core`, or when three different links of one message are requested within 5 seconds.
- Only `href` values of `<a>` are rewritten. The PoC once counted a font style sheet as clicks.

| Image class | Path | Served until |
| --- | --- | --- |
| `brand` (logos) | `/m/<content hash>` | The shop is purged |
| `product` (copied at render) | `/m/<content hash>` | 24 months after the last referencing mail |
| `design` (icons of a design) | Static files of the release | Always |

Images are re-encoded with metadata stripped. `/m/` answers with `Cache-Control: public, max-age=31536000, immutable` and no cookie; an expired key answers `404`, so the client shows the `alt` text. The edge logs neither IP address nor user agent for `/m/`, so an image request cannot serve as an open signal.

### 4.10 Events

`POST /webhooks/mail/<provider>`: verify (AUT-038), then find the event's message inside `db.asPlatform('mail.event_match')` by the echoed message id (our row id, sent as the provider's reference), else by the provider message id stored at acceptance, on `outbound_messages` or `platform_messages`. A match on `outbound_messages` gives the shop; an event of a `platform_messages` row and an unmatched event go under the internal shop. Insert into `webhook_inbox` under that shop with key `<provider>:<event id>` (or a body hash), answer `200`. `mail.event.process` maps each event with the adapter's table; an event of a `platform_messages` row stays a platform row: it sets only that row's status and stamps, and writes no `message_events` row and no shop's suppression. An event is matched by the echoed message id, else the provider message id, never by address; an unmatched one is kept 30 days and counted. In the transaction that processes an event (an unmatched one at once), `mail.event.process` reduces its `webhook_inbox.payload` to ids: the provider's event id, the provider message id, our message id and the normalised event type; no address stays in the inbox.

| Normalised event | On `outbound_messages` | Further effect |
| --- | --- | --- |
| `delivered` | `delivered_at`; status `delivered` | — |
| `deferred` | `first_deferred_at` | Counter per mailbox group |
| `bounced`, `hard` (mailbox or domain does not exist) | `bounced_at`; status `bounced` | Suppress, reason `hard_bounce`; event `mail.message.bounced` |
| `bounced`, `soft` (full mailbox, temporary fault, provider gave up) | same | Third within 30 days, on different days: suppress 90 days, reason `soft_bounce_repeated` |
| `bounced`, `policy` (rejection naming authentication, reputation or content) | same | No suppression; feeds the pause rules |
| `complained` | `complained_at` | Suppress for good, reason `complaint`; event `mail.message.complained`, on which chapter 15 withdraws the consent |
| `unsubscribed` (provider-hosted link, if it cannot be switched off) | — | `trust.applyConsent`, source `provider` |
| `suppressed` (the provider's own list) | Status `failed` | Suppress for marketing, reason `provider_block` |
| `failed` | Status `failed` | — |

Status ladder: `queued` < `sending` < `accepted` < `delivered` < `bounced`; `refused`, `failed`, `uncertain` and `cancelled` are final. Suppression is written through `trust.suppress` (chapter 15); provider lists are only a second net. Erasure calls `forgetRecipient` per provider; `manual` opens an operator task (open point and default in [`15-trust.md`](./15-trust.md) 10).

### 4.11 Warm-up and pause rules

Shops send from the provider's shared, warm IP addresses. Mailbox groups come from the domain list in `packages/core/mailbox-groups.ts`. In stages 1 and 2 chapter 16 puts recipients with a purchase or opt-in in the last 90 days first.

| Stage | Period | Daily cap per shop |
| --- | --- | --- |
| 1 | Days 1–3 | 20 |
| 2 | Days 4–7 | 50 |
| 3 | Week 2 | 100 |
| 4 | Week 3 | 200 |
| 5 | Week 4 on | 400, doubling weekly up to the AI-mail allowance of the period (`billing.getAllowance(shopId, 'ai_mails')`, [`22-billing.md`](./22-billing.md)) |

- In the first 14 days at most half the cap goes to one mailbox group.
- A step up needs a stage without a complaint, with fewer than 2 hard bounces, no policy rejection and no lasting deferrals.
- After 30 days without a marketing mail the shop restarts at stage 3.

| Signal (marketing stream, rolling 30 days) | Action |
| --- | --- |
| At least 2 complaints and at least 0.1 % of delivered | Pause the shop |
| At least 5 hard bounces and at least 1 % of sent | Pause the shop |
| A policy rejection naming authentication or reputation | Pause that mailbox group |
| The DNS check fails (MSG-012) | Pause the shop until green |
| Any of: 1 complaint; unsubscribes above 1 % of the last 200 delivered; deferrals above 10 % at one group for an hour | Halve the cap for 7 days |
| Provider account: complaints above 0.08 % of delivered in 7 days | Freeze every step-up; alert the operator |
| Provider account: above 0.2 % | Pause all marketing; alert |

Default: the freeze and the pause of a provider account are its open operator alerts (`mail.provider_step_up_frozen`, `mail.provider_paused`, under the internal shop); step-ups and marketing sends of the shops on that provider check them, and an operator lifts them by resolving the alert.

`mail.reputation.evaluate` runs hourly per shop and after every complaint or policy rejection. The hard-bounce rate is 1 %, not the research brief's 2 %, to match the Certified Senders Alliance's ceiling. A second pause within 30 days is lifted only by an operator. A lift (MSG-052; ops console intent `lift_sending_pause`) is audited as `mail.sending_pause.lifted`. An `operator_admin` pauses a shop's marketing stream for a breach of the terms ([`30-site.md`](./30-site.md) 4.7) with the console intent `impose_sending_pause` and a typed reason: the pause has reason `operator` and the case reference in `evidence`, it is audited as `mail.sending_pause.imposed`, the owners get the notification `platform.restriction` ([`19-admin-app.md`](./19-admin-app.md) 4.7), and only an `operator_admin` lifts it (MSG-052).

### 4.12 Queues and limits

- Two queues: transactional (`mail.message.send`, priority by delivery class, at least 2 reserved worker slots) and marketing (`outreach.message.send`).
- Marketing: the fairness group is the shop; one message of a shop at a time, at least 2 seconds apart. Default send window `mail.send_window`: Monday to Saturday, 08:00 to 20:00 shop time; outside it messages are held.
- `capacity_limits` rows per provider account: `mail.<provider>.sends_per_second` (5 until measured), `mail.<provider>.monthly_quota`, `mail.<provider>.domains`. Scaleway's default quota of 10,000 mails a month is raised by ticket before the first pilot, and every quota before Black Week (O19).

### 4.13 Inbound mail and letters

**P2.** Replies normally go straight to the reply address. Mail sent to the sending domain itself reaches the provider's inbound route; `mail.inbound.forward` re-wraps it for the identity's reply address. It forwards only mail that passes SPF or DKIM aligned with its From domain and carries no spam or virus verdict where the provider supplies one; other mail is dropped, counted and not stored. Attachments are removed and listed by name and size. The display name is fixed, „Weitergeleitet über {{product_name}}“ ("Forwarded via {{product_name}}") in the shop's language; the original sender stands in the first body line and in `Reply-To`. Forwards leave from `forward@fwd.notify.{{domain}}`, a subdomain with its own DKIM key (records as for `notify.{{domain}}`, 4.3), so their reputation stays separate. Default: the raw message waits in `webhook_inbox.payload` only until the provider accepts the forward, when `mail.inbound.forward` nulls the payload; the row stays 30 days against duplicates, and nothing else is stored. At most 50 forwards a day per shop.

**P4.** Inbound replies become Desk items (chapter 16). This chapter adds the table `inbound_messages` (the sender address encrypted, like `outbound_messages.recipient`), matching by MSG-054, HTML sanitising and a `mailto:` unsubscribe address.

**Letters (P4).** Letters get their own port `LetterProvider` in `packages/mail/letters`. Where the postal address may come from is an open owner decision (section 10): the mirror stores no street, postal code or city (CUS-003), so letters stay blocked and nothing stores a street address until the owner decides. Further rules from the PoC: the order row exists before submission and is the idempotency anchor; every letter passes the gate chain with the postal rules of chapter 15; a postage budget per shop caps spending. The vendor is open (section 10).

**PoC reference:** `docs/EMAIL_DESIGNS.md` (rules for every design, Outlook), `docs/EMAIL_TEMPLATES.md` §2 and §4 (block vocabulary, validation, first-name fallbacks), `docs/CAMPAIGNS.md` §9.3–9.5 and "Delivery: bounces and complaints", `src/lib/email-outlook.mjs`, `src/lib/mail-template-doc.mjs`, `src/lib/mailing-checks.mjs`, `src/lib/mailing-core.mjs`, `src/lib/email-delivery-events.mjs`, `src/lib/sender-identities.mjs`, `src/lib/first-name-fallback.mjs`.

## 5. Data

pii class in brackets where it is not `none`. Exact shapes: [`03-data-model.md`](./03-data-model.md).

| Table | Columns | Keys, retention |
| --- | --- | --- |
| `sending_domains` | `shop_id`, `id`, `domain`, `label`, `dns_key`, `mode`, `dns_host_key`, `status`, `records` (jsonb: expected and found), `provider_refs` (jsonb), `provider_credentials` (encrypted), `auth_result` (jsonb), `handoff_token_hash`, `handoff_expires_at`, `dmarc_policy`, `warmup_stage`, `warmup_stage_since`, `daily_cap`, `failed_checks`, `verified_at`, `last_checked_at` | One not `removed` per shop; `domain` and `dns_key` unique across all shops; a `dns_key` is never reused; kept until purge |
| `sender_identities` | `shop_id`, `id`, `sending_domain_id`, `local_part`, `display_name`, `reply_to` [contact; plain, the merchant's address], `reply_token_hash` (cleared by the confirming `POST`), `reply_expires_at` (7 days), `reply_confirmed_at`, `is_default`, `status` (`pending`, `active`, `archived`) | Unique `(shop_id, local_part)` among active; archived, never deleted |
| `link_hosts` | `shop_id`, `id`, `host`, `kind` (`platform`, `merchant`), `status` (`pending_dns`, `pending_certificate`, `active`, `retired`), `use_for_marketing` | `host` unique across all shops; looked up by `db.asPlatform('mail.link_host_lookup')`, cached 60 seconds |
| `mail_templates` — a shop's version of a template | `shop_id`, `id`, `template_key`, `version`, `design_key`, `overrides` (jsonb: text slots per locale), `status` (`draft`, `active`, `archived`), `created_by` | Unique `(shop_id, template_key, version)`; one `active` per key; a save names the expected version, else `409 version_conflict`; never deleted. Without a row the platform default in code applies |
| `brand_tokens` | `shop_id`, `tokens` (jsonb, groups `widget` and `mail`), `sources` (jsonb per token), `probed_at`, `probe_requested_at`, `version`, `updated_by` | One row per shop |
| `mail_images` (new) — images mails reference | `shop_id`, `id`, `key`, `class`, `storage_path`, `width`, `height`, `bytes`, `last_referenced_at` | Unique `(shop_id, key)`; object under `shops/<shop_id>/mail/`; removed by `mail.image.sweep` |
| `sending_pauses` (new) — pauses and halved caps | `shop_id`, `id`, `scope` (`shop`, `mailbox_group`), `mailbox_group`, `reason` (pause: `complaints`, `hard_bounces`, `policy_rejection`, `dns_failing`, `operator`; halved cap: `single_complaint`, `unsubscribes`, `deferrals`), `evidence` (jsonb: counts only; the case reference for `operator`), `cap_before`, `started_at`, `ends_at` (a halved cap: 7 days on), `lifted_at`, `lifted_by`, `lifted_by_kind` (`member`, `operator`, `system`) | Kept 24 months |
| `platform_messages` (new, platform table) — mails without a shop | `id`, `user_id`, `template_key` (`signin_link`, `email_change`, `staff_notice`, `incident_person_notice`), `recipient` [contact; plain, staff contact], `email_hash`, and the delivery columns below | On the allow-list because the recipient is an account or operator, not a shop's person; deleted after 30 days |
| `parked_zones` (new, platform table) [P2] — parked delegation zones (section 8) | `domain`, `created_at`, `last_checked_at` | Primary key `domain`; on the allow-list because the row outlives the purge; deleted by `mail.domain.delegation_check` once the parent no longer delegates |

Columns this chapter needs on tables of chapter 16:

- `outbound_messages`: `stream`, `template_key`, `delivery_class`, `is_test`, `recipient` [contact; encrypted `bytea` in every row], `email_hash`, `mailbox_group`, `sender_identity_id`, `link_host_id`, `document` [content], `content_hash`, `subject`, `html`, `text` [content], `bytes`, `status`, `refusal_code`, `attempt`, `claimed_at`, `not_before`, `gate_checked_at`, `provider`, `provider_message_id`, `accepted_at`, `delivered_at`, `first_deferred_at`, `bounced_at`, `bounce_class`, `complained_at`. Index `(shop_id, status, not_before)`; unique `(provider, provider_message_id)` and `(id)`, read only through `db.asPlatform('mail.event_match')`; unique `(shop_id, approval_id)`.
- `message_events`: `outbound_message_id`, `type`, `bounce_class`, `smtp_status`, `provider`, `provider_event_id`, `occurred_at`; unique per provider event.
- `links`: `outbound_message_id` (null for a shared counter: one row per `(scope_key, target_url)`, kept until purge), `scope_key`, `position`, `kind`, `target_url`, `first_clicked_at` [behaviour], `click_count`, `scanner_count`.

Also needed: `shops.slug` (chapter 10); the settings `legal.imprint` and `legal.privacy_url`, and the functions `trust.isSuppressed` and `trust.suppress` (chapter 15). Raw provider payloads in `webhook_inbox` hold addresses only until processing reduces them to ids (4.10), so erasure has no address to find there.

## 6. Interfaces

**Package interface.** `mail.deliver(shopId, messageId)` → `accepted | held | refused | uncertain`; `mail.forgetShop(shopId, providerMessageIds)` → `done` or `manual` per provider: calls `forgetMessages` on every provider that carried the listed mails (purge and monthly retention batch of [`15-trust.md`](./15-trust.md) 4.12, 4.14); `mail.sendTransactional({ shopId, templateKey, to, locale, data })` inserts the row and enqueues (`shopId: null` writes `platform_messages`); `mail.render`; `mail.preview`; `mail.domains.*` for the wizard.

| Kind | Names |
| --- | --- |
| Routes (registry) | `POST api.{{domain}}/webhooks/mail/<provider>`; on link hosts `GET /r/<token>`, `GET /m/<key>` |
| Routes (new) | `POST api.{{domain}}/v1/widget/brand-probe` (bootstrap token); `GET app.{{domain}}/setup/dns/<token>`; `GET` and `POST app.{{domain}}/setup/reply/<token>` (random tokens, stored hashed); `GET /internal/tls/allow?domain=` on `edge` (Caddy's on-demand ask; `host` is accepted as an alias), private network only, `200` for a known `link_hosts` row |
| Jobs (registry) | `mail.event.process`, `mail.domain.verify` |
| Jobs (new) | `mail.message.send`, `mail.message.reconcile`, `mail.reputation.evaluate`, `mail.image.sweep`, `mail.inbound.forward`, `brand.logo.fetch` (4.7), `mail.domain.delegation_check` (section 8) |
| Events (registry) | `mail.message.bounced`, `mail.message.complained` |
| Events (new) | `mail.domain.verified`, `mail.sending.paused`, `mail.sending.resumed` |
| Settings | `mail.reply_to` (default: the shop contact address), `mail.send_window`, `mail.link_allowed_hosts` (`[]`), `mail.design` (`classic`) |
| Flags | `mail.route.transactional` (`scaleway`), `mail.route.marketing` (`lettermint`), `mail.domain_connect` (off), `mail.inbound_forward` (on) |
| Permission | `mail.sending.manage` (matrix in chapter 19) |
| Entitlement keys | None |
| Alert codes | `mail.domain_dns_failing`, `mail.sending_paused`, `mail.outcome_uncertain`, `mail.quota_high`, `mail.webhook_silent` (mails accepted, no provider event for 24 hours), `mail.provider_step_up_frozen`, `mail.provider_paused` (4.11), `mail.provider_unavailable` (the transactional provider refuses definitely for 60 seconds, or a provider account is suspended) |
| Error codes | `needs_own_domain`, `sending_domain_not_ready`, `sender_identity_invalid`, `sending_paused`, `warmup_cap_reached`, `outside_send_window`, `recipient_suppressed`, `gate_stale`, `mail_content_changed`, `mail_footer_incomplete`, `mail_header_missing`, `mail_too_large`, `mail_lint_failed`, `link_target_not_allowed`, `provider_rejected`, `mail_outcome_uncertain`, `version_conflict` |
| Environment | Registry: `MAIL_PROVIDER_KEY_TRANSACTIONAL`, `MAIL_PROVIDER_KEY_MARKETING`. New: `MAIL_PROVIDER_KEY_MARKETING_SECOND`, `MAIL_PROVIDER_KEY_TRANSACTIONAL_SECOND` (the Lettermint transactional fallback of 4.1); `MAIL_WEBHOOK_SECRET_<PROVIDER>` in place of the single `MAIL_WEBHOOK_SECRET` |

## 7. User interface

Screens are placed by [`19-admin-app.md`](./19-admin-app.md); the wizard is also a step of [`20-onboarding.md`](./20-onboarding.md).

- **Sending** (`/app/settings/sending`). Not configured: the wizard. Configured: cards for the domain (state, records, last check), identities, warm-up (stage, sent today of cap, next step) and 30-day counts (delivered, hard bounces, complaints, unsubscribes). A pause shows a banner: the cause in plain words, what still runs, and the check list to lift it.
- **Brand.** Token form with a live mail preview in light and dark, the source of each value, and "Read again from the shop".

| Key | German | English |
| --- | --- | --- |
| `sending.intro` | Damit persönliche Mails von Ihrer eigenen Adresse kommen, richten wir eine Subdomain Ihrer Domain ein. Ihre Hauptdomain, Ihre Postfächer und Ihr Newsletter-Tool bleiben unverändert. | To send personal mails from your own address, we set up a subdomain of your domain. Your main domain, your mailboxes and your newsletter tool stay unchanged. |
| `sending.why_subdomain` | Eine eigene Subdomain hält den Ruf Ihrer Hauptdomain getrennt. Ein Problem mit diesen Mails trifft nie Ihre Bestellbestätigungen oder Ihren Newsletter. | A subdomain of its own keeps your main domain's reputation separate. A problem with these mails never affects your order confirmations or your newsletter. |
| `sending.record.missing` | Noch nicht sichtbar. DNS-Änderungen brauchen manchmal bis zu 24 Stunden. | Not visible yet. DNS changes can take up to 24 hours. |
| `sending.record.wrong` | Gefunden: {found}. Erwartet: {expected}. | Found: {found}. Expected: {expected}. |
| `sending.auth.pass` | Geprüft: Ihre Mails sind signiert, kommen nachweislich von {domain}, und die Abmeldung mit einem Klick funktioniert. | Checked: your mails are signed, provably come from {domain}, and one-click unsubscribe works. |
| `sending.warmup` | Wir beginnen behutsam: höchstens {cap} Mails pro Tag, dann schrittweise mehr. So lernen Postfachanbieter Ihre neue Adresse kennen. | We start gently: at most {cap} mails a day, then more step by step. This lets mailbox providers get to know your new address. |
| `sending.paused.complaints` | Versand pausiert: {n} Empfänger haben eine Mail als Spam markiert. Bestätigungs- und Systemmails laufen weiter. | Sending paused: {n} recipients marked a mail as spam. Confirmation and system mails continue. |

**Footers.** The formal form is shown; the informal form exists for every line (PRD-024). A consent text version of chapter 15 may replace the marketing reason line.

| Variant | Lines | German reason line | English reason line |
| --- | --- | --- | --- |
| `marketing` | Imprint · reason · „Abmelden“ / "Unsubscribe" · objection line · „Meine Daten einsehen oder löschen“ / "View or delete my data" · „Datenschutz“ / "Privacy" | Sie erhalten diese Nachricht, weil Sie am {date} persönlichen Empfehlungen von {shop} zugestimmt haben. | You receive this message because on {date} you agreed to personal recommendations from {shop}. |
| `service`, confirmation | Imprint · reason · objection line (`doi_confirm` only) · privacy | Diese Adresse wurde bei {shop} eingetragen. Waren Sie das nicht, ignorieren Sie diese Mail; Sie erhalten dann nichts weiter. | This address was entered at {shop}. If that was not you, ignore this mail; you will receive nothing further. |
| `service`, summary | Imprint · reason · data request · privacy | Sie haben diese Zusammenfassung in der Beratung von {shop} angefordert. Es folgen keine weiteren Mails. | You asked for this summary in the advice chat of {shop}. No further mails follow. |
| `staff`, `external` | `{{company}}` imprint · reason · for staff the link to notification settings | Sie erhalten diese Mail als Mitglied des Teams von {shop}. | You receive this mail as a member of the team of {shop}. |

The objection line (Art. 21(4) GDPR), in the `marketing` footer and in `doi_confirm` only: „Sie können der Verwendung Ihrer Daten für Werbung und für die Auswahl persönlicher Empfehlungen jederzeit widersprechen: Widersprechen“ / "You can object at any time to the use of your data for advertising and for choosing personal recommendations: Object". „Widersprechen“ / "Object" links to `/d/<token>?choice=objection_marketing`, which opens the data-request page with that option preselected ([`15-trust.md`](./15-trust.md) 4.10).

## 8. Privacy, security and failure behaviour

| Topic | Rule |
| --- | --- |
| Sub-processors | Scaleway, Lettermint and AhaSend are register entries before use. A provider sees address, subject and body of the mails it carries. |
| Stored bodies | HTML and text of an accepted mail are evidence, kept under chapter 15's retention; a secret template's body is never stored. Before storing a body, the renderer replaces the token in every token-bearing URL (`/c/`, `/d/`, `/u/`, `/o/`, export downloads, sign-in and invitation links) with `[entfernt]` and stores the tokens' hashes in `outbound_messages.link_token_hashes`; the stored copy is the evidence copy "as sent". |
| Abuse of sending | Test mails go to members only; mails to typed addresses are capped per address and shop (section 4.8). |
| Dangling DNS | A removed domain's zone names resolve to nothing and its `dns_key` is never reused, so another shop cannot claim an abandoned merchant record. Default: after the purge, when no row holds the key any longer, its 60 random bits make a repeat negligible. In mode `delegation`, removing the domain or purging the shop replaces the zone `post.<merchant domain>` by a parked zone (SOA, NS, `TXT "v=spf1 -all"`, null MX `0 .`, `_dmarc TXT "v=DMARC1; p=reject"`) and never deletes it while the parent still delegates to the platform; the platform table `parked_zones` keeps it and survives the purge. `mail.domain.delegation_check` (7 days after the removal, then monthly) reads the parent's `NS` records and deletes the parked zone only once the delegation is gone. The removal screen at `/app/settings/sending` and the `export_ready` mail at offboarding tell the merchant to delete the two `NS` records. |
| Machine routes | Link hosts and webhook routes are exempt from the proof-of-work challenge and from limits that could block a mailbox provider's one-click request. |
| DKIM rotation | By each provider through its second selector; no merchant action. |
| Transactional provider down | Class `critical` fails over (section 4.1); other classes wait with back-off; alert `mail.provider_unavailable`. |
| Marketing provider down or account suspended | Messages are held; nothing fails over by itself; the runbook of chapter 40 names who acts. |
| Offboarding and purge | `trust.purgeShop` removes the provider tenant and domain, the zone records and the shop's images, and `mail.forgetShop` asks every provider that carried the shop's mail to delete its records of them (chapter 15 4.14); link hosts then answer the static page of chapter 15. |
| Database down | `/m/` still serves: the edge keeps its host-to-shop cache while the database is unreachable. `/r/` answers a static page linking to the storefront. |

**Runbook** (template of [`31-docs.md`](./31-docs.md) 4.10; codes in [`04-api.md`](./04-api.md) section 18.4):

| Runbook | Trigger | First five steps |
| --- | --- | --- |
| `mail-delivery` | `mail.outcome_uncertain`, `mail.webhook_silent` | Find the provider and the rows: `uncertain` messages by id, or the provider whose events stopped (mail events on `/health`); read the provider's status page and its log for the message or the webhook; `mail.webhook_silent`: fix the webhook registration or signing secret at the provider and check that new events reach `mail.event.process`; `uncertain`: never send again until the provider's record shows the mail was not accepted (MSG-037), then the member decides; record the cause, and follow `provider-refused` ([`40-infrastructure.md`](./40-infrastructure.md) 4.14) when the provider is at fault |

## 9. Acceptance checks

1. Isolation suite: as shop A, no function of `packages/mail` reads or changes a row of shop B, including `links`, `mail_images` and `sending_pauses`.
2. The `fake` drops the answer after accepting, then answers a retry with a rate limit: the recipient gets one mail and the row ends `accepted`.
3. The `fake` has neither idempotency nor lookup: a `standard` message ends `uncertain` with an alert; a `signin_link` is sent again.
4. A marketing message whose product price changed after approval is refused with `mail_content_changed`.
5. Events arriving as `bounced`, `delivered`, `bounced` leave status `bounced`, one stamp per kind and one suppression.
6. A complaint suppresses the address before the next queued mail to it is claimed; that mail ends `recipient_suppressed`.
7. A policy rejection creates no suppression and pauses only its mailbox group.
8. On staging with a real DNS zone, the wizard runs from `pending_dns` to `ready` in both modes; the loopback result shows `d=` equal to the From domain and both unsubscribe headers signed.
9. A wrong CNAME shows the found and expected values. Removing a record of a `ready` domain pauses marketing after three checks, while a `doi_confirm` still leaves.
10. Snapshot suite: every template × design × `de`/`en` × formal/informal × light/dark has zero lint errors and stays under 90,000 bytes with 3 products and 2,500 characters of prose. A marketing fixture carries `List-Unsubscribe`, `List-Unsubscribe-Post`, `Feedback-ID` and a text part, and no remote font or pixel.
11. `doi_confirm` contains no `<img>`; a marketing mail without imprint lines is refused; a customer without a first name reads "Guten Tag," / "Hello,".
12. A `HEAD` request to `/r/<token>` and three links fetched within 5 seconds raise no count; a person's click raises it by one.
13. Day 1 of warm-up: message 21 is `held` until the next day, and at most 10 of 20 went to one mailbox group.
14. Two complaints within 30 days pause the shop; lifting needs `mail.sending.manage`, is audited and resumes at half the cap.
15. With 500 marketing messages of shop A queued, a message of shop B leaves within two provider slots and a `doi_confirm` within 10 seconds.
16. Switching `mail.route.marketing` for a staging shop sends through the second adapter without a DNS change.
17. No stored HTML or text of any template contains a live link token: a stored `doi_confirm` shows `[entfernt]` in its link and the token's hash in `link_token_hashes`, and a `data_request_notice` stores no body.

## 10. Open points

- **OPEN (owner):** accounts at Scaleway, Lettermint and AhaSend (O11) and the domains `{{domain}}` and `{{link_domain}}` (O5). The platform sending domain needs weeks of warm-up before the first pilot. Default: fake and vendor sandboxes until then.
- **OPEN (owner):** Lettermint's written answer whether it switches its hosted unsubscribe off and accepts several hundred customer domains. Default: Lettermint; if it refuses, `ahasend` becomes primary once it confirmed EU-only data.
- **OPEN (owner, with the lawyer):** may the shop's logo appear in the confirmation mail. Default: no image.
- **OPEN (owner):** where the postal address of a physical letter may come from. The PoC took it from the latest completed order, which the mirror does not keep. Default: letters stay blocked until the owner decides, and nothing stores a street address before then.
- **OPEN (owner):** the letter vendor. The PoC used a Swiss vendor (adequacy decision, outside the EU); EU vendors are unexamined. Default: no letter code before P4; the letter order table (the idempotency anchor of 4.13) is defined with the vendor.
- **Differences from the foundation, reported:** it names two adapters and one webhook secret; a real marketing fallback needs a third adapter and one secret per provider. The brief advises a second platform domain for staff mail; this chapter keeps the foundation's single `notify.{{domain}}`.
- **Decision recorded:** transactional mail stays on the platform domain for good (MSG-004), unlike the business plan's chapter 7.8.

To verify at build time:

1. Whether each provider's domain check follows a CNAME chain through the delegation zone; whether the platform's DNS host serves delegated subdomain zones, and how many.
2. Which DNS hosts common in Germany and Austria allow `NS` delegation of a subdomain; their name-server suffixes and record-name conventions (`dns-hosts.json`).
3. Per provider, the test of MSG-011; whether an inbound webhook delivers the raw message and which provider hosts the probe route. Failing that, the loopback check falls back to the provider's status plus a manual header check.
4. Scaleway: webhook signature and quota, lookup by reference, a custom `Message-ID`, delivery time of a sign-in link, its policy wording on confirmation mails; whether deleting a sending domain deletes its message records, in which case one sending sub-domain per shop (`<slug>.notify.{{domain}}`), deleted at the purge, could replace the manual deletion of [`15-trust.md`](./15-trust.md) 4.14.
5. Lettermint: project creation by API, price above 10,000 mails, API rate limits. AhaSend: seat, certification, price.
6. Each provider's standing at T-Online, GMX and WEB.DE; T-Online's own wording on exact DKIM alignment.
7. The `Feedback-ID` format Gmail expects; the values of `X-Auto-Response-Suppress`; an address for DMARC aggregate reports.
8. Domain Connect: which DNS hosts support it and how a template is admitted.
9. Whether Shopify exposes brand settings (logo, colours) without a theme scope.
10. That MJML's output passes the lints; real-client checks in Outlook for Windows, Gmail, Apple Mail, GMX, WEB.DE and T-Online, light and dark, before a design ships.
11. Whether each provider signs with selector names the platform chooses; if not, the wizard shows the provider's names and a provider switch needs new records.
