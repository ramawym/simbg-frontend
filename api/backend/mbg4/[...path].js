const BACKEND_ORIGIN = process.env.MBG4_BACKEND_URL || 'http://98.82.216.213:8084'

export default async function handler(req, res) {
  // The browser talks to this function on the same Vercel origin. Finish the
  // preflight here instead of forwarding it to Spring, where the proxy's
  // Origin header can be rejected by the backend CORS filter.
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    const requestOrigin = req.headers.origin
    res.setHeader('Access-Control-Allow-Origin', requestOrigin || '*')
    if (requestOrigin) {
      res.setHeader('Access-Control-Allow-Credentials', 'true')
      res.setHeader('Vary', 'Origin')
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || 'Authorization,Content-Type')
    res.setHeader('Access-Control-Max-Age', '600')
    res.end()
    return
  }

  const path = Array.isArray(req.query.path) ? req.query.path.join('/') : (req.query.path || '')
  const query = new URL(req.url, 'http://localhost').search
  const target = `${BACKEND_ORIGIN.replace(/\/$/, '')}/${path}${query}`

  const headers = new Headers()
  for (const [name, value] of Object.entries(req.headers)) {
    if (value && !['host', 'connection', 'content-length', 'origin', 'referer'].includes(name.toLowerCase())) {
      headers.set(name, Array.isArray(value) ? value.join(',') : value)
    }
  }

  const init = { method: req.method, headers, redirect: 'manual' }
  if (!['GET', 'HEAD'].includes(req.method)) {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    init.body = Buffer.concat(chunks)
  }

  try {
    const response = await fetch(target, init)
    res.status(response.status)
    response.headers.forEach((value, name) => {
      if (!['connection', 'transfer-encoding', 'content-encoding'].includes(name.toLowerCase())) {
        res.setHeader(name, value)
      }
    })
    const body = Buffer.from(await response.arrayBuffer())
    res.send(body)
  } catch (error) {
    res.status(502).json({ status: 502, message: 'Backend SIMBG4 tidak dapat dijangkau melalui proxy Vercel' })
  }
}
