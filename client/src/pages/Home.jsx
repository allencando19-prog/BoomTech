import ScenePreview from '../components/ScenePreview.jsx'
import ViewerSection from '../components/ViewerSection.jsx'

const viewerSections = [
  {
    id: 'basic-viewers',
    title: 'Basic Viewer',
    description: 'Explore standalone 3D scenes in your browser.',
    viewers: [
      {
        title: 'Christmas Village 2025',
        type: 'basic',
      },
      {
        title: 'Object Explorer',
        type: 'basic',
      },
      {
        title: 'Product Showcase',
        type: 'basic',
      },
    ],
  },
  {
    id: 'image-target-viewers',
    title: 'Image Target Viewers',
    description: 'Bring digital content to life with image-based tracking.',
    viewers: [
      {
        title: 'Poster Target',
        type: 'image',
      },
      {
        title: 'Product Marker',
        type: 'image',
      },
      {
        title: 'Image Target Demo',
        type: 'image',
      },
    ],
  },
  {
    id: 'world-tracker-viewers',
    title: 'World Tracker Viewers',
    description: 'Place and explore content in your physical environment.',
    viewers: [
      {
        title: 'Tabletop World',
        type: 'world',
      },
      {
        title: 'Room Explorer',
        type: 'world',
      },
      {
        title: 'Surface Placement',
        type: 'world',
      },
    ],
  },
]

function Home({ onSignOut, signOutError, user }) {
  const isAdmin = user?.role === 'admin'

  return (
    <main className="min-h-screen bg-[#111216] text-slate-100">
      <div className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 lg:px-10">
        <header className="flex items-center justify-between border-b border-white/10 py-5">
          <a href="/" className="flex items-center gap-3" aria-label="BoomTech home">
            <span className="grid size-10 place-items-center rounded-xl bg-[#ffd447] text-sm font-black tracking-tight text-slate-950">
              BT
            </span>
            <span>
              <span className="block text-sm font-bold tracking-[0.14em]">
                <span className="text-[#ffd447]">BOOM</span>
                <span className="text-white">TECH</span>
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500">Viewer studio</span>
            </span>
          </a>
          {isAdmin && (
            <div className="flex items-center gap-3">
              <span className="hidden text-xs text-slate-400 sm:inline">
                Hi, {user.name || user.email}
              </span>
              <button
                className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 transition hover:border-[#ffd447]/30 hover:text-[#ffe58a]"
                onClick={onSignOut}
                type="button"
              >
                Sign out
              </button>
            </div>
          )}
        </header>

        {signOutError && (
          <p className="mt-4 rounded-lg border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200" role="alert">
            {signOutError}
          </p>
        )}

        <section className="py-12 sm:py-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#ffd447]/20 bg-[#ffd447]/[0.07] px-3 py-1.5 text-xs font-medium text-[#ffe58a]">
            <span className="size-1.5 rounded-full bg-[#ffd447]" />
            Scene library
          </div>
          <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(18rem,0.85fr)] lg:items-center">
            <div>
              <h1 className="text-4xl font-semibold tracking-[-0.045em] text-white sm:text-5xl lg:text-6xl">
                Explore the viewer
                <span className="text-[#ffd447]"> collection.</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg">
                Browse immersive demos, from standalone 3D scenes to image-target and world-tracked experiences.
              </p>
              <div className="mt-6 flex gap-2">
                <span className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-300">
                  <strong className="mr-1.5 text-white">03</strong> viewer types
                </span>
                <span className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-300">
                  <strong className="mr-1.5 text-white">09</strong> demos
                </span>
              </div>
            </div>
            <ScenePreview />
          </div>
        </section>

        <div className="space-y-12 sm:space-y-14">
          {viewerSections.map((section) => (
            <ViewerSection key={section.id} {...section} />
          ))}
        </div>

        <footer className="mt-16 border-t border-white/10 pt-5 text-xs text-slate-500">
          BoomTech Viewer Studio
        </footer>
      </div>
    </main>
  )
}

export default Home
