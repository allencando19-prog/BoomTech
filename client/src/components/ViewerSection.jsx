import { useState } from 'react'
import ViewerCard from './ViewerCard.jsx'

function ViewerSection({ id, title, description, viewers }) {
  const [visibleCount, setVisibleCount] = useState(6)
  const hasMore = visibleCount < viewers.length

  return (
    <section aria-labelledby={`${id}-heading`} className="scroll-mt-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id={`${id}-heading`} className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
            {title}
          </h2>
          <p className="mt-1.5 text-sm text-slate-400">{description}</p>
        </div>
        <span className="viewer-count-badge rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-400">
          {String(viewers.length).padStart(2, '0')} games
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {viewers.slice(0, visibleCount).map((viewer, index) => (
          <ViewerCard key={viewer._id || viewer.title} viewer={viewer} index={index} />
        ))}
      </div>
      {(hasMore || visibleCount > 6) && (
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {hasMore && <button className="header-action-button rounded-xl border border-white/10 bg-white/[0.04] px-5 py-2.5 text-sm font-medium text-slate-300 transition hover:border-[#ffd447]/30 hover:text-[#ffe58a]" onClick={() => setVisibleCount((count) => count + 6)} type="button">
            Show more {title.toLowerCase()}
          </button>}
          {visibleCount > 6 && <button className="header-action-button rounded-xl border border-white/10 bg-white/[0.04] px-5 py-2.5 text-sm font-medium text-slate-300 transition hover:border-[#ffd447]/30 hover:text-[#ffe58a]" onClick={() => setVisibleCount(6)} type="button">
            Show less
          </button>}
        </div>
      )}
    </section>
  )
}

export default ViewerSection
