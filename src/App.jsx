import { useEffect, useMemo, useRef, useState } from 'react'
import { Loader2, FileText, Sparkles, Undo2 } from 'lucide-react'
import PRDOutput from './components/PRDOutput'
import LoadingPulse from './components/LoadingPulse'
import ExamplePrompts from './components/ExamplePrompts'
import ProductContextInput, { MAX_CONTEXT_CHARS } from './components/ProductContextInput'
import { Comments } from './components/Comments'
import { mergeComments } from './lib/share'
import { requestPrd } from './lib/api'
import { keep, load, save } from './lib/storage'
import Library from './components/Library'

const MIN_IDEA_CHARS = 10
const MAX_IDEA_CHARS = 2000
const MAX_FEEDBACK_CHARS = 2000
const IS_MAC = /mac|iphone|ipad/i.test(navigator.userAgentData?.platform || navigator.platform || '')

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const scrollTo = (el) => el?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' })

const asFeedback = (feedback, c) => `${feedback.trim()}\n${c.name} on ${c.section}: ${c.text}`.trim()

const newDoc = (prd, idea, context, revision, comments = [], id = crypto.randomUUID()) => ({
  id,
  at: Date.now(),
  prd,
  idea,
  context,
  revision,
  review: prd.assumptions.map((a) => ({ status: a.status, note: '' })),
  feedback: '',
  comments, // sent back by people the PRD was shared with
})

/** Adds the comments from a link to the saved PRD they are about, and says what happened. */
function open(incoming) {
  const saved = load()
  if (!incoming) return { saved }
  if (incoming.kind === 'broken') return { saved, notice: 'That link is incomplete or damaged. Ask for it to be sent again, in full.' }
  const { product, revision, comments } = incoming
  // The open PRD first, then the others: two can share a name
  const about = [saved.doc, ...saved.docs].find((d) => d?.prd.productName === product)
  if (!about) return { saved, notice: `These comments are about “${product}”, which isn’t open in this browser. Open the link in the browser where you made it.` }
  const merged = mergeComments(about.comments, comments)
  const added = merged.length - about.comments.length
  const older = revision !== about.revision ? ` They were written about revision ${revision}.` : ''
  return {
    saved: { ...saved, idea: about.idea, context: about.context, doc: { ...about, comments: merged } },
    notice: added ? `${added === 1 ? '1 comment' : `${added} comments`} added from ${[...new Set(comments.map((c) => c.name))].join(', ')}.${older}` : 'You already have these comments.',
  }
}

/** `incoming`: what a comments link held, if the page was opened with one. */
export default function App({ incoming }) {
  const [{ saved, notice: firstNotice }] = useState(() => open(incoming))
  const [notice, setNotice] = useState(firstNotice)
  const [productIdea, setProductIdea] = useState(saved.idea || '')
  const [productContext, setProductContext] = useState(saved.context || '')
  const [doc, setDoc] = useState(saved.doc || null) // the PRD on screen, with the review of it
  const [docs, setDocs] = useState(saved.docs)
  const [previous, setPrevious] = useState(null) // { doc, text }: what the last action replaced, so it can be undone
  const [loadingMode, setLoadingMode] = useState(null)
  const [error, setError] = useState(null)
  const [refineError, setRefineError] = useState(null)
  const request = useRef(null)
  const output = useRef(null)
  const loading = loadingMode !== null
  const library = useMemo(() => keep(docs, doc), [docs, doc])

  useEffect(() => {
    const t = setTimeout(() => save({ idea: productIdea, context: productContext, doc, docs: library }), 300)
    return () => clearTimeout(t)
  }, [productIdea, productContext, doc, library])

  useEffect(() => () => request.current?.abort(), [])

  // The PRD on screen is only replaced once the new one has arrived, so a failure or a cancel loses nothing
  const run = async (mode, body, toDoc, onError) => {
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setLoadingMode(mode)
    setError(null)
    setRefineError(null)
    requestAnimationFrame(() => scrollTo(output.current))
    try {
      const next = toDoc(await requestPrd(body, controller.signal))
      // A revision replaces its PRD; a new PRD leaves the old one in the list
      setPrevious(mode === 'refine' ? { doc, text: 'This replaced your earlier version.' } : null)
      setDocs(library)
      setDoc(next)
      requestAnimationFrame(() => scrollTo(output.current))
    } catch (err) {
      if (err.name !== 'AbortError') onError(err.message)
    } finally {
      request.current = null
      setLoadingMode(null)
    }
  }

  // context is passed explicitly for example prompts, which have nothing to do with the user's product
  const generatePRD = (idea = productIdea, context = productContext) => {
    const productIdea = idea.trim()
    const productContext = context.trim()
    if (productIdea.length < MIN_IDEA_CHARS || productIdea.length > MAX_IDEA_CHARS || productContext.length > MAX_CONTEXT_CHARS) return
    run('generate', { productIdea, productContext: productContext || undefined }, (prd) => newDoc(prd, productIdea, productContext, 1), setError)
  }

  // Human-in-the-loop: send the PM's statuses, notes and feedback back for a revised PRD
  const refinePRD = () => {
    const { id, prd, idea, context, revision, review, feedback, comments = [] } = doc
    const assumptions = prd.assumptions.map((a, i) => ({ ...a, status: review[i].status, pmNote: review[i].note.trim() || undefined }))
    run(
      'refine',
      { productIdea: idea, productContext: context || undefined, previousPrd: { ...prd, assumptions }, feedback: feedback.trim() },
      // Comments already passed on to the AI have done their job
      (next) => newDoc(next, idea, context, revision + 1, comments.filter((c) => !c.used), id),
      setRefineError,
    )
  }

  const updateReview = (index, patch) =>
    setDoc((d) => ({ ...d, review: d.review.map((r, i) => (i === index ? { ...r, ...patch } : r)) }))

  const commenting = useMemo(
    () =>
      doc && {
        comments: doc.comments ?? [],
        fits: (c) => asFeedback(doc.feedback, c).length <= MAX_FEEDBACK_CHARS,
        onUse: (index) =>
          setDoc((d) => ({ ...d, feedback: asFeedback(d.feedback, d.comments[index]), comments: d.comments.map((c, i) => (i === index ? { ...c, used: true } : c)) })),
        onRemove: (index) => setDoc((d) => ({ ...d, comments: d.comments.filter((_, i) => i !== index) })),
      },
    [doc],
  )

  const handleExampleSelect = (example) => {
    setProductIdea(example)
    generatePRD(example, '')
  }

  const show = (next) => {
    setDocs(library)
    setDoc(next)
    setProductIdea(next?.idea ?? '')
    setProductContext(next?.context ?? '')
    setError(null)
    setRefineError(null)
  }

  const handleReset = () => {
    setPrevious(null)
    show(null)
    window.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' })
  }

  const handleOpen = (d) => {
    setPrevious(null)
    if (d.id !== doc?.id) show(d)
    requestAnimationFrame(() => scrollTo(output.current))
  }

  const handleDelete = (d) => {
    if (d.id === doc?.id) show(null)
    setDocs(library.filter((x) => x.id !== d.id))
    setPrevious({ doc: d, text: 'Deleted.' })
  }

  const handleUndo = () => {
    show(previous.doc)
    setPrevious(null)
  }

  const handleKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      generatePRD()
    }
  }

  const charCount = productIdea.trim().length
  const isDisabled = loading || charCount < MIN_IDEA_CHARS || charCount > MAX_IDEA_CHARS || productContext.trim().length > MAX_CONTEXT_CHARS

  return (
    <main className="min-h-screen text-zinc-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-[440px_1fr] gap-10 lg:gap-16 items-start">

          {/* ── Left Column: Input Panel ── */}
          <div className="print:hidden lg:self-start space-y-7">

            {/* Brand row */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg surface border border-indigo-400/25 flex items-center justify-center">
                  <FileText size={15} className="text-indigo-400" />
                </div>
                <span className="eyebrow text-zinc-400">PRD Studio</span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-indigo-400/20 bg-indigo-400/[0.06] text-indigo-300 font-mono text-xs uppercase tracking-[0.1em]">
                <span className="w-1 h-1 rounded-full bg-indigo-400 shadow-[0_0_8px_2px_rgba(214,182,112,0.6)]" />
                Fractional PM
              </span>
            </div>

            {/* Title */}
            <div className="space-y-4">
              <h1 className="font-display text-[3.4rem] leading-[0.95] tracking-[-0.01em] text-zinc-50">
                From idea to <em className="text-gold font-display italic">requirements</em>.
              </h1>
              <p className="text-zinc-400 text-[15px] leading-relaxed max-w-md">
                Describe a product and receive a structured Product Requirements Document — the exact format I deliver to clients in Fractional PM engagements.
              </p>
            </div>

            <div className="hairline" />

            {/* Input Section */}
            <div className="space-y-3">
              <label htmlFor="product-idea" className="block eyebrow">
                Your Product Idea
              </label>

              <textarea
                id="product-idea"
                value={productIdea}
                onChange={(e) => setProductIdea(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={'Describe your product idea... e.g. "A B2B tool that helps freelancers send branded invoices and track payment status in real-time"'}
                rows={4}
                aria-describedby="idea-hint"
                style={{ maxHeight: '18rem', minHeight: '6.5rem' }}
                className="w-full resize-y rounded-2xl surface border border-zinc-800 text-zinc-100 placeholder-zinc-600 text-[15px] p-4 leading-relaxed
                  focus:outline-none focus:border-indigo-400/50 focus:ring-4 focus:ring-indigo-400/10
                  transition-all duration-300 hover:border-zinc-700"
                disabled={loading}
              />

              <div id="idea-hint" className="flex justify-between items-center gap-3 text-xs font-mono text-zinc-500">
                <span>
                  {charCount > 0 && charCount < MIN_IDEA_CHARS ? (
                    `${MIN_IDEA_CHARS - charCount} more characters needed`
                  ) : (
                    <span className="hidden sm:inline">
                      <kbd className="px-1.5 py-0.5 rounded border border-zinc-800 bg-zinc-900 text-zinc-400">{IS_MAC ? '⌘' : 'Ctrl'}</kbd>
                      {' + '}
                      <kbd className="px-1.5 py-0.5 rounded border border-zinc-800 bg-zinc-900 text-zinc-400">Enter</kbd> to generate
                    </span>
                  )}
                </span>
                <span className={`tabular-nums ${charCount > MAX_IDEA_CHARS ? 'text-red-300' : ''}`}>
                  {charCount.toLocaleString('en-US')}/{MAX_IDEA_CHARS.toLocaleString('en-US')}
                </span>
              </div>

              <ProductContextInput value={productContext} onChange={setProductContext} disabled={loading} />

              {/* Generate Button */}
              <button
                type="button"
                onClick={() => generatePRD()}
                disabled={isDisabled}
                className="btn-gold w-full flex items-center justify-center gap-2.5 px-5 py-4 rounded-2xl text-[15px] tracking-[0.01em]
                  disabled:cursor-not-allowed
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    {loadingMode === 'refine' ? 'Revising PRD…' : 'Generating PRD…'}
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    {productContext.trim() ? 'Generate PRD with Context' : 'Generate PRD'}
                  </>
                )}
              </button>

              {/* Error message */}
              {error && (
                <div role="alert" ref={scrollTo} className="scroll-mt-24 rounded-2xl bg-red-500/[0.07] border border-red-400/20 px-4 py-3 text-red-300 text-sm leading-relaxed">
                  {error}
                </div>
              )}
            </div>

            {library.length > 0 && <Library docs={library} openId={doc?.id} onOpen={handleOpen} onDelete={handleDelete} disabled={loading} />}

            {/* Example Prompts */}
            <div className="space-y-3">
              <span className="eyebrow">
                Or start from an example
              </span>
              <ExamplePrompts onSelect={handleExampleSelect} disabled={loading} />
            </div>

            {/* Attribution */}
            <p className="text-xs text-zinc-600 pt-2">
              Built by{' '}
              <a
                href="https://hrishikeshkumar.me"
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-500 hover:text-indigo-300 transition-colors duration-200 underline decoration-zinc-700 underline-offset-4"
              >
                Hrishikesh Kumar
              </a>
              . Your work is saved in this browser only.
            </p>
          </div>

          {/* ── Right Column: Output Panel ── */}
          <div ref={output} className="min-w-0 min-h-[500px] scroll-mt-6">
            {notice && (
              <div role="status" className="print:hidden mb-5 flex items-center justify-between gap-3 rounded-2xl border border-indigo-400/30 surface px-4 py-2.5 text-sm text-zinc-200">
                <span>{notice}</span>
                <button type="button" onClick={() => setNotice('')} className="min-h-[36px] font-medium text-indigo-300 hover:text-indigo-200">
                  OK
                </button>
              </div>
            )}

            {previous && !loading && (
              <div className="print:hidden mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 surface px-4 py-2.5 text-sm text-zinc-400">
                <span>{previous.text}</span>
                <button type="button" onClick={handleUndo} className="inline-flex items-center gap-1.5 min-h-[36px] font-medium text-indigo-300 hover:text-indigo-200">
                  <Undo2 size={14} aria-hidden="true" />
                  Bring back {previous.doc.prd.productName}
                </button>
              </div>
            )}

            {loading && <LoadingPulse mode={loadingMode} onCancel={() => request.current?.abort()} />}

            {!loading && !doc && <EmptyState />}

            {!loading && doc && (
              <Comments.Provider value={commenting}>
              <PRDOutput
                key={`${doc.id}-${doc.revision}`}
                prd={doc.prd}
                revision={doc.revision}
                review={doc.review}
                onReviewChange={updateReview}
                feedback={doc.feedback}
                onFeedbackChange={(feedback) => setDoc((d) => ({ ...d, feedback }))}
                onRefine={refinePRD}
                refineError={refineError}
                onReset={handleReset}
              />
              </Comments.Provider>
            )}
          </div>

        </div>
      </div>
    </main>
  )
}

function EmptyState() {
  return (
    <div className="relative flex flex-col items-center justify-center h-full min-h-[420px] lg:min-h-[600px] text-center px-8 rounded-[28px] border border-zinc-800/80 surface overflow-hidden">
      {/* Glow */}
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[520px] h-[320px] rounded-full bg-indigo-400/[0.07] blur-3xl pointer-events-none" />
      {/* Document motif */}
      <div className="relative mb-8" aria-hidden="true">
        <div className="absolute inset-0 translate-x-3 translate-y-3 rotate-6 w-36 h-44 rounded-xl border border-zinc-800 bg-zinc-900/60" />
        <div className="relative w-36 h-44 rounded-xl border border-indigo-400/25 bg-gradient-to-b from-zinc-900 to-zinc-950 p-4 text-left shadow-2xl shadow-black/60">
          <div className="h-2 w-16 rounded-full bg-indigo-400/60 mb-3" />
          {['w-full', 'w-5/6', 'w-full', 'w-2/3'].map((w, i) => (
            <div key={i} className={`h-1.5 ${w} rounded-full bg-zinc-800 mb-2`} />
          ))}
          <div className="mt-4 flex gap-1.5">
            <span className="px-1.5 py-0.5 rounded bg-red-400/15 text-red-300 font-mono text-[8px]">P0</span>
            <span className="px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-300 font-mono text-[8px]">P1</span>
          </div>
        </div>
      </div>
      <p className="relative font-display text-4xl text-zinc-100 mb-3">
        Your PRD will appear here
      </p>
      <p className="relative text-zinc-500 text-sm max-w-sm leading-relaxed">
        Problem, users, prioritised features, success metrics and the assumptions worth testing, stress-tested by two rounds of critique.
      </p>
    </div>
  )
}
