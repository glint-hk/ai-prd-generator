import { useState } from 'react'
import { Check, Link2 } from 'lucide-react'

/** Makes a link, copies it, and leaves it on screen in case copying was blocked. */
export default function CopyLink({ label, makeHash, children, className = '', disabled }) {
  const [link, setLink] = useState('')
  const [state, setState] = useState('idle')

  const copy = async () => {
    try {
      const url = `${location.origin}${location.pathname}${await makeHash()}`
      setLink(url)
      await navigator.clipboard.writeText(url).then(
        () => setState('copied'),
        () => setState('blocked'),
      )
    } catch {
      setState('failed')
    }
  }

  return (
    <div className={`min-w-0 ${state === 'idle' ? '' : 'basis-full'}`}>
      <button type="button" onClick={copy} disabled={disabled} className={className || 'btn-quiet border-indigo-400/30 text-indigo-200 hover:border-indigo-400/60'}>
        {state === 'copied' ? <Check size={15} aria-hidden="true" /> : <Link2 size={15} aria-hidden="true" />}
        {label}
      </button>
      <div role="status">
        {state !== 'idle' && (
          <div className="mt-3 rounded-2xl border border-zinc-800 surface px-4 py-3 space-y-2 text-sm text-zinc-400">
            <p className="font-medium text-zinc-200">
              {{ copied: 'Link copied.', blocked: 'Copying was blocked. Select the link below and copy it.', failed: 'This browser can’t make the link. Please update it, or use another one.' }[state]}
            </p>
            {state !== 'failed' && (
              <>
                <input readOnly aria-label="The link" value={link} onFocus={(e) => e.target.select()} className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 font-mono text-[12px] text-zinc-400" />
                <p className="leading-relaxed">{children}</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
