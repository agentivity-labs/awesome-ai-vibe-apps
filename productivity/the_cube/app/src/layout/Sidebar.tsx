import { CubeLogo } from './CubeLogo';
import './sidebar.css';

const NAV_GROUPS: { label: string; items: { key: string; label: string; dot?: boolean }[] }[] = [
  { label: 'Analyze', items: [{ key: 'analyse', label: 'Analyze' }, { key: 'library', label: 'Library' }] },
  { label: 'Data', items: [{ key: 'sources', label: 'Data Sources' }, { key: 'catalog', label: 'Data Model' }] },
  { label: 'Agents', items: [{ key: 'team', label: 'Team' }] },
];

export function Sidebar({
  activeView = 'analyse',
  onSelect,
}: {
  activeView?: string;
  onSelect?: (key: string) => void;
}) {
  return (
    <div className="nav">
      <div className="nav-brand">
        <div className="cube-mark">
          <CubeLogo />
        </div>
        <div className="brand-name">
          the<b>Cube</b>
        </div>
      </div>

      <div className="nav-scroll">
        {NAV_GROUPS.map((group) => (
          <div className="nav-group" key={group.label}>
            <div className="nav-group-label">{group.label}</div>
            {group.items.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`nav-item${item.key === activeView ? ' active' : ''}`}
                onClick={() => onSelect?.(item.key)}
              >
                <span className="label">{item.label}</span>
                {item.dot && <span className="nav-dot" />}
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className="nav-footer">
        <div className="avatar">You</div>
        <div>
          <div className="user-name">Visitor</div>
          <div className="user-sub">No account needed</div>
        </div>
      </div>
    </div>
  );
}
