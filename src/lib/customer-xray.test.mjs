import { strict as assert } from "node:assert";
import test from "node:test";
import {
  CONSENT_BUCKETS,
  XRAY_VERSION,
  addOnRateByWindow,
  buildCustomerXray,
  chooseAddOnRule,
  consentBucket,
  consentMix,
  dataSufficiency,
  deriveStageBounds,
  deriveTierCuts,
  fitVerdict,
  intervalStats,
  isCompletedOrder,
  isMailable,
  kaplanMeierReturn,
  lifecycleStages,
  niceAmount,
  occasionValue,
  paybackPurchases,
  prepareCustomers,
  quietValuableCustomers,
  repeatRate,
  repurchaseCurve,
  stageFor,
  tierForAnchor,
  xrayHeadline,
} from "./customer-xray.mjs";

const T0 = Date.UTC(2025, 0, 1);
const day = (n) => new Date(T0 + n * 86_400_000).toISOString();
const NOW = new Date(T0 + 400 * 86_400_000);
const item = (productKey, unitPrice, category = null, quantity = 1) => ({ productKey, unitPrice, category, quantity });
const order = (id, dayNo, items, extra = {}) => ({ id, createdAt: day(dayNo), financialStatus: "PAID", lineItems: items, ...extra });
const customer = (key, orders, consent = null) => ({ key, orders, consent });
const prep = (customers, opts) => prepareCustomers(customers, opts).customers;

// ── amounts and tiers ───────────────────────────────────────────────────────

test("niceAmount rounds to a readable price point", () => {
  assert.equal(niceAmount(52), 49);
  assert.equal(niceAmount(147), 150);
  assert.equal(niceAmount(1480), 1500);
  assert.equal(niceAmount(240), 250);
  assert.equal(niceAmount(0), null);
  assert.equal(niceAmount(-3), null);
  assert.equal(niceAmount(Number.NaN), null);
});

test("tier cuts come from the shop's own p40/p80, an override wins, too few values give none", () => {
  const values = Array.from({ length: 100 }, (_, i) => (i + 1) * 10); // 10 … 1000
  assert.deepEqual(deriveTierCuts(values), [400, 750]);
  assert.deepEqual(deriveTierCuts(values, [150, 1500]), [150, 1500]);
  assert.deepEqual(deriveTierCuts(values, [1500, 150]), [400, 750], "a non-ascending override is ignored");
  assert.equal(deriveTierCuts(values.slice(0, 10)), null);
  assert.equal(deriveTierCuts(Array(50).fill(99)), null, "cuts that round alike give one tier");
});

test("tierForAnchor: unpriced is unknown, no cuts means one tier", () => {
  assert.equal(tierForAnchor(100, [150, 1500]), "low");
  assert.equal(tierForAnchor(150, [150, 1500]), "mid");
  assert.equal(tierForAnchor(1500, [150, 1500]), "high");
  assert.equal(tierForAnchor(null, [150, 1500]), null);
  assert.equal(tierForAnchor(80, null), "mid");
});

test("occasionValue sums price × quantity of priced items", () => {
  assert.equal(occasionValue({ lineItems: [{ unitPriceEur: 10, quantity: 3 }, { unitPriceEur: null }, { unitPriceEur: 5 }] }), 35);
});

// ── consent ─────────────────────────────────────────────────────────────────

test("consent buckets: only subscribed counts, by opt-in level, any case", () => {
  assert.equal(consentBucket({ state: "SUBSCRIBED", level: "CONFIRMED_OPT_IN" }), "confirmed");
  assert.equal(consentBucket({ state: "subscribed", level: "single_opt_in" }), "single");
  assert.equal(consentBucket({ state: "subscribed", level: null }), "unknown");
  assert.equal(consentBucket({ state: "pending", level: "confirmed_opt_in" }), "not_subscribed");
  assert.equal(consentBucket({ state: "unsubscribed" }), "not_subscribed");
  assert.equal(consentBucket(null), "not_subscribed");
  assert.equal(isMailable("confirmed"), true);
  assert.equal(isMailable("single"), false);
  assert.equal(isMailable("single", true), true);
  assert.equal(isMailable("unknown", true), false);
});

test("consentMix counts every customer, with or without an order", () => {
  const mix = consentMix(
    prep([
      customer("a", [], { state: "subscribed", level: "confirmed_opt_in" }),
      customer("b", [order("1", 0, [item("x", 10)])], { state: "subscribed", level: "single_opt_in" }),
      customer("c", []),
      customer("d", []),
    ])
  );
  assert.equal(mix.total, 4);
  assert.deepEqual(mix.counts, { confirmed: 1, single: 1, unknown: 0, not_subscribed: 2 });
  assert.equal(mix.shares.not_subscribed, 0.5);
  assert.deepEqual(Object.keys(mix.counts), CONSENT_BUCKETS);
});

// ── preparation ─────────────────────────────────────────────────────────────

test("only completed orders in the main currency count; split checkouts merge into one occasion", () => {
  assert.equal(isCompletedOrder({ financialStatus: "PAID" }), true);
  assert.equal(isCompletedOrder({ financialStatus: "PARTIALLY_REFUNDED" }), true);
  assert.equal(isCompletedOrder({ financialStatus: "REFUNDED" }), false);
  assert.equal(isCompletedOrder({ financialStatus: "PAID", cancelledAt: day(1) }), false);
  assert.equal(isCompletedOrder({}), true, "a ledger without status (CSV) counts");

  const { customers, basis } = prepareCustomers(
    [
      customer("a", [
        order("1", 0, [item("rack", 900)]),
        order("2", 1, [item("hooks", 40)]), // same occasion
        order("3", 50, [item("bar", 300)]),
        order("4", 60, [item("x", 10)], { financialStatus: "PENDING" }),
        order("5", 70, [item("y", 10)], { currency: "CHF" }),
      ]),
      customer("b", []),
    ],
    { currency: "EUR" }
  );
  assert.equal(basis.ordersRead, 5);
  assert.equal(basis.ordersUsed, 3);
  assert.equal(basis.ordersNotCompleted, 1);
  assert.equal(basis.ordersOtherCurrency, 1);
  assert.equal(basis.occasions, 2);
  assert.equal(basis.customers, 2);
  assert.equal(basis.customersWithOrder, 1);
  assert.equal(basis.firstOrderAt, day(0));
  assert.equal(customers[0].occasions[0].lineItems.length, 2);
});

// ── repeat rate and curve ───────────────────────────────────────────────────

test("repeat rate per tier of the first occasion", () => {
  const cs = prep([
    customer("a", [order("1", 0, [item("x", 100)]), order("2", 30, [item("y", 20)])]),
    customer("b", [order("3", 0, [item("x", 100)])]),
    customer("c", [order("4", 0, [item("big", 2000)])]),
  ]);
  const r = repeatRate(cs, [150, 1500]);
  assert.equal(r.tiers.low.customers, 2);
  assert.equal(r.tiers.low.repeaters, 1);
  assert.equal(r.tiers.low.rate, 0.5);
  assert.equal(r.tiers.high.rate, 0);
  assert.equal(r.tiers.mid.rate, null);
  assert.equal(r.all.customers, 3);
  assert.equal(r.all.readable, false);
});

test("Kaplan–Meier: censored customers are not counted as never returning", () => {
  // 4 customers: returns at day 10 and 40, two still waiting (observed 20 and 100 days).
  const km = kaplanMeierReturn(
    [
      { days: 10, returned: true },
      { days: 20, returned: false },
      { days: 40, returned: true },
      { days: 100, returned: false },
    ],
    [30, 60, 90, 180]
  );
  // S(10) = 3/4; at 20 one leaves; S(40) = 3/4 × (1 − 1/2) = 3/8.
  assert.equal(km.at[30], 0.25);
  assert.equal(km.at[60], 1 - 3 / 8);
  assert.equal(km.at[90], 1 - 3 / 8);
  assert.equal(km.at[180], null, "nobody observed that long");
  assert.equal(km.halfReturnedDay, 40);
  assert.equal(km.n, 4);
  assert.equal(km.returned, 2);
  // The naive share („returned / all“) would say 50 % by day 60 — the censored estimate is higher.
});

test("Kaplan–Meier on nothing is empty, not an error", () => {
  const km = kaplanMeierReturn([], [30]);
  assert.equal(km.n, 0);
  assert.equal(km.at[30], null);
});

test("repurchase curve censors one-time buyers at now and reports the median return day", () => {
  const cs = prep([
    customer("a", [order("1", 0, [item("x", 100)]), order("2", 30, [item("y", 20)])]),
    customer("b", [order("3", 0, [item("x", 100)]), order("4", 90, [item("y", 20)])]),
    customer("c", [order("5", 390, [item("x", 100)])]), // bought 10 days before NOW
  ]);
  const curve = repurchaseCurve(cs, null, NOW);
  assert.equal(curve.all.n, 3);
  assert.equal(curve.all.returned, 2);
  assert.equal(curve.all.medianReturnDay, 60);
  // c leaves the risk set at day 10, so both returns count against 2 at risk.
  assert.equal(curve.all.at[90], 1);
});

test("interval stats: gaps between consecutive occasions and the median repeat purchase", () => {
  const cs = prep([
    customer("a", [order("1", 0, [item("x", 100)]), order("2", 30, [item("y", 20, null, 2)]), order("3", 90, [item("z", 60)])]),
  ]);
  const s = intervalStats(cs, null);
  assert.equal(s.all.n, 2);
  assert.equal(s.all.median, 45);
  assert.equal(s.medianRepeatOccasionValue, 50);
});

// ── add-ons ─────────────────────────────────────────────────────────────────

const withoutComplements = (list) => list.map((p) => ({ key: p.key, category: p.category, price: p.price }));

const catalog = [
  { key: "rack", category: "Racks", price: 900, complements: ["hooks"] },
  { key: "hooks", category: "Accessories", price: 40 },
  { key: "rack2", category: "Racks", price: 800 },
  { key: "bar", category: "Bars", price: 300 },
];

test("chooseAddOnRule prefers maintained complements, falls back to the proxy, else none", () => {
  assert.equal(chooseAddOnRule(catalog), "complements");
  assert.equal(chooseAddOnRule(withoutComplements(catalog)), "proxy");
  assert.equal(chooseAddOnRule([{ key: "a" }, { key: "b" }]), "none");
  assert.equal(chooseAddOnRule([]), "none");
});

test("add-on rate per window with complements: hooks to an owned rack is a hit, another rack is not", () => {
  const cs = prep([
    customer("a", [order("1", 0, [item("rack", 900, "Racks")]), order("2", 20, [item("hooks", 40, "Accessories")])]),
    customer("b", [order("3", 0, [item("rack", 900, "Racks")]), order("4", 45, [item("rack2", 800, "Racks")])]),
  ]);
  const r = addOnRateByWindow(cs, catalog);
  assert.equal(r.rule, "complements");
  const w = Object.fromEntries(r.windows.map((x) => [x.key, x]));
  assert.equal(w.d7_30.transitions, 1);
  assert.equal(w.d7_30.hits, 1);
  assert.equal(w.d7_30.rate, 1);
  assert.equal(w.d30_90.hits, 0);
  assert.ok(w.d7_30.expectedRate > 0 && w.d7_30.expectedRate < 1);
  assert.ok(w.d7_30.lift > 1);
  assert.equal(w.d365_plus.maxDays, null);
});

test("add-on proxy: another category under half the anchor counts; same category or expensive does not", () => {
  const plain = withoutComplements(catalog);
  const cs = prep([
    customer("a", [order("1", 0, [item("rack", 900, "Racks")]), order("2", 20, [item("hooks", 40, "Accessories")])]),
    customer("b", [order("3", 0, [item("rack", 900, "Racks")]), order("4", 20, [item("rack2", 300, "Racks")])]),
    customer("c", [order("5", 0, [item("bar", 300, "Bars")]), order("6", 20, [item("rack", 900, "Racks")])]),
  ]);
  const r = addOnRateByWindow(cs, plain);
  assert.equal(r.rule, "proxy");
  const w = r.windows.find((x) => x.key === "d7_30");
  assert.equal(w.transitions, 3);
  assert.equal(w.hits, 1);
});

// ── stages ──────────────────────────────────────────────────────────────────

test("stage bounds follow the measurement and fall back to the reference shop's values", () => {
  const fallback = deriveStageBounds({ all: { readable: false } }, { windows: [] });
  assert.deepEqual(fallback, { just_bought: 7, add_on: 90, second_purchase: 180, at_risk: 365 });
  const measured = deriveStageBounds(
    { all: { readable: true, p75: 250 } },
    {
      windows: [
        { key: "d7_30", readable: true, rate: 0.4 },
        { key: "d30_90", readable: true, rate: 0.1 },
      ],
    }
  );
  assert.deepEqual(measured, { just_bought: 7, add_on: 30, second_purchase: 250, at_risk: 500 });
  assert.equal(stageFor(3, measured), "just_bought");
  assert.equal(stageFor(20, measured), "add_on");
  assert.equal(stageFor(100, measured), "second_purchase");
  assert.equal(stageFor(400, measured), "at_risk");
  assert.equal(stageFor(900, measured), "lapsed");
  assert.equal(stageFor(null, measured), null);
});

test("lifecycle stages carry the mailable share", () => {
  const bounds = { just_bought: 7, add_on: 90, second_purchase: 180, at_risk: 365 };
  const cs = prep([
    customer("a", [order("1", 380, [item("x", 10)])], { state: "subscribed", level: "confirmed_opt_in" }),
    customer("b", [order("2", 370, [item("x", 10)])], { state: "subscribed", level: "single_opt_in" }),
    customer("c", [order("3", 0, [item("x", 10)])]),
  ]);
  const s = lifecycleStages(cs, bounds, NOW);
  assert.equal(s.stages.add_on.customers, 2);
  assert.equal(s.stages.add_on.mailable, 1);
  assert.equal(lifecycleStages(cs, bounds, NOW, true).stages.add_on.mailable, 2);
  assert.equal(s.stages.lapsed.customers, 1);
});

// ── quiet valuable customers ────────────────────────────────────────────────

test("quiet valuable customers: top tier, past twice their own gap, not lapsed", () => {
  const cuts = [150, 1500];
  const cs = prep([
    // own gap 30 days, last 100 days ago → quiet
    customer("a", [order("1", 270, [item("big", 2000)]), order("2", 300, [item("acc", 100)])], {
      state: "subscribed",
      level: "confirmed_opt_in",
    }),
    // own gap 30, last 40 days ago → not quiet
    customer("b", [order("3", 330, [item("big", 2000)]), order("4", 360, [item("acc", 100)])]),
    // once-only, last 300 days ago, shop median 90 → quiet
    customer("c", [order("5", 100, [item("big", 1600)])]),
    // lapsed beyond 730 days is not „going quiet“
    customer("d", [order("6", -400, [item("big", 3000)])]),
    // low tier is never „valuable“
    customer("e", [order("7", 0, [item("small", 20)])]),
  ]);
  const q = quietValuableCustomers(cs, cuts, NOW, 90);
  assert.equal(q.valuableCustomers, 4);
  assert.equal(q.count, 2);
  assert.equal(q.mailable, 1);
  assert.equal(q.spendLastActiveYear, 2100 + 1600);
  assert.equal(q.medianDaysSinceLast, 200);
});

// ── verdict ─────────────────────────────────────────────────────────────────

test("data sufficiency: full, reduced, minimal", () => {
  const full = dataSufficiency({ firstOrderAt: day(0), customersWithOrder: 600 }, NOW);
  assert.equal(full.level, "full");
  assert.equal(dataSufficiency({ firstOrderAt: day(300), customersWithOrder: 600 }, NOW).level, "reduced");
  assert.equal(dataSufficiency({ firstOrderAt: day(390), customersWithOrder: 600 }, NOW).level, "minimal");
  assert.equal(dataSufficiency({ firstOrderAt: null, customersWithOrder: 0 }, NOW).level, "minimal");
});

test("fit verdict: honest no below the thresholds, else a plan by size", () => {
  assert.deepEqual(fitVerdict({ customersWithOrder: 500, medianAnchor: 200, repeatRate: 0.2, confirmedShare: 0.5 }), {
    fit: false,
    plan: null,
    reasons: ["few_customers"],
    warnings: [],
  });
  assert.deepEqual(
    fitVerdict({ customersWithOrder: 5000, medianAnchor: 30, repeatRate: 0.02, confirmedShare: 0.5 }).reasons,
    ["low_price", "few_repeaters"]
  );
  assert.equal(fitVerdict({ customersWithOrder: 5000, medianAnchor: 200, repeatRate: 0.2 }).plan, "start");
  assert.equal(fitVerdict({ customersWithOrder: 20000, medianAnchor: 200, repeatRate: 0.2 }).plan, "grow");
  assert.equal(fitVerdict({ customersWithOrder: 80000, medianAnchor: 200, repeatRate: 0.2 }).plan, "scale");
  assert.deepEqual(
    fitVerdict({ customersWithOrder: 20000, medianAnchor: 200, repeatRate: 0.2, confirmedShare: 0.1 }).warnings,
    ["low_confirmed_opt_in"]
  );
});

test("payback: extra repeat purchases a month at the shop's median repeat purchase", () => {
  assert.equal(paybackPurchases(260), 6);
  assert.equal(paybackPurchases(1500), 1);
  assert.equal(paybackPurchases(null), null);
  assert.equal(paybackPurchases(0), null);
});

// ── whole report ────────────────────────────────────────────────────────────

test("buildCustomerXray returns aggregates only, versioned, with a filled headline", () => {
  const customers = [];
  for (let i = 0; i < 40; i++) {
    const orders = [order(`o${i}a`, i, [item("rack", 900, "Racks")])];
    if (i % 2 === 0) orders.push(order(`o${i}b`, i + 20, [item("hooks", 40, "Accessories")]));
    customers.push(
      customer(`secret-key-${i}`, orders, i % 4 === 0 ? { state: "subscribed", level: "confirmed_opt_in" } : null)
    );
  }
  const x = buildCustomerXray({ customers, products: catalog, currency: "EUR", now: NOW, guestOrders: 3 });
  assert.equal(x.version, XRAY_VERSION);
  assert.equal(x.basis.customersWithOrder, 40);
  assert.equal(x.basis.guestOrders, 3);
  assert.equal(x.repeat.all.rate, 0.5);
  assert.equal(x.addOn.rule, "complements");
  assert.equal(x.verdict.fit, false);
  assert.equal(x.sufficiency.level, "minimal");
  assert.equal(JSON.stringify(x).includes("secret-key"), false, "no customer key leaves the core");
  assert.equal(xrayHeadline(x), null, "minimal data gives no headline");

  const enough = { ...x, sufficiency: { level: "full" } };
  assert.equal(
    xrayHeadline(enough, "en"),
    "Of your 40 first-time buyers, 50 % came back, half of them within 20 days. 0 customers are in the add-on window today; 0 of them may be mailed."
  );
  assert.match(xrayHeadline(enough, "de") ?? "", /^Von 40 Erstkäufern kamen 50 % wieder/);
});
