import { useCallback, useEffect, useState } from 'react';
import { TABLES, tables, text, type Row } from './agentivity';
import type { Shopper } from './SignIn';
import { DEMO, demoTables } from './demo';

// The table's columns, as the Assistant named them on agl; the app works with the names on the right.
const COLUMNS: Record<string, string> = {
  'product id': 'product_id', 'search id': 'search_id', 'image address': 'image_url', 'best price': 'best_price',
  'best store': 'best_store', 'saved at': 'saved_at',
};
const fromTable = (r: Row): Row => Object.fromEntries(Object.entries(r).map(([k, v]) => [COLUMNS[k] ?? k, v])) as Row;
const toTable = (d: Record<string, unknown>) => {
  const back = Object.fromEntries(Object.entries(COLUMNS).map(([a, b]) => [b, a]));
  return Object.fromEntries(Object.entries(d).map(([k, v]) => [back[k] ?? k, v]));
};

/** The shopper's saved products (shopping_saved, written by this app only, one row a product). */
export function useSaved(me: Shopper) {
  const [rows, setRows] = useState<Row[]>();
  const [error, setError] = useState<string>();
  const reload = useCallback(() => {
    if (DEMO) { setRows([...demoTables.saved()]); return; }
    if (!TABLES.saved) { setRows([]); setError('The saved products table is not set in the app.'); return; }
    tables.listRowsPage(TABLES.saved, { where: [{ column: 'user', op: '=', value: me.email }], orderBy: 'id desc', limit: 300 })
      .then((p) => setRows(p.rows.map(fromTable).filter((r) => text(r.user) === me.email))).catch((e) => setError(String(e?.message ?? e)));
  }, [me.email]);
  useEffect(reload, [reload]);

  const savedRow = (productId: number | string) => rows?.find((r) => text(r.product_id) === String(productId));
  async function toggle(product: Row, search?: Row) {
    const had = savedRow(product.id);
    try {
      if (had) {
        setRows((rs) => rs?.filter((r) => r.id !== had.id));
        if (DEMO) demoTables.unsave(had.id); else await tables.deleteRow(TABLES.saved, had.id);
      } else {
        const data = {
          user: me.email, product_id: product.id, search_id: text(product.search_id), name: text(product.name),
          image_url: text(product.best_image_url), best_price: product.best_price ?? null, currency: text(search?.currency) || 'USD',
          best_store: text(product.best_store), score: product.score ?? null, category: text(search?.category) || text(search?.product),
          saved_at: new Date().toISOString(),
        };
        const row = DEMO ? demoTables.save(data) : fromTable(await tables.insertRow(TABLES.saved, toTable(data)));
        setRows((rs) => [row, ...(rs ?? [])]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      reload();
    }
  }
  return { rows, error, reload, savedRow, toggle };
}
export type Saved = ReturnType<typeof useSaved>;
