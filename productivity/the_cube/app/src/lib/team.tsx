import { faceAvatarResolver, findFace, useFaces, type AgUiChatMember, type AgentivityFace, type AgentivityFaces } from '@agentivity-labs/sdk-react';
import { CONNECTED, TEAM_ID } from './cube';

/** The 5 agents of the theCube team, as the app shows them when the workspace does not say (their colour and initials always). Their names are the team's own. */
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
/** Who works in the team, as the workspace keeps them (names, lines, portraits); undefined in the demo or until read. */
export const useTeamFaces = (): AgentivityFaces | undefined => useFaces(CONNECTED ? TEAM_ID : undefined);
/** The workspace's face of one of our agents, by its name. */
export const faceOf = (faces: AgentivityFaces | undefined, agent: Agent): AgentivityFace | undefined => findFace(faces, { name: agent.name });

/** Each agent with its portrait from the workspace, on its colour, in the chat, its team progress and the team graph. */
export const avatarResolver = (faces: AgentivityFaces | undefined) =>
  faceAvatarResolver(faces, (m: AgUiChatMember) => {
    const a = agentNamed(m.displayName);
    return a ? { color: a.color, initials: a.initials } : undefined;
  });

/** An agent's portrait (the workspace's), with its initials on its colour underneath, shown when it has none or it is missing. */
export function Face({ agent, portrait, size = 28 }: { agent: Agent; portrait?: string; size?: number }) {
  return (
    <span className="face" style={{ background: agent.color, width: size, height: size }} title={agent.name}>
      <span style={{ fontSize: Math.max(7, size * 0.36) }}>{agent.initials}</span>
      {portrait && <img src={portrait} alt="" onError={(e) => e.currentTarget.remove()} />}
    </span>
  );
}
