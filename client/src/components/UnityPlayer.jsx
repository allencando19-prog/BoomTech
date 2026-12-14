import { useEffect, useRef, useState } from 'react'
import { recordPlay, resolveAssetUrl } from '../services/content.js'

function UnityPlayer({ build, game, onBeforeLoad, onReady, transparent = false }) {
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
        await onBeforeLoad?.(canvasRef.current)
        unityInstance = await window.createUnityInstance(
          canvasRef.current,
          {
            dataUrl: resolveAssetUrl(build.dataUrl),
            frameworkUrl: resolveAssetUrl(build.frameworkUrl),
            codeUrl: resolveAssetUrl(build.wasmUrl),
            ...(build.streamingAssetsUrl ? { streamingAssetsUrl: resolveAssetUrl(build.streamingAssetsUrl) } : {}),
            companyName: 'BoomTech',
            productName: game.title,
            productVersion: build.version,
          },
          (value) => { if (active) setProgress(value) },
        )
        if (active) {
          setProgress(1)
          onReady?.(unityInstance)
          recordPlay(game._id).catch((reportError) => console.error('Play recording failed:', reportError))
        } else if (unityInstance?.Quit) {
          unityInstance.Quit().catch(() => {})
        }
      } catch (loadError) {
        if (active) setError(loadError?.message || 'The game could not be loaded.')
      }
    }
    script.onerror = () => { if (active) setError('The Unity loader file could not be loaded.') }
    document.body.appendChild(script)

    return () => {
      active = false
      onReady?.(null)
      script.remove()
      if (unityInstance?.Quit) unityInstance.Quit().catch(() => {})
    }
  }, [build, game, onBeforeLoad, onReady])

  const assets = game.assets || {}
  const alignment = { top: 'items-start', center: 'items-center', bottom: 'items-end' }[assets.alignment] || 'items-center'

  return (
    <div className={`relative h-full w-full ${transparent ? 'bg-transparent' : 'bg-black'}`}>
      <canvas ref={canvasRef} className={`h-full w-full ${transparent ? 'bg-transparent' : ''}`} height="600" id="unity-canvas" tabIndex="-1" width="960" />
      {!error && progress < 1 && (
        <div className={`absolute inset-0 flex justify-center ${alignment} py-10`} style={{ backgroundColor: assets.backgroundColor || '#111216' }}>
          <div className="text-center">
            {assets.logoUrl && <img alt={game.title} className="mx-auto mb-5 max-h-28 max-w-64 object-contain" src={resolveAssetUrl(assets.logoUrl)} />}
            <div className="mx-auto mt-3 overflow-hidden" style={{ width: Math.min(Number(assets.barWidth) || 256, 1000), maxWidth: '85vw', height: Number(assets.barHeight) || 8, borderRadius: `${Math.min(Number(assets.barRadius ?? 4), 50)}px`, backgroundColor: assets.emptyColor || '#333333' }}><div className="h-full transition-[width]" style={{ width: `${progress * 100}%`, background: assets.fillStyle === 'solid' ? assets.fillColor || '#ffd447' : `linear-gradient(90deg, ${assets.fillColor || '#58b9fb'}, ${assets.fillColorMid1 || '#a282ef'}, ${assets.fillColorMid2 || '#ed5b9c'}, ${assets.fillColorEnd || '#ffd05a'})` }} /></div>
            {assets.loadingText && <p className="mt-3 text-sm text-slate-300">{assets.loadingText}</p>}
          </div>
        </div>
      )}
      {error && <div className="absolute inset-0 grid place-items-center bg-[#111216] px-6 text-center text-rose-200">{error}</div>}
    </div>
  )
}

export default UnityPlayer
