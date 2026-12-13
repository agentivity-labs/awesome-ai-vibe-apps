import { useCallback, useEffect, useState } from 'react';
import { type DataTableCondition } from '@agentivity-labs/sdk-react';
import { tables, type Row } from './agentivity';

/** Rows of one of the team's tables, read again with `reload()` (and every `every` ms when given). */
export function useRows(tableId: string, where?: DataTableCondition[], orderBy = 'id', every?: number) {
  const [rows, setRows] = useState<Row[]>();
  const [error, setError] = useState<string>();
  const key = JSON.stringify(where ?? []);
  const reload = useCallback(() => {
    if (!tableId) { setError('This table is not set in the app.'); setRows([]); return; }
    tables.listRowsPage(tableId, { where: JSON.parse(key), orderBy, limit: 300 }).then((p) => setRows(p.rows)).catch((e) => setError(String(e?.message ?? e)));
  }, [tableId, key, orderBy]);
  useEffect(() => {
    reload();
    if (!every) return;
    const t = setInterval(reload, every);
    return () => clearInterval(t);
  }, [reload, every]);
  return { rows, error, reload };
}
