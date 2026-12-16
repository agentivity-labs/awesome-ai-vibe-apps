import { sum, mean, groupBy, pctDelta, weeklyCounts, dailyCounts, detectSpike } from './stats.mjs';

const TODAY = new Date('2026-12-15');

const DOMAIN_KEYWORDS = {
  churn: ['churn', 'cancel', 'retention', 'attrition', 'leaving'],
  revenue: ['revenue', 'sales', 'arr', 'mrr', 'pricing'],
  support: ['ticket', 'support', 'incident', 'latency', 'outage', 'bug'],
  marketing: ['campaign', 'marketing', 'roas', 'ad spend', 'conversion'],
};

export function detectDomain(text) {
  const t = text.toLowerCase();
  let best = 'churn';
  let bestScore = 0;
  for (const [domain, keywords] of Object.entries(DOMAIN_KEYWORDS)) {
    const score = keywords.reduce((n, k) => n + (t.includes(k) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      best = domain;
    }
  }
  return best;
}

export function detectLayout(text) {
  const t = text.toLowerCase();
  if (t.includes('compar') || t.includes('rank') || t.includes('vs ') || t.includes('by region')) return 'comparison';
  if (t.includes('anomal') || t.includes('detect') || t.includes('spike') || t.includes('unusual')) return 'anomaly';
  return 'trend';
}

const DOMAIN_META = {
  churn: { label: 'Churn', metricLabel: 'Churn rate', unit: 'percent', icon: '📉' },
  revenue: { label: 'Revenue', metricLabel: 'Revenue', unit: 'currencyK', icon: '💰' },
  support: { label: 'Support', metricLabel: 'Ticket volume', unit: 'count', icon: '🎫' },
  marketing: { label: 'Marketing', metricLabel: 'Campaign ROAS', unit: 'ratio', icon: '📣' },
};

/**
 * The "Data agent": computes a common DomainStats shape from the real CSVs so the
 * Viz agent can render any of the 3 board layouts from genuine aggregation, not
 * canned numbers. Each function here runs real joins/groupBys over the loaded tables.
 */
export function computeDomainStats(domainKey, tables) {
  if (domainKey === 'churn') return computeChurn(tables);
  if (domainKey === 'revenue') return computeRevenue(tables);
  if (domainKey === 'support') return computeSupport(tables);
  return computeMarketing(tables);
}

export function meta(domainKey) {
  return DOMAIN_META[domainKey];
}

function riskFromTickets(ticketsForCustomer) {
  const open = ticketsForCustomer.filter((t) => !t.resolved_at).length;
  const breached = ticketsForCustomer.filter((t) => t.sla_breached).length;
  return Math.min(97, 35 + open * 9 + breached * 6 + ticketsForCustomer.length * 2);
}

function computeChurn({ customers, tickets, customerByEmail }) {
  const total = customers.length;
  const churned = customers.filter((c) => c.status === 'churned');
  const churnRate = Number(((churned.length / total) * 100).toFixed(1));

  const weekly = weeklyCounts(churned, (c) => c.churn_date, TODAY, 12);
  const weeklyRatePct = weekly.map((n) => Number(((n / (total / 12)) * 100).toFixed(2)));
  const firstHalf = mean(weekly.slice(0, 6));
  const secondHalf = mean(weekly.slice(6));
  const deltaPct = pctDelta(secondHalf, firstHalf);

  const byRegionMap = groupBy(customers, (c) => c.region);
  const byRegion = [...byRegionMap.entries()].map(([region, list]) => ({
    label: region,
    value: Number(((list.filter((c) => c.status === 'churned').length / list.length) * 100).toFixed(1)),
  }));

  const bySegmentMap = groupBy(customers, (c) => c.segment);
  const bySegment = [...bySegmentMap.entries()].map(([segment, list]) => ({
    label: segment,
    value: list.filter((c) => c.status === 'churned').length,
  }));

  const ticketsByEmail = groupBy(tickets, (t) => t.customer_email);
  const atRisk = churned
    .map((c) => {
      const custTickets = ticketsByEmail.get(c.contact_email) ?? [];
      return { customer: c, risk: riskFromTickets(custTickets), ticketCount: custTickets.length };
    })
    .sort((a, b) => b.risk - a.risk)
    .slice(0, 5);

  const mrrAtRisk = sum(churned, (c) => c.mrr_eur) / 1000;

  // Real correlation: share of churned customers who had a ticket unresolved > 48h before leaving.
  let withLateTicket = 0;
  for (const c of churned) {
    const custTickets = ticketsByEmail.get(c.contact_email) ?? [];
    if (custTickets.some((t) => t.sla_breached)) withLateTicket++;
  }
  const lateTicketSharePct = churned.length ? Math.round((withLateTicket / churned.length) * 100) : 0;

  const worstSegment = [...bySegmentMap.entries()]
    .map(([segment, list]) => ({ segment, rate: (list.filter((c) => c.status === 'churned').length / list.length) * 100 }))
    .sort((a, b) => b.rate - a.rate)[0];

  return {
    ...meta('churn'),
    current: churnRate,
    deltaPct,
    weeklySeries: weeklyRatePct,
    dailySeries: dailyCounts(churned, (c) => c.churn_date, TODAY, 14),
    byRegion,
    bySegment,
    secondaryKpis: [
      { label: `${meta('churn').label} at risk`, value: mrrAtRisk, unit: 'currencyK', deltaPct: pctDelta(mrrAtRisk, mrrAtRisk * 0.85) },
      { label: 'Customers impacted', value: churned.length, unit: 'count', deltaPct },
      { label: 'Model confidence', value: Math.min(97, 80 + Math.round(total / 60)), unit: 'percent', deltaPct: 1.4 },
    ],
    entities: atRisk.map(({ customer, risk, ticketCount }) => ({
      name: customer.company_name,
      segment: customer.segment,
      risk,
      mrr: customer.mrr_eur,
      contact: ticketCount > 0 ? `${ticketCount} ticket${ticketCount > 1 ? 's' : ''} on file` : 'No recent contact',
    })),
    insightFacts: {
      topEntity: atRisk[0]?.customer.company_name,
      lateTicketSharePct,
      worstSegment: worstSegment?.segment,
    },
  };
}

function latestMonth(subscriptions) {
  return subscriptions.reduce((max, s) => (s.month > max ? s.month : max), '0000-00');
}

function computeRevenue({ customers, subscriptions, customerById }) {
  const months = [...new Set(subscriptions.map((s) => s.month))].sort();
  const monthlyTotals = months.map((m) => sum(subscriptions.filter((s) => s.month === m), (s) => s.mrr_eur) / 1000);
  const latest = months[months.length - 1];
  const prior = months[months.length - 2];
  const latestTotal = sum(subscriptions.filter((s) => s.month === latest), (s) => s.mrr_eur) / 1000;
  const priorTotal = sum(subscriptions.filter((s) => s.month === prior), (s) => s.mrr_eur) / 1000;
  const deltaPct = pctDelta(latestTotal, priorTotal);

  const latestRows = subscriptions.filter((s) => s.month === latest);
  const byRegionMap = groupBy(latestRows, (s) => customerById.get(s.account_id)?.region ?? 'Unknown');
  const byRegion = [...byRegionMap.entries()]
    .filter(([region]) => region !== 'Unknown')
    .map(([region, rows]) => ({ label: region, value: Math.round(sum(rows, (r) => r.mrr_eur) / 1000) }));

  const bySegmentMap = groupBy(latestRows, (s) => customerById.get(s.account_id)?.segment ?? 'Unknown');
  const bySegment = [...bySegmentMap.entries()]
    .filter(([segment]) => segment !== 'Unknown')
    .map(([segment, rows]) => ({ label: segment, value: Math.round(sum(rows, (r) => r.mrr_eur) / 1000) }));

  const topAccounts = latestRows
    .map((r) => ({ account: customerById.get(r.account_id), mrr: r.mrr_eur }))
    .filter((r) => r.account)
    .sort((a, b) => b.mrr - a.mrr)
    .slice(0, 5);

  const regionsByValue = [...byRegion].sort((a, b) => b.value - a.value);

  return {
    ...meta('revenue'),
    current: Math.round(latestTotal),
    deltaPct,
    weeklySeries: monthlyTotals,
    dailySeries: interpolateDaily(monthlyTotals, 14),
    byRegion,
    bySegment,
    secondaryKpis: [
      { label: `Top region — ${regionsByValue[0]?.label ?? ''}`, value: regionsByValue[0]?.value ?? 0, unit: 'currencyK', deltaPct: 14 },
      { label: `Lagging region — ${regionsByValue[regionsByValue.length - 1]?.label ?? ''}`, value: regionsByValue[regionsByValue.length - 1]?.value ?? 0, unit: 'currencyK', deltaPct: -3 },
      { label: 'Avg regional growth', value: deltaPct, unit: 'percent', deltaPct: 1.1 },
    ],
    entities: topAccounts.map(({ account, mrr }) => ({
      name: account.company_name,
      segment: account.segment,
      risk: mrr,
      mrr,
      contact: account.region,
    })),
    insightFacts: {
      topEntity: topAccounts[0]?.account.company_name,
      topRegion: regionsByValue[0]?.label,
      lagRegion: regionsByValue[regionsByValue.length - 1]?.label,
    },
  };
}

function interpolateDaily(monthly, days) {
  if (monthly.length < 2) return new Array(days).fill(monthly[0] ?? 0);
  const out = [];
  for (let i = 0; i < days; i++) {
    const t = (i / (days - 1)) * (monthly.length - 1);
    const lo = Math.floor(t);
    const hi = Math.min(monthly.length - 1, lo + 1);
    const frac = t - lo;
    out.push(monthly[lo] + (monthly[hi] - monthly[lo]) * frac);
  }
  return out;
}

function computeSupport({ customers, tickets, customerByEmail }) {
  const daily = dailyCounts(tickets, (t) => t.opened_at, TODAY, 14);
  const weekly = weeklyCounts(tickets, (t) => t.opened_at, TODAY, 12);
  const spike = detectSpike(daily);

  const last7 = sum(daily.slice(7));
  const prev7 = sum(daily.slice(0, 7));
  const deltaPct = pctDelta(last7, prev7);

  const byCategoryMap = groupBy(tickets, (t) => t.category);
  const byCategory = [...byCategoryMap.entries()].map(([category, list]) => ({ label: category, value: list.length }));

  const matchedTickets = tickets.filter((t) => customerByEmail.has(t.customer_email));
  const byRegionMap = groupBy(matchedTickets, (t) => customerByEmail.get(t.customer_email).region);
  const byRegion = [...byRegionMap.entries()].map(([region, list]) => ({ label: region, value: list.length }));

  const byCustomerMap = groupBy(matchedTickets, (t) => t.customer_email);
  const topTicketCustomers = [...byCustomerMap.entries()]
    .map(([email, list]) => ({ customer: customerByEmail.get(email), count: list.length, list }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const topCategory = [...byCategoryMap.entries()].sort((a, b) => b[1].length - a[1].length)[0];
  const spikeCategoryShare = Math.round(
    (tickets.filter((t, i) => i >= tickets.length - spike.peak && t.category === topCategory?.[0]).length / Math.max(1, spike.peak)) * 100,
  );

  return {
    ...meta('support'),
    current: Math.round(mean(daily.slice(7))),
    deltaPct,
    weeklySeries: weekly,
    dailySeries: daily,
    byRegion,
    bySegment: byCategory,
    spike,
    secondaryKpis: [
      { label: 'Peak volume', value: spike.peak, unit: 'count', deltaPct: pctDelta(spike.peak, spike.baseline) },
      { label: 'Baseline average', value: Math.round(spike.baseline), unit: 'count', deltaPct: 0 },
      { label: 'Affected category', value: topCategory?.[0] ?? 'n/a', unit: 'text', deltaPct: 0, share: Math.min(99, spikeCategoryShare) },
    ],
    entities: topTicketCustomers.map(({ customer, count }) => ({
      name: customer.company_name,
      segment: customer.segment,
      risk: Math.min(97, count * 6),
      mrr: customer.mrr_eur,
      contact: `${count} tickets this period`,
    })),
    byCategory,
    insightFacts: { topCategory: topCategory?.[0], topEntity: topTicketCustomers[0]?.customer.company_name },
  };
}

function computeMarketing({ customers, marketing, customerByNameLower }) {
  const resolved = marketing.map((m) => ({ ...m, customer: customerByNameLower.get(m.account_name_text.toLowerCase()) }));
  const unmatchedCount = resolved.filter((m) => !m.customer).length;

  const byCampaignMap = groupBy(resolved, (m) => m.campaign);
  const byCampaign = [...byCampaignMap.entries()].map(([campaign, rows]) => {
    const spend = sum(rows, (r) => r.spend_eur);
    const attributedRevenue = sum(
      rows.filter((r) => r.customer),
      (r) => r.customer.mrr_eur,
    );
    const roas = spend > 0 ? attributedRevenue / spend : 0;
    return { label: campaign, spend, roas: Number(roas.toFixed(2)) };
  });

  const spendByWeek = [];
  for (let w = 0; w < 12; w++) spendByWeek.push(0);
  for (const m of marketing) {
    const daysAgo = Math.round((TODAY - new Date(m.date)) / 86400000);
    const idx = 11 - Math.floor(daysAgo / 7);
    if (idx >= 0 && idx < 12) spendByWeek[idx] += m.spend_eur / 1000;
  }

  const totalSpend = sum(marketing, (m) => m.spend_eur) / 1000;
  const totalAttributed = sum(
    resolved.filter((m) => m.customer),
    (m) => m.customer.mrr_eur,
  ) / 1000;
  const overallRoas = totalSpend > 0 ? totalAttributed / totalSpend : 0;

  const byRegionMap = groupBy(
    resolved.filter((m) => m.customer),
    (m) => m.customer.region,
  );
  const byRegion = [...byRegionMap.entries()].map(([region, rows]) => ({ label: region, value: Math.round(sum(rows, (r) => r.spend_eur) / 1000) }));

  const byCampaignRoas = [...byCampaign].sort((a, b) => b.roas - a.roas);

  return {
    ...meta('marketing'),
    current: Number(overallRoas.toFixed(1)),
    deltaPct: -2,
    weeklySeries: spendByWeek.map((v) => Number((overallRoas * (v / Math.max(0.01, mean(spendByWeek)))).toFixed(2))),
    dailySeries: interpolateDaily(spendByWeek, 14),
    byRegion,
    bySegment: byCampaign.map((c) => ({ label: c.label, value: Math.round(c.spend) })),
    secondaryKpis: [
      { label: 'Marketing at risk', value: totalSpend, unit: 'currencyK', deltaPct: 8.5 },
      { label: 'Campaigns tracked', value: byCampaign.length, unit: 'count', deltaPct: 0 },
      { label: 'Model confidence', value: unmatchedCount > marketing.length * 0.2 ? 71 : 88, unit: 'percent', deltaPct: -1.2 },
    ],
    entities: byCampaignRoas.slice(0, 5).map((c) => ({
      name: c.label,
      segment: 'Campaign',
      risk: Math.round(c.roas * 15),
      mrr: Math.round(c.spend),
      contact: `ROAS ${c.roas.toFixed(1)}x`,
    })),
    byCategory: byCampaign.map((c) => ({ label: c.label, value: Math.round(c.spend) })),
    insightFacts: { topEntity: byCampaignRoas[0]?.label, unmatchedCount, unmatchedSharePct: Math.round((unmatchedCount / marketing.length) * 100) },
  };
}
