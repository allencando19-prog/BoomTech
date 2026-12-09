import { useEffect, useState } from 'react'
import { getGame } from '../services/content.js'
import UnityPlayer from '../components/UnityPlayer.jsx'
import ImageTracker from './ImageTracker.jsx'

function Viewer({ gameId, theme }) {
  const [game, setGame] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getGame(gameId)
      .then((result) => { if (active) setGame(result) })
      .catch((requestError) => { if (active) setError(requestError.message) })
    return () => { active = false }
  }, [gameId])

  if (game?.viewerType === 'image') {
    return <ImageTracker game={game} theme={theme} />
  }

  if (game?.viewerType === 'basic') {
    return (
      <main data-theme={theme} className="fixed inset-0 overflow-hidden bg-[#292929] text-slate-100">
        <UnityPlayer build={game.activeBuild} game={game} />
      </main>
    )
  }

  return (
    <main data-theme={theme} className="dashboard-page min-h-screen bg-[#111216] px-5 py-5 text-slate-100 sm:px-8">
      <header className="mx-auto flex max-w-7xl items-center justify-between border-b border-white/10 pb-5">
        <a className="text-sm font-bold tracking-[0.14em]" href="/"><span className="text-[#ffd447]">BOOM</span><span className="text-white">TECH</span></a>
        <a className="text-sm text-slate-400 hover:text-[#ffe58a]" href="/">Back to collections</a>
      </header>
      <section className="mx-auto max-w-7xl py-6">
        {error ? (
          <div className="grid min-h-[70vh] place-items-center text-center"><p className="text-rose-200">{error}</p></div>
        ) : !game ? (
          <div className="grid min-h-[70vh] place-items-center text-slate-400">Loading game…</div>
        ) : (
          <>
            <div className="mb-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ffd447]">Unity WebGL · Version {game.activeBuild.version}</p>
              <h1 className="mt-2 text-3xl font-semibold text-white">{game.title}</h1>
              {game.description && <p className="mt-2 max-w-3xl text-slate-400">{game.description}</p>}
            </div>
            <div className="h-[72vh] min-h-[28rem] overflow-hidden rounded-2xl border border-white/10 bg-black">
              <UnityPlayer build={game.activeBuild} game={game} />
            </div>
          </>
        )}
      </section>
    </main>
  )
}

export default Viewer
