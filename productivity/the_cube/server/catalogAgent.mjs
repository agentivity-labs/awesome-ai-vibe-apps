/**
 * Catalog agent: inspects the loaded tables and proposes a semantic layer —
 * entities, metrics and relationships — with a confidence level computed from
 * the measured quality of each join, not asserted by hand. This is the same
 * confidence story the mockup/UI tells (verified / needs review / low confidence),
 * but here it comes from real data instead of being hardcoded.
 */
export function buildCatalog(tables) {
  const { customers, tickets, marketing, subscriptions, customerByEmail, customerByNameLower, customerById } = tables;

  const ticketMatchRate = tickets.filter((t) => customerByEmail.has(t.customer_email)).length / tickets.length;
  const marketingMatchRate = marketing.filter((m) => customerByNameLower.has(m.account_name_text.toLowerCase())).length / marketing.length;
  const subsMatchRate = subscriptions.filter((s) => customerById.has(s.account_id)).length / subscriptions.length;

  const confidenceFor = (rate) => (rate >= 0.99 ? 'verified' : rate >= 0.85 ? 'review' : 'low');

  const items = [
    {
      id: 'ent-customer', type: 'entity', name: 'Customer', confidence: 'verified',
      sources: ['CRM export (customers.csv)'],
      desc: `Unified customer record. ${customers.length.toLocaleString()} rows, 1 per account, keyed on account_id.`,
    },
    {
      id: 'ent-ticket', type: 'entity', name: 'Support Ticket', confidence: 'verified',
      sources: ['Zendesk-style export (tickets.csv)'],
      desc: `Support tickets, one row per ticket. ${tickets.length.toLocaleString()} rows over the observed window.`,
    },
    {
      id: 'ent-campaign', type: 'entity', name: 'Marketing Budget', confidence: confidenceFor(marketingMatchRate),
      sources: ['Spreadsheet export (marketing_budget.csv)'],
      desc: `Campaign spend tracking. No stable key — rows are matched to customers by account name text (measured match rate: ${(marketingMatchRate * 100).toFixed(0)}%).`,
    },
    {
      id: 'metric-churn', type: 'metric', name: 'Churn rate', confidence: 'verified', relatedEntity: 'ent-customer',
      sources: ['customers.csv'],
      desc: 'Customers with status=churned ÷ total customers in the cohort. Computed live from the customers table.',
    },
    {
      id: 'metric-mrr', type: 'metric', name: 'MRR at risk', confidence: 'verified', relatedEntity: 'ent-customer',
      sources: ['customers.csv', 'subscriptions.csv'],
      desc: 'Sum of monthly recurring revenue for customers who have churned or show elevated risk signals.',
    },
    {
      id: 'rel-ticket-customer', type: 'relationship', name: 'Support Ticket → Customer', confidence: confidenceFor(ticketMatchRate),
      sources: ['tickets.csv', 'customers.csv'], nodeA: 'Support Ticket', nodeB: 'Customer', joinKey: 'contact_email',
      desc: `Joins support tickets to customer accounts by email. Measured match rate: ${(ticketMatchRate * 100).toFixed(1)}% — some tickets carry a mistyped address.`,
    },
    {
      id: 'rel-subs-customer', type: 'relationship', name: 'Subscription → Customer', confidence: confidenceFor(subsMatchRate),
      sources: ['subscriptions.csv', 'customers.csv'], nodeA: 'Subscription', nodeB: 'Customer', joinKey: 'account_id',
      desc: `Joins monthly billing rows to accounts by a stable account_id. Measured match rate: ${(subsMatchRate * 100).toFixed(1)}%.`,
    },
    {
      id: 'rel-sheet-customer', type: 'relationship', name: 'Marketing Budget → Customer', confidence: confidenceFor(marketingMatchRate),
      sources: ['marketing_budget.csv', 'customers.csv'], nodeA: 'Marketing Budget', nodeB: 'Customer', joinKey: 'account_name (text match)',
      desc: `Attempts to link campaign spend rows to customer accounts by matching account name as text. Measured match rate: ${(marketingMatchRate * 100).toFixed(0)}% — no stable ID available in the sheet.`,
    },
  ];

  return { items, measured: { ticketMatchRate, marketingMatchRate, subsMatchRate } };
}
