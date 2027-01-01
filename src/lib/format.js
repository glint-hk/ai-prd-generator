import { STATUS_OPTIONS, formatDate, riskLevel } from './risk'

const LEVEL = { high: 'High', medium: 'Medium', low: 'Low', revise: 'Needs revision' }
const p = (text) => ({ kind: 'p', text })
const li = (text) => ({ kind: 'li', text })
const sub = (label, text) => (text ? [{ kind: 'sub', text: `${label}: ${text}` }] : [])
const withDetail = (a, b) => li(b ? `${a}: ${b}` : a)

/** The document once, as [title, lines] pairs. Both exports are rendered from it, so they can't drift apart. */
function sections(prd, revision, review) {
  const out = []
  const add = (title, lines) => lines.length && out.push([title, lines])
  const impact = prd.existingProductImpact
  const statuses = prd.assumptions.map((a, i) => review[i]?.status || a.status)
  const level = riskLevel(statuses)
  const stack = prd.recommendedStack

  add(`What changed in revision ${revision}`, (prd.changeLog || []).map(li))
  add('Problem statement', [p(prd.problemStatement.headline), p(prd.problemStatement.context)])
  add('Target user', [p(prd.targetUser.primary), ...prd.targetUser.painPoints.map(li)])
  if (impact) {
    add('Impact on existing product', [
      ...impact.builtOn.map((b) => li(`Builds on: ${b}`)),
      ...impact.dependencies.map((d) => withDetail(`Dependency: ${d.item}`, d.impact)),
      ...impact.affectedWorkflows.map((w) => withDetail(`Affected workflow: ${w.workflow}`, w.change)),
      ...impact.edgeCases.map((e) => li(`Edge case: ${e}`)),
      ...impact.contextGaps.map((g) => li(`Confirm with engineering: ${g}`)),
    ])
  }
  add('Core features', prd.coreFeatures.flatMap((f) => [withDetail(`[${f.priority}] ${f.name}`, f.description), ...sub('Why', f.rationale)]))
  add('Success metrics', prd.successMetrics.flatMap((m) => [withDetail(m.metric, m.target), ...sub('Why', m.why)]))
  add('Assumptions to test', [
    ...(level ? [p(`Risk level: ${LEVEL[level]} (${statuses.filter((s) => s === 'validated').length} of ${statuses.length} validated)`)] : []),
    ...prd.assumptions.flatMap((a, i) => [
      li(`[${STATUS_OPTIONS.find((o) => o.key === statuses[i])?.label || 'Open'}] ${a.riskType} risk: ${a.assumption}`),
      ...sub('Test', a.validationMethod),
      ...sub('Owner', a.owner),
      ...sub('Validate by', a.validateBy && formatDate(a.validateBy)),
      ...sub('PM note', review[i]?.note?.trim()),
    ]),
  ])
  add('Out of scope', prd.outOfScope.map(li))
  add('Open questions', prd.openQuestions.flatMap((q) => [li(q.question), ...sub('Why it matters', q.why)]))
  add('Recommended stack', [
    ...[['Frontend', stack.frontend], ['Backend', stack.backend], ['Database', stack.database], ['Key integrations', stack.keyIntegrations.join(', ')]]
      .filter(([, v]) => v)
      .map(([k, v]) => li(`${k}: ${v}`)),
  ])
  add('Sprint 1 goal', [p(prd.sprintOneGoal)])
  return out
}

const title = (prd, revision) => `${prd.productName}${revision > 1 ? ` (Revision ${revision})` : ''}`
const CREDIT = 'Made with PRD Studio, hrishikeshkumar.me'

export function toText({ prd, revision, review }) {
  const mark = { p: '', li: '• ', sub: '  ' }
  const body = sections(prd, revision, review).map(([t, lines]) => [t.toUpperCase(), ...lines.map((l) => mark[l.kind] + l.text)].join('\n'))
  return [`PRODUCT REQUIREMENTS DOCUMENT\n${title(prd, revision)}\n${prd.oneLiner}`, ...body, CREDIT].join('\n\n')
}

export function toMarkdown({ prd, revision, review }) {
  const mark = { p: '', li: '- ', sub: '  - ' }
  const body = sections(prd, revision, review).map(([t, lines]) => {
    const text = lines.map((l, i) => `${mark[l.kind]}${l.text}${l.kind === 'p' && i < lines.length - 1 ? '\n' : ''}`).join('\n')
    return `## ${t}\n\n${text}`
  })
  return [`# ${title(prd, revision)}`, `_${prd.oneLiner}_`, ...body, '---', CREDIT].join('\n\n') + '\n'
}

export const fileName = (prd, revision) =>
  `${prd.productName.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'product'}-prd-r${revision}.md`
