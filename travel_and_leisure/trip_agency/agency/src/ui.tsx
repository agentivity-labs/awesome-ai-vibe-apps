import {
  BedDouble, Bus, Car, Compass, CreditCard, FileCheck, LifeBuoy, MapPin, Plane, ShieldCheck,
  Ticket, Utensils, Wallet, type LucideIcon,
} from 'lucide-react';
import { createContext, useContext, type ReactNode } from 'react';
import { faceAvatarResolver, findFace, useFaces, type AgentivityFace, type AgentivityFaces } from '@agentivity-labs/sdk-react';
import { TEAM_ID } from './agentivity';
import { AGENTS, type AgentKey } from './data';

const ICONS: Record<string, LucideIcon> = {
  BedDouble, Bus, Car, Compass, CreditCard, FileCheck, LifeBuoy, MapPin, Plane, ShieldCheck, Ticket, Utensils, Wallet,
};

export function Icon({ name, size = 16 }: { name: string; size?: number }) {
  const C = ICONS[name] ?? Compass;
  return <C size={size} strokeWidth={1.8} />;
}

const FacesContext = createContext<AgentivityFaces | undefined>(undefined);
/** Who works in the team, as the workspace keeps them (names, lines, portraits), read once for the signed-in adviser. */
export function TeamFaces({ children }: { children: ReactNode }) {
  return <FacesContext.Provider value={useFaces(TEAM_ID)}>{children}</FacesContext.Provider>;
}
export const useTeamFaces = () => useContext(FacesContext);
/** The workspace's face of one of our agents, by its name (case, '&' and spacing aside). */
const plain = (s: string) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z]/g, '');
const faceNamed = (faces: AgentivityFaces | undefined, name = '') => faces?.faces.find((f) => plain(f.name) === plain(name)) ?? findFace(faces, { name });
export const useAgentFace = (who: AgentKey): AgentivityFace | undefined => faceNamed(useTeamFaces(), AGENTS.find((a) => a.key === who)?.name);
/** Each agent's portrait in the chat, from the workspace: found by its id, else by its name as the workspace gives it. */
export const avatarResolver = (faces: AgentivityFaces | undefined) => {
  const byId = faceAvatarResolver(faces);
  return (m: { memberEntityId?: string; displayName?: string }) => {
    const url = byId(m)?.imageUrl ?? faceNamed(faces, m.displayName)?.portraitUrl;
    return url ? { imageUrl: url } : undefined;
  };
};

/** An agent's portrait (the workspace's), with its job icon underneath, shown when it has none or it is missing. */
export function AgentFace({ who, size = 32 }: { who: AgentKey; size?: number }) {
  const portrait = useAgentFace(who)?.portraitUrl;
  const icon = AGENTS.find((a) => a.key === who)?.icon;
  return (
    <span className="face agent" style={{ width: size, height: size }}>
      {icon && <Icon name={icon} size={Math.round(size * 0.45)} />}
      {portrait && <img src={portrait} alt="" onError={(e) => e.currentTarget.remove()} />}
    </span>
  );
}

/** A person's face: initials only, people have no avatar. */
export function PersonFace({ initials, size = 32 }: { initials: string; size?: number }) {
  return (
    <span className="face person" style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {initials}
    </span>
  );
}

export function Faces({ list, size = 26 }: { list: string[]; size?: number }) {
  return (
    <span className="faces">
      {list.map((i) => <PersonFace key={i} initials={i} size={size} />)}
    </span>
  );
}
