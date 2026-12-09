import { useEffect, useState } from 'react'
import { getAdminGames } from '../services/content.js'
import ImageTracker from './ImageTracker.jsx'

function ImageTrackerPreview({ gameId, theme }) {
  const [game, setGame] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getAdminGames()
      .then((games) => {
        if (!active) return
        const imageGame = games.find((item) => item._id === gameId && item.viewerType === 'image')
        if (imageGame) setGame(imageGame)
        else setError('Image game not found.')
      })
      .catch((requestError) => { if (active) setError(requestError.message) })
    return () => { active = false }
  }, [gameId])

  if (game) return <ImageTracker game={game} preview theme={theme} />

  return (
    <main data-theme={theme} className="dashboard-page grid min-h-screen place-items-center bg-[#111216] px-5 text-slate-100">
      <div className="text-center">
        <p>{error || 'Loading image tracker preview...'}</p>
        <a className="mt-4 inline-block text-sm text-[#ffd447] hover:underline" href="/admin/game-management">Back to Game Management</a>
      </div>
    </main>
  )
}

export default ImageTrackerPreview
