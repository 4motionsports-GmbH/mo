# Deep-research prompt: competitors, unmet needs and long-term moat

Paste everything below the line into a deep-research tool (one run; expect a long report). It names no client and no internal detail. The findings feed [`../00-decisions.md`](../00-decisions.md) and chapter 4 of [`../../SAAS_PLAN.md`](../../SAAS_PLAN.md); the questions it should settle are listed at the end of the prompt.

---

## Role and goal

You are a senior market and strategy analyst for B2B software in European e-commerce. Produce an evidence-based report that answers three questions for the founders of a new product:

1. **Which solutions already serve our niche — online shops on Shopify that are based in the EU — and how does our product differ from each?**
2. **Which needs of these merchants are not met by what exists, and what should we therefore build, add or leave out?**
3. **Which structures can we build into the product now so that it becomes harder to replace every year — including by a merchant who could build something similar in-house with AI coding tools?**

Today's date matters: state it at the top, prefer sources from the last twelve months, and date every fact.

## The product (what you compare against)

An AI sales and retention tool for Shopify shops that sell products people need advice on (considered purchases: sports and fitness equipment, bikes, furniture, mattresses, outdoor, baby products, cosmetics with regimes, supplements, DIY and garden, pet nutrition, hobby and music, consumer electronics accessories). First market: Germany, Austria and Switzerland; then the rest of the EU. Target merchant: about €0.5–10 million yearly revenue, small team, no CRM specialist.

It has seven parts that work as one loop:

- **Advisor** — an AI sales advisor in the storefront (not a support bot): asks about the need, recommends real products with price and availability checked by code, builds a cart, hands over to a person.
- **Brain** — the merchant's sales knowledge (advice rules, tone, answers), collected by an interview and from failed conversations, tested in a rehearsal before going live.
- **Customers** — a customer record that joins what a person said in a consultation with their order history, lifecycle stage and value.
- **Desk** — a daily list of people worth contacting, each with an AI-written individual e-mail that a staff member approves, edits or rejects before it is sent.
- **Campaigns** — the same for small audiences; bulk newsletters stay in the merchant's e-mail tool (for example Klaviyo), which we feed with segments and events.
- **Proof** — attribution with named confidence tiers and control groups (holdouts), cost shown next to revenue.
- **Trust** — consent ledger with double opt-in evidence, deletion and export, retention rules, AI disclosure; built for German and EU law.

Commercial and technical frame: three plans at about €149 / €449 / €990 a month with allowances instead of per-reply fees; a free analysis of the merchant's own repurchase data as the entry; a public Shopify app with a theme app extension (no theme code edits); **hosted in Germany on a German provider, AI inference by an EU provider, no transfer of personal data outside the EU by the platform**; a human approves every personal mail in the first year.

## What we already know (verify, correct, go deeper — do not just repeat)

Collected in early December 2026 from search extracts:

- Shopify ships a free AI assistant in Shopify Inbox (answers, recommends, adds to cart, order lookup), merchant-facing recommendation cards (Sidekick) and AI-built campaigns; it moved the merchant "knowledge base" for AI agents into the admin and made stores shoppable inside external AI assistants (agentic storefronts, Universal Commerce Protocol).
- Klaviyo: about 14 % of Shopify stores, about half of Shopify Plus; a customer agent at about $0.70 per resolved conversation, a marketing agent sold in credits, an EU data environment in Germany in limited availability.
- AI sales chat for Shopify: Rep AI, Zipchat, Alhena, Dialog (roughly $40–1,200 a month, metered by sessions, replies or conversations). Service agents: Gorgias AI agent, Intercom Fin, Tidio Lyro ($0.70–1.00 per resolution).
- German-speaking vendors: Qualimero (AI product advisor, about €750 a month), moinAI (service chatbot, from €475).
- AI-written individual e-mail: LTV.ai, Retain AI, Needle ($49–2,999). Retention agencies charge $3,000–10,000 a month.
- Recurring complaints about paid AI chat tools: unpredictable bills and wrong answers. No vendor had published a completed test with a control group by mid-2026; Gorgias reports 1.9 % of GMV "influenced".

## Research questions

### A. Landscape (build a complete map, not a top-ten list)

1. Every relevant product a Shopify merchant in the EU can buy today in these categories: AI shopping assistants and product advisors; guided selling and product finders; AI customer-service agents that also sell; AI-personalised e-mail and CRM (including e-mail platforms' own agents); customer data platforms and loyalty tools for small merchants; WhatsApp and messaging marketing popular in Europe; attribution and incrementality tools; consent and compliance tools that touch marketing. Include **EU-founded vendors** explicitly (for example from Germany, France, the Netherlands, the Nordics, Poland, the Baltics, Spain, Italy) and vendors on other shop systems that have, or have announced, a Shopify version.
2. For each: company, country, founding year, funding, team size; target merchant; main functions; price model and published prices; languages of the product and of support; where data is hosted and which AI provider is used (as far as published); GDPR statements (data-processing agreement, sub-processors, EU-only option); Shopify App Store rating, number of reviews and "Built for Shopify" status; visible traction in the EU.
3. What Shopify itself gives away for free in this area today and what it has announced, with dates — and which parts of our product that makes less valuable or more valuable.
4. Which products combine at least three of our seven parts? Describe exactly how close they come and what is missing.

### B. Differentiation

5. A comparison table: our seven parts and our frame (EU hosting, EU AI provider, human approval, control groups, flat allowances, German-law consent handling) against the ten closest alternatives. Mark each cell as yes / partly / no / not published, with the source.
6. Where is our planned differentiation weak or already matched? Where would a merchant say "Shopify's free assistant plus my e-mail tool is enough"? Be critical.
7. Evidence on whether EU merchants actually pay more, or choose differently, for EU hosting and an EU AI provider: procurement checklists, public tenders, statements by merchants, agencies and data-protection officers, churn stories caused by US data transfers, positions of German and other EU data-protection authorities on US AI services. Separate real buying behaviour from stated preference.

### C. Unmet needs

8. What do EU Shopify merchants complain about, ask for or build workarounds for in this area? Mine primary voices: Shopify App Store reviews (especially 1–3 stars, and reviews written in German, French, Dutch, Italian, Spanish and Polish), Shopify community forums, Reddit, LinkedIn posts by shop owners, German-language communities and review sites for business software, agency blogs, podcasts for DACH e-commerce operators. Quote verbatim with link and date; group by theme; count how often each theme appears.
9. Needs that are specific to the EU and that US-built tools handle poorly: double opt-in and proof of consent, the German rules on e-mail advertising to existing customers, price-indication rules (30-day lowest price, base prices), multi-country stores with several languages and VAT regimes, the accessibility act, AI Act labelling, works councils and data-protection officers in the buying process, invoices and contracts under local law, local payment and shipping context in advice, integrations with tools that are common in Europe (name the tools merchants actually use in each large market: ERP and inventory, reviews, e-mail, help desk, loyalty, WhatsApp).
10. For considered purchases specifically: what do merchants do today instead of an advisor (phone, showroom, live chat staffed by people, video consultation, configurators, long guides)? What does that cost them, and what would they pay to replace or extend it?
11. A ranked list of feature opportunities: need, evidence, who has it today, how hard it is to build, how strongly it would move a purchase decision. Also list what we should deliberately **not** build because the market is saturated or Shopify will give it away.

### D. Moat (durable advantage)

12. Analyse which durable advantages have actually held for comparable software companies that serve small and mid-sized merchants (e-mail platforms, help desks, review tools, subscription apps, loyalty tools): data advantages, benchmarks, network effects, integrations and ecosystems, switching costs, brand and trust, distribution through agencies, regulatory expertise. Give concrete cases with what worked and what did not.
13. Evaluate these candidate structures for our product — for each: mechanism, what must be built now for it to work later, how long until it matters, legal limits in the EU (GDPR, competition law, the Data Act's switching and portability rules), and examples of companies that did something similar:
    - **Pooled outcome data across shops** (with opt-in and aggregation): which questions, recommendations and plays lead to orders in a product category — improving defaults for every shop in that category.
    - **Benchmarks** ("shops like yours"): repurchase curves, advisor conversion, mail results by vertical and size.
    - **Pooled control-group results** per vertical as proof that small shops cannot produce alone.
    - **Vertical packs** (need taxonomy, question strategy, safety rules per product category) that improve with every shop in the category.
    - **A library or marketplace of plays, templates and packs** contributed by agencies and merchants, ranked by measured results (two-sided network effect).
    - **An agency and expert network** certified on the product, with a revenue share.
    - **The consent ledger and double-opt-in evidence as the merchant's legal record.**
    - **The merchant's Brain** (accumulated sales knowledge) and customer memory — and how to make them valuable without hostile lock-in.
    - **Publishing the merchant's sales knowledge to external AI shopping agents** (so the shop is advised well inside third-party assistants).
    - **Integrations specific to European merchants** that US vendors neglect.
    - **Compliance as a maintained service** (legal texts and rules per country, updated when the law changes; certifications).
    - **A shopper-side element** (for example an advice profile the shopper owns and can reuse in other participating shops with explicit consent) — is a consumer-side network effect realistic and lawful in the EU?
    - Any stronger idea you find.
14. The "build it yourself with AI" threat: how realistic is it in 2026–2028 that a merchant or their agency builds a comparable advisor and outreach tool with AI coding agents and Shopify's own building blocks? Find real examples. What does an in-house build cost to run and keep legal (platform changes, model changes, deliverability, consent evidence, security, on-call)? Which properties make a merchant buy instead — and which of those can we strengthen deliberately? Which parts of our product are most exposed?
15. The opposite threat: a platform (Shopify, Klaviyo) or a well-funded AI vendor copies the loop. Which of the structures above survive that, and which do not?

### E. Market facts worth re-measuring

16. Number of Shopify shops per EU country and their growth; share with advice-heavy assortments; typical tool spend; adoption of AI assistants among EU merchants (surveys with method and sample).
17. Price sensitivity: what do merchants in our target band pay today for chat, e-mail and retention agencies in the EU? Any published evidence on willingness to pay for AI sales tools.

## Method and source rules

- Use primary sources first: vendor pricing and documentation pages, the Shopify App Store, changelogs, legal texts, regulator publications, filings, original surveys. Use vendor blogs only for the vendor's own facts and mark vendor claims as claims.
- Search in English **and** in German, French, Dutch, Italian, Spanish and Polish. Many EU vendors and merchant discussions are not in English.
- Give every fact a link and a date. Where sources disagree, show both. Where you could not find evidence, say so — do not fill gaps with plausible text.
- Separate clearly: measured fact, vendor claim, your estimate, your opinion.
- Be critical of our own plan. If the evidence says a part of it is not worth building, say so first.

## Output

1. **Summary (one page):** the ten findings that should change what we build or how we sell, each with its evidence strength.
2. **Landscape table** (question A) and **comparison table** (question B), complete, with sources.
3. **Unmet needs**, ranked, with verbatim quotes (question C).
4. **Moat analysis:** a table of the candidate structures with mechanism, prerequisites to build now, time to effect, legal limits, strength (strong / medium / weak) and examples; then your recommended three to five structures and the order in which to build them (question D).
5. **Recommendations:** what to add, what to change, what to drop; the three biggest risks; the facts we should measure ourselves because no source has them.
6. **Source list** with dates, and a list of everything you could not verify.

## The decisions this research should settle

- Is "advice + memory + reviewed personal outreach + proof, EU-hosted" a position nobody else holds in the EU — or who holds it already?
- Which two or three unmet needs are strong enough to lead the landing page?
- Which moat structures must be in the data model from the first version (pooled outcome data, benchmarks, play library, pack versions), and which can wait?
- Is EU-only hosting and AI a reason to buy, a tie-breaker, or only a checkbox?
