import { useEffect, useMemo, useState } from 'react'
import { FileText } from 'lucide-react'
import PRDOutput from './PRDOutput'
import CopyLink from './CopyLink'
import { Comments } from './Comments'
import { cleanComments, commentsHash } from '../lib/share'

function loadDraft(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    return { name: typeof saved?.name === 'string' ? saved.name : '', comments: cleanComments(saved?.comments) }
  } catch {
    return { name: '', comments: [] }
  }
}

/** What someone sees when they open a shared PRD: the document, and a way to send comments back. */
export default function SharedView({ doc }) {
  const key = `prd-studio:comments:${doc.prd.productName}:${doc.revision}`
  const [draft, setDraft] = useState(() => loadDraft(key))
  const { name, comments } = draft

  useEffect(() => {
    try {
      if (name || comments.length) localStorage.setItem(key, JSON.stringify(draft))
    } catch {
      /* storage is blocked: the comments last as long as the page */
    }
  }, [key, draft, name, comments])

  const context = useMemo(
    () => ({
      comments,
      onAdd: (c) => setDraft((d) => ({ ...d, comments: [...d.comments, { ...c, name: d.name || 'Someone' }] })),
      onRemove: (index) => setDraft((d) => ({ ...d, comments: d.comments.filter((_, i) => i !== index) })),
    }),
    [comments],
  )

  return (
    <main className="min-h-screen text-zinc-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 lg:py-16 space-y-8">
        <header className="space-y-4">
          <div className="flex items-center gap-2.5">
            <FileText size={18} className="text-indigo-400" aria-hidden="true" />
            <span className="eyebrow text-zinc-400">PRD Studio</span>
          </div>
          <p className="text-zinc-400 text-[15px] leading-relaxed">
            Someone shared this product document with you. Add comments to any section, then send them back with the link at the bottom.
          </p>
        </header>

        <Comments.Provider value={context}>
          <PRDOutput prd={doc.prd} revision={doc.revision} review={doc.review} shared />
        </Comments.Provider>

        <section aria-label="Send your comments" className="rounded-[22px] border border-indigo-400/35 surface p-6 space-y-4">
          <h2 className="font-display text-3xl">{comments.length ? `Send your ${comments.length === 1 ? 'comment' : `${comments.length} comments`}` : 'No comments yet'}</h2>
          <label className="block space-y-1.5 text-sm text-zinc-400">
            <span>Your name</span>
            <input value={name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} maxLength={60} autoComplete="name" className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-4 py-3 text-base text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </label>
          <CopyLink
            key={JSON.stringify([name, comments])}
            label="Copy link with my comments"
            disabled={!comments.length}
            className="btn-gold inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm disabled:cursor-not-allowed"
            makeHash={() => commentsHash(doc, comments.map((c) => ({ ...c, name: name.trim() || 'Someone' })))}
          >
            Send it to the person who shared this document. Your comments are inside the link and are not stored online.
          </CopyLink>
        </section>

        <p className="text-sm text-zinc-400">
          Shared documents are written by the people who send them.{' '}
          <a href="/" className="text-indigo-300 underline underline-offset-4">Make your own PRD</a>
        </p>
      </div>
    </main>
  )
}
