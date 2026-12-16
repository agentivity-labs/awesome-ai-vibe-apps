import type { CatalogItem } from './types';

export const CATALOG_ITEMS: CatalogItem[] = [
  {
    id: 'ent-customer', type: 'entity', name: 'Customer', confidence: 'verified',
    sources: ['cube_customers'],
    desc: 'One row per customer, keyed on account_id: segment, region, sign-up, status, churn date and monthly revenue.',
  },
  {
    id: 'ent-ticket', type: 'entity', name: 'Support Ticket', confidence: 'verified',
    sources: ['cube_tickets'],
    desc: 'Support tickets, one row per ticket, with SLA fields and resolution time.',
  },
  {
    id: 'ent-campaign', type: 'entity', name: 'Marketing Budget', confidence: 'low',
    sources: ['cube_marketing'],
    desc: "Campaign spend by date. No stable key: rows are matched to customers by the company name as text.",
  },
  {
    id: 'metric-churn', type: 'metric', name: 'Churn rate', confidence: 'verified',
    sources: ['cube_customers'], relatedEntity: 'ent-customer',
    desc: 'Customers whose churn date falls in the period ÷ customers active at the start of the period.',
  },
  {
    id: 'metric-mrr', type: 'metric', name: 'MRR lost to churn', confidence: 'verified',
    sources: ['cube_customers'], relatedEntity: 'ent-customer',
    desc: 'Sum of the monthly recurring revenue of the customers who churned in the period.',
  },
  {
    id: 'rel-ticket-customer', type: 'relationship', name: 'Support Ticket → Customer', confidence: 'review',
    sources: ['cube_tickets', 'cube_customers'], nodeA: 'Support Ticket', nodeB: 'Customer', joinKey: 'customer_email = contact_email (5,256 of 5,475 tickets match a customer)',
    desc: 'Joins support tickets to customer accounts, so ticket volume and churn can be analyzed together.',
  },
  {
    id: 'rel-sheet-customer', type: 'relationship', name: 'Marketing Budget → Customer', confidence: 'low',
    sources: ['cube_marketing', 'cube_customers'], nodeA: 'Marketing Budget', nodeB: 'Customer', joinKey: 'account_name_text = company_name (text only: 222 of 350 rows match exactly)',
    desc: 'Attempts to link campaign spend rows to customer accounts by matching account name as text: there is no shared id.',
  },
];
