import { createContext, useContext, useState } from 'react'
import { MessageSquarePlus, Trash2, Check, CornerDownRight } from 'lucide-react'
import { MAX_COMMENT_CHARS } from '../lib/share'

/** null: no comments on this page. A reviewer gets `onAdd` and `onRemove`; the owner gets `onUse` and `onRemove`. */
export const Comments = createContext(null)

const small = 'inline-flex items-center gap-1.5 min-h-[36px] text-[13px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed'

/** The comments on one section, and the box to add one. */
export function SectionComments({ section }) {
  const ctx = useContext(Comments)
  const [draft, setDraft] = useState(null) // null: the box is closed
  if (!ctx) return null
  const mine = ctx.comments.map((c, index) => ({ ...c, index })).filter((c) => c.section === section)
  if (!mine.length && !ctx.onAdd) return null

  const submit = (e) => {
    e.preventDefault()
    if (!draft.trim()) return
    ctx.onAdd({ section, text: draft.trim() })
    setDraft(null)
  }

  return (
    <div className="mt-5 pt-4 border-t border-zinc-800/80 space-y-3">
      {mine.length > 0 && (
        <ul className="space-y-2" aria-label={`Comments on ${section}`}>
          {mine.map((c) => (
            <li key={c.index} className="rounded-xl bg-indigo-400/[0.06] border border-indigo-400/20 px-4 py-3">
              {!ctx.onAdd && <p className="text-[12px] font-semibold text-indigo-300">{c.name}</p>}
              <p className="text-zinc-200 text-sm whitespace-pre-wrap break-words">{c.text}</p>
              <div className="flex flex-wrap gap-x-4">
                {ctx.onUse &&
                  (c.used ? (
                    <span className={`${small} text-emerald-400`}>
                      <Check size={13} aria-hidden="true" /> In your feedback
                    </span>
                  ) : (
                    <button type="button" onClick={() => ctx.onUse(c.index)} disabled={!ctx.fits(c)} className={`${small} text-indigo-300 hover:text-indigo-200`}>
                      <CornerDownRight size={13} aria-hidden="true" /> {ctx.fits(c) ? 'Add to my feedback' : 'Feedback box is full'}
                    </button>
                  ))}
                <button type="button" onClick={() => ctx.onRemove(c.index)} className={`${small} text-zinc-400 hover:text-zinc-200`}>
                  <Trash2 size={13} aria-hidden="true" /> Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {ctx.onAdd && draft === null && (
        <button type="button" onClick={() => setDraft('')} className={`${small} text-zinc-400 hover:text-indigo-300`}>
          <MessageSquarePlus size={14} aria-hidden="true" /> Comment<span className="sr-only"> on {section}</span>
        </button>
      )}
      {draft !== null && (
        <form onSubmit={submit} className="space-y-2">
          <textarea
            autoFocus
            aria-label={`Your comment on ${section}`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={MAX_COMMENT_CHARS}
            rows={3}
            className="w-full resize-y rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-base sm:text-sm p-3 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
          <div className="flex gap-4">
            <button type="submit" disabled={!draft.trim()} className={`${small} font-semibold text-indigo-300 hover:text-indigo-200`}>
              Save comment
            </button>
            <button type="button" onClick={() => setDraft(null)} className={`${small} text-zinc-400 hover:text-zinc-200`}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
