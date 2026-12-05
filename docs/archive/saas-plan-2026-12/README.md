# Working material behind `SAAS_PLAN.md` (4–5 December 2026)

The market research and the cost model that [`../../SAAS_PLAN.md`](../../SAAS_PLAN.md) was written from. They are a
record of two days and are **not maintained**. Where a report and the plan disagree, the plan is the later and
corrected text. Nothing here describes the current behaviour of Mo — for that see [`docs/README.md`](../../README.md).

| Folder | What it holds |
| --- | --- |
| [`research/`](./research/) | Three market reports from web-search extracts of 4 December 2026: [AI shopping assistants](./research/ai-shopping-assistants.md), [e-mail and CRM tools](./research/email-crm-marketing.md), [market size and pricing](./research/market-size.md). The pages themselves could not be opened; every figure is a planning value. |
| [`model/unit.mjs`](./model/unit.mjs) | The cost and scenario model behind chapters 7.9 and 8 and Appendix B of the plan. Run it with `node docs/archive/saas-plan-2026-12/model/unit.mjs`. It is not part of the application and has no tests. |

**Not in this folder:** the ten reports on the code and documents (4 December) and the five reviews of version 0.2 of
the plan (5 December). They assess the weak points of the live system in detail; the maintainer received them as files
and decides where they are kept.

## Read with these corrections in mind

- **Shopify's share.** Shopify keeps 0 % of the first US$1M of lifetime app revenue and 15 % above it, plus a 2.9 %
  processing fee on all charges. Some passages mention only the 15 %.
- **New shops per month.** One sentence in the market-size report gives the average over 36 months where it says
  "year 3". The plan's chapter 8.6 has the corrected rows.
- **A German competitor.** The research calls Qualimero "not Shopify-centred"; a later check found that its own site
  lists Shopify next to Shopware and JTL.
- **Prices.** The research works with its own price points (€99–1,999); the plan's are in its chapter 8.2.
