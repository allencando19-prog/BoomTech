import { useEffect, useState } from 'react'
import { getPlayStats } from '../../services/content.js'
import { EmptyState, Notice, panelClass, StatusBadge } from './AdminUi.jsx'

import { formatDateTime } from '../../utils/dateTime.js'

function formatTime(value) {
  return formatDateTime(value, 'Never')
}

function PlayManager() {
  const [stats, setStats] = useState({ totalPlays: 0, games: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getPlayStats()
      .then((data) => { if (active) setStats(data) })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const playedGames = stats.games.filter((game) => game.count > 0).length

  return (
    <div className="space-y-8">
      {error && <Notice>{error}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <article className={panelClass}><p className="text-sm text-slate-400">Total plays</p><p className="mt-3 text-4xl font-semibold tracking-tight text-[#ffd447]">{loading ? '—' : stats.totalPlays.toLocaleString()}</p></article>
        <article className={panelClass}><p className="text-sm text-slate-400">Games played</p><p className="mt-3 text-4xl font-semibold tracking-tight text-[#ffd447]">{loading ? '—' : playedGames.toLocaleString()}</p></article>
      </div>

      <section className="space-y-3">
        <div><h2 className="text-xl font-semibold text-white">Plays by game</h2><p className="mt-1 text-sm text-slate-500">Play totals and game details.</p></div>
        {loading ? <EmptyState>Loading play activity…</EmptyState> : stats.games.length === 0 ? <EmptyState>No games have been created yet.</EmptyState> : (
          <div className="play-table overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-max min-w-full border-collapse text-left text-sm">
              <thead><tr><th scope="col">Game</th><th scope="col">UUID</th><th scope="col">Game ID</th><th scope="col">Created at</th><th scope="col">Updated at</th><th scope="col">Last played</th><th scope="col">Plays</th></tr></thead>
              <tbody>{stats.games.map((game) => (
                <tr key={game.gameId}>
                  <td className="min-w-44"><span className="font-semibold text-white">{game.title}</span><div className="mt-1 flex items-center gap-2 text-xs capitalize text-slate-400"><StatusBadge value={game.status} />{game.viewerType && `${game.viewerType} viewer`}</div></td>
                  <td className="min-w-64 max-w-80 break-all font-mono text-xs text-slate-300">{game.uuid || '—'}</td>
                  <td className="max-w-44 break-all font-mono text-xs text-slate-400">{game.gameId}</td>
                  <td className="whitespace-nowrap text-slate-400">{game.createdAt ? formatTime(game.createdAt) : '—'}</td>
                  <td className="whitespace-nowrap text-slate-400">{game.updatedAt ? formatTime(game.updatedAt) : '—'}</td>
                  <td className="whitespace-nowrap text-slate-400">{formatTime(game.lastPlayed)}</td>
                  <td className="play-count text-left font-semibold text-[#ffd447]">{game.count.toLocaleString()}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default PlayManager
