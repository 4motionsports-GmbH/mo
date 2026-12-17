# 22 — Plans, entitlements and billing

> **Owner of:** what a shop may use and pays — `packages/plans/plans.json`, feature keys and `entitled`, allowances and `billing.count`, usage periods, the 80 / 100 / 120 % behaviour, top-ups, the trial, plan changes and data above a lower plan's limits, Shopify billing, the billing side of pilots, invoices and VAT as far as they concern us, the plan screen's data, allowances versus AI budgets, the later partner ledger.
> **Not here:** AI cost metering and the budget table `ai_budgets` ([`11-advisor.md`](./11-advisor.md)); the widget's notices and states ([`12-widget.md`](./12-widget.md)); screen layout, notification delivery and the permission matrix ([`19-admin-app.md`](./19-admin-app.md)); roles, step-up and impersonation ([`21-auth.md`](./21-auth.md)); the gate chain ([`15-trust.md`](./15-trust.md)); how the pricing page renders ([`30-site.md`](./30-site.md)); market and margin reasoning ([`../SAAS_PLAN.md`](../SAAS_PLAN.md), chapter 8).

## 1. Purpose and scope

A merchant must know before every euro what they get, see what they used, and never be billed for anything they did not approve. The platform must earn a margin on every plan even when a conversation costs more than planned. Both goals are served by one file of plan data, one entitlement function, one counting function and Shopify's Billing API in euro.

| Capability | Phase |
| --- | --- |
| `plans.json` with all five plans, schema and CI checks; `entitled`; feature keys of every phase | P1 |
| Conversation and rehearsal meters, usage periods, 80 / 100 / 120 % rules, service state for the widget, seats | P1 |
| Shopify subscription in EUR with test charges; offers (pilot discount, custom terms); sync, reconcile, uninstall; plan screen; goodwill units | P1 |
| AI-mail meter; limits on plays and customer profiles; queued mails at a plan change | P2 |
| Self-service for every plan; trial; manual and automatic top-ups; refusal of a rehearsal run beyond the allowance (BRN-041); flow limit; set-up service; extra shops of one organisation; annual payment once cleared | P3 |
| Partner ledger for agencies (only if O17 confirms demand); letters add-on; autopilot entitlement | P4 |

Prices and allowances are planning values (B16) until the price test (O3) and the PoC's measured usage (O4) replace them in a new version of `plans.json`, without a code change.

## 2. Concepts

| Term (German UI) | Meaning |
| --- | --- |
| Plan (Tarif) | `free`, `start`, `grow`, `scale` or `enterprise`; an entry of `plans.json` |
| Terms snapshot | Prices, features and allowances copied into `subscriptions.terms` when a subscription is created |
| Feature key | An entitlement `<area>.<thing>` from the registry in `plans.json` |
| Allowance (Kontingent) | A number a plan includes: a **period allowance** (conversations, AI mails, rehearsal conversations) resets each usage period; a **limit** (customer profiles, plays, guided-selling flows, team seats, shops) is a level |
| Usage period (Abrechnungszeitraum) | The window of a period allowance (section 4.5) |
| Available units | Included + charged top-up + goodwill units of the period |
| Grace | 20 % of the included conversations after the available units; never billed |
| Top-up (Aufstockung) | Extra units for one period: `manual`, `automatic` (approved in advance up to a monthly cap) or `goodwill` (free, by an operator) |
| Capped amount | Shopify's maximum of usage charges per 30-day cycle, approved by the merchant with the subscription |
| Trial (Testphase) | 30 days with Grow's features and capped usage, once per Shopify shop |
| Plan offer (Tarifangebot) | Terms an operator prepares for one shop (pilot discount, Enterprise); a shop member accepts, Shopify asks for approval |
| Team seat (Teamplatz) | An active membership with role `owner`, `admin` or `editor`; `viewer` needs none |
| Extra shop (Zusatzshop) | A further shop of the same organisation on Scale or Enterprise at 50 % of the plan price |

## 3. Requirements

### 3.1 Plans as data

- **BIL-001** [P1] `packages/plans/plans.json` must be the only definition of plans, prices, feature keys, allowances, top-ups, add-ons, trial terms and support levels, and `admin`, `edge`, `worker`, the site and the docs must read it.
- **BIL-002** [P1] `plans.json` must pass the Zod schema `PlansFile` in CI and at process start, and an invalid file must stop the process.
- **BIL-003** [P1] CI must fail when code asks for a feature key that the registry lacks, or when a registry key appears in no plan and no code.
- **BIL-004** [P1] CI must fail when a plan of higher `order` among `free`, `start`, `grow` and `scale` lacks an entitlement or has a smaller allowance than a plan of lower order.
- **BIL-005** [P1] A plan id must not appear as a literal outside `packages/plans` and `modules/billing`, enforced by a lint rule, because code asks for features, never for plans.
- **BIL-006** [P1] A change of a price, an allowance or an entitlement must be a new `version` of `plans.json`, and an existing subscription must keep its terms snapshot until the merchant changes plan.
- **BIL-007** [P1] Every name and description of a plan, a feature key or an allowance that a person reads must come from `packages/i18n` (`billing.*`) in German and English.

### 3.2 Entitlements

- **BIL-008** [P1] Every entitlement decision must call `entitled(ctx, key)` on the server over the result of `effectiveTerms`; a client must only render the map the root loader sent.
- **BIL-009** [P1] The entitlements of a subscription must be the union of its snapshot and the current entry of its plan, so that an added feature reaches every subscriber and a removed one only new subscriptions.
- **BIL-010** [P1] No feature key and no allowance must gate the data export, the consent ledger, erasure, data requests, unsubscribe and confirm links, the legal centre, the audit log, handovers or the Customer X-ray.
- **BIL-011** [P1] An action refused for a missing feature must answer `403 not_entitled` with `details.key` and `details.lowest_plan`.
- **BIL-012** [P1] Losing a feature or a limit must stop new work only and must delete no data (section 4.9).

### 3.3 Metering

- **BIL-013** [P1] Usage must be counted only by `billing.count`, inside the transaction of the event it counts, at most once per meter and subject.
- **BIL-014** [P1] A conversation must count when its first turn with an advisor answer finishes, and never when it is `is_test` or `flagged_automated`, or its visitor already has a conversation counted within the previous 24 hours.
- **BIL-015** [P2] An AI mail must count when the mail provider accepted a non-test marketing message whose text the writer generated (`ai_generated`), and never for a draft, a test send, a held-out run, a refused mail, a transactional mail or a mail a person wrote alone.
- **BIL-016** [P1] A counted unit must never be uncounted; a correction must be a goodwill top-up with a reason and an audit entry.
- **BIL-017** [P1] A usage period must be the subscription's 30-day cycle as Shopify reports it, the trial window during a trial, and the calendar month in the shop's time zone on Free.
- **BIL-018** [P1] `billing.usage.rollup` must recompute `used` of every open period from `usage_events` every hour and raise `billing.counter_drift` on a difference.

### 3.4 Thresholds and the advisor

- **BIL-019** [P1] When a meter reaches 80 % of its available units, owners and admins must be notified once per period.
- **BIL-020** [P1] When the available conversations are spent and no automatic top-up applies, the advisor must open no conversation on its own (`flags.proactive = false`) and must still answer every shopper who writes.
- **BIL-021** [P1] When the grace is spent too, new conversations must be refused (`serviceMode` answers `handover_only`) while open conversations continue to their end.
- **BIL-022** [P1] No allowance state, threshold or top-up must change the model, route, prompt, tool set or output length of an answer, because answer quality is never reduced to save cost.
- **BIL-023** [P2] When the available AI mails are spent, no draft must be generated and no AI-generated mail approved or sent, while a mail a person wrote alone must stay possible.
- **BIL-024** [P1] Units counted in the grace must never be billed or carried into another period.
- **BIL-025** [P1] A charged or granted top-up must restore normal service at the widget's next bootstrap without a deploy or an operator.

### 3.5 Top-ups

- **BIL-026** [P3] A manual top-up must be charged only after a member holding `billing.topup.approve` confirmed its units and price on the plan screen.
- **BIL-027** [P3] An automatic top-up must be charged only while the setting `billing.auto_topup` is on and the period's automatic top-up spend plus its price stays within the merchant's monthly cap.
- **BIL-028** [P3] The top-ups of one period must stay within the plan's count limits per meter, and their charges within the subscription's capped amount.
- **BIL-029** [P3] No automatic top-up must be charged while the shop has an open `billing.usage_spike` alert.

### 3.6 Shopify billing

- **BIL-030** [P1] Every charge for the use of the app must be a Shopify Billing API charge; the product must issue no invoice and take no payment itself.
- **BIL-031** [P1] A subscription must become active in our database only after the Admin API reports it `ACTIVE`, never because of return-URL parameters.
- **BIL-032** [P1] Every charge must carry `test: true` for a development store and in every environment other than production.
- **BIL-033** [P1] `billing.subscription.sync` must run for every installed shop nightly and on every `app_subscriptions/update`, and any difference from Shopify must raise `billing.subscription_mismatch`.
- **BIL-034** [P1] Upgrade, downgrade and cancellation must work in the embedded app without contacting support; the standalone console must link to the embedded plan screen.
- **BIL-035** [P1] An upgrade must take effect on approval; a downgrade and a switch to Free must take effect at the end of the current paid period.
- **BIL-036** [P3] Usage records must be created only by `billing.topup.charge`, keyed by the `top_ups` row, and after a transport failure only after reading whether the record exists.
- **BIL-037** [P1] An operator must never create, change or cancel a Shopify charge; a pilot discount or custom terms must be an offer that a member of the shop accepts.
- **BIL-038** [P1] Processing `shop.uninstalled` must cancel the open subscription locally, cancel requested top-ups and close the open periods in one transaction.

### 3.7 Trial and offers

- **BIL-039** [P3] A Shopify shop must get at most one trial, recorded in `trial_grants` by `shopify_shop_id`, a record that survives uninstall and purge.
- **BIL-040** [P3] A trial must grant Grow's features with caps of 150 conversations and 100 AI mails for 30 days, whatever plan follows, and must offer no top-up.
- **BIL-041** [P1] A pilot's paid time must start when its advisor goes live: the pilot offer must be accepted in the go-live step of the onboarding, not at signing.

### 3.8 Seats and limits

- **BIL-042** [P1] A staff member seen for the first time while every team seat is taken must get `viewer`, and an invitation with a seat role must fail with `seat_limit_reached`.
- **BIL-043** [P1] The Shopify account owner must hold a team seat even beyond the limit (AUT-010).
- **BIL-044** [P2] Switching on a play, or from P3 a guided-selling flow, beyond the plan's limit must fail with `allowance_reached`.
- **BIL-045** [P2] Above the customer-profile limit, AI profiles and play detection must cover only the most recently active customers up to the limit, while sync, X-ray, consent, erasure and export cover every customer.

### 3.9 Safety and conduct

- **BIL-046** [P1] `billing.cost_ratio` must fire when a shop's AI cost in a usage period exceeds 35 % of its plan's net list price, or €10 in a calendar month on Free.
- **BIL-047** [P1] Every billing action must be refused to an impersonating operator (AUT-023), and the standalone console must offer none (BIL-034).
- **BIL-048** [P3] Annual payment must stay behind the flag `billing.annual`, off, until the lawyer has answered whether an annual term conflicts with the Data Act and Shopify's refund behaviour is verified.

## 4. Behaviour in detail

### 4.1 The plans

Prices are net, per 30-day cycle, in euro, shown with „zzgl. MwSt.“ / "excl. VAT". Default: net prices, because every buyer is a business (to verify with the lawyer).

| | Free | Start | Grow | Scale | Enterprise |
| --- | --- | --- | --- | --- | --- |
| Price per 30 days | €0 | €149 | €449 | €990 | from €2,000 |
| Meant for (yearly revenue) | Evaluation | €100k–500k, self-service only | €500k–3M | €3M–15M | Plus, multi-brand |
| Conversations per period | Playground only, not live | 300 | 1,000 | 3,000 | by agreement (default 6,000) |
| AI mails per period | — | 100 | 400 | 1,500 | by agreement (default 3,000) |
| Rehearsal conversations per period | 10 | 30 | 100 | 300 | 500 |
| Customer profiles | X-ray only | 10,000 | 50,000 | 250,000 | by agreement (default 1,000,000) |
| Plays switched on | — | 1 (consultation follow-up) | all | all | all |
| Guided-selling flows (P3) | — | 1 | 5 | unlimited | unlimited |
| Team seats | 1 | 2 | 5 | 15 | by agreement (default 50) |
| Shops of one organisation | 1 | 1 | 1 | 3 (extra shops at 50 %) | by agreement (default 10) |
| Support | Help centre | E-mail, first answer within 2 business days | E-mail within 1 business day, one onboarding call | Priority within 4 business hours, named contact | Contract |

Support hours and languages follow O14.

### 4.2 `plans.json`

The file lives in `packages/plans/` with `schema.ts` (Zod schema `PlansFile`; `plans.schema.json` is generated from it for the site) and `index.ts` (`loadPlans`, `getPlan`, `lowestPlanWith`, `featureRegistry`, and the pure helpers `comparisonTable(plans, { phase, interval })`, `planForYearlyRevenue(revenueMinor, currency, plans)` and `planForConversations(perPeriod, plans)`, which the pricing page, the plan screen, the help centre and [`20`](./20-onboarding.md)'s `recommendPlan` share; rules: [`30-site.md`](./30-site.md) 4.5). Schema rules:

- Money is in minor units per currency; prices are net. A plan's `prices` hold `every_30_days` and `annual`, or `every_30_days_from` when `negotiable` (then allowances are defaults for an offer).
- An allowance is a non-negative integer; `null` means unlimited.
- `revenue_band_eur` is yearly revenue net of VAT, in whole euros, wherever it is shown or compared (website, app, billing). A self-service plan is a plan whose `self_service_from` is not null; whether it can be chosen now is the separate check of `billing.self_service`.
- A plan's features are its own list plus all features of the plan in `inherits`. Every key exists in `features`; every currency in `currencies` has a price everywhere a price exists; `capped_amount` equals the sum of the maximal top-ups per period (CI recomputes it).
- `comparison` orders the rows that the pricing page, the plan screen and the help centre render.
- `allowance_features` names, per allowance, the feature key whose phase decides when the allowance is shown; an allowance without one is shown from P1. The pricing page, the plan screen and the help centre hide an allowance whose feature belongs to a later phase (WEB-014, WEB-019).
- No text in the file: names and descriptions are in `packages/i18n/<lang>/billing.json` under `billing.plans.<id>`, `billing.features.<key>`, `billing.allowances.<key>`; the labels are in section 7.

Version 1, shown compact:

```json
{
  "version":1, "valid_from":"2027-01-01", "prices_are":"net", "currencies":["EUR"], "period_days":30,
  "thresholds":{"notice":0.8, "grace_of_included":0.2},
  "trial":{"days":30, "features_of":"grow", "caps":{"conversations":150, "ai_mails":100}, "top_ups":false, "once_per":"shopify_shop"},
  "annual":{"months_charged":10, "flag":"billing.annual"},
  "features":{
    "advisor.live":"P1", "advisor.memory":"P2", "advisor.finders":"P3", "widget.branding.removable":"P1",
    "customers.list":"P2", "desk.enabled":"P2", "desk.offers":"P2", "desk.autopilot":"P4",
    "desk.play.consultation_followup":"P2", "desk.play.accessory_gap":"P2", "desk.play.second_purchase":"P2",
    "desk.play.consumable_due":"P3", "desk.play.high_value_quiet":"P3", "desk.play.setup_help":"P3",
    "desk.play.back_in_stock":"P3", "desk.play.welcome":"P3", "campaigns.enabled":"P3",
    "campaigns.email_tool_route":"P3", "proof.reports":"P2", "proof.tests":"P2", "brain.suggestions":"P3",
    "platform.dedicated_database":"P4"},
  "allowances":{"conversations":"period", "ai_mails":"period", "rehearsal_conversations":"period",
    "customer_profiles":"limit", "plays":"limit", "guided_selling_flows":"limit", "seats":"limit", "shops":"limit"},
  "allowance_features":{"conversations":"advisor.live", "ai_mails":"desk.enabled", "customer_profiles":"customers.list",
    "plays":"desk.enabled", "guided_selling_flows":"advisor.finders"},
  "top_ups":{
    "conversations_250":{"meter":"conversations", "units":250, "price":{"EUR":4000}},
    "ai_mails_250":{"meter":"ai_mails", "units":250, "price":{"EUR":7500}}},
  "add_ons":{
    "setup_service":{"kind":"one_time", "phase":"P3", "flag":"billing.setup_service", "price":{"EUR":99000},
      "waived_with":{"plans":["grow","scale","enterprise"], "interval":"annual"}},
    "extra_shop":{"kind":"share_of_plan_price", "phase":"P3", "flag":"billing.extra_shops", "percent":50,
      "plans":["scale","enterprise"]}},
  "plans":{
    "free":{"order":0, "self_service_from":"P1", "negotiable":false, "revenue_band_eur":null,
      "prices":null, "capped_amount":null, "inherits":null, "features":[],
      "allowances":{"conversations":0, "ai_mails":0, "rehearsal_conversations":10, "customer_profiles":0,
        "plays":0, "guided_selling_flows":0, "seats":1, "shops":1},
      "top_up_limits":null, "support":{"level":"docs", "first_response_business_hours":null}},
    "start":{"order":1, "self_service_from":"P3", "negotiable":false, "revenue_band_eur":[100000,500000],
      "prices":{"EUR":{"every_30_days":14900, "annual":149000}}, "capped_amount":{"EUR":15500},
      "inherits":"free", "features":["advisor.live", "advisor.memory", "advisor.finders", "customers.list",
        "desk.enabled", "desk.play.consultation_followup"],
      "allowances":{"conversations":300, "ai_mails":100, "rehearsal_conversations":30, "customer_profiles":10000,
        "plays":1, "guided_selling_flows":1, "seats":2, "shops":1},
      "top_up_limits":{"conversations_250":2, "ai_mails_250":1},
      "support":{"level":"email", "first_response_business_hours":16}},
    "grow":{"order":2, "self_service_from":"P3", "negotiable":false, "revenue_band_eur":[500000,3000000],
      "prices":{"EUR":{"every_30_days":44900, "annual":449000}}, "capped_amount":{"EUR":31000},
      "inherits":"start", "features":["widget.branding.removable", "desk.offers", "desk.play.accessory_gap",
        "desk.play.second_purchase", "desk.play.consumable_due", "desk.play.high_value_quiet",
        "desk.play.setup_help", "desk.play.back_in_stock", "desk.play.welcome", "campaigns.enabled",
        "campaigns.email_tool_route", "proof.reports", "proof.tests"],
      "allowances":{"conversations":1000, "ai_mails":400, "rehearsal_conversations":100, "customer_profiles":50000,
        "plays":null, "guided_selling_flows":5, "seats":5, "shops":1},
      "top_up_limits":{"conversations_250":4, "ai_mails_250":2},
      "support":{"level":"email_onboarding", "first_response_business_hours":8}},
    "scale":{"order":3, "self_service_from":"P3", "negotiable":false, "revenue_band_eur":[3000000,15000000],
      "prices":{"EUR":{"every_30_days":99000, "annual":990000}}, "capped_amount":{"EUR":62000},
      "inherits":"grow", "features":["brain.suggestions", "desk.autopilot"],
      "allowances":{"conversations":3000, "ai_mails":1500, "rehearsal_conversations":300, "customer_profiles":250000,
        "plays":null, "guided_selling_flows":null, "seats":15, "shops":3},
      "top_up_limits":{"conversations_250":8, "ai_mails_250":4},
      "support":{"level":"priority", "first_response_business_hours":4}},
    "enterprise":{"order":4, "self_service_from":null, "negotiable":true, "revenue_band_eur":[15000000,null],
      "prices":{"EUR":{"every_30_days_from":200000}}, "capped_amount":{"EUR":62000},
      "inherits":"scale", "features":["platform.dedicated_database"],
      "allowances":{"conversations":6000, "ai_mails":3000, "rehearsal_conversations":500, "customer_profiles":1000000,
        "plays":null, "guided_selling_flows":null, "seats":50, "shops":10},
      "top_up_limits":{"conversations_250":8, "ai_mails_250":4},
      "support":{"level":"sla", "first_response_business_hours":null}}},
  "comparison":["price", "allowance:conversations", "allowance:ai_mails", "allowance:rehearsal_conversations", "allowance:customer_profiles",
    "feature:advisor.live", "feature:advisor.memory", "allowance:guided_selling_flows",
    "feature:widget.branding.removable", "feature:customers.list", "feature:desk.enabled", "allowance:plays",
    "feature:desk.offers", "feature:campaigns.enabled", "feature:campaigns.email_tool_route",
    "feature:proof.reports", "feature:proof.tests", "feature:brain.suggestions", "feature:desk.autopilot",
    "allowance:seats", "allowance:shops", "support", "feature:platform.dedicated_database"]
}
```

- Further currencies (CHF before Switzerland is served; USD if Shopify bills a shop in dollars and refuses euro, section 4.10) are added as price lists by the owner (O7 c).
- The X-ray, the Brain draft, rehearsals, „Ausprobieren“ / "Try it" and every Trust function have no key (BIL-010).
- Pricing-page copy: „ab 2.000 €“ / "from €2,000" (Enterprise); „bis zu 3 (weitere Shops 50 %)“ / "up to 3 (extra shops 50 %)" (Scale).

### 4.3 Feature keys and where `entitled` is asked

`billing.loadContext(tx, shopId)` returns a `PlanContext` (effective terms, state, open periods) once per request or job step; `edge` caches it for 30 seconds. `entitled(ctx, key)` is a pure lookup in `packages/core/billing`. The root loader sends `{ plan_id, state, entitlements, lowest_plan }` for rendering only (ADM-005).

| Key | Lowest plan | Asked in |
| --- | --- | --- |
| `advisor.live` | Start | [`11`](./11-advisor.md) admit step; the go-live step of [`20`](./20-onboarding.md); every action that sets `advisor.state` to `live` |
| `advisor.memory` | Start | [`11`](./11-advisor.md) before offering `recall_customer_context` (ADV-060) |
| `advisor.finders` | Start | Activation of a guided-selling flow (P3) |
| `widget.branding.removable` | Grow | [`12`](./12-widget.md) bootstrap `config.branding` (WGT-034) |
| `customers.list` | Start | [`19`](./19-admin-app.md) loaders of `/customers*` except the X-ray and the view `leads` (Shopify requirement 5.1.5, every plan); [`14`](./14-customers.md) `customers.profile.generate` |
| `desk.enabled` | Start | [`16`](./16-outreach.md) `outreach.signals.detect` step 1, Desk and composer intents; Desk loaders |
| `desk.play.<play_key>` | Start for `consultation_followup`; Grow for the others | [`16`](./16-outreach.md) precondition `entitlement` of a play and every detection run |
| `desk.offers` | Grow | [`16`](./16-outreach.md) validation of an offer above 0 % in a play, campaign or composed mail |
| `desk.autopilot` | Scale | [`16`](./16-outreach.md) autopilot policy (P4) |
| `campaigns.enabled`, `campaigns.email_tool_route` | Grow | [`16`](./16-outreach.md) campaign intents and `outreach.integration.push`; their loaders |
| `proof.reports`, `proof.tests` | Grow | [`18`](./18-proof.md) `proof.report.generate` and the start of a time-boxed test; their loaders |
| `brain.suggestions` | Scale | [`18`](./18-proof.md) suggestion job; the Suggestions screen |
| `platform.dedicated_database` | Enterprise | Ops console only |

- `lowestPlanWith(key)` returns the self-service plan of lowest `order` holding the key, else `enterprise`. The `not_entitled` state of [`19-admin-app.md`](./19-admin-app.md) names that plan (ADM-012).
- A key whose phase has not started is never shown as `not_entitled`: its module flag is off and the screen answers `not_found` (PRD-002).
- A job checks the key at its start and before its external effect.

### 4.4 Plan states and effective terms

`effectiveTerms(subscriptions, plans, now)` is pure (`packages/core/billing`). The governing subscription is the one `active` or `frozen` whose `starts_at` has passed and whose `ends_at` has not.

| State | Condition | Effective terms |
| --- | --- | --- |
| `free` | No governing subscription | `free` |
| `trial` | Governing subscription, `now < trial_ends_at` | Grow's features and limits; trial caps; no top-ups |
| `active` | Governing subscription, trial over | Snapshot ∪ current plan (BIL-009), the larger value per allowance; a `negotiable` plan uses its snapshot |
| `frozen` | Shopify reports `FROZEN` | `free`; nothing deleted; `active` again when Shopify reports `ACTIVE` |

Row statuses: `offered`, `pending`, `active`, `scheduled` (approved downgrade), `declined`, `expired` (24 hours undecided), `withdrawn` (offer after 30 days, but not while the shop's set-up wizard is open, or by an operator), `replaced`, `ended`, `cancelled`, `frozen`.

When `advisor.live` is lost, billing sets `advisor.state` from `live` or `paused` to `test` as actor `system:billing`, so the widget leaves the storefront. When the feature returns, billing restores the earlier value if its own change was the last one.

### 4.5 Metering

| Meter | One unit | Never counted | Caller |
| --- | --- | --- | --- |
| `conversations` | A conversation whose first turn with an advisor answer finished | BIL-014's exclusions; a first turn ending in a moderation block, `advisor_unavailable` or the hand-over form only; „Ausprobieren“; rehearsals | [`11`](./11-advisor.md), finish step |
| `ai_mails` | An accepted non-test marketing message with `ai_generated = true`, edited or not, from the Desk, the composer or a campaign | BIL-015's exclusions; regenerations; pushes to the merchant's e-mail tool | [`16`](./16-outreach.md), OUT-038 |
| `rehearsal_conversations` | One simulated conversation of a rehearsal run | Evaluation and shadow runs of the platform team | [`13`](./13-brain.md), `brain.rehearsal.run` |

- A bounced mail counts, because it was sent; a person's own mail costs only delivery, so it never counts.
- **Automated visitors.** [`21`](./21-auth.md) sets `visitors.flagged_automated` at the session exchange for user-agent families on `packages/core/automation-agents.ts`, and after a visitor hit ADV-021's per-minute turn cap twice within 10 minutes; [`11`](./11-advisor.md) copies it to the conversation.
- The 24-hour rule covers continuations (ADV-022) and new chats a shopper starts. Help text: `billing.conversation_definition` (section 7).

`billing.count(tx, { shopId, meter, subjectId, visitorId?, isTest, flaggedAutomated, aiGenerated? })` runs in the caller's transaction:

1. Lock the open `usage_periods` row of the meter; if its period ended, insert the next one (`on conflict do nothing`) and re-read.
2. Apply the never-count rules; the visitor rule reads `usage_events` by `(shop_id, visitor_id, occurred_at)`.
3. Insert the `usage_events` row; a conflict on `(shop_id, meter, subject_id)` returns `{ counted: false }`.
4. Add 1 to `used`, recompute `state`; on the first crossing of a threshold in the period, stamp it and insert `billing.allowance.threshold_reached`.
5. When `used` reaches the available units, apply the automatic top-up of section 4.7.

`billing.checkAllowance(tx, shopId, meter, { pending = 0, aiGenerated = true, n = 1 })` answers `allow`, `grace` or `refuse`:

- `conversations`: `allow` below the available units, `grace` below available plus grace, else `refuse`. The admit step of [`11`](./11-advisor.md) admits on `allow` and `grace`; `refuse` ends in `advisor_unavailable`.
- `ai_mails`: `allow` while `used + pending + n ≤ available`; `aiGenerated: false` is always `allow`. [`16`](./16-outreach.md) passes as `pending` its approved, not yet accepted AI mails, plus open drafts for OUT-019; the gate chain of [`15`](./15-trust.md) calls it last.
- `rehearsal_conversations`: `allow` while `used + n ≤ available` for a run of n. Rehearsals are counted from P1; the refusal of BRN-041 applies from P3 to self-service shops. Before P3 and in concierge mode a run beyond the allowance starts and raises the operator alert `billing.rehearsal_over_allowance` instead. In concierge set-up operators grant goodwill units for re-runs; from P3 a Free shop gets a goodwill top-up of 20 rehearsal conversations in its first usage period, so a correction after the first gate run does not block go-live ([`20-onboarding.md`](./20-onboarding.md); O37). The platform also grants goodwill units of a run's size by rule (`requested_by` null, `reason` naming the rule): for a finished run with a system flag ([`13-brain.md`](./13-brain.md) 4.9), and, before the shop's first go-live, for a signed-off run that a persona change made stale ([`20-onboarding.md`](./20-onboarding.md) 4.6).

`billing.serviceState(shopId)` returns `{ new_conversations: allow | grace | refuse, proactive }`, `proactive` true only on `allow`. `advisor.serviceMode` and the bootstrap's `flags.proactive` read it.

**Usage periods** (BIL-017). A paid period ends at Shopify's current period end; the next opens for 30 days and the next sync corrects it. A change effective at once closes the open periods and opens new ones from zero. Top-up units and grace lapse with their period.

### 4.6 The 80 / 100 / 120 % behaviour

| Conversations | The merchant sees | The advisor does |
| --- | --- | --- |
| Below 80 % | Neutral bar | Advises normally |
| 80 % | Warning bar; notification and mail to owners and admins, once per period | Advises normally |
| 100 % | Critical notice offering a top-up (P3) or a larger plan; „Aufstockung hinzugefügt“ when automatic | Opens nothing on its own (no nudge, no proactive greeting); answers every shopper who writes, in full; units count as grace |
| 100 % + grace ("120 %") | Critical notice: no new conversations | `handover_only` for visitors without an open conversation; open conversations finish |

- Thresholds are measured against the available units. The grace is 20 % of the included units, so "120 %" holds exactly for a shop without top-ups.
- AI mails stop at 100 % (BIL-023; approvals answer `gate_refused`). Default: no grace for mails, because no shopper waits.
- The 100 % notice repeats each time the available units are spent again after a top-up, because a decision is due each time.

### 4.7 Top-ups

| Top-up | Price (net) | Limit per period: Start · Grow · Scale |
| --- | --- | --- |
| `conversations_250`: 250 conversations | €40 (€0.16 each) | 2 · 4 · 8 |
| `ai_mails_250`: 250 AI mails | €75 (€0.30 each) | 1 · 2 · 4 |

- The limits keep a plan with top-ups below the next plan's allowance (Start: 300 + 500 < 1,000), because such a shop belongs on the next plan.
- A top-up is a usage record on the subscription's usage line, inside the capped amount the merchant approved with the subscription. None on Free or in the trial; an annual plan uses one-time charges (section 4.12).
- **Manual** (BIL-026). The intent inserts `top_ups` (`requested`, `manual`) and enqueues `billing.topup.charge`.
- **Automatic.** Setting `billing.auto_topup` = `{ enabled, meters, monthly_cap_minor }`, default off, cap at most the capped amount; each change needs `billing.topup.approve` and its history row is the approval. At 100 %, `billing.count` inserts one `requested` row for an enabled meter when BIL-027 to BIL-029 allow it.
- **Charge** (worker): `appUsageRecordCreate` with the line item, the price, an idempotency key from the row id and a description in the shop's primary language („{{product_name}}: 250 zusätzliche Gespräche, 03.12.–01.01.“). Success: `charged`, units added, `billing.topup.charged`. Refused (cap, decline): `failed` with its code, `billing.topup.failed`. Transport failure: read the line's usage records first, then retry after 1, 5, 15 and 60 minutes, for at most 6 hours.
- **Goodwill.** An `operator_admin` grants units in the ops console with a reason of at least 10 characters, without a charge, audited; this is the correction of BIL-016, for example after a bot storm.

### 4.8 Trial

1. From P3 (flag `billing.trial`), the first paid self-service subscription of a `shopify_shop_id` without a `trial_grants` row gets `trialDays: 30`; an offer gets none. Approval inserts the `trial_grants` row.
2. During the trial BIL-040 applies; the chosen plan's terms start at the trial end, when Shopify starts charging.
3. At a cap, „Testphase beenden und Tarif jetzt starten“ creates a subscription without trial days that replaces the trial after approval.
4. A switch to another paid plan keeps the remaining days; a switch to Free ends the trial at once, uncharged.
5. `billing.trial.ending` fires 7 days and 1 day before the end.
6. During the trial the shop gets the support level of the plan in `features_of` ([`31-docs.md`](./31-docs.md) 4.16).

Default: the trial starts with the go-live, because Free already covers the set-up (section 4.11).

### 4.9 Plan changes and data above a lower plan's limits

Timing: BIL-035; an upgrade opens new periods. A switch to Free is cancelled at Shopify by `billing.subscription.cancel` 1 hour before the period ends. The confirmation lists the effects of the pure `downgradeEffects(current, target, usage)`.

| Above the new limit | Rule at the effective time |
| --- | --- |
| Period allowances | New values from the next period |
| Customer profiles | Nothing deleted; BIL-045 applies |
| Plays, guided-selling flows | Switched off, longest unchanged first; settings kept |
| Team seats | Members beyond the limit become `viewer`, least recently seen first; the Shopify account owner and the member who chose the downgrade keep their roles |
| `desk.enabled` lost | Detection stops; open items expire; `queued` messages return with reason `plan_changed` |
| `campaigns.enabled` lost | Running campaigns pause |
| `proof.tests` lost | Running tests finish; none starts |
| Extra shops beyond `shops` | Full plan price from their next cycle, after their owner's approval; else Free |
| Reports, Brain, conversations, customers, consent | Kept; screens the plan lacks show `not_entitled`; the export holds everything |

A switching notice under the Data Act is no plan change ([`41-privacy-security.md`](./41-privacy-security.md) 4.17): until the transition end (`shops.switching_transition_ends_at`) the shop runs on its current plan; at the transition end `billing.subscription.cancel` cancels the subscription without a charge, and the shop runs on Free terms without the effects of the table above: read-only, nothing deleted. Neither the export nor the switch is charged. An objection to an announced agreement version or sub-processor change ([`15-trust.md`](./15-trust.md) TRU-071) ends the contract free of charge the same way, with a transition end no later than the day before the change takes effect.

### 4.10 Shopify's Billing API

Default (B22): the Billing API in euro, one 30-day recurring line and one usage line per subscription, because App Pricing bills in US dollars without usage caps or one-time charges, irreversibly.

| Step | Behaviour |
| --- | --- |
| Create | `admin` calls `appSubscriptionCreate` through `shopify.withAdminClient`: name `{{product_name}} <Plan>`, the recurring price, the usage line with `capped_amount` and terms text, `trialDays`, `test`, a return URL to `/app/plan/confirm`, and the replacement behaviour (at once for an upgrade, next cycle for a downgrade). The top window opens Shopify's confirmation URL |
| Return | `/app/plan/confirm` reads the subscription from Shopify; `ACTIVE` activates it in one transaction (predecessor `replaced`, periods, trial grant, `billing.plan.changed`); `DECLINED` shows the decline |
| Sync | `billing.subscription.sync` on `app_subscriptions/update`, after every return and nightly: status, current period end, line items |
| Cap webhook | `app_subscriptions/approaching_capped_amount` (90 %) triggers a sync and, if our top-up spend differs, `billing.subscription_mismatch` |
| Test | `test: true` when `shops.is_development` or `APP_ENV` is not `production` (BIL-032) |
| Currency | EUR; if Shopify does not accept EUR for the shop, the billing currency's list in `plans.json`; else `currency_not_supported` and `billing.currency_missing` |
| Uninstall | `shop.uninstalled` (BIL-038); Shopify ends the subscription itself (to verify); a reinstall starts on Free |

`edge` only counts and reads (SHP-005). Billing calls are direct, not `shopify_outbox` rows (SHP-040), because the merchant waits for the confirmation URL.

### 4.11 The Free plan

Install starts on Free; no Shopify charge exists. Free holds the Customer X-ray (P2), the Brain draft, 10 rehearsal conversations per month, „Ausprobieren“ / "Try it" within the `test` budget of [`11-advisor.md`](./11-advisor.md), one team seat and every Trust function. The advisor cannot go live. Free has no end date.

### 4.12 Phase 3 additions

- **Self-service** (flag `billing.self_service`): Start, Grow and Scale from the plan screen and from the pricing page through the install link. Before P3 paid plans are offers.
- **Annual payment** (BIL-048): 10 times the 30-day price; allowances still per 30-day period; top-ups as one-time charges approved each time, never automatic.
- **Set-up service** (`billing.setup_service`): €990 as a one-time charge; waived with annual Grow, Scale or Enterprise. The platform team sets the shop up as in concierge mode: the work of the first column of [`20-onboarding.md`](./20-onboarding.md) 4.13, in a support view, while the acts of AUT-023 stay with the shop's members. An owner or admin books it on `/app/plan` with intent `book_setup_service` (permission `billing.plan.change`) while the set-up wizard is in mode `self_service` and not `completed`; Shopify charges it as a one-time app charge the merchant approves (no charge when waived). On approval a `support_requests` row with channel and category `setup` reaches the platform team, and an operator switches the wizard to mode `concierge` (`set_mode`). „Gemeinsam einrichten“ is free and never books it ([`31-docs.md`](./31-docs.md) 4.16).
- **Extra shops** (`billing.extra_shops`): an `operator_admin` links a shop into an organisation on the written request of both owners; each extra shop holds its own subscription at 50 % of the plan price with its own allowances. Default: allowances are not pooled, because Shopify bills each shop separately and counting stays within one tenant.

### 4.13 Pilots and charges outside Shopify

Rule: the use of the app is charged only through Shopify. A pilot runs on a development store with test charges until gate 1; then the operator offers Grow with 50 % off for 6 cycles, accepted in the go-live step (BIL-041). Whether `{{company}}` may invoice set-up work before approval under a services contract is open (O7 a, O15). Default: only with Partner Support's written confirmation, outside the product; otherwise no money before gate 1.

### 4.14 Invoices and VAT

Shopify bills the merchant for app charges and keeps 2.9 % processing fee plus tax, and 15 % of revenue above US$1 million lifetime. The product issues no invoice; the plan screen links to Shopify's billing page. VAT on app charges, reverse charge and e-invoicing when Shopify bills are to verify (tax adviser, legal brief question 16).

### 4.15 Allowances and AI budgets

| | Allowance (this chapter) | AI budget ([`11-advisor.md`](./11-advisor.md)) |
| --- | --- | --- |
| Unit | Conversations, AI mails, rehearsals | Euro of model cost per day or month |
| Purpose | What the merchant buys | Safety net against abnormal cost per unit |
| At the limit | Section 4.6 | `handover_only` for the day; jobs wait |
| Billing | Top-ups | Never billed |

`billing.budgetBasis(shopId)` returns the included conversations of the current period (the trial cap during a trial) for the storefront default of ADV-069. `billing.cost_ratio` (BIL-046) alerts operators to a shop whose plan does not cover its cost.

### 4.16 Agencies: a later ledger

Not built before three interviews confirm demand (B18, O17). Reserved: platform tables `partners` and `partner_ledger`, one row per partner, shop and paid period with the net subscription amount and a 20 % commission for the first 24 months, paid by `{{company}}` outside Shopify.

### 4.17 PoC reference

The PoC had no billing. Lessons: one vendor spend limit stopped chat and back-office work together; aborted streams recorded no usage, so recorded cost is a lower bound; a widget-side counter missed restarted chats, so counting is server-side. Files: `docs/AI_MODELS.md`, `src/lib/ai-usage-store.ts`, `src/lib/ai-pricing.mjs`.

## 5. Data

Exact shapes are fixed in [`03-data-model.md`](./03-data-model.md). Tenant tables carry `shop_id` and the policy; columns without a class are `pii:none`; money is `<name>_minor` plus `currency`.

| Table | Purpose | Columns (pii class where not `none`) | Keys; retention |
| --- | --- | --- | --- |
| `subscriptions` | Offered, requested or approved terms of a shop | `id`, `plan_id`, `plans_version`, `terms` (jsonb snapshot of the plan entry: `features`, `allowances`, `top_up_limits`, `prices`, `capped_amount`), `interval` (`every_30_days`, `annual`), `currency`, `price_minor`, `discount_percent`, `discount_cycles`, `trial_days`, `trial_ends_at`, `capped_amount_minor`, `status` (section 4.4), `shopify_subscription_id`, `shopify_line_item_id`, `current_period_end`, `is_test`, `replaces_id`, `starts_at`, `ends_at`, `offered_by`, `requested_by`, `approved_at` | Partial unique index on `(shop_id)` where `status` is `active` or `frozen`: one such row per shop; life of the shop |
| `usage_periods` | One meter's window and counters | `id`, `subscription_id`, `kind` (`free`, `trial`, `paid`), `meter`, `period_start`, `period_end`, `included`, `topped_up`, `goodwill`, `grace`, `used`, `state` (`normal`, `notice`, `exhausted`, `grace_spent`, `closed`), `notice_at`, `exhausted_at`, `grace_spent_at` | Unique `(shop_id, meter, period_start)`; life of the shop |
| `usage_events` | One counted unit | `id`, `usage_period_id`, `meter`, `subject_type` (`conversation`, `outbound_message`, `rehearsal_conversation`), `subject_id`, `visitor_id` (identifier), `in_grace`, `occurred_at` | Unique `(shop_id, meter, subject_id)`; index `(shop_id, visitor_id, occurred_at)`; 13 months, so a disputed period can be checked |
| `top_ups` | One top-up | `id`, `usage_period_id`, `meter`, `top_up_key`, `units`, `price_minor`, `currency`, `mode`, `status` (`requested`, `charging`, `charged`, `failed`, `granted`, `cancelled`), `failure_code`, `shopify_usage_record_id`, `requested_by`, `reason`, `charged_at` | Unique `(shop_id, usage_period_id, meter)` for `automatic` rows in `requested` or `charging`; life of the shop |
| `trial_grants` (platform) | One trial per Shopify shop | `shopify_shop_id` (identifier), `plan_id`, `started_at`, `ends_at` | Primary key `shopify_shop_id`; survives purge; deleted 24 months after `ends_at` |

Reserved for P4 (section 4.16): `partners`, `partner_ledger`. Columns read on other chapters' tables: `visitors.flagged_automated`, `conversations.counted_at` ([`11`](./11-advisor.md)); `outbound_messages.ai_generated` ([`16`](./16-outreach.md)); `shops.is_development` ([`10`](./10-shopify-app.md)); `memberships.role`, `is_shopify_owner`, `last_seen_at` ([`21`](./21-auth.md)).

Erasure nulls `usage_events.visitor_id` for the person's visitors and keeps the counts. AI customer profiles are not a meter: generating or regenerating one counts nothing; the limit `customer_profiles` is enforced by `customer_facts.in_profile_limit` (BIL-045, [`14-customers.md`](./14-customers.md)), and a shop that has never held `customers.list` stores no address and no name of a Shopify customer (CUS-006). Purge deletes every billing tenant table; `trial_grants` joins the platform allow-list, because BIL-039 must outlive the shop.

## 6. Interfaces

| Function (`modules/billing`; pure parts in `packages/core/billing`) | Returns | Called by |
| --- | --- | --- |
| `billing.loadContext(tx, shopId)`, `entitled(ctx, key)` | `PlanContext`; boolean | Every module (section 4.3) |
| `billing.count(tx, input)` | `{ counted, state, used, available }` | [`11`](./11-advisor.md), [`13`](./13-brain.md), [`16`](./16-outreach.md) |
| `billing.checkAllowance(tx, shopId, meter, opts)` | `allow`, `grace` or `refuse` | 11 admit; 13 rehearsal start; 16 drafts; the gate chain of [`15`](./15-trust.md) |
| `billing.serviceState(shopId)` | `{ new_conversations, proactive }` | 11 `serviceMode`; [`12`](./12-widget.md) bootstrap |
| `billing.getAllowance(shopId, key)` | `{ included, available, used, limit }` | [`14`](./14-customers.md) profile scope; 16 campaign start; [`17`](./17-messaging.md) warm-up |
| `billing.seatAvailable(tx, shopId)` | Boolean | [`21`](./21-auth.md) first sight and invitations |
| `billing.budgetBasis(shopId)` | Included conversations | 11 (ADV-069) |
| `billing.chargesForPeriod(shopId, from, to)` | The period's net charges in minor units: subscription share, top-ups, usage lines | [`18`](./18-proof.md) pay-back |
| `billing.getPlanScreen(shopId)`, `lowestPlanWith(key)` | Section 7; plan id | [`19`](./19-admin-app.md) |

- **Routes.** `/app/plan` with intents `choose_plan`, `accept_offer`, `cancel_scheduled_change` (permission `billing.plan.change`), `start_now` and `book_setup_service` (the same, P3), `top_up` and `set_auto_topup` (`billing.topup.approve`, P3). `/app/plan/confirm`: Shopify's return. Ops console: `create_offer`, `withdraw_offer`, `grant_goodwill`, `link_shop` (P3) for `operator_admin`; `resolve_spike` for `operator`.
- **Consumed.** Webhooks `app_subscriptions/update` and `app_subscriptions/approaching_capped_amount` through [`10`](./10-shopify-app.md); events `shop.installed` (opens Free periods) and `shop.uninstalled` (BIL-038).
- **Jobs.** `billing.usage.rollup` (hourly: recount, open and close periods, `billing.trial.ending`, the alerts below), `billing.subscription.sync`, `billing.topup.charge`, `billing.subscription.cancel`.
- **Events.** `billing.allowance.threshold_reached` (`meter`, `threshold`: `notice`, `exhausted`, `grace_spent`), `billing.plan.changed` (`from`, `to`, `state`, `effective_at`), `billing.trial.ending` (`days_left`), `billing.topup.charged`, `billing.topup.failed`.
- **Setting.** `billing.auto_topup` (default off). **Flags.** `billing.self_service`, `billing.trial`, `billing.setup_service`, `billing.extra_shops` (on from P3); `billing.annual` (BIL-048).
- **Alerts.** `billing.subscription_mismatch`, `billing.usage_spike`, `billing.cost_ratio`, `billing.counter_drift`, `billing.currency_missing`, `billing.cancel_failed`, `billing.rehearsal_over_allowance`.
- **Error codes.** `not_entitled` (403); `allowance_reached`, `seat_limit_reached`, `topup_limit_reached`, `topup_cap_exceeded`, `plan_change_pending` (409); `currency_not_supported` (422).
- **Entitlement keys:** section 4.3. Allowance and top-up keys: `plans.json`.

## 7. User interface

Layout and the `not_entitled` state: [`19-admin-app.md`](./19-admin-app.md). `billing.getPlanScreen` returns the plan, state, price, trial days left, next charge and a pending or scheduled change; per meter `used`, `available`, `grace` and `projected` (pure `projectUsage`, shown from a period's third day); the period's top-ups, automatic setting and remaining cap; the period's AI cost ([`11`](./11-advisor.md)); counts against every limit; the comparison; the link to Shopify's billing page.

| Moment | German | English |
| --- | --- | --- |
| 80 % | „80 % der Gespräche sind verbraucht. Bei diesem Tempo reichen sie bis {date}.“ | "80 % of the conversations are used. At this pace they last until {date}." |
| 100 % | „Kontingent aufgebraucht. Der Berater antwortet weiter, spricht aber niemanden von sich aus an.“ · „Jetzt aufstocken“ | "Allowance used up. The advisor keeps answering but starts no conversation itself." · "Top up now" |
| Grace spent | „Bis {date} keine neuen Gespräche. Laufende Gespräche gehen weiter.“ | "No new conversations until {date}. Open conversations continue." |
| Automatic top-up | „Automatisch aufstocken, höchstens {cap} pro Monat“ · „Aufgestockt: {units} Gespräche für {price} zzgl. MwSt.“ | "Top up automatically, at most {cap} per month" · "Topped up: {units} conversations for {price} excl. VAT" |
| AI mails used up | „Die KI-Mails sind aufgebraucht. Selbst geschriebene Mails können Sie weiter senden.“ | "The AI mails are used up. You can still send mails you write yourself." |
| Trial | „Die Testphase endet am {date}; danach gilt {plan} für {price} je 30 Tage.“ · „Testphase beenden und Tarif jetzt starten“ | "The trial ends on {date}; then {plan} applies at {price} per 30 days." · "End trial and start plan now" |
| Downgrade | „Ab {date} gilt {plan}. Es werden keine Daten gelöscht.“ and the list of `downgradeEffects` | "{plan} applies from {date}. No data is deleted." and the list |
| Set-up service [P3] | „Wir richten {{product_name}} mit Ihnen ein: {price} zzgl. MwSt., einmalig; bei jährlicher Zahlung von {plans} inklusive.“ · „Einrichtung buchen“ · „Gebucht. Wir melden uns innerhalb von 8 Stunden während unserer Geschäftszeiten.“ | "We set up {{product_name}} with you: {price} excl. VAT, one-time; included with annual payment of {plans}." · "Book set-up" · "Booked. We will contact you within 8 business hours." |

**Plan and feature labels** (`billing.json`, in the terms of [`02-product.md`](./02-product.md) §2; the pricing page, the plan screen, the help centre and `not_entitled` use them):

| Key | German | English |
| --- | --- | --- |
| `billing.plans.<id>` | Free · Start · Grow · Scale · Enterprise | Free · Start · Grow · Scale · Enterprise |
| `billing.features.advisor.live` | Berater live im Shop | Advisor live in your shop |
| `billing.features.advisor.memory` | Berater erinnert sich an angemeldete Kunden (mit Einwilligung) | Advisor remembers signed-in customers (with consent) |
| `billing.features.advisor.finders` | Produktfinder im Berater | Guided selling in the advisor |
| `billing.features.widget.branding.removable` | {{product_name}}-Hinweis im Berater ausblendbar | {{product_name}} mark in the advisor can be hidden |
| `billing.features.customers.list` | Kundenliste mit Profilen | Customer list with profiles |
| `billing.features.desk.enabled` | Eingang: persönliche Mails mit Ihrer Freigabe | Desk: personal mails with your approval |
| `billing.features.desk.offers` | Angebote (Einmal-Codes) | Offers (single-use codes) |
| `billing.features.desk.autopilot` | Autopilot für ausgewählte Anlässe | Autopilot for chosen plays |
| `billing.features.desk.play.<key>` (`{play}`: its name in [`02`](./02-product.md) 4.3) | Anlass: {play} | Play: {play} |
| `billing.features.campaigns.enabled` | Kampagnen | Campaigns |
| `billing.features.campaigns.email_tool_route` | Übergabe an Ihr Newsletter-Tool | Hand-off to your e-mail tool |
| `billing.features.proof.reports` | Monatsberichte | Monthly reports |
| `billing.features.proof.tests` | Tests mit Kontrollgruppe | Tests with a control group |
| `billing.features.brain.suggestions` | Verbesserungsvorschläge | Improvement suggestions |
| `billing.features.platform.dedicated_database` | Eigene Datenbank | Dedicated database |
| `billing.allowances.conversations` · `ai_mails` · `rehearsal_conversations` | Gespräche je 30 Tage · KI-Mails je 30 Tage · Gespräche in Probeberatungen je 30 Tage | Conversations per 30 days · AI mails per 30 days · Rehearsal conversations per 30 days |
| `billing.allowances.customer_profiles` · `plays` · `guided_selling_flows` | Kundenprofile · Aktive Anlässe · Produktfinder | Customer profiles · Plays switched on · Guided-selling flows |
| `billing.allowances.seats` · `shops` | Teamplätze · Shops einer Organisation | Team seats · Shops of one organisation |
| `billing.support.docs` · `sla` | Hilfe-Center · Nach Vertrag | Help centre · By contract |
| `billing.support.email` | E-Mail, erste Antwort innerhalb von {hours} Stunden während unserer Geschäftszeiten | E-mail, first answer within {hours} business hours |
| `billing.support.email_onboarding` | E-Mail, erste Antwort innerhalb von {hours} Stunden während unserer Geschäftszeiten, ein Einführungsgespräch | E-mail, first answer within {hours} business hours, one onboarding call |
| `billing.support.priority` | Vorrangig, erste Antwort innerhalb von {hours} Stunden während unserer Geschäftszeiten, feste Ansprechperson | Priority, first answer within {hours} business hours, named contact |
| `billing.comparison.price` · `support` | Preis je 30 Tage (jährlich: Preis je Jahr) · Support | Price per 30 days (yearly: price per year) · Support |
| `billing.value.not_live` · `xray_only` | Nicht live – zum Einrichten und Ausprobieren · Nur Kundenanalyse | Not live – for set-up and trying out · Customer X-ray only |
| `billing.value.by_agreement` · `unlimited` | nach Vereinbarung · unbegrenzt | by agreement · unlimited |
| `billing.band` | Für {from} bis {to} Jahresumsatz (netto) · Ab {from} Jahresumsatz (netto) | For {from} to {to} yearly revenue (net) · From {from} yearly revenue (net) |
| `billing.conversation_definition` | Ein Gespräch zählt, sobald der Berater zum ersten Mal geantwortet hat. Schreibt dieselbe Person innerhalb von 24 Stunden erneut, ist das kein neues Gespräch. | A conversation counts once the advisor has answered for the first time. If the same person writes again within 24 hours, that is not a new conversation. |
| `billing.limit_steps` | Bei {notice} sagen wir Bescheid. Bei 100 % antwortet der Berater weiter, spricht aber niemanden von sich aus an. Danach folgt ein Puffer von {grace}, den wir nie berechnen. | At {notice} we tell you. At 100 % the advisor keeps answering but starts no conversation itself. A buffer of {grace} follows, which we never charge. |
| `billing.free_features.p1` | den Entwurf Ihres Beratungswissens, {rehearsals} Gespräche in Probeberatungen je 30 Tage, „Ausprobieren“ in der App, einen Teamplatz und alle Funktionen von Recht & Sicherheit | the draft of your Brain, {rehearsals} rehearsal conversations per 30 days, "Try it" in the app, one team seat and every Trust function |
| `billing.free_features.p2` | Ihre Kundenanalyse, den Entwurf Ihres Beratungswissens, {rehearsals} Gespräche in Probeberatungen je 30 Tage, „Ausprobieren“ in der App, einen Teamplatz und alle Funktionen von Recht & Sicherheit | your Customer X-ray, the draft of your Brain, {rehearsals} rehearsal conversations per 30 days, "Try it" in the app, one team seat and every Trust function |

- Special values: Free's conversations show `billing.value.not_live` and its customer profiles `billing.value.xray_only`; every allowance of a `negotiable` plan shows `billing.value.by_agreement`; `null` shows `billing.value.unlimited`; a feature or allowance a plan lacks shows „–“.
- Band amounts below €1 million are whole euros („100.000 €“, "€100,000"), from €1 million „Mio. €“ with at most one decimal („1,5 Mio. €“, "€1.5M"); a band without an upper end takes the second form of `billing.band`. `{free_features}` takes `p1` until the Customer X-ray is released (P2), then `p2`.

## 8. Privacy, security and failure behaviour

- **Privacy.** Billing keeps ids and numbers, never names, addresses or content; usage-record descriptions name no customer. Erasure and purge: section 5.
- **Security.** Billing intents need the permissions of section 6, held by owners and admins ([`19`](./19-admin-app.md)); they are audited as `billing.*` (BIL-047): `billing.plan.chosen`, `billing.offer.accepted`, `billing.change.cancelled`, `billing.topup.requested`, `billing.auto_topup.changed`, `billing.setup_service.booked`, and for the ops console `billing.offer.created`, `billing.offer.withdrawn`, `billing.goodwill.granted`, `billing.spike.resolved`, `billing.shop.linked` ([`04-api.md`](./04-api.md) section 19).
- **Money fails closed, shoppers fail soft.** In doubt, no charge is made; in doubt about a count or a charge, shoppers get the grace rules, never a refusal.

| Failure | Behaviour |
| --- | --- |
| `billing.count` fails | The finish step of [`11`](./11-advisor.md) is retried; the unique key counts once |
| Shopify unreachable at a plan change | A retryable error; nothing changes locally |
| Top-up open or refused | Grace serves shoppers; retries as in section 4.7; `billing.topup.failed` notifies owners and admins |
| Webhook missed | The nightly sync corrects; Shopify decides status and period end, the snapshot decides allowances |
| Cancellation to Free fails | Retry every 10 minutes; `billing.cancel_failed` |
| Usage spike | `billing.usage_spike` opens when one hour's counted conversations exceed 50 and five times the shop's hourly mean of the previous 7 days; automatic top-ups wait until an operator resolves it, granting goodwill units for bot traffic |

**Runbook** (template of [`31-docs.md`](./31-docs.md) 4.10; codes in [`04-api.md`](./04-api.md) section 18.4):

| Runbook | Trigger | First five steps |
| --- | --- | --- |
| `cost-review` | `ai.cost_per_conversation`, `billing.usage_spike`, `billing.cost_ratio`, `auth.session_flood` | Open `/tenants/:shopId` and `/budgets`: plan, usage period, AI cost, spend against the cap; tell bot traffic from demand by the hourly conversation counts, `visitors.flagged_automated` and the bucket `widget.session.shop`; bot traffic: the challenge already applies (AUT-066), so `resolve_spike` with goodwill units for the bot conversations; real cost above the plan: read the call sites and model roles in `ai_calls`, and lower the shop's cap on `/budgets` or `pause_advisor` only when the cap cannot hold; record the cause, with an offer (`create_offer`, `operator_admin`) where the plan does not cover the shop |

## 9. Acceptance checks

1. CI fails for an unknown or unused feature key, a non-monotonic plan, a wrong `capped_amount` and a plan-id literal outside `packages/plans` and `modules/billing`.
2. On Free, the X-ray, export, consent ledger, erasure and audit log work; `/customers` shows `not_entitled` naming Start.
3. Two conversations of one visitor within 24 hours count once, a third after 25 hours counts; `is_test` and `flagged_automated` never count; a retried finish step counts once.
4. At 100 %, the bootstrap carries `flags.proactive = false`, and answers use the same model, prompt and length as below 80 %.
5. After the grace, a new visitor gets `handover_only`, an open conversation continues, and a top-up restores `advice` at the next bootstrap.
6. At 100 % of AI mails, an approved AI mail is `gate_refused`; a mail a person wrote is sent and not counted.
7. Against fake Shopify: an automatic top-up within the cap is charged once despite a transport failure; one beyond the cap is not requested; none runs during `billing.usage_spike`.
8. A forged return URL activates nothing; a development store and every non-production environment get `test: true`.
9. A downgrade from Grow to Start switches off every play except the consultation follow-up, makes members beyond two seats viewers except the account owner and the downgrader, and deletes no row.
10. A reinstall after purge gets no trial; an impersonating operator's plan change is refused and audited; `shop.uninstalled` cancels subscription and requested top-ups in one transaction.

## 10. Open points

- OPEN (owner): may a new public app use the Billing API with euro prices (O7 d)? Default: yes (B22). Otherwise App Pricing in US dollars without usage charges: no top-ups, plan changes on Shopify's page, sections 4.7 and 4.10 rewritten.
- OPEN (owner): the billing and payout currency (O7 c). Default: EUR; CHF and USD price lists when needed.
- OPEN (owner): prices, allowance and top-up sizes, the 24-hour rule (O3, O4). Default: section 4.1.
- OPEN (owner): pilot set-up fee and refund if the review slips (O7 a, O15). Default: section 4.13.
- OPEN (owner): support hours and languages (O14). Default: German and English, business hours.
- OPEN (owner): on which plans the product mark can be hidden (O25). Default: from Grow (`widget.branding.removable`).
- OPEN (owner): whether extra shops pool their allowances. Default: not pooled.
- OPEN (owner, with the lawyer): net price display; whether a remaining annual term is an early-termination charge under the Data Act (legal brief question 10). Default: net prices, `billing.annual` off.
- Decided (owner): the Data Act switching period (`shops.status = 'switching'`) is free because billing cancels the subscription without charge at the transition end; until then every function runs on the current plan; nothing is deleted and the export holds everything ([`41-privacy-security.md`](./41-privacy-security.md) 4.17, section 4.9).

Changes other chapters must make:

- [`16`](./16-outreach.md): meter `ai_mails` instead of `outreach.mail`; keys `desk.play.<play_key>` instead of `desk.plays.all`; `pending` in the allowance check; returned reason `plan_changed`.
- [`21`](./21-auth.md): AUT-011 assigns `viewer` when `billing.seatAvailable` is false; sets `visitors.flagged_automated`. [`11`](./11-advisor.md): ADV-022 refers to BIL-014; ADV-060 asks `advisor.memory`.
- [`19`](./19-admin-app.md): notification type `billing.plan` (trial ending, plan changed, frozen); `billing.topup.*` under `billing.allowance`.
- [`12`](./12-widget.md) `flags.proactive` from `billing.serviceState`; [`13`](./13-brain.md) rehearsal counting; [`14`](./14-customers.md) profile scope (BIL-045); [`15`](./15-trust.md) erasure and purge of section 5; [`17`](./17-messaging.md) warm-up through `billing.getAllowance`; [`20`](./20-onboarding.md) offer acceptance at go-live; [`01`](./01-foundation.md) registry: `trial_grants` and section 6's jobs and events.

To verify at build time: that a new public app may choose the Billing API; `appSubscriptionCreate` fields (replacement behaviour, discount duration, `trialDays` on a replacement); the usage line item id and an idempotency key on `appUsageRecordCreate`; status values including `FROZEN`; EUR acceptance per shop (`shopBillingPreferences`); that Shopify ends the subscription at uninstall; usage charges, refunds and proration on annual and cancelled subscriptions; the return URL for embedded apps; the link to Shopify's billing page; VAT and invoices on app charges; webhook topic names; payout currency; any regulatory fee on app revenue.

<!-- status: complete -->
