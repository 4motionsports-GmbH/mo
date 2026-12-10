// Customer X-ray — the free first analysis of a shop's own orders (pure, no I/O).
//
// WHY THIS EXISTS
//
// The SaaS plan (docs/SAAS_PLAN.md, „Customer X-ray“) turns the reference
// shop's hand-run repurchase analysis into an automatic report for ANY shop:
// repeat rate, repurchase curve, what returning buyers add, lifecycle stages
// today, valuable customers gone quiet, and how many people the shop may mail.
// The spec is the Claude Doc „Customer X-ray: free tool spec“ (10.12.2026).
//
// What differs from src/lib/repurchase-analysis.mjs, whose occasion and anchor
// rules this module reuses unchanged:
//   - value tiers are derived per shop from its own anchor prices (p40 / p80,
//     rounded to a readable amount) instead of the fitness catalog's €150 / €1,500;
//   - the repurchase curve is censored (Kaplan–Meier): a customer who first
//     bought 40 days ago counts as „not yet returned by day 40“, not as „never“;
//   - an add-on is a merchant-maintained complement where the shop has them,
//     otherwise a proxy (another category, under half the price of the anchor),
//     and the report names which rule it used;
//   - lifecycle stage boundaries come from the measurement, not constants.
//
// PRIVACY: a customer is an opaque key, an order a date plus line items, a
// consent a state plus an opt-in level. No name, e-mail or address enters this
// module, and the snapshot it returns holds AGGREGATES ONLY — no customer key.
//
// NUMBERS ARE CODE: every figure and every sentence of the headline is computed
// or filled in here; no model writes a number.

import {
  DEFAULT_OCCASION_GAP_DAYS,
  anchorValueEur,
  daysBetween,
  mergePurchaseOccasions,
  percentile,
} from "./repurchase-analysis.mjs";

export const XRAY_VERSION = 1;

/** Cells resting on fewer cases than this are shown as „too few to read“. */
export const MIN_READABLE_N = 100;

/** Revenue a Grow shop must gain a month to earn its fee back (SAAS_PLAN ch. 8.7). */
export const DEFAULT_PAYBACK_REVENUE = 1500;

/** Add-on windows in days since the previous occasion; the last is open-ended. */
export const ADD_ON_WINDOWS = [
  { key: "d7_30", minDays: 7, maxDays: 30 },
  { key: "d30_90", minDays: 30, maxDays: 90 },
  { key: "d90_365", minDays: 90, maxDays: 365 },
  { key: "d365_plus", minDays: 365, maxDays: Infinity },
];

/** Days at which the repurchase curve is read. */
export const CURVE_CHECKPOINTS = [30, 60, 90, 180, 365];

/** Tier keys, ascending. Labels are the report's business, not the core's. */
export const TIER_KEYS = ["low", "mid", "high"];

/** Lifecycle stages, in ascending order of days since the last occasion. */
export const STAGE_KEYS = ["just_bought", "add_on", "second_purchase", "at_risk", "lapsed"];

/** Beyond this many days a quiet customer counts as lapsed, not „going quiet“. */
export const QUIET_MAX_DAYS = 730;

const DAY_MS = 86_400_000;
const MONTH_DAYS = 30.44;

// ── small helpers ───────────────────────────────────────────────────────────

function finiteNonNeg(v) {
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}

function share(part, whole) {
  return whole > 0 ? part / whole : null;
}

function sortedNumbers(values) {
  return values.filter((v) => typeof v === "number" && Number.isFinite(v)).sort((a, b) => a - b);
}

/** Sum of unit price × quantity over an occasion's priced line items. */
export function occasionValue(occasion) {
  let sum = 0;
  for (const li of occasion?.lineItems ?? []) {
    const p = li?.unitPriceEur;
    const q = Number.isFinite(li?.quantity) && li.quantity > 0 ? li.quantity : 1;
    if (finiteNonNeg(p)) sum += p * q;
  }
  return sum;
}

/**
 * Round an amount to a figure a merchant would write on a sign: two
 * significant digits, then pulled to the nearest of 1 / 1.5 / 2 / 2.5 / 3 / 4 /
 * 5 / 7.5 × 10^n, minus 1 below 100 (€49, €150, €1,500).
 *
 * @param {number} eur
 * @returns {number|null}
 */
export function niceAmount(eur) {
  if (!finiteNonNeg(eur) || eur === 0) return null;
  const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10];
  const mag = Math.pow(10, Math.floor(Math.log10(eur)));
  const norm = eur / mag;
  let best = steps[0];
  for (const s of steps) if (Math.abs(s - norm) < Math.abs(best - norm)) best = s;
  const value = Math.round(best * mag);
  // €50 → €49 reads as a price point; from €100 up round figures read better.
  return value < 100 && value > 1 ? value - 1 : value;
}

/**
 * The shop's two tier cut points from the anchor values of all occasions:
 * the 40th and 80th percentile, rounded by niceAmount. Too few values, or cut
 * points that round to the same figure, give null (the report then shows one
 * tier only). `override` wins when it is a valid ascending pair.
 *
 * @param {number[]} anchorValues
 * @param {[number, number] | null} [override]
 * @returns {[number, number] | null}
 */
export function deriveTierCuts(anchorValues, override = null) {
  if (
    Array.isArray(override) &&
    override.length === 2 &&
    finiteNonNeg(override[0]) &&
    finiteNonNeg(override[1]) &&
    override[0] > 0 &&
    override[1] > override[0]
  ) {
    return [override[0], override[1]];
  }
  const sorted = sortedNumbers(anchorValues ?? []).filter((v) => v > 0);
  if (sorted.length < 20) return null;
  const low = niceAmount(/** @type {number} */ (percentile(sorted, 0.4)));
  const high = niceAmount(/** @type {number} */ (percentile(sorted, 0.8)));
  if (low === null || high === null || high <= low) return null;
  return [low, high];
}

/**
 * Tier of an anchor value under the shop's cuts. Without cuts everything is
 * „mid“ (one tier); an unpriced anchor is null and is left out, never counted
 * as cheap.
 *
 * @param {number|null|undefined} eur
 * @param {[number, number] | null} cuts
 */
export function tierForAnchor(eur, cuts) {
  if (!finiteNonNeg(eur)) return null;
  if (!cuts) return "mid";
  if (eur < cuts[0]) return "low";
  if (eur < cuts[1]) return "mid";
  return "high";
}

// ── consent ──────────────────────────────────────────────────────────────────

/** The four consent buckets the report shows, in display order. */
export const CONSENT_BUCKETS = ["confirmed", "single", "unknown", "not_subscribed"];

/**
 * Bucket a consent `{ state, level }` (Mo's columns or Shopify's
 * emailMarketingConsent, any case). Only a SUBSCRIBED state counts as
 * subscribed; pending, unsubscribed and missing are „not_subscribed“.
 *
 * @param {{ state?: string|null, level?: string|null } | null | undefined} consent
 */
export function consentBucket(consent) {
  const state = String(consent?.state ?? "").toLowerCase();
  if (state !== "subscribed") return "not_subscribed";
  const level = String(consent?.level ?? "").toLowerCase();
  if (level === "confirmed_opt_in") return "confirmed";
  if (level === "single_opt_in") return "single";
  return "unknown";
}

/** May this bucket be mailed? Confirmed always; single only when the switch allows it. */
export function isMailable(bucket, allowSingleOptIn = false) {
  return bucket === "confirmed" || (allowSingleOptIn && bucket === "single");
}

function emptyConsentCounts() {
  return { confirmed: 0, single: 0, unknown: 0, not_subscribed: 0 };
}

// ── preparation ─────────────────────────────────────────────────────────────

const REALISED = new Set(["PAID", "PARTIALLY_REFUNDED"]);

/** A completed purchase: paid or partly refunded, not cancelled. Unknown status counts. */
export function isCompletedOrder(order) {
  if (!order || order.cancelledAt) return false;
  if (order.financialStatus === undefined || order.financialStatus === null) return true;
  return REALISED.has(String(order.financialStatus).toUpperCase());
}

/**
 * @typedef {{ productKey: string|null, category?: string|null, quantity?: number, unitPrice: number|null }} XrayLineItem
 * @typedef {{ id: string, createdAt: string, cancelledAt?: string|null, financialStatus?: string|null, currency?: string|null, lineItems: XrayLineItem[] }} XrayOrder
 * @typedef {{ key: string, consent?: { state?: string|null, level?: string|null } | null, orders: XrayOrder[] }} XrayCustomer
 * @typedef {{ key: string, category?: string|null, price?: number|null, complements?: string[] }} XrayProduct
 */

/**
 * Orders → purchase occasions per customer, in the shop's main currency only.
 * Returns the prepared customers plus the counts the „data basis“ card shows.
 *
 * @param {XrayCustomer[]} customers
 * @param {{ occasionGapDays?: number, currency?: string|null }} [opts]
 */
export function prepareCustomers(customers, opts = {}) {
  const gap = Number.isFinite(opts.occasionGapDays) ? opts.occasionGapDays : DEFAULT_OCCASION_GAP_DAYS;
  const mainCurrency = opts.currency ? String(opts.currency).toUpperCase() : null;
  const basis = {
    ordersRead: 0,
    ordersUsed: 0,
    ordersNotCompleted: 0,
    ordersOtherCurrency: 0,
    occasions: 0,
    customers: 0,
    customersWithOrder: 0,
    firstOrderAt: null,
    lastOrderAt: null,
  };
  let firstT = null;
  let lastT = null;
  const prepared = [];
  for (const c of customers ?? []) {
    if (!c) continue;
    basis.customers += 1;
    const usable = [];
    for (const o of c.orders ?? []) {
      basis.ordersRead += 1;
      if (!isCompletedOrder(o)) {
        basis.ordersNotCompleted += 1;
        continue;
      }
      if (mainCurrency && o.currency && String(o.currency).toUpperCase() !== mainCurrency) {
        basis.ordersOtherCurrency += 1;
        continue;
      }
      const t = new Date(o.createdAt).getTime();
      if (Number.isNaN(t)) continue;
      basis.ordersUsed += 1;
      if (firstT === null || t < firstT) firstT = t;
      if (lastT === null || t > lastT) lastT = t;
      usable.push({
        id: o.id,
        createdAt: o.createdAt,
        lineItems: (o.lineItems ?? []).map((li) => ({
          handle: li?.productKey ?? null,
          category: li?.category ?? null,
          quantity: Number.isFinite(li?.quantity) ? li.quantity : 1,
          unitPriceEur: typeof li?.unitPrice === "number" ? li.unitPrice : null,
        })),
      });
    }
    const occasions = mergePurchaseOccasions(usable, gap);
    if (occasions.length > 0) basis.customersWithOrder += 1;
    basis.occasions += occasions.length;
    prepared.push({ consentBucket: consentBucket(c.consent), occasions });
  }
  basis.firstOrderAt = firstT === null ? null : new Date(firstT).toISOString();
  basis.lastOrderAt = lastT === null ? null : new Date(lastT).toISOString();
  return { customers: prepared, basis };
}

// ── 2 · repeat rate ──────────────────────────────────────────────────────────

/**
 * Of the customers whose FIRST occasion sits in a tier, how many came back.
 *
 * @param {Array<{ occasions: any[] }>} customers
 * @param {[number, number] | null} cuts
 */
export function repeatRate(customers, cuts) {
  const by = Object.fromEntries(TIER_KEYS.map((k) => [k, { customers: 0, repeaters: 0 }]));
  const all = { customers: 0, repeaters: 0 };
  for (const c of customers ?? []) {
    const occ = c.occasions ?? [];
    if (occ.length === 0) continue;
    const tier = tierForAnchor(anchorValueEur(occ[0]), cuts);
    if (!tier) continue;
    by[tier].customers += 1;
    all.customers += 1;
    if (occ.length > 1) {
      by[tier].repeaters += 1;
      all.repeaters += 1;
    }
  }
  const row = (b) => ({ ...b, rate: share(b.repeaters, b.customers), readable: b.customers >= MIN_READABLE_N });
  return {
    tiers: Object.fromEntries(TIER_KEYS.map((k) => [k, row(by[k])])),
    all: row(all),
  };
}

// ── 3 · repurchase curve ────────────────────────────────────────────────────

/**
 * Kaplan–Meier estimate of „share returned by day t“ from observations of
 * `{ days, returned }`: `returned` true means the second occasion came after
 * `days`; false means the customer has been observed for `days` without one
 * (censored). Returns the share at each checkpoint, the day by which half had
 * returned (null if that never happens) and the base.
 *
 * @param {Array<{ days: number, returned: boolean }>} observations
 * @param {number[]} [checkpoints]
 */
export function kaplanMeierReturn(observations, checkpoints = CURVE_CHECKPOINTS) {
  const obs = (observations ?? []).filter((o) => o && finiteNonNeg(o.days));
  const n = obs.length;
  const out = { n, returned: obs.filter((o) => o.returned).length, at: {}, halfReturnedDay: null };
  if (n === 0) {
    for (const cp of checkpoints) out.at[cp] = null;
    return out;
  }
  // Group by day: at each distinct time, events first, then censorings leave.
  const byDay = new Map();
  for (const o of obs) {
    const d = o.days;
    const e = byDay.get(d) ?? { events: 0, censored: 0 };
    if (o.returned) e.events += 1;
    else e.censored += 1;
    byDay.set(d, e);
  }
  const days = [...byDay.keys()].sort((a, b) => a - b);
  let atRisk = n;
  let survival = 1;
  /** @type {Array<[number, number]>} step function: (day, survival after it) */
  const steps = [];
  for (const d of days) {
    const { events, censored } = byDay.get(d);
    if (events > 0 && atRisk > 0) {
      survival *= 1 - events / atRisk;
      steps.push([d, survival]);
      if (out.halfReturnedDay === null && 1 - survival >= 0.5) out.halfReturnedDay = d;
    }
    atRisk -= events + censored;
  }
  const maxObserved = days[days.length - 1];
  for (const cp of checkpoints) {
    if (cp > maxObserved) {
      out.at[cp] = null; // nobody observed that long: no estimate
      continue;
    }
    let s = 1;
    for (const [d, sv] of steps) {
      if (d <= cp) s = sv;
      else break;
    }
    out.at[cp] = 1 - s;
  }
  return out;
}

/**
 * The repurchase curve per tier of the FIRST occasion, censored at `now`.
 *
 * @param {Array<{ occasions: any[] }>} customers
 * @param {[number, number] | null} cuts
 * @param {Date} now
 */
export function repurchaseCurve(customers, cuts, now) {
  const nowIso = now.toISOString();
  const groups = Object.fromEntries(TIER_KEYS.map((k) => [k, []]));
  const all = [];
  for (const c of customers ?? []) {
    const occ = c.occasions ?? [];
    if (occ.length === 0) continue;
    const tier = tierForAnchor(anchorValueEur(occ[0]), cuts);
    if (!tier) continue;
    const o =
      occ.length > 1
        ? { days: daysBetween(occ[0].createdAt, occ[1].createdAt), returned: true }
        : { days: daysBetween(occ[0].createdAt, nowIso), returned: false };
    if (!finiteNonNeg(o.days)) continue;
    groups[tier].push(o);
    all.push(o);
  }
  const row = (obs) => {
    const km = kaplanMeierReturn(obs);
    const returnDays = sortedNumbers(obs.filter((x) => x.returned).map((x) => x.days));
    // Among those who DID return: the day by which half of them had.
    return { ...km, medianReturnDay: percentile(returnDays, 0.5), readable: km.n >= MIN_READABLE_N };
  };
  return {
    tiers: Object.fromEntries(TIER_KEYS.map((k) => [k, row(groups[k])])),
    all: row(all),
  };
}

/**
 * Median and p75 of the gaps between consecutive occasions (among returners),
 * per tier of the occasion the gap starts from, and the median value of a
 * repeat occasion (every occasion after the first).
 *
 * @param {Array<{ occasions: any[] }>} customers
 * @param {[number, number] | null} cuts
 */
export function intervalStats(customers, cuts) {
  const groups = Object.fromEntries(TIER_KEYS.map((k) => [k, []]));
  const all = [];
  const repeatValues = [];
  for (const c of customers ?? []) {
    const occ = c.occasions ?? [];
    for (let i = 0; i < occ.length - 1; i++) {
      const days = daysBetween(occ[i].createdAt, occ[i + 1].createdAt);
      const tier = tierForAnchor(anchorValueEur(occ[i]), cuts);
      if (!tier || !finiteNonNeg(days)) continue;
      groups[tier].push(days);
      all.push(days);
    }
    for (let i = 1; i < occ.length; i++) {
      const v = occasionValue(occ[i]);
      if (v > 0) repeatValues.push(v);
    }
  }
  const row = (values) => {
    const s = sortedNumbers(values);
    return { n: s.length, median: percentile(s, 0.5), p75: percentile(s, 0.75), readable: s.length >= MIN_READABLE_N };
  };
  return {
    tiers: Object.fromEntries(TIER_KEYS.map((k) => [k, row(groups[k])])),
    all: row(all),
    medianRepeatOccasionValue: percentile(sortedNumbers(repeatValues), 0.5),
  };
}

// ── 4 · add-on rate ──────────────────────────────────────────────────────────

/**
 * Which rule decides what an add-on is. „complements“ when at least
 * `minShare` of the catalog carries merchant-maintained complements (Shopify
 * Search & Discovery, or Mo's compatibleWith); otherwise the price/category
 * „proxy“; „none“ when the catalog has no categories either.
 *
 * @param {XrayProduct[]} products
 * @param {number} [minShare]
 */
export function chooseAddOnRule(products, minShare = 0.05) {
  const list = products ?? [];
  if (list.length === 0) return "none";
  const withComplements = list.filter((p) => Array.isArray(p?.complements) && p.complements.length > 0).length;
  if (withComplements / list.length >= minShare) return "complements";
  const withCategory = list.filter((p) => p?.category).length;
  return withCategory / list.length >= 0.5 ? "proxy" : "none";
}

/**
 * Is `item` an add-on to what is owned?
 *   complements: the item is a complement of something owned, and not owned itself;
 *   proxy: the item's category is not among the owned categories, and its price
 *          is under half the anchor of the previous occasion.
 */
export function isAddOn(item, ctx) {
  if (!item?.handle || ctx.owned.has(item.handle)) return false;
  if (ctx.rule === "complements") return ctx.complementSet.has(item.handle);
  if (ctx.rule === "proxy") {
    const cat = item.category ?? ctx.categoryOf.get(item.handle) ?? null;
    if (!cat || ctx.ownedCategories.has(cat)) return false;
    return finiteNonNeg(item.unitPriceEur) && finiteNonNeg(ctx.anchor) && item.unitPriceEur < ctx.anchor / 2;
  }
  return false;
}

/**
 * Add-on rate per window: of the return occasions in each window, the share
 * whose items include an add-on to everything owned before, against the rate a
 * random draw from the catalog would give (`1 − (1 − a/N)^k`, as in
 * repurchase-analysis.mjs) — a rough baseline, an order of magnitude.
 *
 * @param {Array<{ occasions: any[] }>} customers
 * @param {XrayProduct[]} products
 * @param {{ rule?: string }} [opts]
 */
export function addOnRateByWindow(customers, products, opts = {}) {
  const rule = opts.rule ?? chooseAddOnRule(products);
  const catalog = products ?? [];
  const N = Math.max(1, catalog.length);
  const categoryOf = new Map(catalog.filter((p) => p?.key).map((p) => [p.key, p.category ?? null]));
  const complementsOf = new Map(
    catalog.filter((p) => p?.key).map((p) => [p.key, Array.isArray(p.complements) ? p.complements : []])
  );
  const windows = ADD_ON_WINDOWS.map((w) => ({ ...w, transitions: 0, hits: 0, expected: 0 }));
  if (rule !== "none") {
    for (const c of customers ?? []) {
      const occ = c.occasions ?? [];
      const owned = new Set();
      const ownedCategories = new Set();
      for (let i = 0; i < occ.length - 1; i++) {
        for (const li of occ[i].lineItems ?? []) {
          if (!li?.handle) continue;
          owned.add(li.handle);
          const cat = li.category ?? categoryOf.get(li.handle) ?? null;
          if (cat) ownedCategories.add(cat);
        }
        const next = occ[i + 1];
        const days = daysBetween(occ[i].createdAt, next.createdAt);
        if (!finiteNonNeg(days)) continue;
        const w = windows.find((x) => days >= x.minDays && days < x.maxDays);
        if (!w) continue;
        const nextItems = (next.lineItems ?? []).filter((li) => li?.handle);
        const k = new Set(nextItems.map((li) => li.handle)).size;
        if (k === 0) continue;
        const anchor = anchorValueEur(occ[i]);
        const complementSet = new Set();
        if (rule === "complements") {
          for (const h of owned) for (const x of complementsOf.get(h) ?? []) if (!owned.has(x)) complementSet.add(x);
        }
        const ctx = { rule, owned, ownedCategories, anchor, complementSet, categoryOf };
        const hit = nextItems.some((li) => isAddOn(li, ctx));
        // Size of the add-on set inside the catalog, for the random baseline.
        let a = 0;
        if (rule === "complements") a = complementSet.size;
        else
          for (const p of catalog)
            if (
              p?.key &&
              !owned.has(p.key) &&
              p.category &&
              !ownedCategories.has(p.category) &&
              finiteNonNeg(p.price) &&
              finiteNonNeg(anchor) &&
              p.price < anchor / 2
            )
              a += 1;
        w.transitions += 1;
        w.expected += 1 - Math.pow(1 - Math.min(1, a / N), k);
        if (hit) w.hits += 1;
      }
    }
  }
  return {
    rule,
    windows: windows.map((w) => ({
      key: w.key,
      minDays: w.minDays,
      maxDays: Number.isFinite(w.maxDays) ? w.maxDays : null,
      transitions: w.transitions,
      hits: w.hits,
      rate: share(w.hits, w.transitions),
      expectedRate: share(w.expected, w.transitions),
      lift: w.transitions > 0 && w.expected > 0 ? w.hits / w.expected : null,
      readable: w.transitions >= MIN_READABLE_N,
    })),
  };
}

// ── 5 · lifecycle stages ────────────────────────────────────────────────────

/**
 * Stage boundaries (days since the last occasion, each exclusive upper bound)
 * from the shop's own measurement:
 *   just_bought      < occasion gap (7)
 *   add_on           < 90 if the 30–90 add-on rate holds at least half the
 *                      7–30 rate, else < 30 (Mo's „Ausbauen“ finding, per shop)
 *   second_purchase  < p75 of the repurchase gaps (at least add_on + 30)
 *   at_risk          < max(2 × p75, 365)
 *   lapsed           beyond
 * Unreadable measurements fall back to the reference shop's values.
 */
export function deriveStageBounds(intervals, addOn, gapDays = DEFAULT_OCCASION_GAP_DAYS) {
  const w = Object.fromEntries((addOn?.windows ?? []).map((x) => [x.key, x]));
  const early = w.d7_30;
  const mid = w.d30_90;
  let addOnEnd = 90;
  if (early?.readable && mid?.readable && early.rate !== null && mid.rate !== null) {
    addOnEnd = mid.rate >= early.rate / 2 ? 90 : 30;
  }
  const p75 = intervals?.all?.readable && finiteNonNeg(intervals.all.p75) ? intervals.all.p75 : 180;
  const secondEnd = Math.max(Math.round(p75), addOnEnd + 30);
  const riskEnd = Math.max(2 * secondEnd, 365);
  return { just_bought: gapDays, add_on: addOnEnd, second_purchase: secondEnd, at_risk: riskEnd };
}

/** The stage for a number of days since the last occasion. */
export function stageFor(daysSinceLast, bounds) {
  if (!finiteNonNeg(daysSinceLast)) return null;
  if (daysSinceLast < bounds.just_bought) return "just_bought";
  if (daysSinceLast < bounds.add_on) return "add_on";
  if (daysSinceLast < bounds.second_purchase) return "second_purchase";
  if (daysSinceLast < bounds.at_risk) return "at_risk";
  return "lapsed";
}

/**
 * Customers per stage today, each with its consent split.
 *
 * @param {Array<{ occasions: any[], consentBucket: string }>} customers
 */
export function lifecycleStages(customers, bounds, now, allowSingleOptIn = false) {
  const nowIso = now.toISOString();
  const stages = Object.fromEntries(
    STAGE_KEYS.map((k) => [k, { customers: 0, mailable: 0, consent: emptyConsentCounts() }])
  );
  for (const c of customers ?? []) {
    const occ = c.occasions ?? [];
    if (occ.length === 0) continue;
    const stage = stageFor(daysBetween(occ[occ.length - 1].createdAt, nowIso), bounds);
    if (!stage) continue;
    const s = stages[stage];
    s.customers += 1;
    s.consent[c.consentBucket] += 1;
    if (isMailable(c.consentBucket, allowSingleOptIn)) s.mailable += 1;
  }
  return { bounds, stages };
}

// ── 6 · valuable customers gone quiet ───────────────────────────────────────

/**
 * Customers whose most expensive item ever sits in the top tier and whose days
 * since the last occasion exceed twice their own median gap (once-only buyers:
 * twice the shop median), up to QUIET_MAX_DAYS. Reports the count, what they
 * spent in the 365 days up to their last occasion, the median days since it,
 * and how many may be mailed.
 */
export function quietValuableCustomers(customers, cuts, now, shopMedianDays, allowSingleOptIn = false) {
  const nowIso = now.toISOString();
  const fallback = finiteNonNeg(shopMedianDays) && shopMedianDays > 0 ? shopMedianDays : 90;
  let count = 0;
  let mailable = 0;
  let spend = 0;
  const silent = [];
  const consent = emptyConsentCounts();
  let valuable = 0;
  for (const c of customers ?? []) {
    const occ = c.occasions ?? [];
    if (occ.length === 0) continue;
    let maxAnchor = null;
    for (const o of occ) {
      const a = anchorValueEur(o);
      if (a !== null && (maxAnchor === null || a > maxAnchor)) maxAnchor = a;
    }
    if (tierForAnchor(maxAnchor, cuts) !== "high") continue;
    valuable += 1;
    const gaps = [];
    for (let i = 0; i < occ.length - 1; i++) {
      const d = daysBetween(occ[i].createdAt, occ[i + 1].createdAt);
      if (finiteNonNeg(d)) gaps.push(d);
    }
    const own = gaps.length > 0 ? percentile(sortedNumbers(gaps), 0.5) : fallback;
    const last = occ[occ.length - 1];
    const since = daysBetween(last.createdAt, nowIso);
    if (!finiteNonNeg(since) || since <= 2 * own || since > QUIET_MAX_DAYS) continue;
    count += 1;
    silent.push(since);
    consent[c.consentBucket] += 1;
    if (isMailable(c.consentBucket, allowSingleOptIn)) mailable += 1;
    const lastT = new Date(last.createdAt).getTime();
    for (const o of occ) {
      if (lastT - new Date(o.createdAt).getTime() <= 365 * DAY_MS) spend += occasionValue(o);
    }
  }
  return {
    valuableCustomers: valuable,
    count,
    mailable,
    consent,
    spendLastActiveYear: Math.round(spend * 100) / 100,
    medianDaysSinceLast: percentile(sortedNumbers(silent), 0.5),
  };
}

// ── 7 · who may be mailed ───────────────────────────────────────────────────

/** Consent split over every customer (with or without an order). */
export function consentMix(customers) {
  const counts = emptyConsentCounts();
  let total = 0;
  for (const c of customers ?? []) {
    counts[c.consentBucket] += 1;
    total += 1;
  }
  return {
    total,
    counts,
    shares: Object.fromEntries(CONSENT_BUCKETS.map((k) => [k, share(counts[k], total)])),
  };
}

// ── verdict ─────────────────────────────────────────────────────────────────

/**
 * How much the X-ray can say: „full“ (≥ 12 months and ≥ 500 customers with an
 * order), „reduced“ (≥ 3 months and ≥ 100), else „minimal“.
 */
export function dataSufficiency(basis, now) {
  const months =
    basis?.firstOrderAt === null || basis?.firstOrderAt === undefined
      ? 0
      : (now.getTime() - new Date(basis.firstOrderAt).getTime()) / DAY_MS / MONTH_DAYS;
  const n = basis?.customersWithOrder ?? 0;
  let level = "minimal";
  if (months >= 12 && n >= 500) level = "full";
  else if (months >= 3 && n >= 100) level = "reduced";
  return { level, monthsOfHistory: Math.round(months * 10) / 10 };
}

/**
 * The fit verdict of the spec: not a fit below 1,000 customers with an order,
 * a median anchor item under €50 or a repeat rate under 5 %; otherwise the plan
 * by customer count (Start < 10,000, Grow < 50,000, Scale beyond), with a
 * warning when under 20 % of all customers have a confirmed opt-in.
 */
export function fitVerdict({ customersWithOrder, medianAnchor, repeatRate: rate, confirmedShare }) {
  const reasons = [];
  if (!(customersWithOrder >= 1000)) reasons.push("few_customers");
  if (finiteNonNeg(medianAnchor) && medianAnchor < 50) reasons.push("low_price");
  if (typeof rate === "number" && rate < 0.05) reasons.push("few_repeaters");
  const warnings = [];
  if (typeof confirmedShare === "number" && confirmedShare < 0.2) warnings.push("low_confirmed_opt_in");
  if (reasons.length > 0) return { fit: false, plan: null, reasons, warnings };
  const plan = customersWithOrder < 10_000 ? "start" : customersWithOrder < 50_000 ? "grow" : "scale";
  return { fit: true, plan, reasons, warnings };
}

/**
 * The pay-back line: how many extra repeat purchases a month, at the shop's
 * median repeat purchase, pay for the plan. Null without a measured value.
 */
export function paybackPurchases(medianRepeatOccasionValue, paybackRevenue = DEFAULT_PAYBACK_REVENUE) {
  if (!finiteNonNeg(medianRepeatOccasionValue) || medianRepeatOccasionValue === 0) return null;
  return Math.ceil(paybackRevenue / medianRepeatOccasionValue);
}

// ── the whole report ────────────────────────────────────────────────────────

/**
 * Build the X-ray snapshot: aggregates only, stable keys, versioned.
 *
 * @param {{
 *   customers: XrayCustomer[],
 *   products?: XrayProduct[],
 *   guestOrders?: number,
 *   currency?: string|null,
 *   now?: Date|string,
 *   options?: { occasionGapDays?: number, allowSingleOptIn?: boolean, tierCuts?: [number, number] | null, paybackRevenue?: number, addOnRule?: string }
 * }} input
 */
export function buildCustomerXray(input) {
  const now = input?.now ? new Date(input.now) : new Date();
  const o = input?.options ?? {};
  const allowSingle = o.allowSingleOptIn === true;
  const gap = Number.isFinite(o.occasionGapDays) ? o.occasionGapDays : DEFAULT_OCCASION_GAP_DAYS;
  const { customers, basis } = prepareCustomers(input?.customers ?? [], {
    occasionGapDays: gap,
    currency: input?.currency ?? null,
  });
  const anchors = [];
  for (const c of customers) for (const occ of c.occasions) {
    const a = anchorValueEur(occ);
    if (a !== null) anchors.push(a);
  }
  const cuts = deriveTierCuts(anchors, o.tierCuts ?? null);
  const repeat = repeatRate(customers, cuts);
  const curve = repurchaseCurve(customers, cuts, now);
  const intervals = intervalStats(customers, cuts);
  const addOn = addOnRateByWindow(customers, input?.products ?? [], { rule: o.addOnRule });
  const bounds = deriveStageBounds(intervals, addOn, gap);
  const stages = lifecycleStages(customers, bounds, now, allowSingle);
  const quiet = quietValuableCustomers(customers, cuts, now, intervals.all.median, allowSingle);
  const consent = consentMix(customers);
  const sufficiency = dataSufficiency(basis, now);
  const medianAnchor = percentile(sortedNumbers(anchors), 0.5);
  const verdict = fitVerdict({
    customersWithOrder: basis.customersWithOrder,
    medianAnchor,
    repeatRate: repeat.all.rate,
    confirmedShare: consent.shares.confirmed,
  });
  const payback = paybackPurchases(intervals.medianRepeatOccasionValue, o.paybackRevenue ?? DEFAULT_PAYBACK_REVENUE);
  return {
    version: XRAY_VERSION,
    computedAt: now.toISOString(),
    currency: input?.currency ?? null,
    basis: { ...basis, guestOrders: input?.guestOrders ?? 0, occasionGapDays: gap },
    sufficiency,
    tiers: { cuts, medianAnchor },
    repeat,
    curve,
    intervals,
    addOn,
    stages,
    quiet,
    consent,
    plays: {
      accessoryGap: { customers: stages.stages.add_on.customers, mailable: stages.stages.add_on.mailable },
      secondPurchase: {
        customers: stages.stages.second_purchase.customers,
        mailable: stages.stages.second_purchase.mailable,
      },
      quietValuable: { customers: quiet.count, mailable: quiet.mailable },
      reconfirm: { customers: consent.counts.single + consent.counts.unknown },
    },
    verdict,
    payback: {
      revenue: o.paybackRevenue ?? DEFAULT_PAYBACK_REVENUE,
      medianRepeatPurchase: intervals.medianRepeatOccasionValue,
      extraPurchasesPerMonth: payback,
    },
  };
}

// ── headline ────────────────────────────────────────────────────────────────

function fmtInt(n, lang) {
  return Math.round(n).toLocaleString(lang === "de" ? "de-DE" : "en-GB");
}

/**
 * The report's headline sentence, filled from the snapshot. Null when the
 * X-ray cannot say enough (minimal data, or nobody with an order).
 *
 * @param {ReturnType<typeof buildCustomerXray>} x
 * @param {"de"|"en"} [lang]
 */
export function xrayHeadline(x, lang = "de") {
  const first = x?.repeat?.all?.customers ?? 0;
  if (!x || first === 0 || x.sufficiency?.level === "minimal") return null;
  const pct = Math.round((x.repeat.all.rate ?? 0) * 100);
  const median = x.curve?.all?.medianReturnDay;
  const addOn = x.plays.accessoryGap;
  const parts = [];
  if (lang === "de") {
    parts.push(
      `Von ${fmtInt(first, lang)} Erstkäufern kamen ${pct} % wieder` +
        (finiteNonNeg(median) ? `, die Hälfte davon innerhalb von ${Math.round(median)} Tagen.` : ".")
    );
    parts.push(
      `${fmtInt(addOn.customers, lang)} Kunden sind heute im Zubehör-Fenster; ${fmtInt(addOn.mailable, lang)} davon dürfen angeschrieben werden.`
    );
  } else {
    parts.push(
      `Of your ${fmtInt(first, lang)} first-time buyers, ${pct} % came back` +
        (finiteNonNeg(median) ? `, half of them within ${Math.round(median)} days.` : ".")
    );
    parts.push(
      `${fmtInt(addOn.customers, lang)} customers are in the add-on window today; ${fmtInt(addOn.mailable, lang)} of them may be mailed.`
    );
  }
  return parts.join(" ");
}
