import type { Connect, Plugin } from 'vite'

/**
 * The app's small server, inside Vite's own (`npm run dev`, `npm run preview`): it keeps the API key of the workspace
 * (`AGENTIVITY_API_KEY`, never `VITE_…`, so that it never reaches the browser) and asks the instance for a new anonymous visitor
 * for each new page (`POST /agentivity/visitor`), and reads and writes the app's Data Tables (`/agentivity/data/…`). The page
 * keeps its visitor between visits; it never sees the key.
 *
 * Without a key (a workspace that does not ask to sign in), there is no such route, and the page talks to the instance as is.
 */
export function agentivityKeyServer(env: Record<string, string>): Plugin {
  const key = env.AGENTIVITY_API_KEY?.trim()
  const instance = (env.VITE_AGENTIVITY_BASE_URL ?? '').replace(/\/+$/, '')

  const visitor: Connect.NextHandleFunction = async (req, res, next) => {
    if (req.url !== '/agentivity/visitor' || req.method !== 'POST' || !key) return next()
    try {
      const given = await fetch(`${instance}/api/v1/keys/visitors`, { method: 'POST', headers: { Authorization: `Bearer ${key}` } })
      res.statusCode = given.status
      res.setHeader('Content-Type', 'application/json')
      res.end(await given.text())
    } catch {
      res.statusCode = 502
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: 'instance_unreachable', message: 'The workspace could not be reached.' }))
    }
  }

  // The rows of the app's Data Tables. A visitor's token reaches no Data Table: the tables stay with the key, here. Only the app's
  // own tables pass, read-only, except the saved products, which the app also writes and deletes.
  const norm = (id = '') => id.toLowerCase().replace(/-/g, '')
  const readable = new Set(['VITE_SEARCHES_TABLE_ID', 'VITE_STORE_REPORTS_TABLE_ID', 'VITE_PRODUCTS_TABLE_ID', 'VITE_COMPARISON_TABLE_ID', 'VITE_SAVED_TABLE_ID'].map((k) => norm(env[k])).filter(Boolean))
  const writable = norm(env.VITE_SAVED_TABLE_ID)
  const DATA = '/agentivity/data'
  const rows: Connect.NextHandleFunction = async (req, res, next) => {
    if (!key || !req.url?.startsWith(DATA + '/')) return next()
    const path = req.url.slice(DATA.length)
    const m = /^\/api\/v1\/datatables\/([^/?]+)\/rows(\/\d+)?(\?.*)?$/.exec(path)
    const table = m ? norm(decodeURIComponent(m[1]!)) : ''
    const allowed = m && readable.has(table) && (req.method === 'GET' || (table === writable && (req.method === 'POST' ? !m[2] : req.method === 'DELETE' && !!m[2])))
    if (!allowed) { res.statusCode = 403; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ error: 'not_allowed', message: 'The app does not open this.' })); return }
    try {
      const body = req.method === 'POST' ? await new Promise<string>((ok) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => ok(b)) }) : undefined
      const given = await fetch(`${instance}${path}`, { method: req.method, body, headers: { Authorization: `Bearer ${key}`, ...(body ? { 'Content-Type': 'application/json' } : {}) } })
      res.statusCode = given.status
      given.headers.forEach((v, k) => { if (!['content-encoding', 'content-length', 'transfer-encoding', 'connection'].includes(k)) res.setHeader(k, v) })
      res.end(Buffer.from(await given.arrayBuffer()))
    } catch {
      res.statusCode = 502
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: 'instance_unreachable', message: 'The workspace could not be reached.' }))
    }
  }

  return {
    name: 'agentivity-key-server',
    // The page asks its visitor of this server only when there is a key to ask with.
    config: () => ({ define: { __AGENTIVITY_DEMO__: JSON.stringify(Boolean(key)) } }),
    configureServer: (server) => { server.middlewares.use(visitor); server.middlewares.use(rows) },
    configurePreviewServer: (server) => { server.middlewares.use(visitor); server.middlewares.use(rows) },
  }
}
