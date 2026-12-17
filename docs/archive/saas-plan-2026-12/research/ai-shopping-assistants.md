# On-site AI sales assistants and AI support agents for Shopify — competitor landscape

Research date: 4 December 2026. All figures retrieved on that date unless a snapshot date is given.

**How to read the confidence labels.** Direct page reads were blocked in this session (vendor sites and `apps.shopify.com` are outside the allowed network), so every figure comes from web-search result summaries.
- **VERIFIED** = the vendor's own page was surfaced by search and at least one other source agrees, or two independent sources agree.
- **REPORTED** = one secondary source, or several secondary sources that may copy each other.
- **ESTIMATE** = my own arithmetic, shown.

Most comparison articles in this market are written by competitors (eesel, Macha, Zipchat, Rep AI, Alhena, Chatty all publish "X pricing" posts about each other). Treat every price as "check the live page before quoting it to a customer".

---

## 1. Key findings

1. **Shopify now gives away the basic product.** Since 17 June 2026 Shopify Inbox ships a free, opt-in "AI sales associate" (the "Inbox agent") that answers product and policy questions, recommends products, looks up orders and adds to cart, on every plan. It works only inside the storefront chat widget, does not start conversations, and sends no e-mail. A plain "AI chat widget for Shopify" is no longer a sellable product on its own.
2. **Nobody found in this research sells advisor + customer platform + reviewed AI outreach + consent as one product for SMB Shopify merchants.** The closest is Klaviyo (CRM and campaigns plus a Customer Agent on web chat, e-mail, SMS and WhatsApp, 100+ languages including German since 2026). BIK/Manifest and Wizybot ("AI CRM & chatbot") point the same way at the low end.
3. **Klaviyo is the competitor to plan against, not Rep AI or Zipchat.** Customer Agent starts at $50/month for 75 resolved conversations (about $0.67 each), sits on the profile and campaign data, and got custom skills and tools in 2026. Voice is announced, not shipped.
4. **Four pricing metrics dominate:** per conversation or reply ($0.19–$1.20 per conversation), per resolution or outcome ($0.67–$2.00), per site session (Rep AI's sales tiers, about $7–15 per 1,000 sessions), and flat monthly (EUR 400–800 in DACH). Revenue share exists but is rare (Big Sur AI lists "fixed fees or commission").
5. **Bill shock is the most common complaint.** Reviews of Gorgias, Rep AI, Tidio and Zipchat repeatedly mention overages, add-ons, being cut off mid-term at a traffic cap, and double metering (Gorgias bills an AI interaction and a helpdesk ticket).
6. **The second complaint is wrong answers and daily babysitting.** Reviews of Gorgias, Chatty, Sendbird, Shopify's Knowledge Base app and the Inbox agent describe invented answers. Shopify states that the merchant is responsible for the agent's accuracy.
7. **Performance claims are almost all self-selected comparisons.** "Chat users convert 4x" (Rep AI: 12.3% vs 3.1%), "16.4% chat-to-sale" (Zipchat) and "21.2% vs 6.5%" (THG) compare shoppers who chose to chat with those who did not. As of July 2026 one vendor (Alhena) wrote that no vendor or brand had published a completed holdout test for an on-site shopping agent.
8. **Gorgias published the most honest numbers, and they are small.** Influenced orders are 1.9% of online-store GMV (up to 4% in considered-purchase categories), about 14% of assistant conversations are followed by an order within three days, and Gorgias itself says about 80% of that revenue rests on the weakest signal. Plan revenue models on these, not on case-study headlines.
9. **Attribution honesty is an open position.** Vendors use windows from 24 hours (Alhena) to 3 days (Gorgias, cut from 7). None found separates direct, assisted and influenced orders the way the product in the brief does, and none offers a built-in holdout.
10. **Cross-session memory is rare.** A vendor stress test (Alhena, 2026) of 15 live shopping agents found one with cross-session recall. Shopify's agent personalises only when the shopper signs in with Shop.
11. **Human-reviewed, AI-written 1:1 e-mail grounded in chat and order history was not found in any competitor.** Chat tools hand events to Klaviyo flows. Klaviyo's Composer proposes campaign edits for review but is a campaign tool, not a per-customer review desk.
12. **DACH has few serious local players and they are expensive.** Qualimero (AI product advisor, about EUR 750/month, Shopware-centred), moinAI (from EUR 475/month, service-centred), Phaina (from EUR 750). US vendors' EU data residency could not be confirmed.
13. **Voice on the storefront is a novelty niche** (ShopWhisper, Woicely, VoiceAgent from $29/month, all with few or no reviews). It is a nice extra, not a reason to buy.
14. **Platform risk is real and current.** Shopify removed the catalog and cart tools of the old Storefront MCP endpoint and moved developers to UCP (`/api/ucp/mcp`, Checkout MCP). Anything built on Shopify's agent plumbing must expect breaking changes.
15. **Traction signals:** Tidio is on about 27,500 Shopify stores (down 10% year on year), Chatty about 9,000, Zipchat about 2,000 (up 100%). Rep AI has only about 105–131 App Store reviews. The specialist "AI sales agent" vendors are still small; the category is not won.

---

## 2. Detailed findings

### 2.1 Pricing, pricing metric and traction

Shopify App Store ratings vary by snapshot; ranges are given where sources differ.

| Vendor | Focus | Pricing metric | Published price points | Free / trial | Shopify rating (reviews) | Confidence |
|---|---|---|---|---|---|---|
| **Shopify Inbox agent** | Pre-sale chat, order lookup; widget only | Free | Free on Basic and above | n/a | 4.5–4.7 (about 5,460–5,860) | VERIFIED |
| **Rep AI** | Sales-first, proactive "behavioral AI", plus support | Monthly site sessions | Up to 3,000 sessions: Support $19, Sales $39, Concierge $46 (annual $15/$29/$37). At 80,000 sessions: $250/$578/$726. Above 500,000: custom. E-mail/social add-on $0.75 per AI-resolved conversation. Helpdesk "Rep Inbox" from $8 | 14-day trial | 4.6–4.8 (105–131) | VERIFIED (vendor pages); an older listing shows "$199/month up to 25K visitors" |
| **Zipchat** | Sales + support, web chat, WhatsApp, Instagram, Messenger, e-mail; 95+ languages | AI replies (bundles) | Annual billing: Starter $64 (750 replies, about 300 conversations), Pro $240 (3,000), Scale $480 (6,000), Scale Plus $960 (14,000). Starter monthly $80. Extra 250 replies $49 | 7-day trial, 30-day money back | 4.8–4.9 (151–207) | VERIFIED |
| **Alhena** (ex Gleen) | Shopping + support, mid-market and up | Conversations (credits) | Free 25. Monthly: Essentials $239 (200), Growth $599 (550), Scale $1,199 (1,200). Annual: $199/$499/$999. Overage $1.20 | Free tier, 14-day trial | 5.0 (6) | VERIFIED |
| **Gorgias** | Helpdesk + AI Agent + Shopping Assistant | Automated interactions, plus helpdesk tickets | $0.85–$1.00 per automated interaction, bundles of 30/30/190/530, overage about $1.50. Helpdesk plans roughly $10–$750/month by ticket volume (sources conflict) | Trial | 4.2–4.3 (about 620–708); Trustpilot 2.5 (146) | REPORTED |
| **Klaviyo Customer Agent** | CRM + campaigns + service/shopping agent | Resolved conversations | From $50/month for 75 (about $0.67 each); overage rate not found; Personalization add-on from $100/month | 50 free trial conversations | not researched | REPORTED |
| **Tidio (Lyro)** | SMB live chat + AI agent | Lyro conversations | $39 for 50 up to $700 for 1,000 ($0.70–$0.78 each); base plan from $29 | One-time free allowance | 4.7–4.8 (1,285–1,356) | VERIFIED |
| **Intercom Fin for Ecommerce** | Support agent with shopping, Shopify-only, launched May 2026 | Outcomes | $0.99 per outcome; helpdesk seats from $19–29 | n/a | not found | VERIFIED for $0.99 |
| **Wizybot** | Shopify-only chatbot + "AI CRM", WhatsApp/Instagram/Facebook/e-mail/TikTok | AI messages | Free 30 messages. Basic $69.99 (1,250 messages, then $0.07 each). Other sources: $149.99 and $500 tiers | Free plan | 4.5–4.7 (167–168) | REPORTED |
| **Chatty** (Avada) | SMB chat + AI | AI conversations | Free 50. Paid $19.99 / $68.99 / $199 | Free plan, 7-day trial | 4.9 (1,882–1,894) | Rating VERIFIED, prices REPORTED |
| **Manifest AI** (by BIK) | Shopping assistant | AI replies | $0.05 per reply (third party) vs "from $500/month" (vendor blog) | 7- or 30-day trial | 4.4–4.6 (60–62) | Conflicting |
| **Dialog** (Paris) | AI sales assistant | Flat tiers | Standard $399, Scale $799; free plan (up to 200 conversations reported) | 14-day trial | 31 reviews, rating not found | REPORTED |
| **Big Sur AI** | Sales agent, adaptive quiz, product-page prompts | Visitors; "fixed fees or commission on Big Sur driven sales" | Free up to 1,000 visitors; Pro $49–$99 (conflict) | Free tier | 0 reviews on main listing (conflict) | Low |
| **Octane AI** | Quiz, zero-party data, shopping assistant | Engagement credits | $50 for 400 credits, $100 for 900, about $200 Plus | 14-day trial | 4.9 (181) | REPORTED |
| **Yuma** | Support automation on Gorgias/Zendesk | Resolutions | Annual: $14,400 (about 12,000, $1.20), $40,000 (about 48,000, $0.83), $90,000 (about 120,000, $0.75). Shopify listing: $850 and $1,200/month | n/a | 5.0 (8–9) | REPORTED |
| **Siena** | CX agent + shopping agent, customer memory | Platform fee + tickets | $750/month + $0.90 per ticket | n/a | not found | REPORTED (partly from a competitor) |
| **Zendesk AI agents** | Enterprise support | Automated resolutions | $1.50 committed, $2.00 pay-as-you-go | n/a | n/a | REPORTED |
| **Envive** | Enterprise on-site sales agent | Custom | Not public; $15M Series A, Sept 2025 | n/a | n/a | REPORTED |
| **Qualimero** (DE) | AI product advisor for advice-heavy retail | Flat monthly | EUR 750/month entry (OMR); vendor range EUR 500–2,000 | 14-day trial | n/a (Shopware focus) | REPORTED |
| **moinAI** (DE) | Service chatbot, German hosting | Flat monthly | From EUR 475; Business EUR 750–880 | none | n/a | REPORTED |

Not priced publicly or conflicting: Delight.ai (Sendbird's rebrand, Nov 2025; "long-term memory" concierge; contact sales), Certainly by Cegeka (no public prices), Chatfuel (social/WhatsApp agent; $20–$100 plans, sources disagree), Charles (Berlin, WhatsApp commerce, sales-led).

Sources: Rep AI [1][2][3][4]; Zipchat [5][6][7][8]; Alhena [9][10][11]; Gorgias [12][13][14][15]; Klaviyo [16][17]; Tidio [18][19][15]; Fin [20][21][22]; Wizybot [23][24]; Chatty [25][26]; Manifest [27][28]; Dialog [29][30]; Big Sur [31][32]; Octane [33][34]; Yuma [35][36]; Siena [37][38]; Zendesk [39][40]; Envive [41]; Qualimero [42][43]; moinAI [44]; Shopify Inbox [45][46][47]; Delight.ai [48]; Chatfuel [49]; Charles [50].

### 2.2 Normalised cost for one reference shop (ESTIMATE)

Assumption: 50,000 sessions/month, 2% of sessions chat (passive widgets are benchmarked at 1–3% [51]), so 1,000 conversations/month, about 3 AI replies per conversation.

| Vendor | Arithmetic | Monthly cost |
|---|---|---|
| Shopify Inbox agent | free | $0 |
| Zipchat | 3,000 replies = Pro tier | $240 (annual billing) |
| Wizybot | $69.99 + (3,000 − 1,250) × $0.07 | about $192 |
| Dialog | flat Standard tier | $399 |
| Rep AI | between published points $46 (3,000 sessions) and $726 (80,000); linear interpolation | about $460, uncertain |
| Klaviyo Customer Agent | 1,000 × $0.67, if the entry rate held and all were "resolved" | about $670, plus Klaviyo itself |
| Tidio Lyro | 1,000-conversation tier | $700 + base plan |
| Gorgias | 1,000 × $0.90 | $900 + helpdesk plan |
| Fin for Ecommerce | 1,000 × $0.99, if all are outcomes | $990 + seats |
| Alhena | Scale tier (1,200 conversations) | $1,199 |
| Qualimero | flat | about EUR 750 |

The spread between paid vendors is about 6x ($192 to $1,199) for the same shop. Per-conversation meters sit at $0.19–$0.27 (Zipchat), $0.67–$0.78 (Klaviyo, Tidio), $0.85–$1.20 (Gorgias, Fin, Alhena, Yuma).

### 2.3 What each relevant competitor does

| Vendor | What it is, briefly | Segment | Languages / EU | Recurring complaints |
|---|---|---|---|---|
| Shopify Inbox agent | Free first-party agent grounded in catalog, policies, Knowledge Base facts, pages. Recommends, adds to cart, looks up orders. Reports "orders assisted". Personalises with Shop sign-in | Every Shopify store | Answers in the shopper's language; suggested replies English only | Wrong product information; "too buggy"; widget only; needs new customer accounts; not proactive [45][46][52] |
| Rep AI | Watches browsing behaviour and opens the chat when a shopper hesitates; recommends; handles order status, returns, cancellations; own helpdesk; e-mail/social add-on. Offers a 60-day money-back uplift guarantee (12% conversion, 20% AOV "average") | Shopify DTC, traffic-rich stores; "exclusively on Shopify" | Not found | Cut off before the annual term ended at a traffic cap with a $500/month upgrade prompt; charged after uninstall; answers need tuning [53][54][55] |
| Zipchat | Proactive prompts, product advice, WhatsApp abandoned-cart reminders and campaigns, AI social media manager | SMB to mid-market, international | 95+ languages; says GDPR-aligned, EU-US Data Privacy Framework participant | Reply-based billing is hard to predict (competitor's framing); entry price appears to have risen from $49 to $64–80 [5][6][7] |
| Alhena | Three agents: shopping (recommendations, bundles, upsells), sales (proactive chats and discounts), support. Cart and checkout actions. 24-hour attribution window | Mid-market and enterprise, fashion/beauty/home | Not found | High entry price ($239); few Shopify reviews [9][11][57] |
| Gorgias | Leading Shopify helpdesk. AI Agent on e-mail and chat; Shopping Assistant recommends, upsells and offers dynamic discounts; 3-day "influenced" attribution | Mid-market DTC | Not found | Cost ("out of hand"), $2.20 overage tickets, overcharges, fabricated AI answers, slow support [14][58] |
| Klaviyo Customer Agent | Agent on Klaviyo profile data (orders, loyalty, e-mail behaviour); recommends products and guides to checkout; conversation data flows back into profiles and segments; custom skills and tools (2026); Composer for campaigns; headless/MCP access | Klaviyo's installed base | 100+ languages incl. German, locale via Shopify Markets | Not researched in depth; pricing changed twice within a year [16][17][59] |
| Tidio Lyro | Live chat with AI agent; product recommendations, order questions, Shopify actions on higher plans | Small shops | Multilingual; EU hosting not confirmed | "A $49 plan becomes a $749 bill" (competitor framing); installs falling [18][19][60] |
| Fin for Ecommerce | One agent for shopping and post-purchase (returns, exchanges, order updates), variant-aware catalog, cart sync | Brands already on Intercom | Broad | A hands-on comparison reported it repeating the return policy and failing to add to cart [20][21] |
| Wizybot | Chatbot plus "AI CRM", social comment replies, WhatsApp | Small Shopify shops | Not found | Price tiers unclear across sources [23][24] |
| Qualimero | German AI product advisor, RAG on catalog, advice-heavy categories (garden, pools, heating); claims A/B test with control group | DACH Mittelstand | German; EU | No free tier; Shopify support unconfirmed [42][43] |

### 2.4 Shopify's own stack (late 2026)

| Offering | What it is | Relevance |
|---|---|---|
| Inbox agent | Free storefront AI sales associate (reported live 17 June 2026, Spring '26 Edition) | Direct substitute for a basic advisor [45][46][47] |
| Knowledge Base app | Free; FAQs and store facts that AI agents use; 3.4–3.5 stars (19 reviews); no translations, no API | Weak today, but it is where Shopify collects "common questions" [61] |
| Agentic Storefronts / UCP | Catalog syndicated to ChatGPT, Copilot, Google AI Mode; reported as on by default for eligible stores since 24 March 2026 | Off-site channel, not an on-site advisor [62][63] |
| Storefront MCP → UCP | Old `/api/mcp` catalog and cart tools removed; use `/api/ucp/mcp` and Checkout MCP. Reference app `Shopify/shop-chat-agent` (Claude-based) | Technical base and platform risk [64][65] |
| Sidekick, Sidekick Pulse | Merchant-side assistant; proactive recommendation cards in the admin | Overlaps with an operator inbox and "AI analysis" [47][66] |
| Campaign Autopilot | AI campaigns across Facebook, Instagram, Shop and e-mail, early access | Overlaps with campaign automation for small merchants [47][66] |

### 2.5 Feature matrix

Y = evidence found. P = partial or via integration. – = no evidence found in this research (not proof of absence). "Mo" = the existing product as described in the brief, not verified by me.

| Capability | Mo | Shopify Inbox | Rep AI | Zipchat | Alhena | Gorgias | Klaviyo | Tidio | Fin Ecom | Wizybot |
|---|---|---|---|---|---|---|---|---|---|---|
| Catalog-grounded product advice | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| Product cards / recommendations | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| Add to cart from chat | Y | Y | – | – | Y | – | P | P | Y (reported flaky) | – |
| Order status | Y | Y (sign-in) | Y | P | Y | Y | Y | Y | Y | P |
| Proactive engagement | – | – | Y | Y | Y | P | – | – | – | – |
| Personal offer / discount in chat | Y | – | – | – | Y | Y | P (add-on) | – | – | – |
| Voice | Y (output) | – | – | – | – | P (phone helpdesk) | announced | – | – | – |
| Cross-session memory | Y | P (Shop sign-in) | – | – | – | – | Y (profile) | – | – | – |
| E-mail / WhatsApp / social channels | P (e-mail) | – | Y (add-on) | Y | – | Y (e-mail) | Y | P | P (support) | Y |
| Customer profiles / CRM | Y | P (Shopify) | – | – | – | P (helpdesk) | Y | P | P (helpdesk) | P |
| Campaigns and newsletters | Y | P (separate apps) | – | P (WhatsApp) | – | P (on-site) | Y | – | – | – |
| AI 1:1 outreach with human review desk | Y | – | – | – | – | – | P (Composer) | – | – | – |
| Consent, double opt-in, erasure, audit | Y | P | – | – | – | – | Y* | – | – | – |
| Attribution with stated method | Y (3 classes) | P ("orders assisted") | P | P | Y (24 h) | Y (3 days) | – | – | – | – |
| Self-improvement / knowledge loop | Y | P (common questions) | P (training tools) | – | – | – | P (agent guidance) | – | – | – |
| Guided-selling quiz / configurator | Y | – | – | – | – | – | – | – | – | – |
| Physical mail | Y | – | – | – | – | – | – | – | – | – |
| German-first admin and legal defaults | Y | P | – | – | – | – | P | – | – | – |

\* Klaviyo's consent and double opt-in handling is general product knowledge, not checked in this research.

Notes: helpdesk-grade agents (Gorgias, Fin, Tidio) very likely have feedback or coaching tooling that this research did not confirm. Siena and Delight.ai both advertise customer memory [37][48]. Guided selling is covered by Octane AI and Big Sur AI (adaptive quiz), which are not in the matrix.

### 2.6 Published performance claims and how far to trust them

| Claim | Source | Trust |
|---|---|---|
| Shoppers who engage with AI chat convert at 12.3% vs 3.1% | Rep AI 2025 shopper behaviour report, via [67] | Low. Chatters vs non-chatters, no control |
| Guaranteed uplift: conversion +12% and AOV +20% "average", 60-day money back | Rep AI LinkedIn [55] | Sales claim. Same brand shows "+250%" and "+22%" in different Rep AI materials [68] |
| 16.3–16.4% average chat-to-sale vs 2–3% on site; cases 7–37.8% | Zipchat [69] | Low. Different denominators per case. Zipchat's own blog says attribution "can't tell you the sale needed it" |
| 1.9% of online-store GMV influenced (up to 4% considered purchase); +47% AOV on influenced orders; about 14% of conversations followed by an order in 3 days; about 80% of influenced revenue from the weakest signal | Gorgias Ecom Lab [13] | Medium. Platform data, caveats disclosed by the vendor |
| "Nearly doubled conversion", 2.5x with recommendations | Gorgias reports [70] | Low. Self-selected groups; partly survey of 400 decision-makers |
| +11.5% conversion, $5.35M annualised incremental revenue (Supergoop) | Envive via CB Insights [41] | Low to medium. One case, method not published |
| +30% cart value, up to +15% conversion, 16x ROI | Qualimero [43] | Low. Vendor claim; says A/B with control but publishes no method |
| 21.2% of visits with a message ordered vs 6.5% without (Cyber Week 2026) | THG Ingenuity press release [71] | Low. Same self-selection shape |
| Randomised tests: +1% to +21.7%; e.g. +1.2% conversion and +2.9% sales for generative search refinement | Compiled by Gladly [72] | Medium to high, but few and not chat-specific |
| No published completed holdout for an on-site shopping agent (July 2026) | Alhena [73], echoed by [74] | Plausible; a vendor's statement |
| AI and agents "influenced" about $77.5B of $352.4B Cyber Week 2026 sales; agent-placed orders under 0.5% of transactions | Salesforce [75]; payment vendors via [76] | "Influenced" is undefined; the 0.5% figure is the sober one |
| Only 1 of 15 live shopping agents showed cross-session recall | Alhena [77] | Low to medium. Vendor test, but consistent with the feature matrix |

### 2.7 Other entrants worth knowing

- **DACH advisors:** Phaina (from EUR 750/month, complex B2B), Fachagent (German hosting, anonymises personal data before the model, free tier) and WebChatAgent (from EUR 19/month) appear in German comparisons; all three are small and the comparison is published by one of them [83].
- **Storefront voice apps:** ShopWhisper, Woicely (voice cloning) and VoiceAgent (from $29/month plus usage) add voice shopping widgets; none has meaningful review counts [84].
- **Zipchat's EU stance:** "GDPR-aligned", EU-US Data Privacy Framework, "aligned with the EU AI Act" are the vendor's words; hosting location was not found [56].

### 2.8 Market size signals

- Germany: about 121,343 active Shopify storefronts (Store Leads via [78], 13 June 2026; REPORTED). BuiltWith-based counts are lower (81,585 [79]). Austria and Switzerland: not found.
- Installs (Store Leads, snapshot age unclear): Tidio 27,499 (−10.2% year on year), Chatty 8,968 (−1.7%), Zipchat 1,952 (+100.4%) [80][81][8].
- Funding: Envive $15M Series A (Sept 2025) [41]; Dialog EUR 3.7M seed (Nov 2025) [30]; Rep AI $6.2M round reported for mid-2026 [82] (single tracker).

---

## 3. Implications for the SaaS plan

### Positioning

- **Do not sell a chat widget.** Shopify's free agent covers "answers questions, recommends, adds to cart". The paid specialists answer with proactive engagement and omnichannel support. Neither is where the existing product is strong.
- **Sell the whole loop:** advisor → customer profile → reviewed 1:1 outreach and campaigns → measured orders. In the feature matrix this is the column no competitor fills, apart from Klaviyo in part.
- **Say "advice-heavy, higher-priced products".** Gorgias's own data shows the assistant's share of GMV doubles in considered-purchase categories (4% vs 1.9%). Qualimero charges EUR 750/month for exactly this niche on Shopware and has no confirmed Shopify offer.
- **Make honesty a feature.** Publish the attribution method (direct / assisted / influenced), show the weakest class separately, and offer a holdout mode (for example 10% of visitors see no assistant). No competitor found does this, and merchants are already sceptical.
- **Lead with DACH legal fitness** (double opt-in, consent audit trail, erasure, German admin). No chat competitor found handles consent at all. Klaviyo does, so against Klaviyo the argument is German-first defaults plus the advisor, not consent alone.

### Pricing (my recommendation, ESTIMATE)

- **Metric:** a flat platform fee by shop size with a generous conversation allowance and a hard, visible cap. Avoid a pure per-reply or per-session meter; it is the top source of bad reviews.
- **Value check for the reference shop** (conversion rate, AOV and margin are my assumptions): 50,000 sessions × 1.5% conversion × EUR 500 AOV = EUR 375,000/month. A 2–5% relative lift (the range randomised tests support) = EUR 7,500–18,750 extra revenue. At 30% gross margin that is EUR 2,250–5,625. A fee of EUR 500–800 is 9–36% of that margin, so it is defensible; EUR 1,500 is not for this shop size.
- **Anchors from the market:** Zipchat $240, Dialog $399, Alhena $599, Qualimero EUR 750, moinAI EUR 475, Klaviyo agent about $670 on top of Klaviyo.
- **Suggested bands to test:** advisor-only entry around EUR 99–149 (must beat "free" on quality and German), suite around EUR 399–799 for mid-size shops, EUR 1,200+ for large catalogs with vertical modules. Letters, printed cards and image generation should be pass-through usage, not bundled.
- **Avoid revenue share on "influenced" revenue.** If a performance component is wanted, tie it to direct-attributed orders or to a holdout-measured lift.

### Build / do not build

- **Build first:** advisor quality (grounding, add-to-cart, order status, sign-in), customer platform with consent, review desk for 1:1 mail, attribution with holdout, operator inbox. These are the gap.
- **Add, because the specialists have it:** proactive engagement (Rep AI, Zipchat and Alhena all lead with it; it moves engagement from 1–3% to a claimed 10–25% [51]).
- **Integrate rather than rebuild:** a full helpdesk (Gorgias, Zendesk, Intercom own it), WhatsApp/social inboxes, Klaviyo. Offer a Klaviyo sync so the product can be sold next to Klaviyo, not only instead of it.
- **Keep as optional modules:** configurator, vouchers, physical mail, voice. They differentiate in demos but should not be in the core tier.
- **Use Shopify's rails:** UCP/Checkout MCP for cart and checkout, Knowledge Base facts, new customer accounts. Isolate them behind one adapter because they change.

### Risks

1. Shopify improves the free Inbox agent (proactive triggers, e-mail) and absorbs the entry tier.
2. Klaviyo bundles Customer Agent, Composer and Personalization into one price for its base.
3. Per-conversation LLM cost against a flat fee; long advisory chats on large catalogs are the expensive case.
4. Merchant fatigue with "AI revenue" claims; without a holdout the product is judged like the others.
5. App Store distribution: the leaders have 1,300–5,800 reviews; a new app starts at zero.
6. Two prospects are not a market test; the DACH Shopify base of roughly 80,000–120,000 stores contains far fewer advice-heavy, mid-size shops.

---

## 4. Gaps and uncertainties

- **No official page was read directly.** `apps.shopify.com` and vendor sites must be allowed in the session's network settings to confirm prices and ratings first-hand.
- Rep AI's tiers between 3,000 and 80,000 sessions; whether the "$199 up to 25K visitors" listing is current.
- Gorgias helpdesk base prices and the Advanced-tier AI rate ($0.85 vs $0.90).
- Klaviyo Customer Agent overage rate, exact storefront shopping features, and German-market adoption.
- EU data residency, sub-processors and LLM routing for Rep AI, Zipchat, Alhena, Gorgias and Tidio.
- Whether Alhena or Rep AI ship voice; whether Rep AI and Zipchat add to cart from chat.
- The Inbox agent's exact limits (languages, order lookup rules) from Shopify's Help Center.
- Manifest AI, Big Sur AI and Chatfuel prices (sources conflict); Big Sur's review count (0 vs 608 in one locale).
- Status of Sendbird's original Shopify chatbot app.
- Shopify store counts for Austria and Switzerland; the German count varies by method.
- Competitor revenue or customer counts were not found for any specialist vendor.
- No independent, randomised study of an on-site shopping assistant was found.
- The third-party hands-on test that criticised Fin for Ecommerce could not be pinned to one URL.

---

## 5. Sources

1. https://www.hellorep.ai/pricing
2. https://www.hellorep.ai/
3. https://www.hellorep.ai/blog/ai-customer-service-cost-2027
4. https://www.hellorep.ai/blog/best-zendesk-alternatives-shopify
5. https://www.zipchat.ai/pricing
6. https://www.eesel.ai/blog/zipchat-pricing
7. https://chatty.net/blog/zipchat-alternatives/
8. https://storeleads.app/reports/shopify/app/zipchat
9. https://alhena.ai/pricing
10. https://myaskai.com/blog/alhena-ai-pricing
11. https://www.getmacha.com/blog/alhena-ai-complete-guide
12. https://www.getmacha.com/blog/gorgias-ai-agent-explained
13. https://www.gorgias.com/research/ai-shopping-assistants-are-now-officially-influencing-sales
14. https://apps.shopify.com/helpdesk/reviews
15. https://www.commslayer.com/compare/gorgias-vs-tidio
16. https://gravity.fast/blog/klaviyo-ai-agent/
17. https://www.klaviyo.com/blog/kldn-2026
18. https://www.getmacha.com/blog/tidio-pricing-explained
19. https://getkanal.com/blog/tidio-pricing
20. https://www.intercom.com/help/en/articles/14997821-fin-for-ecommerce-explained
21. https://getkanal.com/blog/best-ai-agents-for-ecommerce
22. https://aipresso.com/blog/intercom-fin-pricing
23. https://apps.shopify.com/partners/tjlabs-prod2
24. https://saasinsights.com/apps/wizybot/
25. https://apps.shopify.com/chatty
26. https://www.eesel.ai/blog/chatty-review
27. https://www.getmacha.com/blog/manifest-ai-complete-guide
28. https://apps.shopify.com/manifest-ai-shopping-assistant
29. https://apps.shopify.com/dialog-ai-sales-assistant
30. https://cross-border-magazine.com/dialog-secures-e3-7m-in-seed-funding/
31. https://apps.shopify.com/bigsurai
32. https://dtcmvp.com/vendors/big-sur-ai/
33. https://blog.getmanifest.ai/octane-ai-review-alternatives/
34. https://octaneai.com/agentic-marketing/shopping-assistant
35. https://www.getmacha.com/blog/yuma-ai-complete-guide
36. https://apps.shopify.com/yuma
37. https://www.siena.cx/pricing
38. https://yuma.ai/compare-yuma/yuma-ai-vs-siena
39. https://www.eesel.ai/blog/zendesk-ai-dynamic-pricing-resolution
40. https://www.omago.ai/blog/intercom-fin-pricing-per-resolution-real-cost
41. https://www.cbinsights.com/company/spiffy-2 and https://www.geekwire.com/2025/commerce-is-entering-the-agentic-era-envive-raises-15m-to-build-ai-agents-for-online-retailers/
42. https://omr.com/en/reviews/product/qualimero/pricing
43. https://qualimero.com/
44. https://chatarmin.com/en/blog/moin-ai-pricing
45. https://apps.shopify.com/inbox
46. https://letsengaige.com/blog/shopify-inbox/ and https://chatty.net/blog/shopify-inbox/
47. https://www.shopify.com/news/spring-26-edition-merchant
48. https://sendbird.com/blog/delight-ai-the-next-chapter-of-sendbird
49. https://www.eesel.ai/blog/chatfuel-ai-chatbot-for-ecommerce-in-2026
50. https://chatarmin.com/en/blog/hello-charles-pricing
51. https://hyperleap.ai/blog/chat-widget-complete-guide and https://www.oscarchat.ai/blog/chatbot-analytics-kpis-to-track/
52. https://getkanal.com/blog/shopify-inbox
53. https://apps.shopify.com/rep-ai-sales-associate/reviews
54. https://www.eesel.ai/blog/rep-ai-review
55. https://linkedin.com/company/TeamRepAI
56. https://www.zipchat.ai/ai-info-page
57. https://alhena.ai/blog/alhena-revenue-attribution-ecommerce/
58. https://updates.gorgias.com/publications/new-attribution-window-for-shopping-assistant-and-revenue-report
59. https://www.klaviyo.com/blog/kbos-2026-autonomous-platform-updates and https://everboost.co.uk/insights/klaviyo-kbos-2026/
60. https://www.tidio.com/blog/lyro-review/
61. https://apps.shopify.com/shopify-knowledge-base and https://help.shopify.com/en/manual/promoting-marketing/knowledge-base
62. https://www.shopify.com/news/winter-26-edition-agentic-storefronts
63. https://www.hypersku.com/blog/shopify-ai-2026/
64. https://shopify.dev/docs/apps/build/storefront-mcp
65. https://github.com/Shopify/shop-chat-agent
66. https://digitalapplied.com/blog/shopify-spring-2026-edition-sidekick-campaign-autopilot-ai
67. https://cxm.world/digital-experience/ai-agents-drive-higher-conversion-rates-and-revenue/
68. https://www.hellorep.ai/case-studies/harney-and-sons
69. https://www.zipchat.ai/use-cases/convert-store-visitors and https://www.zipchat.ai/blog/chatbot-analytics-ecommerce
70. https://www.gorgias.com/state-of-conversational-commerce-2026/research-methodology
71. https://www.thgingenuity.com/resources/press-releases/ai-shopping-assistant-peak-2026-results
72. https://www.gladly.ai/blog/conversion-rate-optimization-case-studies/
73. https://alhena.ai/blog/ai-roi-health-wellness-ecommerce/
74. https://www.beri.net/article/retail-q2-2026-ai-shopping-assistant-basket-lift-holdout-test
75. https://www.salesforce.com/news/press-releases/2026/12/03/cyber-week-results-2026/
76. https://www.briefs.co/news/ai-drives-holiday-browsing-but-agent-checkouts-barely-regist/
77. https://alhena.ai/blog/ai-agent-memory-across-sessions/
78. https://eightx.co/blog/germany-shopify-landscape
79. https://www.launchtip.com/de/blog/shopify-plus-adoptionsstatistiken-2026-wer-upgradet-und-warum
80. https://storeleads.app/reports/shopify/app/tidio-chat
81. https://storeleads.app/reports/shopify/app/chatty
82. https://newmarketpitch.com/blogs/news/ai-shopping-list-deals
83. https://webchatagent.com/blog/ai-product-advisor-comparison-2026
84. https://apps.shopify.com/shopwhisper-ai, https://apps.shopify.com/woicely, https://apps.shopify.com/voiceagent
