// Shared by the assumption cards and the exports
export const STATUS_OPTIONS = [
  { key: 'open', label: 'Open', active: 'bg-zinc-700 text-zinc-100' },
  { key: 'validated', label: 'Validated', active: 'bg-emerald-500/20 text-emerald-300' },
  { key: 'invalidated', label: 'Invalidated', active: 'bg-red-500/20 text-red-300' },
]

function parseDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '')
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null
}

function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

export function formatDate(iso) {
  const d = parseDate(iso)
  return d ? d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : iso
}

export function isOverdue(iso, status) {
  const d = parseDate(iso)
  return status === 'open' && d !== null && d < startOfToday()
}

export function riskLevel(statuses) {
  const total = statuses.length
  if (total === 0) return null
  const validated = statuses.filter((s) => s === 'validated').length
  const invalidated = statuses.filter((s) => s === 'invalidated').length
  if (invalidated > 0) return 'revise'
  if (validated === total) return 'low'
  if (validated / total >= 0.5) return 'medium'
  return 'high'
}
