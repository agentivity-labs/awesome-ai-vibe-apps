import { useState } from 'react';
import { CATALOG_ITEMS } from './catalogData';
import { CatalogList } from './CatalogList';
import { CatalogGraph } from './CatalogGraph';
import { CatalogDetail } from './CatalogDetail';
import type { CatalogType } from './types';
import './catalog.css';

const FILTERS: { key: CatalogType | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'entity', label: 'Entities' },
  { key: 'metric', label: 'Metrics' },
  { key: 'relationship', label: 'Relationships' },
];

export function CatalogView() {
  const [mode, setMode] = useState<'list' | 'graph'>('list');
  const [filter, setFilter] = useState<CatalogType | 'all'>('all');
  const [selectedId, setSelectedId] = useState(CATALOG_ITEMS[0].id);

  const counts = { all: CATALOG_ITEMS.length, entity: 0, metric: 0, relationship: 0 } as Record<CatalogType | 'all', number>;
  CATALOG_ITEMS.forEach((it) => counts[it.type]++);

  const selected = CATALOG_ITEMS.find((it) => it.id === selectedId);

  function goTo(id: string) {
    setSelectedId(id);
    setMode('list');
    setFilter('all');
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="crumb">theCube / <b>Data Model</b></div>
          <div className="page-title">Data Model</div>
          <div className="page-sub">What the team knows about your data: the tables, how they link, and the definitions it uses.</div>
        </div>
        <div className="board-actions">
          <div className="view-toggle">
            <button className={`view-toggle-btn${mode === 'list' ? ' active' : ''}`} onClick={() => setMode('list')}>
              List
            </button>
            <button className={`view-toggle-btn${mode === 'graph' ? ' active' : ''}`} onClick={() => setMode('graph')}>
              Graph
            </button>
          </div>
        </div>
      </div>
      <div className="page-body">
        <div className="alert-filters">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              className={`filter-chip${filter === f.key ? ' active' : ''}`}
              onClick={() => {
                setFilter(f.key);
                setMode('list');
              }}
            >
              {f.label} ({counts[f.key]})
            </button>
          ))}
        </div>
        <div className="catalog-body">
          {mode === 'graph' ? (
            <>
              <CatalogGraph onSelectEntity={goTo} onSelectRelationship={goTo} />
              <CatalogDetail item={selected} onNavigate={goTo} />
            </>
          ) : (
            <>
              <CatalogList filter={filter} selectedId={selectedId} onSelect={setSelectedId} />
              <CatalogDetail item={selected} onNavigate={goTo} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
