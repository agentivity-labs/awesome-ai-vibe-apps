export function formatByUnit(unit, value) {
  switch (unit) {
    case 'percent':
      return `${Number(value).toFixed(1)}%`;
    case 'currencyK':
      return value >= 1000 ? `€${(value / 1000).toFixed(2)}M` : `€${Math.round(value)}K`;
    case 'ratio':
      return `${Number(value).toFixed(1)}x`;
    case 'text':
      return String(value);
    case 'count':
    default:
      return `${Math.round(value)}`;
  }
}
