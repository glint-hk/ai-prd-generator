/**
 * Keeps other people's sites and scripts from spending this app's AI quota.
 * Files starting with "_" are not served as functions by Vercel.
 *
 * The counter lives in this instance's memory, so it is a brake on bursts, not an exact quota:
 * also set a daily cap on the key itself in Google AI Studio.
 */
const WINDOW_MS = 60_000
const MAX_KEYS = 5_000
const hits = new Map()

const header = (req, name) => {
  const v = req.headers?.[name]
  return Array.isArray(v) ? v[0] : v
}

/** Browsers always send Origin on a POST. Anything from another site is refused. */
function isSameSite(req) {
  const origin = header(req, 'origin')
  if (!origin) return header(req, 'sec-fetch-site') !== 'cross-site'
  try {
    return new URL(origin).host === (header(req, 'x-forwarded-host') || header(req, 'host'))
  } catch {
    return false
  }
}

// Vercel sets x-real-ip itself; the left end of x-forwarded-for can be written by the caller
const clientOf = (req) => header(req, 'x-real-ip') || req.socket?.remoteAddress || 'unknown'

function secondsToWait(key, limit, now = Date.now()) {
  if (hits.size > MAX_KEYS) for (const [k, times] of hits) if (now - times.at(-1) > WINDOW_MS) hits.delete(k)
  const recent = (hits.get(key) || []).filter((t) => now - t < WINDOW_MS)
  if (recent.length >= limit) return Math.ceil((WINDOW_MS - (now - recent[0])) / 1000)
  recent.push(now)
  hits.set(key, recent)
  return 0
}

/** Answers the request itself and returns false if it may not go on. */
function allow(req, res, { perMinute = 10 } = {}) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    res.status(405).json({ error: 'Method not allowed. Use POST.' })
    return false
  }
  if (!isSameSite(req)) {
    res.status(403).json({ error: 'This request came from another site.' })
    return false
  }
  const wait = secondsToWait(clientOf(req), perMinute)
  if (wait > 0) {
    res.setHeader('Retry-After', String(wait))
    res.status(429).json({ error: `Too many requests. Please try again in ${wait} seconds.` })
    return false
  }
  return true
}

/** Vercel parses the body when it is first read, and throws if it isn't valid JSON. */
function bodyOf(req) {
  try {
    const body = req.body
    return body && typeof body === 'object' && !Array.isArray(body) ? body : null
  } catch {
    return null
  }
}

module.exports = { allow, bodyOf }
