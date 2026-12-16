import { CATALOG_ITEMS } from './catalogData';
import { CONFIDENCE_LABEL, type CatalogItem } from './types';

export function CatalogDetail({ item, onNavigate }: { item: CatalogItem | undefined; onNavigate: (id: string) => void }) {
  if (!item) return <div className="catalog-detail" />;

  const header = (
    <div className="catalog-detail-head">
      <div>
        <span className="catalog-type-tag">{item.type}</span>
        <div className="catalog-detail-title">{item.name}</div>
      </div>
      <span className={`confidence-badge confidence-${item.confidence}`}>{CONFIDENCE_LABEL[item.confidence]}</span>
    </div>
  );

  if (item.type === 'relationship') {
    return (
      <div className="catalog-detail">
        {header}
        <div className="catalog-detail-desc">{item.desc}</div>
        <div className="catalog-detail-label">Lineage</div>
        <div className="lineage">
          <div className="lineage-node">{item.nodeA}</div>
          <div className="lineage-link">
            <div className="lineage-line" />
            <span className="lineage-key">{item.joinKey.split(' (')[0]}</span>
          </div>
          <div className="lineage-node">{item.nodeB}</div>
        </div>
        <div className="catalog-detail-label">Join key</div>
        <div className="catalog-detail-desc">{item.joinKey}</div>
      </div>
    );
  }

  if (item.type === 'metric') {
    const entity = CATALOG_ITEMS.find((it) => it.id === item.relatedEntity);
    return (
      <div className="catalog-detail">
        {header}
        <div className="catalog-detail-desc">{item.desc}</div>
        <div className="catalog-detail-label">Sources</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22 }}>
          {item.sources.map((s) => (
            <span className="pill" key={s}>
              <span className="dot" />
              {s}
            </span>
          ))}
        </div>
        {entity && (
          <>
            <div className="catalog-detail-label">Built on</div>
            <div style={{ marginBottom: 22 }}>
              <button className="catalog-pill-link" onClick={() => onNavigate(entity.id)}>
                {entity.name} →
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  const relatedMetrics = CATALOG_ITEMS.filter((it) => it.type === 'metric' && it.relatedEntity === item.id);
  return (
    <div className="catalog-detail">
      {header}
      <div className="catalog-detail-desc">{item.desc}</div>
      <div className="catalog-detail-label">Sources</div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22 }}>
        {item.sources.map((s) => (
          <span className="pill" key={s}>
            <span className="dot" />
            {s}
          </span>
        ))}
      </div>
      {relatedMetrics.length > 0 && (
        <>
          <div className="catalog-detail-label">Metrics built on this entity</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22 }}>
            {relatedMetrics.map((m) => (
              <button className="catalog-pill-link" key={m.id} onClick={() => onNavigate(m.id)}>
                {m.name} →
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
