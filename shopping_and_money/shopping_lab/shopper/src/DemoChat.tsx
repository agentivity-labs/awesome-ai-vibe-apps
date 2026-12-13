import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { AGENTS, Face } from './team';
import { Back } from './ui';

/**
 * Demo mode only: a scripted conversation that looks like the real one (the SDK chat needs a workspace). A new search plays the
 * Needs Analyst's questions, then the team at work, then opens the headphones report.
 */
export function DemoChat({ executionId, first, back, openResults }: { executionId?: string; first?: string; back: () => void; openResults: (searchId: string) => void }) {
  const done = executionId === 'demo-1' || executionId === 'demo-2';
  const searchId = executionId === 'demo-2' ? '2' : '1';
  const asked = first ?? (executionId === 'demo-2' ? 'A light jacket for spring' : executionId === 'demo-3' ? 'White running shoes, size 9, under $140' : 'Noise-cancelling headphones under $250');
  const [step, setStep] = useState(done ? 9 : executionId === 'demo-3' ? 4 : 0);
  const [confirmed, setConfirmed] = useState(done || executionId === 'demo-3');
  useEffect(() => {
    if (!confirmed || step >= 9 || executionId === 'demo-3') return;
    const t = setTimeout(() => setStep((s) => s + 1), step === 0 ? 900 : 1100);
    return () => clearTimeout(t);
  }, [confirmed, step, executionId]);
  const stateOf = (i: number) => (i < step ? 'done' : i === step ? 'live' : 'wait');
  const scored = step >= 9;
  const now = AGENTS[Math.min(step, 8)]!;

  return (
    <div className="scroll" style={{ paddingBottom: 24 }}>
      <div className="topbar">
        <Back onClick={back} />
        <div className="grow"><div className="clamp" style={{ WebkitLineClamp: 1 }}>{asked}</div>
          <div className="tiny" style={{ fontWeight: 400 }}>{scored ? 'The report is ready' : confirmed ? `${now.name} is working` : 'The Needs Analyst has two questions'}</div></div>
        <div style={{ width: 40 }} />
      </div>
      <div className="card" style={{ padding: '10px 12px' }}>
        <div className="team" style={{ justifyContent: 'space-between' }}>{AGENTS.map((a, i) => <Face key={a.key} agent={a} state={confirmed ? stateOf(i) : i === 0 ? 'live' : 'wait'} />)}</div>
      </div>
      <div className="msg me"><div className="bub">{asked}</div></div>
      <div className="msg"><Face agent={AGENTS[0]!} />
        <div className="bub" style={{ maxWidth: 300 }}><div className="who">Needs Analyst</div>Two things before the scouts start.
          <div className="form"><label>Budget</label><div className="range"><i style={{ left: '14%' }} /><i style={{ left: '68%' }} /></div><div className="legend"><span>$100</span><span>$250</span></div>
            <label>Must have</label>
            <div className="chips" style={{ marginTop: 0 }}>{['Noise cancelling', '30 h+ battery', 'Over-ear'].map((c) => <span key={c} className="chip on">{c}</span>)}<span className="chip">Two devices at once</span></div>
            {!confirmed && <button className="btn" style={{ padding: 11, marginTop: 14 }} onClick={() => setConfirmed(true)}>Start the search</button>}
          </div>
        </div>
      </div>
      {confirmed && <div className="msg"><Face agent={AGENTS[0]!} /><div className="bub"><div className="who">Needs Analyst</div>Brief confirmed. The team is on it: it reads both stores and scores every product.</div></div>}
      {confirmed && (
        <div className="card" style={{ marginTop: 14 }}>
          {AGENTS.slice(1).map((a, k) => { const i = k + 1; return (
            <div key={a.key} className="step"><span className={`dot ${stateOf(i) === 'live' ? 'live' : stateOf(i) === 'wait' ? 'wait' : ''}`} />
              <span className={`grow ${stateOf(i) === 'wait' ? 'muted' : ''}`}><b>{a.name}</b>{i === 2 && step > 2 ? ' · 24 products read' : i === 3 && step > 3 ? ' · 19 products read' : ''}</span>
              <span className="tiny">{stateOf(i) === 'done' ? 'done' : stateOf(i) === 'live' ? 'now' : ''}</span></div>); })}
        </div>
      )}
      {scored && <>
        <div className="msg"><Face agent={AGENTS[8]!} /><div className="bub"><div className="who">Report Writer</div>
          {searchId === '2' ? 'Fjell Light Down is the pick: water resistant, packs into its pocket, $149 at Brightcart.' : 'Aurel Quiet 700 is the pick: the same quiet as Sonra Air Max and 2 more hours of battery for $30 less. Take Kova Studio NC if battery matters most.'}
        </div></div>
        <button className="btn" style={{ marginTop: 14 }} onClick={() => openResults(searchId)}>See the results <ArrowRight size={15} style={{ verticalAlign: -2 }} /></button>
      </>}
      <p className="tiny center" style={{ marginTop: 16 }}>Demo: a scripted conversation with made-up stores and products. Every new search plays the headphones example.</p>
    </div>
  );
}
