import { CATALOG_ITEMS } from './catalogData';
import { CONFIDENCE_LABEL, type CatalogType } from './types';

export function CatalogList({
  filter,
  selectedId,
  onSelect,
}: {
  filter: CatalogType | 'all';
  selectedId: string | undefined;
  onSelect: (id: string) => void;
}) {
  const items = CATALOG_ITEMS.filter((it) => filter === 'all' || it.type === filter);

  return (
    <div className="catalog-list-col">
      {items.map((it) => (
        <div
          key={it.id}
          className={`catalog-item${it.id === selectedId ? ' selected' : ''}`}
          onClick={() => onSelect(it.id)}
        >
          <div className="catalog-item-top">
            <span className="catalog-type-tag">{it.type}</span>
            <span className={`confidence-badge confidence-${it.confidence}`}>{CONFIDENCE_LABEL[it.confidence]}</span>
          </div>
          <div className="catalog-item-name">{it.name}</div>
          <div className="catalog-item-sources">{it.sources.join(' · ')}</div>
        </div>
      ))}
    </div>
  );
}
