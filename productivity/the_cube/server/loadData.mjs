import { loadCsv } from './csv.mjs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');

export function loadTables() {
  const customers = loadCsv(join(DATA_DIR, 'customers.csv')).map((r) => ({
    ...r,
    mrr_eur: Number(r.mrr_eur),
    status: r.status,
  }));
  const subscriptions = loadCsv(join(DATA_DIR, 'subscriptions.csv')).map((r) => ({
    ...r,
    mrr_eur: Number(r.mrr_eur),
  }));
  const tickets = loadCsv(join(DATA_DIR, 'tickets.csv')).map((r) => ({
    ...r,
    sla_breached: r.sla_breached === 'true',
  }));
  const marketing = loadCsv(join(DATA_DIR, 'marketing_budget.csv')).map((r) => ({
    ...r,
    spend_eur: Number(r.spend_eur),
  }));

  const customerByEmail = new Map(customers.map((c) => [c.contact_email, c]));
  const customerById = new Map(customers.map((c) => [c.account_id, c]));
  const customerByNameLower = new Map(customers.map((c) => [c.company_name.toLowerCase(), c]));

  return { customers, subscriptions, tickets, marketing, customerByEmail, customerById, customerByNameLower };
}
