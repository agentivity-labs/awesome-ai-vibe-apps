/** The 5 agents of the Market Copilot desk, as the app shows them. Their names are the team's own. */
export interface Agent { key: string; name: string; short: string; color: string; job: string }

export const AGENTS: Agent[] = [
  { key: 'copilot', name: 'Copilot', short: 'CO', color: '#d9773f', job: 'Talks with you' },
  { key: 'market-reader', name: 'Market Reader', short: 'MR', color: '#8c8c8c', job: 'Reads the candles' },
  { key: 'setup-builder', name: 'Setup Builder', short: 'SB', color: '#c9a227', job: 'Writes the plan' },
  { key: 'scanner', name: 'Scanner', short: 'SC', color: '#7fa7c9', job: 'Looks at other coins' },
  { key: 'skeptic', name: 'Skeptic', short: 'SK', color: '#a58ad0', job: 'Checks every claim' },
];

export const agentNamed = (name = '') => AGENTS.find(a => a.name.toLowerCase() === name.trim().toLowerCase());
export const avatarUrl = (a: Agent) => `/img/avatars/${a.key}.webp`;

/** An agent's portrait, with its initials on its colour underneath in case the image is missing. */
export function Face({ agent, size = 32 }: { agent: Agent; size?: number }) {
  return (
    <span className="face" style={{ background: agent.color, width: size, height: size }} title={agent.name}>
      <span>{agent.short}</span>
      <img src={avatarUrl(agent)} alt="" onError={e => e.currentTarget.remove()} />
    </span>
  );
}

/** The desk: each agent with its portrait and its job. */
export function Team({ size = 44 }: { size?: number }) {
  return (
    <div className="team">{AGENTS.map(a => (
      <div key={a.key} className="member"><Face agent={a} size={size} /><div><b>{a.name}</b><span>{a.job}</span></div></div>
    ))}</div>
  );
}
