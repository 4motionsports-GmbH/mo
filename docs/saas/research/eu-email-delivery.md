# E-mail delivery with an EU-only data flow — research brief

Collected on 15 December 2026.

**How, and what that means.** This brief could not be researched as ordered. The workflow's shared web-search budget (200 searches per turn) was used up before this task's first query, so **no web search ran**. Page fetches failed for every vendor and regulator host tried (`lettermint.co`, `www.scaleway.com`, `support.google.com`, `postmaster.t-online.de`): they are outside the session's allowed network domains. Every fact below therefore carries one of three marks:

- **[n]** — read on 15 December 2026 in a primary source that was reachable: the Scaleway documentation repository, the vendors' own SDK packages on the npm registry (README and types generated from the API specification) and two vendors' OpenAPI files. Source list at the end.
- **[R n]** — a dated record in this repository (research of 4 and 15 December 2026, integration notes of the reference system).
- **†** — **not confirmed today.** Stated from background knowledge of mid-2026 or earlier. The URL in the last section is where to check it; it was not opened.

Confirmed today: everything on Scaleway except one price, and the API capabilities of six providers. Not confirmed today: seat, owner, data location, data-processing agreement and price of every other provider, and every mailbox-provider rule in section 2. The design below does not depend on the unconfirmed facts; the vendor choice for marketing mail does and is provisional.

## Recommendation

**1. One interface, two adapters from the first release, split by stream.**

| Stream | Sender domain | Primary | Second, behind the same interface |
| --- | --- | --- | --- |
| Transactional: double opt-in, sign-in codes, summaries, hand-over mails, mails to merchants | Platform-owned subdomains, e.g. `notify.<platform>` (to shoppers; display name = shop, Reply-To = merchant) and `account.<platform>` (to merchants) | **Scaleway Transactional Email** — the only provider whose EU-only data flow is confirmed in writing today [1] | The transactional route of the marketing provider. The platform owns this DNS, so both providers stay verified and a switch is a configuration change |
| Marketing: individually written, approved mails | One subdomain per merchant, e.g. `post.<shop-domain>` | **Lettermint — provisional.** The only candidate for which today's evidence confirms all hard API requirements together (table 1.2) [3]. Its seat, hosting, DPA and price are not confirmed | Brevo, MailerSend or AhaSend, decided after the checks in the last section. Scaleway cannot be the fallback: it forbids marketing mail [1] |

Brevo is the established EU name but is not recommended as primary: its API takes only "non-standard" custom headers, returns no return-path record, and removes the open pixel per recipient only on Enterprise plans [5].

**2. Merchant DNS points at the platform's zone, not at the provider.** Preferred: the merchant delegates the sending subdomain with two `NS` records. Fallback for DNS hosts without subdomain delegation: five `CNAME` records and one `MX` record, all targeting names in a platform zone, which in turn point to the current provider:

| Record at the merchant | Purpose |
| --- | --- |
| `s1._domainkey.post` and `s2._domainkey.post` → platform zone | DKIM with `d=post.<shop-domain>`; two selectors for key rotation or a second provider |
| `bounce.post` → platform zone | Return path; SPF aligned in relaxed mode |
| `_dmarc.post` → platform zone | DMARC record managed by the platform (`p=none` with reports during warm-up, then `quarantine`) |
| `link.post` → platform ingress | Click redirect, images, unsubscribe page on the merchant's own name |
| `post` `MX` | Makes the From domain resolvable for receivers; Scaleway's documentation recommends an MX for deliverability [1] |

This is a design proposal, not a looked-up fact. It makes the second provider real: without it a provider change needs new DNS records at every merchant. AhaSend documents that its DKIM check follows a CNAME chain [7]; for the others this is a Phase 0 test. If a provider insists on a direct record, the wizard shows the provider's value instead.

**3. Transactional mail stays on the platform domain by default, also after the merchant's subdomain exists.** Reasons: a pause on the merchant's subdomain must never stop a double opt-in mail, a sign-in code or an unsubscribe confirmation; a new subdomain with a few mails a day has no reputation; Scaleway limits domains per Project [1][2]. This narrows chapter 7.8 of the plan, which moves transactional mail to the merchant's subdomain in Phase 2 [R4] — a decision for the specification.

**4. No provider tracking, own headers.** Provider open and click tracking is off on every route. Clicks are counted by the platform's redirect on `link.post.<shop-domain>`; there is no open pixel (as in the reference system [R4]). Every marketing mail carries `List-Unsubscribe: <https://link.post.<shop-domain>/…>` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click`; a test mail per provider must show both headers inside the DKIM `h=` list.

**5. Exactly-once is the platform's job.** Only Lettermint, AhaSend and Resend offer idempotency keys; Scaleway, Mailjet and MailerSend do not [2][3][4][6][7][8]. The outbox stores its own key before the call and, for a provider without keys, resolves an unknown outcome by looking the message up before any retry.

**6. Warm-up for a new merchant subdomain** (shared, already warm provider IPs; no dedicated IP — Scaleway's own guidance is that one "may struggle" below 10,000 mails a month and helps above 1,000 a day [1]):

| Period | Daily cap per shop | Rule |
| --- | --- | --- |
| Days 1–3 | 20 | Recipients with a purchase or opt-in in the last 90 days first |
| Days 4–7 | 50 | At most half of the cap to one mailbox-provider group in the first 14 days |
| Week 2 | 100 | Step up only after a step with no complaint, fewer than 2 hard bounces, no policy rejection, no lasting deferrals |
| Week 3 | 200 | — |
| Week 4 on | 400, then doubling weekly to the plan limit | After 30 idle days restart at the week-2 level |

**7. Pause rules — counts, rolling 30 days, per shop, marketing stream only.**

| Signal | Action |
| --- | --- |
| 2 spam complaints (and 0.1 % of delivered once that base exists) | Pause; a person releases at half the last cap |
| 5 hard bounces and 2 % of sent | Pause |
| A policy rejection that names authentication or reputation | Pause that mailbox-provider group |
| A DNS check fails (DKIM, return path, DMARC) | Pause the shop until green |
| 1 complaint, or unsubscribes above 1 % of the last 200 delivered, or deferrals above 10 % at one provider for an hour | Halve the cap for 7 days |
| Provider account: complaints above 0.08 % of delivered in 7 days | Freeze all step-ups, alert; above 0.2 %: pause all marketing |

Double opt-in mails, sign-in codes and unsubscribe confirmations are never paused by these rules. Complaints are barely visible at small volume (section 2), so every single one counts.

## 1. Providers

### 1.1 Company, data location, price

| Provider | Seat and owner | Where mail and logs are processed | Marketing mail | Price at 10,000 / 100,000 / 1,000,000 mails a month |
| --- | --- | --- | --- | --- |
| **Scaleway Transactional Email** | Scaleway, Paris; iliad group † | France, region `fr-par` only. Content, metadata, logs, webhook data and backups stay in France; no dedicated sub-processor, no non-EU sub-processor; Scaleway states it is not subject to the US CLOUD Act [1] | **Forbidden**: "You cannot use Transactional Email to send marketing emails" [1] | Essential: 300 free, then EUR 0.25 per 1,000 → EUR 2.43 / 24.93 / 249.93. Scale: fixed fee (not in the documentation; † EUR 80) including 100,000 mails and a dedicated IP, then EUR 0.20 per 1,000 → fee / fee / fee + EUR 180 [1] |
| **Lettermint** | Netherlands † | Not confirmed | Allowed: route type `broadcast` [3] | Not confirmed. Plans `free`, `starter`, `growth`, `pro` exist [3] |
| **Brevo** | Paris † | EU; partly EU regions of US clouds † | Allowed | Starter EUR 7 / Standard EUR 15 at 5,000; EUR 28 / 55 at 20,000; EUR 70 / 129 at 100,000; 1,000,000 not found; free 300 a day [R1] |
| **Mailjet** | Paris; owned by Sinch (Sweden) through Mailgun † | EU regions of Google Cloud † | Allowed | Not confirmed |
| **MailerSend** | MailerLite group, owned by Vercom (Poland) †; contracting entity possibly US † | Not confirmed | Allowed | Not confirmed |
| **AhaSend** | Not confirmed | Not confirmed | Allowed: domain `sending_type` `transactional` or `marketing` [7] | Not confirmed |
| **Sweego** | France † | Not confirmed | Not confirmed | Not confirmed; no SDK found under the package names tried |

Data-processing agreements: Scaleway's DPA is part of its contracts and the TEM privacy page supplements it [1]; all others not confirmed. Third-party reports on deliverability reputation: none collected.

**Scaleway details that matter [1][2].** Default quota 10,000 mails a month, 10 recipients per mail, 2 MB per API mail; raised by support ticket. Domains per Project are limited by the plan (the console description shows 5 on Essential). Mail content is deleted on acceptance, first hard bounce or after 36 hours of attempts; sender, recipient, subject and status are kept as long as the domain is active, and deleting single records needs a support ticket (a shorter, configurable retention is announced for 2027). New domains get volume progressively, and mails can take minutes — measure this for sign-in codes. A domain is locked below reputation score 50 and blocked on a Spamhaus listing; an alert fires at 7 % rejections in 24 hours.

**Non-EU providers with an EU region.** Resend (the reference system's provider) is a US company; a domain can send from `eu-west-1`, Ireland [8]; where account data and logs sit was an open point in June 2026 [R3]. Amazon SES, Mailgun, SendGrid and Postmark are US companies †. Reported prices: SES USD 0.10 per 1,000, Resend USD 20 for 50,000, Postmark USD 15 for 10,000 [R1]. Why this is weaker for an "EU-only" promise †: the parent is subject to US access law whatever the region; the transfer rests on the EU–US Data Privacy Framework, which can fall as its predecessors did; an EU region often covers the mail path but not account data, logs and support access; the processor list names US entities.

### 1.2 API capabilities (read from SDK 3.4.0 [3], 6.3.0 [5], 6.0.11 [6], 3.9.0 [4], OpenAPI v2 [7], docs and SDK 2.19.0 [1][2])

| | Scaleway TEM | Lettermint | Brevo | Mailjet | MailerSend | AhaSend |
| --- | --- | --- | --- | --- | --- | --- |
| Domains API | Create, check, last status; SPF, DKIM, MX and DMARC specification | Create, verify; records by purpose: `return_path`, `dkim_primary`, `dkim_secondary`, `dmarc`; managed DKIM by CNAME with rotation | Create, read configuration, authenticate; records: verification code, DKIM, DMARC — **no return path** | Sender and DNS resources: DKIM, SPF, ownership token — no return path | Create with return-path, tracking and inbound subdomains; verify; DNS records | Create, check; tracking, return-path, subscription and media subdomains; DKIM rotation |
| Tenant isolation | Projects (plan, IP and quota per Project) | Projects with own tokens; routes `transactional` / `broadcast` / `inbound`; webhooks and suppressions per team, project or route | Sub-accounts under a master account (own key, plan, IP); required plan not confirmed | Sub-account API keys | Tokens scoped to a domain; `send_paused` per domain | Sub-accounts with credit, suspend and resume; keys scoped to a domain |
| Dedicated IP | Scale plan, one per Project, 30-day commitment | Exists; terms not confirmed | Yes, assignable to sub-accounts | Not checked | Not checked | Not checked |
| Webhook events | Queued, delivered, deferred, dropped, mailbox not found, spam, blocklisted — sent through Scaleway Topics and Events; one webhook per domain on Essential | Sent, delivered, soft and hard bounce, spam complaint, failed, suppressed, unsubscribed, opened, clicked, inbound; HMAC signature | Sent, delivered, soft and hard bounce, blocked, spam, invalid, deferred, click, opened, unsubscribed | Sent, open, click, bounce, blocked, spam, unsub | Sent, delivered, soft and hard bounce, deferred, opened, clicked, unsubscribed, spam complaint, suppressed | Reception, delivered, transient error, failed, bounced, suppressed, opened, clicked, unsubscribed, complained |
| Suppression | Automatic blocklist (1 week, 1 month, then unlimited); manual entries only on Scale | API; scopes team, project, route; can apply to broadcast only | Blocked contacts and blocked domains | Not checked | Blocklist, bounces, complaints, unsubscribes, on-hold | API |
| Idempotency key | No | Yes, per request and per mail in a batch | Not documented as a parameter | No | No | Yes, `Idempotency-Key` |
| Batch | No | 500 mails per request | 2,000 recipients per request, 99 per version | Several messages per call | Bulk endpoint | Not checked |
| Tracking | None exists: no pixel, no link rewriting | Switch per route and per mail; own tracking domain per project | Per-recipient consent flag; pixel removal only on Enterprise | Per message: default, enabled, disabled | Per mail and per domain; own tracking subdomain | `track_opens`, `track_clicks`; own tracking subdomain |
| Custom headers | Yes | Yes. Broadcast routes add a hosted unsubscribe link unless `disable_hosted_unsubscribe` is enabled for the team | "Non-standard" headers only | Yes | `List-Unsubscribe` setter; other headers only on Professional and Enterprise | Not checked |
| Inbound | No | Yes | Yes | Yes | Yes | Yes |
| Test mode | Not found | Sandbox projects with simulated bounces and complaints | Not checked | Sandbox flag | Not checked | Not checked |

## 2. Sender requirements in force

None of this section could be re-read today. The repository's research of 4 December 2026 confirmed the core rule from two sources: above 5,000 mails a day a sender needs SPF, DKIM, aligned DMARC (`p=none` or stricter) and one-click unsubscribe [R1]. The rest is †.

| Provider | Rule † |
| --- | --- |
| Gmail (since 1 February 2024) | All senders: SPF or DKIM, valid forward and reverse DNS, TLS, user-reported spam rate below 0.3 % (target below 0.1 %). From about 5,000 mails a day to personal accounts, counted per registrable domain and permanent once reached: SPF and DKIM, DMARC, From aligned with SPF or DKIM, one-click unsubscribe on marketing mail, unsubscribes honoured within two days. Rejections for non-compliant mail were stepped up in November 2025 |
| Yahoo (since February 2024) | The same set; complaint rate below 0.3 %; a complaint feedback loop keyed on the DKIM domain |
| Microsoft Outlook.com (since 5 May 2025) | Above 5,000 mails a day: SPF, DKIM, DMARC with alignment; non-compliant mail rejected with `550 5.7.515`. No published complaint threshold; feedback programmes are per IP, so they reach the provider, not the tenant |
| GMX and WEB.DE | Authentication expected, strict header checks, unsubscribe header for bulk mail; complaint data only through the Certified Senders Alliance |
| T-Online | Accepts mail only from servers with matching forward and reverse DNS whose operator is identifiable (a site with a legal notice under the host's domain); unknown IPs are refused until the operator writes to the postmaster desk |
| Certified Senders Alliance (eco and DDV) | Certifies sending providers, which are then trusted by participating German mailbox providers. Criteria include consent, a legal notice in every mail, DKIM and the one-click unsubscribe headers. A tenant benefits only through its provider's certification |

**RFC 8058** (January 2017, unchanged): an HTTPS URI in `List-Unsubscribe`; `List-Unsubscribe-Post: List-Unsubscribe=One-Click`; the receiver sends a POST with that body, without cookies or login; both headers must be covered by a valid DKIM signature. State changes only on POST — a GET from a link scanner must change nothing, which the reference system does not yet honour [R4].

**Consequences for small senders.** A shop sends far fewer than 5,000 mails a day through this product, but its registrable domain may already count as a bulk sender through its newsletter tool, so every mail is built to the bulk rules. Complaints are nearly invisible at this size: Gmail reports only aggregated rates above a volume floor, Microsoft's programmes are per IP, German providers report through the alliance †. Hence count-based pause rules, and a provider that is certified or at least accepted at T-Online and GMX.

## 3. Self-hosting a mail server on Hetzner

Not realistic for marketing mail, and not advisable for transactional mail either.

- Hetzner blocks outbound ports 25 and 465 on all cloud servers; an unblock can be requested after one month and a paid invoice and is decided case by case [R2].
- A new IP has no reputation; T-Online refuses unknown servers by default and Microsoft blocks hosting ranges at times †.
- A dedicated IP needs steady volume: Scaleway advises against one below 10,000 mails a month and plans 3 to 6 weeks of warm-up [1]. A shop's stream is far below that, and one shared self-hosted IP would tie all shops' reputations together with nobody to ask for a delisting.
- Feedback loops, postmaster programmes and the alliance's certification are open to the operator of the IPs after enrolment or audit † — work a provider has already done.
- A solo founder would add a mail server, bounce parsing, blocklist monitoring and a second on-call duty. Hetzner had capacity limits for new servers during 2026 [R2], so sending IPs could not be replaced at will.

A local SMTP catcher belongs in development and CI only.

## 4. Print and letter APIs

The reference system already integrates two: Pingen (Switzerland; REST with OAuth client credentials, free staging environment, signed status webhooks, delivery in Germany through Deutsche Post; "from EUR 0.86 per letter" as read in June 2026) and print.one (Print.one B.V., Netherlands; greeting cards, with a webhook) [R3]. Pingen sits outside the EU but in a country with an adequacy decision; the lawyer's file lists it with its own processing agreement and a third-country note [R3]. EU-seated alternatives to evaluate later, none checked today †: LetterXpress, binect and Deutsche Post's own E-POST and print-mailing interfaces (the June spike found the latter contract-gated [R3]), optilyz for campaign-style postcards. Keep the letter channel behind its own small interface; the gate chain and postage budget of the reference system carry over.

## Not confirmed / to re-check at build time

Before the marketing provider is fixed (all at Lettermint, then at the fallback):

1. Legal entity, seat, owner; hosting provider and locations; sub-processor list; DPA text — `lettermint.co`, `brevo.com/legal`, `mailersend.com/legal`, `ahasend.com`, `sweego.io`.
2. Price at 10,000 / 100,000 / 1,000,000 mails; number of domains and projects per plan; dedicated-IP terms — each vendor's pricing page.
3. Lettermint: will the team get `disable_hosted_unsubscribe`, and may a platform run several hundred customer domains and broadcast routes?
4. Certification or accepted standing at GMX, WEB.DE and T-Online — `certified-senders.org` (list of certified senders), each provider's status page.
5. Whether each provider's domain check accepts a CNAME chain through the platform's zone, and which DNS hosts common among German shops allow `NS` delegation of a subdomain.
6. A test mail per provider: DKIM `d=` is the merchant's subdomain, the `h=` list covers both unsubscribe headers, no tracking pixel, no rewritten link.
7. Brevo: can `List-Unsubscribe` be set through the API, and is there an account-wide switch for the open pixel below Enterprise?

For Scaleway: the Scale plan's monthly fee, the anti-spam policy's exact wording on double opt-in mails, the current webhook quota (one how-to still calls webhooks a beta), and delivery time for a new domain — `scaleway.com/en/pricing`, `scaleway.com/en/contracts`.

Mailbox-provider rules, each to be read at the source: `support.google.com/a/answer/81126` and `/14229414`; `senders.yahooinc.com/best-practices`; Microsoft's post of April 2025 (linked in [R1]); `postmaster.gmx.net`, `postmaster.web.de`, `postmaster.t-online.de`; the alliance's criteria at `certified-senders.org`; `rfc-editor.org/rfc/rfc8058`. Also open: changes at any of them during 2026, and the status of the revised DMARC standard.

Letters: current prices and seats of Pingen and the EU alternatives; letter postage from January 2027.

To finish this brief as ordered, a follow-up run needs a fresh search budget or the hosts above on the session's allow-list.

## Sources

Read on 15 December 2026:

1. Scaleway documentation, repository `scaleway/docs-content`, folder `pages/transactional-email`, commit `f5abf5c` of 15 December 2026 — https://github.com/scaleway/docs-content/tree/main/pages/transactional-email (rendered at https://www.scaleway.com/en/docs/transactional-email/). Pages: FAQ, concepts, capabilities and limits, privacy policy (posted 19 October 2026), managed dedicated IPs, reputation score, plans, blocklists, webhooks.
2. `@scaleway/sdk-tem` 2.19.0, published 15 December 2026 — https://www.npmjs.com/package/@scaleway/sdk-tem
3. `lettermint` 3.4.0, published 2 December 2026 — https://www.npmjs.com/package/lettermint
4. `mailersend` 3.9.0, published 19 November 2026 — https://www.npmjs.com/package/mailersend
5. `@getbrevo/brevo` 6.3.0, published 14 December 2026 — https://www.npmjs.com/package/@getbrevo/brevo
6. `node-mailjet` 6.0.11, published 27 October 2025 — https://www.npmjs.com/package/node-mailjet
7. AhaSend API v2, `openapi/openapi.yaml` and `openapi/webhooks.yaml`, commit `9b69d60` of 13 December 2026 — https://github.com/AhaSend/ahasend-go/tree/main/openapi
8. `resend` 6.45.0, published 14 December 2026 — https://www.npmjs.com/package/resend ; OpenAPI, commit `587492e` of 11 December 2026 — https://github.com/resend/resend-openapi

Repository records:

- R1. `docs/archive/saas-plan-2026-12/research/email-crm-marketing.md` — web-search extracts of 4 December 2026; its sources include https://techcommunity.microsoft.com/blog/exchange/strengthening-email-ecosystem-outlooks-new-requirements-for-high-volume-senders/4399730 and https://klaviyo.com/uk/blog/gmail-and-yahoo-bulk-sender-requirement
- R2. `docs/saas/research/hetzner-hosting.md` — 15 December 2026; mail ports from https://docs.hetzner.com/cloud/servers/faq/
- R3. `docs/archive/EMAIL_SUBSYSTEM_SPIKE.md` (14 June 2026; https://www.pingen.com/en/post-api/), `docs/ANWALTSDOSSIER.md`, `docs/GIFT_VOUCHERS.md`, `.env.example`
- R4. `docs/SAAS_PLAN.md`, chapters 2.5, 3 and 7.8
