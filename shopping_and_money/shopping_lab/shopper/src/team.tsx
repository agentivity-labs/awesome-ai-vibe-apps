import { DEMO } from './demo';
/** The 9 agents of the Shopping Lab team, as the app shows them. Their names are the team's own. */
export interface Agent { key: string; name: string; short: string; color: string; job: string }

export const AGENTS: Agent[] = [
  { key: 'needs-analyst', name: 'Needs Analyst', short: 'NA', color: '#5b4bdb', job: 'Asks only what is missing: budget, must-haves, what to avoid.' },
  { key: 'query-planner', name: 'Query Planner', short: 'QP', color: '#3a6fd8', job: 'Turns your needs into the right search for each store.' },
  { key: 'quill-scout', name: DEMO ? 'Marlow Scout' : 'Quill Scout', short: DEMO ? 'MS' : 'QS', color: '#18794e', job: 'Reads the first store: prices, stock, ratings, specs.' },
  { key: 'staples-scout', name: DEMO ? 'Brightcart Scout' : 'Staples Scout', short: DEMO ? 'BS' : 'SS', color: '#b4232c', job: 'Reads the second store: prices, stock, ratings, specs.' },
  { key: 'product-matcher', name: 'Product Matcher', short: 'PM', color: '#9a6200', job: 'Finds the same product sold in both stores, and checks your must-haves.' },
  { key: 'spec-normalizer', name: 'Spec Normalizer', short: 'SN', color: '#6d4ca8', job: 'Puts every spec in the same units, so they compare.' },
  { key: 'reviews-analyst', name: 'Customer Reviews Analyst', short: 'RA', color: '#c2527e', job: 'Reads the reviews and keeps what comes back often.' },
  { key: 'scoring-analyst', name: 'Scoring Analyst', short: 'SA', color: '#1f7f8f', job: 'Scores each product with your priorities, and shows how. Explains a score when you ask.' },
  { key: 'report-writer', name: 'Report Writer', short: 'RW', color: '#55555f', job: 'Writes the report: the pick, the others, and why. Answers your questions about it afterwards.' },
];

const plain = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');
/** Our agent for a member name as the workspace gives it. */
export const agentNamed = (name = '') => AGENTS.find((a) => plain(a.name) === plain(name)) ?? AGENTS.find((a) => plain(name).includes(plain(a.name).slice(0, 8)));
export const avatarUrl = (a: Agent) => `/img/avatars/${a.key}.webp`;

/** An agent's portrait, with its initials on its colour underneath in case the image is missing. */
export function Face({ agent, size = 30, state }: { agent: Agent; size?: number; state?: 'done' | 'live' | 'wait' }) {
  return (
    <div className={`av ${state ?? ''}`} style={{ background: agent.color, width: size, height: size, borderRadius: Math.round(size * 0.3) }} title={agent.name}>
      <span>{agent.short}</span>
      <img src={avatarUrl(agent)} alt="" onError={(e) => e.currentTarget.remove()} />
    </div>
  );
}
