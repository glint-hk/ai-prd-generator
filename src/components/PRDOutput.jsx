import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Users,
  Zap,
  TrendingUp,
  XCircle,
  HelpCircle,
  Layers,
  Rocket,
  Copy,
  Download,
  Printer,
  Check,
  Plus,
  X,
  History,
  Network,
  Link2,
  Workflow,
  Blocks,
  AlertTriangle,
} from 'lucide-react'
import SectionCard from './SectionCard'
import { RiskSummary, AssumptionsCard, FeedbackPanel } from './AssumptionsSection'
import CopyLink from './CopyLink'
import { SectionComments } from './Comments'
import { prdHash } from '../lib/share'
import { fileName, toMarkdown, toText } from '../lib/format'

const PRIORITY_STYLES = {
  P0: 'bg-red-500/15 text-red-300 border border-red-500/20',
  P1: 'bg-amber-500/15 text-amber-300 border border-amber-500/20',
  P2: 'bg-zinc-700/60 text-zinc-400 border border-zinc-700',
}

function PriorityBadge({ priority }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold tracking-wide ${PRIORITY_STYLES[priority] || PRIORITY_STYLES.P2}`}>
      {priority}
    </span>
  )
}

function AnimatedSection({ children, delay = 0 }) {
  return (
    <div
      className="animate-fade-in"
      style={{ animationDelay: `${delay}s` }}
    >
      {children}
    </div>
  )
}

export default function PRDOutput({
  prd,
  revision = 1,
  review = [],
  onReviewChange,
  feedback = '',
  onFeedbackChange,
  onRefine,
  refineError,
  onReset,
  shared = false, // opened from a link: read and comment, don't edit
}) {
  const [copyState, setCopyState] = useState('idle')
  const Title = shared ? 'h1' : 'h2'

  useEffect(() => {
    if (copyState === 'idle') return
    const t = setTimeout(() => setCopyState('idle'), 3000)
    return () => clearTimeout(t)
  }, [copyState])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(toText({ prd, revision, review }))
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
  }

  const handleDownload = () => {
    const url = URL.createObjectURL(new Blob([toMarkdown({ prd, revision, review })], { type: 'text/markdown' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: fileName(prd, revision) })
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="space-y-4">

      {/* ── 1. Product name + one-liner ── */}
      <AnimatedSection delay={0}>
        <div className="pb-4">
          <div className="flex items-center gap-3 mb-4">
            <span className="eyebrow text-indigo-400/90">Product Requirements Document</span>
            <span className="h-px flex-1 bg-gradient-to-r from-indigo-400/30 to-transparent" />
            <span className="font-mono text-xs tracking-[0.1em] uppercase px-2 py-0.5 rounded-full border border-indigo-400/25 bg-indigo-400/[0.06] text-indigo-300">
              {revision > 1 ? `Revision ${revision}` : 'Draft 1'}
            </span>
          </div>
          <Title className="font-display text-5xl sm:text-6xl text-zinc-50 leading-[0.95] tracking-[-0.01em] break-words">
            {prd.productName}
          </Title>
          <p className="text-zinc-400 mt-4 text-lg leading-relaxed max-w-2xl">
            {prd.oneLiner}
          </p>
        </div>
      </AnimatedSection>

      {/* ── Risk at a glance + what the last revision changed ── */}
      <AnimatedSection delay={0.03}>
        <RiskSummary assumptions={prd.assumptions} review={review} />
      </AnimatedSection>

      {prd.changeLog?.length > 0 && (
        <AnimatedSection delay={0.045}>
          <SectionCard title={`What changed in revision ${revision}`} icon={History}>
            <ul className="space-y-2">
              {prd.changeLog.map((change, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-400 flex-shrink-0" />
                  <span className="text-zinc-400">{change}</span>
                </li>
              ))}
            </ul>
          </SectionCard>
        </AnimatedSection>
      )}

      {/* ── 2. Problem Statement ── */}
      <AnimatedSection delay={0.06}>
        <SectionCard title="Problem Statement" icon={AlertCircle}>
          <p className="font-semibold text-zinc-100 mb-2">{prd.problemStatement.headline}</p>
          <p className="text-zinc-400">{prd.problemStatement.context}</p>
        </SectionCard>
      </AnimatedSection>

      {/* ── 3. Target User ── */}
      <AnimatedSection delay={0.12}>
        <SectionCard title="Target User" icon={Users}>
          <p className="font-medium text-zinc-200 mb-3">{prd.targetUser.primary}</p>
          <ul className="space-y-2">
            {prd.targetUser.painPoints.map((point, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-1 w-1.5 h-1.5 rounded-full bg-indigo-400 flex-shrink-0" />
                <span className="text-zinc-400">{point}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      </AnimatedSection>

      {/* ── Impact on existing product (only when context was provided) ── */}
      {prd.existingProductImpact && (
        <AnimatedSection delay={0.15}>
          <ImpactCard impact={prd.existingProductImpact} />
        </AnimatedSection>
      )}

      {/* ── 4. Core Features ── */}
      <AnimatedSection delay={0.18}>
        <SectionCard title="Core Features" icon={Zap}>
          <div className="space-y-3">
            {prd.coreFeatures.map((feature, i) => (
              <div
                key={i}
                className="rounded-2xl bg-zinc-950/70 border border-zinc-800/70 p-4 space-y-1.5 transition-colors hover:border-zinc-700"
              >
                <div className="flex items-center gap-2.5 flex-wrap">
                  <PriorityBadge priority={feature.priority} />
                  <span className="font-semibold text-zinc-100 text-sm">{feature.name}</span>
                </div>
                <p className="text-zinc-400 text-[13px] leading-relaxed">{feature.description}</p>
                {feature.rationale && (
                  <p className="text-zinc-500 text-xs italic">
                    <span className="not-italic font-medium">Why: </span>
                    {feature.rationale}
                  </p>
                )}
              </div>
            ))}
          </div>
        </SectionCard>
      </AnimatedSection>

      {/* ── 5. Success Metrics ── */}
      <AnimatedSection delay={0.24}>
        <SectionCard title="Success Metrics" icon={TrendingUp}>
          <div className="space-y-4">
            {prd.successMetrics.map((metric, i) => (
              <div key={i} className="space-y-0.5">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="font-semibold text-zinc-200 text-sm">{metric.metric}</span>
                  {metric.target && <span className="font-mono text-indigo-300 text-[13px] px-2 py-0.5 rounded-md bg-indigo-400/[0.08] border border-indigo-400/20">{metric.target}</span>}
                </div>
                <p className="text-zinc-500 text-xs">{metric.why}</p>
              </div>
            ))}
          </div>
        </SectionCard>
      </AnimatedSection>

      {/* ── Assumptions to Test (Cagan's four risks) ── */}
      <AnimatedSection delay={0.27}>
        <AssumptionsCard assumptions={prd.assumptions} review={review} onReviewChange={onReviewChange} shared={shared} />
      </AnimatedSection>

      {/* ── 6. Out of Scope ── */}
      <AnimatedSection delay={0.3}>
        <SectionCard title="Out of Scope" icon={XCircle}>
          <ul className="space-y-2">
            {prd.outOfScope.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <X size={13} className="text-red-400 mt-0.5 flex-shrink-0" />
                <span className="text-zinc-400">{item}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      </AnimatedSection>

      {/* ── 7. Open Questions ── */}
      <AnimatedSection delay={0.36}>
        <SectionCard title="Open Questions" icon={HelpCircle}>
          <div className="space-y-4">
            {prd.openQuestions.map((q, i) => (
              <div key={i} className="space-y-0.5">
                <p className="font-semibold text-zinc-100 text-sm">{q.question}</p>
                <p className="text-zinc-500 text-xs">{q.why}</p>
              </div>
            ))}
          </div>
        </SectionCard>
      </AnimatedSection>

      {/* ── 8. Recommended Stack ── */}
      <AnimatedSection delay={0.42}>
        <SectionCard title="Recommended Stack" icon={Layers}>
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <StackItem label="Frontend" value={prd.recommendedStack.frontend} />
              <StackItem label="Backend" value={prd.recommendedStack.backend} />
              <StackItem label="Database" value={prd.recommendedStack.database} />
            </div>
            {prd.recommendedStack.keyIntegrations?.length > 0 && (
              <div>
                <p className="text-xs text-zinc-600 uppercase tracking-widest mb-2">Key Integrations</p>
                <div className="flex flex-wrap gap-2">
                  {prd.recommendedStack.keyIntegrations.map((integration, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium"
                    >
                      {integration}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </SectionCard>
      </AnimatedSection>

      {/* ── 9. Sprint 1 Goal ── */}
      <AnimatedSection delay={0.48}>
        <div className="rounded-[22px] border border-indigo-400/35 bg-gradient-to-br from-indigo-400/[0.10] via-zinc-900/80 to-zinc-950 p-7 relative overflow-hidden shadow-[0_30px_80px_-40px_rgba(214,182,112,0.45)]">
          {/* Champagne glow + lit edge */}
          <div className="absolute -top-24 -right-16 w-72 h-72 rounded-full bg-indigo-400/15 blur-3xl pointer-events-none" />
          <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-indigo-300/70 to-transparent" />

          <div className="relative">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-6 h-6 flex items-center justify-center text-indigo-400">
                <Rocket size={15} />
              </div>
              <h2 className="eyebrow text-indigo-300">
                Sprint 1 Goal
              </h2>
            </div>
            <p className="font-display text-2xl sm:text-[1.7rem] text-zinc-50 leading-snug">
              {prd.sprintOneGoal}
            </p>
            <p className="text-indigo-300/80 font-mono text-xs tracking-wide mt-4">
              Ship this in 2 weeks to validate the core assumption.
            </p>
            <SectionComments section="Sprint 1 Goal" />
          </div>
        </div>
      </AnimatedSection>

      {/* ── Human-in-the-loop feedback ── */}
      {!shared && (
        <div className="print:hidden"><AnimatedSection delay={0.51}>
          <FeedbackPanel
            prd={prd}
            review={review}
            feedback={feedback}
            onFeedbackChange={onFeedbackChange}
            onRefine={onRefine}
            error={refineError}
          />
        </AnimatedSection></div>
      )}

      {/* ── Action Buttons ── */}
      <AnimatedSection delay={0.57}>
        <div className="print:hidden flex flex-wrap gap-3 pt-2">
          <button type="button" onClick={handleCopy} className="btn-quiet border-indigo-400/30 text-indigo-200 hover:border-indigo-400/60">
            {copyState === 'copied' ? <Check size={15} className="text-emerald-400" aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            <span aria-live="polite">{{ idle: 'Copy as text', copied: 'Copied', failed: 'Copy was blocked. Use Download.' }[copyState]}</span>
          </button>
          <button type="button" onClick={handleDownload} className="btn-quiet border-indigo-400/30 text-indigo-200 hover:border-indigo-400/60">
            <Download size={15} aria-hidden="true" />
            Download Markdown
          </button>
          <button type="button" onClick={() => window.print()} className="btn-quiet border-indigo-400/30 text-indigo-200 hover:border-indigo-400/60">
            <Printer size={15} aria-hidden="true" />
            Print or save as PDF
          </button>
          {!shared && (
            <>
              <button type="button" onClick={onReset} className="btn-quiet border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200">
                <Plus size={15} aria-hidden="true" />
                New PRD
              </button>
              <CopyLink label="Share for comments" makeHash={() => prdHash({ prd, revision, review })}>
                Anyone with this link can read the document, including your notes on assumptions. It is inside the link, not stored online, so a sent link can’t be withdrawn
                or updated. Your original idea and product context are left out. Open the comment links you get back in this browser.
              </CopyLink>
            </>
          )}
        </div>
      </AnimatedSection>

    </div>
  )
}

function StackItem({ label, value }) {
  return (
    <div className="rounded-2xl bg-zinc-950/70 border border-zinc-800/70 p-4 space-y-1">
      <p className="eyebrow text-zinc-500">{label}</p>
      <p className="text-zinc-200 text-sm font-medium">{value || 'To be decided'}</p>
    </div>
  )
}

function ImpactGroup({ icon: Icon, label, tone = 'text-zinc-500', children }) {
  return (
    <div className="space-y-2">
      <p className={`flex items-center gap-1.5 text-xs uppercase tracking-widest ${tone}`}>
        <Icon size={12} />
        {label}
      </p>
      {children}
    </div>
  )
}

function PairList({ items, a, b }) {
  return (
    <ul className="space-y-2">
      {items.map((x, i) => (
        <li key={i} className="rounded-lg bg-zinc-950/60 border border-zinc-800/60 px-3 py-2">
          <p className="text-zinc-200 text-[13px] font-medium">{x[a]}</p>
          {x[b] && <p className="text-zinc-500 text-xs mt-0.5">{x[b]}</p>}
        </li>
      ))}
    </ul>
  )
}

function BulletList({ items, dot = 'bg-indigo-400' }) {
  return (
    <ul className="space-y-1.5">
      {items.map((x, i) => (
        <li key={i} className="flex items-start gap-2.5">
          <span className={`mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 ${dot}`} />
          <span className="text-zinc-400 text-[13px]">{x}</span>
        </li>
      ))}
    </ul>
  )
}

function ImpactCard({ impact }) {
  return (
    <SectionCard title="Impact on Existing Product" icon={Network}>
      <p className="text-zinc-500 text-xs mb-4">
        Based on the product context you provided. Gaps are things the PRD had to assume.
      </p>
      <div className="space-y-5">
        {impact.builtOn.length > 0 && (
          <ImpactGroup icon={Blocks} label="Builds on">
            <div className="flex flex-wrap gap-2">
              {impact.builtOn.map((b, i) => (
                <span key={i} className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs">
                  {b}
                </span>
              ))}
            </div>
          </ImpactGroup>
        )}
        {impact.dependencies.length > 0 && (
          <ImpactGroup icon={Link2} label="Dependencies">
            <PairList items={impact.dependencies} a="item" b="impact" />
          </ImpactGroup>
        )}
        {impact.affectedWorkflows.length > 0 && (
          <ImpactGroup icon={Workflow} label="Affected workflows">
            <PairList items={impact.affectedWorkflows} a="workflow" b="change" />
          </ImpactGroup>
        )}
        {impact.edgeCases.length > 0 && (
          <ImpactGroup icon={AlertTriangle} label="Edge cases" tone="text-amber-400/80">
            <BulletList items={impact.edgeCases} dot="bg-amber-400" />
          </ImpactGroup>
        )}
        {impact.contextGaps.length > 0 && (
          <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4">
            <ImpactGroup icon={HelpCircle} label="Confirm with engineering" tone="text-amber-300">
              <BulletList items={impact.contextGaps} dot="bg-amber-300" />
            </ImpactGroup>
          </div>
        )}
      </div>
    </SectionCard>
  )
}
