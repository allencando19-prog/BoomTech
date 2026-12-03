import { useEffect, useRef, useState } from 'react'
import { getGame, resolveAssetUrl } from '../services/content.js'

function UnityPlayer({ build, title }) {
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
            productName: title,
            productVersion: build.version,
          },
          (value) => { if (active) setProgress(value) },
        )
        if (active) setProgress(1)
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
  }, [build, title])

  return (
    <div className="relative h-full w-full bg-black">
      <canvas ref={canvasRef} className="h-full w-full" height="600" id="unity-canvas" tabIndex="-1" width="960" />
      {!error && progress < 1 && (
        <div className="absolute inset-0 grid place-items-center bg-[#111216]">
          <div className="w-64 text-center">
            <p className="text-sm text-slate-300">Loading game… {Math.round(progress * 100)}%</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-[#ffd447] transition-[width]" style={{ width: `${progress * 100}%` }} /></div>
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
              <UnityPlayer build={game.activeBuild} title={game.title} />
            </div>
          </>
        )}
      </section>
    </main>
  )
}

export default Viewer
