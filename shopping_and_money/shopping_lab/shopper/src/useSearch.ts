import { useCallback, useEffect, useState } from 'react';
import { useAgentivityClient } from '@agentivity-labs/sdk-react';
import { TABLES, rowsOf, searchRow, type Row } from './agentivity';

/** Everything the team filed for one search: the brief, the products, the comparison, the store reports. */
export function useSearch(searchId: string) {
  const client = useAgentivityClient();
  const [data, setData] = useState<{ search?: Row; products: Row[]; comparison: Row[]; reports: Row[] }>();
  const [error, setError] = useState<string>();
  const reload = useCallback(() => {
    Promise.all([
      searchRow(client, searchId),
      rowsOf(client, TABLES.products, searchId),
      rowsOf(client, TABLES.comparison, searchId).catch(() => [] as Row[]),
      rowsOf(client, TABLES.reports, searchId).catch(() => [] as Row[]),
    ]).then(([search, products, comparison, reports]) => setData({ search, products, comparison, reports }))
      .catch((e) => setError(String(e?.message ?? e)));
  }, [client, searchId]);
  useEffect(reload, [reload]);
  return { ...data, loaded: !!data, error, reload };
}

/** The scored products, best first; the others, with the reason they were left out. */
export const scoredOf = (products: Row[] = []) => products.filter((p) => p.score != null && !p.excluded_reason).sort((a, b) => Number(a.rank ?? 99) - Number(b.rank ?? 99));
export const leftOut = (products: Row[] = []) => products.filter((p) => p.excluded_reason);
