import { AGENTS, Face, faceOf, useTeamFaces } from '../../lib/team';
import './team.css';

/** The team: the five agents that answer, and the rules they work by. */
export function TeamView() {
  const faces = useTeamFaces();
  return (
    <div className="view-team">
      <div className="page">
        <div className="page-header">
          <div>
            <div className="crumb">theCube / <b>Team</b></div>
            <div className="page-title">The team</div>
            <div className="page-sub">Five AI agents in your Agentivity workspace answer each question, in turn.</div>
          </div>
        </div>
        <div className="page-body">
          <div className="section-label">Members</div>
          <div className="team-list">
            {AGENTS.map((a) => {
              const face = faceOf(faces, a);
              return (
                <div className="team-row" key={a.key}>
                  <Face agent={a} portrait={face?.portraitUrl} size={40} />
                  <div className="team-info">
                    <div className="team-name">{face?.name || a.name}</div>
                    <div className="team-email">{face?.line || a.job}</div>
                  </div>
                  <div className="role-pill">{(face?.lead ?? a.lead) ? 'Talks with you' : 'Specialist'}</div>
                </div>
              );
            })}
          </div>
          <div className="section-label">How it works</div>
          <ul className="team-rules">
            <li><b>Every number comes from SQL.</b> The Data Analyst reads your tables with read-only SQL; no agent invents, estimates or rounds a number into something new. "How it was computed" shows each query.</li>
            <li><b>Each claim is checked.</b> The Insight Analyst keeps only what the numbers show, and says when a link between tables is weak.</li>
            <li><b>Your data stays read-only.</b> The team cannot change the company data. It writes only the analyses it saves for your Library.</li>
            <li><b>Company data only.</b> The team declines questions it has no data for, and says what it can answer instead.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
