import { SectionComments } from './Comments'

export default function SectionCard({ title, icon: Icon, children, className = '' }) {
  return (
    <div className={`group relative surface border border-zinc-800/90 rounded-[22px] p-6 sm:p-7 overflow-hidden transition-all duration-300 hover:border-indigo-400/25 ${className}`}>
      {/* Lit top edge — warms to champagne on hover */}
      <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-zinc-700/60 to-transparent group-hover:via-indigo-400/50 transition-colors duration-500" />

      {/* Section header */}
      <div className="flex items-center gap-3 mb-5">
        {Icon && (
          <div className="w-7 h-7 rounded-lg border border-indigo-400/20 bg-indigo-400/[0.06] flex items-center justify-center text-indigo-400 flex-shrink-0">
            <Icon size={14} />
          </div>
        )}
        <h2 className="eyebrow text-zinc-400">
          {title}
        </h2>
      </div>

      {/* Content */}
      <div className="text-zinc-300 text-sm leading-relaxed">
        {children}
        <SectionComments section={title} />
      </div>
    </div>
  )
}
