/**
 * Share links. The document travels inside the link, after the "#", which browsers never send to a
 * server: nothing is stored online, and only people who have the link can read it. Comments come back the same way.
 *
 * Anyone can write such a link, so everything read from one is rebuilt as plain text and short lists.
 */
const MAX_LINK_CHARS = 200_000
const MAX_JSON_BYTES = 400_000 // a small link can unpack into something enormous
export const MAX_COMMENT_CHARS = 600
const MAX_COMMENTS = 60

const text = (v, max = 1500) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const list = (v, max = 12) => (Array.isArray(v) ? v.map((x) => text(x)).filter(Boolean).slice(0, max) : [])
const rows = (v, key, fields) =>
  (Array.isArray(v) ? v : [])
    .filter((x) => text(x?.[key]))
    .slice(0, 12)
    .map((x) => Object.fromEntries([key, ...fields].map((f) => [f, text(x[f])])))
const oneOf = (v, options) => (options.includes(v) ? v : options[0])
const STATUSES = ['open', 'validated', 'invalidated']

function cleanPrd(p) {
  const impact = p?.existingProductImpact && {
    builtOn: list(p.existingProductImpact.builtOn),
    dependencies: rows(p.existingProductImpact.dependencies, 'item', ['impact']),
    affectedWorkflows: rows(p.existingProductImpact.affectedWorkflows, 'workflow', ['change']),
    edgeCases: list(p.existingProductImpact.edgeCases),
    contextGaps: list(p.existingProductImpact.contextGaps),
  }
  const changeLog = list(p?.changeLog)
  return {
    productName: text(p?.productName, 120),
    oneLiner: text(p?.oneLiner),
    problemStatement: { headline: text(p?.problemStatement?.headline), context: text(p?.problemStatement?.context) },
    targetUser: { primary: text(p?.targetUser?.primary), painPoints: list(p?.targetUser?.painPoints) },
    coreFeatures: rows(p?.coreFeatures, 'name', ['description', 'priority', 'rationale']).map((f) => ({ ...f, priority: oneOf(f.priority, ['P2', 'P1', 'P0']) })),
    successMetrics: rows(p?.successMetrics, 'metric', ['target', 'why']),
    assumptions: rows(p?.assumptions, 'assumption', ['riskType', 'validationMethod', 'owner', 'validateBy', 'status']).map((a) => ({
      ...a,
      riskType: oneOf(a.riskType, ['Value', 'Usability', 'Feasibility', 'Viability']),
      status: oneOf(a.status, STATUSES),
    })),
    outOfScope: list(p?.outOfScope),
    openQuestions: rows(p?.openQuestions, 'question', ['why']),
    recommendedStack: {
      frontend: text(p?.recommendedStack?.frontend),
      backend: text(p?.recommendedStack?.backend),
      database: text(p?.recommendedStack?.database),
      keyIntegrations: list(p?.recommendedStack?.keyIntegrations),
    },
    sprintOneGoal: text(p?.sprintOneGoal),
    ...(impact && { existingProductImpact: impact }),
    ...(changeLog.length > 0 && { changeLog }),
  }
}

const revisionOf = (v) => (Number.isInteger(v) && v > 0 && v < 1000 ? v : 1)

export const cleanComments = (v) =>
  (Array.isArray(v) ? v : [])
    .map((c) => ({ name: text(c?.name, 60) || 'Someone', section: text(c?.section, 60), text: text(c?.text, MAX_COMMENT_CHARS), ...(c?.used === true && { used: true }) }))
    .filter((c) => c.section && c.text)
    .slice(0, MAX_COMMENTS)

const through = async (bytes, stream, max = Infinity) => {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader()
  const chunks = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > max) {
      await reader.cancel()
      throw new Error('too large')
    }
    chunks.push(value)
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer())
}

async function pack(value) {
  const bytes = await through(new TextEncoder().encode(JSON.stringify(value)), new CompressionStream('deflate-raw'))
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

async function unpack(packed) {
  if (packed.length > MAX_LINK_CHARS) throw new Error('too large')
  const bytes = Uint8Array.from(atob(packed.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
  return JSON.parse(new TextDecoder().decode(await through(bytes, new DecompressionStream('deflate-raw'), MAX_JSON_BYTES)))
}

/** The idea, the product context and the feedback box are private working notes, so they stay out of the link. */
export const prdHash = async ({ prd, revision, review }) =>
  `#prd=${await pack({ prd: cleanPrd(prd), revision, review: review.map(({ status, note }) => ({ status, note: note.trim() })) })}`

export const commentsHash = async ({ prd, revision }, comments) =>
  `#comments=${await pack({ product: prd.productName, revision, comments: comments.map(({ name, section, text: t }) => ({ name, section, text: t })) })}`

export const isShareHash = (hash) => /^#(prd|comments)=/.test(hash)

/** What a link holds: {kind: 'prd', doc}, {kind: 'comments', product, revision, comments} or {kind: 'broken'}. */
export async function readHash(hash) {
  const [, kind, packed] = /^#(prd|comments)=([\w-]+)$/.exec(hash) || []
  try {
    const data = await unpack(packed)
    const revision = revisionOf(data.revision)
    if (kind === 'comments') {
      const comments = cleanComments(data.comments)
      const product = text(data.product, 120)
      if (!comments.length || !product) return { kind: 'broken' }
      return { kind, product, revision, comments }
    }
    const prd = cleanPrd(data.prd)
    if (!prd.productName) return { kind: 'broken' }
    const review = prd.assumptions.map((a, i) => ({ status: oneOf(data.review?.[i]?.status, [a.status, ...STATUSES]), note: text(data.review?.[i]?.note, 500) }))
    return { kind, doc: { prd, revision, review } }
  } catch {
    return { kind: 'broken' }
  }
}

/** Adds the ones not already there, so opening the same link twice changes nothing. */
export function mergeComments(current, incoming) {
  const key = (c) => JSON.stringify([c.name, c.section, c.text])
  const known = new Set(current.map(key))
  return [...current, ...incoming.filter((c) => !known.has(key(c)) && known.add(key(c)))]
}
