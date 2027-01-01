import { cleanComments } from './share.js'

const KEY = 'prd-studio:v1'

/** Work is kept in this browser only, so a refresh or a closed tab loses nothing. */
export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY))
    if (!s || typeof s !== 'object') return {}
    const d = s.doc
    const usable = d && typeof d.prd?.productName === 'string' && Array.isArray(d.prd.assumptions) && Array.isArray(d.prd.coreFeatures) &&
      Array.isArray(d.review) && d.review.length === d.prd.assumptions.length
    return {
      idea: typeof s.idea === 'string' ? s.idea : '',
      context: typeof s.context === 'string' ? s.context : '',
      doc: usable ? { ...d, comments: cleanComments(d.comments) } : null,
    }
  } catch {
    return {}
  }
}

export function save(state) {
  try {
    if (state.idea || state.context || state.doc) localStorage.setItem(KEY, JSON.stringify(state))
    else localStorage.removeItem(KEY)
  } catch {
    /* storage is full or blocked: the app still works for this visit */
  }
}
