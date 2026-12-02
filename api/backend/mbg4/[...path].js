const BACKEND_ORIGIN = process.env.MBG4_BACKEND_URL || 'http://98.82.216.213:8084'

export default async function handler(req, res) {
  const path = Array.isArray(req.query.path) ? req.query.path.join('/') : (req.query.path || '')
  const query = new URL(req.url, `https://${req.headers.host}`).search
  const target = `${BACKEND_ORIGIN.replace(/\/$/, '')}/${path}${query}`

  const headers = new Headers()
  for (const [name, value] of Object.entries(req.headers)) {
    if (value && !['host', 'connection', 'content-length'].includes(name.toLowerCase())) {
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
