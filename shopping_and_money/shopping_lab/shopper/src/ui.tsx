import { ChevronLeft, Heart, Search, Sparkles, Users } from 'lucide-react';

export type Tab = 'assistant' | 'searches' | 'saved' | 'team';
const TABS: { key: Tab; label: string; Icon: typeof Search }[] = [
  { key: 'assistant', label: 'Assistant', Icon: Sparkles },
  { key: 'searches', label: 'Your searches', Icon: Search },
  { key: 'saved', label: 'Saved', Icon: Heart },
  { key: 'team', label: 'The team', Icon: Users },
];

export function Nav({ on, go }: { on?: Tab; go: (t: Tab) => void }) {
  return (
    <nav className="nav">
      {TABS.map(({ key, label, Icon }) => (
        <button key={key} className={on === key ? 'on' : ''} onClick={() => go(key)} aria-label={label} title={label}><Icon size={21} strokeWidth={1.8} /></button>
      ))}
    </nav>
  );
}

export const Back = ({ onClick }: { onClick: () => void }) => <button className="ib" onClick={onClick} aria-label="Back"><ChevronLeft size={19} /></button>;

export function Score({ value, big }: { value: unknown; big?: boolean }) {
  const n = Number(value);
  if (value == null || value === '' || Number.isNaN(n)) return null;
  return <div className={`score ${big ? 'big' : ''}`}>{Math.round(n)}</div>;
}

/** The team's badges, in the mockup's colours. */
export function Badge({ label }: { label: string }) {
  const tone = /partial|over budget|out of stock|not/i.test(label) ? 'p-red' : /review|rated/i.test(label) ? 'p-green' : /price|deal|discount/i.test(label) ? 'p-amber' : 'p-acc';
  return <span className={`pill ${tone}`}>{label}</span>;
}
