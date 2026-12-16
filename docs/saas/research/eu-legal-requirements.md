# EU legal requirements — engineering brief for the specification

**Collected on 16 December 2026** (ordered with the briefs dated 15 December). How: about 75 web searches, **search extracts only**. Page fetch failed for the first two hosts tried (`fpf.org`, `www.orrick.com`: outside the session's allowed network domains), so no page was opened. Articles of the GDPR, AI Act and Data Act are cited from the regulations, not re-read today. Engineering requirements, not legal advice.

Marks: **C** primary source or several consistent extracts · **S** secondary source only · **NC** not confirmed · **A** our assessment, a question for the lawyer. Source keys [..] resolve at the end.

## Recommendation

1. **Roles.** Merchant = controller, vendor = processor, with a data-processing agreement (DPA) accepted at install. The vendor is controller only for website, accounts, billing, support and security logs. No pooled or benchmark data in version 1 unless anonymous and cleared by the lawyer.
2. **"EU-only" describes our sub-processors, not the merchant's whole data flow.** Publish the flows that remain (1.3).
3. **Nothing is stored on the device before the shopper uses the widget.** Visitor ids, persistent experiment assignment, attribution stamps and analytics identifiers wait for the shop's consent signal.
4. **E-mail: opt-in confirmed by double opt-in is the only default, in every country.** Soft opt-in is a per-shop, per-country switch, default off, not offered for Poland.
5. **No automated decision about a person**: a human approves every outreach mail; no per-person prices. Ship a DPIA template; German merchants need one.
6. **AI Act: vendor = "provider", merchant = "deployer".** AI notice at the start of every chat and a permanent label; machine-readable marking of generated text and images; a visible label on generated images. A new product has no grace period.
7. **Data Act: build as if in scope** — full structured export, switching clauses, no exit fee.
8. **Widget to WCAG 2.1 AA** as the legal floor, built to WCAG 2.2 AA (section 7), with a conformance statement.
9. **The advisor states prices, discounts and health effects only from checked data**; the merchant is liable for what it says (OLG Hamm, May 2026).
10. **Model calls: EU endpoint, zero data retention, no training, minimised prompts, no content in logs.**

## 0. Positions the reference system already took

From `../../ANWALTSDOSSIER.md` and `../../SAAS_PLAN.md` 7.10: chat storage on Art. 6(1)(b)/(f) without a consent gate (F-08, unconfirmed); marketing only after double opt-in, consent text stored verbatim and versioned; unsubscribe link and imprint footer not removable; click tracking, no open pixel; existing-customer mail (§ 7(3) UWG) removed, re-examination requested (F-47); mailing Shopify single-opt-in subscribers released by that shop's lawyer (F-06) — a per-shop decision, not a product default; open: DPIA (F-04), local storage (F-14), widget AI notice (F-07).

## 1. GDPR roles, duties, transfers

**1.1 Processor duties → product behaviour** (statute text; C for [G1])

| Rule | The product or contract must |
| --- | --- |
| Art. 28(3) | DPA: subject, duration, purpose, data types, data subjects; documented instructions only; confidentiality; measures; assistance; deletion or return; audits |
| Art. 28(2), (4) | General authorisation, public sub-processor list, advance notice of changes, right to object. EDPB Opinion 22/2024: the controller must have name, address and contact of **every** sub-processor in the chain [G1] — list the model and mail providers' infrastructure too |
| Art. 30(2) | Processor record per shop, generated from configuration |
| Art. 32 | Per-shop isolation, encryption, named staff accounts, audit log, restore test |
| Art. 33(2) | Notify each affected merchant "without undue delay"; the 72 hours are the controller's (the Council's omnibus position: 96 hours, higher threshold; not law [G2]) |
| Art. 28(3)(e), (f) | Self-service export and erasure per person; a DPIA kit (section 4) |
| Art. 28(3)(g) | Export, then purge after the DPA's grace period and inside Shopify's 30 days after uninstall (`shopify-platform.md`) |

**1.2 Vendor as controller:** website visitors, merchant staff accounts, billing, support, security logs; own privacy notice and Art. 30(1) record. Using shoppers' data for own purposes (benchmarks, model tuning) would make the vendor a controller for that (A).

**1.3 Flows that remain when hosting and AI are EU-only**

| Flow | Honest description |
| --- | --- |
| Shopify | The merchant's own processor: Shopify International Ltd (Ireland) contracts with merchants in EMEA. Store, order and customer data of new European merchants are stored at rest in Europe by default (Shopify's help page, extract; storage is balanced across Google Cloud regions, the region is NC). Google Cloud Canada (Canada) and US cloud hosting stay on the sub-processor list for platform data. Transfers to Shopify Inc. rely on the Canada adequacy decision, transfers to other group entities and sub-processors on SCCs; Shopify states that international transfers take place even where the data is stored in Europe [G4][R13] (C, extracts). So: stored in Europe, processed with transfers to Canada and the US. Whatever the app writes to Shopify follows that path |
| Mail recipients | Mail goes to the recipient's mailbox provider, often in the US: transmission to the recipient, not a sub-processor (A) |
| Model provider's infrastructure | Inference in the EU/EEA, partly on EU subsidiaries of US cloud groups (`eu-ai-providers.md`). Say "processed in the EU", not "no US company involved" |
| Code hosting, CI, AI coding agents | No shopper data in repositories, CI or agent prompts; agents work on synthetic data without production access — otherwise the agent vendor is a third-country sub-processor |
| Vendor's own tools | Billing, support desk, error tracking: EU vendors, listed |

**1.4 EU-US Data Privacy Framework.** In force. The General Court dismissed the challenge on 3 September 2025 (T-553/23); the appeal C-703/25 P (filed 31 October 2025) is pending; Microsoft was admitted as intervener on 4 June 2026; no hearing date, Advocate General opinion or judgment found on 16 December 2026 [G3][R12] (C). The US Supreme Court ruling Trump v. Slaughter (reported as decided on 29 June 2026) renewed doubts about the independence of the Federal Trade Commission, on which the framework relies; the EDPB is reported to have asked the Commission in July 2026 to assess the effect; the adequacy decision is unchanged [G3b][R12] (S). Why EU-only still matters to German buyers: two predecessor frameworks were annulled; a third annulment would make every US sub-processor an urgent migration; Opinion 22/2024 has the controller verify the whole chain [G1].

## 2. Device storage and tracking

**Law.** § 25 TDDDG: storing or reading information on the device needs consent unless strictly necessary for a service the user expressly requested. DSK guidance (OH Digitale Dienste v1.2): no third route; a legitimate-interest balance does not satisfy § 25(2); the user's view decides; storage is exempt only from the moment it becomes necessary; a shopping-cart cookie is exempt; no blanket exemption for reach measurement [T1] (C, extracts). Fine up to €300,000 (S). The consent-management ordinance (EinwV, since 1 April 2025): the BfDI may recognise consent services, use is voluntary, no recognised service confirmed [T2]. France: the CNIL exempts strictly first-party audience measurement under cumulative conditions [T4] (C); A/B tests only inside those limits (S). EDPB Guidelines 2/2023 (v2, 7 October 2024) read Art. 5(3) broadly [T3]. The omnibus may move these rules; nothing is adopted [G2].

| Item | Germany (A unless marked) | Product default |
| --- | --- | --- |
| Chat history and session id once the shopper uses the chat | Exempt: requested service, set at first use. No authority statement on chat widgets found (NC) | Write at first interaction; bounded lifetime; no reuse for measurement |
| Visitor id before interaction | Not exempt | Not set |
| Control-group assignment | Not exempt before interaction; France possibly exempt (S) | Assign on the server at first interaction; persist earlier only with consent |
| Attribution parameters in the cart | Not requested by the shopper; link parameters are covered by Art. 5(3) per EDPB (NC) | Stamp only with consent, or where the advisor built the cart at the shopper's request |
| Analytics events | Consent once a device identifier is stored or read | Server-side counts without identifier; identifiers only with consent |
| Open pixel in mails | Consent (S); CNIL recommendation of 14 April 2026: consent for open tracking, narrow deliverability exemption [T4] | No open pixel |

The consent signal is the shop's banner through Shopify's Customer Privacy API (`shopify-platform.md`).

## 3. E-mail marketing

**EU frame.** Art. 13(1) ePrivacy Directive: prior consent. Art. 13(2), soft opt-in: own similar products, address obtained "in the context of a sale", objection offered at collection and in each message. CJEU C-654/23 (13 November 2025): a free account can be a "sale"; where Art. 13(2) is met no separate Art. 6 GDPR basis is needed [E2] (C; operative wording NC).

| Country | Rule | Soft opt-in | Notes |
| --- | --- | --- | --- |
| Germany | § 7(2) UWG | § 7(3), four cumulative conditions; rarely relied on [E9] | Advertiser proves each consent; after double opt-in the burden shifts (BGH I ZR 164/09) [E1]. No advertising in the confirmation mail (LG Berlin II, 29 Jan 2025; S). Coupling account creation to newsletter consent is unlawful (OLG München, 23 Apr 2026) [E1] |
| Austria | § 174(3) TKG 2021 | § 174(4); the RTR "ECG list" must be checked [E3] | Double opt-in expected [E9] (S) |
| France | L.34-5 CPCE | Yes; the CNIL says an account without purchase is not enough [E4] (C, page of 10 Jun 2026) | Sender identity and opt-out in each mail |
| Netherlands | Art. 11.7 Tw | Yes, own similar products [E5] | — |
| Italy | Art. 130 Codice privacy | "Soft spam", art. 130(4), read narrowly [E7] | — |
| Spain | Art. 21(1) LSSI, express consent | Art. 21(2) [E6] | — |
| Poland | Art. 398 PKE | Not transposed expressly — do not rely on it [E8] (S) | Fine level NC |
| Belgium | Art. XII.13 CDE | Yes [E9] (S, 2024) | — |
| Denmark | § 10(1) Markedsføringsloven | § 10(2) [E10] (C) | — |
| Sweden | § 19 Marknadsföringslagen | Yes [E11] (S) | — |

**Safe default in all ten:** unticked, separate opt-in naming the shop and the kind of content; double-opt-in confirmation without advertising; no mail before confirmation; unsubscribe link and one-click header in every mail; sender identity and imprint; honest subject (§ 6 DDG [D1]); permanent suppression.

**Evidence record:** address, shop, consent text verbatim with version and language, surface, time and IP of request and of confirmation, token hash, the confirmation mail as sent.

**Profiled marketing.** Art. 21(2)–(3) GDPR: an objection to direct marketing is absolute and covers related profiling; Art. 21(4): notice of the right at the first communication. On unsubscribe the product stops mail **and** marketing use of the profile. Whether newsletter consent covers a purchase-based profile is open (F-20).

## 4. Profiling, Art. 22, impact assessments

- Art. 22 covers solely automated decisions with legal or similarly significant effect; CJEU C-634/21 (7 December 2023) counts a decisive score as the decision [P2] (C). Advice, mail drafts a person approves and catalogue prices are outside (A). A per-person price computed without review raises Art. 22 and the notice duty of Art. 246a § 1(1) no. 6 EGBGB [C4] (S).
- DSK list under Art. 35(4), no. 11: AI that processes personal data "to steer the interaction with data subjects or to evaluate personal aspects" needs a DPIA [P1] (C via secondary quote). **Every German merchant using the advisor with profiles needs one.**
- The vendor supplies a pre-filled DPIA (processing, data categories, flows, sub-processors, model facts, retention, risks, measures), the Art. 30 entries and a profiling paragraph for the shop's privacy notice.

## 5. EU AI Act

**Timeline.** Regulation (EU) 2026/1744 (Digital Omnibus on AI): OJ 24 July 2026, in force 27 July 2026 [A1] (C).

| Item | Date |
| --- | --- |
| Art. 5 prohibitions, Art. 4 | 2 Feb 2025 [A5] |
| Art. 50(1), (3), (4) | 2 Aug 2026, not postponed [A1] |
| Art. 50(2) marking | 2 Aug 2026 for systems placed on the market from that day; 2 Dec 2026 (expired) for older ones [A1] |
| High-risk, Annex III / Annex I | 2 Dec 2027 / 2 Aug 2028 [A1] |

- **Art. 4 (new text):** providers and deployers "take measures to support" AI literacy of staff; no duty to test individuals [A1] (C).
- **Roles (A, consistent with [A4]):** vendor = provider of the AI system; merchant = deployer; model vendor = GPAI model provider with the Art. 53 duties (Mistral AI has signed the GPAI code [A7]).
- **Art. 50(1), chat.** Commission guidelines (20 July 2026; OJ C/2026/6005, 12 November 2026): notice before or at the start of the conversation; a clause in terms or an invisible mark is not enough; a consumer helpdesk bot needs it even if it seems obvious [A4] (C, extracts).
- **Art. 50(2), marking.** Covers any system generating text, image, audio or video. Code of practice (final 10 June 2026, voluntary, about 190 signatories): signed, time-stamped metadata where the format carries it; imperceptible watermark except for very short text; one layer suffices for free text; interoperable detection by 2 February 2027 [A3] (C, extracts).
- **Art. 50(4), deployer labels.** Deep fakes get a visible label. Text needs one only when published to inform the public on matters of public interest without human review and editorial responsibility [A4]. An individually approved marketing mail is outside (A; no source says so for e-mail).
- **Art. 5.** The emotion-recognition ban covers workplace and education and presupposes biometric data; customers are outside it; ordinary persuasion and transparent recommendations are not "manipulation" [A5] (S). Advisor rules: no invented urgency or scarcity, no exploiting age, disability or hardship, no inference from voice or face.
- **Germany:** KI-MIG in force 29 July 2026; the Bundesnetzagentur supervises the transparency duties [A6] (C).

## 6. EU Data Act

- Chapter VI applies since 12 September 2025. SaaS is a "data processing service"; the law in force has no carve-out for small providers [DA1] (C, extracts).
- Contract (Art. 25): switch or leave at any time with at most 2 months' notice; transition of at most 30 calendar days (longer only if technically unfeasible: notice within 14 working days, at most 7 months); then at least 30 days to retrieve data; then erasure [DA1].
- Switching charges: cost-based until 11 January 2027, **prohibited from 12 January 2027** [DA1].
- Omnibus proposal: relief for custom-made services and SME or small-mid-cap providers; extracts disagree whether it reaches contracts concluded after 12 September 2025; Council position 21 October 2026, none from Parliament — not law [DA2][G2].
- Germany: implementing act in force, Bundesnetzagentur competent since 30 May 2026 [DA4] (C). Non-binding standard clauses exist [DA3].
- Export scope: customers, consent ledger and proofs, conversations, Brain, templates, settings, metrics, in documented JSON/CSV. Whether an annual plan's remaining term is an "early termination penalty" is open (A).

## 7. Accessibility

- BFSG (European Accessibility Act) applies since 28 June 2025 to consumer e-commerce services. Obligated: the shop operator. Micro-enterprises providing services (fewer than 10 staff and at most €2 million turnover or balance sheet) are exempt, § 3(3) BFSG [B1] (C, extracts).
- Embedded third-party tools are not exempt "third-party content" because the operator controls them (S); one guide holds a chatbot is usually not itself the e-commerce service (S) [B1]. Build to the strict reading.
- The vendor is not addressed directly (A); merchants will demand conformance by contract. Target: WCAG 2.1 AA via EN 301 549 (current version NC).
- Enforcement: market surveillance by the Länder body MLBF; fines up to €100,000 and warning letters reported, no court decision found [B1] (S).

## 8. Consumer and price law

- **Liability.** OLG Hamm, 12 May 2026 (4 UKl 3/25): a company answers as perpetrator under unfair-competition law for false statements of its chatbot, hallucinations included; appeal to the BGH admitted, not final [C2] (S, consistent reports).
- **PAngV.** Total price including VAT, and base price, as on the product page. § 11: an announced reduction refers to the lowest price of the last 30 days, stated unmistakably (CJEU C-330/23, 26 September 2024; BGH I ZR 183/24, 9 October 2025) [C1] (C). Individual reductions are reported as exempt (S).
- **Health.** Health claims on food and supplements only from the EU list (Reg. 1924/2006, 432/2012) and its conditions; the advertiser bears the proof; healing promises fall under the HWG [C3] (S).
- **Advertising identity.** Commercial communication must be recognisable and name its sender (§ 6 DDG) [D1].
- **Coming.** Digital Fairness Act, COM(2026) 1100 of 11 November 2026: bans on manipulative interfaces and unfair personalisation; proposal only [C5]. The new product-liability directive treats software, cloud services and AI systems as products from 9 December 2026; German act NC [C6].

## 9. Security and other platform regulation

| Regime | Finding | Mark |
| --- | --- | --- |
| NIS2 (BSIG, in force 6 Dec 2025) | Cloud and managed-service providers are listed, but an "important entity" needs 50 or more employees, or turnover and balance sheet each above €10 million (§ 28). A solo vendor is outside; merchants pass security clauses down | C [N1]; SaaS = cloud service S |
| Cyber Resilience Act | Reporting since 11 Sep 2026, main duties 11 Dec 2027. Pure SaaS is a service, not a product; remote processing is in scope only when a product needs it. Theme extension: A | C [N2] |
| E-invoicing | Receive since 1 Jan 2025; issue from 1 Jan 2027 if 2026 turnover exceeded €800,000, otherwise from 1 Jan 2028; domestic B2B; XRechnung or ZUGFeRD | C [N3] |
| Imprint (§ 5 DDG) | Easily recognisable, directly reachable, permanently available; legal form, register, VAT id; fine up to €50,000 | S [D1] |
| B2B terms | German law reviews standard terms between businesses too; drafting is the lawyer's | A |

## 10. Authorities on language models

- DSK "KI und Datenschutz" v1.0 (6 May 2024): criteria for selecting and operating LLM applications; wrong outputs about a person can make processing unlawful [M1] (C).
- DSK guidance on retrieval-augmented systems v1.0 (October 2025): retrieval allows correction and erasure by changing documents; separate stores permit access control; it does not cure an unlawfully trained model [M2] (C).
- EDPB Opinion 28/2024 (17 December 2024): a model trained on personal data is not automatically anonymous; legitimate interest is possible under the three-step test; unlawful development can affect deployment, so a deployer should assess it; output filters count as mitigation [M3] (C/S). An expert report on LLM privacy risks (April 2025, not an EDPB position) covers a customer chatbot [M4]. No 2026 EDPB guideline on LLMs found (NC).
- Consequences: model provider as sub-processor under a DPA; EU endpoint; zero data retention and no training, in writing; no identifiers in prompts where a summary suffices; logs carry ids and token counts, never content; facts about persons come from retrieval over the shop's records; provider due diligence goes into the DPIA kit.

## Requirements checklist

"The product must …"

**Widget**
1. write nothing to the device before the shopper's first interaction (§ 25 TDDDG) [T1]
2. keep chat storage functional only, with a bounded lifetime [T1]
3. read the shop's consent signal before any identifier, experiment or attribution storage [T1][T4]
4. show an AI notice at the start of every conversation and a permanent label (Art. 50(1)) [A4]
5. meet WCAG 2.1 AA and ship a conformance statement [B1]

**Advisor**
6. state prices, availability and discounts only from checked catalogue data [C1][C2]
7. keep 30 days of price history per variant and state "was / now" or a percentage only against the 30-day low; name personal codes as such [C1]
8. block unauthorised health and healing claims with a rule set per vertical and an output check [C3]
9. use no urgency, scarcity or vulnerability-based persuasion and infer nothing from voice or face (Art. 5) [A5]
10. send prompts only to an EU endpoint with zero retention and no training; log no content [M1][M3]
11. record model, prompt version and sources per answer [C2]

**Customers**
12. export and erase one person through one path each (Art. 15, 17, 20, 28(3)(e))
13. stop marketing use of a profile on objection (Art. 21(2)–(3))
14. take no solely automated decision with significant effect; no per-person pricing without review (Art. 22) [P2]
15. enforce retention per data class, per shop

**Outreach**
16. send marketing mail only to confirmed opt-ins by default; soft opt-in per shop and country, off by default, unavailable for Poland [E1]–[E11]
17. store and export the evidence record of section 3 [E1]
18. send confirmation mails without advertising [E1]
19. put unsubscribe link, one-click header, sender identity and imprint in every mail, not removable [D1]
20. check a permanent suppression list at preparation and at send
21. require human approval of every personal mail; record approver and edits
22. use no open pixel [T4]
23. keep a provenance record per generation; carry a machine-readable AI marker in chat payloads and mail headers, signed metadata and a watermark on generated images, and a visible label on them (Art. 50(2), (4)) [A3][A4]

**Measurement**
24. assign experiments on the server; persist on the device only with consent [T1]
25. stamp carts and links only as section 2 allows
26. use aggregated data only for anything that leaves a shop's boundary

**Platform**
27. present the DPA at install, before the first import (Art. 28)
28. publish a versioned sub-processor list with region and full chain, with notice and objection [G1]
29. generate the Art. 30(2) record and the DPIA kit per shop [P1]
30. alert the merchant of a breach without undue delay, with an audit query "which shops, which persons" (Art. 33(2))
31. provide full self-service export, a 30-day transition and a 30-day retrieval period, then purge; no exit fee (Data Act Art. 25) [DA1]
32. keep production personal data out of repositories, CI and coding-agent prompts
33. show short AI-literacy material to staff users and record the acknowledgement (Art. 4) [A1]
34. assert the region of every store and process automatically

**Website**
35. carry an imprint under § 5 DDG and a privacy notice; set no non-essential storage [D1][T1]
36. publish the DPA, sub-processor list, measures, infrastructure location, and the switching and export description [DA1][G1]
37. issue or arrange e-invoices by the dates in section 9 [N3]

## Questions for the lawyer

1. Legal basis for chat storage and model calls without consent (Art. 6(1)(b) or (f)), per country.
2. § 25 TDDDG: is local chat history "strictly necessary", and for how long; cart attributes and link parameters; holdout assignment.
3. Does newsletter consent cover profiling from purchases and conversations; wording.
4. Soft opt-in after C-654/23: per country, and Poland; wording at checkout.
5. Shopify single-opt-in subscribers: mail them, re-confirm, or exclude, per country.
6. How long to keep consent proofs after unsubscribe; may hashed suppression entries survive erasure and uninstall.
7. Art. 50(2): must a machine-readable mark stay in a mail a human edited and approved; who marks when the model provider does not.
8. Art. 50(4): when is a generated product image a "deep fake".
9. Vendor's AI Act role when prompts, tools and retrieval are its own; any GPAI duty.
10. Data Act: scope for this SaaS, annual plans, theme extension as "digital asset".
11. BFSG: is the widget part of the merchant's service; what the vendor must warrant.
12. § 11 PAngV and personal discount codes; Art. 246a EGBGB notice.
13. Liability split for advisor statements in terms and DPA; insurance.
14. Pooled and benchmark data: anonymisation standard and the vendor's role.
15. Recipients' mailbox providers and Shopify in the transfer description; Swiss law for Swiss shops.
16. E-invoicing when Shopify bills the merchant (tax adviser).

## Not confirmed / to re-check at build time

- No page was opened; every fact is from extracts. Re-read the final texts: Reg. 2026/1744 (Art. 4, Art. 111), guidelines C/2026/6005, the code of practice, DSK OH Digitale Dienste v1.2.
- C-703/25 P: hearing or opinion. Omnibus 2025/0360(COD): cookie rules (extracts conflict), Data Act relief, dates.
- EinwV register; German authority statements on chat widgets, A/B tests and open pixels; use cases in EDPB Guidelines 2/2023.
- Statute wording for Italy, Belgium, Sweden, Poland (secondary sources); fine levels; Austrian double-opt-in practice.
- § 11(4) PAngV; the German product-liability act; EN 301 549 version; BFSG enforcement figures.
- OLG Hamm 4 UKl 3/25: full text and the BGH appeal.
- GPAI start date and fine-tuning threshold: not re-checked. Swiss law: not researched.
- Latest e-invoicing letter of the finance ministry: extracts give 15 October and 3 December 2026.

## Sources

Search extracts seen on 16 December 2026; the date is the document's.

| Key | Source | Date |
| --- | --- | --- |
| G1 | https://www.edpb.europa.eu/news/edpb-adopts-opinion-on-processors-guidelines-on-legitimate-interest-statement-on-draft_en | 7–9 Oct 2024 |
| G2 | https://www.europarl.europa.eu/legislative-train/spotlight-JD26/file-digital-package ; https://www.cuatrecasas.com/en/global/intellectual-property/art/digital-omnibus-eu-council-establishes-position ; https://edri.org/our-work/eu-governments-call-it-simplification-but-their-data-omnibus-deal-considerably-weakens-our-rights/ | Oct–Nov 2026 |
| G3 | https://eur-lex.europa.eu/eli/C/2025/6610/oj ; https://www.wilmerhale.com/en/insights/blogs/wilmerhale-privacy-and-cybersecurity-law-blog/20251201-european-court-of-justice-to-review-challenge-to-eu-us-data-privacy-framework | 22 Dec 2025; 1 Dec 2025 |
| G3b | https://www.faegredrinker.com/en/insights/publications/2026/9/trump-v-slaughter-implications-of-the-us-supreme-court-ruling-for-eu-us-data-transfers-and-the-data-privacy-framework | Sep 2026 |
| G4 | https://help.shopify.com/en/manual/privacy-and-security/privacy/international-data-transfers/contracting-entities ; https://help.shopify.com/en/manual/privacy-and-security/privacy/subprocessors | undated |
| T1 | https://datenschutzkonferenz-online.de/media/oh/OH_Digitale_Dienste.pdf ; https://www.datenschutz.sachsen.de/download/20260130_Cookies_und_Drittanbieter_in_Websites_und_Apps_datenschutzkonform_einbinden.pdf ; https://www.bihk.de/fileadmin/eigene_dateien/bihk/Teaserbilder/Sonstiges/Digitalisierung/20250728_Webseiten_datenschutzkonform_gestalten.pdf | v1.2 undated; 30 Jan 2026; 28 Jul 2025 |
| T2 | https://www.gesetze-im-internet.de/einwv/ | 6 Feb 2025 |
| T3 | https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf | 7 Oct 2024 |
| T4 | https://www.cnil.fr/fr/cookies-solutions-pour-la-mesure-daudience ; https://www.cnil.fr/fr/recommandation-pixel-suivi-courriels ; https://www.donneespersonnelles.fr/test-ab-consentement-traceurs | 4 Jul 2025; 14 Apr 2026; undated |
| E1 | https://betriebs-berater.ruw.de/wirtschaftsrecht/urteile/Zulaessigkeit-von-Werbeanrufen---Double-opt-in-Verfahren-18828 (BGH I ZR 164/09) ; https://www.gesetze-bayern.de/Content/Document/Y-300-Z-BECKRS-B-2026-N-19321 ; LG Berlin II 102 O 61/24: law-firm extract, page not identified | 10 Feb 2011; 23 Apr 2026; 29 Jan 2025 |
| E2 | https://www.vzbv.de/urteile/zur-zulaessigkeit-von-e-mail-werbung-nutzer-kostenloser-online-dienste-soft-opt ; https://www.reedsmith.com/our-insights/blogs/viewpoints/102luvt/ecj-rules-on-soft-opt-in-for-freemium-newsletters-no-separate-gdpr-legal-basis-r/ | 13 Nov 2025 |
| E3 | https://www.wko.at/internetrecht/e-mail-fax-telefonwerbung-telekommunikationsgesetz-detail ; https://www.ris.bka.gv.at/eli/bgbl/i/2021/190/P174/NOR40238632 | undated |
| E4 | https://www.cnil.fr/fr/la-prospection-commerciale-par-courrier-electronique-sms-mms-et-automate-dappel | 10 Jun 2026 |
| E5 | https://www.acm.nl/nl/onderwerpen/telecommunicatie/internet/regels-voor-verzenders-van-e-mailberichten/ | undated |
| E6 | https://www.aepd.es/es/documento/2018-0164.pdf | 2018 |
| E7 | https://www.garanteprivacy.it/home/docweb/-/docweb-display/print/10084158 | 17 Jul 2024 |
| E8 | https://www.prawo.pl/biznes/zgody-marketingowe-i-kontakty-handlowe-co-mowi-prawo-komunikacji-elektronicznej,530981.html ; https://lexlege.pl/komunik-elektr/art-398/ | undated |
| E9 | https://www.fieldfisher.com/en/insights/eu-e-marketing-requirements | Jan 2024 |
| E10 | https://forbrugerombudsmanden.dk/media/bjajzdv1/vejledning-om-spamforbuddet-2021-a.pdf | 25 Jun 2021 |
| E11 | https://www.riksdagen.se/sv/dokument-lagar/dokument/_sfs-2008-486 ; https://lawline.se/answers/skicka-e-post-i-marknadsforingssyfte | undated |
| P1 | https://www.ihk-muenchen.de/de/Service/Recht-und-Steuern/Datenschutz/ki/ ; https://datenschutz-hamburg.de/fileadmin/user_upload/HmbBfDI/Datenschutz/Informationen/DSFA_Muss-Liste_fuer_den_nicht-oeffentlicher_Bereich_-_Stand_17.10.2018.pdf | undated; 17 Oct 2018 |
| P2 | https://www.vzbv.de/urteile/zur-scoring-praxis-der-schufa ; https://cms.law/de/deu/legal-updates/das-schufa-urteil-des-eugh-und-dessen-auswirkungen | 7 Dec 2023 |
| A1 | https://eur-lex.europa.eu/eli/reg/2026/1744/oj ; https://www.europarl.europa.eu/legislative-train/package-digital-package/file-digital-omnibus-on-ai ; https://www.whitecase.com/insight-alert/eu-ai-omnibus-enters-force-amending-ai-act ; https://www.goodwinlaw.com/en/insights/publications/2026/08/alerts-technology-dpc-eu-ai-act-transparency-obligations-now-in-force ; https://digital.nemko.com/news/eu-ai-act-article-502-marking-deadline-hits-legacy-ai-systems | 24 Jul 2026; Jul–Aug 2026; 4 Dec 2026 |
| A3 | https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content ; https://www.dlapiper.com/en-gb/insights/publications/2026/07/what-the-eus-new-code-of-practice-means | 10 Jun 2026; 16 Jul 2026 |
| A4 | https://eur-lex.europa.eu/eli/C/2026/6005 ; https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act ; https://www.dlapiper.com/en-ca/insights/publications/2026/08/the-eus-new-guidelines-on-ai-transparency ; https://cms.law/en/deu/legal-updates/eu-ai-act-transparency-real-world-examples | 20 Jul / 12 Nov 2026; 10 Aug 2026 |
| A5 | https://www.bundesnetzagentur.de/EN/Areas/Digitalisation/AI/08_ProhibitedPractices/start.html ; https://www.dlapiper.com/en/insights/publications/ai-outlook/2025/european-commission-publishes-guidelines-on-prohibited-ai-practices | 4 Feb 2025 |
| A6 | https://www.bundesnetzagentur.de/SharedDocs/Pressemitteilungen/DE/2026/20260729_KI_VO.html | 29 Jul 2026 |
| A7 | https://digital-strategy.ec.europa.eu/en/policies/gpai-code-practice | undated |
| DA1 | https://bundesnetzagentur.de/EN/Areas/Digitalisation/DataAct/background/3-provider/start.html ; https://www.lw.com/en/insights/2025/08/EU-Data-Act-Significant-New-Switching-Requirements-Due-to-Take-Effect-for-Data-Processing-Services ; https://cms.law/en/deu/legal-updates/data-act-and-cloud-service-providers-part-2-switching-providers | undated; Aug 2025 |
| DA2 | https://digital-strategy.ec.europa.eu/en/faqs/digital-package ; https://www.gtlaw.com/en/insights/2026/7/eu-digital-omnibus-package-proposes-amendments-to-data-act | undated; Jul 2026 |
| DA3 | https://eur-lex.europa.eu/eli/reco/2026/2394 | date conflict in extracts |
| DA4 | https://bundesnetzagentur.de/SharedDocs/Pressemitteilungen/EN/2026/20260530_DA.html | 30 May 2026 |
| B1 | https://www.frankfurt-main.ihk.de/recht/uebersicht-alle-rechtsthemen/barrierefreiheitsstaerkungsg-6282214 ; https://www.it-recht-kanzlei.de/faq-barrierefreiheit-online-shops-bfsg.html ; https://www.zdh.de/ueber-uns/fachbereich-organisation-und-recht/praxis-recht-/-leitfaeden/praxis-recht-barrierefreiheit-von-webseiten/ ; https://www.xictron.com/de/blog/bfsg-abmahnwelle-2026-barrierefreiheit-durchsetzen/ | undated; 2026 |
| C1 | https://rewis.io/urteile/urteil/sqe-09-10-2025-i-zr-18324/ ; https://curia.europa.eu/jcms/jcms/p1_4575171 ; https://www.ihk.de/berlin/pangv | 9 Oct 2025; 26 Sep 2024 |
| C2 | https://www.ferner-alsdorf.de/olg-hamm-zur-ki-werbung-wer-den-chatbot-einsetzt-haftet-fuer-seine-aussagen/ ; https://www.ihk.de/chemnitz/recht-und-steuern/rechtsinformationen/wettbewerbsrecht/betreiberhaftung-chatbot-7054890 | May–Jun 2026 |
| C3 | https://www.ihk-muenchen.de/de/Service/Recht-und-Steuern/Werbung-Fairer-Wettbewerb/health-claims ; https://www.e-recht24.de/online-marketing/13361-gesundheitsbezogene-werbung-health-claims.html | undated |
| C4 | https://cms.law/de/deu/legal-updates/kuenftig-hinweispflicht-bei-personalized-pricing | undated |
| C5 | https://www.europarl.europa.eu/legislative-train/package-consumer-package/file-digital-fairness-act | 11 Nov 2026 |
| C6 | https://www.ihk.de/koeln/hauptnavigation/recht-steuern/neues-produkthaftungsrecht-ab-dezember-2026-7219976 | 2026 |
| N1 | https://www.gesetze-im-internet.de/bsig_2025/__28.html ; https://www.openkritis.de/it-sicherheitsgesetz/einrichtungen-unternehmensgroesse-nis2.html ; https://nisd2.eu/wiki/anwendungsbereich/bin-ich-cloud-anbieter-nis2 | 5 Dec 2025; undated |
| N2 | https://digital-strategy.ec.europa.eu/en/library/commission-publishes-new-guidance-support-timely-cyber-resilience-act-implementation ; https://www.dlapiper.com/en/insights/publications/2026/02/cyber-resilience-act-the-fine-line-between-saas-and-digital-products | 27 Jul 2026; Feb 2026 |
| N3 | https://www.ihk.de/stuttgart/fuer-unternehmen/recht-und-steuern/steuerrecht/steuermeldungen/e-rechnungen-5864496 ; https://www.ebnerstolz.de/de/unser-angebot/leistungen/steuerberatung/umsatzsteuer/e-rechnung-nachlauffrist-2027-vorsteuerabzug-117134.html | 2026 |
| D1 | https://www.ihk.de/dresden/hauptnavigation/recht-steuern/merkblaetter-von-a-bis-z/impressum--6697212 | 2026 |
| M1 | https://www.datenschutz-bayern.de/dsbk-ent/DSK_OH_KI_und_Datenschutz.pdf ; https://datenschutzkonferenz-online.de/media/pm/2024_05_06_DSK_PM_OH_KI_und_Datenschutz.pdf | 6 May 2024 |
| M2 | https://www.datenschutz-berlin.de/fileadmin/user_upload/pdf/publikationen/DSK/orientierungshilfen/2025-DSK-OH_RAG.pdf | Oct 2025 |
| M3 | https://www.edpb.europa.eu/system/files/2024-12/edpb_opinion_202428_ai-models_en.pdf | 17 Dec 2024 |
| M4 | https://www.edpb.europa.eu/our-work-tools/our-documents/support-pool-experts-projects/ai-privacy-risks-mitigations-large_en | Apr 2025 |
