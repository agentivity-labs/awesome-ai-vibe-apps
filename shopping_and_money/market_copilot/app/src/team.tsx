import { faceAvatarResolver, findFace, useFaces, type AgentivityFaces } from '@agentivity-labs/sdk-react';
import { CONNECTED, TEAM_ID } from './DeskChat';

/** The 5 agents of the Market Copilot desk, as the app shows them when the workspace does not say (their colour and initials always). Their names are the team's own. */
export interface Agent { key: string; name: string; short: string; color: string; job: string }

export const AGENTS: Agent[] = [
  { key: 'copilot', name: 'Copilot', short: 'CO', color: '#d9773f', job: 'Talks with you' },
  { key: 'market-reader', name: 'Market Reader', short: 'MR', color: '#8c8c8c', job: 'Reads the candles' },
  { key: 'setup-builder', name: 'Setup Builder', short: 'SB', color: '#c9a227', job: 'Writes the plan' },
  { key: 'scanner', name: 'Scanner', short: 'SC', color: '#7fa7c9', job: 'Looks at other coins' },
  { key: 'skeptic', name: 'Skeptic', short: 'SK', color: '#a58ad0', job: 'Checks every claim' },
];

export const agentNamed = (name = '') => AGENTS.find(a => a.name.toLowerCase() === name.trim().toLowerCase());
/** Who works at the desk, as the workspace keeps them (names, lines, portraits); undefined when not connected or until read. */
export const useDeskFaces = (): AgentivityFaces | undefined => useFaces(CONNECTED ? TEAM_ID : undefined);

const COLORS: Record<string, string> = { Copilot: '#d9773f', 'Market Reader': '#ecebe8', 'Setup Builder': '#c9a227', Scanner: '#7fa7c9', Skeptic: '#a58ad0', Dispatcher: '#8c8c8c' };
/** Each agent of the chat with its portrait from the workspace, on its colour. */
export const avatarResolver = (faces: AgentivityFaces | undefined) =>
  faceAvatarResolver(faces, (m) => {
    const a = agentNamed(m.displayName);
    if (a) return { color: a.color };
    const c = m.displayName && COLORS[m.displayName];
    return c ? { color: c } : undefined;
  });

/** An agent's portrait (the workspace's), with its initials on its colour underneath, shown when it has none or it is missing. */
export function Face({ agent, portrait, size = 32 }: { agent: Agent; portrait?: string; size?: number }) {
  return (
    <span className="face" style={{ background: agent.color, width: size, height: size }} title={agent.name}>
      <span>{agent.short}</span>
      {portrait && <img src={portrait} alt="" onError={e => e.currentTarget.remove()} />}
    </span>
  );
}

/** The desk: each agent with its portrait and its job, as the workspace says them. */
export function Team({ size = 44 }: { size?: number }) {
  const faces = useDeskFaces();
  return (
    <div className="team">{AGENTS.map(a => {
      const face = findFace(faces, { name: a.name });
      return <div key={a.key} className="member"><Face agent={a} portrait={face?.portraitUrl} size={size} /><div><b>{face?.name || a.name}</b><span>{face?.line || a.job}</span></div></div>;
    })}</div>
  );
}
