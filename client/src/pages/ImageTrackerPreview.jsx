import { useEffect, useState } from 'react'
import { getAdminGames } from '../services/content.js'
import ImageTracker from './ImageTracker.jsx'
import WorldTracker from './WorldTracker.jsx'

function ImageTrackerPreview({ gameId, theme, viewerType = 'image' }) {
  const [game, setGame] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getAdminGames()
      .then((games) => {
        if (!active) return
        const trackerGame = games.find((item) => item._id === gameId && item.viewerType === viewerType)
        if (trackerGame) setGame(trackerGame)
        else setError(`${viewerType === 'world' ? 'World' : 'Image'} game not found.`)
      })
      .catch((requestError) => { if (active) setError(requestError.message) })
    return () => { active = false }
  }, [gameId, viewerType])

  if (game) {
    const Tracker = viewerType === 'world' ? WorldTracker : ImageTracker
    return <Tracker game={game} preview theme={theme} />
  }

  return (
    <main data-theme={theme} className="dashboard-page grid min-h-screen place-items-center bg-[#111216] px-5 text-slate-100">
      <div className="text-center">
        <p>{error || `Loading ${viewerType} tracker preview...`}</p>
        <a className="mt-4 inline-block text-sm text-[#ffd447] hover:underline" href="/admin/game-management">Back to Game Management</a>
      </div>
    </main>
  )
}

export default ImageTrackerPreview
