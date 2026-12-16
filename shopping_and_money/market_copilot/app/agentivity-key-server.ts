import type { Connect, Plugin } from 'vite'

/**
 * The app's small server, inside Vite's own (`npm run dev`, `npm run preview`). It keeps the workspace's API key
 * (`AGENTIVITY_API_KEY`, never `VITE_…`, so that it never reaches the browser).
 * - For each new page it asks the workspace for an anonymous visitor (`POST /agentivity/visitor`). The page talks to the Market
 *   Copilot team as that visitor and never sees the key.
 * - It reads and writes the rows of the team's four tables (`/agentivity/data/…`): saved analyses, their versions, comments and
 *   alerts. A visitor's token reaches no Data Table, so the rows go through here, and only these four tables are opened.
 *
 * Without a key, neither route exists: the chat shows the computed facts and the app keeps its analyses in the browser.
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
  const open = new Set(['VITE_MC_ANALYSES_TABLE_ID', 'VITE_MC_VERSIONS_TABLE_ID', 'VITE_MC_COMMENTS_TABLE_ID', 'VITE_MC_ALERTS_TABLE_ID'].map((k) => norm(env[k])).filter(Boolean))
  const DATA = '/agentivity/data'
  const rows: Connect.NextHandleFunction = async (req, res, next) => {
    if (!key || !req.url?.startsWith(DATA + '/')) return next()
    const path = req.url.slice(DATA.length)
    const m = /^\/api\/v1\/datatables\/([^/?]+)\/rows(\/\d+)?(\?.*)?$/.exec(path)
    const one = !!m?.[2]
    const allowed = m && open.has(norm(decodeURIComponent(m[1]!))) &&
      (req.method === 'GET' || (req.method === 'POST' && !one) || ((req.method === 'PUT' || req.method === 'DELETE') && one))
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
