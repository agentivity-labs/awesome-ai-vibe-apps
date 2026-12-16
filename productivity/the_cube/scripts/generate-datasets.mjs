#!/usr/bin/env node
// Generates theCube's sample data under /data: a fictitious subscription company, with invented companies and people.
// Seeded, so it gives the same files every time. The data is deliberately a little messy, as real data is: some ticket emails
// match no customer, and campaign spend names companies only as text. Load the files in the team's tables (see the README).
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');
mkdirSync(DATA_DIR, { recursive: true });

function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20261215);
const randInt = (min, max) => Math.floor(rng() * (max - min + 1)) + min;
const randFloat = (min, max, d = 1) => Number((rng() * (max - min) + min).toFixed(d));
const pick = (arr) => arr[randInt(0, arr.length - 1)];
const weightedPick = (pairs) => {
  const total = pairs.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [v, w] of pairs) {
    if (r < w) return v;
    r -= w;
  }
  return pairs[pairs.length - 1][0];
};

const SEGMENTS = ['Enterprise', 'Standard', 'Self-serve', 'New customers'];
const REGIONS = ['North America', 'EMEA', 'APAC', 'LATAM', 'UK & Ireland'];
const FIRST_NAMES = ['Alex', 'Jordan', 'Sam', 'Taylor', 'Morgan', 'Casey', 'Riley', 'Jamie', 'Drew', 'Avery', 'Quinn', 'Reese', 'Harper', 'Elliot', 'Rowan'];
const LAST_NAMES = ['Harper', 'Lowell', 'Bennett', 'Carver', 'Whitfield', 'Sinclair', 'Hargrove', 'Pemberton', 'Ashworth', 'Castellan', 'Doherty', 'Fenwick'];
const COMPANY_PREFIX = ['Northwind', 'Bluepeak', 'Aurora', 'Fernwood', 'Meridian', 'Solace', 'Cobalt', 'Driftwood', 'Hartley', 'Ridgeline', 'Palefire', 'Westbrook', 'Amberlight', 'Kestrel', 'Thornbury', 'Hollowgate'];
const COMPANY_SUFFIX = ['Retail', 'Logistics', 'Health Group', 'Studio', 'Partners', 'Robotics', 'Freight', 'Media', '& Co', 'Energy', 'Labs', 'Analytics'];

function csvEscape(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function toCsv(rows, columns) {
  const header = columns.join(',');
  const body = rows.map((r) => columns.map((c) => csvEscape(r[c])).join(',')).join('\n');
  return header + '\n' + body + '\n';
}
function isoDate(d) {
  return d.toISOString().slice(0, 10);
}
function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

// ---------------- customers.csv (CRM, ~900 rows, stable account_id key) ----------------
const TODAY = new Date('2026-12-15');
const HISTORY_START = addDays(TODAY, -210); // ~7 months of history

const customers = [];
const N_CUSTOMERS = 900;
for (let i = 1; i <= N_CUSTOMERS; i++) {
  const accountId = `ACC-${String(i).padStart(5, '0')}`;
  const company = `${pick(COMPANY_PREFIX)} ${pick(COMPANY_SUFFIX)}`;
  const segment = weightedPick([['Enterprise', 18], ['Standard', 38], ['Self-serve', 32], ['New customers', 12]]);
  const region = pick(REGIONS);
  const signupDaysAgo = randInt(30, 900);
  const signupDate = addDays(TODAY, -signupDaysAgo);
  const baseMrr = segment === 'Enterprise' ? randInt(1800, 9800) : segment === 'Standard' ? randInt(400, 2200) : segment === 'Self-serve' ? randInt(80, 450) : randInt(60, 300);
  // Slightly higher baseline churn for newer / self-serve accounts, and EMEA running a bit hot this period.
  let churnP = segment === 'New customers' ? 0.16 : segment === 'Self-serve' ? 0.1 : segment === 'Standard' ? 0.07 : 0.035;
  if (region === 'EMEA') churnP += 0.035;
  const churned = rng() < churnP && signupDaysAgo > 5;
  const churnDaysAgo = churned ? randInt(1, Math.min(200, signupDaysAgo - 1)) : null;
  const status = churned ? 'churned' : 'active';
  const contactFirst = pick(FIRST_NAMES);
  const contactLast = pick(LAST_NAMES);
  const domain = company.toLowerCase().replace(/[^a-z0-9]+/g, '') + '.com';
  const email = `${contactFirst.toLowerCase()}.${contactLast.toLowerCase()}@${domain}`;
  customers.push({
    account_id: accountId,
    company_name: company,
    segment,
    region,
    signup_date: isoDate(signupDate),
    status,
    churn_date: churned ? isoDate(addDays(TODAY, -churnDaysAgo)) : '',
    mrr_eur: baseMrr,
    contact_name: `${contactFirst} ${contactLast}`,
    contact_email: email,
  });
}
writeFileSync(join(DATA_DIR, 'customers.csv'), toCsv(customers, ['account_id', 'company_name', 'segment', 'region', 'signup_date', 'status', 'churn_date', 'mrr_eur', 'contact_name', 'contact_email']));

// ---------------- subscriptions.csv (billing/revenue, ~5400 rows, keyed by account_id — stable/verified) ----------------
const subscriptions = [];
const MONTHS = 7;
for (const c of customers) {
  for (let m = MONTHS - 1; m >= 0; m--) {
    const monthDate = addDays(TODAY, -m * 30);
    const monthLabel = monthDate.toISOString().slice(0, 7);
    if (c.status === 'churned' && c.churn_date && monthDate > new Date(c.churn_date)) continue;
    const growth = 1 + (MONTHS - 1 - m) * randFloat(-0.01, 0.04, 3);
    const mrr = Math.max(0, Math.round(c.mrr_eur * growth));
    subscriptions.push({ account_id: c.account_id, month: monthLabel, mrr_eur: mrr });
  }
}
writeFileSync(join(DATA_DIR, 'subscriptions.csv'), toCsv(subscriptions, ['account_id', 'month', 'mrr_eur']));

// ---------------- tickets.csv (support, ~6000 rows, joined by customer_email — realistic, not 100% clean) ----------------
const CATEGORIES = ['Payment issues', 'Login failures', 'Refund requests', 'Shipping delays', 'Billing questions'];
const tickets = [];
let ticketSeq = 1;
const ANOMALY_START = addDays(TODAY, -3); // inject a real, detectable spike in the last 3 days

for (let day = 0; day < 210; day++) {
  const date = addDays(HISTORY_START, day);
  const isAnomalyDay = date >= ANOMALY_START;
  const baseCount = randInt(18, 32);
  const count = isAnomalyDay ? Math.round(baseCount * randFloat(2.6, 3.6, 1)) : baseCount;
  for (let i = 0; i < count; i++) {
    const cust = pick(customers);
    // ~4% of tickets reference an email typo / unmatched address, modeling real-world join noise.
    const emailOk = rng() > 0.04;
    const email = emailOk ? cust.contact_email : cust.contact_email.replace('@', '@x-') ;
    let category = pick(CATEGORIES);
    if (isAnomalyDay && rng() < 0.72) category = 'Payment issues';
    const resolvedAfterHours = randInt(1, 120);
    const resolved = rng() > 0.08;
    tickets.push({
      ticket_id: `TCK-${String(ticketSeq++).padStart(6, '0')}`,
      customer_email: email,
      category,
      opened_at: isoDate(date),
      resolved_at: resolved ? isoDate(addDays(date, Math.ceil(resolvedAfterHours / 24))) : '',
      sla_breached: resolvedAfterHours > 48 ? 'true' : 'false',
    });
  }
}
writeFileSync(join(DATA_DIR, 'tickets.csv'), toCsv(tickets, ['ticket_id', 'customer_email', 'category', 'opened_at', 'resolved_at', 'sla_breached']));

// ---------------- marketing_budget.csv (messy spreadsheet export, ~350 rows, fuzzy account-name text join only) ----------------
const CAMPAIGNS = ['Paid social', 'Search', 'Email', 'Referral', 'Display'];
function fuzz(name) {
  const r = rng();
  if (r < 0.15) return name.replace(/&/g, 'and');
  if (r < 0.3) return name + ' Inc.';
  if (r < 0.4) return name.toUpperCase();
  if (r < 0.48) return name.slice(0, Math.max(4, name.length - 2));
  return name;
}
const marketing = [];
for (let i = 0; i < 350; i++) {
  const cust = pick(customers);
  const campaign = pick(CAMPAIGNS);
  const spend = randInt(150, 4200);
  const daysAgo = randInt(0, 200);
  marketing.push({
    campaign,
    account_name_text: fuzz(cust.company_name),
    spend_eur: spend,
    date: isoDate(addDays(TODAY, -daysAgo)),
  });
}
writeFileSync(join(DATA_DIR, 'marketing_budget.csv'), toCsv(marketing, ['campaign', 'account_name_text', 'spend_eur', 'date']));

console.log(`Generated:
  customers.csv        ${customers.length} rows
  subscriptions.csv    ${subscriptions.length} rows
  tickets.csv          ${tickets.length} rows (anomaly injected in last 3 days, mostly "Payment issues")
  marketing_budget.csv ${marketing.length} rows (fuzzy-matched account names, no stable key)
`);
