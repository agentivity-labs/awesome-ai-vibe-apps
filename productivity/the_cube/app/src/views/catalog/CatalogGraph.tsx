import { CATALOG_ITEMS } from './catalogData';
import type { Confidence } from './types';

const CONF_COLOR: Record<Confidence, string> = { verified: '#16A34A', review: '#B45309', low: '#DC2626' };
const CONF_DASH: Record<Confidence, string> = { verified: '0', review: '6,4', low: '2,4' };

export function CatalogGraph({ onSelectEntity, onSelectRelationship }: { onSelectEntity: (id: string) => void; onSelectRelationship: (id: string) => void }) {
  const entities = CATALOG_ITEMS.filter((it) => it.type === 'entity');
  const relationships = CATALOG_ITEMS.filter((it) => it.type === 'relationship');

  const w = 560;
  const h = 420;
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(cx, cy) - 90;
  const positions: Record<string, { x: number; y: number }> = {};
  entities.forEach((e, i) => {
    const angle = -Math.PI / 2 + i * ((2 * Math.PI) / entities.length);
    positions[e.name] = { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  });

  return (
    <div className="catalog-graph-col">
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 420, display: 'block' }}>
        {relationships.map((rel) => {
          const a = positions[rel.nodeA];
          const b = positions[rel.nodeB];
          if (!a || !b) return null;
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          return (
            <g key={rel.id} className="graph-edge" style={{ cursor: 'pointer' }} onClick={() => onSelectRelationship(rel.id)}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={CONF_COLOR[rel.confidence]} strokeWidth={2} strokeDasharray={CONF_DASH[rel.confidence]} />
              <rect x={mx - 40} y={my - 10} width={80} height={18} rx={9} fill="var(--surface)" stroke="var(--border-strong)" />
              <text x={mx} y={my + 3.5} textAnchor="middle" fill="var(--text-dim)" fontFamily="'JetBrains Mono',monospace" fontSize={9.5}>
                {rel.joinKey.split(' ')[0]}
              </text>
            </g>
          );
        })}
        {entities.map((e) => {
          const p = positions[e.name];
          return (
            <g key={e.id} className="graph-node" style={{ cursor: 'pointer' }} onClick={() => onSelectEntity(e.id)}>
              <rect x={p.x - 62} y={p.y - 24} width={124} height={48} rx={12} fill="var(--surface-2)" stroke="var(--border-strong)" strokeWidth={1.5} />
              <text x={p.x} y={p.y + 5} textAnchor="middle" fill="var(--text)" fontWeight={700} fontFamily="'Manrope',sans-serif" fontSize={12.5}>
                {e.name}
              </text>
            </g>
          );
        })}
      </svg>
      <div style={{ position: 'absolute', left: 18, bottom: 16, display: 'flex', gap: 14, fontSize: 11, color: 'var(--text-faint)' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 14, height: 2, background: '#16A34A', display: 'inline-block' }} />
          Verified
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 14, height: 2, background: '#B45309', display: 'inline-block' }} />
          Needs review
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 14, height: 2, background: '#DC2626', display: 'inline-block' }} />
          Low confidence
        </span>
      </div>
    </div>
  );
}
