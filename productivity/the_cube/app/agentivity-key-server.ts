import type { Connect, Plugin } from 'vite'

/**
 * The app's small server, inside Vite's own (`npm run dev`, `npm run preview`). It keeps the workspace's API key
 * (`AGENTIVITY_API_KEY`, never `VITE_…`, so that it never reaches the browser).
 * - For each new page it asks the workspace for an anonymous visitor (`POST /agentivity/visitor`). The page talks to the theCube
 *   team as that visitor and never sees the key.
 * - It lets the page read the team's tables (`/agentivity/data/…`, GET only): the four tables of company data and the saved
 *   analyses. A visitor's token reaches no Data Table, so the rows go through here, and only these five tables are opened.
 *
 * Without a key, neither route exists and the app says that no team is connected.
 */
export function agentivityKeyServer(env: Record<string, string>): Plugin {
  const key = env.AGENTIVITY_API_KEY?.trim()
  const instance = (env.VITE_AGENTIVITY_BASE_URL ?? '').replace(/\/+$/, '')
  const fail = (res: Parameters<Connect.NextHandleFunction>[1], e: unknown) => {
    console.error('[agentivity-key-server] request failed:', e instanceof Error ? `${e.message} ${(e.cause as { code?: string } | undefined)?.code ?? ''}` : e)
    res.statusCode = 502
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'instance_unreachable', message: 'The workspace could not be reached.' }))
  }

  const visitor: Connect.NextHandleFunction = async (req, res, next) => {
    if (req.url !== '/agentivity/visitor' || req.method !== 'POST' || !key) return next()
    try {
      const given = await fetch(`${instance}/api/v1/keys/visitors`, { method: 'POST', headers: { Authorization: `Bearer ${key}` } })
      res.statusCode = given.status
      res.setHeader('Content-Type', 'application/json')
      res.end(await given.text())
    } catch (e) { fail(res, e) }
  }

  const norm = (id = '') => id.toLowerCase().replace(/-/g, '')
  // The page only reads: the company data and the saved analyses. The team writes the analyses, never the page.
  const readOnly = new Set(['VITE_CUBE_CUSTOMERS_TABLE_ID', 'VITE_CUBE_SUBSCRIPTIONS_TABLE_ID', 'VITE_CUBE_TICKETS_TABLE_ID', 'VITE_CUBE_MARKETING_TABLE_ID'].map((k) => norm(env[k])).filter(Boolean))
  const library = norm(env.VITE_CUBE_ANALYSES_TABLE_ID)
  const DATA = '/agentivity/data'
  const rows: Connect.NextHandleFunction = async (req, res, next) => {
    if (!key || !req.url?.startsWith(DATA + '/')) return next()
    const path = req.url.slice(DATA.length)
    const m = /^\/api\/v1\/datatables\/([^/?]+)\/rows(\/\d+)?(\?.*)?$/.exec(path)
    const table = m ? norm(decodeURIComponent(m[1]!)) : ''
    const allowed = m && req.method === 'GET' && (readOnly.has(table) || (!!library && table === library))
    if (!allowed) { res.statusCode = 403; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ error: 'not_allowed', message: 'The app does not open this.' })); return }
    try {
      const body = req.method === 'POST' || req.method === 'PUT' ? await new Promise<string>((ok) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => ok(b)) }) : undefined
      const given = await fetch(`${instance}${path}`, { method: req.method, body, headers: { Authorization: `Bearer ${key}`, ...(body ? { 'Content-Type': 'application/json' } : {}) } })
      res.statusCode = given.status
      given.headers.forEach((v, k) => { if (!['content-encoding', 'content-length', 'transfer-encoding', 'connection'].includes(k)) res.setHeader(k, v) })
      res.end(Buffer.from(await given.arrayBuffer()))
    } catch (e) { fail(res, e) }
  }

  return {
    name: 'agentivity-key-server',
    // The page asks for a visitor, and uses the tables, only when this server has a key to ask with.
    config: () => ({ define: { __AGENTIVITY_KEY__: JSON.stringify(Boolean(key && instance)) } }),
    configureServer: (server) => { server.middlewares.use(visitor); server.middlewares.use(rows) },
    configurePreviewServer: (server) => { server.middlewares.use(visitor); server.middlewares.use(rows) },
  }
}
