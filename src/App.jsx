import { useState, useCallback } from 'react'
import { Loader2, FileText, Sparkles } from 'lucide-react'
import PRDOutput from './components/PRDOutput'
import LoadingPulse from './components/LoadingPulse'
import ExamplePrompts from './components/ExamplePrompts'
import ProductContextInput, { MAX_CONTEXT_CHARS } from './components/ProductContextInput'

const MAX_DISPLAY_CHARS = 200

function reviewFromPrd(prd) {
  return (prd.assumptions || []).map((a) => ({ status: a.status || 'open', note: '' }))
}

export default function App() {
  const [productIdea, setProductIdea] = useState('')
  const [prd, setPrd] = useState(null)
  const [prdIdea, setPrdIdea] = useState('')
  const [productContext, setProductContext] = useState('')
  const [prdContext, setPrdContext] = useState('')
  const [revision, setRevision] = useState(1)
  const [review, setReview] = useState([])
  const [feedback, setFeedback] = useState('')
  const [loadingMode, setLoadingMode] = useState(null)
  const [error, setError] = useState(null)
  const [refineError, setRefineError] = useState(null)
  const loading = loadingMode !== null

  const acceptPrd = useCallback((data, idea, context, nextRevision) => {
    setPrd(data)
    setPrdIdea(idea)
    setPrdContext(context)
    setRevision(nextRevision)
    setReview(reviewFromPrd(data))
    setFeedback('')
  }, [])

  // context is passed explicitly for example prompts, which have nothing to do with the user's product
  const generatePRD = useCallback(async (idea, context) => {
    const ideaToUse = (idea ?? productIdea).trim()
    const contextToUse = (context ?? productContext).trim()
    if (ideaToUse.length < 10) return

    setLoadingMode('generate')
    setError(null)
    setRefineError(null)
    setPrd(null)

    try {
      const res = await fetch('/api/generate-prd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productIdea: ideaToUse, productContext: contextToUse || undefined }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate PRD. Please try again.')
      }

      acceptPrd(data, ideaToUse, contextToUse, 1)
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoadingMode(null)
    }
  }, [productIdea, productContext, acceptPrd])

  // Human-in-the-loop: send the PM's statuses, notes and feedback back for a revised PRD.
  // The current PRD and review stay in state, so a failed call loses nothing.
  const refinePRD = useCallback(async () => {
    if (!prd) return

    setLoadingMode('refine')
    setRefineError(null)

    const previousPrd = {
      ...prd,
      assumptions: prd.assumptions.map((a, i) => ({
        ...a,
        status: review[i]?.status || a.status,
        pmNote: review[i]?.note?.trim() || undefined,
      })),
    }

    try {
      const res = await fetch('/api/generate-prd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productIdea: prdIdea,
          productContext: prdContext || undefined,
          previousPrd,
          feedback: feedback.trim(),
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to revise PRD. Please try again.')
      }

      acceptPrd(data, prdIdea, prdContext, revision + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setRefineError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoadingMode(null)
    }
  }, [prd, prdIdea, prdContext, review, feedback, revision, acceptPrd])

  const updateReview = useCallback((index, patch) => {
    setReview((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)))
  }, [])

  const handleExampleSelect = useCallback((example) => {
    setProductIdea(example)
    generatePRD(example, '')
  }, [generatePRD])

  const handleReset = useCallback(() => {
    setPrd(null)
    setProductIdea('')
    setError(null)
    setRefineError(null)
    setReview([])
    setFeedback('')
  }, [])

  const handleKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      generatePRD()
    }
  }

  const isDisabled = loading || productIdea.trim().length < 10 || productContext.trim().length > MAX_CONTEXT_CHARS
  const charCount = productIdea.length
  const charOverLimit = charCount > MAX_DISPLAY_CHARS

  return (
    <div className="min-h-screen text-zinc-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-[440px_1fr] gap-10 lg:gap-16 items-start">

          {/* ── Left Column: Input Panel ── */}
          <div className="lg:sticky lg:top-10 lg:self-start space-y-7">

            {/* Brand row */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg surface border border-indigo-400/25 flex items-center justify-center">
                  <FileText size={15} className="text-indigo-400" />
                </div>
                <span className="eyebrow text-zinc-400">PRD Studio</span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-indigo-400/20 bg-indigo-400/[0.06] text-indigo-300 font-mono text-[10px] uppercase tracking-[0.18em]">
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
                rows={3}
                style={{ maxHeight: '9rem', minHeight: '5rem' }}
                className="w-full resize-none rounded-2xl surface border border-zinc-800 text-zinc-100 placeholder-zinc-600 text-[15px] p-4 leading-relaxed
                  focus:outline-none focus:border-indigo-400/50 focus:ring-4 focus:ring-indigo-400/10
                  transition-all duration-300 hover:border-zinc-700"
                disabled={loading}
              />

              {/* Character count */}
              <div className="flex justify-between items-center">
                <span className="text-[11px] text-zinc-600 font-mono">
                  <kbd className="px-1.5 py-0.5 rounded border border-zinc-800 bg-zinc-900 text-zinc-400">⌘</kbd>
                  {' '}+{' '}
                  <kbd className="px-1.5 py-0.5 rounded border border-zinc-800 bg-zinc-900 text-zinc-400">Enter</kbd>
                  {' '}to generate
                </span>
                <span className={`text-[11px] font-mono tabular-nums transition-colors duration-200 ${
                  charCount === 0
                    ? 'text-zinc-700'
                    : charOverLimit
                    ? 'text-amber-400'
                    : 'text-zinc-500'
                }`}>
                  {charCount}/{MAX_DISPLAY_CHARS}
                </span>
              </div>

              <ProductContextInput value={productContext} onChange={setProductContext} disabled={loading} />

              {/* Generate Button */}
              <button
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
                <div className="rounded-2xl bg-red-500/[0.07] border border-red-400/20 px-4 py-3 text-red-300 text-sm leading-relaxed">
                  {error}
                </div>
              )}
            </div>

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
              {' '}·{' '}
              <a
                href="https://hrishikeshkumar.me"
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-500 hover:text-indigo-300 transition-colors duration-200 underline decoration-zinc-700 underline-offset-4"
              >
                hrishikeshkumar.me
              </a>
            </p>
          </div>

          {/* ── Right Column: Output Panel ── */}
          <div className="min-h-[500px]">
            {loading && <LoadingPulse mode={loadingMode} />}

            {!loading && !prd && (
              <EmptyState />
            )}

            {!loading && prd && (
              <PRDOutput
                prd={prd}
                revision={revision}
                review={review}
                onReviewChange={updateReview}
                feedback={feedback}
                onFeedbackChange={setFeedback}
                onRefine={refinePRD}
                refineError={refineError}
                onReset={handleReset}
              />
            )}
          </div>

        </div>
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="relative flex flex-col items-center justify-center h-full min-h-[600px] text-center px-8 rounded-[28px] border border-zinc-800/80 surface overflow-hidden">
      {/* Glow */}
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[520px] h-[320px] rounded-full bg-indigo-400/[0.07] blur-3xl pointer-events-none" />
      {/* Document motif */}
      <div className="relative mb-8">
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
