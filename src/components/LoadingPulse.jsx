import { useState, useEffect } from 'react'
import { Sparkles, ShieldAlert, RefreshCw, Zap, FileCheck, CheckCircle2, Loader2, MessageSquare, FlaskConical } from 'lucide-react'

const GENERATE_STEPS = [
  {
    label: "Analyzing Product Idea",
    description: "Deconstructing core assumptions & identifying key user personas.",
    icon: Sparkles,
    color: 'indigo'
  },
  {
    label: "Devil's Advocate: Critique 1",
    description: "Stress-testing value, usability, feasibility & viability risks.",
    icon: ShieldAlert,
    color: 'amber'
  },
  {
    label: "Refining Gaps & Scoping",
    description: "Resolving initial gaps and establishing P0/P1 feature scope.",
    icon: RefreshCw,
    color: 'emerald'
  },
  {
    label: "Devil's Advocate: Critique 2",
    description: "Re-evaluating revised features against success metrics.",
    icon: Zap,
    color: 'cyan'
  },
  {
    label: "Finalizing PRD",
    description: "Turning remaining risks into assumptions to test, with owners & dates.",
    icon: FileCheck,
    color: 'violet'
  }
]

const REFINE_STEPS = [
  {
    label: "Reading PM Feedback",
    description: "Taking in your assumption statuses, notes and comments.",
    icon: MessageSquare,
    color: 'indigo'
  },
  {
    label: "Applying Evidence",
    description: "Building on validated assumptions & reworking what was invalidated.",
    icon: FlaskConical,
    color: 'amber'
  },
  {
    label: "Revising Scope & Metrics",
    description: "Updating features, priorities, metrics and the sprint goal.",
    icon: RefreshCw,
    color: 'emerald'
  },
  {
    label: "Devil's Advocate Re-check",
    description: "Critiquing the revised concept for new gaps.",
    icon: Zap,
    color: 'cyan'
  },
  {
    label: "Finalizing Revision",
    description: "Assembling the revised PRD and a log of what changed.",
    icon: FileCheck,
    color: 'violet'
  }
]

const SKELETON_SECTIONS = [
  { titleWidth: 'w-36', lines: [{ w: 'w-full' }, { w: 'w-5/6' }] },
  { titleWidth: 'w-28', lines: [{ w: 'w-full' }, { w: 'w-4/5' }, { w: 'w-3/4' }] },
  { titleWidth: 'w-32', lines: [{ w: 'w-full' }, { w: 'w-full' }, { w: 'w-2/3' }] },
  { titleWidth: 'w-40', lines: [{ w: 'w-5/6' }, { w: 'w-3/4' }] },
]

function SkeletonBar({ className = '' }) {
  return (
    <div className={`h-3 rounded-full bg-indigo-500/10 animate-skeleton ${className}`} />
  )
}

function SkeletonCard({ titleWidth, lines, delay }) {
  return (
    <div
      className="rounded-[22px] border border-zinc-800/70 surface p-6 space-y-4"
      style={{ animationDelay: `${delay}s` }}
    >
      <div className="flex items-center gap-3 pb-1">
        <div className="w-5 h-5 rounded-md bg-indigo-500/10 animate-skeleton flex-shrink-0" />
        <SkeletonBar className={`h-2.5 ${titleWidth}`} />
      </div>
      <div className="space-y-2.5 pt-1">
        {lines.map((line, i) => (
          <SkeletonBar key={i} className={line.w} />
        ))}
      </div>
    </div>
  )
}

export default function LoadingPulse({ mode = 'generate', onCancel }) {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setSeconds((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [])

  const isRefine = mode === 'refine'
  const STEPS = isRefine ? REFINE_STEPS : GENERATE_STEPS
  const [currentStep, setCurrentStep] = useState(0)

  useEffect(() => {
    // Distribute step transitions over ~10-12 seconds
    const intervals = [2200, 2600, 2400, 2600] 
    let timer
    
    const runNext = (step) => {
      if (step >= STEPS.length - 1) return
      timer = setTimeout(() => {
        setCurrentStep(step + 1)
        runNext(step + 1)
      }, intervals[step])
    }

    runNext(0)
    return () => clearTimeout(timer)
  }, [STEPS.length])

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Title Header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs font-medium tabular-nums">
            <Loader2 size={12} className="animate-spin text-indigo-400" aria-hidden="true" />
            {seconds}s · usually 10 to 30 seconds
          </div>
          <button type="button" onClick={onCancel} className="btn-quiet border-zinc-800 text-zinc-300 hover:border-zinc-600">Cancel</button>
        </div>
        <p role="status" className="sr-only">{isRefine ? 'Revising your PRD' : 'Generating your PRD'}</p>
        <h2 className="font-display text-4xl tracking-[-0.01em] text-zinc-50">
          {isRefine ? 'Revising with your feedback' : 'Writing your requirements'}
        </h2>
        <p className="text-sm text-zinc-400 max-w-xl leading-relaxed">
          {isRefine
            ? "The AI is applying your evidence and comments, then running the devil's advocate critique again on the revised concept."
            : "The AI is questioning and refining your idea through two rounds of critique before it writes the document."}
        </p>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-[320px_1fr] gap-8 items-start">
        
        {/* Stepper Panel */}
        <div className="rounded-[22px] border border-zinc-800 surface p-6 space-y-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
          
          <h3 className="eyebrow">
            What is happening
          </h3>

          <div className="relative space-y-7">
            {STEPS.map((step, index) => {
              const StepIcon = step.icon
              const isCompleted = index < currentStep
              const isActive = index === currentStep
              const isPending = index > currentStep

              // Dynamic color themes for active step
              const colorClasses = {
                indigo: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20 ring-indigo-500/10',
                amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20 ring-amber-500/10',
                emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20 ring-emerald-500/10',
                cyan: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20 ring-cyan-500/10',
                violet: 'text-violet-400 bg-violet-500/10 border-violet-500/20 ring-violet-500/10',
              }[step.color]

              return (
                <div key={index} className="relative flex items-start gap-4 group">
                  {/* Step Connector Line */}
                  {index < STEPS.length - 1 && (
                    <div 
                      className={`absolute left-[17px] top-9 bottom-[-28px] w-[2px] transition-all duration-500 ease-in-out ${
                        isCompleted ? 'bg-indigo-500' : 'bg-zinc-800'
                      }`} 
                    />
                  )}

                  {/* Step Indicator (Circle/Icon) */}
                  <div className="relative z-10 flex-shrink-0">
                    {isCompleted ? (
                      <div className="w-9 h-9 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-md shadow-indigo-500/5 transition-all duration-300">
                        <CheckCircle2 size={18} className="stroke-[2.5]" />
                      </div>
                    ) : isActive ? (
                      <div className={`w-9 h-9 rounded-full border flex items-center justify-center ring-4 transition-all duration-300 animate-pulse ${colorClasses}`}>
                        <StepIcon size={16} className="animate-spin-icon" style={{ animationDuration: '3s' }} />
                      </div>
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-zinc-950 border border-zinc-800 flex items-center justify-center text-zinc-650 transition-all duration-300">
                        <StepIcon size={16} />
                      </div>
                    )}
                  </div>

                  {/* Step Details */}
                  <div className="space-y-1 pt-1.5 flex-1 min-w-0">
                    <p className={`text-xs font-semibold tracking-wide transition-colors duration-300 ${
                      isActive ? 'text-zinc-100' : isCompleted ? 'text-zinc-400' : 'text-zinc-600'
                    }`}>
                      {step.label}
                    </p>
                    <p className={`text-xs leading-relaxed transition-all duration-300 ${
                      isActive 
                        ? 'text-zinc-400 font-normal max-h-20 opacity-100 mt-1' 
                        : 'text-zinc-600 max-h-0 opacity-0 lg:max-h-20 lg:opacity-100 lg:mt-0.5'
                    } overflow-hidden`}>
                      {step.description}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Pulsing Skeleton Preview Panel */}
        <div className="space-y-4 opacity-70" aria-hidden="true">
          <div className="space-y-3 pb-2">
            <SkeletonBar className="w-64 h-7 bg-indigo-500/10 animate-skeleton rounded-lg" />
            <SkeletonBar className="w-full max-w-sm h-4 bg-indigo-500/10 animate-skeleton" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SKELETON_SECTIONS.map((section, i) => (
              <SkeletonCard
                key={i}
                titleWidth={section.titleWidth}
                lines={section.lines}
                delay={i * 0.08}
              />
            ))}
          </div>
        </div>

      </div>
    </div>
  )
}
