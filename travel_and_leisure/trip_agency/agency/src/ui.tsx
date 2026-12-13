import {
  BedDouble, Bus, Car, Compass, CreditCard, FileCheck, LifeBuoy, MapPin, Plane, ShieldCheck,
  Ticket, Utensils, Wallet, type LucideIcon,
} from 'lucide-react';
import { avatar, type AgentKey } from './data';

const ICONS: Record<string, LucideIcon> = {
  BedDouble, Bus, Car, Compass, CreditCard, FileCheck, LifeBuoy, MapPin, Plane, ShieldCheck, Ticket, Utensils, Wallet,
};

export function Icon({ name, size = 16 }: { name: string; size?: number }) {
  const C = ICONS[name] ?? Compass;
  return <C size={size} strokeWidth={1.8} />;
}

/** An agent's avatar, with its job icon underneath in case the image is missing. */
export function AgentFace({ who, size = 32 }: { who: AgentKey; size?: number }) {
  return (
    <span className="face agent" style={{ width: size, height: size }}>
      <img src={avatar(who)} alt="" onError={(e) => e.currentTarget.remove()} />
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
