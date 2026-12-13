import { AGENTS, Face } from '../team';

/** The 9 agents and what each does. */
export default function TeamScreen() {
  return (
    <div className="scroll">
      <h2 style={{ marginTop: 6 }}>Your shopping team</h2>
      <p className="muted small">Nine agents compare for you. The first one asks what you need; the last one answers your questions about the report.</p>
      <div className="card" style={{ marginTop: 14 }}>
        {AGENTS.map((a) => (
          <div key={a.key} className="agent"><Face agent={a} size={48} /><div className="grow"><div className="name small">{a.name}</div><div className="small muted">{a.job}</div></div></div>
        ))}
      </div>
      <p className="tiny" style={{ marginTop: 14 }}>The scouts read the stores the team is set up with. Prices are read on the stores' own pages.</p>
    </div>
  );
}
