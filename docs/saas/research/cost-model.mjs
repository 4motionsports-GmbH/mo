// Cost model for the EU stack (Mistral through its EU endpoint, Hetzner). Run: node cost-model.mjs
// A calculator behind 22-billing.md and the business plan's chapter 8, not part of the product.
// Every input is an assumption or a list price collected on 15 December 2026 (see eu-ai-providers.md,
// hetzner-hosting.md, eu-email-delivery.md). Replace the usage assumptions with measured values from
// the first pilots; replace prices when a brief is re-checked.

const USD_TO_EUR = 1 / 1.0855; // ECB reference rate of 10 Dec 2026
const EU_ENDPOINT = 1.1; // surcharge of the EU regional endpoint on list prices

// USD per million tokens, list price. Cached input is billed at 10 % of input; no cache-write fee found.
const MODELS = {
  large: { in: 0.70, cached: 0.07, out: 2.10 }, // advisor, writer, analyst
  small: { in: 0.15, cached: 0.015, out: 0.60 }, // helper tasks
};

// Usage assumptions per advisor conversation (planning values from the proof of concept's logs).
const CONV = {
  turns: 4, // shopper messages
  callsPerTurn: 1.8, // model calls per turn (tool rounds)
  prefix: 18_000, // platform core + vertical pack + Brain + tools, in tokens
  newPerCall: 1_200, // new input per call (message, tool results)
  visibleOutPerCall: 450,
};

const eur = (usd) => usd * USD_TO_EUR * EU_ENDPOINT;
const round = (x, d = 3) => Number(x.toFixed(d));

/**
 * Cost of one conversation in EUR.
 * cache: 'none' | 'turn' (only inside a turn) | 'conversation' (cold first call) | 'warm' (shop prefix cached)
 * reasoning: reasoning tokens per call, billed as output.
 */
function conversationCost(model, cache, reasoning, c = CONV) {
  const calls = Math.round(c.turns * c.callsPerTurn);
  const firstCallOfTurn = new Set(Array.from({ length: c.turns }, (_, t) => Math.round(t * c.callsPerTurn)));
  let usd = 0;
  let history = 0;
  for (let i = 0; i < calls; i++) {
    const seenBefore = c.prefix + history; // tokens an earlier call has already sent
    let cachedTokens = 0;
    if (cache === 'warm') cachedTokens = seenBefore;
    else if (cache === 'conversation') cachedTokens = i === 0 ? 0 : seenBefore;
    else if (cache === 'turn') cachedTokens = firstCallOfTurn.has(i) ? 0 : seenBefore;
    const fresh = seenBefore - cachedTokens + c.newPerCall;
    const out = c.visibleOutPerCall + reasoning;
    usd += (cachedTokens * model.cached + fresh * model.in + out * model.out) / 1e6;
    history += c.newPerCall + c.visibleOutPerCall;
  }
  return eur(usd);
}

const call = (model, { input, cached = 0, out }) => eur((cached * model.cached + (input - cached) * model.in + out * model.out) / 1e6);

console.log('--- one advisor conversation, EUR (4 turns, 7 calls, 18k prefix)');
for (const cache of ['none', 'turn', 'conversation', 'warm']) {
  const row = [100, 300, 1250].map((r) => round(conversationCost(MODELS.large, cache, r)));
  console.log(`large  cache=${cache.padEnd(12)} reasoning 100/300/1250 per call: ${row.join(' / ')}`);
}
for (const cache of ['none', 'warm']) console.log(`small  cache=${cache.padEnd(12)} no reasoning: ${round(conversationCost(MODELS.small, cache, 0), 4)}`);
console.log('long consultation (8 turns) large, cache=conversation, reasoning 300:', round(conversationCost(MODELS.large, 'conversation', 300, { ...CONV, turns: 8 })));

// Other AI work
const mailDraft = call(MODELS.large, { input: 6_000, cached: 3_000, out: 700 + 400 }); // brief + brand part, prose + reasoning
const mailChecks = call(MODELS.small, { input: 3_000, out: 200 });
const mail = mailDraft * 1.4 + mailChecks; // 1.4 = regenerations
const profileFull = call(MODELS.large, { input: 10_000, cached: 2_000, out: 1_200 + 500 });
const profilePurchase = call(MODELS.small, { input: 2_500, out: 400 });
const analysis = call(MODELS.small, { input: 3_000, out: 250 });
const catalogDoc = call(MODELS.small, { input: 2_500, out: 400 });
const report = call(MODELS.large, { input: 60_000, out: 12_000 + 8_000 });
const rehearsal = 10 * conversationCost(MODELS.large, 'conversation', 300) + 10 * conversationCost(MODELS.small, 'none', 0); // advisor + simulated shopper
console.log('--- other AI work, EUR');
console.log('mail draft', round(mailDraft, 4), '| per approved mail incl. 1.4 drafts and checks', round(mail, 4));
console.log('full customer profile', round(profileFull, 4), '| purchase profile (small)', round(profilePurchase, 5));
console.log('conversation analysis', round(analysis, 5), '| catalog document', round(catalogDoc, 5), '=> 1,000 products', round(1000 * catalogDoc, 2));
console.log('monthly report', round(report, 3), '| rehearsal of 10 conversations', round(rehearsal, 2));
console.log('first import, 20,000 purchase profiles', round(20_000 * profilePurchase, 2), '| 100,000', round(100_000 * profilePurchase, 2));

// Infrastructure per shop and month, EUR: production topologies S, M, L of 40-infrastructure.md 4.17
// (17 Dec 2026; the research brief's 137 / 315 / 700 had no monitoring node). Staging and CI are fixed cost.
const PRODUCTION = { pilots: 172, at50: 343, at500: 775 };
const STAGING_CI = { pilots: 82, at50: 82, at500: 116 };
const INFRA = { pilots: PRODUCTION.pilots / 2, at50: PRODUCTION.at50 / 50, at500: PRODUCTION.at500 / 500 };
const MAIL_SEND = 0.0015; // EUR per sent mail: EUR 15 for 10,000 mails at the marketing provider (eu-email-delivery.md, 16 Dec 2026)
const SHOPIFY_FEE = 0.029; // processing fee on every charge; revenue share is 0 % up to USD 1M lifetime

const PLANS = [
  { name: 'Start', price: 149, conversations: 300, mails: 100, fullProfilesPerDay: 5, report: 0 },
  { name: 'Grow', price: 449, conversations: 1_000, mails: 400, fullProfilesPerDay: 15, report: 1 },
  { name: 'Scale', price: 990, conversations: 3_000, mails: 1_500, fullProfilesPerDay: 40, report: 1 },
];

function costOfGoods(plan, perConversation, utilisation, infra) {
  const ai =
    plan.conversations * utilisation * (perConversation + analysis) +
    plan.mails * utilisation * mail +
    plan.fullProfilesPerDay * 30 * profileFull +
    plan.report * report;
  const sending = plan.mails * utilisation * MAIL_SEND;
  const fee = plan.price * SHOPIFY_FEE;
  return ai + sending + infra + fee;
}

console.log('--- cost of goods per plan and month, EUR (allowance fully used unless stated)');
for (const [label, infra] of [['50 shops', INFRA.at50], ['500 shops', INFRA.at500]]) {
  for (const [perConversation, utilisation] of [[0.04, 1], [0.06, 1], [0.09, 1], [0.13, 1], [0.06, 0.6]]) {
    const row = PLANS.map((p) => {
      const c = costOfGoods(p, perConversation, utilisation, infra);
      return `${p.name} ${round(c, 0)} (${round((1 - c / p.price) * 100, 0)} %)`;
    });
    console.log(`${label}, EUR ${perConversation}/conversation, utilisation ${utilisation * 100} %: ${row.join(' | ')}`);
  }
}

// Top-ups
const topUpPrice = 40 / 250; // EUR per extra conversation
for (const c of [0.04, 0.09, 0.13]) console.log(`conversation top-up at EUR ${topUpPrice}: margin at cost ${c} = ${round((1 - (c + topUpPrice * SHOPIFY_FEE) / topUpPrice) * 100, 0)} %`);

// Fixed cost before the first paying shop (per month)
const FIXED = (k) => PRODUCTION[k] + STAGING_CI[k];
console.log('--- fixed platform cost incl. staging and CI, EUR per month: pilots', FIXED('pilots'), '| 50 shops', FIXED('at50'), '| 500 shops', FIXED('at500'));
console.log('break-even shops on the Start plan at 50-shop topology:', Math.ceil(FIXED('at50') / (149 - (costOfGoods(PLANS[0], 0.06, 0.6, 0) ))));
