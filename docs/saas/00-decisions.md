# 00 — Decisions: decided, default, open

> **Owner of:** the state of every decision that shapes the product and the build. Three lists: what the owner has **decided**, what the specification sets as a **default** (the build proceeds with it unless the owner objects), and what is **open on the owner's side** (with the default the build uses until the answer arrives).
> **Not here:** the reasons behind product and market choices ([`../SAAS_PLAN.md`](../SAAS_PLAN.md)), the technical frame ([`01-foundation.md`](./01-foundation.md)).

Labels `D0`–`D18` are the decisions of the business plan, version 0.3; section 4 maps each to its new state.

## 1. Decided by the owner (15 December 2026)

| # | Decision | Consequence in the specification |
| --- | --- | --- |
| A1 | **Rebuild from scratch** as a new multi-tenant product (was D0). | A new repository, a new Shopify app, a new stack. No code path of the existing system is carried over by default. |
| A2 | **The existing system is a proof of concept (PoC).** It showed what is possible. | It is a source of rules, edge cases and lessons, written into the chapters in plain words. Its architecture, hosting and vendors are not a constraint. [`90-poc-reference.md`](./90-poc-reference.md) lists which tested rule modules are worth re-reading when a part is built. |
| A3 | **The customers are Shopify shops based in the EU**; everything is optimised for them. | German and English from the first day; further EU languages, countries, currencies and VAT handling are designed in ([`02-product.md`](./02-product.md)). Consent and marketing rules are data per country ([`15-trust.md`](./15-trust.md)). |
| A4 | **GDPR conformity by design; hosting on Hetzner; AI from an EU provider such as Mistral** (was D5: EU-only for everyone, not an option). | [`40-infrastructure.md`](./40-infrastructure.md), [`11-advisor.md`](./11-advisor.md), [`41-privacy-security.md`](./41-privacy-security.md). "Ideally" is taken as: the default route is EU-only; a non-EU-controlled provider is never used without a new decision by the owner (see O8). |
| A5 | **The plan covers the whole SaaS**: product, landing page, pricing page, authentication, documentation for merchants and developers, integration and onboarding simple enough for non-technical teams. | [`30-site.md`](./30-site.md), [`21-auth.md`](./21-auth.md), [`31-docs.md`](./31-docs.md), [`20-onboarding.md`](./20-onboarding.md). |
| A6 | **This specification is the single source of truth for the coding agents.** | [`AGENTS.md`](./AGENTS.md): the specification is changed first, then the code. |

## 2. Defaults set by the specification

The build proceeds with these. Each can be changed by the owner; a change is made here first.

| # | Topic | Default | Reason | Was | Owner chapter |
| --- | --- | --- | --- | --- | --- |
| B1 | Tenancy | One shared database, row-level security per shop, a dedicated database possible for a large tenant | One migration per release; cross-shop benchmarks possible; a missed filter returns nothing | D4 | [`01`](./01-foundation.md) |
| B2 | Distribution | One public Shopify app, unlisted until the public launch | Custom apps are limited to one store or organisation; depends on Shopify's answers (O7) | D3 | [`10`](./10-shopify-app.md) |
| B3 | Admin surface | Embedded in the Shopify admin first; the same application also runs as a standalone console for invited users | Review requirements and the "Built for Shopify" criteria favour embedded; agencies and helpers without a Shopify staff account need a door | D7 | [`19`](./19-admin-app.md), [`21`](./21-auth.md) |
| B4 | Build order | Advisor first (Phase 1), customers and outreach second (Phase 2), with the Customer X-ray as the first deliverable of Phase 2 | Needs the lightest Shopify approvals; produces the conversations the best play needs. Reversed if both prospects want the follow-up first (O3) | D16 | [`50`](./50-build-plan.md) |
| B5 | Stack | TypeScript; React Router with Shopify's app package; Hono; PostgreSQL with pgvector and row-level security; queue in PostgreSQL; Astro for the site | [`01-foundation.md`](./01-foundation.md) section 3 | — | [`01`](./01-foundation.md) |
| B6 | AI route | Mistral through its EU endpoint for all roles; a second EU route behind the same interface; the concrete model per role is chosen by the evaluation in Phase 0 and is configuration | EU provider (A4); the independent evidence on quality is thin, so the choice is measured, not assumed | D5 | [`11`](./11-advisor.md) |
| B7 | Database operations | PostgreSQL run by us on Hetzner: primary, standby in a second location, continuous backup, a monthly restore drill | The owner asked for Hetzner; Hetzner sells no managed database (O9 asks whether that on-call duty is accepted) | — | [`40`](./40-infrastructure.md) |
| B8 | Mail | Two EU mail providers behind one port, split by stream: transactional mail from platform domains, marketing mail from each shop's own subdomain. The merchant's DNS records point at our zone, not at a provider, so a provider can be changed without asking merchants again | EU data flow; reputation per shop; a second provider that is real, not theoretical | — | [`17`](./17-messaging.md) |
| B9 | Own accounts | No passwords anywhere: merchants sign in through Shopify; invited users and operators with an e-mail link plus passkey | Removes password storage, reset and stuffing as problems | — | [`21`](./21-auth.md) |
| B10 | Human review | A person approves every personal mail in the first year; sampled autopilot per proven play later, as a policy the merchant sets | Expected precondition for German merchants to accept AI outreach | D10 | [`16`](./16-outreach.md) |
| B11 | Control groups | Time-boxed tests the merchant starts, a small standing holdout that feeds the pooled comparison, a control share per play; the product shows the expected time to a verdict first | The only honest proof; sized to small shops | D12 | [`18`](./18-proof.md) |
| B12 | Pooled results | The structures exist from Phase 1, but no shop's figures are pooled until two switches are on: the shop's opt-in in the data-processing agreement, and a platform switch that is turned on only after a lawyer has cleared the method as anonymous (O6). A figure is shown only above a minimum number of shops | Main route to proof for small shops and the basis of the benchmarks; the legal brief of 16 December 2026 advises against pooled data without that clearance | D13 | [`18`](./18-proof.md), [`02`](./02-product.md) |
| B13 | Bulk newsletters | Not built. Segments and events are routed to the merchant's own e-mail tool | A commodity next to the e-mail platforms | D6 | [`16`](./16-outreach.md) |
| B14 | Languages | Admin: German and English from Phase 1. Storefront widget and shopper-facing mails: German and English in Phase 1; French, Dutch, Italian, Spanish and Polish as catalogs from Phase 4. Website and help centre: German and English | First market is German-speaking; the structure is EU-wide | default | [`02`](./02-product.md) |
| B15 | Countries | Merchants in Germany and Austria in Phases 1–2; further EU and EEA countries and Switzerland from Phase 3, one by one. A country is served only when its policy row (`jurisdiction_policies`) is active; that holds for the merchant's country and for a mail recipient's country | Legal texts and consent rules are written per country; the legal brief covers ten EU countries and not Swiss law | — | [`15`](./15-trust.md) |
| B16 | Prices | Free, Start €149, Grow €449, Scale €990, Enterprise from €2,000; 30-day trial; two months free on annual payment | To be tested with the prospects before billing is built (O3) | D11 | [`22`](./22-billing.md) |
| B17 | Brand | A neutral product brand; each shop names its own advisor persona. The name is the token `{{product_name}}` until O5 is answered | A merchant's advisor should sound like the merchant | D2 | [`30`](./30-site.md) |
| B18 | Agencies | Partners who run the Desk for clients. Nothing is built for them before three interviews | Unverified demand | D18 | [`22`](./22-billing.md) |
| B19 | Second shop platform | Not before 30 paying shops; Shopify-specific code stays in `packages/shopify` and the extensions | Focus | D14 | [`01`](./01-foundation.md) |
| B20 | The proof of concept | Maintenance only from the start of the build; no bridge copy for pilots | Two systems cannot both get features from one person | D8, D17 | — |
| B21 | Scope cuts | Not in the product: a helpdesk, a newsletter editor, SMS, pop-ups, loyalty, reviews, revenue-share pricing. Later (Phase 4 or undecided): letters, inbound mail, voice, per-recipient AI images, gift vouchers | [`02-product.md`](./02-product.md) section 7 | D6 | [`02`](./02-product.md) |
| B22 | Billing mechanism | Shopify's Billing API with prices in euro: one recurring 30-day plan per shop plus a usage line with a cap the merchant approves (for top-ups). Not Shopify's hosted plan page | The hosted plan page prices in US dollars only and has neither a usage cap nor a one-time charge; the choice cannot be reversed after opting in. Needs Shopify's written confirmation (O7 d) | D11 | [`22`](./22-billing.md) |
| B23 | Shopify data intake | Webhooks over HTTPS to our own endpoint, declared in the app's configuration file; no cloud event bus of a third party. Shopify's newer event subscriptions are used for products, customers and orders only after a spike has measured their retry behaviour | A cloud event bus would add a non-EU sub-processor for customer payloads | — | [`10`](./10-shopify-app.md) |

## 3. Open on the owner's side

"Blocks" names the first thing that cannot be done properly without the answer. The build does not wait where a default is given.

### 3.1 Before anything is shown to a prospect or built

| # | What is needed from the owner | Exactly | Blocks | Default until then |
| --- | --- | --- | --- | --- |
| O1 | **Rights and relationships** (D1) | (a) What is in writing today between you and the current client, and between you and the freelancer whose Shopify organisation holds today's app. (b) Whether the client knows about the product. (c) A written agreement: who owns the know-how gathered for the client (rules, prompts, the vertical knowledge), whether the shop may be named as a reference, any exclusivity, whether a prospect in the same vertical is allowed | Using PoC-derived content (the first vertical pack), naming a reference, the prospect calls | The specification contains no client content; the first vertical pack is written with the pilots |
| O2 | **Your goal and your means** (D15) | (a) The target for month 36: a product one person lives from (about 60 shops), a small company (about 180) or more. (b) Cash you can put in and months without income from the product. (c) Start week and hours per week in 2027, hours already promised elsewhere. (d) Who sells. (e) The role of a second person. (f) A named stand-in for incidents | Whether self-service, agencies and the App Store listing are worth building; every date | The build plan assumes one full-time builder from January 2027 and no second person before Phase 3 |
| O3 | **The two prospects** | Five lines each (what they sell, yearly revenue and order value, e-mail tool, how the contact arose, what they asked for and what they were told). Then the first call with the twelve questions of the business plan, chapter 13: above all which part they want first, whether €449 a month is plausible, who would approve mails every day, and whether they sign and pay before go-live. Your set-up fee for a pilot (amount, due date) | Build order (B4), the first vertical packs, the price test (B16) | Advisor first; German-speaking shops; packs written in Phase 1 |
| O4 | **Usage numbers from the proof of concept** (D9) | One export for a stated period: conversations per 1,000 sessions, customer turns per conversation, tokens per turn, share of conversations followed by an order, mail click and redemption rates, Desk items acted on, approval-to-send time per mail, share of customers with a recorded double opt-in. Queries can be prepared for you | Allowance sizes and prices ([`22`](./22-billing.md)), the evaluation set of real questions ([`11`](./11-advisor.md)) | Planning values of the business plan, chapter 8, recalculated for the EU model prices |
| O5 | **Name, domains, company** (D2, D15) | Product name (a trademark search in the German and EU registers first), the product domain and a separate domain for links in mails, the company that signs contracts and data-processing agreements, liability insurance | The Shopify partner organisation and app, the platform mail domain (needs warm-up), the website, every legal document | Tokens `{{product_name}}`, `{{domain}}`, `{{link_domain}}`, `{{company}}` |
| O6 | **Your lawyer** | Which lawyer advises *you* (not the client's). Scope, price and date for the starter kit: data-processing agreement, technical and organisational measures, terms, privacy policy, consent texts per country, and the questions listed in [`41-privacy-security.md`](./41-privacy-security.md) | Go-live of the first pilot (the agreement gates the first customer import) | Engineering defaults marked in chapter 41; nothing goes live with real shoppers before the lawyer has answered |
| O7 | **Shopify Partner Support, in writing** (D3) | (a) May each pilot run on an app created in the pilot's own organisation before the public app is approved, and may pilots pay through a services contract until then. (b) When the requests for protected customer data and for the full order history are assessed, and how fields are added later. (c) In which currency merchants are billed and we are paid. (d) May a new public app choose the Billing API with euro prices instead of the hosted plan page. (e) Does showing the e-mail addresses that shoppers typed into the chat inside the embedded app satisfy the rule that storefront data must reach the merchant's admin, before the app writes to Shopify customers | Whether pilots can go live before the review; the billing design | One public app, pilots live after the first review, billing through Shopify |

### 3.2 About the EU-only decision (new with A4)

| # | Question | Why it is yours | Default until then |
| --- | --- | --- | --- |
| O8 | **What happens if the EU models do not pass the advisor's quality and speed thresholds in Phase 0?** Independent tests place Mistral's best model well behind the leading US models, and nobody has published a test of it in German sales dialogue with tool use. Its best model also "thinks" before answering, which costs seconds. The options: (a) launch with a more guided advisor (more decisions in code, shorter answers) on the EU model; (b) allow a leading model that is processed only in EU data centres but belongs to a US company — as the platform default or as an opt-in per merchant, named in the sub-processor list; (c) postpone the advisor and start with customers and outreach, where a person reviews every text | It trades the EU-only promise against the quality of the product's most visible part | (a). The model per role is configuration, the evaluation set is in the repository, and no US-controlled provider is used without your decision |
| O9 | **Is "an EU company whose data centres are partly EU regions of US cloud companies" EU enough?** That is Mistral's published set-up for its EU endpoint. A chain that is German-owned end to end exists (inference by Hetzner or another German host) but offers only open models from other makers | It decides the exact sentence on the website and in the data-processing agreement | Mistral's EU endpoint with zero data retention; the website says "AI processing in the EU by a French provider" and lists the sub-processors honestly |
| O10 | **Who is on call for the database?** Hetzner sells no managed PostgreSQL. Running it ourselves means you (and a stand-in) restore it at night if it fails. The alternative is one EU provider that sells managed PostgreSQL, for the database or for everything | It is your sleep and your risk | Self-run on Hetzner with a standby, continuous backup and a monthly restore drill (B7). Hetzner had a capacity shortage in 2026: open the account and order the servers early |

### 3.3 Needed during the build

| # | What | Needed by | Default until then |
| --- | --- | --- | --- |
| O11 | Accounts only you can open: Hetzner, Mistral (EU endpoint, zero-data-retention request, data-processing addendum), the mail provider, the Shopify partner organisation, the domains, the source-code host | Phase 0, day 1 | — |
| O12 | The current client and the proof of concept: maintenance only (B20)? Does the client move to the new product, when, at what price? Who keeps the old system answering links in mails already sent? | Phase 0 | Maintenance only; no move planned before Phase 3 |
| O13 | Sign-off of the scope cuts (B21): each capability of the proof of concept that the new product drops or postpones | Phase 0 | As listed in [`02-product.md`](./02-product.md) |
| O14 | Countries and support in the pilot year (B15): Germany and Austria only? Support languages and hours | Phase 0 | German and English; business hours |
| O15 | Wording of the pilot offer: price (default: half of Grow for six months), set-up fee, what is refunded if the review slips | Before the first prospect call | — |
| O16 | Pooled results (B12): accept the opt-in clause in the pilot contract | Phase 1 | Opt-in, off until accepted |
| O17 | Three interviews with Shopify agencies (B18) | Before Phase 3 | Nothing built for agencies |
| O18 | An external penetration test (quote, date) | Before the public listing | Planned in Phase 3 |
| O19 | A release freeze and vendor limits for Black Week 2027 | Phase 2 | Freeze in November |

### 3.4 In the proof of concept, independent of everything above

Both are item 34 of [`../ROLLOUT_TODO.md`](../ROLLOUT_TODO.md): check that three signing secrets are each set to their own value, in the order given there; confirm which Shopify organisation owns today's app and store. Also: the Shopify API version pinned by the proof of concept runs out of support in spring 2027.

### 3.5 Raised while the chapters were written

Each has a default the build uses until you answer; the chapter named owns the detail.

| # | Question | Chapter | Default until then |
| --- | --- | --- | --- |
| O20 | **Vertical packs of the pilots.** Which industries get a pack first, and which packs ship at the public launch? | [`02`](./02-product.md), [`13`](./13-brain.md) | The `general` pack plus one pack per pilot, written with the pilot; launch packs chosen from the waiting list at the end of Phase 2 |
| O21 | **German wording.** Formal "Sie" in the admin, website, help centre and agreements (the proof of concept said "du"); the colon form for gendered role names ("Inhaber:in"); the new terms Anlass (play), Kundenanalyse (Customer X-ray), Branchenwert (benchmark), Urteil (verdict), Vorschlag (Desk item), Beraterprofil (persona) | [`02`](./02-product.md) section 2, [`19`](./19-admin-app.md) | "Sie", the colon form and the glossary as written; tested with five merchants. Shoppers are addressed as each shop chooses (`brand.address_form`, formal by default) |
| O22 | **Real shopper questions for the AI evaluation.** May anonymised questions from the proof of concept's conversations be used to test the EU models (depends on O1)? | [`11`](./11-advisor.md) | No: scripted cases only (200 German and 50 English dialogues) |
| O23 | **Speed and cost limits of the advisor.** First visible text within 2.5 s (median) and 6 s (95th percentile), a whole answer within 20 s; daily AI budget per shop derived from its plan | [`11`](./11-advisor.md) sections 4.17 and 4.13 | As written; operators can change each budget |
| O24 | **Names developers see.** The widget's JavaScript names (`ShopAdvisor`, `<shop-advisor>`, events `shopadvisor:*`) stay neutral and independent of the product name, because a later rename breaks merchants' scripts | [`12`](./12-widget.md) | Keep the neutral names |
| O25 | **The product mark in the widget.** On which plans may a merchant hide "powered by {{product_name}}"? | [`12`](./12-widget.md), [`22`](./22-billing.md) | Shown on Free and Start, removable from Grow |
| O26 | **Outreach defaults.** Control share 20 % per play and campaign; at most one personal mail per person in 7 days and three in 30 days; a staff member may remove an offer from a mail but not change its value; the thresholds for sampled autopilot in Phase 4 | [`16`](./16-outreach.md) | As written; revisited with pilot data |
| O27 | **The Klaviyo route.** Pushing segments and events to Klaviyo sends personal data to a US company on the merchant's instruction. Offer it at all? | [`16`](./16-outreach.md), [`41`](./41-privacy-security.md) | Built in Phase 3, off by default, switched on only by the merchant with an attestation; listed as the merchant's own transfer |
| O28 | **Mail vendors in writing.** Ask Lettermint whether it switches off its hosted unsubscribe link for us and accepts several hundred customer domains; ask AhaSend to confirm that mail data stays in the EU | [`17`](./17-messaging.md) | Lettermint for marketing mail; AhaSend takes over only after its written EU confirmation |
| O29 | **A second platform mail domain for staff mail** (sign-in links, invitations), separate from mails to shoppers | [`17`](./17-messaging.md) | One platform sending host, `notify.{{domain}}` |
| O30 | **The merchant app's frame.** Nine navigation entries, Health and Plan outside the navigation; the operator console in German and English | [`19`](./19-admin-app.md) | As written |
| O31 | **Access defaults.** Support may see a shop's personal data only after an owner grants it, for 7 days; Shopify staff start as `editor`; invited users without a Shopify account arrive in Phase 2; who holds the offline recovery key next to you (part of O2) | [`21`](./21-auth.md) | As written; the recovery key holder blocks the operator set-up until named |
| O32 | **Data-protection defaults until your lawyer answers** (each goes to the lawyer with O6). The purge of an uninstalled shop runs after 28 days, because Shopify's rules cap the time after an uninstall; the Data Act's retrieval period of at least 30 days therefore runs while the app is still installed, read-only and free; consent evidence is kept 36 months after a consent ends; hashed suppressions survive an erasure until the shop is purged; Shopify subscribers without double opt-in get no marketing and no consent request by mail; customer profiles and advisor memory need a consent with the purpose "personalisation"; shoppers' data requests are processed automatically under the agreement's standing instruction; Shopify is not asked to erase when an erasure starts outside Shopify; sub-processor changes are announced 30 days ahead; a Shopify customer is created for each confirmed subscriber; approved mails carry a machine-readable AI marker but no visible label; Switzerland stays inactive; a member may undo their own mistaken opt-out within 24 hours, with a reason; profiles need an impact-assessment attestation in every served country | [`15`](./15-trust.md), [`41`](./41-privacy-security.md) | As listed |
| O33 | **Billing numbers.** Prices and allowances as in `plans.json`; the trial (from Phase 3, 30 days, at most 150 conversations and 100 AI mails, one per Shopify shop, offered at go-live rather than at install); top-ups (€40 for 250 conversations, €75 for 250 AI mails); the pilot offer (Grow at half price for six billing cycles) and a set-up fee invoiced outside Shopify only with Partner Support's written confirmation (O7 a, O15); first-response times (2 business days on Start, 1 business day on Grow, 4 business hours on Scale; O14); extra shops of one organisation are billed separately and do not pool allowances; prices shown net ("zzgl. MwSt."); no annual plan until the lawyer has answered whether a remaining annual term counts as an early-termination charge under the Data Act | [`22`](./22-billing.md) | As written; prices tested with the pilots (O3, O4, B16) |
| O34 | **Customer data.** (a) Ask Shopify for the protected address field only to keep each customer's country code, which the served-country gate needs; (b) encrypt e-mail and names with the shop's key, accepting search by whole words and prefixes only and no sorting by name; (c) value tiers as the top 10 %, the next 30 % and the rest of buyers by net spend over 24 months; (d) a capture confirmed by double opt-in attaches its conversation to the customer, for the merchant's use only | [`14`](./14-customers.md), [`10`](./10-shopify-app.md) | Yes to (a), (b) and (d); 10/30/60 for (c) |
| O35 | **Brain defaults.** (a) Answers on product pages that began as a model draft carry a machine-readable marker but no visible AI label, because a member reviewed and published each one; (b) a pack release that an operator admin marks `safety` publishes a new Brain version in every shop at once, with a notice to owners and admins; (c) the rehearsal score gates go-live only after it agrees with merchants' own ranking (75 % pair agreement over 200 rated conversations), then with a mean of at least 3.5 | [`13`](./13-brain.md) | As written; (a) goes to the lawyer with O6 |
| O36 | **Security and processing details.** (a) If Mistral does not confirm zero data retention and disabled training in writing, the AI route stays closed for shopper data and you choose between another EU route and a changed public statement (with O8, O9); (b) the provider of the support mailbox, which needs a processing agreement before first use; (c) the audit clause of the processing agreement; (d) the seat of `{{company}}`, which decides the supervisory authority for the platform's own processing (part of O5); (e) the penetration tester and budget (O18) | [`41`](./41-privacy-security.md) | (a) Closed until confirmed; (b) the first EU provider that signs; (c) documents and certificates on request, one on-site audit a year at the merchant's cost with 30 days' notice; (e) a grey-box test by an EU tester on two synthetic shops in Phase 3 |
| O37 | **Onboarding defaults.** (a) An admin, not only the owner, may accept the processing agreement during installation, after ticking that they may sign for the merchant; (b) Free's rehearsal allowance in a shop's first period (operators grant goodwill units in concierge mode; from Phase 3 a goodwill top-up of 20); (c) the advisor persona may carry a human first name, always with the label „KI-Berater“ beside it (lawyer question); (d) operators may copy a pilot's Brain from its preview store to the production shop on the owner's recorded request, the items arriving as proposals; (e) the targets: X-ray within 60 minutes of install, live within 5 days, 80 % completion per step, first approved mail within 14 days | [`20`](./20-onboarding.md) | As written |
| O38 | **Proof defaults.** (a) A cart the advisor built at the shopper's request may carry the attribution stamp without analytics consent (mode `consent_or_requested_cart`; lawyer question L3; the platform flag `proof.stamp_requested_cart` switches every shop to consent-only); (b) pay-back assumes a gross margin of 30 % until the shop sets its own (5–90 %); (c) the standing holdout of storefront visitors is off by default and offered at 5 % or 10 % together with the pooling opt-in; (d) the attribution window is 30 days, settable from 7 to 60 | [`18`](./18-proof.md) | As written; (a) goes to the lawyer with O6 |

## 4. What became of D0–D18

| Label | Topic | State |
| --- | --- | --- |
| D0 | Route | **Decided:** rebuild (A1) |
| D1 | Rights and relationships | Open (O1) |
| D2 | Name and brand | Structure is a default (B17); the name is open (O5) |
| D3 | Distribution | Default (B2); needs Shopify's answers (O7) |
| D4 | Isolation | Default (B1) |
| D5 | EU promise | **Decided:** EU-only for everyone (A4); follow-up questions O8, O9 |
| D6 | Bulk newsletters | Default: not built (B13) |
| D7 | Admin surface | Default (B3) |
| D8 | The current system | Default: maintenance only (B20); confirm with the client (O12) |
| D9 | Real numbers | Open (O4) |
| D10 | Human review | Default (B10) |
| D11 | Prices | Default (B16); price test open (O3) |
| D12 | Control groups | Default (B11) |
| D13 | Pooled results | Default (B12); clause to accept (O16) |
| D14 | Second platform | Default (B19) |
| D15 | Company, funding, people | Open (O2, O5) |
| D16 | Build order | Default (B4); prospects may reverse it (O3) |
| D17 | Bridge copy | Default: none (B20) |
| D18 | Agencies | Default (B18); interviews open (O17) |

## 5. Decision log

| Date | Decision | By |
| --- | --- | --- |
| 2026-12-15 | A1–A6 | Owner |
| 2026-12-15 | B1–B23 set as defaults by the specification | Specification |
