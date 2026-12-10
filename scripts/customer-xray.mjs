#!/usr/bin/env node
// Customer X-ray over the reference shop's own ledger — the proof run of the
// free analysis planned for the product (src/lib/customer-xray.mjs; spec: the
// Claude Doc „Customer X-ray: free tool spec“, 10.12.2026).
//
// It compares the generalised X-ray (per-shop tiers, censored curve, add-on
// rule, measured stage bounds) with the hand-made numbers of
// docs/REPURCHASE_ANALYSIS.md and docs/CAMPAIGNS.md (88 / 81 / 68 days,
// 38.6 % accessory rate from €150 in days 7–30).
//
// READ-ONLY: SELECTs on customers (consent columns only) and customer_orders.
// Nothing is written to the database or to Shopify.
//
// PRIVACY: customer ids are used in memory to group orders; no name, e-mail or
// address is read. The printed report and the optional --json file contain
// AGGREGATES ONLY.
//
// Run:  npm run analyze:xray
//       npm run analyze:xray -- --tiers 150,1500 --json xray.json
//
// Flags (value after a space; an invalid value stops the script):
//   --tiers <a,b>          tier cut points in € instead of the derived p40/p80
//                          (150,1500 reproduces the reference shop's tiers)
//   --allow-single-opt-in  count single opt-in as mailable (default: confirmed only)
//   --now <YYYY-MM-DD>     reference day (default: today)
//   --currency <ISO>       main currency (default EUR)
//   --catalog <path>       catalog JSON (default src/data/product-catalog.json)
//   --json <path>          also write the snapshot as JSON

import process from "node:process";
import { readFileSync, writeFileSync } from "node:fs";
import { neon, neonConfig } from "@neondatabase/serverless";
import { buildCustomerXray, xrayHeadline, STAGE_KEYS, TIER_KEYS } from "../src/lib/customer-xray.mjs";

// ── CLI ──────────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
function fail(msg) {
  console.error(`FEHLER: ${msg}`);
  process.exit(1);
}
function flag(name) {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return null;
  const v = args[i + 1];
  if (!v || v.startsWith("--")) fail(`--${name} erwartet einen Wert.`);
  return v;
}
const known = new Set(["--tiers", "--allow-single-opt-in", "--now", "--currency", "--catalog", "--json"]);
for (const a of args) if (a.startsWith("--") && !known.has(a)) fail(`unbekannte Option ${a}`);

let tierCuts = null;
const tiersRaw = flag("tiers");
if (tiersRaw !== null) {
  const parts = tiersRaw.split(",").map(Number);
  if (parts.length !== 2 || !parts.every((n) => Number.isFinite(n) && n > 0) || parts[1] <= parts[0]) {
    fail(`--tiers erwartet zwei aufsteigende Beträge, z. B. 150,1500 (bekommen: "${tiersRaw}").`);
  }
  tierCuts = parts;
}
const nowRaw = flag("now");
const now = nowRaw ? new Date(`${nowRaw}T00:00:00Z`) : new Date();
if (Number.isNaN(now.getTime())) fail(`--now erwartet YYYY-MM-DD (bekommen: "${nowRaw}").`);
const currency = (flag("currency") ?? "EUR").toUpperCase();
const catalogPath = flag("catalog") ?? new URL("../src/data/product-catalog.json", import.meta.url);
const jsonPath = flag("json");
const allowSingleOptIn = args.includes("--allow-single-opt-in");

if (process.env.NEON_FETCH_ENDPOINT) neonConfig.fetchEndpoint = process.env.NEON_FETCH_ENDPOINT;
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!url) fail("DATABASE_URL fehlt (.env).");
const sql = neon(url);

// ── read ─────────────────────────────────────────────────────────────────────
const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
const products = catalog.map((p) => ({
  key: p.id,
  category: p.category ?? null,
  price: typeof p.price === "number" ? p.price : Number(p.priceMin) || null,
  complements: Array.isArray(p.compatibleWith) ? p.compatibleWith : [],
}));
const categoryOf = new Map(products.map((p) => [p.key, p.category]));

const customerRows = await sql`
  SELECT id, email_consent_state, email_consent_level FROM customers
`;
const orderRows = await sql`
  SELECT customer_id, shopify_order_id, processed_at, financial_status, cancelled_at, currency, line_items
    FROM customer_orders
   ORDER BY processed_at ASC
`;

const byId = new Map();
for (const r of customerRows) {
  byId.set(Number(r.id), {
    key: String(r.id),
    consent: { state: r.email_consent_state, level: r.email_consent_level },
    orders: [],
  });
}
let guestOrders = 0;
for (const r of orderRows) {
  const c = r.customer_id === null ? null : byId.get(Number(r.customer_id));
  if (!c) {
    guestOrders += 1;
    continue;
  }
  c.orders.push({
    id: String(r.shopify_order_id),
    createdAt: new Date(r.processed_at).toISOString(),
    cancelledAt: r.cancelled_at ? new Date(r.cancelled_at).toISOString() : null,
    financialStatus: r.financial_status ?? null,
    currency: r.currency ?? null,
    lineItems: (Array.isArray(r.line_items) ? r.line_items : []).map((li) => {
      const price = li?.unitPrice === null || li?.unitPrice === undefined ? null : Number(li.unitPrice);
      return {
        productKey: li?.handle ?? null,
        category: li?.handle ? (categoryOf.get(li.handle) ?? null) : null,
        quantity: Number(li?.quantity) || 1,
        unitPrice: Number.isFinite(price) ? price : null,
      };
    }),
  });
}

const x = buildCustomerXray({
  customers: [...byId.values()],
  products,
  guestOrders,
  currency,
  now,
  options: { tierCuts, allowSingleOptIn },
});

// ── print ────────────────────────────────────────────────────────────────────
const int = (n) => (n === null || n === undefined ? "–" : Math.round(n).toLocaleString("de-DE"));
const pct = (r) => (r === null || r === undefined ? "–" : `${(r * 100).toLocaleString("de-DE", { maximumFractionDigits: 1 })} %`);
const eur = (n) => (n === null || n === undefined ? "–" : `${Math.round(n).toLocaleString("de-DE")} €`);
const thin = (readable) => (readable ? "" : "  (zu wenig Fälle)");
const tierLabel = (k) => {
  const cuts = x.tiers.cuts;
  if (!cuts) return "alle";
  return { low: `unter ${cuts[0]} €`, mid: `${cuts[0]}–${cuts[1] - 1} €`, high: `ab ${cuts[1]} €` }[k];
};

const b = x.basis;
console.log("\nKUNDEN-RÖNTGEN (Customer X-ray) — Referenz-Shop");
console.log(`Stand ${now.toISOString().slice(0, 10)} · Version ${x.version} · ${currency}\n`);
console.log(xrayHeadline(x, "de") ?? "(zu wenig Daten für eine Kopfzeile)");

console.log("\n1 · Datengrundlage");
console.log(`  Kunden ${int(b.customers)}, davon mit Kauf ${int(b.customersWithOrder)}`);
console.log(`  Bestellungen gelesen ${int(b.ordersRead)}, verwendet ${int(b.ordersUsed)}, nicht abgeschlossen ${int(b.ordersNotCompleted)}, andere Währung ${int(b.ordersOtherCurrency)}, ohne Kundenzuordnung ${int(b.guestOrders)}`);
console.log(`  Kaufgelegenheiten ${int(b.occasions)} (Abstand < ${b.occasionGapDays} Tage = eine)`);
console.log(`  Zeitraum ${b.firstOrderAt?.slice(0, 10) ?? "–"} bis ${b.lastOrderAt?.slice(0, 10) ?? "–"} · Aussagekraft: ${x.sufficiency.level} (${x.sufficiency.monthsOfHistory} Monate)`);
console.log(`  Wertstufen: ${x.tiers.cuts ? `${x.tiers.cuts[0]} € / ${x.tiers.cuts[1]} €${tierCuts ? " (vorgegeben)" : " (aus p40/p80)"}` : "eine Stufe"} · Median-Ankerartikel ${eur(x.tiers.medianAnchor)}`);

console.log("\n2 · Wiederkaufsrate nach Wertstufe des ersten Kaufs");
for (const k of TIER_KEYS) {
  const r = x.repeat.tiers[k];
  console.log(`  ${tierLabel(k).padEnd(16)} ${int(r.repeaters)} / ${int(r.customers)} = ${pct(r.rate)}${thin(r.readable)}`);
}
console.log(`  ${"alle".padEnd(16)} ${int(x.repeat.all.repeaters)} / ${int(x.repeat.all.customers)} = ${pct(x.repeat.all.rate)}`);

console.log("\n3 · Wiederkaufskurve (zensiert) — Anteil zurückgekehrt bis Tag …");
console.log(`  ${"".padEnd(16)} ${[30, 60, 90, 180, 365].map((d) => `T${d}`.padStart(8)).join("")}   Median Rückkehr · Abstand Median / p75`);
for (const k of [...TIER_KEYS, "all"]) {
  const c = k === "all" ? x.curve.all : x.curve.tiers[k];
  const iv = k === "all" ? x.intervals.all : x.intervals.tiers[k];
  console.log(
    `  ${(k === "all" ? "alle" : tierLabel(k)).padEnd(16)} ${[30, 60, 90, 180, 365].map((d) => pct(c.at[d]).padStart(8)).join("")}   ${int(c.medianReturnDay)} T · ${int(iv.median)} / ${int(iv.p75)} T${thin(c.readable)}`
  );
}
console.log(`  Median-Wert eines Wiederkaufs: ${eur(x.intervals.medianRepeatOccasionValue)}`);

console.log(`\n4 · Was Wiederkäufer ergänzen — Regel: ${x.addOn.rule}`);
for (const w of x.addOn.windows) {
  const label = w.maxDays === null ? `ab Tag ${w.minDays}` : `Tag ${w.minDays}–${w.maxDays}`;
  console.log(`  ${label.padEnd(14)} ${int(w.hits)} / ${int(w.transitions)} = ${pct(w.rate)} · Zufall ${pct(w.expectedRate)} · Lift ${w.lift === null ? "–" : w.lift.toLocaleString("de-DE", { maximumFractionDigits: 1 })}×${thin(w.readable)}`);
}

console.log("\n5 · Lebenszyklus heute (Grenzen in Tagen seit dem letzten Kauf)");
const bd = x.stages.bounds;
console.log(`  Grenzen: frisch < ${bd.just_bought}, Zubehör < ${bd.add_on}, Zweitkauf < ${bd.second_purchase}, gefährdet < ${bd.at_risk}, danach ruhend`);
for (const k of STAGE_KEYS) {
  const s = x.stages.stages[k];
  console.log(`  ${k.padEnd(16)} ${int(s.customers).padStart(8)} · anschreibbar ${int(s.mailable)}`);
}

console.log("\n6 · Wertvolle Kunden, die still geworden sind");
const q = x.quiet;
console.log(`  ${int(q.count)} von ${int(q.valuableCustomers)} Kunden der obersten Stufe · anschreibbar ${int(q.mailable)}`);
console.log(`  Umsatz in ihrem letzten aktiven Jahr ${eur(q.spendLastActiveYear)} · Median ${int(q.medianDaysSinceLast)} Tage seit dem letzten Kauf`);

console.log("\n7 · Wer angeschrieben werden darf");
const cm = x.consent;
console.log(`  Double-Opt-in ${int(cm.counts.confirmed)} (${pct(cm.shares.confirmed)}) · Single-Opt-in ${int(cm.counts.single)} (${pct(cm.shares.single)}) · unbekannt ${int(cm.counts.unknown)} (${pct(cm.shares.unknown)}) · ohne Einwilligung ${int(cm.counts.not_subscribed)} (${pct(cm.shares.not_subscribed)})`);

console.log("\nUrteil");
const v = x.verdict;
console.log(`  ${v.fit ? `passt — Plan ${v.plan}` : `passt noch nicht (${v.reasons.join(", ")})`}${v.warnings.length ? ` · Warnung: ${v.warnings.join(", ")}` : ""}`);
console.log(`  Grow trägt sich ab ${int(x.payback.extraPurchasesPerMonth)} zusätzlichen Wiederkäufen im Monat (je ${eur(x.payback.medianRepeatPurchase)}, Ziel ${eur(x.payback.revenue)})`);
console.log(`  Reichweite: Zubehör ${int(x.plays.accessoryGap.mailable)} · Zweitkauf ${int(x.plays.secondPurchase.mailable)} · still ${int(x.plays.quietValuable.mailable)} · Bestätigung erneuern ${int(x.plays.reconfirm.customers)}`);

if (jsonPath) {
  writeFileSync(jsonPath, `${JSON.stringify(x, null, 2)}\n`);
  console.log(`\nSnapshot geschrieben: ${jsonPath}`);
}
