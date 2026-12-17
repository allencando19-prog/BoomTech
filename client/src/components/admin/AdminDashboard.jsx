import { useEffect, useState } from 'react'
import { getAdminGames, getBuilds, getUsers } from '../../services/content.js'
import { EmptyState, Notice, panelClass, StatusBadge } from './AdminUi.jsx'

function AdminDashboard() {
  const [data, setData] = useState({ games: [], builds: [], users: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([getAdminGames(), getBuilds(), getUsers()])
      .then(([games, builds, users]) => {
        if (active) setData({ games, builds, users })
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const metrics = [
    { label: 'Total games', value: data.games.length },
    { label: 'Published', value: data.games.filter((game) => game.status === 'published').length },
    { label: 'Ready builds', value: data.builds.filter((build) => build.status === 'ready').length },
    { label: 'Users', value: data.users.length },
  ]

  return (
    <div className="space-y-8">
      {error && <Notice>{error}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <article key={metric.label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <p className="text-sm text-slate-400">{metric.label}</p>
            <p className="mt-3 text-4xl font-semibold tracking-tight text-[#ffd447]">{loading ? '—' : metric.value}</p>
          </article>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className={panelClass}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-white">Recent games</h2>
              <p className="mt-1 text-sm text-slate-500">Latest content changes</p>
            </div>
            <a className="manage-games-link text-sm font-medium text-[#ffe58a] hover:text-[#ffd447]" href="/admin/game-management">Manage games</a>
          </div>
          <div className="mt-5 space-y-3">
            {!loading && data.games.length === 0 ? (
              <EmptyState>No games have been created yet.</EmptyState>
            ) : data.games.slice(0, 5).map((game) => (
              <div key={game._id} className="recent-game-container flex items-center gap-3 rounded-xl border border-white/[0.06] bg-black/10 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">{game.title}</p>
                  <p className="mt-1 text-xs capitalize text-slate-500">{game.viewerType} viewer</p>
                </div>
                <StatusBadge value={game.status} />
              </div>
            ))}
          </div>
        </section>

        <section className={`${panelClass} quick-actions-panel`}>
          <h2 className="text-xl font-semibold text-white">Quick actions</h2>
          <p className="mt-1 text-sm text-slate-500">Jump directly to a management area.</p>
          <div className="mt-5 grid gap-3">
            <a className="quick-action-link rounded-xl border border-white/10 bg-white/[0.03] px-4 py-4 text-sm font-medium text-slate-200 transition hover:text-[#ffe58a]" href="/admin/game-management">Add or publish a game</a>
            <a className="quick-action-link rounded-xl border border-white/10 bg-white/[0.03] px-4 py-4 text-sm font-medium text-slate-200 transition hover:text-[#ffe58a]" href="/admin/build-management">Upload a build</a>
            <a className="quick-action-link rounded-xl border border-white/10 bg-white/[0.03] px-4 py-4 text-sm font-medium text-slate-200 transition hover:text-[#ffe58a]" href="/admin/play-management">View play activity</a>
            <a className="quick-action-link rounded-xl border border-white/10 bg-white/[0.03] px-4 py-4 text-sm font-medium text-slate-200 transition hover:text-[#ffe58a]" href="/admin/user-management">Manage users</a>
            <a className="quick-action-link rounded-xl border border-white/10 bg-white/[0.03] px-4 py-4 text-sm font-medium text-slate-200 transition hover:text-[#ffe58a]" href="/admin/audit-logs">View audit logs</a>
          </div>
        </section>
      </div>
    </div>
  )
}

export default AdminDashboard
