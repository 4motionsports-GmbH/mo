# E-mail delivery with an EU-only data flow — research brief

Collected on 15 December 2026; second reading with web search on 16 December 2026 (last section).

**How, and what that means.** On 15 December **no web search ran**: the workflow's shared budget was used up. Page fetches failed on both days for every vendor and regulator host tried (`lettermint.co`, `www.scaleway.com`, `support.google.com`, `postmaster.t-online.de`): they are outside the session's allowed network domains. Every fact below therefore carries one of four marks:

- **[n]** — read on 15 December 2026 in a primary source that was reachable: the Scaleway documentation repository, the vendors' own SDK packages on the npm registry (README and types generated from the API specification) and two vendors' OpenAPI files. Source list at the end.
- **[R n]** — a dated record in this repository (research of 4 and 15 December 2026, integration notes of the reference system).
- **[S n]** — second reading: a web-search extract of the named page, seen on 16 December 2026. The page itself was not opened.
- **†** — **not confirmed in either reading.** Stated from background knowledge of mid-2026 or earlier.

The design below does not depend on the unconfirmed facts; the vendor choice for marketing mail has one open condition.

## Recommendation

**1. One interface, two adapters from the first release, split by stream.**

| Stream | Sender domain | Primary | Second, behind the same interface |
| --- | --- | --- | --- |
| Transactional: double opt-in, sign-in codes, summaries, hand-over mails, mails to merchants | Platform-owned subdomains, e.g. `notify.<platform>` (to shoppers; display name = shop, Reply-To = merchant) and `account.<platform>` (to merchants) | **Scaleway Transactional Email** — EU-only data flow confirmed in writing and read at the source [1] | The transactional route of the marketing provider. The platform owns this DNS, so both providers stay verified and a switch is a configuration change |
| Marketing: individually written, approved mails | One subdomain per merchant, e.g. `post.<shop-domain>` | **Lettermint** (Lettermint B.V., Zwolle): mail data processed in the EU only, DPA online, EUR 15 a month for 10,000 mails and unlimited domains [3][S1]. **One condition:** its broadcast routes add a hosted unsubscribe link to every mail; support switches that off only as an exception [S1] | **AhaSend** (AhaSend B.V., Amsterdam): own unsubscribe headers, certified by the Certified Senders Alliance, cheaper [7][S2][S13]. It takes over if Lettermint refuses the exception or lands worse at German mailbox providers — once it confirms in writing that mail data stays in the EU. Scaleway cannot be the fallback: it forbids marketing mail [1] |

Brevo is the established EU name but is not recommended: it adds its own `List-Unsubscribe` header, takes only "non-standard" custom headers, returns no return-path record, and removes the open pixel per recipient only on Enterprise plans [5][S3]. MailerSend is out: US contracting entity [S5].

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

**4. No provider tracking, own headers.** Provider open and click tracking is off on every route. Clicks are counted by the platform's redirect on `link.post.<shop-domain>`; there is no open pixel (as in the reference system [R4]). Every marketing mail carries `List-Unsubscribe: <https://link.post.<shop-domain>/…>` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click`; a test mail per provider must show both headers inside the DKIM `h=` list. The From domain must equal the DKIM `d=` domain exactly: T-Online reportedly rejects looser alignment since July 2025 [S12].

**5. Exactly-once is the platform's job.** Only Lettermint, AhaSend and Resend offer idempotency keys; Scaleway, Mailjet and MailerSend do not [2][3][4][6][7][8]. Lettermint keeps a key for 24 hours [S1]. The outbox stores its own key before the call and, for a provider without keys, resolves an unknown outcome by looking the message up before any retry.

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
| **Scaleway Transactional Email** | Scaleway, Paris; iliad group [S6] | France, region `fr-par` only. Content, metadata, logs, webhook data and backups stay in France; no dedicated sub-processor, no non-EU sub-processor; Scaleway states it is not subject to the US CLOUD Act [1] | **Forbidden**: "You cannot use Transactional Email to send marketing emails" [1] | Essential: 300 free, then EUR 0.25 per 1,000 → EUR 2.43 / 24.93 / 249.93. Scale: EUR 80 a month [S6] including 100,000 mails and a dedicated IP, then EUR 0.20 per 1,000 → EUR 80 / 80 / 260 [1] |
| **Lettermint** | Lettermint B.V., Zwolle, Netherlands; run by its founders [S1] | EU only, stated in writing; sub-processors UpCloud, OVHcloud, Postmastery [S1] | Allowed: route type `broadcast` [3] | At 10,000: Starter EUR 10 (5 domains), Growth EUR 13 (30), Pro EUR 15 (unlimited); then EUR 1.50 / 1.15 / 1.10 per 1,000. Higher volumes not confirmed [S1] |
| **Brevo** | Paris; investors include General Atlantic (USA) [S3] | OVH and Google Cloud in the EU; maintenance access from the USA and India [S3] | Allowed | Starter EUR 7 / Standard EUR 15 at 5,000; EUR 28 / 55 at 20,000; EUR 70 / 129 at 100,000; 1,000,000 not found; free 300 a day [R1] |
| **Mailjet** | Paris; owned by Sinch (Sweden) [S4] | Google Cloud in Germany and Belgium; US tools among the sub-processors [S4] | Allowed | Essential EUR 18 at 15,000, EUR 37 at 50,000 [S4] |
| **MailerSend** | MailerSend, Inc., New York; owner Vercom (Poland) [S5] | "A data centre in the EU" [S5] | Allowed | Starter USD 35 at 50,000; Professional from USD 110 [S5] |
| **AhaSend** | AhaSend B.V., Amsterdam, since February 2026 [S2] | Stored in Germany and Finland (Hetzner); sub-processors also in Bulgaria and Norway; a US location is optional [S2] | Allowed: domain `sending_type` `transactional` or `marketing` [7] | Pro EUR 9 including 25,000, Max EUR 72 including 100,000, then EUR 0.45 per 1,000 [S2] |
| **Sweego** | Mindbaz SAS, Lille [S7] | France [S7] | Not confirmed | Not confirmed |

Data-processing agreements: Scaleway's DPA is part of its contracts and the TEM privacy page supplements it [1]; all others except Sweego publish theirs [S1]–[S5]. On the Certified Senders Alliance's participant list: Brevo, Mailjet, AhaSend; not found there: Lettermint, Scaleway, MailerSend, Sweego [S13]. Third-party reports on deliverability reputation: none collected.

**Scaleway details that matter [1][2].** Default quota 10,000 mails a month, 10 recipients per mail, 2 MB per API mail; raised by support ticket. Domains per Project are limited by the plan (the console description shows 5 on Essential). Mail content is deleted on acceptance, first hard bounce or after 36 hours of attempts; sender, recipient, subject and status are kept as long as the domain is active, and deleting single records needs a support ticket (a shorter, configurable retention is announced for 2027). New domains get volume progressively, and mails can take minutes — measure this for sign-in codes. A domain is locked below reputation score 50 and blocked on a Spamhaus listing; an alert fires at 7 % rejections in 24 hours.

**Non-EU providers with an EU region.** Resend (the reference system's provider) is a US company; a domain can send from `eu-west-1`, Ireland [8]; where account data and logs sit was an open point in June 2026 [R3]. Amazon SES, Mailgun, SendGrid and Postmark are US companies †. Reported prices: SES USD 0.10 per 1,000, Resend USD 20 for 50,000, Postmark USD 15 for 10,000 [R1]. Why this is weaker for an "EU-only" promise †: the parent is subject to US access law whatever the region; the transfer rests on the EU–US Data Privacy Framework, which can fall as its predecessors did; an EU region often covers the mail path but not account data, logs and support access; the processor list names US entities.

### 1.2 API capabilities (read from SDK 3.4.0 [3], 6.3.0 [5], 6.0.11 [6], 3.9.0 [4], OpenAPI v2 [7], docs and SDK 2.19.0 [1][2])

| | Scaleway TEM | Lettermint | Brevo | Mailjet | MailerSend | AhaSend |
| --- | --- | --- | --- | --- | --- | --- |
| Domains API | Create, check, last status; SPF, DKIM, MX and DMARC specification | Create, verify; records by purpose: `return_path`, `dkim_primary`, `dkim_secondary`, `dmarc`; managed DKIM by CNAME with rotation | Create, read configuration, authenticate; records: verification code, DKIM, DMARC — **no return path** | Sender and DNS resources: DKIM, SPF, ownership token — no return path | Create with return-path, tracking and inbound subdomains; verify; DNS records | Create, check; tracking, return-path, subscription and media subdomains; DKIM rotation |
| Tenant isolation | Projects (plan, IP and quota per Project) | Projects with own tokens, one per client [S1]; routes `transactional` / `broadcast` / `inbound`; webhooks and suppressions per team, project or route | Sub-accounts under a master account (own key, plan, IP); required plan not confirmed | Sub-account API keys | Tokens scoped to a domain; `send_paused` per domain | Sub-accounts with credit, suspend and resume (9 on Pro, unlimited on Max [S2]); keys scoped to a domain |
| Dedicated IP | Scale plan, one per Project, 30-day commitment | Add-on on Pro from 300,000 mails a month [S1] | Yes, assignable to sub-accounts | Not checked | Not checked | Add-on from 100,000 mails a month [S2] |
| Webhook events | Queued, delivered, deferred, dropped, mailbox not found, spam, blocklisted — sent through Scaleway Topics and Events; one webhook per domain on Essential | Sent, delivered, soft and hard bounce, spam complaint, failed, suppressed, unsubscribed, opened, clicked, inbound; HMAC signature | Sent, delivered, soft and hard bounce, blocked, spam, invalid, deferred, click, opened, unsubscribed | Sent, open, click, bounce, blocked, spam, unsub | Sent, delivered, soft and hard bounce, deferred, opened, clicked, unsubscribed, spam complaint, suppressed | Reception, delivered, transient error, failed, bounced, suppressed, opened, clicked, unsubscribed, complained |
| Suppression | Automatic blocklist (1 week, 1 month, then unlimited); manual entries only on Scale | API; scopes team, project, route; can apply to broadcast only | Blocked contacts and blocked domains | Not checked | Blocklist, bounces, complaints, unsubscribes, on-hold | API |
| Idempotency key | No | Yes, per request and per mail in a batch | Not documented as a parameter | No | No | Yes, `Idempotency-Key` |
| Batch | No | 500 mails per request | 2,000 recipients per request, 99 per version | Several messages per call | Bulk endpoint | Not checked |
| Tracking | None exists: no pixel, no link rewriting | Switch per route and per mail; own tracking domain per project | Per-recipient consent flag; pixel removal only on Enterprise | Per message: default, enabled, disabled | Per mail and per domain; own tracking subdomain | `track_opens`, `track_clicks`; own tracking subdomain |
| Custom headers | Yes | Yes. Broadcast routes add a hosted unsubscribe link and both unsubscribe headers unless support enables `disable_hosted_unsubscribe` for the team [S1] | "Non-standard" headers only; adds its own `List-Unsubscribe` [S3] | Yes | Custom headers and `List-Unsubscribe` only on Professional and Enterprise [S5] | Yes, including both unsubscribe headers [S2] |
| Inbound | No | Yes | Yes | Yes | Yes | Yes |
| Test mode | Not found | Sandbox projects with simulated bounces and complaints | Not checked | Sandbox flag | Not checked | Not checked |

## 2. Sender requirements in force

The repository's research of 4 December 2026 confirmed the core rule from two sources: above 5,000 mails a day a sender needs SPF, DKIM, aligned DMARC (`p=none` or stricter) and one-click unsubscribe [R1]. The second reading added the rest from search extracts; what stays open carries †.

| Provider | Rule |
| --- | --- |
| Gmail (since 1 February 2024) | All senders: SPF or DKIM, valid forward and reverse DNS, TLS †; user-reported spam rate below 0.1 %, never 0.3 %. From about 5,000 mails a day to personal accounts, counted per primary domain and permanent once reached: SPF and DKIM, DMARC, From aligned with SPF or DKIM, one-click unsubscribe on marketing mail, unsubscribes honoured within 48 hours [S8]. Rejections for non-compliant mail were stepped up in November 2025 † |
| Yahoo (since February 2024) | The same set, but without a published volume threshold; complaint rate below 0.3 %; a complaint feedback loop keyed on the DKIM domain [S9] |
| Microsoft Outlook.com (since 5 May 2025) | From 5,000 mails a day: SPF and DKIM passing, DMARC aligned with one of them; non-compliant mail goes to junk or is rejected with `550 5.7.515` [S10]. No published complaint threshold; feedback programmes are per IP, so they reach the provider, not the tenant † |
| GMX and WEB.DE | DKIM mandatory and aligned with the From domain (relaxed mode suffices); SPF alone is not enough; static IP with reverse DNS; an unsubscribe option in every bulk mail, RFC 8058 preferred [S11]. Complaint data only through the Certified Senders Alliance † |
| T-Online | Forward-confirmed reverse DNS and an operator identifiable from the host name [S12]. Vendors report that since July 2025 the DKIM domain must equal the From domain exactly; T-Online's own page does not say so [S12]. Unknown IPs are refused until the operator writes to the postmaster desk † |
| Certified Senders Alliance (eco and DDV) | Certifies sending providers, which are then trusted by participating German mailbox providers. Criteria of June 2026 include SPF, DKIM, one-click unsubscribe, at most 0.3 % complaints over seven days and 1.0 % hard bounces [S13]. A tenant benefits only through its provider's certification |

**RFC 8058** (January 2017, unchanged): an HTTPS URI in `List-Unsubscribe`; `List-Unsubscribe-Post: List-Unsubscribe=One-Click`; the receiver sends a POST with that body, without cookies or login; both headers must be covered by a valid DKIM signature. State changes only on POST — a GET from a link scanner must change nothing, which the reference system does not yet honour [R4].

**DMARC** was republished on 20 May 2026 as RFC 9989 to 9991; existing records stay valid, the `pct` tag is deprecated [S14].

**Consequences for small senders.** A shop sends far fewer than 5,000 mails a day through this product, but its registrable domain may already count as a bulk sender through its newsletter tool, so every mail is built to the bulk rules. Complaints are nearly invisible at this size: Gmail's dashboards show nothing at low volume [S8], Microsoft's programmes are per IP, German providers report through the alliance †. Hence count-based pause rules, and a provider that is certified or at least accepted at T-Online and GMX.

## 3. Self-hosting a mail server on Hetzner

Not realistic for marketing mail, and not advisable for transactional mail either.

- Hetzner blocks outbound ports 25 and 465 on all cloud servers; an unblock can be requested after one month and a paid invoice and is decided case by case [R2].
- A new IP has no reputation; T-Online wants an identifiable operator behind the host name [S12] and Microsoft blocks hosting ranges at times †.
- A dedicated IP needs steady volume: Scaleway advises against one below 10,000 mails a month and plans 3 to 6 weeks of warm-up [1]. A shop's stream is far below that, and one shared self-hosted IP would tie all shops' reputations together with nobody to ask for a delisting.
- Feedback loops, postmaster programmes and the alliance's certification are open to the operator of the IPs after enrolment or audit † — work a provider has already done.
- A solo founder would add a mail server, bounce parsing, blocklist monitoring and a second on-call duty. Hetzner had capacity limits for new servers during 2026 [R2], so sending IPs could not be replaced at will.

A local SMTP catcher belongs in development and CI only.

## 4. Print and letter APIs

The reference system already integrates two: Pingen (Switzerland; REST with OAuth client credentials, free staging environment, signed status webhooks, delivery in Germany through Deutsche Post; "from EUR 0.86 per letter" as read in June 2026 and again on 16 December [S15]) and print.one (Print.one B.V., Netherlands; greeting cards, with a webhook) [R3]. The standard letter rises from EUR 0.95 to EUR 1.15 on 1 January 2027 [S15]. Pingen sits outside the EU but in a country with an adequacy decision; the lawyer's file lists it with its own processing agreement and a third-country note [R3]. EU-seated alternatives to evaluate later, none checked †: LetterXpress, binect and Deutsche Post's own E-POST and print-mailing interfaces (the June spike found the latter contract-gated [R3]), optilyz for campaign-style postcards. Keep the letter channel behind its own small interface; the gate chain and postage budget of the reference system carry over.

## Not confirmed / to re-check at build time

Before the marketing contract is signed:

1. Lettermint: will support enable `disable_hosted_unsubscribe`, and may a platform run several hundred customer domains and broadcast routes? Its price above 10,000 mails (page markup shows EUR 55 for Pro at 50,000).
2. AhaSend: written confirmation that mail data stays in the EU; its seat, ISO 27001 status and price, on which its own pages disagree.
3. Standing at T-Online, GMX and WEB.DE — each provider's support.
4. Whether each provider's domain check accepts a CNAME chain through the platform's zone, and which DNS hosts common among German shops allow `NS` delegation of a subdomain.
5. A test mail per provider: DKIM `d=` is the merchant's subdomain and equals the From domain, the `h=` list covers both unsubscribe headers, no tracking pixel, no rewritten link, no provider footer.
6. Sweego's DPA, price and marketing policy. EU names found but not examined: Spotler SendPro, SMTPeter, Cyso, Inxmail, rapidmail, Maileon, Smaily.

For Scaleway: the anti-spam policy's exact wording on double opt-in mails, the current webhook quota (one how-to still calls webhooks a beta), and delivery time for a new domain — `scaleway.com/en/contracts`.

Mailbox-provider rules were seen as extracts, not read at the source (S8 to S13). Open: T-Online's own wording on DKIM alignment, complaint data from GMX and WEB.DE outside the alliance, Microsoft's per-IP programmes.

Letters: seats and prices of the EU alternatives; Pingen's price after the postage rise.

A first-hand read still needs the vendor and regulator hosts on the session's allow-list.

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

Seen on 16 December 2026 as web-search extracts (pages not opened):

- S1. `lettermint.co`: `/dpa`, `/subprocessors`, `/pricing`, `/for/agencies`, `/docs/platform/emails/idempotency`, `/knowledge-base/product/why-automatic-unsubscribe-link-broadcast-emails`, `/blog/lettermint-turns-1-and-we-are-just-getting-started`
- S2. `ahasend.com`: `/dpa`, `/privacy`, `/security`, `/trust`, `/docs/facts`, `/pricing`, `/docs/deliverability`
- S3. `help.brevo.com/hc/en-us/articles/360001005510` and `/19100260472850`, `brevo.com/legal/termsofuse`, `brevo.com/press/brevo-500-million-funding-round`
- S4. `sinch.com/legal/data-protection-agreement-sub-processors`, `documentation.mailjet.com/hc/en-us/articles/25750983876763`
- S5. `mailersend.com`: `/privacy-policy`, `/legal/security-statement`, `/help/custom-headers`, `/help/plans-features-and-limits`; `techcrunch.com/2022/04/28/vercom-acquires-marketing-automation-startup-mailerlite-for-90m`
- S6. `scaleway.com/en/transactional-email-tem`; owner: `sota.io/blog/eu-email-api-comparison-2026-cloud-act-gdpr-transactional-email-finale`
- S7. `hackceleration.com/labs/european/french-transactional-email`, `europeanpurpose.com/tool/sweego`
- S8. `support.google.com/a/answer/81126`, `/a/answer/14229414`, `/mail/answer/14668346`
- S9. `senders.yahooinc.com/faqs`
- S10. `support.microsoft.com/en-us/outlook/fix-ndr-error-550-5-7-515-in-outlook-com`
- S11. `postmaster.gmx.com/en/requirements-and-recommendations`, `postmaster.web.de/en/requirements-and-recommendations`
- S12. `postmaster.t-online.de/index.en.html`; `mapp.com/blog/t-online-requires-strict-alignment-for-dkim`
- S13. `certified-senders.org/regulations/ip-certification/en/criteria.pdf`, `certified-senders.org/participants`
- S14. `dmarc.org/2026/05/ietf-publishes-updated-dmarc-specification`
- S15. `pingen.de/en/prices`, `group.dhl.com/de/presse/pressemitteilungen/2026/deutsche-post-ag-passt-briefporto-und-produkte-zum-ersten-januar-2027-an.html`

Repository records:

- R1. `docs/archive/saas-plan-2026-12/research/email-crm-marketing.md` — web-search extracts of 4 December 2026; its sources include https://techcommunity.microsoft.com/blog/exchange/strengthening-email-ecosystem-outlooks-new-requirements-for-high-volume-senders/4399730 and https://klaviyo.com/uk/blog/gmail-and-yahoo-bulk-sender-requirement
- R2. `docs/saas/research/hetzner-hosting.md` — 15 December 2026; mail ports from https://docs.hetzner.com/cloud/servers/faq/
- R3. `docs/archive/EMAIL_SUBSYSTEM_SPIKE.md` (14 June 2026; https://www.pingen.com/en/post-api/), `docs/ANWALTSDOSSIER.md`, `docs/GIFT_VOUCHERS.md`, `.env.example`
- R4. `docs/SAAS_PLAN.md`, chapters 2.5, 3 and 7.8

## Second reading (16 December 2026)

64 web searches; page fetches still failed, so every [S n] fact is a search extract. No client, person or project name went into a query.

**(a) Confirmed.** Lettermint's seat, EU-only processing and DPA [S1]; the owners of Scaleway, Mailjet and MailerSend; Scaleway's Scale fee [S4][S5][S6]; the Gmail and Microsoft rules [S8][S10]; Pingen's price [S15].

**(b) Corrected (old → new).**

- Lettermint and AhaSend seat, data location, price: not confirmed → table 1.1. AhaSend custom headers: not checked → yes.
- MailerSend: contracting entity "possibly US" → MailerSend, Inc., New York; `List-Unsubscribe` on any plan → Professional and Enterprise only.
- Brevo: "partly EU regions of US clouds" → EU hosting, maintenance access from the USA and India.
- Yahoo: threshold of 5,000 mails a day → none published.
- GMX and WEB.DE: "authentication expected" → DKIM mandatory and aligned; T-Online adds exact alignment (vendor reports only).
- Alliance criteria: now dated June 2026, ceilings 0.3 % complaints and 1.0 % hard bounces.
- DMARC revision: open → RFC 9989 to 9991. Postage 2027: open → EUR 1.15.
- Second marketing provider: "Brevo, MailerSend or AhaSend" → AhaSend.

**(c) Still unconfirmed.** The list in "Not confirmed / to re-check at build time" and every remaining †.

**(d) Recommendation.** The primaries stand: Scaleway for transactional, Lettermint for marketing mail — no longer provisional on seat, data location, DPA and price, but waiting for one answer from its support. AhaSend is cheaper, certified and documents own unsubscribe headers, yet did not replace it: its DPA names a Norwegian host and an optional US location, and its own pages disagree on seat and certification, so "EU only" is not confirmed in writing. It is now the fixed second adapter; Brevo and MailerSend are out. To revisit: the pause rule allows 2 % hard bounces, twice the alliance's ceiling.
