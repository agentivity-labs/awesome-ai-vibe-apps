import { useCallback, useEffect, useState } from 'react';
import { useAgentivityClient } from '@agentivity-labs/sdk-react';
import type { Row } from './agentivity';

/** The rows of a table of the team, read again with `reload()`. */
export function useRows(tableId: string, orderBy = 'createdAt desc') {
  const client = useAgentivityClient();
  const [rows, setRows] = useState<Row[]>();
  const [error, setError] = useState<string>();
  const reload = useCallback(() => {
    client.dataTables.listRowsPage(tableId, { orderBy, limit: 500 }).then((p) => setRows(p.rows)).catch((e) => setError(String(e?.message ?? e)));
  }, [client, tableId, orderBy]);
  useEffect(reload, [reload]);
  return { rows, error, reload };
}
