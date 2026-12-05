// Unit-economics model behind docs/SAAS_PLAN.md (chapters 7.9 and 8, Appendix B). Run: node unit.mjs
// Every input is an assumption, to be replaced by the reference shop's recorded usage (decision D9).
// A record of 5 December 2026; not maintained and not part of the application.
const FX = 0.92; // USD -> EUR (the repo's own USD_EUR_RATE default)
const P = { // USD per million tokens
  sonnet: { in: 2, out: 10, read: 0.10, write: 2.5 },
  haiku55: { in: 0.10, out: 0.50, read: 0.01, write: 0.125 },
  opus: { in: 4, out: 20, read: 0.20, write: 5 },
};
const usd = (tok, perM) => tok * perM / 1e6;
function callCost(m, { read, write, fresh = 0, out }) {
  return usd(read, m.read) + usd(write, m.write) + usd(fresh, m.in) + usd(out, m.out);
}
// chat: prefix tokens cached, history grows
function conversation(m, { turns, callsPerTurn = 1.8, prefix = 18000, newPerCall = 1200, outPerCall = 450, coldPrefix = 0 }) {
  let cost = usd(coldPrefix, m.write); let hist = 0;
  const calls = Math.round(turns * callsPerTurn);
  for (let i = 0; i < calls; i++) { cost += callCost(m, { read: prefix + hist, write: newPerCall, out: outPerCall }); hist += newPerCall + outPerCall; }
  return cost;
}
const r = (x, d = 3) => Number(x.toFixed(d));
const scen = {
  'avg conversation (4 turns), warm cache': conversation(P.sonnet, { turns: 4 }),
  'avg conversation (4 turns), cold tenant prefix 10k': conversation(P.sonnet, { turns: 4, coldPrefix: 10000 }),
  'avg conversation (4 turns), cold full prefix 18k': conversation(P.sonnet, { turns: 4, coldPrefix: 18000 }),
  'long consultation (8 turns), warm': conversation(P.sonnet, { turns: 8 }),
  'long consultation (8 turns), cold 18k, heavy output 800': conversation(P.sonnet, { turns: 8, coldPrefix: 18000, outPerCall: 800 }),
  'short FAQ (2 turns) on haiku55, warm': conversation(P.haiku55, { turns: 2 }),
  'avg conversation on haiku55': conversation(P.haiku55, { turns: 4 }),
};
console.log('--- chat, USD / EUR');
for (const [k, v] of Object.entries(scen)) console.log(k.padEnd(60), r(v), r(v * FX));
// personal mail draft (writer = sonnet): 6k in (3k cacheable brand part), 700 out incl. thinking
const mail = callCost(P.sonnet, { read: 3000, write: 0, fresh: 3000, out: 700 });
const mailBatch = mail * 0.5;
console.log('--- mail draft', r(mail), 'EUR', r(mail * FX), 'batch', r(mailBatch * FX), 'with 1.4 regenerations', r(mail * 1.4 * FX));
// profiles
const kauf55 = callCost(P.haiku55, { read: 0, write: 0, fresh: 2500, out: 400 });
const voll = callCost(P.sonnet, { read: 2000, write: 0, fresh: 8000, out: 1200 });
console.log('--- purchase profile haiku55', r(kauf55, 5), 'full profile sonnet', r(voll), 'batch', r(voll / 2));
console.log('backfill 20k purchase profiles haiku55 EUR', r(20000 * kauf55 * FX, 1), ' / 100k', r(100000 * kauf55 * FX, 1));
// analysis per conversation haiku55: 3000 in 250 out
const ana = callCost(P.haiku55, { read: 0, write: 0, fresh: 3000, out: 250 });
console.log('--- conversation analysis haiku55', r(ana, 5));
// catalog docs: 1000 products x (2500 in, 400 out) haiku55
console.log('--- catalog docs per 1000 products EUR', r(1000 * callCost(P.haiku55, { read: 0, write: 0, fresh: 2500, out: 400 }) * FX, 2));
// strategist monthly report: opus 60k in, 12k out
console.log('--- monthly report opus EUR', r(callCost(P.opus, { read: 0, write: 0, fresh: 60000, out: 12000 }) * FX, 2));

// cost of goods per plan
const tiers = [
  { name: 'Start', price: 149, conv: 300, mails: 100, profilesNightly: 5, sends: 1500, infra: 8, report: 0 },
  { name: 'Grow', price: 449, conv: 1000, mails: 400, profilesNightly: 15, sends: 12000, infra: 15, report: 1 },
  { name: 'Scale', price: 990, conv: 3000, mails: 1500, profilesNightly: 40, sends: 50000, infra: 40, report: 1 },
];
for (const costPerConv of [0.10, 0.06]) {
  for (const util of [1, 0.6]) {
    console.log(`--- COGS at EUR ${costPerConv}/conversation, utilisation ${util * 100}%`);
    for (const t of tiers) {
      const chat = t.conv * util * costPerConv;
      const mails = t.mails * util * 0.03;
      const prof = t.profilesNightly * 30 * 0.02 + t.conv * util * 0.001;
      const send = t.sends * util * 0.001;
      const report = t.report * 1.0;
      const cogs = chat + mails + prof + send + t.infra + report;
      console.log(t.name.padEnd(6), 'chat', r(chat, 0), 'mails', r(mails, 0), 'profiles', r(prof, 0), 'send', r(send, 0), 'infra', t.infra, '=> COGS', r(cogs, 0), 'GM', r((1 - cogs / t.price) * 100, 0) + '%');
    }
  }
}
// scenarios month 36
const sc = [ ['conservative', 60, 300], ['base', 180, 450], ['ambitious', 450, 600] ];
for (const [n, c, arpa] of sc) {
  const mrr = c * arpa, arr = mrr * 12;
  console.log(n.padEnd(13), 'customers', c, 'ARPA', arpa, 'MRR', mrr, 'ARR', arr, 'gross profit @70%', Math.round(arr * 0.7));
}
// customers needed for EUR 1M ARR
for (const p of [149, 449, 990]) console.log('1M ARR at', p, '=>', Math.ceil(1e6 / (p * 12)));

// ===== Additions after the review of 5 December 2026 =====
console.log('\n=== additions (review of 5 Dec 2026) ===');
// (a) Today's cache behaviour: the system part is written again on the first call of every turn.
function conversationToday(m, { turns, callsPerTurn = 1.8, prefix = 18000, newPerCall = 1200, outPerCall = 450 }) {
  let cost = 0; let hist = 0;
  const calls = Math.round(turns * callsPerTurn);
  const firstCalls = new Set(Array.from({ length: turns }, (_, t) => Math.round(t * callsPerTurn)));
  for (let i = 0; i < calls; i++) {
    if (firstCalls.has(i)) cost += callCost(m, { read: 0, write: prefix + hist + newPerCall, out: outPerCall });
    else cost += callCost(m, { read: prefix + hist, write: newPerCall, out: outPerCall });
    hist += newPerCall + outPerCall;
  }
  return cost;
}
console.log('today (write per turn), 4 turns, prefix 13k EUR', r(conversationToday(P.sonnet, { turns: 4, prefix: 13000 }) * FX), ' prefix 18k EUR', r(conversationToday(P.sonnet, { turns: 4, prefix: 18000 }) * FX));
// (b) sensitivity of the new design (warm)
for (const [label, o] of [['4 turns', { turns: 4 }], ['6 turns', { turns: 6 }], ['8 turns', { turns: 8 }], ['4 turns, 900 out', { turns: 4, outPerCall: 900 }], ['4 turns, cold shop layer 10k', { turns: 4, coldPrefix: 10000 }], ['4 turns, all cold 18k', { turns: 4, coldPrefix: 18000 }]])
  console.log('new design', label.padEnd(30), 'EUR', r(conversation(P.sonnet, o) * FX));
// (c) margins by conversation cost and utilisation
function cogs(t, costPerConv, util, fullProfile = 0.02) {
  return t.conv * util * costPerConv + t.mails * util * 0.03 + t.profilesNightly * 30 * fullProfile + t.conv * util * 0.001 + t.sends * util * 0.001 + t.infra + t.report * 1.0;
}
for (const [c, u] of [[0.10, 1], [0.10, 0.6], [0.06, 1], [0.06, 0.6], [0.14, 1], [0.18, 1], [0.23, 1], [0.30, 1]])
  console.log(`margin at EUR ${c} util ${u * 100}%:`, tiers.map(t => `${t.name} COGS ${r(cogs(t, c, u), 0)} GM ${r((1 - cogs(t, c, u) / t.price) * 100, 0)}%`).join(' | '));
console.log('full profile at USD 0.10 (EUR 0.092), EUR 0.10/conv, full:', tiers.map(t => `${t.name} ${r((1 - cogs(t, 0.10, 1, 0.092) / t.price) * 100, 0)}%`).join(' | '));
// (d) Shopify: 2.9 % on everything; 15 % above USD 1M lifetime
const SH = 0.029, SHARE = 0.15;
for (const [n, c, arpa] of sc) {
  const arr = c * arpa * 12; const gp = arr * 0.7;
  console.log(n.padEnd(13), 'ARR', arr, 'GP70', Math.round(gp), 'after 2.9% only', Math.round(gp - arr * SH), 'after 15%+2.9%', Math.round(gp - arr * (SH + SHARE)));
}
// lifetime revenue by month 36 with linear growth between research milestones (m12, m24, m36)
const miles = { conservative: [[12, 8], [24, 25], [36, 60]], base: [[12, 20], [24, 70], [36, 180]], ambitious: [[12, 40], [24, 160], [36, 450]] };
const arpaOf = { conservative: 300, base: 450, ambitious: 600 };
for (const [n, ms] of Object.entries(miles)) {
  let life = 0, prevM = 0, prevC = 0, crossed = null; const yearRev = [0, 0, 0];
  for (const [m, c] of ms) { for (let k = prevM + 1; k <= m; k++) { const cust = prevC + (c - prevC) * (k - prevM) / (m - prevM); const rev = cust * arpaOf[n]; life += rev; yearRev[Math.floor((k - 1) / 12)] += rev; if (!crossed && life / FX >= 1e6) crossed = k; } prevM = m; prevC = c; }
  console.log(n.padEnd(13), 'lifetime revenue to month 36 EUR', Math.round(life), 'crosses USD 1M in month', crossed, 'revenue per year', yearRev.map(Math.round).join(' / '));
}
// (e) price mix
console.log('mix 50/35/12/3 with Enterprise 2000:', r(0.5 * 149 + 0.35 * 449 + 0.12 * 990 + 0.03 * 2000, 0), ' research bands 63/25/10/2:', r(0.63 * 149 + 0.25 * 449 + 0.10 * 990 + 0.02 * 2000, 0));
// (f) add-ons
const topUp = 40 / 250; console.log('conversation top-up EUR/conv', topUp, 'gross margin at 0.10', r((1 - 0.10 / topUp) * 100, 0) + '%', 'after Shopify 17.9%', r(((topUp * (1 - SH - SHARE)) - 0.10) / topUp * 100, 0) + '%');
const letterNow = 1.06, letter27 = 0.11 + 0.95 * 1.21; console.log('letter cost now', letterNow, '2027', r(letter27, 2), '+30% =>', r(letterNow * 1.3, 2), r(letter27 * 1.3, 2), 'margin after Shopify at +30%', r((1.3 * (1 - SH - SHARE) - 1) / 1.3 * 100, 0) + '%', 'break-even markup', r((1 / (1 - SH - SHARE) - 1) * 100, 1) + '%');
// (g) holdout power: total visitors needed, two-sided alpha 0.05, power 0.8
function needed(p1, lift, h) { const p2 = p1 * (1 + lift); const z = 1.959964 + 0.841621; return z * z * (p1 * (1 - p1) / h + p2 * (1 - p2) / (1 - h)) / ((p2 - p1) ** 2); }
for (const h of [0.05, 0.2, 0.5]) for (const lift of [0.05, 0.10, 0.20]) {
  const n = needed(0.02, lift, h);
  console.log(`holdout ${h * 100}% lift +${lift * 100}% (base 2.0%): visitors ${Math.round(n / 1000)}k; months at 20k/50k/150k visits: ${[20000, 50000, 150000].map(v => Math.round(n / v)).join(' / ')}`);
}
// outreach holdout: audience needed (10 % and 50 % holdout), order rate 3 % vs 4.5 % / 6 %.
// Only the mailed part of the audience, n * (1 - h), uses the plan's mail allowance (Start 100, Grow 400, Scale 1,500 a month).
for (const h of [0.1, 0.5]) for (const [a, b] of [[0.03, 0.045], [0.03, 0.06]]) {
  const n = needed(a, b / a - 1, h); const mailed = n * (1 - h);
  console.log(`outreach holdout ${h * 100}%: ${a * 100}% vs ${b * 100}% => audience ${Math.round(n)}, mailed ${Math.round(mailed)}; months at 100 / 400 / 1500 mails: ${[100, 400, 1500].map(v => Math.round(mailed / v)).join(' / ')}`);
}
// (h) what the merchant must get back: fee / gross margin 30 %
for (const [name, fee, bands] of [['Start', 149, [100e3, 500e3]], ['Grow', 449, [500e3, 3e6]], ['Scale', 990, [3e6, 15e6]]]) {
  const need = fee / 0.30; console.log(name, 'needs extra revenue/month EUR', Math.round(need), ' = share of revenue at band ends:', bands.map(b => r(need / (b / 12) * 100, 1) + '%').join(' .. '), ' orders at AOV 150/300/500:', [150, 300, 500].map(a => r(need / a, 1)).join(' / '));
}
// (i) Desk time
for (const [n, mails] of [['Start', 100], ['Grow', 400], ['Scale', 1500]]) console.log(n, 'approval minutes per working day at 30 s:', r(mails * 0.5 / 21, 0), ' at 144 s (200 a day):', r(mails * 2.4 / 21, 0));
// (j) year-3 acquisition
for (const [n, a, b] of [['conservative', 25, 60], ['base', 70, 180], ['ambitious', 160, 450]]) { const net = (b - a) / 12, avg = (a + b) / 2; console.log(n, 'net new/month year 3', r(net, 1), 'gross at 3-5% churn', r(net + avg * 0.03, 1), '-', r(net + avg * 0.05, 1)); }
