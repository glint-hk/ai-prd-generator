import { cleanComments } from './share.js'

const KEY = 'prd-studio:v1'
export const MAX_DOCS = 20

const list = (x) => Array.isArray(x)
const clean = (d) =>
  d && typeof d.prd?.productName === 'string' && list(d.prd.assumptions) && list(d.prd.coreFeatures) && list(d.review) && d.review.length === d.prd.assumptions.length
    ? { ...d, id: typeof d.id === 'string' ? d.id : 'first', at: Number.isFinite(d.at) ? d.at : 0, idea: String(d.idea ?? ''), context: String(d.context ?? ''), comments: cleanComments(d.comments) }
    : null

/** The PRDs with this one in its place, newest first. */
export const keep = (docs, doc) => (doc ? [doc, ...docs.filter((d) => d.id !== doc.id)].sort((a, b) => b.at - a.at).slice(0, MAX_DOCS) : docs)

/** Work is kept in this browser only, so a refresh or a closed tab loses nothing. */
export function load(storage = localStorage) {
  try {
    const s = JSON.parse(storage.getItem(KEY))
    if (!s || typeof s !== 'object') return { docs: [] }
    const doc = clean(s.doc)
    return {
      idea: typeof s.idea === 'string' ? s.idea : '',
      context: typeof s.context === 'string' ? s.context : '',
      doc,
      docs: keep((list(s.docs) ? s.docs : []).map(clean).filter(Boolean), doc),
    }
  } catch {
    return { docs: [] }
  }
}

export function save({ idea, context, doc, docs }, storage = localStorage) {
  if (!idea && !context && !doc && !docs.length) return storage.removeItem(KEY)
  // When storage is full, the oldest PRDs make room for the one being worked on
  for (let n = docs.length; n >= 0; n = n > 0 ? Math.floor(n / 2) : -1) {
    try {
      return storage.setItem(KEY, JSON.stringify({ idea, context, doc, docs: docs.slice(0, n).filter((d) => d.id !== doc?.id) }))
    } catch {
      /* try again with fewer; if storage is blocked, the app still works for this visit */
    }
  }
}
