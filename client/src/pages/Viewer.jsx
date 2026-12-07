import { useEffect, useRef, useState } from 'react'
import { getGame, recordPlay, resolveAssetUrl } from '../services/content.js'

function UnityPlayer({ build, game }) {
  const canvasRef = useRef(null)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    let unityInstance
    const script = document.createElement('script')
    script.src = resolveAssetUrl(build.loaderUrl)
    script.async = true
    script.onload = async () => {
      if (!active || typeof window.createUnityInstance !== 'function') {
        if (active) setError('The Unity loader could not be initialized.')
        return
      }
      try {
        unityInstance = await window.createUnityInstance(
          canvasRef.current,
          {
            dataUrl: resolveAssetUrl(build.dataUrl),
            frameworkUrl: resolveAssetUrl(build.frameworkUrl),
            codeUrl: resolveAssetUrl(build.wasmUrl),
            companyName: 'BoomTech',
            productName: game.title,
            productVersion: build.version,
          },
          (value) => { if (active) setProgress(value) },
        )
        if (active) {
          setProgress(1)
          recordPlay(game._id).catch((reportError) => console.error('Play recording failed:', reportError))
        }
      } catch (loadError) {
        if (active) setError(loadError?.message || 'The game could not be loaded.')
      }
    }
    script.onerror = () => { if (active) setError('The Unity loader file could not be loaded.') }
    document.body.appendChild(script)

    return () => {
      active = false
      script.remove()
      if (unityInstance?.Quit) unityInstance.Quit().catch(() => {})
    }
  }, [build, game])

  const assets = game.assets || {}
  const alignment = { top: 'items-start', center: 'items-center', bottom: 'items-end' }[assets.alignment] || 'items-center'

  return (
    <div className="relative h-full w-full bg-black">
      <canvas ref={canvasRef} className="h-full w-full" height="600" id="unity-canvas" tabIndex="-1" width="960" />
      {!error && progress < 1 && (
        <div className={`absolute inset-0 flex justify-center ${alignment} py-10`} style={{ backgroundColor: assets.backgroundColor || '#111216' }}>
          <div className="text-center">
            {assets.logoUrl && <img alt={game.title} className="mx-auto mb-5 max-h-28 max-w-64 object-contain" src={resolveAssetUrl(assets.logoUrl)} />}
            <p className="text-sm text-slate-300">Loading game… {Math.round(progress * 100)}%</p>
            <div className="mx-auto mt-3 overflow-hidden" style={{ width: Math.min(Number(assets.barWidth) || 256, 1000), maxWidth: '85vw', height: Number(assets.barHeight) || 8, borderRadius: `${Math.min(Number(assets.barRadius ?? 4), 50)}px`, backgroundColor: assets.emptyColor || '#333333' }}><div className="h-full transition-[width]" style={{ width: `${progress * 100}%`, backgroundColor: assets.fillColor || '#ffd447' }} /></div>
            {assets.loadingText && <p className="mt-3 text-sm text-slate-300">{assets.loadingText}</p>}
          </div>
        </div>
      )}
      {error && <div className="absolute inset-0 grid place-items-center bg-[#111216] px-6 text-center text-rose-200">{error}</div>}
    </div>
  )
}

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
