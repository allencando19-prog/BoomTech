import GameThumbnail from './GameThumbnail.jsx'
import ModelCardPreview from './ModelCardPreview.jsx'

const cardStyles = {
  assets3d: {
    background: 'from-emerald-300/25 via-cyan-400/15 to-sky-400/25',
    accent: 'text-emerald-100',
  },
  basic: {
    background: 'from-sky-400/25 via-indigo-400/15 to-violet-500/30',
    accent: 'text-sky-100',
  },
  image: {
    background: 'from-fuchsia-400/25 via-rose-400/15 to-orange-300/25',
    accent: 'text-rose-100',
  },
  world: {
    background: 'from-emerald-300/25 via-teal-400/15 to-cyan-400/25',
    accent: 'text-emerald-100',
  },
}

function ViewerIllustration({ type }) {
  if (type === 'image') {
    return (
      <svg viewBox="0 0 360 200" fill="none" className="h-full w-full">
        <circle cx="180" cy="100" r="66" fill="currentColor" fillOpacity=".08" />
        <rect x="129" y="49" width="102" height="102" rx="14" stroke="currentColor" strokeOpacity=".8" strokeWidth="2" />
        <circle cx="180" cy="100" r="31" stroke="currentColor" strokeOpacity=".8" strokeWidth="2" />
        <circle cx="180" cy="100" r="10" fill="currentColor" fillOpacity=".65" />
        <path d="M116 69V56a7 7 0 0 1 7-7h13M244 69V56a7 7 0 0 0-7-7h-13M116 131v13a7 7 0 0 0 7 7h13M244 131v13a7 7 0 0 1-7 7h-13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M180 36v13m0 102v13m-77-64h13m128 0h13" stroke="currentColor" strokeOpacity=".45" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }

  if (type === 'world') {
    return (
      <svg viewBox="0 0 360 200" fill="none" className="h-full w-full">
        <ellipse cx="180" cy="145" rx="91" ry="17" fill="currentColor" fillOpacity=".08" />
        <path d="M89 142h182M106 132h148M127 122h106M151 112h58" stroke="currentColor" strokeOpacity=".42" strokeWidth="1.5" />
        <path d="M117 142 144 112m25 30 11-30m42 30-11-30m42 30-27-30" stroke="currentColor" strokeOpacity=".3" strokeWidth="1.5" />
        <circle cx="180" cy="82" r="38" stroke="currentColor" strokeOpacity=".9" strokeWidth="2" />
        <path d="M142 82h76M180 44c11 10 17 23 17 38s-6 28-17 38c-11-10-17-23-17-38s6-28 17-38Z" stroke="currentColor" strokeOpacity=".72" strokeWidth="1.5" />
        <path d="M149 62c9 6 20 9 31 9s22-3 31-9M149 102c9-6 20-9 31-9s22 3 31 9" stroke="currentColor" strokeOpacity=".5" strokeWidth="1.5" />
        <circle cx="220" cy="53" r="4" fill="currentColor" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 360 200" fill="none" className="h-full w-full">
      <ellipse cx="180" cy="147" rx="84" ry="17" fill="currentColor" fillOpacity=".08" />
      <path d="m180 47 48 27v54l-48 27-48-27V74l48-27Z" fill="currentColor" fillOpacity=".08" stroke="currentColor" strokeOpacity=".8" strokeWidth="2" />
      <path d="m132 74 48 27 48-27m-48 27v54m-24-68v54m48-54v54" stroke="currentColor" strokeOpacity=".66" strokeWidth="1.5" />
      <circle cx="111" cy="60" r="5" fill="currentColor" fillOpacity=".75" />
      <circle cx="250" cy="115" r="4" fill="currentColor" fillOpacity=".6" />
      <path d="M105 128h18m114-66h18" stroke="currentColor" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function ViewerCard({ viewer, index }) {
  const type = viewer.viewerType || viewer.type || 'basic'
  const styles = cardStyles[type] || cardStyles.basic
  const href = `/${type === 'assets3d' ? '3d' : type === 'image' ? 'image-tracker' : type === 'world' ? 'world-tracker' : 'viewer'}/${viewer.slug || viewer._id}`

  const card = (
    <article className="viewer-card group relative aspect-square overflow-hidden rounded-[1.4rem] border border-white/15 bg-slate-950 text-white shadow-[0_4px_14px_-6px_rgba(0,0,0,0.28)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_8px_20px_-8px_rgba(0,0,0,0.36)]">
      <div className={`absolute inset-0 bg-gradient-to-br ${styles.background}`}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(255,255,255,0.16),transparent_52%)] transition-transform duration-500 group-hover:scale-105" />
        <div className={`absolute inset-0 ${styles.accent} transition-transform duration-500 group-hover:scale-105`}>
          <ViewerIllustration type={type} />
        </div>
      </div>
      {type === 'assets3d' && viewer.activeBuildId?.modelUrl
        ? <ModelCardPreview backgroundColor={viewer.assets?.modelBackgroundColor} url={viewer.activeBuildId.modelUrl} />
        : type !== 'assets3d' && viewer.assets?.thumbnailUrl && <GameThumbnail className="absolute inset-0 h-full w-full object-cover" title={viewer.title} url={viewer.assets.thumbnailUrl} />}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-slate-950/15" />
      <h3 className="absolute bottom-4 left-4 right-14 text-lg font-semibold tracking-tight text-white sm:bottom-5 sm:left-5 sm:text-xl">
        {viewer.title}
      </h3>
      <span className="absolute bottom-3 right-3 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-medium text-white/85 backdrop-blur sm:bottom-4 sm:right-4">
        {String(index + 1).padStart(2, '0')}
      </span>
    </article>
  )

  return <a aria-label={`Open ${viewer.title}`} href={href}>{card}</a>
}

export default ViewerCard
