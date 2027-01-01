import { useId, useState } from 'react'
import {
  FlaskConical,
  Gauge,
  MessageSquarePlus,
  MessageSquare,
  CalendarClock,
  UserRound,
  Wand2,
} from 'lucide-react'
import SectionCard from './SectionCard'
import { STATUS_OPTIONS, formatDate, isOverdue, riskLevel } from '../lib/risk'

// Marty Cagan's four product risks (Inspired)
export const RISK_TYPES = [
  { key: 'Value', question: 'Will customers buy or choose to use it?' },
  { key: 'Usability', question: 'Can users figure out how to use it?' },
  { key: 'Feasibility', question: 'Can we build it with what we have?' },
  { key: 'Viability', question: 'Does it work for the business?' },
]

const RISK_STYLES = {
  Value: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/25',
  Usability: 'bg-sky-500/15 text-sky-300 border-sky-500/25',
  Feasibility: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/25',
  Viability: 'bg-teal-500/15 text-teal-300 border-teal-500/25',
}


const LEVEL_STYLES = {
  high: { label: 'High risk', cls: 'text-red-300 bg-red-500/10 border-red-500/25' },
  medium: { label: 'Medium risk', cls: 'text-amber-300 bg-amber-500/10 border-amber-500/25' },
  low: { label: 'Low risk', cls: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25' },
  revise: { label: 'Needs revision', cls: 'text-red-300 bg-red-500/10 border-red-500/25' },
}

export function RiskBadge({ riskType }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold tracking-wide ${RISK_STYLES[riskType] || RISK_STYLES.Value}`}>
      {riskType} risk
    </span>
  )
}

/* ── At-a-glance risk summary, shown near the top of the PRD ── */
export function RiskSummary({ assumptions, review }) {
  const statuses = assumptions.map((a, i) => review[i]?.status || a.status)
  const level = riskLevel(statuses)
  if (!level) return null

  const validated = statuses.filter((s) => s === 'validated').length
  const invalidated = statuses.filter((s) => s === 'invalidated').length
  const overdue = assumptions.filter((a, i) => isOverdue(a.validateBy, statuses[i])).length
  const { label, cls } = LEVEL_STYLES[level]

  return (
    <a
      href="#assumptions"
      onClick={(e) => {
        e.preventDefault() // a shared document lives in the address, so the address must not change
        document.getElementById('assumptions')?.scrollIntoView()
      }}
      className="block rounded-[22px] border border-zinc-800 surface p-6 hover:border-indigo-400/25 transition-colors duration-300"
    >
      <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
        <div className="flex items-center gap-2.5">
          <Gauge size={15} className="text-indigo-400" />
          <h2 className="eyebrow text-zinc-400">PRD risk level</h2>
          <span className={`px-2 py-0.5 rounded-md border text-[11px] font-bold tracking-wide ${cls}`}>{label}</span>
        </div>
        <p className="text-xs text-zinc-500 tabular-nums">
          {validated} of {statuses.length} assumptions validated
          {invalidated > 0 && <span className="text-red-400"> · {invalidated} invalidated</span>}
          {overdue > 0 && <span className="text-amber-400"> · {overdue} overdue</span>}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {RISK_TYPES.map(({ key }) => {
          const idx = assumptions.map((a, i) => (a.riskType === key ? i : -1)).filter((i) => i >= 0)
          return (
            <div key={key} className="rounded-xl bg-zinc-950/60 border border-zinc-800/60 px-3 py-2.5">
              <p className="text-[11px] text-zinc-500 uppercase tracking-widest mb-1.5">{key}</p>
              {idx.length === 0 ? (
                <p className="text-xs text-zinc-600">Not covered</p>
              ) : (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {idx.map((i) => (
                    <span
                      key={i}
                      role="img"
                      aria-label={STATUS_OPTIONS.find((s) => s.key === statuses[i])?.label}
                      title={`${STATUS_OPTIONS.find((s) => s.key === statuses[i])?.label}: ${assumptions[i].assumption}`}
                      className={`w-2.5 h-2.5 rounded-full ${
                        statuses[i] === 'validated'
                          ? 'bg-emerald-400'
                          : statuses[i] === 'invalidated'
                          ? 'bg-red-400'
                          : 'bg-zinc-600'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {level === 'revise' && (
        <p className="text-xs text-red-300/80 mt-3">
          An assumption was proven wrong. Regenerate with your feedback to update the plan.
        </p>
      )}
    </a>
  )
}

function StatusToggle({ value, onChange }) {
  const name = useId()
  return (
    <fieldset className="inline-flex rounded-lg bg-zinc-950 border border-zinc-800 p-0.5">
      <legend className="sr-only">Assumption status</legend>
      {STATUS_OPTIONS.map((opt) => (
        <label
          key={opt.key}
          className={`relative inline-flex items-center min-h-[36px] px-3 rounded-md text-xs font-semibold cursor-pointer transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-400 ${
            value === opt.key ? opt.active : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <input type="radio" name={name} checked={value === opt.key} onChange={() => onChange(opt.key)} className="absolute inset-0 opacity-0 cursor-pointer" />
          {opt.label}
        </label>
      ))}
    </fieldset>
  )
}

function AssumptionItem({ assumption, review, onChange, shared }) {
  const status = review?.status || assumption.status
  const note = review?.note || ''
  const [noteOpen, setNoteOpen] = useState(note.length > 0)
  const overdue = isOverdue(assumption.validateBy, status)

  const borderCls =
    status === 'validated'
      ? 'border-emerald-500/30'
      : status === 'invalidated'
      ? 'border-red-500/30'
      : 'border-zinc-800/60'

  return (
    <div className={`rounded-xl bg-zinc-950/60 border p-4 space-y-3 transition-colors duration-200 ${borderCls}`}>
      <div className="space-y-1.5">
        <RiskBadge riskType={assumption.riskType} />
        <p className={`font-semibold text-sm text-zinc-100 ${status === 'invalidated' ? 'line-through decoration-red-400/60' : ''}`}>
          {assumption.assumption}
        </p>
        {assumption.validationMethod && (
          <p className="text-zinc-400 text-[13px] leading-relaxed">
            <span className="text-zinc-500 font-medium">Test: </span>
            {assumption.validationMethod}
          </p>
        )}
      </div>

      <div className="flex items-center gap-x-4 gap-y-1 flex-wrap text-[12px] text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <UserRound size={12} />
          {assumption.owner}
        </span>
        {assumption.validateBy && (
          <span className={`inline-flex items-center gap-1.5 ${overdue ? 'text-amber-400' : ''}`}>
            <CalendarClock size={12} />
            Validate by {formatDate(assumption.validateBy)}
            {overdue && ' · overdue'}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        {shared ? (
          <span className={`inline-flex items-center px-3 py-1 rounded-md text-xs font-semibold ${STATUS_OPTIONS.find((o) => o.key === status).active}`}>
            {STATUS_OPTIONS.find((o) => o.key === status).label}
          </span>
        ) : (
          <StatusToggle value={status} onChange={(s) => onChange({ status: s })} />
        )}
        {!shared && !noteOpen && (
          <button
            type="button"
            onClick={() => setNoteOpen(true)}
            className="inline-flex items-center gap-1.5 min-h-[36px] text-[12px] text-zinc-400 hover:text-indigo-300 transition-colors"
          >
            <MessageSquarePlus size={13} />
            Add note
          </button>
        )}
      </div>

      {shared && note && <p className="text-[13px] text-zinc-400 whitespace-pre-wrap"><span className="text-zinc-500 font-medium">Note: </span>{note}</p>}

      {!shared && noteOpen && (
        <textarea
          aria-label={`Note on: ${assumption.assumption}`}
          value={note}
          onChange={(e) => onChange({ note: e.target.value })}
          maxLength={500}
          rows={2}
          autoFocus={note.length === 0}
          placeholder="What did you learn? e.g. 7 of 10 interviewees already use a spreadsheet for this and won't switch."
          className="w-full resize-y rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 placeholder-zinc-600 text-[13px] p-3 leading-relaxed
            focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        />
      )}
    </div>
  )
}

export function AssumptionsCard({ assumptions, review, onReviewChange, shared }) {
  return (
    <div id="assumptions" className="scroll-mt-6">
      <SectionCard title="Assumptions to Test" icon={FlaskConical}>
        <p className="text-zinc-500 text-[12px] mb-4">
          The risks the critique could not remove, grouped by Cagan's four product risks.{!shared && ' Mark each one as you learn, and add notes on what you found.'}
        </p>
        <div className="space-y-3">
          {assumptions.map((a, i) => (
            <AssumptionItem
              key={`${i}-${a.assumption}`}
              assumption={a}
              review={review[i]}
              shared={shared}
              onChange={(patch) => onReviewChange(i, patch)}
            />
          ))}
        </div>
      </SectionCard>
    </div>
  )
}

/* ── Human-in-the-loop: send the PM's review back for a revised PRD ── */
export function FeedbackPanel({ prd, review, feedback, onFeedbackChange, onRefine, error }) {
  const changedStatuses = prd.assumptions.filter((a, i) => (review[i]?.status || a.status) !== a.status).length
  const notes = review.filter((r) => r.note.trim()).length
  const hasInput = feedback.trim().length > 0 || changedStatuses > 0 || notes > 0

  const parts = []
  if (changedStatuses) parts.push(`${changedStatuses} status change${changedStatuses > 1 ? 's' : ''}`)
  if (notes) parts.push(`${notes} note${notes > 1 ? 's' : ''}`)
  if (feedback.trim()) parts.push('general feedback')

  return (
    <SectionCard title="Your Feedback" icon={MessageSquare}>
      <p className="text-zinc-500 text-[12px] mb-3">
        Correct anything the AI got wrong. Your statuses, notes and feedback go back to the AI, which revises the PRD and lists what it changed.
      </p>
      <textarea
        aria-label="Your feedback on this PRD"
        value={feedback}
        onChange={(e) => onFeedbackChange(e.target.value)}
        maxLength={2000}
        rows={3}
        placeholder="e.g. Our buyers are agency owners, not solo freelancers. Drop the mobile app from P0; Stripe is already in our stack."
        className="w-full resize-y rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200 placeholder-zinc-600 text-sm p-3.5 leading-relaxed
          focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent hover:border-zinc-700 transition-colors"
      />
      <div className="flex items-center justify-between gap-3 flex-wrap mt-3">
        <span className="text-xs text-zinc-600">
          {parts.length ? `Will send: ${parts.join(', ')}` : 'Mark an assumption, add a note, or write feedback to revise.'}
        </span>
        <button
          type="button"
          onClick={onRefine}
          disabled={!hasInput}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full btn-gold
            disabled:cursor-not-allowed text-sm
            transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-zinc-950"
        >
          <Wand2 size={15} />
          Revise PRD with my feedback
        </button>
      </div>
      {error && (
        <div role="alert" className="mt-3 rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-red-300 text-sm leading-relaxed">
          {error}
        </div>
      )}
    </SectionCard>
  )
}
