import { useEffect, useState } from 'react';
import { CONNECTED, TABLES, rowCount } from '../../lib/cube';
import './sources.css';

interface Source { key: keyof typeof TABLES; name: string; icon: string; color: string; holds: string; link: string }

/** The four tables of company data the team reads, in the workspace. Sample data of a fictitious subscription company. */
const SOURCES: Source[] = [
  { key: 'customers', name: 'cube_customers', icon: 'CU', color: '#0EA5E9', holds: 'One row per customer: segment, region, sign-up, status, churn date, monthly revenue, contact', link: 'Key: account_id' },
  { key: 'subscriptions', name: 'cube_subscriptions', icon: 'SU', color: '#8B5CF6', holds: 'Monthly recurring revenue per customer and month', link: 'Linked to customers by account_id' },
  { key: 'tickets', name: 'cube_tickets', icon: 'TI', color: '#F59E0B', holds: 'Support tickets: category, opened, resolved, SLA breached', link: 'Linked to customers by email: some do not match' },
  { key: 'marketing', name: 'cube_marketing', icon: 'MK', color: '#16A34A', holds: 'Campaign spend by date', link: 'Linked to customers by company name as text only: weak' },
];

/** Data Sources: what the team can query, with the real number of rows in each table. */
export function SourcesView() {
  const [counts, setCounts] = useState<Record<string, number | undefined>>({});
  useEffect(() => {
    for (const s of SOURCES) void rowCount(TABLES[s.key]).then((n) => setCounts((c) => ({ ...c, [s.key]: n })));
  }, []);

  return (
    <div className="view-sources">
      <div className="page">
        <div className="page-header">
          <div>
            <div className="crumb">theCube / <b>Data Sources</b></div>
            <div className="page-title">Data Sources</div>
            <div className="page-sub">What the team can query: four Data Tables in your workspace. The Data Analyst only reads them, with SQL.</div>
          </div>
        </div>
        <div className="page-body">
          <div className="section-label">In your workspace</div>
          <div className="connector-list">
            {SOURCES.map((s) => {
              const n = counts[s.key];
              const ok = CONNECTED && !!TABLES[s.key] && n !== undefined;
              return (
                <div className="connector-row" key={s.key}>
                  <div className="connector-icon" style={{ background: s.color }}>{s.icon}</div>
                  <div className="connector-info">
                    <div className="connector-name">{s.name}</div>
                    <div className="connector-sub">{s.holds} · {s.link}</div>
                  </div>
                  <div className="connector-status" style={{ color: ok ? 'var(--good)' : 'var(--text-faint)' }}>
                    <span className="status-dot" style={{ background: ok ? 'var(--good)' : 'var(--text-faint)' }} />
                    {ok ? `${n!.toLocaleString('en')} rows` : CONNECTED ? 'Not readable' : 'Not connected'}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="section-label">About this data</div>
          <p className="sources-note">
            Sample data of a fictitious subscription company: 900 customers, seven months of revenue, support tickets and campaign spend.
            The companies and people in it are invented. To analyse your own data, load it in tables with the same columns.
          </p>
        </div>
      </div>
    </div>
  );
}
