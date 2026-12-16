/** The 5 agents of the theCube team, as the app shows them. Their names are the team's own. */
export interface Agent { key: string; name: string; short: string; initials: string; color: string; job: string; lead?: boolean }

export const AGENTS: Agent[] = [
  { key: 'cube-lead', name: 'Cube Lead', short: 'Lead', initials: 'CL', color: '#FF3D81', job: 'Takes your question and answers', lead: true },
  { key: 'planner', name: 'Planner', short: 'Planner', initials: 'PL', color: '#8B5CF6', job: 'Picks the analysis and the board' },
  { key: 'data-analyst', name: 'Data Analyst', short: 'Data', initials: 'DA', color: '#0EA5E9', job: 'Gets every number with SQL' },
  { key: 'insight-analyst', name: 'Insight Analyst', short: 'Insight', initials: 'IA', color: '#F59E0B', job: 'Finds what matters, checks each claim' },
  { key: 'board-designer', name: 'Board Designer', short: 'Board', initials: 'BD', color: '#16A34A', job: 'Draws the dashboard' },
];

const plain = (s = '') => s.toLowerCase().replace(/[^a-z]/g, '');
/** Our agent for a member name as the workspace gives it. */
export const agentNamed = (name?: string) => (name ? AGENTS.find((a) => plain(a.name) === plain(name)) : undefined);
export const avatarUrl = (a: Agent) => `/img/avatars/${a.key}.webp`;

/** An agent's portrait, with its initials on its colour underneath in case the image is missing. */
export function Face({ agent, size = 28 }: { agent: Agent; size?: number }) {
  return (
    <span className="face" style={{ background: agent.color, width: size, height: size }} title={agent.name}>
      <span style={{ fontSize: Math.max(7, size * 0.36) }}>{agent.initials}</span>
      <img src={avatarUrl(agent)} alt="" onError={(e) => e.currentTarget.remove()} />
    </span>
  );
}
