import { useEffect, useState } from 'react';
import { Sparkline } from '../../widgets/charts/Sparkline';
import { sparklineFor, timeAgo } from '../../lib/history';
import { CONNECTED, myAnalyses, type CubeAnalysis } from '../../lib/cube';
import './library.css';

const DOMAIN_COLOR: Record<string, string> = { churn: '#FF3D81', revenue: '#B45309', support: '#5B6472', marketing: '#0EA5E9' };
const DOMAIN_ICON: Record<string, string> = { churn: '📉', revenue: '💰', support: '🎫', marketing: '📣' };

interface Props {
  onOpen?: (a: CubeAnalysis) => void;
  onNewSession?: () => void;
  version?: number;
}

/** Library: the analyses asked from this browser, kept by the team in the workspace (cube_analyses). */
export function LibraryView({ onOpen, onNewSession, version }: Props) {
  const [runs, setRuns] = useState<CubeAnalysis[] | null>(null);
  const [error, setError] = useState<string>();
  useEffect(() => { myAnalyses().then(setRuns, (e) => { setRuns([]); setError(e instanceof Error ? e.message : String(e)); }); }, [version]);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="crumb">theCube / <b>Library</b></div>
          <div className="page-title">Library</div>
          <div className="page-sub">Every analysis you asked from this browser, kept by the team in your workspace.</div>
        </div>
        <div className="board-actions">
          <button className="btn-glow" type="button" onClick={onNewSession}>+ New analysis</button>
        </div>
      </div>
      <div className="page-body">
        {error && <div className="empty-board">The Library cannot be read: {error}</div>}
        {!CONNECTED ? (
          <div className="empty-board">No team connected: the Library lives in the workspace's tables.</div>
        ) : runs === null ? (
          <div className="empty-board">Reading your analyses…</div>
        ) : runs.length === 0 ? (
          <div className="empty-board">No analyses yet. Ask a question in Analyze to start your Library.</div>
        ) : (
          <div className="library-grid">
            {runs.map((run) => {
              const key = run.domain.toLowerCase();
              const color = DOMAIN_COLOR[key] ?? '#5B6472';
              const trend = sparklineFor(run.board);
              const at = Date.parse(run.createdAt);
              return (
                <button type="button" className="library-card" key={run.id} onClick={() => onOpen?.(run)}>
                  <div className="library-top">
                    <span className="library-tag" style={{ background: `${color}1a`, color }}>{DOMAIN_ICON[key] ?? '📊'} {run.domain}</span>
                    <span className="status-dot done" />
                  </div>
                  <div className="library-title">{run.question}</div>
                  <div className="library-headline">{run.headline}</div>
                  {trend && trend.length > 1 && <Sparkline data={trend} color={color} height={52} />}
                  <div className="library-meta">
                    <span className="who"><span className="avatar">You</span>{run.layout} · {timeAgo(at)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
