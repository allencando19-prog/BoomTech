import { useEffect, useState } from 'react'
import ScenePreview from '../components/ScenePreview.jsx'
import ViewerSection from '../components/ViewerSection.jsx'
import AdminSection from '../components/admin/AdminSection.jsx'
import { getGames } from '../services/content.js'

const viewerSectionConfig = [
  {
    id: '3d-assets',
    type: 'assets3d',
    title: '3D Assets',
    description: 'Explore 3D assets on desktop or mobile.',
  },
  {
    id: 'basic-viewers',
    type: 'basic',
    title: 'Basic Viewer',
    description: 'Explore standalone 3D scenes in your browser.',
  },
  {
    id: 'image-target-viewers',
    type: 'image',
    title: 'Image Target Viewers',
    description: 'Bring digital content to life with image-based tracking.',
  },
  {
    id: 'world-tracker-viewers',
    type: 'world',
    title: 'World Tracker Viewers',
    description: 'Place and explore content in your physical environment.',
  },
]

const adminNavItems = [
  { id: 'dashboard', label: 'Dashboard', href: '/admin' },
  { id: 'game-management', label: 'Game Management', href: '/admin/game-management' },
  { id: 'build-management', label: 'Build Management', href: '/admin/build-management' },
  { id: 'play-management', label: 'Play Management', href: '/admin/play-management' },
  { id: 'user-management', label: 'User Management', href: '/admin/user-management' },
  { id: 'audit-logs', label: 'Audit Logs', href: '/admin/audit-logs' },
  { id: 'recycle-bin', label: 'Recycle Bin', href: '/admin/recycle-bin' },
]

const adminSectionTitles = {
  dashboard: 'Dashboard',
  'game-management': 'Game Management',
  'build-management': 'Build Management',
  'play-management': 'Play Management',
  'user-management': 'User Management',
  'audit-logs': 'Audit Logs',
  'recycle-bin': 'Recycle Bin',
}

function AdminIcon({ section }) {
  const paths = {
    dashboard: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    'game-management': <><path d="M6 9h12a4 4 0 0 1 3.8 5l-1 3a2 2 0 0 1-3.2 1l-2.1-1.6h-7L6.4 18a2 2 0 0 1-3.2-1l-1-3A4 4 0 0 1 6 9Z" /><path d="M7 12v4m-2-2h4m7-1h.01M18 15h.01" /></>,
    'build-management': <><path d="m14.7 6.3 3 3M4 20l4.3-1 9.9-9.9a2.1 2.1 0 0 0-3-3L5.3 16 4 20Z" /><path d="M12 20h8" /></>,
    'play-management': <><circle cx="12" cy="12" r="9" /><path d="m10 8 6 4-6 4V8Z" /></>,
    'user-management': <><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 12 0m2-12a3 3 0 0 1 0 6m1 1a5 5 0 0 1 3 5" /></>,
    'audit-logs': <><path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1 2-2V5a2 2 0 0 1 2-2Z" /><path d="M9 8h6M9 12h6M9 16h4" /></>,
    'recycle-bin': <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />,
  }

  return <svg viewBox="0 0 24 24" fill="none" className="size-[18px]" aria-hidden="true" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{paths[section]}</svg>
}

function Home({ adminReturn = false, adminSection = 'dashboard', onSignOut, onThemeChange, signOutError, theme, user }) {
  const isAdmin = user?.role === 'admin'
  const sectionTitle = adminSectionTitles[adminSection] || 'Dashboard'
  const [games, setGames] = useState([])
  const [loadingGames, setLoadingGames] = useState(!isAdmin)
  const [gameError, setGameError] = useState('')

  useEffect(() => {
    if (isAdmin) return undefined
    let active = true
    getGames()
      .then((items) => { if (active) setGames(items) })
      .catch((error) => { if (active) setGameError(error.message) })
      .finally(() => { if (active) setLoadingGames(false) })
    return () => { active = false }
  }, [isAdmin])

  const viewerSections = viewerSectionConfig
    .map((section) => ({
      ...section,
      viewers: games.filter((game) => game.viewerType === section.type),
    }))
    .filter((section) => section.viewers.length > 0)

  return (
    <main data-theme={theme} className="dashboard-page flex min-h-screen flex-col bg-[#111216] text-slate-100 lg:flex-row">
      {isAdmin && (
        <aside className="admin-sidebar flex shrink-0 flex-row items-center gap-2 overflow-x-auto border-b border-white/10 px-4 py-3 lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:flex-col lg:items-stretch lg:gap-8 lg:overflow-visible lg:border-b-0 lg:border-r lg:px-4 lg:py-6">
          <a href="/admin" className="hidden px-3 text-sm font-bold tracking-[0.14em] lg:block" aria-label="BoomTech admin dashboard">
            <span className="text-[#ffd447]">BOOM</span><span className="text-white">TECH</span>
            <span className="mt-1 block text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500">Admin</span>
          </a>
          <nav aria-label="Admin navigation" className="flex min-w-max items-center gap-1 lg:w-full lg:flex-col lg:items-stretch">
            {adminNavItems.map((item) => {
              const active = adminSection === item.id
              return (
                <a
                  key={item.id}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`admin-nav-link flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${item.id === 'recycle-bin' ? 'relative lg:mt-7 lg:before:absolute lg:before:inset-x-0 lg:before:-top-3 lg:before:h-px lg:before:bg-slate-400/25' : ''} ${active ? 'is-active bg-[#ffd447]/10 text-[#ffe58a]' : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'}`}
                >
                  <AdminIcon section={item.id} />
                  <span>{item.label}</span>
                </a>
              )
            })}
          </nav>
          <a href="/" className="view-client-link ml-auto whitespace-nowrap rounded-xl px-3 py-2.5 text-xs text-slate-500 transition hover:text-[#ffe58a] lg:mb-4 lg:ml-0 lg:mt-auto">View client site</a>
        </aside>
      )}
      <div className={`mx-auto w-full max-w-7xl px-5 pb-16 sm:px-8 lg:px-10 ${isAdmin ? 'min-w-0 flex-1' : ''}`}>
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
              <span className="block text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500">Scene</span>
            </span>
          </a>
          <div className="flex items-center gap-3">
            {adminReturn && <a className="header-action-link rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-slate-300 transition hover:border-[#ffd447]/30 hover:text-[#ffe58a]" href="/admin">Back to dashboard</a>}
            <button
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              aria-pressed={theme === 'light'}
              className="header-action-button theme-toggle grid size-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-[#ffd447]/30 hover:text-[#ffe58a]"
              onClick={onThemeChange}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              type="button"
            >
              <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
                {theme === 'dark' ? (
                  <>
                    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
                    <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  </>
                ) : (
                  <path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.6 8.6 0 1 0 20.2 15.1Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                )}
              </svg>
            </button>
            {isAdmin && <div className="flex items-center gap-3">
              <span className="hidden text-xs text-slate-400 sm:inline">
                Hi, {user.name || user.email}
              </span>
              <button
                className="header-action-button sign-out-button rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 transition hover:border-[#ffd447]/30 hover:text-[#ffe58a]"
                onClick={onSignOut}
                type="button"
              >
                Sign out
              </button>
            </div>}
          </div>
        </header>

        {signOutError && (
          <p className="mt-4 rounded-lg border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200" role="alert">
            {signOutError}
          </p>
        )}

        {isAdmin ? (
          <section className="py-10 sm:py-12">
            <div className="mb-8">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ffd447]">Administration</p>
              <h1 className="mt-2 text-4xl font-semibold tracking-[-0.045em] text-white sm:text-5xl">{sectionTitle}</h1>
            </div>
            <AdminSection section={adminSection} user={user} />
          </section>
        ) : (
          <>
            <section className="py-12 sm:py-16">
              <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(18rem,0.85fr)] lg:items-center">
                <div>
                  <h1 className="text-4xl font-semibold tracking-[-0.045em] text-white sm:text-5xl lg:text-6xl">
                    Explore
                    <span className="text-[#ffd447]"> our collections.</span>
                  </h1>
                  <p className="mt-5 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg">
                    Browse immersive demos, from standalone 3D scenes to image-target and world-tracked experiences.
                  </p>
                  <div className="mt-6 flex gap-2">
                    <span className="home-stat-chip rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-300">
                      <strong className="mr-1.5 text-white">{String(viewerSections.length).padStart(2, '0')}</strong> viewer types
                    </span>
                    <span className="home-stat-chip rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-300">
                      <strong className="mr-1.5 text-white">{String(games.length).padStart(2, '0')}</strong> games
                    </span>
                  </div>
                </div>
                <ScenePreview />
              </div>
            </section>

            {gameError && <p className="mb-8 rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200">{gameError}</p>}
            {loadingGames ? (
              <div className="empty-state rounded-2xl border border-dashed border-white/10 px-5 py-16 text-center text-slate-500">Loading collections…</div>
            ) : viewerSections.length === 0 ? (
              <div className="empty-state rounded-2xl border border-dashed border-white/10 px-5 py-16 text-center">
                <h2 className="text-xl font-semibold text-white">No published games yet</h2>
                <p className="mt-2 text-sm text-slate-500">New experiences will appear here when they are published.</p>
              </div>
            ) : (
              <div className="space-y-12 sm:space-y-14">
                {viewerSections.map((section) => <ViewerSection key={section.id} {...section} />)}
              </div>
            )}

            <footer className="mt-16 border-t border-white/10 pt-5 text-xs text-slate-500">BoomTech Scene</footer>
          </>
        )}
      </div>
    </main>
  )
}

export default Home
