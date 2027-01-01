import { Trash2 } from 'lucide-react'

const day = (at) => (at ? new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : 'Earlier')

/** Every PRD made in this browser, newest first. */
export default function Library({ docs, openId, onOpen, onDelete, disabled }) {
  return (
    <section aria-labelledby="library" className="space-y-3">
      <h2 id="library" className="eyebrow">Your PRDs</h2>
      <ul className="rounded-2xl surface border border-zinc-800 divide-y divide-zinc-800 max-h-80 overflow-y-auto">
        {docs.map((d) => (
          <li key={d.id} className="flex items-center">
            <button
              type="button"
              onClick={() => onOpen(d)}
              disabled={disabled}
              aria-current={d.id === openId ? 'true' : undefined}
              className={`min-w-0 flex-1 px-4 py-3 text-left rounded-2xl transition-colors disabled:cursor-not-allowed ${d.id === openId ? 'text-indigo-200' : 'text-zinc-200 hover:text-indigo-200'}`}
            >
              <span className="block truncate text-sm font-medium">{d.prd.productName}</span>
              <span className="block text-[13px] text-zinc-400">
                {day(d.at)} · {d.revision > 1 ? `Revision ${d.revision}` : 'Draft 1'}{d.id === openId && ' · open now'}
              </span>
            </button>
            <button type="button" onClick={() => onDelete(d)} disabled={disabled} aria-label={`Delete ${d.prd.productName}`} className="w-11 h-11 mr-1 inline-flex items-center justify-center rounded-xl text-zinc-500 hover:text-red-300 transition-colors disabled:cursor-not-allowed">
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
