# E-mail marketing / CRM / retention platforms for Shopify — pricing and AI capabilities

Research date: 4 December 2026. List prices in USD per month unless marked EUR, excluding VAT.

**Method and its limit.** Direct page fetches were blocked in this session: `www.klaviyo.com` and `help.shopify.com` are outside the session's allowed network domains and have to be allowed in the session's network settings before official pages can be read. All numbers come from web-search extracts of vendor help pages, investor material and third-party price trackers dated August–December 2026.

- **VERIFIED** — two or more independent sources agree, or an official vendor/investor page was quoted in the extract.
- **REPORTED** — one secondary source, or sources that disagree (range given).
- **ESTIMATE** — my own arithmetic, shown.

---

## 1. Key findings

1. **Klaviyo is the incumbent to design around, not to beat.** It runs on about 14% of all Shopify stores (458k–479k) but about 50% of Shopify Plus stores, and holds about 58% of the "stores with any e-mail app" category. Among the top-1,000 German online shops it is now sole number two behind SAP Emarsys. Advice-heavy, higher-priced, growing shops are the Klaviyo-heavy part of the market.
2. **Klaviyo's e-mail bill: $30 (1k profiles), $100 (5k), $150 (10k), $400 (25k), $720 (50k), $1,380 (100k) per month**, 10 sends per profile included. A new "Marketing" plan (November 2026) bundles Customer Hub, reviews and social for 20–40% more. Since February 2025 billing follows *active profiles* (every emailable profile, including never-subscribed ones) with automatic upgrades — the most-cited merchant complaint.
3. **Klaviyo prices its AI agents low to win adoption.** Composer (marketing agent, generally available 13 October 2026) has a free tier and costs $20/month for 2,000 credits. Customer Agent costs about $0.67–0.70 per resolved conversation. Management says it prioritises adoption over monetisation. "AI writes your campaigns" is already a near-free commodity.
4. **No mainstream platform writes an individual mail per customer with a human review desk.** Klaviyo, Omnisend, Shopify, Mailchimp, Brevo and ActiveCampaign generate copy per campaign or flow and personalise by *selecting* variants, products and send time. Closest specialists: LTV.ai ($500/month minimum, campaign-level approval), Retain AI (individual win-back mails, $49 for 500, no review), Needle (managed service from $2,999/month). "Individually written + grounded in advice chat and orders + reviewed + consent ledger" is a real gap.
5. **Shopify's native stack is free and good enough for the long tail.** Shopify Messaging (renamed Shopify Email, now with SMS and WhatsApp) includes 10,000 mails per month, then $1 per 1,000; segmentation is included; Sidekick drafts copy and segments. A shop with 10k contacts pays about $70/month. Any own newsletter module competes with that.
6. **Do not make "replace your ESP" a condition of sale.** Reported switching cost from Klaviyo: about 80 hours of rebuild plus one to six weeks of warm-up, 9–14 months to break even. Build a *sending-route abstraction*: own sending for 1:1 outreach and for shops without an ESP, plus a Klaviyo route. LTV.ai does exactly this ("Send with LTV.ai or Klaviyo").
7. **Keep the own e-mail system narrow.** Own what differentiates: 1:1 AI outreach, review desk, consent ledger with double opt-in and audit trail, letters, a simple Rundmail. Do not chase parity on flow builders, pop-ups, SMS, reviews, loyalty or predictive send time.
8. **A credible price for an "AI 1:1 outreach" add-on next to Klaviyo is about EUR 99–499 per month, metered on mails approved and sent** (roughly EUR 0.25–0.50 per reviewed mail), never on profiles. Arithmetic in 3.3.
9. **Platform spend is small next to labour spend.** Shops pay $0–$200/month up to 10k contacts and $200–$1,600 at 25k–100k; Klaviyo's blended average is about $612 per customer per month. Shops that outsource pay a Klaviyo agency $3,000–$10,000/month on top. The budget to capture is the agency and labour budget.
10. **The German hosting advantage is shrinking.** Klaviyo opened a Germany-based EU environment in limited availability on 15 September 2026 (new contracted customers; migrations from Q1 2027; general availability targeted 2027); EMEA ex-UK revenue grew 40%. By 2027, "EU-hosted" will not differentiate; a provable consent chain, audit trail, erasure and retention will.
11. **Double opt-in is the de-facto German standard and a recurring integration pain.** Shopify has a native DOI switch, Klaviyo sets DOI per list, and shops that enable both send two confirmation mails. Owning this cleanly solves a real problem.
12. **The CJEU ruling of 13 November 2025 (C-654/23) widened the existing-customer exception** (§ 7 Abs. 3 UWG). It may be the legal basis for personal post-purchase outreach to customers without newsletter consent; all conditions remain cumulative and warning-letter risk stays high. Needs the lawyer.
13. **Deliverability is table stakes.** Gmail/Yahoo (2024) and Outlook (5 May 2025) require SPF, DKIM, aligned DMARC and one-click unsubscribe above 5,000 mails per day. Raw sending costs $0.10–$1.80 per 1,000. Per-tenant sending subdomains with automated DNS checks are mandatory.
14. **Yotpo left e-mail and SMS** (shut 31 December 2025, customers handed to Attentive). Point solutions in sending get squeezed between Klaviyo and Shopify; a new entrant must own a different job and treat sending as plumbing.

---

## 2. Detailed findings

### 2.1 Price by list size (USD/month)

| Vendor / plan | Billable unit | 1k | 5k | 10k | 25k | 50k | 100k | Included sends | Status |
|---|---|---|---|---|---|---|---|---|---|
| **Klaviyo Email** | active (emailable) profiles | 30 | 100 | 150 | 400 | 720 | 1,380 | 10× profiles | VERIFIED |
| **Klaviyo Marketing** (new Nov 2026) | active profiles | n/f (25 at 500) | 130 | 195 | 505–575 | 885–1,006 | 1,610 | 10× | REPORTED, in flux |
| **Omnisend Standard** | subscribers + non-subscribed; unsubscribed free | ~20 | 81 | 132 | 282 | 413 | 900 | 12× contacts | VERIFIED 5k–50k |
| **Omnisend Pro** | same | 59 | ≤105 | 150 | 400 | 715 | 1,334–1,344 | unlimited (fair use) | REPORTED |
| **Shopify Messaging** | e-mails sent | 0 | 30 | 70 | 190 | 355 | 610 | 10,000 free | ESTIMATE, 8 sends per contact |
| **Mailchimp Essentials** | all contacts incl. unsubscribed | 26.50 | 75 | 110 | 270 | 385 | cap 50k | 10× | REPORTED |
| **Mailchimp Standard** | same | 45 | 100 | 135 | 310 | 450 | 800 | 12× | REPORTED |
| **Brevo Standard** | e-mails sent | EUR 15–55 | 75–89 | ≤ EUR 129 | n/f | ≤ ~429 | n/f | by volume | REPORTED, mapped at 8 sends |
| **ActiveCampaign Plus** (annual) | contacts | 49 | 179 | 189 | 389–489 | 609 | 799–1,199 | 10× | REPORTED, conflicting |
| **Drip** | subscribers | 39 | 89 | 154 | 369 | 699 | 1,199 | unlimited | REPORTED |
| **CleverReach Pro** (EUR) | recipients | n/f (18 at 500) | 72–75 | 120–129 | 240–255 | 480 | n/f | flat-rate | REPORTED |
| **rapidmail** (EUR) | contacts | n/f (15 at 500) | ~55 | ~120 | ~194 | n/f | n/f | unlimited | REPORTED, weak |

Shopify Messaging arithmetic (assumes marginal tiers of $1 / $0.65 / $0.55 per 1,000 above 10k / 300k / 750k): 5k contacts → 40,000 mails → $30. 10k → 80,000 → $70. 25k → 200,000 → $190. 50k → 400,000 → $290 + 100,000 × $0.65 = $355. 100k → 800,000 → $290 + $292.50 + $27.50 = $610.

Brevo data points (two German sources agree): Starter EUR 7 / Standard EUR 15 at 5,000 mails; EUR 28 / EUR 55 at 20,000; EUR 70 / EUR 129 at 100,000; Professional from $499 for 150,000; free plan 300 mails per day.

### 2.2 Klaviyo in detail

| Item | Value | Status |
|---|---|---|
| Free plan | 250 active profiles, 150 mobile credits | REPORTED |
| Billing basis | Active profile = has an e-mail address, not unsubscribed or suppressed; never-subscribed profiles count. New billing preferences since 18 Feb 2025; the plan must cover the active-profile count or it is upgraded next cycle | VERIFIED (help centre, staff answers) |
| Tier cliffs | 10,000 → 12,500 profiles raises Email from $150 to $275 | REPORTED |
| SMS | Credits replaced by per-message dollar rates in July/August 2026; Germany was 12 credits (about $0.108) per SMS before | REPORTED |
| Composer (K:AI marketing agent) | Beta June 2026, GA 13 Oct 2026. Audits flows, forms, segments; drafts campaigns and whole flows from a prompt; scheduled tasks; "Skills"; never publishes without sign-off; EN/FR/DE | VERIFIED |
| Composer price | Free 500 credits per cycle; $20/month for 2,000; about $10 per extra 1,000; Klaviyo estimates $0.10–$10 per created campaign | REPORTED |
| Composer adoption | Over 10,000 daily active accounts, about 5% of daily active accounts | VERIFIED (Q3 call) |
| Customer Agent | AI service agent billed per resolved conversation: from $50 for 75; pricing builder shows $700 at 1,000 (slider 75–5,000) | VERIFIED (help centre + tracker, 3 Dec 2026) |
| Customer Hub | Personalised account area with self-service; from $20/month up to 10,000 profiles; included in Marketing plan | VERIFIED |
| Other add-ons | Helpdesk from $10 for 50 tickets; Marketing Analytics from $100 (holds predicted CLV); Advanced KDP from about $500 | REPORTED |
| "Personalized campaigns" | Each recipient gets the variant predicted to win — selection, not individual writing | VERIFIED |
| EU data residency | Germany-based environment in limited availability from 15 Sep 2026; existing accounts from Q1 2027 | VERIFIED |
| Scale | Q3 2026 revenue $387.2M (+25%), 211,000+ customers, NRR 108%, FY26 guidance $1.537–1.541B, EMEA ex-UK +40% | VERIFIED |
| Average revenue per customer | $387.2M ÷ 211,000 ÷ 3 ≈ **$612/month** (blended, incl. SMS and enterprise) | ESTIMATE |
| Shopify relationship | $100M investment and seven-year partnership (2022), recommended e-mail solution for Shopify Plus; deeper integration 9 Mar 2026 (Locale Aware Catalogs) | VERIFIED |

### 2.3 Shopify native

| Item | Finding | Status |
|---|---|---|
| Scope | Shopify Email renamed Shopify Messaging (10 Dec 2025) with SMS; WhatsApp campaigns since Spring '26 | REPORTED |
| Price | 10,000 free mails per month on all paid plans; then $1 per 1,000 to 300,000, $0.65 to 750,000, $0.55 beyond | VERIFIED (many consistent sources; official page not read) |
| What counts | Manual and automated mails; abandoned-checkout mails reported as always free | REPORTED |
| Segmentation | Included in every admin; filters on purchases, location, tags, consent; segments can trigger Shopify Flow | VERIFIED |
| Automations | Templates for welcome, abandoned checkout/cart/browse, post-purchase, win-back; inside the Messaging app since 24 Mar 2026 | REPORTED |
| AI | Magic writes copy and subject lines; Sidekick builds segments, drafts mail and discount, merchant confirms; no autonomous launch | REPORTED |
| Sending for third parties | Flow's "Send marketing email" reaches subscribed customers only; no public API for apps to send through Shopify Messaging found | REPORTED |

### 2.4 AI capabilities

| Vendor | Generative | Individually written per recipient | Human review | AI price |
|---|---|---|---|---|
| Klaviyo | Composer: campaigns, flows, audits; predictive CLV, next order, send time | No — variant selection, dynamic blocks | Sign-off per campaign/flow | Free tier; $20 per 2,000 credits |
| Omnisend | AI writer, subject lines, AI segment builder, product recommender (Pro) | No | Standard | Included |
| Shopify | Magic, Sidekick | No | Merchant confirms | Included |
| ActiveCampaign | "Active Intelligence" agents, open to all plans since Oct 2025 | Not evidenced | Standard | Included |
| Mailchimp, Brevo, Drip | Assistants exist (not re-verified here) | Not evidenced | Standard | Included or add-on |
| Attentive | AI Essentials/Grow/Pro; AI Journeys "1:1 triggered messaging" | Claimed, not confirmed | Not evidenced | Quote; Journeys per click |
| LTV.ai | Agents build up to five campaigns each morning | Claims a "computationally unique" mail per recipient | Approval in Slack, per campaign | $500 minimum; $0.004 per mail |
| Retain AI | Win-back mail per lapsed customer from purchase history, custom image | Yes | None visible | Free; $49 for 500 mails |
| Needle | AI drafts, human designers | Not evidenced | Yes, managed service | From $2,999 |
| ShopLoop / SynthAI | AI win-back / AI e-mail agent | Unclear | Unclear | $19 / from $99 flat |

No source shows a per-customer mail grounded in a *sales conversation* plus order history, reviewed at a desk, with a consent and objection re-check before sending.

### 2.5 Consent, double opt-in, deliverability (Germany)

| Topic | Finding | Status |
|---|---|---|
| Baseline | § 7 Abs. 2 Nr. 3 UWG requires prior express consent; no statutory DOI duty, but DOI is the accepted proof; the confirmation mail must be free of advertising | VERIFIED |
| Existing customers | § 7 Abs. 3 UWG; CJEU C-654/23 (13 Nov 2025) treats even a free account as a sale context; conditions stay cumulative | VERIFIED (law-firm notes) |
| Case law 2026 | OLG München, 23 Apr 2026, 29 U 599/24 e (DOI, coupling ban) — not analysed | REPORTED |
| Shopify | Settings → Notifications → Customer notifications → Marketing double opt-in; pending customers get no marketing | VERIFIED |
| Klaviyo | DOI per list, inherited from an account default; DOI in both systems sends two confirmation mails | VERIFIED |
| CleverReach, rapidmail | DOI built in, hosting in Germany; CleverReach has a Shopify app with sync complaints; no native rapidmail–Shopify integration found | REPORTED |
| Sender rules | Above 5,000 mails per day: SPF, DKIM, aligned DMARC (p=none or stricter), one-click unsubscribe | VERIFIED |
| Sending domain | Klaviyo requires a branded sending domain plus DMARC for bulk senders | VERIFIED |
| Infrastructure cost | Amazon SES $0.10 per 1,000; Resend $20 for 50,000; Postmark $15 for 10,000 | REPORTED |
| AI Act | Art. 50 transparency applies from 2 Aug 2026 (Omnibus delayed only high-risk rules); chatbot disclosure applies; no blanket label for every AI text | REPORTED |

### 2.6 Market shares and spend

| Metric | Value | Source | Status |
|---|---|---|---|
| Klaviyo on Shopify stores | 14.0–14.2% (458,365–479,457) | Store Leads, Oct–Nov 2026 | VERIFIED |
| Klaviyo on Shopify Plus | 50.2% | Store Leads | REPORTED |
| Stores with any e-mail app | 35.65%; Klaviyo 57.6% of category; Mailchimp 12.24%, Omnisend 3.18% of all stores | StoreInspect, 508,680 stores | REPORTED |
| Shopify Messaging | about 10.6% | roundup citing Store Leads | REPORTED, weak |
| Top-1,000 German shops | Emarsys 19.6%, Klaviyo 10.0% (2025; 7.9% in 2024); 2026: Klaviyo alone second, gap 42 shops | Publicare | REPORTED |
| German Shopify stores | 108,000–121,000 live; 5,200–5,900 Plus | Store Leads via secondary | REPORTED |
| E-mail share of revenue | about 27% in Klaviyo's cohort; 15–20% typical per agencies; flows earn 41% of e-mail revenue from 5.3% of sends | Klaviyo, Darkroom | REPORTED |
| Agency retainer | $3,000–$10,000/month; full retention stack $4,000–$17,500 | agencies | REPORTED |
| Leaving Klaviyo | about 80 hours + 4–6 weeks warm-up (one case: 9 days for 60,000 contacts); break-even 9–14 months | vendor/agency blogs | REPORTED |

### 2.7 Others, briefly

- **Attentive**: no public prices; third-party estimates from $300/month to five-figure minimums. **Postscript**: Shopify-only SMS, $49 minimum spend at $0.009 per SMS, tiers at $100 and $500.
- **Emarsys (SAP)**: enterprise omnichannel, quote only, leader in the German top 1,000. **Inxmail** (Freiburg): mid-market and enterprise, from about $200/month. **Mailingwork**: Mittelstand/enterprise, German servers, no public prices. None targets small Shopify merchants.
- **Chatarmin** (DACH WhatsApp + e-mail CRM): demo-only pricing; Meta charges EUR 0.1131 per German marketing message since 1 Oct 2026. WhatsApp is the DACH substitute for SMS and is now native in Shopify Messaging.

---

## 3. Implications for the SaaS plan

### 3.1 Own e-mail system or integration?

**Both, with a deliberately small own system.**

- Many target shops already pay Klaviyo and depend on its flows; "switch first" loses those deals.
- The long tail runs on Shopify Messaging, a German newsletter tool or nothing; a simple, legally clean newsletter serves them.
- 1:1 outreach needs no bulk ESP: hundreds to a few thousand plain, personal mails per shop per month, from the merchant's own subdomain. Own sending is cheap and controllable.

| Layer | Own | Integrate |
|---|---|---|
| Consent of record | Ledger, DOI, audit trail, erasure, synchronised with Shopify (existing design) | Sync Klaviyo subscription status; never two DOI mails |
| 1:1 AI outreach + review desk | Core | Optional Klaviyo route: event with generated subject/body into a merchant flow, or a campaign draft in the merchant's account |
| Rundmail, templates, sender identities | Yes, capped in ambition | Klaviyo shops keep bulk mail there |
| Flows, pop-ups, forms, SMS, reviews, loyalty | No | Klaviyo, Shopify Messaging, Flow |
| Audiences and Eingang signals | Yes | Export as Shopify tags/metafields so native segments, Flow and any ESP can use them |
| Letters, vouchers, countdowns | Yes — no ESP offers letters | — |

### 3.2 Positioning

- Not an e-mail tool: *an AI sales team that knows each customer from conversation and order history, proposes whom to contact, writes the personal mail and lets you approve it* — on top of whatever sends the newsletters.
- Versus Klaviyo: Composer writes campaigns for segments; this product writes to people, from advice conversations Klaviyo does not have. Customer Agent plus Customer Hub is the direct threat to the on-site assistant.
- Versus Shopify native: free broadcasts, but no conversation memory, review desk or consent audit trail.
- DACH: provable consent, single DOI, erasure, retention, German operations, letters. Do not rely on EU hosting alone.

### 3.3 Pricing

Platform spend today (USD/month):

| List | Low (Shopify Messaging) | Typical (Omnisend / Klaviyo Email) | High (Klaviyo Marketing) |
|---|---|---|---|
| 1k | 0 | 20–30 | n/f |
| 5k | 30 | 81–100 | 130 |
| 10k | 70 | 132–150 | 195 |
| 25k | 190 | 282–400 | 505–575 |
| 50k | 355 | 413–720 | 885–1,006 |
| 100k | 610 | 900–1,380 | 1,610 |

Plus SMS/WhatsApp, reviews and analytics add-ons ($20–$500), and $3,000–$10,000 for an agency where outsourced.

"AI 1:1 outreach" add-on (ESTIMATE):

- Value: 500 reviewed mails × 1.5% incremental orders = 7.5 orders × EUR 800 = EUR 6,000 revenue; at 30% gross margin EUR 1,800. A fee of 10–20% of that is EUR 180–360 per month.
- Cost: sending is below EUR 0.002 per mail; take the model cost per mail from the existing AI cost metering.
- Anchors: Retain AI about $0.10 per unreviewed mail; agent resolutions $0.67–$1.00 (Klaviyo, Gorgias); LTV.ai $500 minimum; flat AI apps $19–$99; Composer $20.
- Proposal: **EUR 99 (about 200 mails), EUR 249 (about 750), EUR 499 (about 2,000); overage about EUR 0.30 per sent mail.** Charge only for approved and sent mails; show attributed orders next to the invoice; sell through a 30-day pilot with a holdout group.

### 3.4 Build / do not build

Build: sending-route abstraction; per-tenant sending subdomain with automated SPF/DKIM/DMARC checks and warm-up limits; Klaviyo connector (read segments and engagement, write events and properties); single-DOI orchestration; a review desk that scales (batch approval, sampling, auto-approve rules after a trust period); holdout-based attribution.

Do not build: flow-builder parity, pop-ups, SMS, loyalty, reviews, predictive send time, a template marketplace.

### 3.5 Risks

- **Commoditisation**: Klaviyo gives agents away; Shopify bundles Sidekick. Differentiate on data others lack and on the operator workflow.
- **Platform dependency**: the Klaviyo route depends on API terms; attribution for those sends lives in Klaviyo.
- **Shared reputation**: isolate tenant domains and enforce limits.
- **Legal**: AI-written personal mail is advertising under § 7 UWG; re-check consent and objections per send; keep human review as a principle.
- **Price pressure**: flat AI win-back apps exist; answer with measured incremental revenue on high-AOV shops.

---

## 4. Gaps and uncertainties

- Official pricing pages were not read (network policy); re-check every vendor calculator before quoting.
- Klaviyo's structure changed in November–December 2026; Marketing-plan prices at 25k/50k differ between trackers; German SMS rates under the new model and EUR price lists were not found.
- Brevo, rapidmail and ActiveCampaign prices conflict at higher tiers; CleverReach and rapidmail at 1k and 100k were not found.
- Shopify Messaging: marginal vs. whole-volume tiers, free automations and Sidekick limits are unconfirmed; its install share is weakly sourced.
- No data on e-mail tool shares among small and mid-size DACH Shopify shops; Publicare covers the top 1,000 only, Store Leads detects only part of installs.
- Per-recipient generation claims (LTV.ai, Attentive, Bloomreach) are vendor statements; AI features of Mailchimp, Brevo and Drip and Postscript's AI pricing were not verified.
- Switching and agency costs come from parties with a commercial interest.
- Legal points are summaries of secondary sources, not legal advice.
- The 3.3 proposal is an estimate; replace the 1.5% conversion assumption with measured numbers.

---

## 5. Sources

Klaviyo
- https://help.klaviyo.com/hc/en-us/articles/115000976672
- https://help.klaviyo.com/hc/en-us/articles/24263920096027
- https://community.klaviyo.com/marketing-30/managing-active-profiles-and-billing-under-the-new-pricing-model-18413
- https://help.klaviyo.com/hc/en-us/articles/115005251108
- https://help.klaviyo.com/hc/en-us/articles/4402601857307
- https://www.klaviyo.com/blog/introducing-kai-marketing-agent
- https://www.klaviyo.com/blog/composer-marketing-agent
- https://www.globenewswire.com/news-release/2026/10/27/3389466/0/en/klaviyo-email-marketing-ai-agent-that-drafts-whole-flows-from-a-prompt-reaches-general-availability.html
- https://www.businesswire.com/news/home/20250925521199/en
- https://investors.klaviyo.com/newsroom/news/news-details/2026/Klaviyo-Delivers-Solid-Q3-with-Enterprise-Growth-Multi-Product-Strength-and-Agent-Traction/default.aspx
- https://www.fool.com/earnings/call-transcripts/2026/11/05/klaviyo-kvyo-q3-2026-earnings-call-transcript/
- https://www.klaviyo.com/solutions/customer-data-platform
- https://pricingsaas.com/companies/klaviyo/diffs/2026D337
- https://www.clyro.com/blog/klaviyo-pricing
- https://yocto.agency/klaviyo-pricing/
- https://www.emailwiz.ai/blog/klaviyo-pricing-plans
- https://bmomedia.co/blog/klaviyo-pricing
- https://topgrowthmarketing.com/klaviyo-pricing/
- https://www.omnisend.com/blog/klaviyo-pricing/
- https://saascrmreview.com/klaviyo-pricing/
- https://devbytedaily.com/klaviyo-composer-pricing-review/
- https://www.digitalcommerce360.com/2026/03/10/klaviyo-shopify-integration-cross-border-ecommerce/
- https://techcrunch.com/2022/08/02/shopify-makes-100m-strategic-investment-in-marketing-automation-startup-klaviyo
- https://developers.klaviyo.com/en/reference/events_api_overview

Shopify
- https://help.shopify.com/en/manual/promoting-marketing/create-marketing/shopify-messaging
- https://help.shopify.com/manual/customers/customer-segmentation
- https://apps.shopify.com/shopify-email
- https://www.shopify.com/blog/double-opt-in
- https://eseospace.com/blog/shopify-messaging/
- https://skalum.agency/en/shopify-email-pricing/
- https://www.tinyalbert.ai/blog/shopify-email-marketing-cost
- https://tenten.co/shopify/shopify-sidekick-2026-deep-dive/
- https://community.shopify.com/t/shopify-flow-email-error-customer-not-subscribed-to-marketing-need-alternative-solution/570799

Other platforms
- https://support.omnisend.com/en/articles/2283169
- https://support.omnisend.com/en/articles/4222802
- https://www.omnisend.com/pricing-comparison/
- https://www.sendx.io/blog/omnisend-pricing-plans-costs-alternatives-2026
- https://getkanal.com/blog/omnisend-pricing
- https://support.omnisend.com/en/articles/11646451-getting-started-with-omnisend-ai
- https://drry.com/guides/mailchimp-pricing
- https://www.growthcentr.com/mailchimp-pricing/
- https://www.emailtooltester.com/en/reviews/mailchimp/pricing/
- https://mailchimp.com/help/about-additional-charges/
- https://www.stark.marketing/blog/brevo-test/
- https://smartmailing.io/de/blog/brevo-pricing
- https://www.harucon-ventures.com/de/wissen/brevo-kosten
- https://www.mailercloud.com/blog/activecampaign-pricing
- https://smtpedia.com/platforms/activecampaign/pricing/
- https://www.activecampaign.com/news/press-releases/activecampaign-opens-ai-access-to-all-active-intelligence-now-available-to-all-customers-with-new-agents-and-remote-mcp
- https://hackceleration.com/labs/drip-pricing
- https://www.emailsoftwareinsights.com/reviews/drip/pricing/
- https://www.threadpoint.agency/blogs/learn-e-mail-marketing/why-yotpo-dropping-email-sms-is-a-good-thing
- https://getkanal.com/blog/attentive-pricing
- https://stickydigital.io/blogs/direct-to-consumer-retention-topics/attentive-ai-explained-ai-essentials-ai-grow-ai-pro-and-ai-journeys-2026-guide

DACH vendors
- https://meetergo.com/blog/cleverreach-preise
- https://www.newsletter-tipps.com/tools/cleverreach.html
- https://www.fuer-gruender.de/wissen/unternehmen-fuehren/marketing/newsletter-tool-vergleich/cleverreach/
- https://apps.shopify.com/official-cleverreach-app?locale=de
- https://trusted.de/rapidmail-kosten
- https://www.emailtooltester.com/de/newsletter-tools/rapidmail/kosten/
- https://www.capterra.com/p/163590/Inxmail/
- https://capterra.com/p/218654/Mailingwork/
- https://www.spendflo.com/vendors/emarsys
- https://publicare.de/en/blog/email-marketing-ecommerce-study-2025
- https://chatarmin.com/en/features/whatsapp-costs

AI 1:1 specialists and comparables
- https://www.ltv.ai/pricing
- https://docs.ltv.ai/send/sending-routes
- https://apps.shopify.com/retain-ai
- https://apps.shopify.com/shoploop
- https://www.askneedle.com/blog/best-shopify-email-marketing-apps
- https://www.getsynthai.com/ai-email-marketing-for-shopify
- https://www.gorgias.com/blog/ai-agent-pricing

Market data, switching, agencies
- https://storeleads.app/reports/shopify
- https://storeleads.app/reports/shopify/app/klaviyo-email-marketing
- https://storeinspect.com/blog/shopify-app-market-share
- https://branvas.com/blogs/news/shopify-ecosystem-statistics
- https://eightx.co/blog/germany-shopify-landscape
- https://eightx.co/blog/average-ecommerce-email-revenue-share-by-vertical-2026
- https://klaviyo.com/products/email-marketing/benchmarks
- https://www.darkroomagency.com/observatory/retention-marketing-cost-email-sms-2026
- https://topgrowthmarketing.com/best-klaviyo-agencies-ecommerce/
- https://topgrowthmarketing.com/klaviyo-alternatives/
- https://commonthreadco.com/blogs/coachs-corner/rutsu-barefoot-email-platform-migration-omnisend

Legal and deliverability
- https://www.ihk.de/rheinhessen/recht-steuern/fuehren/geschaeftsverkehr/versenden-von-newslettern-7218642
- https://www.dr-datenschutz.de/alles-ueber-das-double-opt-in-verfahren/
- https://www.gesetze-bayern.de/Content/Document/Y-300-Z-BECKRS-B-2026-N-19321
- https://www.taylorwessing.com/de/insights-and-events/insights/2025/11/european-court-of-justice-backs-the-advocate-general
- https://www.haendlerbund.de/de/news/aktuelles/eugh-urteil-bestandskundenwerbung
- https://www.ihk.de/hanau/recht/aktuelles/neuer-inhalt04-april/urteil-des-europaeischen-gerichtshofs-zur-bestandskundenwerbung-7031490
- https://techcommunity.microsoft.com/blog/exchange/strengthening-email-ecosystem-outlooks-new-requirements-for-high-volume-senders/4399730
- https://klaviyo.com/uk/blog/gmail-and-yahoo-bulk-sender-requirement
- https://www.buildmvpfast.com/api-costs/email
- https://www.gruenberg-digital.de/ki-blog/hochrisiko-fristen-verschoben-transparenzpflicht-gilt-unveraendert.html
